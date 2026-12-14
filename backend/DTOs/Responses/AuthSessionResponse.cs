namespace Trackify.Api.DTOs.Responses;

/// <summary>Signed Avora API session returned after verifying Google login.</summary>
public sealed record AuthSessionResponse(
    string AccessToken,
    DateTime ExpiresAtUtc,
    GoogleUserDto User);
