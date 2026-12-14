namespace Trackify.Api.DTOs.Requests;

/// <summary>Google sign-in payload accepting an ID token, access token, or OAuth PKCE authorization code.</summary>
public sealed record GoogleLoginRequest(
    string? IdToken,
    string? AccessToken,
    string? AuthorizationCode,
    string? RedirectUri,
    string? CodeVerifier,
    string? ClientId);
