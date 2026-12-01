# Gu Hà Nội API

NestJS + Prisma + PostgreSQL/PostGIS backend for the Gu Hà Nội app. See the [project README](../README.md) for an overview, setup, architecture and tests.

```bash
docker compose up -d   # PostGIS (port 5433) + Redis
npm run start:dev      # http://localhost:3000/api/v1, OpenAPI docs at /api/docs
npm test               # unit tests
npm run test:e2e       # e2e tests (separate _test database)
```
