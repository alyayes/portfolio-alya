import mysql from 'mysql2/promise';
import { portfolioData as defaults } from '../src/data/portfolio';

/**
 * MySQL connection + schema for the portfolio CMS.
 *
 * Tables:
 *  - sections     one row per single-object section (person, about, contact, ...), stored as JSON
 *  - projects     one row per project, ordered by sort_order
 *  - experiences  one row per experience entry, ordered by sort_order
 *
 * The database and tables are created automatically on first start, and filled
 * with the current content of src/data/portfolio.ts when empty.
 */

/**
 * Connection settings. Accepts the names hosting panels inject automatically:
 *  - DATABASE_URL=mysql://user:pass@host:3306/name (Prisma style)
 *  - DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD (Laravel style)
 *  - DB_NAME / DB_USER (this project's original names)
 * Individual DB_* values win over DATABASE_URL.
 */
function readDbConfig() {
  const env = process.env;
  let url: URL | undefined;
  try {
    if (env.DATABASE_URL) url = new URL(env.DATABASE_URL);
  } catch {
    console.warn('[cms] DATABASE_URL is not a valid URL, ignoring it.');
  }
  const fromUrl = (v: string | undefined) => (v ? decodeURIComponent(v) : undefined);
  return {
    host: env.DB_HOST || url?.hostname || '127.0.0.1',
    port: Number(env.DB_PORT || url?.port || 3306),
    user: env.DB_USER || env.DB_USERNAME || fromUrl(url?.username) || 'root',
    password: env.DB_PASSWORD ?? fromUrl(url?.password) ?? '',
    database: env.DB_NAME || env.DB_DATABASE || fromUrl(url?.pathname.replace(/^\//, '')) || 'porto_alya',
  };
}

const { database: dbName, ...baseConfig } = readDbConfig();
export const DB_NAME = dbName;

export let pool: mysql.Pool;

/** Section keys that are stored as a single JSON document each. */
export const SECTION_KEYS = ['person', 'hero', 'about', 'stickyFacts', 'resume', 'contact', 'achievements'] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

/** Connect, create the tables, and fill any empty ones with the default content. */
export async function initDatabase() {
  await createSchema();
  await seedDatabase();
}

/** Connect and create the database tables if they do not exist yet. */
export async function createSchema() {
  // Locally we create the database if needed. On hosting the database already exists and the
  // user often may not create databases, so a failure here is fine as long as it exists.
  const bootstrap = await mysql.createConnection(baseConfig);
  try {
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } catch (err: any) {
    console.warn(`[cms] Skipping CREATE DATABASE (${err?.code ?? err}); using existing "${DB_NAME}".`);
  } finally {
    await bootstrap.end();
  }

  pool = mysql.createPool({ ...baseConfig, database: DB_NAME, connectionLimit: 5, charset: 'utf8mb4' });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sections (
      section_key VARCHAR(50) PRIMARY KEY,
      data JSON NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS projects (
      id VARCHAR(80) PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      title VARCHAR(200) NOT NULL,
      year VARCHAR(20) NOT NULL DEFAULT '',
      category VARCHAR(120) NOT NULL DEFAULT '',
      summary TEXT,
      cover_image VARCHAR(500) NOT NULL DEFAULT '',
      cover_alt VARCHAR(300) NOT NULL DEFAULT '',
      tags JSON,
      role VARCHAR(150) NOT NULL DEFAULT '',
      duration VARCHAR(80) NOT NULL DEFAULT '',
      challenge TEXT,
      solution TEXT,
      highlights JSON,
      live_url VARCHAR(500) NOT NULL DEFAULT '',
      repo_url VARCHAR(500) NOT NULL DEFAULT '',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS experiences (
      id VARCHAR(80) PRIMARY KEY,
      sort_order INT NOT NULL DEFAULT 0,
      role VARCHAR(150) NOT NULL,
      company VARCHAR(150) NOT NULL DEFAULT '',
      period VARCHAR(80) NOT NULL DEFAULT '',
      location VARCHAR(120) NOT NULL DEFAULT '',
      description TEXT,
      node_tone VARCHAR(20) NOT NULL DEFAULT 'periwinkle',
      skills JSON,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`);

  // added later: optional photos per experience (`image` = first photo, kept for older data)
  for (const [col, def] of [
    ['image', "VARCHAR(500) NOT NULL DEFAULT ''"],
    ['image_alt', "VARCHAR(300) NOT NULL DEFAULT ''"],
    ['images', 'JSON NULL'],
  ]) {
    const [[{ n }]] = (await pool.query(
      'SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "experiences" AND COLUMN_NAME = ?',
      [DB_NAME, col],
    )) as any;
    if (!n) await pool.query(`ALTER TABLE experiences ADD COLUMN ${col} ${def}`);
  }
  await pool.query("UPDATE experiences SET images = JSON_ARRAY(image) WHERE images IS NULL AND image <> ''");
  {
    const [[{ n }]] = (await pool.query(
      'SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "projects" AND COLUMN_NAME = "gallery"',
      [DB_NAME],
    )) as any;
    if (!n) await pool.query('ALTER TABLE projects ADD COLUMN gallery JSON NULL');
  }

  // messages sent from the website's contact form
  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(200) NOT NULL,
      message TEXT NOT NULL,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
}

/** Default value of each JSON section, taken from src/data/portfolio.ts. */
export function defaultSection(key: SectionKey): unknown {
  switch (key) {
    case 'person':
      return defaults.person;
    case 'hero':
      return { marqueePhrase: defaults.marqueePhrase };
    case 'about':
      return defaults.about;
    case 'stickyFacts':
      return defaults.stickyFacts;
    case 'resume':
      return defaults.resume;
    case 'contact':
      return defaults.contact;
    case 'achievements':
      return { items: defaults.achievements };
  }
}

export interface SeedResult {
  sections: number;
  projects: number;
  experiences: number;
}

/**
 * Seeder: fills the database with the content of src/data/portfolio.ts.
 *
 * - default: only fills what is missing (sections without a row, empty projects/experiences tables),
 *   so content edited in the CMS is never overwritten. Runs on every server start.
 * - fresh: replaces all sections, projects and experiences with the defaults. Contact form
 *   messages are kept.
 *
 * Returns how many rows were written per table.
 */
export async function seedDatabase({ fresh = false }: { fresh?: boolean } = {}): Promise<SeedResult> {
  const result: SeedResult = { sections: 0, projects: 0, experiences: 0 };
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    for (const key of SECTION_KEYS) {
      const sql = fresh
        ? 'INSERT INTO sections (section_key, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)'
        : 'INSERT IGNORE INTO sections (section_key, data) VALUES (?, ?)';
      const [res] = (await conn.query(sql, [key, JSON.stringify(defaultSection(key))])) as any;
      if (res.affectedRows > 0) result.sections++;
    }

    if (fresh) {
      await conn.query('DELETE FROM projects');
      await conn.query('DELETE FROM experiences');
    }

    const [[{ n: projectCount }]] = (await conn.query('SELECT COUNT(*) AS n FROM projects')) as any;
    if (Number(projectCount) === 0) {
      for (const [i, p] of defaults.projects.entries()) await saveProject(p.id, p, i, conn);
      result.projects = defaults.projects.length;
    }

    const [[{ n: expCount }]] = (await conn.query('SELECT COUNT(*) AS n FROM experiences')) as any;
    if (Number(expCount) === 0) {
      for (const [i, e] of defaults.experience.entries()) await saveExperience(e.id, e, i, conn);
      result.experiences = defaults.experience.length;
    }

    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** mysql2 returns JSON columns parsed on MySQL, but as strings on MariaDB. */
export function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

/* ---------------- Projects ---------------- */

export function rowToProject(r: any) {
  return {
    id: r.id,
    title: r.title,
    year: r.year,
    category: r.category,
    summary: r.summary ?? '',
    coverImage: r.cover_image,
    coverAlt: r.cover_alt,
    gallery: parseJson(r.gallery, []),
    tags: parseJson(r.tags, []),
    role: r.role,
    duration: r.duration,
    challenge: r.challenge ?? '',
    solution: r.solution ?? '',
    highlights: parseJson(r.highlights, []),
    liveUrl: r.live_url,
    repoUrl: r.repo_url,
  };
}

export async function listProjects() {
  const [rows] = (await pool.query('SELECT * FROM projects ORDER BY sort_order, title')) as any;
  return rows.map(rowToProject);
}

type Queryable = Pick<mysql.Pool, 'query'>;

export async function saveProject(id: string, p: any, sortOrder?: number, db: Queryable = pool) {
  const values = [
    String(p.title ?? '').trim() || 'Untitled project',
    String(p.year ?? ''),
    String(p.category ?? ''),
    String(p.summary ?? ''),
    String(p.coverImage ?? ''),
    String(p.coverAlt ?? ''),
    JSON.stringify(Array.isArray(p.tags) ? p.tags : []),
    String(p.role ?? ''),
    String(p.duration ?? ''),
    String(p.challenge ?? ''),
    String(p.solution ?? ''),
    JSON.stringify(Array.isArray(p.highlights) ? p.highlights : []),
    String(p.liveUrl ?? ''),
    String(p.repoUrl ?? ''),
    JSON.stringify(Array.isArray(p.gallery) ? p.gallery : []),
  ];
  await db.query(
    `INSERT INTO projects
       (id, sort_order, title, year, category, summary, cover_image, cover_alt, tags, role, duration,
        challenge, solution, highlights, live_url, repo_url, gallery)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), year = VALUES(year), category = VALUES(category), summary = VALUES(summary),
       cover_image = VALUES(cover_image), cover_alt = VALUES(cover_alt), tags = VALUES(tags),
       role = VALUES(role), duration = VALUES(duration), challenge = VALUES(challenge),
       solution = VALUES(solution), highlights = VALUES(highlights), live_url = VALUES(live_url),
       repo_url = VALUES(repo_url), gallery = VALUES(gallery)`,
    [id, sortOrder ?? (await nextSortOrder('projects')), ...values],
  );
}

/* ---------------- Experiences ---------------- */

export function rowToExperience(r: any) {
  return {
    id: r.id,
    role: r.role,
    company: r.company,
    period: r.period,
    location: r.location,
    description: r.description ?? '',
    nodeTone: r.node_tone,
    skills: parseJson(r.skills, []),
    images: parseJson<string[]>(r.images, r.image ? [r.image] : []),
    imageAlt: r.image_alt ?? '',
  };
}

export async function listExperiences() {
  const [rows] = (await pool.query('SELECT * FROM experiences ORDER BY sort_order, role')) as any;
  return rows.map(rowToExperience);
}

export async function saveExperience(id: string, e: any, sortOrder?: number, db: Queryable = pool) {
  const images: string[] = (Array.isArray(e.images) ? e.images : e.image ? [e.image] : [])
    .map((u: unknown) => String(u ?? '').trim())
    .filter(Boolean);
  const tone = ['periwinkle', 'pink', 'mint'].includes(e.nodeTone) ? e.nodeTone : 'periwinkle';
  await db.query(
    `INSERT INTO experiences (id, sort_order, role, company, period, location, description, node_tone, skills, image, image_alt, images)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       role = VALUES(role), company = VALUES(company), period = VALUES(period), location = VALUES(location),
       description = VALUES(description), node_tone = VALUES(node_tone), skills = VALUES(skills),
       image = VALUES(image), image_alt = VALUES(image_alt), images = VALUES(images)`,
    [
      id,
      sortOrder ?? (await nextSortOrder('experiences')),
      String(e.role ?? '').trim() || 'Untitled role',
      String(e.company ?? ''),
      String(e.period ?? ''),
      String(e.location ?? ''),
      String(e.description ?? ''),
      tone,
      JSON.stringify(Array.isArray(e.skills) ? e.skills : []),
      images[0] ?? '',
      String(e.imageAlt ?? ''),
      JSON.stringify(images),
    ],
  );
}

/* ---------------- Shared ---------------- */

async function nextSortOrder(table: 'projects' | 'experiences') {
  const [[row]] = (await pool.query(`SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM ${table}`)) as any;
  return Number(row.n);
}

export async function reorder(table: 'projects' | 'experiences', ids: string[]) {
  for (const [i, id] of ids.entries()) {
    await pool.query(`UPDATE ${table} SET sort_order = ? WHERE id = ?`, [i, id]);
  }
}

export async function getSections() {
  const [rows] = (await pool.query('SELECT section_key, data FROM sections')) as any;
  const out: Record<string, unknown> = {};
  for (const r of rows) {
    const fallback = defaultSection(r.section_key);
    const value = parseJson(r.data, fallback);
    // Fill in fields added after the row was saved (e.g. about.education) from the defaults.
    const isObj = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
    out[r.section_key] = isObj(value) && isObj(fallback) ? { ...(fallback as object), ...(value as object) } : value;
  }
  return out as Record<SectionKey, any>;
}

export async function saveSection(key: SectionKey, data: unknown) {
  await pool.query(
    'INSERT INTO sections (section_key, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)',
    [key, JSON.stringify(data)],
  );
}

/** Full content in the same shape as `portfolioData`, used by the public site. */
export async function getContent() {
  const s = await getSections();
  return {
    person: s.person,
    marqueePhrase: s.hero?.marqueePhrase ?? defaults.marqueePhrase,
    stickyFacts: s.stickyFacts,
    projects: await listProjects(),
    about: s.about,
    experience: await listExperiences(),
    achievements: Array.isArray(s.achievements?.items) ? s.achievements.items : [],
    resume: s.resume,
    contact: s.contact,
  };
}
