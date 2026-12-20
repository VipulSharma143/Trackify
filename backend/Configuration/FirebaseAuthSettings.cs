namespace Trackify.Api.Configuration;

/// <summary>Public Firebase Web SDK &amp; token verification settings loaded from .env or configuration.</summary>
public sealed class FirebaseAuthSettings
{
    public const string SectionName = "FirebaseAuth";

    public string ProjectId { get; set; } = string.Empty;

    public string ApiKey { get; set; } = string.Empty;

    public string AuthDomain { get; set; } = string.Empty;

    public string AppId { get; set; } = string.Empty;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ProjectId) &&
        !string.IsNullOrWhiteSpace(ApiKey) &&
        !string.IsNullOrWhiteSpace(AuthDomain) &&
        !string.IsNullOrWhiteSpace(AppId);
}
