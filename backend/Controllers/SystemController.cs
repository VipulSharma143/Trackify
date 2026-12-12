using Microsoft.AspNetCore.Mvc;
using Trackify.Api.DTOs.Responses;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Controllers;

[ApiController]
[Route("api/system")]
public sealed class SystemController(
    IHealthService healthService,
    IMongoDiagnosticsService mongoDiagnosticsService) : ControllerBase
{
    /// <summary>Application, runtime, environment and API version information.</summary>
    [HttpGet("info")]
    [ProducesResponseType(typeof(SystemInfoResponse), StatusCodes.Status200OK)]
    public ActionResult<SystemInfoResponse> GetInfo() => Ok(healthService.GetSystemInfo());

    /// <summary>MongoDB storage readiness, latency, and sync-ready collection schemas.</summary>
    [HttpGet("storage")]
    [ProducesResponseType(typeof(MongoStorageOverviewResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(MongoStorageOverviewResponse), StatusCodes.Status503ServiceUnavailable)]
    public async Task<ActionResult<MongoStorageOverviewResponse>> GetStorage(CancellationToken cancellationToken)
    {
        var overview = await mongoDiagnosticsService.GetStorageOverviewAsync(cancellationToken);
        return overview.Status == HealthStatuses.Healthy
            ? Ok(overview)
            : StatusCode(StatusCodes.Status503ServiceUnavailable, overview);
    }
}
