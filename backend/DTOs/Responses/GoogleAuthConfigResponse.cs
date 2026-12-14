namespace Trackify.Api.DTOs.Responses;

/// <summary>Public Google OAuth client configuration for GET /api/auth/config (never includes secrets).</summary>
public sealed record GoogleAuthConfigResponse(bool Enabled, string ClientId);
