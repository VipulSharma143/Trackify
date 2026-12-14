using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Trackify.Api.Models;

/// <summary>MongoDB document storing all personal finance and life records for a single user.</summary>
public sealed class UserWorkspaceDocument
{
    [BsonId]
    public string Id { get; set; } = string.Empty;

    [BsonElement("userId")]
    public string UserId { get; set; } = string.Empty;

    [BsonElement("schemaVersion")]
    public int SchemaVersion { get; set; } = 3;

    [BsonElement("lastSyncedAtUtc")]
    public DateTime LastSyncedAtUtc { get; set; }

    [BsonElement("preferences")]
    public BsonDocument Preferences { get; set; } = new();

    [BsonElement("categories")]
    public List<BsonDocument> Categories { get; set; } = [];

    [BsonElement("paymentMethods")]
    public List<BsonDocument> PaymentMethods { get; set; } = [];

    [BsonElement("transactions")]
    public List<BsonDocument> Transactions { get; set; } = [];

    [BsonElement("budgets")]
    public List<BsonDocument> Budgets { get; set; } = [];

    [BsonElement("recurringRules")]
    public List<BsonDocument> RecurringRules { get; set; } = [];

    [BsonElement("reminders")]
    public List<BsonDocument> Reminders { get; set; } = [];

    [BsonElement("tasks")]
    public List<BsonDocument> Tasks { get; set; } = [];

    [BsonElement("habits")]
    public List<BsonDocument> Habits { get; set; } = [];

    [BsonElement("habitLogs")]
    public List<BsonDocument> HabitLogs { get; set; } = [];

    [BsonElement("events")]
    public List<BsonDocument> Events { get; set; } = [];

    [BsonElement("notes")]
    public List<BsonDocument> Notes { get; set; } = [];

    [BsonElement("goals")]
    public List<BsonDocument> Goals { get; set; } = [];
}
