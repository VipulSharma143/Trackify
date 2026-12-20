using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using Trackify.Api.Configuration;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Services.Implementations;

public sealed class FirebaseTokenVerifier(
    IHttpClientFactory httpClientFactory,
    IOptions<FirebaseAuthSettings> settings,
    ILogger<FirebaseTokenVerifier> logger) : IFirebaseTokenVerifier
{
    private const string CertsUrl =
        "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
    private const long ClockSkewSeconds = 300;

    private readonly SemaphoreSlim _certLock = new(1, 1);
    private Dictionary<string, string> _cachedCerts = new(StringComparer.Ordinal);
    private DateTimeOffset _certsExpiresAt = DateTimeOffset.MinValue;

    public async Task<VerifiedGoogleIdentity?> VerifyAsync(
        string idToken,
        CancellationToken cancellationToken)
    {
        var token = idToken.Trim();
        var parts = token.Split('.');
        if (parts.Length != 3)
        {
            return null;
        }

        string? kid;
        try
        {
            var headerJson = Encoding.UTF8.GetString(Base64UrlTextEncoder.Decode(parts[0]));
            using var headerDoc = JsonDocument.Parse(headerJson);
            var alg = GetString(headerDoc.RootElement, "alg");
            kid = GetString(headerDoc.RootElement, "kid");
            if (!string.Equals(alg, "RS256", StringComparison.Ordinal) || string.IsNullOrWhiteSpace(kid))
            {
                logger.LogWarning("Firebase ID token rejected due to unsupported algorithm or missing kid.");
                return null;
            }
        }
        catch
        {
            return null;
        }

        var certPem = await GetCertificatePemAsync(kid, cancellationToken);
        if (string.IsNullOrWhiteSpace(certPem))
        {
            logger.LogWarning("Firebase signing certificate not found for token key id.");
            return null;
        }

        byte[] signatureBytes;
        try
        {
            signatureBytes = Base64UrlTextEncoder.Decode(parts[2]);
        }
        catch
        {
            return null;
        }

        var signedBytes = Encoding.UTF8.GetBytes($"{parts[0]}.{parts[1]}");
        if (!VerifySignature(certPem, signedBytes, signatureBytes))
        {
            logger.LogWarning("Firebase ID token signature verification failed.");
            return null;
        }

        try
        {
            var payloadJson = Encoding.UTF8.GetString(Base64UrlTextEncoder.Decode(parts[1]));
            using var payloadDoc = JsonDocument.Parse(payloadJson);
            return ValidateAndExtractIdentity(payloadDoc.RootElement);
        }
        catch
        {
            return null;
        }
    }

    private VerifiedGoogleIdentity? ValidateAndExtractIdentity(JsonElement root)
    {
        var aud = GetString(root, "aud")?.Trim();
        var iss = GetString(root, "iss")?.Trim();
        var sub = GetString(root, "sub")?.Trim();
        var configuredProjectId = settings.Value.ProjectId?.Trim();

        if (string.IsNullOrWhiteSpace(aud) || string.IsNullOrWhiteSpace(sub) || sub.Length > 128)
        {
            return null;
        }

        if (!string.IsNullOrWhiteSpace(configuredProjectId) &&
            !string.Equals(aud, configuredProjectId, StringComparison.Ordinal))
        {
            logger.LogWarning("Firebase ID token audience rejected.");
            return null;
        }

        var expectedIssuer = $"https://securetoken.google.com/{aud}";
        if (!string.Equals(iss, expectedIssuer, StringComparison.Ordinal))
        {
            logger.LogWarning("Firebase ID token issuer rejected.");
            return null;
        }

        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        if (!TryGetInt64(root, "exp", out var exp) || exp <= now)
        {
            logger.LogWarning("Firebase ID token is expired.");
            return null;
        }

        if (!TryGetInt64(root, "iat", out var iat) || iat > now + ClockSkewSeconds)
        {
            logger.LogWarning("Firebase ID token issued-at timestamp is invalid.");
            return null;
        }

        if (TryGetInt64(root, "auth_time", out var authTime) && authTime > now + ClockSkewSeconds)
        {
            return null;
        }

        var email = GetString(root, "email")?.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email))
        {
            logger.LogWarning("Firebase ID token did not contain an email address.");
            return null;
        }

        if (root.TryGetProperty("email_verified", out var verifiedEl))
        {
            var isVerified = verifiedEl.ValueKind switch
            {
                JsonValueKind.True => true,
                JsonValueKind.String => string.Equals(verifiedEl.GetString(), "true", StringComparison.OrdinalIgnoreCase),
                _ => false,
            };
            if (!isVerified)
            {
                logger.LogWarning("Firebase ID token email is not verified.");
                return null;
            }
        }

        var name = GetString(root, "name");
        if (string.IsNullOrWhiteSpace(name))
        {
            name = email.Split('@')[0];
        }

        var picture = GetString(root, "picture") ?? string.Empty;
        var googleSubject = ExtractGoogleSubject(root) ?? sub;

        return new VerifiedGoogleIdentity(googleSubject, email, name.Trim(), picture.Trim());
    }

    private static string? ExtractGoogleSubject(JsonElement root)
    {
        if (!root.TryGetProperty("firebase", out var firebaseEl) || firebaseEl.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        if (!firebaseEl.TryGetProperty("identities", out var identitiesEl) ||
            identitiesEl.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        if (identitiesEl.TryGetProperty("google.com", out var googleIds) &&
            googleIds.ValueKind == JsonValueKind.Array)
        {
            foreach (var entry in googleIds.EnumerateArray())
            {
                if (entry.ValueKind == JsonValueKind.String && !string.IsNullOrWhiteSpace(entry.GetString()))
                {
                    return entry.GetString()!.Trim();
                }
            }
        }

        return null;
    }

    private static bool VerifySignature(string certPem, byte[] signedBytes, byte[] signatureBytes)
    {
        using var cert = X509Certificate2.CreateFromPem(certPem);
        using var rsa = cert.GetRSAPublicKey();
        return rsa is not null &&
               rsa.VerifyData(signedBytes, signatureBytes, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
    }

    private async Task<string?> GetCertificatePemAsync(string kid, CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        if (now < _certsExpiresAt && _cachedCerts.TryGetValue(kid, out var cachedPem))
        {
            return cachedPem;
        }

        await _certLock.WaitAsync(cancellationToken);
        try
        {
            now = DateTimeOffset.UtcNow;
            if (now < _certsExpiresAt && _cachedCerts.TryGetValue(kid, out cachedPem))
            {
                return cachedPem;
            }

            var client = httpClientFactory.CreateClient("GoogleOAuth");
            using var response = await client.GetAsync(CertsUrl, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("Failed to fetch Firebase public keys: {StatusCode}", (int)response.StatusCode);
                return null;
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            var parsed = await JsonSerializer.DeserializeAsync<Dictionary<string, string>>(
                stream,
                cancellationToken: cancellationToken);
            if (parsed is null || parsed.Count == 0)
            {
                return null;
            }

            var maxAge = response.Headers.CacheControl?.MaxAge ?? TimeSpan.FromHours(1);
            _cachedCerts = parsed;
            _certsExpiresAt = DateTimeOffset.UtcNow.Add(maxAge);

            return _cachedCerts.TryGetValue(kid, out var freshPem) ? freshPem : null;
        }
        finally
        {
            _certLock.Release();
        }
    }

    private static string? GetString(JsonElement root, string name) =>
        root.TryGetProperty(name, out var prop) && prop.ValueKind == JsonValueKind.String
            ? prop.GetString()
            : null;

    private static bool TryGetInt64(JsonElement root, string name, out long value)
    {
        value = 0;
        return root.TryGetProperty(name, out var prop) &&
               prop.ValueKind == JsonValueKind.Number &&
               prop.TryGetInt64(out value);
    }
}
