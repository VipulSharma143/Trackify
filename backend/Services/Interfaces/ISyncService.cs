using Trackify.Api.DTOs.Requests;
using Trackify.Api.DTOs.Responses;

namespace Trackify.Api.Services.Interfaces;

/// <summary>Persists and retrieves single-user workspace snapshots in MongoDB.</summary>
public interface ISyncService
{
    Task<SyncStatusResponse> GetStatusAsync(
        string userId,
        string email,
        CancellationToken cancellationToken);

    Task<SyncSnapshotResponse> GetSnapshotAsync(
        string userId,
        CancellationToken cancellationToken);

    Task<SyncSnapshotResponse> UpsertSnapshotAsync(
        string userId,
        SyncSnapshotRequest request,
        CancellationToken cancellationToken);
}
