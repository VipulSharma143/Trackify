namespace Trackify.Api.DTOs.Responses;

/// <summary>MongoDB readiness and collection foundation metadata for GET /api/system/storage.</summary>
public sealed record MongoStorageOverviewResponse(
    string Status,
    string Provider,
    string DatabaseName,
    long? LatencyMs,
    IReadOnlyList<string> ExistingCollections,
    IReadOnlyList<string> SyncReadyCollections,
    DateTime Timestamp);
