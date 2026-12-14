using MongoDB.Driver;
using Trackify.Api.DTOs.Requests;
using Trackify.Api.DTOs.Responses;
using Trackify.Api.Models;
using Trackify.Api.Services.Interfaces;

namespace Trackify.Api.Services.Implementations;

public sealed class AuthService(
    IMongoDatabase database,
    IGoogleTokenVerifier googleVerifier,
    ISessionTokenService tokenService) : IAuthService
{
    private const string UsersCollectionName = "users";
    private readonly IMongoCollection<UserAccountDocument> _users =
        database.GetCollection<UserAccountDocument>(UsersCollectionName);

    private int _indexesReady;

    public async Task<AuthSessionResponse?> SignInWithGoogleAsync(
        GoogleLoginRequest request,
        CancellationToken cancellationToken)
    {
        var identity = await googleVerifier.VerifyAsync(request, cancellationToken);
        if (identity is null)
        {
            return null;
        }

        await EnsureIndexesAsync(cancellationToken);

        var now = DateTime.UtcNow;
        var existing = await _users
            .Find(u => u.GoogleSubject == identity.Subject)
            .FirstOrDefaultAsync(cancellationToken);

        UserAccountDocument account;
        if (existing is null)
        {
            account = new UserAccountDocument
            {
                Id = $"usr_{Guid.NewGuid():N}",
                GoogleSubject = identity.Subject,
                Email = identity.Email,
                Name = identity.Name,
                PictureUrl = identity.PictureUrl,
                CreatedAtUtc = now,
                UpdatedAtUtc = now,
                LastLoginAtUtc = now,
            };
            await _users.InsertOneAsync(account, cancellationToken: cancellationToken);
        }
        else
        {
            var update = Builders<UserAccountDocument>.Update
                .Set(u => u.Email, identity.Email)
                .Set(u => u.Name, identity.Name)
                .Set(u => u.PictureUrl, identity.PictureUrl)
                .Set(u => u.UpdatedAtUtc, now)
                .Set(u => u.LastLoginAtUtc, now);

            await _users.UpdateOneAsync(
                u => u.Id == existing.Id,
                update,
                cancellationToken: cancellationToken);

            account = new UserAccountDocument
            {
                Id = existing.Id,
                GoogleSubject = existing.GoogleSubject,
                Email = identity.Email,
                Name = identity.Name,
                PictureUrl = identity.PictureUrl,
                CreatedAtUtc = existing.CreatedAtUtc,
                UpdatedAtUtc = now,
                LastLoginAtUtc = now,
            };
        }

        var (token, expiresAtUtc) = tokenService.IssueToken(account.Id, account.Email);
        return new AuthSessionResponse(token, expiresAtUtc, ToDto(account));
    }

    public async Task<GoogleUserDto?> GetUserProfileAsync(
        string userId,
        CancellationToken cancellationToken)
    {
        var user = await _users
            .Find(u => u.Id == userId)
            .FirstOrDefaultAsync(cancellationToken);

        return user is null ? null : ToDto(user);
    }

    private async Task EnsureIndexesAsync(CancellationToken cancellationToken)
    {
        if (Interlocked.CompareExchange(ref _indexesReady, 1, 0) != 0)
        {
            return;
        }

        try
        {
            var subjectIndex = new CreateIndexModel<UserAccountDocument>(
                Builders<UserAccountDocument>.IndexKeys.Ascending(u => u.GoogleSubject),
                new CreateIndexOptions { Unique = true, Name = "idx_users_google_subject" });

            var emailIndex = new CreateIndexModel<UserAccountDocument>(
                Builders<UserAccountDocument>.IndexKeys.Ascending(u => u.Email),
                new CreateIndexOptions { Name = "idx_users_email" });

            await _users.Indexes.CreateManyAsync([subjectIndex, emailIndex], cancellationToken);
        }
        catch
        {
            Interlocked.Exchange(ref _indexesReady, 0);
            throw;
        }
    }

    private static GoogleUserDto ToDto(UserAccountDocument doc) =>
        new(doc.Id, doc.Email, doc.Name, doc.PictureUrl, doc.LastLoginAtUtc);
}
