import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', true);
app.use(express.json({ limit: '100kb' }));

// In-memory rate limiter for report submissions (5 per 10 min per IP)
const REPORT_WINDOW_MS = 10 * 60 * 1000;
const REPORT_MAX_PER_WINDOW = 5;
const reportHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const prev = reportHits.get(ip) ?? [];
  const active = prev.filter((ts) => now - ts < REPORT_WINDOW_MS);
  if (active.length >= REPORT_MAX_PER_WINDOW) {
    reportHits.set(ip, active);
    return true;
  }
  active.push(now);
  reportHits.set(ip, active);
  // Opportunistic cleanup to keep memory bounded
  if (reportHits.size > 2000) {
    for (const [k, v] of reportHits.entries()) {
      const kept = v.filter((ts) => now - ts < REPORT_WINDOW_MS);
      if (kept.length === 0) reportHits.delete(k);
      else reportHits.set(k, kept);
    }
  }
  return false;
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '0.0.0.0' || h === '::1' || h.endsWith('.local')) {
    return true;
  }
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) {
    return true;
  }
  return false;
}

function getBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto']?.toString().split(',')[0] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host']?.toString().split(',')[0] || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'appvault' });
});

app.post('/api/report-rate-check', (req: Request, res: Response) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (isRateLimited(ip)) {
    res.status(429).json({
      allowed: false,
      error: 'Too many reports submitted recently. Please wait a few minutes before submitting another report.',
    });
    return;
  }
  res.json({ allowed: true });
});

app.post('/api/validate-url', (req: Request, res: Response) => {
  const raw = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!raw || raw.length > 1000) {
    res.status(400).json({ valid: false, error: 'URL is required and must be under 1,000 characters.' });
    return;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') {
      res.status(400).json({ valid: false, error: 'Only HTTPS external download URLs are permitted.' });
      return;
    }
    if (isBlockedHost(parsed.hostname)) {
      res.status(400).json({ valid: false, error: 'Local or private network URLs are not permitted.' });
      return;
    }
    res.json({ valid: true, normalizedUrl: parsed.toString(), hostname: parsed.hostname });
  } catch {
    res.status(400).json({ valid: false, error: 'Please enter a valid HTTPS URL.' });
  }
});

app.get('/robots.txt', (req: Request, res: Response) => {
  const baseUrl = getBaseUrl(req);
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /profile',
    'Disallow: /favorites',
    'Disallow: /login',
    'Disallow: /signup',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
  res.type('text/plain').send(body);
});

app.get('/sitemap.xml', (req: Request, res: Response) => {
  const baseUrl = getBaseUrl(req);
  const today = new Date().toISOString().split('T')[0];
  const staticRoutes = [
    { loc: '/', changefreq: 'daily', priority: '1.0' },
    { loc: '/search', changefreq: 'daily', priority: '0.9' },
    { loc: '/search?platform=android', changefreq: 'daily', priority: '0.9' },
    { loc: '/search?platform=windows', changefreq: 'daily', priority: '0.9' },
    { loc: '/search?type=game', changefreq: 'daily', priority: '0.9' },
    { loc: '/search?license=paid', changefreq: 'weekly', priority: '0.8' },
    { loc: '/search?sort=latest', changefreq: 'daily', priority: '0.8' },
    { loc: '/categories', changefreq: 'weekly', priority: '0.8' },
    { loc: '/about', changefreq: 'monthly', priority: '0.5' },
    { loc: '/contact', changefreq: 'monthly', priority: '0.5' },
    { loc: '/privacy', changefreq: 'monthly', priority: '0.4' },
    { loc: '/terms', changefreq: 'monthly', priority: '0.4' },
    { loc: '/dmca', changefreq: 'monthly', priority: '0.5' },
    { loc: '/report', changefreq: 'monthly', priority: '0.5' },
    { loc: '/sitemap', changefreq: 'weekly', priority: '0.4' },
  ];

  const escapeXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const urls = staticRoutes
    .map(
      (r) =>
        `  <url>\n    <loc>${escapeXml(baseUrl + r.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  res.type('application/xml').send(xml);
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AppVault server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AppVault server:', err);
  process.exit(1);
});
