using Trackify.Api.DTOs.Requests;

namespace Trackify.Api.Services.Interfaces;

public sealed record VerifiedGoogleIdentity(
    string Subject,
    string Email,
    string Name,
    string PictureUrl);

/// <summary>Verifies Google OAuth credentials with Google endpoints and extracts email, name, and picture.</summary>
public interface IGoogleTokenVerifier
{
    Task<VerifiedGoogleIdentity?> VerifyAsync(
        GoogleLoginRequest request,
        CancellationToken cancellationToken);
}
