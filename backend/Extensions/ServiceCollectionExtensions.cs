using Trackify.Api.Services.Implementations;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        // Stateless and its dependencies are singletons, so one shared instance is enough.
        services.AddSingleton<IHealthService, HealthService>();
        services.AddSingleton<IMongoDiagnosticsService, MongoDiagnosticsService>();
        return services;
    }

    public static IServiceCollection AddSwaggerDocumentation(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen();
        return services;
    }
}
