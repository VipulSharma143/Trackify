using Trackify.Api.Configuration;
using Trackify.Api.Services.Implementations;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Extensions;

public static class DatabaseExtensions
{
    public static IServiceCollection AddDatabase(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<DatabaseSettings>()
            .Bind(configuration.GetSection(DatabaseSettings.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        // Defer MongoClientSettings.FromConnectionString until a database call runs so
        // /api/health and /api/auth/config stay responsive even when SRV DNS is unreachable.
        services.AddSingleton<IMongoDatabaseProvider, MongoDatabaseProvider>();
        return services;
    }
}
