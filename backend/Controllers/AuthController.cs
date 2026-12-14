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
    IAuthService authService,
    ISessionTokenService tokenService,
    IOptions<GoogleAuthSettings> googleAuthSettings) : ControllerBase
{
    /// <summary>Returns the configured public Google OAuth Client ID so the client never needs hardcoded IDs.</summary>
    [HttpGet("config")]
    [ProducesResponseType(typeof(GoogleAuthConfigResponse), StatusCodes.Status200OK)]
    public ActionResult<GoogleAuthConfigResponse> GetConfig()
    {
        var clientId = googleAuthSettings.Value.ClientIds.FirstOrDefault()?.Trim() ?? string.Empty;
        return Ok(new GoogleAuthConfigResponse(!string.IsNullOrEmpty(clientId), clientId));
    }
    /// <summary>Verifies Google login (ID token, access token, or PKCE code) and stores email, name, and picture.</summary>
    [HttpPost("google")]
    [ProducesResponseType(typeof(AuthSessionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthSessionResponse>> SignInWithGoogle(
        [FromBody] GoogleLoginRequest request,
        CancellationToken cancellationToken)
    {
        var session = await authService.SignInWithGoogleAsync(request, cancellationToken);
        return session is null ? Unauthorized() : Ok(session);
    }

    /// <summary>Returns the currently signed-in user's Google profile.</summary>
    [HttpGet("me")]
    [ProducesResponseType(typeof(GoogleUserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<GoogleUserDto>> GetMe(CancellationToken cancellationToken)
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
