# API Documentation

## Conventions
- Base path `/api`; JSON request/response; `camelCase` property names.
- Timestamps are ISO 8601 UTC.
- Status codes: `200` OK, `400` invalid request, `404` not found, `503` dependency unavailable, `500` unexpected (generic body, no internals).
- Contracts are DTOs; EF entities are never returned.
- Errors never include stack traces, connection strings or internal messages.

## Endpoints (source written, not yet compiled or run)
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | API process status: status, application name, version, UTC timestamp |
| GET | `/api/health/database` | Database connectivity: status, provider name, UTC timestamp |
| GET | `/api/system/info` | Application name, runtime, version, environment, API version |
| GET | `/api/system/storage` | MongoDB readiness, latency (`latencyMs`), active collections, and sync-ready collection list |
| GET | `/api/auth/config` | Returns public Google OAuth (`enabled`, `clientId`) and Firebase Web SDK (`firebase`) client settings without exposing secrets |
| POST | `/api/auth/google` | Verifies Google or Firebase login (`firebaseIdToken`, `idToken`, `accessToken`, or PKCE `authorizationCode`), upserts user (`email`, `name`, `pictureUrl`) in MongoDB `users`, and returns bearer session |
| POST | `/api/auth/firebase` | Verifies a Firebase ID token (`firebaseIdToken` or `idToken`), extracts Google `email`, `name`, and `pictureUrl`, and returns bearer session |
| GET | `/api/auth/me` | Returns the authenticated user's profile (`id`, `email`, `name`, `pictureUrl`) |
| POST | `/api/auth/logout` | Acknowledges sign-out |
| GET | `/api/sync/status` | Returns cloud snapshot status (`hasCloudSnapshot`, `lastSyncedAtUtc`, `recordCount`) for the authenticated user |
| GET | `/api/sync/snapshot` | Fetches the signed-in single user's workspace snapshot from MongoDB `user_workspaces` |
| PUT | `/api/sync/snapshot` | Saves or updates the signed-in single user's workspace snapshot in MongoDB `user_workspaces` |

`/api/health` must stay `200` when the database is down; only `/api/health/database` reports database outage (`503`).

## Status
Compiled and verified locally on `.NET 10.0` (`dotnet build backend/backend.csproj --no-restore`) with MongoDB Atlas (`GET /api/health`, `GET /api/health/database`, `GET /api/system/info`, `GET /api/system/storage`, `GET /api/auth/config` returning `200`). Swagger UI: `http://localhost:5000/swagger` (Development only).

## Contract assumed by the mobile client (Phase 7)
The mobile client and the backend DTOs use these JSON shapes (camelCase). They have not been tested against each other.

- `GET /api/health` -> `{ status, applicationName, version, timestamp }`, HTTP 200. Status text `Healthy`/`ok` is shown as up.
- `GET /api/health/database` -> `{ status, provider, timestamp }`; HTTP 200 when connected, HTTP 503 (with the same body shape, status e.g. `Unhealthy`) when not.
- `GET /api/system/info` -> `{ applicationName, runtime, version, environment, apiVersion }`.
- `GET /api/system/storage` -> `{ status, provider, databaseName, latencyMs, existingCollections, syncReadyCollections, timestamp }`; HTTP 200 when MongoDB is reachable, HTTP 503 when unavailable.
- `POST /api/auth/google` -> `{ accessToken, expiresAtUtc, user: { id, email, name, pictureUrl, lastLoginAtUtc } }`; HTTP 200 on verified Google login, HTTP 401 when invalid.
- `GET /api/auth/me` (Bearer token) -> `{ id, email, name, pictureUrl, lastLoginAtUtc }`.
- `GET /api/sync/status` / `GET /api/sync/snapshot` / `PUT /api/sync/snapshot` (Bearer token) -> Single-user MongoDB Atlas workspace sync payloads.
