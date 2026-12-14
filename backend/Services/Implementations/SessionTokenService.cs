using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using Trackify.Api.Configuration;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Services.Implementations;

public sealed class SessionTokenService : ISessionTokenService
{
    private static readonly byte[] EphemeralDevKey = RandomNumberGenerator.GetBytes(32);

    private readonly byte[] _signingKey;
    private readonly int _lifetimeDays;

    public SessionTokenService(
        IOptions<AuthSessionSettings> settings,
        IHostEnvironment environment)
    {
        var configured = settings.Value.SigningKey?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(configured))
        {
            if (!environment.IsDevelopment())
            {
                throw new InvalidOperationException(
                    "AuthSession:SigningKey must be configured outside Development.");
            }
            _signingKey = EphemeralDevKey;
        }
        else
        {
            _signingKey = SHA256.HashData(Encoding.UTF8.GetBytes(configured));
        }

        _lifetimeDays = Math.Clamp(settings.Value.TokenLifetimeDays, 1, 365);
    }

    public (string Token, DateTime ExpiresAtUtc) IssueToken(string userId, string email)
    {
        var now = DateTimeOffset.UtcNow;
        var expires = now.AddDays(_lifetimeDays);

        var header = Base64UrlTextEncoder.Encode(
            Encoding.UTF8.GetBytes("""{"alg":"HS256","typ":"JWT"}"""));
        var payloadJson = JsonSerializer.Serialize(new TokenPayload(
            userId,
            email,
            now.ToUnixTimeSeconds(),
            expires.ToUnixTimeSeconds()));
        var payload = Base64UrlTextEncoder.Encode(Encoding.UTF8.GetBytes(payloadJson));

        var signingInput = $"{header}.{payload}";
        var sig = ComputeSignature(signingInput);
        return ($"{signingInput}.{sig}", expires.UtcDateTime);
    }

    public AuthenticatedPrincipal? ValidateRequest(HttpRequest request)
    {
        if (!request.Headers.TryGetValue("Authorization", out var headerValues))
        {
            return null;
        }

        var raw = headerValues.FirstOrDefault();
        if (string.IsNullOrWhiteSpace(raw) ||
            !raw.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var token = raw["Bearer ".Length..].Trim();
        var parts = token.Split('.');
        if (parts.Length != 3)
        {
            return null;
        }

        var expectedSig = ComputeSignatureBytes($"{parts[0]}.{parts[1]}");
        byte[] actualSig;
        try
        {
            actualSig = Base64UrlTextEncoder.Decode(parts[2]);
        }
        catch
        {
            return null;
        }

        if (actualSig.Length != expectedSig.Length ||
            !CryptographicOperations.FixedTimeEquals(actualSig, expectedSig))
        {
            return null;
        }

        try
        {
            var json = Encoding.UTF8.GetString(Base64UrlTextEncoder.Decode(parts[1]));
            var payload = JsonSerializer.Deserialize<TokenPayload>(json);
            if (payload is null ||
                string.IsNullOrWhiteSpace(payload.sub) ||
                string.IsNullOrWhiteSpace(payload.email) ||
                payload.exp <= DateTimeOffset.UtcNow.ToUnixTimeSeconds())
            {
                return null;
            }
            return new AuthenticatedPrincipal(payload.sub, payload.email);
        }
        catch
        {
            return null;
        }
    }

    private string ComputeSignature(string signingInput) =>
        Base64UrlTextEncoder.Encode(ComputeSignatureBytes(signingInput));

    private byte[] ComputeSignatureBytes(string signingInput)
    {
        using var hmac = new HMACSHA256(_signingKey);
        return hmac.ComputeHash(Encoding.UTF8.GetBytes(signingInput));
    }

    private sealed record TokenPayload(string sub, string email, long iat, long exp);
}
