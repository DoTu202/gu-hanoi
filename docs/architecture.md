# Architecture

How Gu Hà Nội is put together: the API, the data model, the main business flows and the mobile app. For an overview and setup, see the [README](../README.md).

- [Backend](#backend)
- [Auth and accounts](#auth-and-accounts)
- [Geospatial search and ranking](#geospatial-search-and-ranking)
- [Moderation and owner tools](#moderation-and-owner-tools)
- [Reviews and scores](#reviews-and-scores)
- [Chat](#chat)
- [Cache, notifications and uploads](#cache-notifications-and-uploads)
- [Mobile app](#mobile-app)
- [Testing](#testing)
- [Deployment](#deployment)

## Backend

NestJS 12, Prisma 7 (with the `PrismaPg` driver adapter), PostgreSQL 16 with PostGIS, and Redis for caching. The project is ESM (`"type": "module"`, `nodenext`), so relative imports use the `.js` extension.

- **Modules.** `src/modules/{auth,shops,reviews,moderation,merchant,chat,users,health,uploads,notifications,insights,mail}`, each with a controller, a service and a `dto/` folder. `merchant` holds the owner tools that apply without moderation, `users` the admin user management, `insights` the owner statistics.
- **Shared HTTP setup.** `src/app.setup.ts` is used by both `main.ts` and every e2e test: `trust proxy` (client IPs come from `X-Forwarded-For` behind Render, otherwise rate limits would treat every user as one IP), `helmet`, CORS, the `api/v1` prefix, and a global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`. Unknown fields are rejected with a 400.
- **Errors.** A global `PrismaExceptionFilter` maps Prisma errors (unique, not found, foreign key, invalid id) to 409 / 404 / 400. UUID route params go through `ParseUUIDPipe`.
- **Pagination.** List endpoints use cursor pagination (`?limit=&cursor=` → `{ items, nextCursor }`, ordered by `[<sort>, id]`, default 20).
- **Optional integrations degrade instead of failing.** Without Redis, reads go to the database. Without Cloudinary, upload signatures return 503. Without Gmail credentials, sign-up and forgot-password return 503. Without Google client IDs, Google sign-in returns 503.
- **API docs.** Outside production, OpenAPI is served at `/api/docs`, with schemas generated from the DTOs by the `@nestjs/swagger` CLI plugin. `GET /api/v1/health` checks the database.

Schema and migrations live in `src/prisma/` (17 models). The seed always loads the style tags (reference data). Outside production it also creates three demo accounts and the 95-shop catalog; in production demo accounts are refused, and the catalog can be loaded alone with `SEED_CATALOG=true`. The seed only inserts or updates, never deletes, and skips shops that already have an owner.

## Auth and accounts

- **Tokens.** Access tokens last 15 minutes; the app refreshes on 401. Refresh tokens last 7 days, carry a random `jti`, and only the latest one is valid: the user row stores a SHA-256 of it. Not bcrypt, because bcrypt only reads the first 72 bytes, which are identical across one user's JWTs, so older tokens would still match.
- **Every request reloads the user**, rejecting inactive users and access tokens issued before `passwordChangedAt` (stored truncated to the second, since `iat` has second precision).
- **Roles.** `USER`, `SHOP_OWNER`, `ADMIN`, checked with `JwtAuthGuard` + `RolesGuard`. A role check alone isn't enough for owner actions: services also verify `shop.ownerId === user.id` (admins bypass).
- **Optional auth.** `GET shops/nearby` and `GET shops/:slug` work anonymously. A token that is sent must be valid. Anonymous responses never include Wi-Fi passwords.
- **Passwords.** New passwords need 8–72 characters with a letter and a digit, the same rule in the app and the API. A wrong current password is a 400, not a 401, because the app treats 401 as "access token expired" and would refresh and replay.
- **Email codes** (table `email_codes`, one `purpose` per use): 6 digits, stored as SHA-256 of `userId:code`, valid 10 minutes, one live code per user and purpose, at most one email a minute, 5 attempts counted atomically before comparing. The email is sent without awaiting, so known and unknown addresses answer equally fast.
- **Email verification.** Password accounts must verify before getting tokens. Registering again with an email that is still unverified replaces that sign-up; a verified email is a 409. Logging in with the right password but an unverified email sends a new code and answers 403 `EMAIL_NOT_VERIFIED`. The password is checked first, so strangers can't trigger emails.
- **Forgot password** always gives the same answer, so it can't be used to find out who has an account. A successful reset also verifies the email and signs the user in.
- **Google sign-in** verifies the ID token against the configured client IDs and requires `email_verified`. An existing account with the same email gets linked; if that email was never verified here, its password and sessions are dropped, since whoever registered it first may not own the inbox.
- **Deleting an account** anonymizes the user row instead of deleting it, because reviews and audit logs reference it.
- **Rate limits** are per route and per IP: 10/min for login, register, refresh, verify and Google; 5/min for password and code emails; 20/min for the assistant.

## Geospatial search and ranking

`coffee_shops` has plain `latitude`/`longitude` columns for Prisma and a `geography(Point, 4326)` column `location` with a GiST index for PostGIS. Prisma can't write that type, so every code path that creates or moves a shop also sets it with raw SQL (`ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography`).

The nearby feed is one SQL query built from `Prisma.sql` fragments:

- `ST_DWithin` on `geography` for the radius, in metres.
- "Open now" in the `Asia/Ho_Chi_Minh` time zone, handling hours that cross midnight, closed days and an owner's temporary closure.
- Filters for style, brew method, quiet spaces and in-house roasting.
- Rank = `0.75 × overall score + 0.25 × distance decay`.
- With `?personalized=true`, a taste boost built from the user's saved profile (districts, styles, favourite drinks matched against menu items with escaped `ILIKE` patterns, price, parking, work tables, pets). If the user never saved a profile, the response says `personalized: false` rather than pretending.

## Moderation and owner tools

**Moderation.** Owners never edit a shop's identity directly. They create a `ShopModerationRequest` (`NEW_SHOP_SUBMISSION`, `CLAIM_EXISTING_SHOP` or `UPDATE_SHOP_INFO`) whose payload is stored as JSON.

```text
PENDING ──approve──▶ APPROVED
   │ ├──reject───▶ REJECTED
   │ └──request revision──▶ NEEDS_REVISION ──owner resubmits──▶ PENDING
   └──owner cancels (from PENDING or NEEDS_REVISION)──▶ CANCELLED
```

- Each transition is `updateMany({ where: { id, status: <expected> } })` followed by a check of the count, so two concurrent clicks can't apply a transition twice.
- Approval applies the payload to the shop, including the PostGIS column when the location moves, sets owner and status, and writes a `ModerationAuditLog`, all in one transaction. Every status change is audited.
- A resubmitted payload is validated again against the DTO for its request type.

**Owner tools** apply immediately, with the ownership check: hours, closed days, prices, Wi-Fi, parking, announcements, photos, workspace amenities, coffee profile (brew methods, in-house roasting, bean origin), up to 3 strengths and 1–3 style tags (the first one colours the map marker). Only changed fields are written, and every change is recorded in `ShopChangeLog`. Owners also manage the menu (creates serialized with an advisory lock), close temporarily for up to 90 days (bookmarkers are notified once; nothing needs to run when the closure ends), and reply publicly to reviews. Owned shops report a profile-completeness score listing what is missing.

## Reviews and scores

- A review scores drinks, service and space. It counts as a verified visit when the user is within 150 m of the shop (`ST_DWithin`).
- Shop score: 60% editorial / 40% community, with the overall score weighting drinks 45%, service 35% and space 20%. With no published reviews, the editorial score is used alone.
- Every write that changes which reviews are published (create, edit, delete, hide, restore) runs in a transaction that locks the shop row (`SELECT … FOR UPDATE`) and recalculates its scores, so concurrent reviews can't overwrite each other's effect.
- A review is hidden automatically after 3 reports. An admin restoring it also clears its reports.

## Chat

- **Assistant.** Rule-based, not an LLM. It recognises district names, style, drink and brew-method keywords, "yên tĩnh" and "rang tại quán" in Vietnamese, then calls the same nearby query. When nothing matches, it relaxes the criteria step by step, dropping the profile filters (which few owners have filled in) before style and district.
- **Direct chat** between users and owners uses `ChatConversation` and `ChatMessage`. Shops without an owner get an automatic reply, sent as `AUTO_ASSISTANT` and never impersonating the owner. Owned shops get an unread counter that the owner resets from the inbox.

## Cache, notifications and uploads

- **Cache.** Style tags (1 h), shop detail (5 min) and non-personalized nearby results (60 s) are cached in Redis under versioned keys (`hc:shops:v<N>:…`). Nearby coordinates are rounded to 4 decimals before querying, so one key always maps to one result. Any write that changes shops, scores or reviews bumps the version after its transaction commits, which invalidates everything at once without scanning keys. If Redis fails, reads fall through to the database.
- **Notifications.** `notify(userIds, payload)` writes inbox rows, then sends Expo push in the background, and never throws. It is called after the transaction commits, with the ids the app needs to open the right screen. Triggers include moderation decisions, chat messages, hidden reviews, owner replies and temporary closures. Dead push tokens are deleted automatically.
- **Uploads.** The app uploads straight to Cloudinary with a signature from `POST uploads/signature`; the server fixes the folder, id and allowed formats. Every image URL field only accepts URLs from the project's own Cloudinary cloud.

## Mobile app

Expo SDK 58, React Native 0.88, React 19, TypeScript strict, React Navigation.

- **Role-based shells.** `AppNavigator` mounts one of three separate tab navigators (user, owner, admin) depending on `user.role`, or the auth stack when signed out. The shop page is registered in every branch.
- **Data layer.** Screens stay presentational. HTTP calls live in per-domain modules in `src/api/endpoints/`, TanStack Query hooks in `src/hooks/` wrap them with keys from `queryKeys` (first element is the domain, so a whole group can be invalidated). Mutations never retry, to avoid duplicate submissions.
- **API client.** One axios instance. On 401 it refreshes the tokens once and replays the request. In development it tries an ordered list of base URLs (env, Metro host IP, tunnel, emulator, localhost) and fails over on network errors; a POST that times out after a server has answered is never replayed, since it may already have been handled. Release builds only accept an https `EXPO_PUBLIC_API_URL`.
- **Session.** Tokens are stored in the Keychain / Keystore (`expo-secure-store`). The interceptor can't reach React context, so it signals an expired session through a small event module that `AuthContext` listens to. The device is unregistered from push before the tokens are cleared on sign-out.
- **Design system.** Tokens in `src/theme/theme.ts` (colours, spacing, radius, type scale), primitives in `src/components/ui/`, a `Text` component that maps font weights to the Be Vietnam Pro files, and responsive sizing against a 393 pt base width. Shop photos render through `ShopPhoto`, which falls back to a placeholder tinted with the shop's style colour.

## Testing

- **API unit tests** (Vitest) build a Nest testing module with Prisma replaced by mocks; transactions are mocked by calling the callback with a mock client.
- **API e2e tests** go through the real `AppModule` against a separate database whose name must end in `_test` (setup refuses anything else) and Redis DB 1. Setup creates the database, runs migrations, truncates every table and re-seeds before each run. Email codes are read from an in-memory mail transport.
- **App tests** (Jest, jest-expo, React Native Testing Library) cover the API client, hooks, auth screens and components, with secure storage and AsyncStorage mocked in memory.
- **CI** (GitHub Actions) runs lint, build, unit and e2e tests for the API against PostGIS and Redis service containers, and type-checks and tests the app, on every pull request.

## Deployment

- **API**: Render (free plan, Singapore), described by `render.yaml`. It builds with `npm ci --include=dev && npx prisma generate && npm run build`, starts `node dist/main.js`, and health-checks `/api/v1/health`. Render generates the JWT secrets; the database URL and integration keys are entered in the dashboard.
- **Database**: Neon PostgreSQL. Render doesn't run migrations: after the tests pass on `main`, the CI `migrate` job runs `prisma migrate deploy` with the direct (non-pooled) connection string. Migrations only add structure, so the previous build keeps working while the new one starts.
- **App**: EAS Build profiles (`development`, `preview`, `production`) and EAS Update, which publishes the JavaScript bundle to a `preview` branch pointing at the Render API, so the app can be opened in Expo Go without local servers.
