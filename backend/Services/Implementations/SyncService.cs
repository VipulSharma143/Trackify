using System.Text.Json;
using MongoDB.Bson;
using MongoDB.Bson.IO;
using MongoDB.Driver;
using Trackify.Api.DTOs.Requests;
using Trackify.Api.DTOs.Responses;
using Trackify.Api.Models;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Services.Implementations;

public sealed class SyncService(IMongoDatabaseProvider databaseProvider) : ISyncService
{
    private const string WorkspacesCollectionName = "user_workspaces";
    private static readonly JsonWriterSettings StrictJson = new()
    {
        OutputMode = JsonOutputMode.RelaxedExtendedJson,
    };

    private IMongoCollection<UserWorkspaceDocument> Workspaces =>
        databaseProvider.GetDatabase().GetCollection<UserWorkspaceDocument>(WorkspacesCollectionName);

    private int _indexesReady;

    public async Task<SyncStatusResponse> GetStatusAsync(
        string userId,
        string email,
        CancellationToken cancellationToken)
    {
        var doc = await Workspaces
            .Find(w => w.UserId == userId)
            .FirstOrDefaultAsync(cancellationToken);

        return doc is null
            ? new SyncStatusResponse(userId, email, false, null, 0)
            : new SyncStatusResponse(userId, email, true, doc.LastSyncedAtUtc, CountRecords(doc));
    }

    public async Task<SyncSnapshotResponse> GetSnapshotAsync(
        string userId,
        CancellationToken cancellationToken)
    {
        var doc = await Workspaces
            .Find(w => w.UserId == userId)
            .FirstOrDefaultAsync(cancellationToken);

        if (doc is null)
        {
            var emptyObj = ParseElement("{}");
            var emptyArr = ParseElement("[]");
            return new SyncSnapshotResponse(
                3,
                false,
                null,
                0,
                emptyObj,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr,
                emptyArr);
        }

        return ToResponse(doc);
    }

    public async Task<SyncSnapshotResponse> UpsertSnapshotAsync(
        string userId,
        SyncSnapshotRequest request,
        CancellationToken cancellationToken)
    {
        await EnsureIndexesAsync(cancellationToken);

        var now = DateTime.UtcNow;
        var prefs = ToBsonDocument(request.Preferences);
        // Never store local App Lock secrets in cloud snapshots.
        prefs.Remove("appLockPinHash");
        prefs.Remove("appLockPinSalt");

        var document = new UserWorkspaceDocument
        {
            Id = userId,
            UserId = userId,
            SchemaVersion = request.SchemaVersion > 0 ? request.SchemaVersion : 3,
            LastSyncedAtUtc = now,
            Preferences = prefs,
            Categories = ToBsonList(request.Categories),
            PaymentMethods = ToBsonList(request.PaymentMethods),
            Transactions = ToBsonList(request.Transactions),
            Budgets = ToBsonList(request.Budgets),
            RecurringRules = ToBsonList(request.RecurringRules),
            Reminders = ToBsonList(request.Reminders),
            Tasks = ToBsonList(request.Tasks),
            Habits = ToBsonList(request.Habits),
            HabitLogs = ToBsonList(request.HabitLogs),
            Events = ToBsonList(request.Events),
            Notes = ToBsonList(request.Notes),
            Goals = ToBsonList(request.Goals),
        };

        await Workspaces.ReplaceOneAsync(
            w => w.Id == userId,
            document,
            new ReplaceOptions { IsUpsert = true },
            cancellationToken);

        return ToResponse(document);
    }

    private async Task EnsureIndexesAsync(CancellationToken cancellationToken)
    {
        if (Interlocked.CompareExchange(ref _indexesReady, 1, 0) != 0)
        {
            return;
        }

        try
        {
            var index = new CreateIndexModel<UserWorkspaceDocument>(
                Builders<UserWorkspaceDocument>.IndexKeys.Ascending(w => w.UserId),
                new CreateIndexOptions { Unique = true, Name = "idx_workspaces_user_id" });
            await Workspaces.Indexes.CreateOneAsync(index, cancellationToken: cancellationToken);
        }
        catch
        {
            Interlocked.Exchange(ref _indexesReady, 0);
            throw;
        }
    }

    private static SyncSnapshotResponse ToResponse(UserWorkspaceDocument doc) =>
        new(
            doc.SchemaVersion,
            true,
            doc.LastSyncedAtUtc,
            CountRecords(doc),
            ToJsonElement(doc.Preferences),
            ToJsonElement(doc.Categories),
            ToJsonElement(doc.PaymentMethods),
            ToJsonElement(doc.Transactions),
            ToJsonElement(doc.Budgets),
            ToJsonElement(doc.RecurringRules),
            ToJsonElement(doc.Reminders),
            ToJsonElement(doc.Tasks),
            ToJsonElement(doc.Habits),
            ToJsonElement(doc.HabitLogs),
            ToJsonElement(doc.Events),
            ToJsonElement(doc.Notes),
            ToJsonElement(doc.Goals));

    private static int CountRecords(UserWorkspaceDocument doc) =>
        doc.Categories.Count +
        doc.PaymentMethods.Count +
        doc.Transactions.Count +
        doc.Budgets.Count +
        doc.RecurringRules.Count +
        doc.Reminders.Count +
        doc.Tasks.Count +
        doc.Habits.Count +
        doc.HabitLogs.Count +
        doc.Events.Count +
        doc.Notes.Count +
        doc.Goals.Count;

    private static BsonDocument ToBsonDocument(JsonElement element)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return new BsonDocument();
        }
        return BsonDocument.Parse(element.GetRawText());
    }

    private static List<BsonDocument> ToBsonList(JsonElement element)
    {
        if (element.ValueKind != JsonValueKind.Array)
        {
            return [];
        }

        var list = new List<BsonDocument>();
        foreach (var item in element.EnumerateArray())
        {
            if (item.ValueKind == JsonValueKind.Object)
            {
                list.Add(BsonDocument.Parse(item.GetRawText()));
            }
        }
        return list;
    }

    private static JsonElement ToJsonElement(BsonDocument document) =>
        ParseElement(document.ToJson(StrictJson));

    private static JsonElement ToJsonElement(List<BsonDocument> documents)
    {
        var itemsJson = string.Join(",", documents.Select(d => d.ToJson(StrictJson)));
        return ParseElement($"[{itemsJson}]");
    }

    private static JsonElement ParseElement(string json)
    {
        using var doc = JsonDocument.Parse(json);
        return doc.RootElement.Clone();
    }
}
