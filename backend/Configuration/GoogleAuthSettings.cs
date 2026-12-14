namespace Trackify.Api.Configuration;

/// <summary>Google OAuth 2.0 client IDs allowed to sign in to the API.</summary>
public sealed class GoogleAuthSettings
{
    public const string SectionName = "GoogleAuth";

    /// <summary>Allowed Google OAuth Client IDs (Web and Android). Leave empty during setup only if testing locally.</summary>
    public string[] ClientIds { get; set; } = [];

    /// <summary>Optional OAuth client secret used when exchanging authorization codes for Web clients.</summary>
    public string? ClientSecret { get; set; }
}
