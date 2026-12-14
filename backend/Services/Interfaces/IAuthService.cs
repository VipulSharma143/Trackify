using Trackify.Api.DTOs.Requests;
using Trackify.Api.DTOs.Responses;

namespace Trackify.Api.Services.Interfaces;

/// <summary>Handles Google single-user sign-in and profile retrieval in MongoDB.</summary>
public interface IAuthService
{
    Task<AuthSessionResponse?> SignInWithGoogleAsync(
        GoogleLoginRequest request,
        CancellationToken cancellationToken);

    Task<GoogleUserDto?> GetUserProfileAsync(
        string userId,
        CancellationToken cancellationToken);
}
