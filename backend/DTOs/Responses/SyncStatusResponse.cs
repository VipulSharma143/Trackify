namespace Trackify.Api.DTOs.Responses;

/// <summary>Lightweight cloud sync status metadata for the signed-in user.</summary>
public sealed record SyncStatusResponse(
    string UserId,
    string Email,
    bool HasCloudSnapshot,
    DateTime? LastSyncedAtUtc,
    int RecordCount);
