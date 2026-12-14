using System.ComponentModel.DataAnnotations;

namespace Trackify.Api.Configuration;

/// <summary>Settings for signing API bearer session tokens issued after Google verification.</summary>
public sealed class AuthSessionSettings
{
    public const string SectionName = "AuthSession";

    /// <summary>HMAC-SHA256 signing secret (supply via .env or user-secrets in non-dev environments).</summary>
    public string SigningKey { get; set; } = string.Empty;

    [Range(1, 365)]
    public int TokenLifetimeDays { get; set; } = 30;
}
