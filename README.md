# Gu Hà Nội

[![CI](https://github.com/DoTu202/gu-hanoi/actions/workflows/ci.yml/badge.svg)](https://github.com/DoTu202/gu-hanoi/actions/workflows/ci.yml)

Gu is a mobile app (iOS and Android) for finding coffee shops in Hanoi that match your taste: shops near you ranked by quality and distance, filtered by style, drinks, brew method or "open now", with reviews from people who were actually there. Shop owners claim their shop, keep its hours, menu and photos up to date and answer customers; admins moderate every change before it goes public.

I designed and built the whole project on my own: the Expo / React Native app, the NestJS API, the PostgreSQL + PostGIS data model, caching, push notifications, the tests and the CI/CD pipeline. The API is deployed on Render with a Neon database. The interface is in Vietnamese and built for users in Hanoi.

**Stack:** Expo SDK 58 · React Native 0.88 · TypeScript · TanStack Query · NestJS 12 · Prisma 7 · PostgreSQL 16 + PostGIS · Redis · Cloudinary · Expo Push · Vitest · Jest · GitHub Actions · Render · Neon

<!-- TODO: screenshots (docs/screenshots/*.png), 4 across, like BookingPT -->
<!-- TODO: demo video link (YouTube, unlisted) -->

**Try it:** the API runs at `https://hanoi-coffee-api.onrender.com/api/v1/health`. It is on Render's free plan, so the first request after a quiet period takes about 50 seconds while the server wakes up.

---

- [What it does](#what-it-does)
- [Technical problems I solved](#technical-problems-i-solved)
- [Architecture](#architecture)
- [Running it locally](#running-it-locally)
- [Project structure](#project-structure)
- [Tests and CI](#tests-and-ci)
- [What I would build next](#what-i-would-build-next)

## What it does

The app has three roles, each with its own navigation.

**Coffee lovers**
- **Discover.** Shops near you, ranked by score and distance, with filters for style (specialty, workspace, view, vintage…), brew method, quiet spaces, shops that roast in house and "open now". A map view colours each marker by the shop's main style.
- **Personal ranking.** Save a taste profile (districts, styles, favourite drinks, budget, needs such as parking or a work table) and the feed boosts shops that match it.
- **Shop page.** Hours, menu, Wi-Fi and outlets, coffee profile, photos, reviews and directions in Google or Apple Maps.
- **Reviews.** Score drinks, service and space, add photos. A review written within 150 m of the shop is marked as a verified visit. Reviews reported three times are hidden until an admin looks at them.
- **Chat.** Message an owner directly, or ask the assistant for suggestions in plain Vietnamese ("quán yên tĩnh ở Ba Đình có pour over"). The assistant is rule-based, not an LLM.
- **Account.** Email sign-up with a verification code, Google sign-in on Android, forgot password, bookmarks, notification inbox and push.

**Shop owners**
- Submit a new shop or claim an existing one, with proof photos.
- Update hours, prices, Wi-Fi, announcements, menu and photos instantly; identity changes (name, address, location) go through moderation.
- Close temporarily (bookmarkers are notified), reply publicly to reviews, answer customers in an inbox, and see a profile-completeness score and basic insights.

**Admins**
- Approve, reject or request revision on submissions, claims and identity changes, with a full audit log.
- Manage the catalog, users and reported reviews.

## Technical problems I solved

**1. "Shops near me, open now" in one query.**
Each shop stores a PostGIS `geography(Point)` column with a GiST index next to plain lat/lng columns (Prisma can't write geography, so every create or move also updates it with raw SQL). The nearby feed is a single SQL query: `ST_DWithin` for the radius, "open now" computed in the `Asia/Ho_Chi_Minh` time zone (including shops open past midnight, closed days and an owner's temporary closure), and a ranking of `0.75 × overall score + 0.25 × distance decay`, plus an optional taste boost. `geography` measures in metres on the Earth's surface, so the radius is correct without projecting coordinates.

**2. Shop scores that stay correct when reviews change at the same time.**
A shop's score blends editorial scores (60%) with community reviews (40%). Every write that changes which reviews are published (create, edit, delete, hide, restore) runs in a transaction that first locks the shop row with `SELECT … FOR UPDATE`, then recalculates. Without the lock, two reviews saved at the same moment could each recalculate from a stale set and the last write would drop one of them.

**3. An admin clicking "approve" twice.**
Moderation transitions use `updateMany({ where: { id, status: expected } })` and check the affected count, so only one of two concurrent requests can move a request from `PENDING`. The approval, the change to the shop (including the PostGIS column) and the audit log are written in one transaction.

**4. Cache invalidation without hunting for keys.**
Shop detail and nearby results are cached in Redis under versioned keys (`hc:shops:v<N>:…`). Every write that affects shops bumps the version after its transaction commits, which invalidates everything at once without scanning keys. Nearby coordinates are rounded before querying so one cache key always maps to one result. If Redis is down, reads go straight to the database instead of failing.

**5. Refresh tokens that can actually be revoked.**
Access tokens live 15 minutes, refresh tokens 7 days and only the latest one is valid. The server stores a SHA-256 of it, not bcrypt: bcrypt only reads the first 72 bytes, which are identical across one user's JWTs, so old tokens would still have matched. Changing the password rejects every access token issued before it.

**6. Email codes that don't leak who has an account.**
Verification and reset codes are 6 digits, hashed, valid for 10 minutes with 5 attempts (counted atomically before comparing) and one email per minute. The email is sent without awaiting, so known and unknown addresses answer equally fast and "forgot password" can't be used to probe for accounts. Mail goes through the Gmail API over HTTPS because Render's free plan blocks SMTP.

## Architecture

```mermaid
flowchart LR
  App["Expo app (iOS / Android)"] -- "REST / JSON" --> API["NestJS API (Render)"]
  App -- "signed upload" --> CDN["Cloudinary"]
  API --> DB[("PostgreSQL + PostGIS (Neon)")]
  API --> Cache[("Redis")]
  API -- "Expo Push" --> App
  API -- "Gmail API" --> Mail["Verification emails"]
  CI["GitHub Actions"] -- "prisma migrate deploy" --> DB
```

- The API has 12 feature modules (auth, shops, reviews, moderation, merchant, chat, notifications, uploads…), 17 Prisma models and a shared HTTP setup used by both the server and the e2e tests.
- Owners never edit public shop identity directly: changes are moderation requests whose payload is validated again when resubmitted and applied in a transaction on approval.
- Optional integrations (Redis, Cloudinary, Gmail, Google sign-in, push) degrade instead of crashing when they are not configured.
- The app keeps screens presentational: HTTP calls live in per-domain API modules, TanStack Query hooks wrap them, and tokens are stored in the Keychain / Keystore.

More detail on the data model, auth, ranking, moderation, caching, the mobile app and deployment: [docs/architecture.md](docs/architecture.md).

## Running it locally

Requirements: Node.js 22, Docker, and Xcode or Android Studio (or Expo Go).

```bash
git clone https://github.com/DoTu202/gu-hanoi.git
cd gu-hanoi

# API: PostGIS + Redis in Docker, API at http://localhost:3000/api/v1
cd hanoi-coffee-backend
cp .env.example .env   # use the Postgres password from docker-compose.yml
docker compose up -d
npm install
npx prisma migrate deploy
npm run seed            # style tags, 95 Hanoi shops and 3 demo accounts
npm run start:dev       # OpenAPI docs at http://localhost:3000/api/docs

# Mobile app
cd ../hanoi-coffee-mobile
npm install
npx expo start
```

Demo accounts for local development only, created by `npm run seed` and never seeded in production (password `Password@123`): `user@hanoicoffee.vn`, `owner@hanoicoffee.vn`, `admin@hanoicoffee.vn`. Email codes are printed to the server log when `MAIL_TRANSPORT=log` is set in `.env`.

## Project structure

```text
├── hanoi-coffee-backend/        NestJS API
│   ├── src/modules/             one folder per feature: controller, service, dto/
│   ├── src/common/              cache, pagination, guards, decorators, filters
│   ├── src/prisma/              schema, migrations, seed (95 shops)
│   └── test/                    e2e tests against a separate test database
├── hanoi-coffee-mobile/         Expo app
│   └── src/
│       ├── api/                 axios client, per-domain endpoints, query keys
│       ├── hooks/               TanStack Query hooks
│       ├── navigation/          one tab navigator per role
│       ├── screens/             user, owner, admin, auth
│       ├── components/          ui primitives, shop, owner, admin
│       └── theme/               design tokens
├── docs/architecture.md         how the system works
├── .github/workflows/ci.yml     lint, build, tests, production migrations
└── render.yaml                  Render blueprint for the API
```

## Tests and CI

```bash
cd hanoi-coffee-backend
npm test               # 206 unit tests (Vitest)
npm run test:e2e       # 56 e2e tests through the real app; needs Docker running

cd ../hanoi-coffee-mobile
npm test               # 175 unit, hook and screen tests (Jest + Testing Library)
```

The e2e tests run against their own database (the name must end in `_test`, or setup refuses to run), reset and re-seeded before each run. They cover sign-up with email verification, the moderation lifecycle, reviews and scores, owner tools, chat and rate limits.

On every pull request GitHub Actions runs lint, build, unit and e2e tests for the API against real PostGIS and Redis containers, and type-checks and tests the app. On `main` it then applies pending migrations to the production database, while Render deploys the same commit.

## What I would build next

- A web admin dashboard (React) on the same API
- Real photos for the most popular shops, uploaded by owners or with permission
- Sign in with Apple, then an iOS store build
- Better recommendations from bookmarks and review history

## Contact

Đỗ Minh Tú · [github.com/DoTu202](https://github.com/DoTu202)
