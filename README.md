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

## Database seeder

| Command | What it does |
| --- | --- |
| `npm run seed` | Creates the tables and fills only what is empty. Content edited in the CMS is kept. |
| `npm run seed -- --fresh` | Resets all content (sections, projects, experiences) to `src/data/portfolio.ts`. Contact form messages are kept. |

The seeder uses the same `DB_*` settings as the server, so on hosting it can be run from the
site's terminal after the environment variables are set.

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
  - `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` (or `DATABASE_URL`;
    a panel that auto-injects either format works without extra setup)
  - `ADMIN_PASSWORD`, `ADMIN_SECRET`
  - `PORT` is read automatically when the host provides it

Images uploaded through the CMS are stored in `uploads/` on the API server and served at
`/api/uploads/...`. Keep important images in `public/images/` so they survive redeploys.

**Single server alternative:** `npm ci && npm run build`, then `npm start` serves both the
site and the API from one Node process.
