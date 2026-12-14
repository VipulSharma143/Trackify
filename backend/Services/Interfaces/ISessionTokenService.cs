using Microsoft.AspNetCore.Http;

namespace Trackify.Api.Services.Interfaces;

public sealed record AuthenticatedPrincipal(string UserId, string Email);

/// <summary>Issues and validates signed bearer session tokens for the API.</summary>
public interface ISessionTokenService
{
    (string Token, DateTime ExpiresAtUtc) IssueToken(string userId, string email);

    AuthenticatedPrincipal? ValidateRequest(HttpRequest request);
}
