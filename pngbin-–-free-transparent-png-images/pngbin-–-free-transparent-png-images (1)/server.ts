import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import sharp from 'sharp';
import {
  CATEGORY_THUMBS_DIR,
  ORIGINALS_DIR,
  STORAGE_ROOT,
  THUMBNAILS_DIR,
  VECTORS_DIR,
  VECTOR_PREVIEWS_DIR,
  ensureStorageDirs,
  processAndStoreCategoryThumbnail,
  processAndStorePng,
  processAndStoreVectorFile,
  resolveSafeAssetPath,
} from './src/server/imageProcessor.ts';
import { ensureStarterAssets } from './src/server/starterCatalog.ts';

// Initialize Firebase Admin for ID token verification (requires no IAM)
if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}
const adminAuth = getAuth();

interface SitemapEntry {
  slug: string;
  categorySlug: string;
  title: string;
  description: string;
  imagePath: string;
  updatedAt: string;
}

interface VectorSitemapEntry {
  slug: string;
  updatedAt: string;
}

const dynamicSitemapEntries = new Map<string, SitemapEntry>();
const dynamicVectorEntries = new Map<string, VectorSitemapEntry>();
const dynamicCategorySlugs = new Set<string>();

// Simple sliding-window rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);
    if (!existing || now > existing.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (existing.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    }
    existing.count += 1;
    return next();
  };
}

const OWNER_EMAIL = 'islamicpngworld@gmail.com';

interface AuthReq extends Request {
  uid?: string;
  userEmail?: string;
}

async function isAuthorizedFirestoreAdmin(uid: string, idToken: string): Promise<boolean> {
  try {
    const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(uid)}`;
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!resp.ok) return false;
    const docData = (await resp.json()) as {
      fields?: {
        isActive?: { booleanValue?: boolean };
        role?: { stringValue?: string };
      };
    };
    const isActive = docData.fields?.isActive?.booleanValue === true;
    const role = docData.fields?.role?.stringValue;
    return isActive && (role === 'super_admin' || role === 'editor');
  } catch {
    return false;
  }
}

async function requireVerifiedAuth(req: AuthReq, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) {
      return res.status(403).json({ error: 'Verified email required for admin actions.' });
    }
    const isOwner = decoded.email?.toLowerCase() === OWNER_EMAIL.toLowerCase();
    if (!isOwner) {
      const hasAdminRole = await isAuthorizedFirestoreAdmin(decoded.uid, token);
      if (!hasAdminRole) {
        return res.status(403).json({
          error: 'Forbidden: Only the website owner or authorized admins can perform this action.',
        });
      }
    }
    req.uid = decoded.uid;
    req.userEmail = decoded.email;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 30 * 1024 * 1024, // 30MB hard ceiling; configurable limit checked per upload
    files: 1,
  },
});

const vectorUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 55 * 1024 * 1024, // Supports up to 50MB vector file + WebP/PNG preview
    files: 2,
  },
});

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function ensureOgCoverImage(): Promise<string> {
  const ogPath = path.join(STORAGE_ROOT, 'og-cover.png');
  if (fs.existsSync(ogPath)) return ogPath;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0F172A"/>
          <stop offset="100%" stop-color="#1E293B"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#bg)"/>
      <circle cx="1050" cy="110" r="240" fill="#2563EB" fill-opacity="0.18"/>
      <circle cx="140" cy="540" r="210" fill="#F59E0B" fill-opacity="0.10"/>
      <g transform="translate(100, 140)">
        <rect width="88" height="88" rx="20" fill="#1E293B" stroke="#334155" stroke-width="2"/>
        <path d="M22 24H50V52H22V24Z" fill="#2563EB"/>
        <path d="M36 36H64V64H36V36Z" fill="#FFFFFF" fill-opacity="0.94"/>
        <rect x="36" y="36" width="14" height="14" fill="#CBD5E1" fill-opacity="0.55"/>
        <rect x="50" y="50" width="14" height="14" fill="#CBD5E1" fill-opacity="0.55"/>
        <circle cx="67" cy="21" r="7" fill="#F59E0B"/>
      </g>
      <text x="212" y="204" font-family="Arial, sans-serif" font-size="54" font-weight="800" fill="#FFFFFF">PNG<tspan fill="#60A5FA">bin</tspan></text>
      <text x="100" y="315" font-family="Arial, sans-serif" font-size="52" font-weight="800" fill="#FFFFFF">Free Transparent PNG Images</text>
      <text x="100" y="380" font-family="Arial, sans-serif" font-size="30" font-weight="500" fill="#CBD5E1">Lossless 32-bit RGBA Downloads &amp; Free Browser Image Tools</text>
      <rect x="100" y="455" width="290" height="58" rx="12" fill="#2563EB"/>
      <text x="245" y="493" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#FFFFFF">pngbin.com</text>
      <text x="425" y="493" font-family="Arial, sans-serif" font-size="24" font-weight="600" fill="#FBBF24">1,000,000+ Downloads</text>
    </svg>
  `;
  await sharp(Buffer.from(svg)).png().toFile(ogPath);
  return ogPath;
}

async function startServer() {
  ensureStorageDirs();
  await ensureOgCoverImage();
  const starter = await ensureStarterAssets();

  for (const cat of starter.categories) {
    dynamicCategorySlugs.add(cat.slug);
  }
  for (const img of starter.images) {
    dynamicSitemapEntries.set(img.slug, {
      slug: img.slug,
      categorySlug: img.categorySlug,
      title: img.title,
      description: img.description,
      imagePath: img.imagePath,
      updatedAt: new Date().toISOString(),
    });
  }
  for (const vec of starter.vectors) {
    dynamicVectorEntries.set(vec.slug, {
      slug: vec.slug,
      updatedAt: new Date().toISOString(),
    });
  }

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Starter catalog endpoint (provides 20 categories + 20 transparent PNGs + starter vectors immediately)
  app.get('/api/starter-catalog', async (_req, res) => {
    try {
      const data = await ensureStarterAssets();
      res.json({
        categories: data.categories.map(({ svgInner: _svg, ...c }) => c),
        images: data.images.map(({ svg: _svg, ...img }) => img),
        vectors: data.vectors,
      });
    } catch (err) {
      console.error('Failed to load starter catalog:', err);
      res.status(500).json({ error: 'Failed to load catalog assets.' });
    }
  });

  // Protected PNG upload endpoint (single file per call so bulk queue tracks real progress)
  app.post(
    '/api/upload',
    rateLimit(120, 60_000),
    requireVerifiedAuth,
    upload.single('file'),
    async (req: AuthReq, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: 'No PNG file provided.' });
        }
        const maxSizeMb = Math.min(Math.max(Number(req.body?.maxSizeMb || 25), 1), 30);
        if (req.file.size > maxSizeMb * 1024 * 1024) {
          return res.status(413).json({
            error: `File exceeds configured ${maxSizeMb} MB upload limit.`,
          });
        }

        const customSlug = typeof req.body?.customSlug === 'string' ? req.body.customSlug : undefined;
        const requireAlpha = req.body?.requireAlpha === 'true';

        const result = await processAndStorePng(
          req.file.buffer,
          req.file.originalname,
          customSlug,
          requireAlpha
        );

        res.json(result);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'PNG upload failed.';
        res.status(400).json({ error: message });
      }
    }
  );

  // Protected category thumbnail upload
  app.post(
    '/api/upload/category-thumb',
    rateLimit(40, 60_000),
    requireVerifiedAuth,
    upload.single('file'),
    async (req: AuthReq, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: 'No image file provided.' });
        }
        const slug = typeof req.body?.slug === 'string' ? req.body.slug : 'category';
        const thumbnailUrl = await processAndStoreCategoryThumbnail(req.file.buffer, slug);
        res.json({ thumbnailUrl });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Thumbnail upload failed.';
        res.status(400).json({ error: message });
      }
    }
  );

  // Protected asset cleanup when image is deleted or replaced
  app.delete('/api/assets', requireVerifiedAuth, async (req: AuthReq, res: Response) => {
    try {
      const { imagePath, thumbnailPath } = req.body || {};
      if (typeof imagePath === 'string' && imagePath.startsWith('/assets/originals/')) {
        const fname = path.basename(imagePath);
        const safePath = resolveSafeAssetPath(ORIGINALS_DIR, fname);
        if (safePath && fs.existsSync(safePath)) {
          await fs.promises.unlink(safePath);
        }
      }
      if (typeof thumbnailPath === 'string' && thumbnailPath.startsWith('/assets/thumbnails/')) {
        const fname = path.basename(thumbnailPath);
        const safePath = resolveSafeAssetPath(THUMBNAILS_DIR, fname);
        if (safePath && fs.existsSync(safePath)) {
          await fs.promises.unlink(safePath);
        }
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to remove asset files.' });
    }
  });

  // Protected CDR / Vector upload endpoint (accepts vectorFile + optional/required previewFile)
  app.post(
    '/api/upload-vector',
    rateLimit(60, 60_000),
    requireVerifiedAuth,
    vectorUpload.fields([
      { name: 'vectorFile', maxCount: 1 },
      { name: 'previewFile', maxCount: 1 },
    ]),
    async (req: AuthReq, res: Response) => {
      try {
        const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
        const vectorFile = files?.vectorFile?.[0];
        const previewFile = files?.previewFile?.[0];

        if (!vectorFile) {
          return res.status(400).json({ error: 'No CDR or vector file provided.' });
        }
        const maxSizeMb = Math.min(Math.max(Number(req.body?.maxSizeMb || 50), 1), 50);
        if (vectorFile.size > maxSizeMb * 1024 * 1024) {
          return res.status(413).json({
            error: `Vector file exceeds configured ${maxSizeMb} MB limit.`,
          });
        }

        const customSlug = typeof req.body?.customSlug === 'string' ? req.body.customSlug : undefined;
        const result = await processAndStoreVectorFile(
          vectorFile.buffer,
          vectorFile.originalname,
          previewFile?.buffer,
          customSlug
        );
        res.json(result);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Vector file upload failed.';
        res.status(400).json({ error: message });
      }
    }
  );

  // Protected vector asset cleanup when vector record is deleted or replaced
  app.delete('/api/vector-assets', requireVerifiedAuth, async (req: AuthReq, res: Response) => {
    try {
      const { filePath, previewPath } = req.body || {};
      if (typeof filePath === 'string' && filePath.startsWith('/assets/vectors/')) {
        const fname = path.basename(filePath);
        const safePath = resolveSafeAssetPath(VECTORS_DIR, fname);
        if (safePath && fs.existsSync(safePath)) {
          await fs.promises.unlink(safePath);
        }
      }
      if (typeof previewPath === 'string' && previewPath.startsWith('/assets/vector-previews/')) {
        const fname = path.basename(previewPath);
        const safePath = resolveSafeAssetPath(VECTOR_PREVIEWS_DIR, fname);
        if (safePath && fs.existsSync(safePath)) {
          await fs.promises.unlink(safePath);
        }
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to remove vector asset files.' });
    }
  });

  // Sync published image & vector metadata into sitemap cache
  app.post('/api/seo-sync', requireVerifiedAuth, (req: AuthReq, res: Response) => {
    const { action, entry, categorySlug, type } = req.body || {};
    if (typeof categorySlug === 'string' && /^[a-z0-9\-]+$/.test(categorySlug)) {
      dynamicCategorySlugs.add(categorySlug);
    }
    if (type === 'vector') {
      if (action === 'upsert' && entry?.slug) {
        dynamicVectorEntries.set(String(entry.slug), {
          slug: String(entry.slug),
          updatedAt: new Date().toISOString(),
        });
      } else if (action === 'remove' && entry?.slug) {
        dynamicVectorEntries.delete(String(entry.slug));
      }
      return res.json({ ok: true });
    }
    if (action === 'upsert' && entry?.slug && entry?.categorySlug && entry?.imagePath) {
      dynamicSitemapEntries.set(entry.slug, {
        slug: String(entry.slug),
        categorySlug: String(entry.categorySlug),
        title: String(entry.title || entry.slug),
        description: String(entry.description || ''),
        imagePath: String(entry.imagePath),
        updatedAt: new Date().toISOString(),
      });
    } else if (action === 'remove' && entry?.slug) {
      dynamicSitemapEntries.delete(String(entry.slug));
    }
    res.json({ ok: true });
  });

  // Static asset serving with immutable cache headers & path confinement
  app.get('/assets/originals/:filename', (req, res) => {
    const safePath = resolveSafeAssetPath(ORIGINALS_DIR, req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).send('Not found');
    }
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(safePath);
  });

  app.get('/assets/thumbnails/:filename', (req, res) => {
    const safePath = resolveSafeAssetPath(THUMBNAILS_DIR, req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).send('Not found');
    }
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(safePath);
  });

  app.get('/assets/category-thumbs/:filename', (req, res) => {
    const safePath = resolveSafeAssetPath(CATEGORY_THUMBS_DIR, req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).send('Not found');
    }
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(safePath);
  });

  app.get('/assets/vector-previews/:filename', (req, res) => {
    const safePath = resolveSafeAssetPath(VECTOR_PREVIEWS_DIR, req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).send('Not found');
    }
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(safePath);
  });

  app.get('/assets/vectors/:filename', (req, res) => {
    const safePath = resolveSafeAssetPath(VECTORS_DIR, req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).send('Not found');
    }
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(safePath)}"`);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(safePath);
  });

  app.get('/assets/og-cover.png', async (_req, res) => {
    try {
      const ogPath = await ensureOgCoverImage();
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.sendFile(ogPath);
    } catch {
      return res.status(404).send('Not found');
    }
  });

  // Original lossless PNG download route
  app.get('/api/download/:filename', rateLimit(60, 60_000), (req, res) => {
    const safePath = resolveSafeAssetPath(ORIGINALS_DIR, req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'Requested PNG file not found.' });
    }
    const desiredSlug = typeof req.query.name === 'string'
      ? req.query.name.replace(/[^a-z0-9\-]/gi, '-').slice(0, 120)
      : path.basename(safePath, '.png');
    const downloadName = `${desiredSlug || 'pngbin-image'}.png`;

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(safePath);
  });

  // Original CDR / Vector download route preserving true extension
  app.get('/api/download-vector/:filename', rateLimit(60, 60_000), (req, res) => {
    const safePath = resolveSafeAssetPath(VECTORS_DIR, req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'Requested vector file not found.' });
    }
    const ext = path.extname(safePath).toLowerCase() || '.cdr';
    const desiredSlug = typeof req.query.name === 'string'
      ? req.query.name.replace(/[^a-z0-9\-]/gi, '-').slice(0, 120)
      : path.basename(safePath, ext);
    const downloadName = `${desiredSlug || 'pngbin-vector'}${ext}`;

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(safePath);
  });

  // SEO endpoints: robots.txt, sitemap.xml, image-sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /owner-portal-pngbin',
        'Disallow: /api/',
        'Disallow: /search',
        `Sitemap: ${origin}/sitemap.xml`,
        `Sitemap: ${origin}/image-sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const staticRoutes = [
      '',
      '/all',
      '/vectors',
      '/categories',
      '/latest',
      '/popular',
      '/tools',
      '/tools/background-remover',
      '/tools/image-upscaler',
      '/tools/image-cropper',
      '/tools/image-splitter',
      '/tools/image-compressor',
      '/tools/image-resizer',
      '/tools/icon-pack-zip',
      '/tools/image-converter',
      '/tools/webp-to-png',
      '/tools/png-to-webp',
      '/tools/png-to-avif',
      '/tools/avif-to-jpg',
      '/about',
      '/contact',
      '/privacy-policy',
      '/terms',
      '/dmca',
      '/disclaimer',
    ];
    const urls: string[] = [];

    for (const route of staticRoutes) {
      urls.push(`<url><loc>${escapeXml(origin + route)}</loc><changefreq>daily</changefreq><priority>${route === '' ? '1.0' : '0.8'}</priority></url>`);
    }
    for (const catSlug of dynamicCategorySlugs) {
      urls.push(`<url><loc>${escapeXml(`${origin}/category/${catSlug}`)}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
    }
    for (const entry of dynamicSitemapEntries.values()) {
      urls.push(`<url><loc>${escapeXml(`${origin}/${entry.categorySlug}/${entry.slug}/`)}</loc><lastmod>${escapeXml(entry.updatedAt)}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`);
    }
    for (const vecEntry of dynamicVectorEntries.values()) {
      urls.push(`<url><loc>${escapeXml(`${origin}/vectors/${vecEntry.slug}/`)}</loc><lastmod>${escapeXml(vecEntry.updatedAt)}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`);
    }

    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  });

  app.get('/image-sitemap.xml', (req, res) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const items: string[] = [];
    for (const entry of dynamicSitemapEntries.values()) {
      items.push(
        `<url><loc>${escapeXml(`${origin}/${entry.categorySlug}/${entry.slug}/`)}</loc><image:image><image:loc>${escapeXml(origin + entry.imagePath)}</image:loc><image:title>${escapeXml(entry.title)}</image:title><image:caption>${escapeXml(entry.description.slice(0, 200))}</image:caption></image:image></url>`
      );
    }

    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${items.join('\n')}\n</urlset>`
    );
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`PNGbin server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PNGbin server:', err);
  process.exit(1);
});
