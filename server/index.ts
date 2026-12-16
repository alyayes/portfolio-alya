import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  SECTION_KEYS,
  type SectionKey,
  getContent,
  getSections,
  initDatabase,
  listExperiences,
  listProjects,
  pool,
  reorder,
  saveExperience,
  saveProject,
  saveSection,
} from './db';

/**
 * Portfolio CMS API.
 *
 *   GET  /api/content                 public: whole site content
 *   POST /api/auth/login              { password } -> { token }
 *   GET  /api/auth/me                 check token
 *   GET  /api/admin/content           sections + lists for the admin panel
 *   PUT  /api/sections/:key           save one section (person, hero, about, stickyFacts, resume, contact, achievements)
 *   POST /api/projects                create      PUT /api/projects/:id   update
 *   DELETE /api/projects/:id          delete      PUT /api/projects-order { ids }
 *   (same routes for /api/experiences)
 *   POST /api/upload                  multipart "file" -> { url }
 */

const ROOT = path.resolve(import.meta.dirname, '..');
// hosts usually hand the port in via PORT; API_PORT is the local dev setting
const PORT = Number(process.env.PORT || process.env.API_PORT || 4000);
const IS_PROD = process.argv.includes('--prod');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const TOKEN_SECRET = process.env.ADMIN_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const UPLOAD_DIR = path.join(ROOT, 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

if (!process.env.ADMIN_SECRET) {
  console.warn('[cms] ADMIN_SECRET is not set: admin logins will be signed out whenever the server restarts.');
}
if (!ADMIN_PASSWORD) {
  console.warn('[cms] ADMIN_PASSWORD is not set in .env — admin login is disabled until you set it.');
}

/* ---------------- Auth (signed token, no extra dependency) ---------------- */

function sign(payload: string) {
  return crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
}

function createToken() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token: string | undefined) {
  if (!token) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return false;
  }
  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof exp === 'number' && exp > Date.now();
  } catch {
    return false;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!verifyToken(token)) return res.status(401).json({ error: 'Sesi habis, silakan login lagi.' });
  next();
}

function safeEqual(a: string, b: string) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/* ---------------- Helpers ---------------- */

// Behind the host's proxy every request comes from the proxy's address, which would make the
// login and message limits shared by all visitors. Cloudflare passes the real visitor address
// in CF-Connecting-IP (and overwrites any value a visitor sends), so prefer that.
function clientIp(req: Request) {
  const cf = req.headers['cf-connecting-ip'];
  return (Array.isArray(cf) ? cf[0] : cf) || req.ip || 'unknown';
}

const asyncRoute =
  (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

function slugId(text: string, prefix: string) {
  const base = String(text || prefix)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return `${base || prefix}-${crypto.randomBytes(3).toString('hex')}`;
}

/* ---------------- App ---------------- */

const app = express();
// When the host mounts this server at /api and strips that prefix, put it back so the routes still match.
app.use((req, _res, next) => {
  if (!IS_PROD && !req.url.startsWith('/api/') && !req.url.startsWith('/uploads/')) req.url = `/api${req.url}`;
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
// uploads are also served under /api so they work when only /api reaches this server
app.use('/api/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

app.get(
  '/api/content',
  asyncRoute(async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(await getContent());
  }),
);

// Login: simple per-IP throttle against password guessing
const loginAttempts = new Map<string, { count: number; until: number }>();
app.post('/api/auth/login', (req, res) => {
  const ip = clientIp(req);
  const entry = loginAttempts.get(ip);
  if (entry && entry.until > Date.now() && entry.count >= 5) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' });
  }
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ error: 'ADMIN_PASSWORD belum diatur di file .env.' });
  }
  const password = String(req.body?.password ?? '');
  if (!safeEqual(password, ADMIN_PASSWORD)) {
    const next = entry && entry.until > Date.now() ? entry.count + 1 : 1;
    loginAttempts.set(ip, { count: next, until: Date.now() + 5 * 60 * 1000 });
    return res.status(401).json({ error: 'Password salah.' });
  }
  loginAttempts.delete(ip);
  res.json({ token: createToken() });
});

app.get('/api/auth/me', requireAuth, (_req, res) => res.json({ ok: true }));

app.get(
  '/api/admin/content',
  requireAuth,
  asyncRoute(async (_req, res) => {
    res.json({
      sections: await getSections(),
      projects: await listProjects(),
      experiences: await listExperiences(),
    });
  }),
);

app.put(
  '/api/sections/:key',
  requireAuth,
  asyncRoute(async (req, res) => {
    const key = req.params.key as SectionKey;
    if (!SECTION_KEYS.includes(key)) return res.status(404).json({ error: 'Section tidak dikenal.' });
    if (!req.body || typeof req.body !== 'object') return res.status(400).json({ error: 'Data tidak valid.' });
    await saveSection(key, req.body);
    res.json({ ok: true });
  }),
);

/* Projects */
app.post(
  '/api/projects',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = slugId(req.body?.title, 'project');
    await saveProject(id, req.body ?? {});
    res.status(201).json({ id });
  }),
);
app.put(
  '/api/projects/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    await saveProject(req.params.id, req.body ?? {});
    res.json({ ok: true });
  }),
);
app.delete(
  '/api/projects/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  }),
);
app.put(
  '/api/projects-order',
  requireAuth,
  asyncRoute(async (req, res) => {
    await reorder('projects', Array.isArray(req.body?.ids) ? req.body.ids.map(String) : []);
    res.json({ ok: true });
  }),
);

/* Experiences */
app.post(
  '/api/experiences',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = slugId(req.body?.role, 'exp');
    await saveExperience(id, req.body ?? {});
    res.status(201).json({ id });
  }),
);
app.put(
  '/api/experiences/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    await saveExperience(req.params.id, req.body ?? {});
    res.json({ ok: true });
  }),
);
app.delete(
  '/api/experiences/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    await pool.query('DELETE FROM experiences WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  }),
);
app.put(
  '/api/experiences-order',
  requireAuth,
  asyncRoute(async (req, res) => {
    await reorder('experiences', Array.isArray(req.body?.ids) ? req.body.ids.map(String) : []);
    res.json({ ok: true });
  }),
);

/* Contact form messages */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const messageAttempts = new Map<string, number[]>();
app.post(
  '/api/messages',
  asyncRoute(async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const message = String(req.body?.message ?? '').trim();
    // hidden field that people never fill in, bots often do
    if (String(req.body?.website ?? '').trim()) return res.status(201).json({ ok: true });
    if (!name || name.length > 120) return res.status(400).json({ error: 'invalid-name' });
    if (!EMAIL_RE.test(email) || email.length > 200) return res.status(400).json({ error: 'invalid-email' });
    if (message.length < 2 || message.length > 5000) return res.status(400).json({ error: 'invalid-message' });

    // at most 5 messages per IP every 10 minutes
    const ip = clientIp(req);
    const now = Date.now();
    const recent = (messageAttempts.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
    if (recent.length >= 5) return res.status(429).json({ error: 'too-many' });
    messageAttempts.set(ip, [...recent, now]);

    await pool.query('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)', [name, email, message]);
    res.status(201).json({ ok: true });
  }),
);
app.get(
  '/api/messages',
  requireAuth,
  asyncRoute(async (_req, res) => {
    const [rows] = await pool.query('SELECT id, name, email, message, is_read, created_at FROM messages ORDER BY created_at DESC, id DESC');
    res.json(
      (rows as any[]).map((r) => ({ id: r.id, name: r.name, email: r.email, message: r.message, read: Boolean(r.is_read), createdAt: r.created_at })),
    );
  }),
);
app.put(
  '/api/messages/:id/read',
  requireAuth,
  asyncRoute(async (req, res) => {
    await pool.query('UPDATE messages SET is_read = ? WHERE id = ?', [req.body?.read === false ? 0 : 1, Number(req.params.id)]);
    res.json({ ok: true });
  }),
);
app.delete(
  '/api/messages/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    await pool.query('DELETE FROM messages WHERE id = ?', [Number(req.params.id)]);
    res.json({ ok: true });
  }),
);

/* Image upload */
const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ALLOWED_TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, Boolean(ALLOWED_TYPES[file.mimetype])),
});
app.post('/api/upload', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File harus berupa gambar (JPG, PNG, WEBP, GIF, AVIF) maks 10 MB.' });
  res.status(201).json({ url: `/api/uploads/${req.file.filename}` });
});

/* Production: serve the built site from the same server */
if (IS_PROD) {
  const dist = path.join(ROOT, 'dist');
  app.use(express.static(dist));
  app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[cms]', err);
  const message = err?.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 10 MB.' : 'Terjadi kesalahan di server.';
  res.status(err?.code === 'LIMIT_FILE_SIZE' ? 400 : 500).json({ error: message });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[cms] API ready on http://localhost:${PORT}${IS_PROD ? ' (serving dist/)' : ''}`);
    });
  })
  .catch((err) => {
    console.error('[cms] Could not connect to MySQL. Is it running (Laragon/XAMPP)? Check DB_* in .env.');
    console.error(err?.message ?? err);
    process.exit(1);
  });
