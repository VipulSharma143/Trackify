using Microsoft.Extensions.Options;
using MongoDB.Driver;
using Trackify.Api.Configuration;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Services.Implementations;

public sealed class MongoDatabaseProvider(IOptions<DatabaseSettings> settings) : IMongoDatabaseProvider
{
    private readonly Lock _lock = new();
    private IMongoDatabase? _database;

    public IMongoDatabase GetDatabase()
    {
        if (_database is not null)
        {
            return _database;
        }

        lock (_lock)
        {
            if (_database is not null)
            {
                return _database;
            }

            var value = settings.Value;
            var clientSettings = MongoClientSettings.FromConnectionString(value.ConnectionString);
            clientSettings.ServerSelectionTimeout = TimeSpan.FromSeconds(value.ServerSelectionTimeoutSeconds);
            var client = new MongoClient(clientSettings);
            _database = client.GetDatabase(value.Name);
            return _database;
        }
    }
}
