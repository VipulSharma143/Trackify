namespace Trackify.Api.Extensions;

public static class EnvironmentExtensions
{
    /// <summary>
    /// Loads key=value pairs from a local .env file (in content root or parent monorepo root)
    /// without overriding already-set OS environment variables.
    /// </summary>
    public static IConfigurationBuilder AddLocalEnvFile(
        this IConfigurationBuilder configuration,
        string contentRootPath)
    {
        var candidates = new[]
        {
            Path.Combine(contentRootPath, ".env"),
            Path.GetFullPath(Path.Combine(contentRootPath, "..", ".env")),
        };

        var envPath = candidates.FirstOrDefault(File.Exists);
        if (envPath is null)
        {
            return configuration;
        }

        var loaded = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);

        foreach (var rawLine in File.ReadAllLines(envPath))
        {
            var line = rawLine.Trim();
            if (line.Length == 0 || line.StartsWith('#'))
            {
                continue;
            }

            if (line.StartsWith("export ", StringComparison.OrdinalIgnoreCase))
            {
                line = line["export ".Length..].TrimStart();
            }

            var eqIndex = line.IndexOf('=');
            if (eqIndex <= 0)
            {
                continue;
            }

            var key = line[..eqIndex].Trim();
            var value = line[(eqIndex + 1)..].Trim();

            if (value.Length >= 2 &&
                ((value.StartsWith('"') && value.EndsWith('"')) ||
                 (value.StartsWith('\'') && value.EndsWith('\''))))
            {
                value = value[1..^1];
            }

            if (key.Length == 0 || !string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)))
            {
                continue;
            }

            // ASP.NET Core configuration maps "__" to ":" in keys (e.g., Database__ConnectionString).
            loaded[key.Replace("__", ":", StringComparison.Ordinal)] = value;
            Environment.SetEnvironmentVariable(key, value);
        }

        if (loaded.Count > 0)
        {
            configuration.AddInMemoryCollection(loaded);
        }

        return configuration;
    }
}
