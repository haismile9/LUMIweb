# LUMI Web: Eyewear E-commerce

A full-stack online eyewear store with a customer storefront, an admin dashboard and a REST API.

## Features

- Products, categories and collections
- Cart, wishlist, checkout, orders and payments
- Coupons, shipping methods and shipping zones
- Email/password and Google sign-in
- Product reviews, CMS pages, store settings and statistics

## Tech stack

| Part | Folder | Technology |
|---|---|---|
| API | `api/` | NestJS 11, Prisma 7, PostgreSQL, Redis, BullMQ, MinIO, Swagger |
| Storefront | `frontend/` | Next.js 15, React 19, TanStack Query, Zustand, Tailwind CSS |
| Admin | `admin/` | React 18, Vite, Ant Design, TanStack Query, Zustand |
| Deployment | `nginx/`, `docker-compose.*.yml` | Docker Compose, Nginx |

## Architecture

```mermaid
flowchart LR
  S[Storefront - Next.js] --> A[API - NestJS]
  D[Admin - React] --> A
  A --> P[(PostgreSQL)]
  A --> R[(Redis / BullMQ)]
  A --> M[(MinIO)]
```

## Run locally

Requirements: Node.js 22, Docker.

```bash
# 1. Infrastructure
docker compose -f docker-compose.dev.yml up -d

# 2. API (create api/.env first, see below)
cd api && npm install
npx prisma generate && npx prisma migrate dev
npm run start:dev

# 3. Storefront (in a new terminal)
cd frontend && npm install && npm run dev

# 4. Admin (in a new terminal)
cd admin && npm install && npm run dev
```

The API runs on port 5002 by default, with Swagger UI at `http://localhost:5002/api/docs`. The dev PostgreSQL container listens on port **5433**.

### Environment variables

| App | Main variables |
|---|---|
| `api/.env` | `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET`, `S3_PUBLIC_URL`, `FRONTEND_URL`, `ADMIN_URL` |
| `api/.env` (optional features) | `SMTP_*`, `GOOGLE_CLIENT_ID`, `SEPAY_WEBHOOK_API_KEY` |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_BACKEND_API_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_SITE_URL` |
| `admin/.env` | `VITE_API_URL`, `VITE_FRONTEND_URL` |

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md)
- [Architecture](docs/ARCHITECTURE.md)
