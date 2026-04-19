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

| Endpoint                                    | Method | Secured | Description                                           |
|:--------------------------------------------|:-------|:-------:|:------------------------------------------------------|
| `api/auth/healthcheck`                      | GET    | ❌      | Health check — confirms API is running                |
| `api/auth/register`                         | POST   | ❌      | Register a new user                                   |
| `api/auth/login`                            | POST   | ❌      | Authenticate a user, returns JWT (JSON Web Token)     |
| `api/auth/refresh`                          | POST   | ❌      | Refreshes JWT token, returns new JWT (JSON Web Token) |
| `api/auth/setapikey`                        | POST   | ❌      | Set a GW2 API key for the authenticated user          |
| `api/auth/deleteapikey`                     | DELETE | ❌      | Remove a user's stored GW2 API key                    |
| `api/secured/demo`                          | GET    | ✅      | Tests a user's token after login                      |
| `api/gw2/account`                           | GET    | ❌      | Fetch GW2 account info for the authenticated user     |
| `api/gw2/item/{id}`                         | GET    | ❌      | Fetch a single GW2 item by ID                         |
| `api/gw2/item/sync`                         | POST   | ❌      | Sync all items from GW2 API                           |
| `api/gw2/guild/{id}/sync`                   | POST   | 🔒      | Sync a guild from the GW2 API into the database       |
| `api/gw2/guild/{id}/members/sync`           | POST   | 🔒      | Sync guild members from the GW2 API                   |
| `api/gw2/guild/{id}/stash/sync`             | POST   | 🔒      | Sync guild stash from the GW2 API                     |
| `api/gw2/characters`                        | GET    | ❌      | Fetch GW2 characters for the authenticated user       |
| `api/qwof/user/{username}`                  | GET    | ❌      | Get a user profile from the database                  |
| `api/qwof/guild/{id}`                       | GET    | ❌      | Get a guild from the database                         |
| `api/qwof/guild/{id}/stash`                 | GET    | 🔒      | Get all stash tabs for a guild                        |
| `api/qwof/guild/{id}/stash/{tabId}`         | GET    | 🔒      | Get a specific stash tab by index                     |
| `api/qwof/guild/{id}/members`               | GET    | 🔒      | Get all guild members from the database               |
| `api/qwof/guild/{id}/ismember/{username}`   | GET    | ✅      | Get a boolean for if a user is a member of a guild    |
| `api/qwof/guild/memmber`                    | PUT    | 🔒      | Update guild member, optionally with list of aliases  |
| `api/qwof/guild/member/{gw2Username}/alias` | POST   | 🔒      | Post new aliases for gw2 guild member                 |
| `api/qwof/guild/member/{gw2Username}/alias` | DELETE | 🔒      | Delete an alias for gw2 guild member                  |
| `api/qwof/game`                             | POST   | 🔒      | Save a finished game                                  |
| `api/qwof/game`                             | GET    | ❌      | Get all finished games                                |
| `api/qwof/game/{id}`                        | PUT    | 🔒      | Update a game by id                                   |
| `api/qwof/game/{id}`                        | DELETE | 🔒      | Delete a game by id                                   |
| `api/qwof/item`                             | GET    | ❌      | Get all items from QWOF API                           |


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

| Entity                | Description                                                                                  |
|:----------------------|:---------------------------------------------------------------------------------------------|
| `User`                | Registered app user with optional GW2 API key                                               |
| `Guild`               | GW2 guild, synced from the GW2 API                                                          |
| `GuildMember`         | GW2 guild membership row, linked to a `User` if registered                                   |
| `GuildStash`          | A guild's stash, contains a set of item stacks                                              |
| `GuildStashItemStack` | A stack of items in a specific stash tab                                                   |
| `Item`                | GW2 item with enriched data (name, type, rarity, icon, wiki image)                          |
| `Game`                | A giveaway/game event, created by a `User`, with participants and prize results            |
| `GameParticipant`     | Represents a participant in a `Game`, optionally linked to a `User` or `GuildMember`       |
| `GamePrize`           | An item in a game's prize pool (stack size handled via `GameResult`)                        |
| `GameResult`          | A participant's winning result in a `Game`, linking a `GameParticipant` to an `Item` with quantity and timestamp |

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
```

### Create a Game (Submit a Giveaway Result)

Creates a new giveaway/game and stores participants and winning results.

**Endpoint**

POST /api/qwof/game


**Authentication**

Requires a valid JWT token.

Authorization: Bearer <token>

---
#### Request Body

```json
{
  "createdByUsername": "User 1",
  "title": "Weekly Giveaway #1",
  "participants": [
    { "displayName": "User1" },
    { "displayName": "User2" },
    { "displayName": "User3" }
  ],
  "results": [
    {
      "participantName": "User3",
      "itemId": 140,
      "quantity": 2
    },
    {
      "participantName": "User2",
      "itemId": 25,
      "quantity": 1
    }
  ]
}
```

### Update Guild member
**Endpoint**

PUT /api/qwof/guild/memmber


**Authentication**

Requires a valid JWT token.
Authorization: Bearer <token>
---
#### Request Body
```json
{
  "gw2Username": "Gervig.9362",
  "preferredAliasId": 2,
  "aliases": [
    {
      "aliasName": "Gervig",
      "isIgnored": false
    },
    {
      "aliasName": "Gerv",
      "isIgnored": false
    },
    {
      "aliasName": "gerv",
      "isIgnored": false
    },
    {
      "aliasName": "Spin Again",
      "isIgnored": true
    }
  ]
}
```