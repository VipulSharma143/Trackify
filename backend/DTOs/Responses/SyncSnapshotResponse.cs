using System.Text.Json;

namespace Trackify.Api.DTOs.Responses;

/// <summary>Synced single-user workspace snapshot returned from MongoDB.</summary>
public sealed record SyncSnapshotResponse(
    int SchemaVersion,
    bool HasCloudSnapshot,
    DateTime? LastSyncedAtUtc,
    int RecordCount,
    JsonElement Preferences,
    JsonElement Categories,
    JsonElement PaymentMethods,
    JsonElement Transactions,
    JsonElement Budgets,
    JsonElement RecurringRules,
    JsonElement Reminders,
    JsonElement Tasks,
    JsonElement Habits,
    JsonElement HabitLogs,
    JsonElement Events,
    JsonElement Notes,
    JsonElement Goals);
