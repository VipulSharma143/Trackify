using System.Text.Json;

namespace Trackify.Api.DTOs.Requests;

/// <summary>Full single-user local workspace snapshot uploaded for cloud persistence in MongoDB.</summary>
public sealed record SyncSnapshotRequest(
    int SchemaVersion,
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
