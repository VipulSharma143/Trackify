using MongoDB.Bson.Serialization.Attributes;

namespace Trackify.Api.Models;

/// <summary>MongoDB document storing a single user's Google account profile.</summary>
public sealed class UserAccountDocument
{
    [BsonId]
    public string Id { get; set; } = string.Empty;

    [BsonElement("googleSubject")]
    public string GoogleSubject { get; set; } = string.Empty;

    [BsonElement("email")]
    public string Email { get; set; } = string.Empty;

    [BsonElement("name")]
    public string Name { get; set; } = string.Empty;

    [BsonElement("pictureUrl")]
    public string PictureUrl { get; set; } = string.Empty;

    [BsonElement("createdAtUtc")]
    public DateTime CreatedAtUtc { get; set; }

    [BsonElement("updatedAtUtc")]
    public DateTime UpdatedAtUtc { get; set; }

    [BsonElement("lastLoginAtUtc")]
    public DateTime LastLoginAtUtc { get; set; }
}
