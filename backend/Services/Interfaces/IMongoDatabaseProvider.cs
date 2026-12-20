using MongoDB.Driver;

namespace Trackify.Api.Services.Interfaces;

/// <summary>Provides lazy access to the configured MongoDB database without failing startup or health probes on DNS/network outages.</summary>
public interface IMongoDatabaseProvider
{
    IMongoDatabase GetDatabase();
}
