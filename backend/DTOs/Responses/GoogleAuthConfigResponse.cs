namespace Trackify.Api.DTOs.Responses;

/// <summary>Public Firebase Web SDK configuration returned from GET /api/auth/config (never includes backend secrets).</summary>
public sealed record FirebasePublicConfigDto(
    bool Enabled,
    string ApiKey,
    string AuthDomain,
    string ProjectId,
    string AppId);

/// <summary>Public Google OAuth &amp; Firebase client configuration for GET /api/auth/config (never includes secrets).</summary>
public sealed record GoogleAuthConfigResponse(
    bool Enabled,
    string ClientId,
    FirebasePublicConfigDto? Firebase = null);
