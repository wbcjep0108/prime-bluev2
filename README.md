# Prime Blue

Prime Blue is a scroll-driven marketing and product-catalog website for the Prime beverage lineup (Hydration, Energy and Shake). The Next.js storefront lives in `frontend/`. The Express API in `server/` handles accounts and sign-in with MongoDB. Database setup and collection notes are in `database/`.

> **Status:** the live API supports account and sign-in flows. The storefront catalog uses static fixtures, and development includes a local commerce preview for cart, checkout, customer account, and admin operations.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend framework | Next.js 16.2.6 (App Router) |
| UI | React 19.2.4 (provided by Next.js), TypeScript 5, Tailwind CSS 4 |
| Motion and graphics | GSAP, Framer Motion, Lenis, OGL |
| Icons | Inline SVG, plus `@phosphor-icons/react` on the auth pages |
| Media | Cloudinary (`next-cloudinary`, upload scripts), `sharp` |
| Backend runtime | Node.js |
| Backend framework | Express 5, with Helmet, CORS and `cookie-parser` |
| Database | MongoDB (MongoDB Atlas intended) through Mongoose 9 |
| Authentication | JWT in an httpOnly cookie, `bcryptjs` password hashing, Google Identity Services verified with `google-auth-library` |
| Frontend tests | Vitest, React Testing Library, jsdom |
| Language / modules | TypeScript and ES modules in both apps |

## Architecture

```text
prime-blue/
├── frontend/   Next.js routes, UI, catalog data, assets, and tests
├── server/     Express API, authentication, and Mongoose models
├── database/   MongoDB setup and collection documentation
├── docs/       Commerce requirements and integration notes
└── package.json    Commands for running both apps from the repository root
```

- **Frontend** uses the Next.js App Router. Its static export is written to `frontend/out/`. Requests from the browser go to the Express API through `frontend/lib/auth/api.ts`.
- **Backend** runs separately on port 4000 by default. It serves `/api/v1` and accepts credentialed browser requests from the configured `CLIENT_URL`.
- **Database** runs as a separate MongoDB service. The API manages its connection and the `User` model. See [database setup](database/README.md).
- **Hosting** builds the frontend from `frontend/` and the backend from `server/`. Set the frontend service root to `frontend/` if the hosting integration currently points to the repository root. The frontend export uses `frontend/next.config.mjs`.

## Authentication

### Pages

| Route | Purpose |
|---|---|
| `/login` | Log in with email and password, or with Google. On success it opens Account. |
| `/register` | Create an account with email and password, or with Google. On success it starts a session and opens Account. |
| `/account` | In the standard build, opens the signed-in account or routes guests to Log in. In development, it opens the commerce sample workspace. |

### API

All endpoints are under `/api/v1/auth`. Successful user responses are always `{ "user": { "id", "name", "email" } }`. The password hash and Google ID are never returned. Errors use `{ "status": "error", "message" }`, plus a `fieldErrors` object for validation failures only.

| Method and path | Auth | Success | Notes |
|---|---|---|---|
| `POST /auth/register` | no | 201 | Body `{ name, email, password }`. Duplicate email returns 409. Success sets the session cookie. |
| `POST /auth/login` | no | 200 | Body `{ email, password }`. Sets the session cookie. Wrong email, wrong password and a Google-only account all return the same 401 `Invalid email or password`. It never creates an account. |
| `POST /auth/google` | no | 200 or 201 | Body `{ credential, mode }`, where `mode` is `login` or `register`. See below. |
| `POST /auth/logout` | cookie | 200 | Clears the session cookie. |
| `GET /auth/me` | cookie | 200 | Returns the current user, or 401. |

**Input rules** (checked on the server and, identically, in the browser): name 2 to 60 characters; a valid email up to 254 characters; password at least 8 characters with an uppercase letter, a lowercase letter and a number, and at most 72 bytes (a bcrypt limit). Login only requires a password to be present.

**Session:** a signed JWT in the `prime_session` cookie, valid for 7 days. The cookie is `HttpOnly` and `SameSite=Lax`, and it is also `Secure` when `NODE_ENV=production`. No token is stored in `localStorage`. Passwords are hashed with bcrypt at cost 12.

### Google sign-in

The browser loads Google Identity Services, shows Google's own button, and receives an ID token from Google. It sends the token to `POST /auth/google`. The server verifies the token with `google-auth-library` (audience must be `GOOGLE_CLIENT_ID`, and the email must be verified by Google). There is no redirect-based OAuth and no client secret.

| `mode` | Behaviour |
|---|---|
| `login` | Finds the user by Google ID, then by email. No match returns 404 `No account found. Please register first.` An existing email/password account is linked to the Google ID on its first Google login. Success sets the session cookie. |
| `register` | An existing user returns 409 `An account with this email already exists. Please log in.` Otherwise it creates the user from the token's name and email, with no password. Success sets the session cookie. |

If `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is not set, the Google option is visible but disabled, and the email form remains available.

## Prerequisites

- Node.js 20.9 or newer to run the site and the API
- Node.js 22.22 or newer, or 24.15 or newer, to run the frontend tests (the jsdom test environment requires it)
- npm 10 or newer
- Git
- A MongoDB database, preferably a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster. The backend needs it for accounts. The frontend pages render without it, but registering and logging in will not work.
- A Google OAuth client ID, only if you want "Continue with Google"

## Installation

Install both apps from the repository root:

```bash
npm run setup
```

The frontend and backend each have their own dependency lockfile. The root package provides project commands.

## Environment configuration

Copy `frontend/.env.example` to `frontend/.env.local` and `server/.env.example` to `server/.env` as needed. The example files list the required settings. Fill in private values only in your local environment or hosting settings.

### Backend: `server/.env`

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | Port the Express server listens on. Must be an integer from 1 to 65535. |
| `CLIENT_URL` | `http://localhost:3000` | Origin of the Next.js frontend. It is the only allowed CORS origin and must match the address you open in the browser exactly. |
| `MONGODB_URI` | empty | MongoDB connection string. It must start with `mongodb://` or `mongodb+srv://`. Required when `NODE_ENV=production`. |
| `JWT_SECRET` | none | **Required.** Secret that signs session tokens, at least 32 characters. The server refuses to start without it. |
| `GOOGLE_CLIENT_ID` | none | **Required.** The Google OAuth client ID (not the client secret). The server refuses to start without it. |

Generate a `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Frontend environment in `frontend/.env.local`

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | none | The same Google client ID as the backend. When missing, the Google button is disabled. |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api/v1` | Base URL of the API. |

`NEXT_PUBLIC_` values are written into the JavaScript at build time. With the static export, changing them requires a rebuild. The Google client ID is public by design.

### Configuring MongoDB Atlas

1. Create a cluster and a database user in MongoDB Atlas.
2. Under Network Access, allow your current IP address. If your IP changes, add the new one.
3. Copy the cluster's connection string (`mongodb+srv://...`) into `MONGODB_URI` in `server/.env`, including a database name.
4. Start the backend and look for `[db] connected to MongoDB` in the log.

Never put real credentials in code, documentation or commits.

### Configuring Google sign-in

1. In the [Google Cloud console](https://console.cloud.google.com/), create an OAuth client ID of type **Web application**.
2. Under Authorized JavaScript origins, add every address you open the site at, for example `http://localhost:3000`. No redirect URI is needed.
3. Put the client ID in `GOOGLE_CLIENT_ID` (`server/.env`) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (`frontend/.env.local`). Do not use the client secret anywhere.
4. Restart the dev servers after changing env files.

## Development commands

```bash
# Frontend only (http://localhost:3000)
npm run dev

# Backend only (http://localhost:4000)
npm run server:dev

# Frontend and backend together
npm run dev:all
```

Rules for a working local setup:

- **Run the API.** The login, register, Google and account features all call it. If it is not running, the forms show "Could not reach the server."
- **Open the site at exactly `http://localhost:3000`.** `http://127.0.0.1:3000` and the "Network" address that Next.js prints are different origins, so the browser blocks their requests to the API.
- **Keep port 3000 free for the site.** If it is taken, Next.js moves to 3001, which the API's CORS setting does not allow. Do not start `npm run dev:all` while another dev server is already using port 3000.

### Health check

```
http://localhost:4000/api/v1/health
```

| Situation | HTTP status | `status` |
|---|---|---|
| MongoDB connected and answering a ping | 200 | `ok` |
| `MONGODB_URI` not set, or the database is not connected | 503 | `degraded` |

The response also includes a `database` object with `configured`, `state` and `reachable` fields.

If `MONGODB_URI` is set but the connection fails at startup, the server logs the error (without the connection string) and exits.

## Tests

The frontend tests use Vitest and run without a database, a network or a Google account. The API and Google script are mocked.

```bash
npm test
```

They cover validation, the API client, both forms, the Google button, and the account page. There is no test suite for `server/` yet.

## Production build commands

```bash
# Frontend static export in frontend/out/
npm run build

# Backend: compile TypeScript to server/dist
npm run server:build

# Backend: run the compiled server
npm run server:start
```

The backend scripts can also be run from inside `server/` as `npm run dev`, `npm run build` and `npm start`.

Use `npm run lint` for the frontend lint check and `npm run typecheck` for TypeScript. Some older storefront files have existing lint issues.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| "Could not reach the server. Check your connection and try again." | The API is not running, or the site is open at an address other than `http://localhost:3000`. Start `npm run server:dev` and check `/api/v1/health`. |
| API exits with `[env] JWT_SECRET is required` or `GOOGLE_CLIENT_ID is required` | Add the variable to `server/.env`. |
| API exits with `failed to connect` and an SSL alert | Atlas is rejecting the connection. Add your current IP under Network Access. |
| `/health` returns 503 `degraded` | MongoDB is not configured, not connected yet, or briefly disconnected. |
| The Google button is disabled | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is missing from `frontend/.env.local`, or the dev server was not restarted after adding it. |
| Google button shows but sign-in is blocked | The address you opened is not listed under Authorized JavaScript origins for the client ID. |

## Known limitations

- **No rate limiting.** Login, register and Google endpoints can be hit repeatedly. Add a limiter before a public launch.
- **Logout is stateless.** It clears the cookie, but a copied token stays valid until it expires (7 days).
- **Production hosting.** The cookie is `SameSite=Lax`, so the site and the API need to be on the same site (for example `www.example.com` and `api.example.com`) for the browser to send it. Different registrable domains need a different cookie setup.
- **No password reset or email verification.**
- **Account linking trusts Google's verified email.** An existing email/password account is linked on the first Google login with the same email.

## Git collaboration workflow

Start feature branches from `dev`, review and merge them into `dev`, then open a release pull request from `dev` to `main`. See the [team workflow](CONTRIBUTING.md) for the commands, review steps, and branch cleanup.

## Project assets

Images are served from `frontend/public/images/`. Run Cloudinary and image maintenance scripts from inside `frontend/`. They use `frontend/.env.local` for the cloud name, API key, and API secret.
