using System.ComponentModel.DataAnnotations;

namespace Trackify.Api.Configuration;

/// <summary>
/// MongoDB settings. <see cref="Name"/> lives in appsettings.json.
/// <see cref="ConnectionString"/> may contain credentials (e.g. a MongoDB Atlas URI), so outside of local
/// development it must come from user-secrets or the environment variable Database__ConnectionString.
/// Never commit it.
/// </summary>
public sealed class DatabaseSettings
{
    public const string SectionName = "Database";

    [Required]
    public string ConnectionString { get; set; } = "mongodb://localhost:27017";

    [Required]
    public string Name { get; set; } = "trackify_dev";

    /// <summary>Seconds to wait for a reachable server, so an outage is reported quickly.</summary>
    [Range(1, 60)]
    public int ServerSelectionTimeoutSeconds { get; set; } = 5;
}
