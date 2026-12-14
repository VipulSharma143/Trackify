namespace Trackify.Api.DTOs.Responses;

/// <summary>Public profile information returned from verified Google login (email, name, picture).</summary>
public sealed record GoogleUserDto(
    string Id,
    string Email,
    string Name,
    string PictureUrl,
    DateTime LastLoginAtUtc);
