# Database

PRIME stores customer identities in MongoDB through the Express API. The frontend uses the API for authentication and stores its fictional commerce preview separately in the browser.

## Setup

1. Provision a development database in MongoDB Atlas or start a local MongoDB instance.
2. Set `MONGODB_URI` in `server/.env`. A local connection can use `mongodb://127.0.0.1:27017/prime_blue`.
3. Set the remaining values from [the server example](../server/.env.example).
4. From the repository root, run `npm run server:dev` and check `http://localhost:4000/api/v1/health`. A connected database returns an OK status.

The API owns the [MongoDB connection](../server/src/config/database.ts) and [User model](../server/src/models/User.ts). On startup it builds the indexes required for unique email addresses and Google identity IDs. Keep schema changes with the API code that uses them. Record any corresponding data migration or seed instructions here as those changes are added.

## Collections

| Collection | Contents | Indexes |
| --- | --- | --- |
| `users` | Name, normalized email, password hash or Google identity ID, and timestamps | Unique email and sparse unique Google identity ID |

Use a separate database for development and production. Keep connection credentials and live records in the database and its configured environments.
