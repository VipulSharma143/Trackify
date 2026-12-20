using System.Diagnostics;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;
using Trackify.Api.Configuration;
using Trackify.Api.DTOs.Responses;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Services.Implementations;

public sealed class MongoDiagnosticsService(
    IMongoDatabaseProvider databaseProvider,
    IOptions<DatabaseSettings> settings,
    ILogger<MongoDiagnosticsService> logger) : IMongoDiagnosticsService
{
    private const string DatabaseProvider = "MongoDB";

    private static readonly IReadOnlyList<string> SyncReadyCollections =
    [
        "categories",
        "payment_methods",
        "transactions",
        "budgets",
        "recurring_rules",
        "reminders",
        "tasks",
        "habits",
        "habit_logs",
        "events",
        "notes",
        "goals",
        "groups",
    ];

    public async Task<MongoStorageOverviewResponse> GetStorageOverviewAsync(CancellationToken cancellationToken)
    {
        var stopwatch = Stopwatch.StartNew();
        var connected = false;
        var existingCollections = new List<string>();

        try
        {
            var database = databaseProvider.GetDatabase();
            await database.RunCommandAsync<BsonDocument>(
                new BsonDocument("ping", 1),
                cancellationToken: cancellationToken);

            using var cursor = await database.ListCollectionNamesAsync(cancellationToken: cancellationToken);
            existingCollections = await cursor.ToListAsync(cancellationToken);
            existingCollections.Sort(StringComparer.Ordinal);
            connected = true;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            // Never log or return connection strings or internal details.
            logger.LogWarning("MongoDB storage inspection failed: {ExceptionType}", ex.GetType().Name);
        }
        finally
        {
            stopwatch.Stop();
        }

        return new MongoStorageOverviewResponse(
            connected ? HealthStatuses.Healthy : HealthStatuses.Unhealthy,
            DatabaseProvider,
            settings.Value.Name,
            connected ? stopwatch.ElapsedMilliseconds : null,
            existingCollections,
            SyncReadyCollections,
            DateTime.UtcNow);
    }
}
