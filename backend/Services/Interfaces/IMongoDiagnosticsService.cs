using Trackify.Api.DTOs.Responses;

namespace Trackify.Api.Services.Interfaces;

/// <summary>Inspects MongoDB connectivity, latency, and sync-ready collection metadata.</summary>
public interface IMongoDiagnosticsService
{
    Task<MongoStorageOverviewResponse> GetStorageOverviewAsync(CancellationToken cancellationToken);
}
