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
| `api/qwof/nonparticipant`                   | GET    | ❌      | Get all nonparticipants                               |
| `api/qwof/nonparticipant/{id}`              | GET    | ❌      | Get a nonparticipant by id                            |
| `api/qwof/nonparticipant`                   | POST   | 🔒      | Create a nonparticipant                               |
| `api/qwof/nonparticipant/batch`             | POST   | 🔒      | Create multiple nonparticipants in one transaction    |
| `api/qwof/nonparticipant/{id}`              | PUT    | 🔒      | Update a nonparticipant by id                         |
| `api/qwof/nonparticipant/{id}`              | DELETE | 🔒      | Delete a nonparticipant by id                         |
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

| Entity                | Description                                                                                                      |
|:----------------------|:-----------------------------------------------------------------------------------------------------------------|
| `User`                | Registered app user with optional GW2 API key                                                                   |
| `Guild`               | GW2 guild, synced from the GW2 API                                                                              |
| `GuildMember`         | GW2 guild membership row, linked to a `User` if registered                                                       |
| `GuildStash`          | A guild's stash, contains a set of item stacks                                                                  |
| `GuildStashItemStack` | A stack of items in a specific stash tab                                                                        |
| `Item`                | GW2 item with enriched data (name, type, rarity, icon, wiki image)                                              |
| `ParticipantAlias`    | An alternative display name for a `GuildMember`, used to match wheel names back to known members                |
| `Game`                | A giveaway/game event, created by a `User`, with participants and prize results                                 |
| `GameParticipant`     | Represents a participant in a `Game`, optionally linked to a `User`, `GuildMember`, and `ParticipantAlias`      |
| `GameResult`          | A participant's winning result in a `Game`, linking a `GameParticipant` to an `Item` with quantity and timestamp |
| `Nonparticipant`      | A named wheel slot that is not a real participant (e.g. "Spin Again"), stored with a unique name                 |
---

## Game Entities Relationship Diagram

```text
User
 └── creates ──> Game
                   │
                   ├── has ──> GameParticipant ── optionally linked to ──> User / GuildMember / ParticipantAlias
                   │
                   └── has ──> GameResult ── links ──> GameParticipant + Item + quantity + wonAt

GuildMember
 └── has ──> ParticipantAlias ── referenced by ──> GameParticipant
```

---

## Games

A game represents a completed wheel spin event. It stores who participated, and which participants won which items.

### Participant Matching

When a participant is submitted, the backend attempts to automatically link them to a known `GuildMember` by fuzzy-matching their `displayName` against GW2 usernames — for example `"Gervig"` will match `"Gervig.9362"`. Optionally, an `aliasId` can be provided to explicitly link the participant to a guild member's registered alias instead.

---

### Create a Game

Creates a new game and stores participants and winning results.

**Endpoint**
```
POST /api/qwof/game
```

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.
```
Authorization: Bearer <token>
```

---

#### Request Body

```json
{
  "createdByUsername": "Gervig",
  "title": "Weekly Giveaway #1",
  "participants": [
    { "displayName": "User1" },
    { "displayName": "User2" },
    { "displayName": "Gervig", "aliasId": 1 },
    { "displayName": "Spin Again" }
  ],
  "results": [
    {
      "participantName": "Gervig",
      "itemId": 29174,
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

| Field                      | Type    | Required | Description                                                                           |
|:---------------------------|:--------|:--------:|:--------------------------------------------------------------------------------------|
| `createdByUsername`        | String  | ✅       | Username of the app user who ran the game                                             |
| `title`                    | String  | ✅       | Display title for the game                                                            |
| `participants`             | Array   | ✅       | Everyone who was on the wheel, including ignored slots                                |
| `participants.displayName` | String  | ✅       | The name as it appeared on the wheel                                                  |
| `participants.aliasId`     | Long    | ❌       | Explicitly links the participant to a guild member's registered alias                 |
| `results`                  | Array   | ✅       | The winning outcomes — only real winners, not ignored slots                           |
| `results.participantName`  | String  | ✅       | Must match a `displayName` in the `participants` array                                |
| `results.itemId`           | Integer | ✅       | GW2 item ID of the prize                                                              |
| `results.quantity`         | Integer | ✅       | Number of that item awarded                                                           |

> Participants with an `isIgnored` alias (e.g. `"Spin Again"`) should be included in `participants` but omitted from `results`.

---

### Update a Game

Fully replaces all participants and results for an existing game.

**Endpoint**
```
PUT /api/qwof/game/{id}
```

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.
```
Authorization: Bearer <token>
```

---

#### Path Parameters

| Parameter | Type | Description    |
|:----------|:-----|:---------------|
| `id`      | Long | ID of the game |

---

#### Request Body

Same structure as [Create a Game](#create-a-game). All participants and results are fully replaced on update.

> Results reference participants by `participantName`, which must match a `displayName` in the `participants` array.

---

## Participant Aliases

Aliases are alternative display names for guild members — the names they might appear under on the wheel (e.g. `"Gervig"`, `"Gerv"`, `"gerv"`). They are attached to a `GuildMember` and used to match wheel spin results back to a known guild member when a game is created or updated.

### `isIgnored`
If `isIgnored` is `true`, the alias represents a non-participant outcome — for example `"Spin Again"` or `"No Winner"`. These entries are tracked in the system but are not expected to resolve to a real guild member and should be omitted from `results` when submitting a game.

---

## Nonparticipants

Nonparticipants are wheel slots that do not represent a real person, such as `"Spin Again"` or `"No Winner"`. They are stored as their own entities with a unique name, so they can be managed without being tied to a guild member.

Names are unique. Creating a nonparticipant whose name already exists is rejected as a duplicate.

---

### Create a Nonparticipant

**Endpoint**
```
POST /api/qwof/nonparticipant
```

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.

#### Request Body

```json
{
  "name": "Spin Again"
}
```

Returns the created nonparticipant with its generated `id`.

---

### Create Multiple Nonparticipants

Creates a list of nonparticipants in a single transaction. If any one fails, none are saved.

**Endpoint**
```
POST /api/qwof/nonparticipant/batch
```

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.

#### Request Body

```json
[
  { "name": "Spin Again" },
  { "name": "No Winner" },
  { "name": "Lose a Turn" }
]
```

---

### Get Nonparticipants

```
GET /api/qwof/nonparticipant
GET /api/qwof/nonparticipant/{id}
```

| Parameter | Type | Description                  |
|:----------|:-----|:-----------------------------|
| `id`      | Long | ID of the nonparticipant     |

---

### Update a Nonparticipant

**Endpoint**
```
PUT /api/qwof/nonparticipant/{id}
```

The `id` in the path is used, regardless of any `id` in the request body.

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.

#### Request Body

```json
{
  "name": "Spin Again!"
}
```

---

### Delete a Nonparticipant

**Endpoint**
```
DELETE /api/qwof/nonparticipant/{id}
```

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.

Returns `204 No Content` on success.

### Add Aliases for a Guild Member

Creates one or more aliases for a guild member in bulk.

**Endpoint**
```
POST /api/qwof/guild/member/{gw2Username}/alias
```

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.
```
Authorization: Bearer <token>
```

---

#### Path Parameters

| Parameter     | Type   | Description                          |
|:--------------|:-------|:-------------------------------------|
| `gw2Username` | String | The GW2 username of the guild member |

---

#### Request Body

```json
[
  { "aliasName": "Gervig",     "isIgnored": false },
  { "aliasName": "Gerv",       "isIgnored": false },
  { "aliasName": "gerv",       "isIgnored": false },
  { "aliasName": "Spin Again", "isIgnored": true  }
]
```

---

### Delete Aliases for a Guild Member

Deletes one or more aliases by ID.

**Endpoint**
```
DELETE /api/qwof/guild/member/{gw2Username}/alias
```

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.
```
Authorization: Bearer <token>
```

---

#### Path Parameters

| Parameter     | Type   | Description                          |
|:--------------|:-------|:-------------------------------------|
| `gw2Username` | String | The GW2 username of the guild member |

---

#### Request Body

```json
[1, 2, 3]
```

> Pass a JSON array of alias IDs to delete.

---

## Update Guild Member

Updates a guild member's preferred alias and alias list.

**Endpoint**
```
PUT /api/qwof/guild/member
```

**Authentication**

Requires a valid JWT token with `LEADER` or `ADMIN` role.
```
Authorization: Bearer <token>
```

---

#### Request Body

```json
{
  "gw2Username": "Gervig.9362",
  "preferredAliasId": 2,
  "aliases": [
    { "aliasName": "Gervig",     "isIgnored": false },
    { "aliasName": "Gerv",       "isIgnored": false },
    { "aliasName": "gerv",       "isIgnored": false },
    { "aliasName": "Spin Again", "isIgnored": true  }
  ]
}
```