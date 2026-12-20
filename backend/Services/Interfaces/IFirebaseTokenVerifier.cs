namespace Trackify.Api.Services.Interfaces;

/// <summary>Verifies Firebase Authentication ID tokens and extracts verified Google sign-in details (email, name, picture).</summary>
public interface IFirebaseTokenVerifier
{
    Task<VerifiedGoogleIdentity?> VerifyAsync(
        string idToken,
        CancellationToken cancellationToken);
}
