using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.Extensions.Options;
using Trackify.Api.Configuration;
using Trackify.Api.DTOs.Requests;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Services.Implementations;

public sealed class GoogleTokenVerifier(
    IHttpClientFactory httpClientFactory,
    IOptions<GoogleAuthSettings> settings,
    ILogger<GoogleTokenVerifier> logger) : IGoogleTokenVerifier
{
    public async Task<VerifiedGoogleIdentity?> VerifyAsync(
        GoogleLoginRequest request,
        CancellationToken cancellationToken)
    {
        var client = httpClientFactory.CreateClient("GoogleOAuth");

        if (!string.IsNullOrWhiteSpace(request.AuthorizationCode))
        {
            return await VerifyAuthorizationCodeAsync(client, request, cancellationToken);
        }

        if (!string.IsNullOrWhiteSpace(request.IdToken))
        {
            return await VerifyIdTokenAsync(client, request.IdToken.Trim(), cancellationToken);
        }

        if (!string.IsNullOrWhiteSpace(request.AccessToken))
        {
            return await VerifyAccessTokenAsync(client, request.AccessToken.Trim(), cancellationToken);
        }

        return null;
    }

    private async Task<VerifiedGoogleIdentity?> VerifyAuthorizationCodeAsync(
        HttpClient client,
        GoogleLoginRequest request,
        CancellationToken cancellationToken)
    {
        var resolvedClientId = !string.IsNullOrWhiteSpace(request.ClientId)
            ? request.ClientId.Trim()
            : settings.Value.ClientIds.FirstOrDefault();

        if (string.IsNullOrWhiteSpace(resolvedClientId) || string.IsNullOrWhiteSpace(request.RedirectUri))
        {
            return null;
        }

        if (settings.Value.ClientIds.Length > 0 &&
            !settings.Value.ClientIds.Contains(resolvedClientId, StringComparer.Ordinal))
        {
            logger.LogWarning("Google authorization code used an unconfigured clientId.");
            return null;
        }

        var formFields = new Dictionary<string, string>
        {
            ["code"] = request.AuthorizationCode!.Trim(),
            ["client_id"] = resolvedClientId,
            ["redirect_uri"] = request.RedirectUri.Trim(),
            ["grant_type"] = "authorization_code",
        };

        if (!string.IsNullOrWhiteSpace(request.CodeVerifier))
        {
            formFields["code_verifier"] = request.CodeVerifier.Trim();
        }

        if (!string.IsNullOrWhiteSpace(settings.Value.ClientSecret))
        {
            formFields["client_secret"] = settings.Value.ClientSecret.Trim();
        }

        using var form = new FormUrlEncodedContent(formFields);
        using var response = await client.PostAsync(
            "https://oauth2.googleapis.com/token",
            form,
            cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Google token exchange failed with status {StatusCode}", (int)response.StatusCode);
            return null;
        }

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
        var root = doc.RootElement;

        var idToken = GetString(root, "id_token");
        if (!string.IsNullOrWhiteSpace(idToken))
        {
            return await VerifyIdTokenAsync(client, idToken, cancellationToken);
        }

        var accessToken = GetString(root, "access_token");
        return !string.IsNullOrWhiteSpace(accessToken)
            ? await VerifyAccessTokenAsync(client, accessToken, cancellationToken)
            : null;
    }

    private async Task<VerifiedGoogleIdentity?> VerifyIdTokenAsync(
        HttpClient client,
        string idToken,
        CancellationToken cancellationToken)
    {
        var url = $"https://oauth2.googleapis.com/tokeninfo?id_token={Uri.EscapeDataString(idToken)}";
        using var response = await client.GetAsync(url, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Google tokeninfo verification failed with status {StatusCode}", (int)response.StatusCode);
            return null;
        }

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
        var root = doc.RootElement;

        if (!IsAudienceAllowed(GetString(root, "aud")))
        {
            logger.LogWarning("Google ID token audience rejected.");
            return null;
        }

        return ParseIdentity(root);
    }

    private async Task<VerifiedGoogleIdentity?> VerifyAccessTokenAsync(
        HttpClient client,
        string accessToken,
        CancellationToken cancellationToken)
    {
        if (settings.Value.ClientIds.Length > 0)
        {
            var infoUrl = $"https://oauth2.googleapis.com/tokeninfo?access_token={Uri.EscapeDataString(accessToken)}";
            using var infoResp = await client.GetAsync(infoUrl, cancellationToken);
            if (!infoResp.IsSuccessStatusCode)
            {
                return null;
            }
            await using var infoStream = await infoResp.Content.ReadAsStreamAsync(cancellationToken);
            using var infoDoc = await JsonDocument.ParseAsync(infoStream, cancellationToken: cancellationToken);
            if (!IsAudienceAllowed(GetString(infoDoc.RootElement, "aud")))
            {
                logger.LogWarning("Google access token audience rejected.");
                return null;
            }
        }

        using var req = new HttpRequestMessage(HttpMethod.Get, "https://www.googleapis.com/oauth2/v3/userinfo");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        using var response = await client.SendAsync(req, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Google userinfo lookup failed with status {StatusCode}", (int)response.StatusCode);
            return null;
        }

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
        return ParseIdentity(doc.RootElement);
    }

    private bool IsAudienceAllowed(string? audience)
    {
        var configured = settings.Value.ClientIds;
        if (configured.Length == 0)
        {
            return true;
        }

        return !string.IsNullOrWhiteSpace(audience) &&
               configured.Contains(audience, StringComparer.Ordinal);
    }

    private static VerifiedGoogleIdentity? ParseIdentity(JsonElement root)
    {
        var sub = GetString(root, "sub");
        var email = GetString(root, "email");
        if (string.IsNullOrWhiteSpace(sub) || string.IsNullOrWhiteSpace(email))
        {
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
                return null;
            }
        }

        var name = GetString(root, "name");
        if (string.IsNullOrWhiteSpace(name))
        {
            name = email.Split('@')[0];
        }

        var picture = GetString(root, "picture") ?? string.Empty;
        return new VerifiedGoogleIdentity(sub, email.Trim().ToLowerInvariant(), name.Trim(), picture.Trim());
    }

    private static string? GetString(JsonElement root, string name) =>
        root.TryGetProperty(name, out var prop) && prop.ValueKind == JsonValueKind.String
            ? prop.GetString()
            : null;
}
