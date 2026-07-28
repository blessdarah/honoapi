# Changelog

All notable changes to this API are documented here.
Versions track the API spec version (`openapi.json` `info.version`).

## [1.0.0] — 2026-07-28

### Added

- **Auth**: `POST /v1/auth/register`, `POST /v1/auth/login`, `GET /v1/auth/profile`
  — JWT-based authentication with argon2d password hashing. First registered user
  automatically gets `admin` role.
- **Products**: `GET /v1/products`, `POST /v1/products`, `GET /v1/products/:id`,
  `PUT /v1/products/:id`, `DELETE /v1/products/:id` — CRUD with admin-only write
  protection. List endpoint is paginated with HATEOAS `next`/`prev` links.
- **OpenAPI**: Auto-generated spec at `GET /api/openapi`. Scalar docs UI at `GET /docs`.
- **Errors**: All errors use RFC 9457 problem details format. Validation errors
  produced by `standardSchemaProblemHook`. Domain errors via `createProblemTypeRegistry`.
- **Response format**: No envelope. Direct JSON responses with standard HTTP status codes.
  204 for delete, 201 for creation.

### Changed

- **BREAKING**: Removed `{ success, data }` / `{ success, error }` response envelope.
  Success responses return data directly. Errors use RFC 9457 format.
- **BREAKING**: Paginated responses changed to `{ items, meta }` with HATEOAS links.
- **BREAKING**: `DELETE` returns 204 No Content instead of 200 with `{ data: null }`.

### Removed

- Custom error system (`AppError`, `NotFoundError`, `ConflictError`, etc.)
- `@hono/valibot-validator` — replaced by `hono-openapi`'s `validator()`

## [Pre-1.0.0]

Initial API implementation before OpenAPI docs and RFC 9457 error standardization.
