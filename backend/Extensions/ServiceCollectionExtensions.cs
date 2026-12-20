using Trackify.Api.Configuration;
using Trackify.Api.Services.Implementations;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddApplicationServices(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddOptions<GoogleAuthSettings>()
            .Bind(configuration.GetSection(GoogleAuthSettings.SectionName));
        services.AddOptions<FirebaseAuthSettings>()
            .Bind(configuration.GetSection(FirebaseAuthSettings.SectionName));
        services.AddOptions<AuthSessionSettings>()
            .Bind(configuration.GetSection(AuthSessionSettings.SectionName))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddHttpClient("GoogleOAuth", client =>
        {
            client.Timeout = TimeSpan.FromSeconds(10);
        });

        services.AddSingleton<IHealthService, HealthService>();
        services.AddSingleton<IMongoDiagnosticsService, MongoDiagnosticsService>();
        services.AddSingleton<IGoogleTokenVerifier, GoogleTokenVerifier>();
        services.AddSingleton<IFirebaseTokenVerifier, FirebaseTokenVerifier>();
        services.AddSingleton<ISessionTokenService, SessionTokenService>();
        services.AddSingleton<IAuthService, AuthService>();
        services.AddSingleton<ISyncService, SyncService>();
        return services;
    }

    public static IServiceCollection AddSwaggerDocumentation(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen();
        return services;
    }
}
