# QWOF Backend API
A REST API for the **Quaggan Wheel of Fortune** guild application, built with Java, JPA, Lombok, Javalin and Hibernate. Persists and enriches data from the Guild Wars 2 API so the frontend can fetch from a local database without hitting the slow and fragile GW2 API directly.

## Tech Stack
- **Java** with **Javalin** for the HTTP layer
- **Hibernate** / **JPA** for ORM
- **PostgreSQL** as the database
- **Lombok** for boilerplate reduction
- **BCrypt** for password hashing
- **JWT** for authentication

---

## Endpoint Table

| Endpoint                                  | Method | Secured | Description                                        |
|:------------------------------------------|:-------|:-------:|:---------------------------------------------------|
| `api/auth/healthcheck`                    | GET    | ❌      | Health check — confirms API is running             |
| `api/auth/register`                       | POST   | ❌      | Register a new user                                |
| `api/auth/login`                          | POST   | ❌      | Authenticate a user, returns JWT token             |
| `api/auth/setapikey`                      | POST   | ❌      | Set a GW2 API key for the authenticated user       |
| `api/auth/deleteapikey`                   | DELETE | ❌      | Remove a user's stored GW2 API key                 |
| `api/secured/demo`                        | GET    | ✅      | Tests a user's token after login                   |
| `api/gw2/account`                         | GET    | ❌      | Fetch GW2 account info for the authenticated user  |
| `api/gw2/item/{id}`                       | GET    | ❌      | Fetch a single GW2 item by ID                      |
| `api/gw2/guild/{id}/sync`                 | POST   | ❌      | Sync a guild from the GW2 API into the database    |
| `api/gw2/guild/{id}/members/sync`         | POST   | 🔒      | Sync guild members from the GW2 API                |
| `api/gw2/guild/{id}/stash/sync`           | POST   | 🔒      | Sync guild stash from the GW2 API                  |
| `api/gw2/characters`                      | GET    | ❌      | Fetch GW2 characters for the authenticated user    |
| `api/qwof/user/{username}`                | GET    | ❌      | Get a user profile from the database               |
| `api/qwof/user/{username}/nickname`       | POST   | ✅      | Set a nickname for a user                          |
| `api/qwof/guild/{id}`                     | GET    | ❌      | Get a guild from the database                      |
| `api/qwof/guild/{id}/stash`               | GET    | 🔒      | Get all stash tabs for a guild                     |
| `api/qwof/guild/{id}/stash/{tabId}`       | GET    | 🔒      | Get a specific stash tab by index                  |
| `api/qwof/guild/{id}/members`             | GET    | 🔒      | Get all guild members from the database            |
| `api/qwof/guild/{id}/ismember/{username}` | GET    | ✅      | Get a boolean for if a user is a member of a guild |
| `api/qwof/game`                           | POST   | 🔒      | Save a finished game                               |
| `api/qwof/game`                           | GET    | 🔒      | Get all finished games                             |

❌ = Not secured &nbsp;&nbsp; ✅ = User secured &nbsp;&nbsp; 🔒 = Leader / Admin secured

---

## Authentication
JWT-based authentication. Include the token in the `Authorization` header:
```
Authorization: Bearer <token>
```

Roles in order of privilege: `USER` → `OFFICER` → `LEADER` → `ADMIN`

---

## GW2 Data Sync
The `/sync` endpoints hit the GW2 API and persist enriched data locally. Subsequent reads use the local database — no GW2 API dependency at read time.

**Stash sync flow:**
1. Fetches all stash tabs from the GW2 API (requires guild leader API key)
2. Upserts `Item` rows — creates shell entries for new items
3. Batch-enriches missing items via `/v2/items?ids=...` (public endpoint, up to 200 per request)
4. Fetches wiki render images per item from the GW2 wiki
5. Atomically replaces all stash stacks in the database

**Member sync flow:**
1. Fetches guild members from the GW2 API (requires guild leader API key)
2. Upserts `GuildMember` rows per guild
3. Links any `GuildMember` to a registered `User` if their GW2 username matches

---

## Entity Overview

| Entity               | Description                                                  |
|:---------------------|:-------------------------------------------------------------|
| `User`               | Registered app user with optional GW2 API key               |
| `Guild`              | GW2 guild, synced from the GW2 API                          |
| `GuildMember`        | GW2 guild membership row, linked to a `User` if registered  |
| `GuildStash`         | A guild's stash, contains a set of item stacks              |
| `GuildStashItemStack`| A stack of items in a specific stash tab                    |
| `Item`               | GW2 item with enriched data (name, type, rarity, icon, wiki image) |

---

## Game Entities Relationship Diagram

```text
User
 └── creates ──> Game
                   │
                   ├── has ──> GameParticipant ── optionally linked to ──> User / GuildMember
                   │
                   ├── has ──> GamePrize ──> Item
                   │
                   └── has ──> GameResult ── links ──> GameParticipant + Item + quantity + wonAt
