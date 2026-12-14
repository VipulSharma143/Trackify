using Microsoft.AspNetCore.Mvc;
using Trackify.Api.DTOs.Requests;
using Trackify.Api.DTOs.Responses;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Controllers;

[ApiController]
[Route("api/sync")]
public sealed class SyncController(
    ISyncService syncService,
    ISessionTokenService tokenService) : ControllerBase
{
    /// <summary>Returns whether the signed-in user has a cloud snapshot stored in MongoDB.</summary>
    [HttpGet("status")]
    [ProducesResponseType(typeof(SyncStatusResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<SyncStatusResponse>> GetStatus(CancellationToken cancellationToken)
    {
        var principal = tokenService.ValidateRequest(Request);
        if (principal is null)
        {
            return Unauthorized();
        }

        return Ok(await syncService.GetStatusAsync(principal.UserId, principal.Email, cancellationToken));
    }

    /// <summary>Fetches the signed-in single user's personal finance and life workspace from MongoDB.</summary>
    [HttpGet("snapshot")]
    [ProducesResponseType(typeof(SyncSnapshotResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<SyncSnapshotResponse>> GetSnapshot(CancellationToken cancellationToken)
    {
        var principal = tokenService.ValidateRequest(Request);
        if (principal is null)
        {
            return Unauthorized();
        }

        return Ok(await syncService.GetSnapshotAsync(principal.UserId, cancellationToken));
    }

    /// <summary>Saves or updates the signed-in single user's personal finance and life workspace in MongoDB.</summary>
    [HttpPut("snapshot")]
    [ProducesResponseType(typeof(SyncSnapshotResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<SyncSnapshotResponse>> UpsertSnapshot(
        [FromBody] SyncSnapshotRequest request,
        CancellationToken cancellationToken)
    {
        var principal = tokenService.ValidateRequest(Request);
        if (principal is null)
        {
            return Unauthorized();
        }

        return Ok(await syncService.UpsertSnapshotAsync(principal.UserId, request, cancellationToken));
    }
}
