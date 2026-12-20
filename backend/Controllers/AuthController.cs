using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Trackify.Api.Configuration;
using Trackify.Api.DTOs.Requests;
using Trackify.Api.DTOs.Responses;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    IOptions<GoogleAuthSettings> googleAuthSettings,
    IOptions<FirebaseAuthSettings> firebaseAuthSettings) : ControllerBase
{
    /// <summary>Returns configured public Google OAuth and Firebase client settings.</summary>
    [HttpGet("config")]
    [ProducesResponseType(typeof(GoogleAuthConfigResponse), StatusCodes.Status200OK)]
    public ActionResult<GoogleAuthConfigResponse> GetConfig()
    {
        var clientId = googleAuthSettings.Value.ClientIds.FirstOrDefault()?.Trim() ?? string.Empty;
        var fb = firebaseAuthSettings.Value;
        var firebaseDto = new FirebasePublicConfigDto(
            fb.IsConfigured,
            fb.ApiKey.Trim(),
            fb.AuthDomain.Trim(),
            fb.ProjectId.Trim(),
            fb.AppId.Trim());

        return Ok(new GoogleAuthConfigResponse(
            !string.IsNullOrEmpty(clientId) || fb.IsConfigured,
            clientId,
            firebaseDto));
    }

    /// <summary>Verifies Google or Firebase login (Firebase ID token, Google ID token, access token, or PKCE code) and stores email, name, and picture.</summary>
    [HttpPost("google")]
    [ProducesResponseType(typeof(AuthSessionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthSessionResponse>> SignInWithGoogle(
        [FromBody] GoogleLoginRequest request,
        [FromServices] IAuthService authService,
        CancellationToken cancellationToken)
    {
        var session = await authService.SignInWithGoogleAsync(request, cancellationToken);
        return session is null ? Unauthorized() : Ok(session);
    }

    /// <summary>Verifies a Firebase ID token from Google Sign-In and stores verified email, name, and picture.</summary>
    [HttpPost("firebase")]
    [ProducesResponseType(typeof(AuthSessionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthSessionResponse>> SignInWithFirebase(
        [FromBody] GoogleLoginRequest request,
        [FromServices] IAuthService authService,
        CancellationToken cancellationToken)
    {
        var firebaseRequest = !string.IsNullOrWhiteSpace(request.FirebaseIdToken)
            ? request
            : request with { FirebaseIdToken = request.IdToken };
        var session = await authService.SignInWithGoogleAsync(firebaseRequest, cancellationToken);
        return session is null ? Unauthorized() : Ok(session);
    }

    /// <summary>Returns the currently signed-in user's Google profile.</summary>
    [HttpGet("me")]
    [ProducesResponseType(typeof(GoogleUserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<GoogleUserDto>> GetMe(
        [FromServices] IAuthService authService,
        [FromServices] ISessionTokenService tokenService,
        CancellationToken cancellationToken)
    {
        var principal = tokenService.ValidateRequest(Request);
        if (principal is null)
        {
            return Unauthorized();
        }

        var profile = await authService.GetUserProfileAsync(principal.UserId, cancellationToken);
        return profile is null ? Unauthorized() : Ok(profile);
    }

    /// <summary>Acknowledges client sign-out cleanly.</summary>
    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult Logout() => Ok(new { signedOut = true });
}
