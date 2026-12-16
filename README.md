# Alya Permata · Portfolio

Soft-3D pastel portfolio (React 19, Vite, Tailwind v4, react-three-fiber) with a small
Express + MySQL CMS for editing content at `/admin`.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env` and fill in your MySQL details and `ADMIN_PASSWORD`.
3. Start MySQL, then `npm run dev`
   - site: http://localhost:3000
   - admin: http://localhost:3000/admin
   - API: http://localhost:4000

Tables are created and filled with the content of `src/data/portfolio.ts` on first start.

## Deploy (front end and API as two sites)

**Front end (static)**

- build: `npm ci && npm run build`
- output folder: `dist`
- domain: e.g. `example.com`

**API (Node.js 20.11+)**

- build: `npm ci`
- start: `npm run start:api`
- mounted at `example.com/api` (works with or without the `/api` prefix being stripped)
- env:
  - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
  - `ADMIN_PASSWORD`, `ADMIN_SECRET`
  - `PORT` is read automatically when the host provides it

Images uploaded through the CMS are stored in `uploads/` on the API server and served at
`/api/uploads/...`. Keep important images in `public/images/` so they survive redeploys.

**Single server alternative:** `npm ci && npm run build`, then `npm start` serves both the
site and the API from one Node process.
