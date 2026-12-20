using System.Reflection;
using System.Runtime.InteropServices;
using MongoDB.Bson;
using MongoDB.Driver;
using Trackify.Api.DTOs.Responses;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Services.Implementations;

public sealed class HealthService(
    IMongoDatabaseProvider databaseProvider,
    IHostEnvironment environment,
    ILogger<HealthService> logger) : IHealthService
{
    private const string ApplicationName = "trackify-api";
    private const string ApiVersion = "v1";
    private const string DatabaseProvider = "MongoDB";

    private static readonly string Version =
        Assembly.GetExecutingAssembly().GetName().Version?.ToString(3) ?? "0.0.0";

    // Does not touch the database, so it stays "Healthy" while MongoDB is down.
    public HealthResponse GetHealth() =>
        new(HealthStatuses.Healthy, ApplicationName, Version, DateTime.UtcNow);

    public async Task<DatabaseHealthResponse> GetDatabaseHealthAsync(CancellationToken cancellationToken)
    {
        var connected = false;
        try
        {
            var database = databaseProvider.GetDatabase();
            await database.RunCommandAsync<BsonDocument>(new BsonDocument("ping", 1), cancellationToken: cancellationToken);
            connected = true;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            // Log only the exception type; connection details are never exposed.
            logger.LogWarning("Database health check failed: {ExceptionType}", ex.GetType().Name);
        }

        return new DatabaseHealthResponse(
            connected ? HealthStatuses.Healthy : HealthStatuses.Unhealthy,
            DatabaseProvider,
            DateTime.UtcNow);
    }

    public SystemInfoResponse GetSystemInfo() =>
        new(ApplicationName, RuntimeInformation.FrameworkDescription, Version, environment.EnvironmentName, ApiVersion);
}
