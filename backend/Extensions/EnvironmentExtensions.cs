namespace Trackify.Api.Extensions;

public static class EnvironmentExtensions
{
    /// <summary>
    /// Preloads key=value pairs from a local .env file into process environment variables
    /// before <see cref="WebApplication.CreateBuilder(string[])"/> runs so settings such as
    /// ASPNETCORE_ENVIRONMENT and ASPNETCORE_URLS take effect during host initialization.
    /// Existing OS environment variables are never overwritten.
    /// </summary>
    public static void PreloadLocalEnvFile()
    {
        var baseRoots = new[]
        {
            Directory.GetCurrentDirectory(),
            AppContext.BaseDirectory,
        };

        var envPath = FindEnvFile(baseRoots);
        if (envPath is null)
        {
            return;
        }

        foreach (var (key, value) in ParseEnvFile(envPath))
        {
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)))
            {
                Environment.SetEnvironmentVariable(key, value);
            }
        }
    }

    /// <summary>
    /// Loads key=value pairs from a local .env file (in content root or parent monorepo root)
    /// without overriding already-set OS environment variables.
    /// </summary>
    public static IConfigurationBuilder AddLocalEnvFile(
        this IConfigurationBuilder configuration,
        string contentRootPath)
    {
        var envPath = FindEnvFile([contentRootPath]);
        if (envPath is null)
        {
            return configuration;
        }

        var loaded = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);

        foreach (var (key, value) in ParseEnvFile(envPath))
        {
            if (!string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)))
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

    private static string? FindEnvFile(IEnumerable<string> roots)
    {
        foreach (var root in roots)
        {
            if (string.IsNullOrWhiteSpace(root))
            {
                continue;
            }

            var current = Path.GetFullPath(root);
            for (var depth = 0; depth < 5 && !string.IsNullOrEmpty(current); depth++)
            {
                var candidate = Path.Combine(current, ".env");
                if (File.Exists(candidate))
                {
                    return candidate;
                }

                var parent = Directory.GetParent(current);
                if (parent is null)
                {
                    break;
                }
                current = parent.FullName;
            }
        }

        return null;
    }

    private static IEnumerable<(string Key, string Value)> ParseEnvFile(string envPath)
    {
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

            if (key.Length > 0)
            {
                yield return (key, value);
            }
        }
    }
}
