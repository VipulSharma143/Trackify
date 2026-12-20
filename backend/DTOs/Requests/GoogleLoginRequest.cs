namespace Trackify.Api.DTOs.Requests;

/// <summary>Google or Firebase sign-in payload accepting a Firebase ID token, Google ID token, access token, or OAuth PKCE code.</summary>
public sealed record GoogleLoginRequest(
    string? IdToken = null,
    string? AccessToken = null,
    string? AuthorizationCode = null,
    string? RedirectUri = null,
    string? CodeVerifier = null,
    string? ClientId = null,
    string? FirebaseIdToken = null);
