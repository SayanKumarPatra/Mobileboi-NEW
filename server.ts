import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';
import {
  BANNERS_DIR,
  BOOKS_DIR,
  COVERS_DIR,
  LOGOS_DIR,
  ensureStorageDirectories,
  loadDb,
  resolveStoragePath,
  saveDb,
  slugifyTitle,
  toSiteSettings,
  upsertSetting,
  type DbBookRow,
} from './server/db.ts';
import { seedStarterBooksIfEmpty } from './server/pdfSeed.ts';
import {
  checkLoginRateLimit,
  clearFailedLogins,
  clearSessionCookie,
  clearUserSessionCookie,
  createSession,
  createUserSession,
  getEnvAdminConfig,
  getSessionFromRequest,
  getUserSessionFromRequest,
  hashPassword,
  needsAdminSetup,
  recordFailedLogin,
  requireAdmin,
  requireReaderUser,
  revokeSession,
  revokeUserSession,
  safeEqualStrings,
  setSessionCookie,
  setUserSessionCookie,
  verifyCsrf,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import type { Book, BookChapter } from './src/types/index.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getFileSize(key: string): number | undefined {
  const resolved = resolveStoragePath(key);
  if (!resolved || !fs.existsSync(resolved)) return undefined;
  try {
    return fs.statSync(resolved).size;
  } catch {
    return undefined;
  }
}

function serializeBook(row: DbBookRow, isAdminView = false): Book {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    author: row.author,
    authorBio: row.author_bio || '',
    description: row.description,
    coverKey: row.cover_key,
    coverUrl: isAdminView
      ? `/api/admin/books/${row.id}/cover?v=${encodeURIComponent(row.updated_at)}`
      : `/api/books/${encodeURIComponent(row.slug)}/cover?v=${encodeURIComponent(row.updated_at)}`,
    pdfKey: row.pdf_key,
    pdfUrl: isAdminView
      ? `/api/admin/books/${row.id}/file`
      : `/api/books/${encodeURIComponent(row.slug)}/file`,
    pageCount: row.page_count,
    fileSizeBytes: getFileSize(row.pdf_key),
    fileFormat: 'PDF',
    copyrightNote: row.copyright_note || 'পাবলিক ডোমেইন অথবা অনুমোদিত ডিজিটাল সংস্করণ।',
    chapters: Array.isArray(row.chapters) ? row.chapters : [],
    viewsCount: row.views_count ?? 0,
    downloadsCount: row.downloads_count ?? 0,
    published: row.published === 1,
    isFeatured: row.is_featured === 1,
    isPopular: row.is_popular === 1 || (row.downloads_count ?? 0) >= 3 || row.is_featured === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isValidImageBuffer(buffer: Buffer): { valid: boolean; ext: string; mime: string } {
  if (buffer.length < 12) return { valid: false, ext: '', mime: '' };
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { valid: true, ext: '.png', mime: 'image/png' };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, ext: '.jpg', mime: 'image/jpeg' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { valid: true, ext: '.webp', mime: 'image/webp' };
  }
  return { valid: false, ext: '', mime: '' };
}

function isValidPdfBuffer(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

function detectMimeFromExt(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.pdf') return 'application/pdf';
  return 'application/octet-stream';
}

function safeDeleteStorageFile(key: string): void {
  const resolved = resolveStoragePath(key);
  if (resolved && fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // ignore non-fatal cleanup error
    }
  }
}

function streamPdfWithRanges(
  req: Request,
  res: Response,
  filePath: string,
  downloadFilename: string,
  asAttachment: boolean
): void {
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'PDF ফাইলটি পাওয়া যায়নি।' });
    return;
  }
  const stat = fs.statSync(filePath);
  const totalSize = stat.size;
  const safeAsciiName = downloadFilename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'book.pdf';
  const disposition = asAttachment
    ? `attachment; filename="${safeAsciiName}"`
    : `inline; filename="${safeAsciiName}"`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Disposition', disposition);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Cache-Control', 'private, max-age=300, no-transform');

  const rangeHeader = req.headers.range;
  if (rangeHeader && rangeHeader.startsWith('bytes=')) {
    const [startRaw, endRaw] = rangeHeader.replace(/bytes=/, '').split('-');
    const start = Number.parseInt(startRaw, 10);
    const end = endRaw ? Number.parseInt(endRaw, 10) : totalSize - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || end >= totalSize || start > end) {
      res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
      return;
    }

    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
    res.setHeader('Content-Length', String(chunkSize));
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.setHeader('Content-Length', String(totalSize));
  fs.createReadStream(filePath).pipe(res);
}

function sanitizeUrlInput(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function parseChaptersJson(raw: unknown): BookChapter[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c) => c && typeof c.title === 'string' && c.title.trim())
      .map((c) => ({
        title: String(c.title).trim().slice(0, 120),
        page: Math.max(1, Number.parseInt(String(c.page), 10) || 1),
      }));
  } catch {
    return [];
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 30 * 1024 * 1024,
    files: 2,
  },
});

async function startServer(): Promise<void> {
  ensureStorageDirectories();
  await seedStarterBooksIfEmpty();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  // Safe global security headers (keeps AI Studio iframe preview working — no X-Frame-Options: DENY)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Memory-bounded sliding-window rate limiter factory
  const createRateLimiter = (maxRequests: number, windowMs: number) => {
    const buckets = new Map<string, number[]>();
    return (req: Request, res: Response, next: express.NextFunction): void => {
      const now = Date.now();
      const key = req.ip || req.socket.remoteAddress || 'unknown';
      const existing = buckets.get(key) ?? [];
      const recent = existing.filter((ts) => now - ts < windowMs);
      if (recent.length >= maxRequests) {
        const oldest = recent[0] ?? now;
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({
          error: 'অল্প সময়ে অতিরিক্ত অনুরোধ এসেছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
        });
        return;
      }
      recent.push(now);
      buckets.set(key, recent);
      if (buckets.size > 1000) {
        for (const [k, list] of buckets.entries()) {
          if (list.every((ts) => now - ts >= windowMs)) {
            buckets.delete(k);
          }
        }
      }
      next();
    };
  };

  const publicApiLimiter = createRateLimiter(120, 60_000);
  const mediaLimiter = createRateLimiter(180, 60_000);
  const pdfLimiter = createRateLimiter(45, 60_000);
  const downloadTokenLimiter = createRateLimiter(30, 60_000);

  const SCRAPER_UA_RE =
    /(?:^|\b)(?:curl\/|wget\/|python-requests|scrapy|httrack|libwww-perl|go-http-client)/i;

  const isLocalDevHost = (hostValue: string): boolean => {
    const hostname = hostValue.split(':')[0].toLowerCase();
    return hostname === 'localhost' || hostname === '127.0.0.1';
  };

  const enforceSameOriginMedia = (req: Request, res: Response, next: express.NextFunction): void => {
    const ua = String(req.headers['user-agent'] || '');
    if (ua && SCRAPER_UA_RE.test(ua)) {
      res.status(403).json({ error: 'স্বয়ংক্রিয় ডাউনলোড বা স্ক্র্যাপিং অনুমোদিত নয়।' });
      return;
    }

    const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
    if (fetchSite === 'cross-site') {
      res.status(403).json({ error: 'বাহ্যিক সাইট থেকে সরাসরি কনটেন্ট অ্যাক্সেস নিষিদ্ধ।' });
      return;
    }

    const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();

    const originOrReferer = String(req.headers.origin || req.headers.referer || '').trim();
    if (originOrReferer && requestHost) {
      try {
        const sourceHost = new URL(originOrReferer).host.toLowerCase();
        const allowedDevPair =
          !IS_PROD && isLocalDevHost(sourceHost) && isLocalDevHost(requestHost);
        if (sourceHost !== requestHost && !allowedDevPair) {
          res.status(403).json({ error: 'অননুমোদিত উৎস থেকে কনটেন্ট অনুরোধ প্রত্যাখ্যান করা হয়েছে।' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'অবৈধ অনুরোধ উৎস।' });
        return;
      }
    }

    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    next();
  };

  // Short-lived HMAC-SHA256 signed download URLs for Express PDF endpoints
  const DOWNLOAD_TOKEN_TTL_MS = 5 * 60 * 1000;
  const EPHEMERAL_DOWNLOAD_SECRET = crypto.randomBytes(32);
  const getDownloadSigningSecret = (): Buffer => {
    const configured = process.env.SESSION_SECRET?.trim();
    if (configured && configured.length >= 16) {
      return Buffer.from(configured, 'utf-8');
    }
    return EPHEMERAL_DOWNLOAD_SECRET;
  };

  const signDownloadPayload = (slug: string, kind: 'file' | 'drive', exp: number): string => {
    return crypto
      .createHmac('sha256', getDownloadSigningSecret())
      .update(`${kind}:${slug}:${exp}`)
      .digest('hex');
  };

  const createSignedDownloadUrl = (
    slug: string,
    kind: 'file' | 'drive'
  ): { url: string; expiresAt: number } => {
    const exp = Date.now() + DOWNLOAD_TOKEN_TTL_MS;
    const sig = signDownloadPayload(slug, kind, exp);
    const endpoint = kind === 'drive' ? 'drive-pdf' : 'file';
    return {
      url: `/api/books/${encodeURIComponent(slug)}/${endpoint}?download=1&exp=${exp}&sig=${sig}`,
      expiresAt: exp,
    };
  };

  const verifySignedDownloadRequest = (
    req: Request,
    slug: string,
    kind: 'file' | 'drive'
  ): boolean => {
    const expRaw = typeof req.query.exp === 'string' ? req.query.exp.trim() : '';
    const sigRaw = typeof req.query.sig === 'string' ? req.query.sig.trim() : '';
    if (!/^\d{10,16}$/.test(expRaw) || !/^[a-f0-9]{64}$/i.test(sigRaw)) {
      return false;
    }
    const exp = Number(expRaw);
    if (!Number.isFinite(exp) || exp < Date.now() || exp > Date.now() + DOWNLOAD_TOKEN_TTL_MS + 60_000) {
      return false;
    }
    const expected = signDownloadPayload(slug, kind, exp);
    return safeEqualStrings(expected, sigRaw.toLowerCase());
  };

  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use('/api/auth', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // ------------------------------------------------------------------
  // Public Settings, Logo, Banners, Home Aggregation & Notifications
  // ------------------------------------------------------------------
  app.get('/api/settings', publicApiLimiter, (_req, res) => {
    const db = loadDb();
    res.json(toSiteSettings(db));
  });

  app.get('/api/site-logo', mediaLimiter, enforceSameOriginMedia, (_req, res) => {
    const db = loadDb();
    const row = db.site_settings.find((item) => item.setting_key === 'siteLogoKey');
    if (!row || !row.setting_value) {
      res.status(404).end();
      return;
    }
    const filePath = resolveStoragePath(row.setting_value);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', detectMimeFromExt(filePath));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    fs.createReadStream(filePath).pipe(res);
  });

  app.get('/api/banners/:filename', mediaLimiter, enforceSameOriginMedia, (req, res) => {
    const filename = path.basename(req.params.filename);
    const filePath = resolveStoragePath(`banners/${filename}`);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', detectMimeFromExt(filePath));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    fs.createReadStream(filePath).pipe(res);
  });

  app.get('/api/notifications', publicApiLimiter, (_req, res) => {
    const db = loadDb();
    const active = db.notifications
      .filter((n) => n.active)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ notifications: active });
  });

  // ------------------------------------------------------------------
  // Public Contact / Help Form Email API (SMTP via server env vars)
  // ------------------------------------------------------------------
  const CONTACT_MESSAGE_TYPES = new Set([
    'অভিযোগ',
    'মতামত ও ফিডব্যাক',
    'সমস্যা রিপোর্ট',
    'বইয়ের অনুরোধ',
    'অন্যান্য',
  ]);
  const CONTACT_RATE_WINDOW_MS = 15 * 60 * 1000;
  const CONTACT_RATE_MAX = 5;
  const contactRateBuckets = new Map<string, number[]>();

  const stripHeaderChars = (value: string): string =>
    value.replace(/[\r\n\0]+/g, ' ').trim();

  const escapeHtml = (value: string): string =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const checkContactRateLimit = (ip: string): boolean => {
    const now = Date.now();
    const existing = contactRateBuckets.get(ip) ?? [];
    const recent = existing.filter((ts) => now - ts < CONTACT_RATE_WINDOW_MS);
    if (recent.length >= CONTACT_RATE_MAX) {
      contactRateBuckets.set(ip, recent);
      return false;
    }
    recent.push(now);
    contactRateBuckets.set(ip, recent);
    if (contactRateBuckets.size > 500) {
      for (const [key, list] of contactRateBuckets.entries()) {
        if (list.every((ts) => now - ts >= CONTACT_RATE_WINDOW_MS)) {
          contactRateBuckets.delete(key);
        }
      }
    }
    return true;
  };

  app.post('/api/contact', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkContactRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'অল্প সময়ে অনেক বার্তা পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
      });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 40) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 180) : '';
    const rawType = typeof req.body?.messageType === 'string' ? req.body.messageType.trim() : '';
    const messageType = CONTACT_MESSAGE_TYPES.has(rawType) ? rawType : 'অন্যান্য';
    const message =
      typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 3000) : '';

    if (!name) {
      res.status(400).json({ ok: false, error: 'অনুগ্রহ করে আপনার নাম লিখুন।' });
      return;
    }
    if (!phone && !email) {
      res.status(400).json({
        ok: false,
        error: 'মোবাইল নম্বর অথবা ইমেইল ঠিকানার মধ্যে অন্তত একটি দিন।',
      });
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, error: 'সঠিক ইমেইল ঠিকানা লিখুন।' });
      return;
    }
    if (!message) {
      res.status(400).json({ ok: false, error: 'অনুগ্রহ করে আপনার বার্তা লিখুন।' });
      return;
    }

    const toEmail = (process.env.CONTACT_TO_EMAIL || 'developerssayan@gmail.com').trim();
    const refId = `MB-HELP-${Date.now().toString(36).toUpperCase().slice(-5)}${crypto.randomInt(10, 99)}`;
    const safeSubjectName = stripHeaderChars(name).slice(0, 60);
    const subject = `[MOBILE BOI • সাহায্য] ${messageType} — ${safeSubjectName} (${refId})`;
    const submittedAt = new Date().toLocaleString('bn-BD', {
      timeZone: 'Asia/Dhaka',
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const plainText = [
      '========================================',
      'মোবাইল বই (MOBILE BOI) — নতুন সহায়তা বার্তা',
      `রেফারেন্স আইডি: ${refId}`,
      '========================================',
      '',
      `বার্তার ধরন: ${messageType}`,
      `প্রেরকের নাম: ${name}`,
      `মোবাইল নম্বর: ${phone || 'দেওয়া হয়নি'}`,
      `ইমেইল ঠিকানা: ${email || 'দেওয়া হয়নি'}`,
      `সময়: ${submittedAt}`,
      '',
      'বার্তা:',
      message,
      '',
      '----------------------------------------',
      'এই বার্তাটি MOBILE BOI (মোবাইল বই) ওয়েবসাইটের যোগাযোগ ফর্ম থেকে পাঠানো হয়েছে।',
    ].join('\n');

    const fallbackMailto = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainText)}`;

    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').trim();
    const smtpHost = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
    const smtpPort = Number(process.env.SMTP_PORT) || 465;

    if (!smtpUser || !smtpPass) {
      res.status(503).json({
        ok: false,
        refId,
        fallbackMailto,
        error:
          'স্বয়ংক্রিয় ইমেইল সার্ভিস এখনো কনফিগার করা হয়নি। নিচের বাটনে ট্যাপ করে আপনার ইমেইল অ্যাপ থেকে সরাসরি বার্তাটি পাঠাতে পারেন।',
      });
      return;
    }

    const htmlBody = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;background:#ffffff;color:#10243B;">
        <div style="background:#10243B;color:#ffffff;padding:16px 20px;">
          <div style="font-size:12px;letter-spacing:0.6px;opacity:0.85;">MOBILE BOI • সাহায্য ও যোগাযোগ</div>
          <h2 style="margin:6px 0 0;font-size:18px;">নতুন পাঠক বার্তা (${escapeHtml(refId)})</h2>
        </div>
        <div style="padding:18px 20px;font-size:14px;line-height:1.6;">
          <table style="width:100%;border-collapse:collapse;margin-bottom:14px;">
            <tr><td style="padding:6px 0;color:#475569;width:130px;"><strong>বার্তার ধরন:</strong></td><td style="padding:6px 0;">${escapeHtml(messageType)}</td></tr>
            <tr><td style="padding:6px 0;color:#475569;"><strong>প্রেরকের নাম:</strong></td><td style="padding:6px 0;">${escapeHtml(name)}</td></tr>
            <tr><td style="padding:6px 0;color:#475569;"><strong>মোবাইল নম্বর:</strong></td><td style="padding:6px 0;">${escapeHtml(phone || 'দেওয়া হয়নি')}</td></tr>
            <tr><td style="padding:6px 0;color:#475569;"><strong>ইমেইল ঠিকানা:</strong></td><td style="padding:6px 0;">${escapeHtml(email || 'দেওয়া হয়নি')}</td></tr>
            <tr><td style="padding:6px 0;color:#475569;"><strong>সময়:</strong></td><td style="padding:6px 0;">${escapeHtml(submittedAt)}</td></tr>
          </table>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;white-space:pre-wrap;">${escapeHtml(message)}</div>
          <p style="margin:14px 0 0;font-size:12px;color:#64748b;">এই বার্তাটি MOBILE BOI (মোবাইল বই) ওয়েবসাইটের যোগাযোগ ফর্ম থেকে পাঠানো হয়েছে।</p>
        </div>
      </div>
    `;

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: `"MOBILE BOI — মোবাইল বই" <${stripHeaderChars(smtpUser)}>`,
        to: stripHeaderChars(toEmail),
        ...(email ? { replyTo: stripHeaderChars(email) } : {}),
        subject,
        text: plainText,
        html: htmlBody,
      });

      res.status(200).json({
        ok: true,
        refId,
        message: 'আপনার বার্তা সফলভাবে জমা হয়েছে। ধন্যবাদ।',
      });
    } catch (err) {
      console.error('Contact email send error:', err instanceof Error ? err.message : String(err));
      res.status(502).json({
        ok: false,
        refId,
        fallbackMailto,
        error:
          'এই মুহূর্তে স্বয়ংক্রিয়ভাবে মেইল পাঠানো যায়নি। নিচের বাটনে ট্যাপ করে সরাসরি আপনার ইমেইল অ্যাপ থেকে পাঠাতে পারেন।',
      });
    }
  });

  app.get('/api/home', publicApiLimiter, (_req, res) => {
    const db = loadDb();
    const publishedBooks = db.books.filter((b) => b.published === 1);

    const newBooks = [...publishedBooks]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 8)
      .map((b) => serializeBook(b, false));

    const popularBooks = [...publishedBooks]
      .sort((a, b) => {
        const scoreA = (a.is_popular ? 1000 : 0) + (a.downloads_count ?? 0) * 5 + (a.views_count ?? 0);
        const scoreB = (b.is_popular ? 1000 : 0) + (b.downloads_count ?? 0) * 5 + (b.views_count ?? 0);
        return scoreB - scoreA;
      })
      .slice(0, 8)
      .map((b) => serializeBook(b, false));

    const featuredBooks = publishedBooks
      .filter((b) => b.is_featured === 1)
      .slice(0, 6)
      .map((b) => serializeBook(b, false));

    const banners = [...db.banners]
      .filter((b) => b.active)
      .sort((a, b) => a.orderIndex - b.orderIndex);

    const sections = [...db.homepage_sections].sort((a, b) => a.orderIndex - b.orderIndex);

    const notifications = db.notifications
      .filter((n) => n.active)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);

    res.json({
      banners,
      popularBooks,
      newBooks,
      featuredBooks,
      sections,
      ads: db.ads_config,
      notifications,
    });
  });

  // ------------------------------------------------------------------
  // Public Books API
  // ------------------------------------------------------------------
  app.get('/api/books', publicApiLimiter, (req, res) => {
    const db = loadDb();
    const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const sort =
      req.query.sort === 'oldest'
        ? 'oldest'
        : req.query.sort === 'popular'
          ? 'popular'
          : 'latest';
    const featuredOnly = req.query.featured === 'true';
    const popularOnly = req.query.popular === 'true';
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit ?? '12'), 10) || 12));

    let items = db.books.filter((book) => book.published === 1);

    if (featuredOnly) items = items.filter((book) => book.is_featured === 1);
    if (popularOnly) items = items.filter((book) => book.is_popular === 1 || book.is_featured === 1);

    if (search) {
      items = items.filter(
        (book) =>
          book.title.toLowerCase().includes(search) ||
          book.author.toLowerCase().includes(search) ||
          book.description.toLowerCase().includes(search)
      );
    }

    items.sort((a, b) => {
      if (sort === 'popular') {
        const sA = (a.is_popular ? 1000 : 0) + (a.downloads_count ?? 0) * 5 + (a.views_count ?? 0);
        const sB = (b.is_popular ? 1000 : 0) + (b.downloads_count ?? 0) * 5 + (b.views_count ?? 0);
        return sB - sA;
      }
      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sort === 'oldest' ? diff : -diff;
    });

    const total = items.length;
    const startIdx = (page - 1) * limit;
    const paged = items.slice(startIdx, startIdx + limit).map((b) => serializeBook(b, false));

    res.json({
      books: paged,
      total,
      page,
      limit,
      hasMore: startIdx + paged.length < total,
    });
  });

  app.get('/api/books/:slug', publicApiLimiter, (req, res) => {
    const db = loadDb();
    const slug = req.params.slug;
    const book = db.books.find((item) => item.slug === slug && item.published === 1);
    if (!book) {
      res.status(404).json({ error: 'বইটি পাওয়া যায়নি অথবা বর্তমানে অপ্রকাশিত রয়েছে।' });
      return;
    }

    // Track real view count
    book.views_count = (book.views_count ?? 0) + 1;
    saveDb(db);

    const related = db.books
      .filter((item) => item.published === 1 && item.id !== book.id)
      .sort((a, b) => (a.author === book.author ? -1 : b.author === book.author ? 1 : 0))
      .slice(0, 4)
      .map((b) => serializeBook(b, false));

    res.json({ book: serializeBook(book, false), related });
  });

  app.get('/api/books/:slug/cover', mediaLimiter, enforceSameOriginMedia, (req, res) => {
    const db = loadDb();
    const book = db.books.find((item) => item.slug === req.params.slug && item.published === 1);
    if (!book) {
      res.status(404).end();
      return;
    }
    const filePath = resolveStoragePath(book.cover_key);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', detectMimeFromExt(filePath));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    fs.createReadStream(filePath).pipe(res);
  });

  app.get('/api/books/:slug/file', pdfLimiter, enforceSameOriginMedia, (req, res) => {
    const slug = String(req.params.slug || '').trim();
    const db = loadDb();
    const book = db.books.find((item) => item.slug === slug && item.published === 1);
    if (!book) {
      res.status(404).json({ error: 'বইটির PDF ফাইল পাওয়া যায়নি।' });
      return;
    }
    const filePath = resolveStoragePath(book.pdf_key);
    if (!filePath) {
      res.status(400).json({ error: 'অবৈধ ফাইল নির্দেশনা।' });
      return;
    }
    const asAttachment = req.query.download === '1';
    if (asAttachment) {
      if (!verifySignedDownloadRequest(req, slug, 'file')) {
        res.status(403).json({
          error: 'ডাউনলোড লিংকের মেয়াদ শেষ হয়েছে বা অবৈধ। অনুগ্রহ করে ডাউনলোড বাটন থেকে আবার চেষ্টা করুন।',
        });
        return;
      }
      book.downloads_count = (book.downloads_count ?? 0) + 1;
      saveDb(db);
    }
    streamPdfWithRanges(req, res, filePath, `${book.slug}.pdf`, asAttachment);
  });

  // Safe, allowlisted Google Drive PDF delivery proxy for published books only.
  // Never accepts arbitrary client URLs or file IDs (prevents open proxy / SSRF).
  const FIREBASE_RTDB_URL = (
    process.env.VITE_FIREBASE_DATABASE_URL ||
    'https://mobileboi-default-rtdb.asia-southeast1.firebasedatabase.app'
  ).replace(/\/+$/, '');
  const SAFE_SLUG_RE = /^[a-zA-Z0-9._-]{1,160}$/;
  const SAFE_DRIVE_ID_RE = /^[A-Za-z0-9_-]{10,120}$/;

  const isAllowedGoogleHost = (hostname: string): boolean => {
    const h = hostname.toLowerCase();
    return (
      h === 'drive.google.com' ||
      h === 'www.drive.google.com' ||
      h === 'drive.usercontent.google.com' ||
      h === 'docs.google.com' ||
      h.endsWith('.googleusercontent.com')
    );
  };

  const extractDriveFileInfo = (rawUrl: string): { fileId: string; resourceKey: string | null } | null => {
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      const host = parsed.hostname.toLowerCase();
      if (
        host !== 'drive.google.com' &&
        host !== 'www.drive.google.com' &&
        host !== 'drive.usercontent.google.com' &&
        host !== 'docs.google.com'
      ) {
        return null;
      }
      let fileId: string | null = null;
      const m1 = parsed.pathname.match(/\/file\/d\/([^/?#]+)/i);
      if (m1?.[1]) fileId = m1[1].trim();
      if (!fileId) {
        const m2 = parsed.pathname.match(/^\/d\/([^/?#]+)/i);
        if (m2?.[1]) fileId = m2[1].trim();
      }
      if (!fileId) {
        const qId = parsed.searchParams.get('id');
        if (qId) fileId = qId.trim();
      }
      if (!fileId || !SAFE_DRIVE_ID_RE.test(fileId)) return null;
      let resourceKey: string | null = null;
      for (const [k, v] of parsed.searchParams.entries()) {
        if (k.toLowerCase() === 'resourcekey' && v.trim()) {
          resourceKey = v.trim();
          break;
        }
      }
      return { fileId, resourceKey };
    } catch {
      return null;
    }
  };

  const fetchDriveWithSafeRedirects = async (
    initialUrl: string,
    rangeHeader?: string,
    maxRedirects = 5
  ): Promise<globalThis.Response> => {
    let currentUrl = initialUrl;
    for (let i = 0; i <= maxRedirects; i += 1) {
      const parsed = new URL(currentUrl);
      if (parsed.protocol !== 'https:' || !isAllowedGoogleHost(parsed.hostname)) {
        throw new Error('Blocked non-Google redirect host');
      }
      const headers: Record<string, string> = {
        'User-Agent': 'MobileBoi-PDF-Reader/1.0',
      };
      if (rangeHeader) headers.Range = rangeHeader;
      const resp = await fetch(currentUrl, {
        method: 'GET',
        headers,
        redirect: 'manual',
      });
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        if (!loc) return resp;
        currentUrl = new URL(loc, currentUrl).toString();
        continue;
      }
      return resp;
    }
    throw new Error('Too many redirects');
  };

  const driveFileCache = new Map<string, { pdfUrl: string; expiresAt: number }>();

  const FIREBASE_PROJECT_ID = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    'mobileboi'
  ).trim();
  const GOOGLE_SECURETOKEN_CERTS_URL =
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
  let cachedFirebaseCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

  const getFirebasePublicCerts = async (): Promise<Record<string, string>> => {
    if (cachedFirebaseCerts && cachedFirebaseCerts.expiresAt > Date.now()) {
      return cachedFirebaseCerts.certs;
    }
    const resp = await fetch(GOOGLE_SECURETOKEN_CERTS_URL);
    if (!resp.ok) {
      throw new Error('Could not fetch Firebase public certificates');
    }
    const certs = (await resp.json()) as Record<string, string>;
    const cacheControl = resp.headers.get('cache-control') || '';
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
    const maxAgeMs = maxAgeMatch ? Math.max(60, parseInt(maxAgeMatch[1], 10)) * 1000 : 3600_000;
    cachedFirebaseCerts = { certs, expiresAt: Date.now() + maxAgeMs };
    return certs;
  };

  const verifyFirebaseIdToken = async (authHeader: string | undefined): Promise<{ uid: string } | null> => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    try {
      const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
        alg?: string;
        kid?: string;
      };
      if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) return null;
      const certs = await getFirebasePublicCerts();
      const certPem = certs[header.kid];
      if (!certPem) return null;

      const signedInput = `${headerB64}.${payloadB64}`;
      const signature = Buffer.from(sigB64, 'base64url');
      const validSig = crypto.verify(
        'RSA-SHA256',
        Buffer.from(signedInput, 'utf8'),
        certPem,
        signature
      );
      if (!validSig) return null;

      const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
        aud?: string;
        iss?: string;
        sub?: string;
        exp?: number;
        iat?: number;
        auth_time?: number;
      };
      const nowSec = Math.floor(Date.now() / 1000);
      if (payload.aud !== FIREBASE_PROJECT_ID) return null;
      if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
      if (typeof payload.sub !== 'string' || payload.sub.length < 1 || payload.sub.length > 128) {
        return null;
      }
      if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
      if (typeof payload.iat !== 'number' || payload.iat > nowSec + 60) return null;
      if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 60) return null;
      return { uid: payload.sub };
    } catch {
      return null;
    }
  };

  app.post('/api/books/:slug/download-token', downloadTokenLimiter, async (req, res) => {
    if (!verifyCsrf(req)) {
      res.status(403).json({ error: 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে।' });
      return;
    }
    const clientHeader = String(req.get('x-mobileboi-client') || '').trim().toLowerCase();
    const requestedWith = String(req.get('x-requested-with') || '').trim().toLowerCase();
    const isKnownAppClient =
      clientHeader === 'app' ||
      requestedWith === 'com.app.mobileboi' ||
      requestedWith === 'com.mobileboi';
    if (!isKnownAppClient) {
      res.status(403).json({
        code: 'APP_REQUIRED',
        error: 'বই ডাউনলোড করতে প্রথমে MobileBoi অ্যাপটি ইনস্টল করুন।',
      });
      return;
    }
    const verifiedUser = await verifyFirebaseIdToken(req.get('authorization'));
    if (!verifiedUser) {
      res.status(401).json({
        code: 'AUTH_REQUIRED',
        error: 'বই ডাউনলোড করতে আপনার অ্যাকাউন্টে লগইন করুন।',
      });
      return;
    }

    const slug = String(req.params.slug || '').trim();
    if (!SAFE_SLUG_RE.test(slug)) {
      res.status(400).json({ error: 'Invalid book slug' });
      return;
    }
    try {
      const localDb = loadDb();
      const localBook = localDb.books.find((item) => item.slug === slug && item.published === 1);
      if (localBook) {
        const isDrive = Boolean(
          typeof localBook.pdf_key === 'string' && extractDriveFileInfo(localBook.pdf_key)
        );
        res.setHeader('Cache-Control', 'no-store');
        res.json(createSignedDownloadUrl(slug, isDrive ? 'drive' : 'file'));
        return;
      }

      const metaResp = await fetch(`${FIREBASE_RTDB_URL}/books/${encodeURIComponent(slug)}.json`);
      if (metaResp.ok) {
        const meta = (await metaResp.json()) as { published?: boolean; pdfUrl?: string } | null;
        if (meta && meta.published === true && typeof meta.pdfUrl === 'string') {
          const isDrive = Boolean(extractDriveFileInfo(meta.pdfUrl));
          if (isDrive) {
            res.setHeader('Cache-Control', 'no-store');
            res.json(createSignedDownloadUrl(slug, 'drive'));
            return;
          }
        }
      }

      res.status(404).json({ error: 'Book not found' });
    } catch {
      res.status(500).json({ error: 'Could not issue download link' });
    }
  });

  app.get('/api/books/:slug/drive-pdf', pdfLimiter, enforceSameOriginMedia, async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!SAFE_SLUG_RE.test(slug)) {
      res.status(400).json({ error: 'Invalid book slug' });
      return;
    }
    const asAttachment = req.query.download === '1';
    if (asAttachment && !verifySignedDownloadRequest(req, slug, 'drive')) {
      res.status(403).json({
        error: 'ডাউনলোড লিংকের মেয়াদ শেষ হয়েছে বা অবৈধ। অনুগ্রহ করে ডাউনলোড বাটন থেকে আবার চেষ্টা করুন।',
      });
      return;
    }

    try {
      // 1. Lookup published book metadata (with brief in-memory cache)
      let bookPdfUrl: string | null = null;
      const cached = driveFileCache.get(slug);
      if (cached && cached.expiresAt > Date.now()) {
        bookPdfUrl = cached.pdfUrl;
      } else {
        const metaResp = await fetch(`${FIREBASE_RTDB_URL}/books/${encodeURIComponent(slug)}.json`);
        if (metaResp.ok) {
          const meta = (await metaResp.json()) as { published?: boolean; pdfUrl?: string } | null;
          if (meta && meta.published === true && typeof meta.pdfUrl === 'string') {
            bookPdfUrl = meta.pdfUrl;
            driveFileCache.set(slug, { pdfUrl: bookPdfUrl, expiresAt: Date.now() + 60_000 });
          }
        }
        if (!bookPdfUrl) {
          const localDb = loadDb();
          const localBook = localDb.books.find((item) => item.slug === slug && item.published === 1);
          if (localBook && typeof localBook.pdf_key === 'string') {
            bookPdfUrl = localBook.pdf_key;
          }
        }
      }

      if (!bookPdfUrl) {
        res.status(404).json({ error: 'Book not found' });
        return;
      }

      const drive = extractDriveFileInfo(bookPdfUrl);
      if (!drive) {
        res.status(404).json({ error: 'Book is not backed by Google Drive' });
        return;
      }

      const rangeHeader =
        typeof req.headers.range === 'string' && /^bytes=\d*-\d*$/.test(req.headers.range.trim())
          ? req.headers.range.trim()
          : undefined;

      const rkParam = drive.resourceKey
        ? `&resourcekey=${encodeURIComponent(drive.resourceKey)}`
        : '';
      let driveUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(drive.fileId)}${rkParam}`;
      let upstream = await fetchDriveWithSafeRedirects(driveUrl, rangeHeader);

      // Handle Google Drive large-file HTML virus-scan confirmation page when returned
      const ct = (upstream.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html')) {
        const html = await upstream.text();
        const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/i);
        const confirmMatch =
          html.match(/name="confirm"\s+value="([^"]+)"/i) || html.match(/[?&]confirm=([0-9A-Za-z_-]+)/i);
        if (uuidMatch?.[1] || confirmMatch?.[1]) {
          const confirmVal = confirmMatch?.[1] || 't';
          const uuidParam = uuidMatch?.[1] ? `&uuid=${encodeURIComponent(uuidMatch[1])}` : '';
          driveUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(drive.fileId)}&export=download&confirm=${encodeURIComponent(confirmVal)}${uuidParam}${rkParam}`;
          upstream = await fetchDriveWithSafeRedirects(driveUrl, rangeHeader);
        } else {
          res.status(502).json({ error: 'Drive returned HTML instead of PDF' });
          return;
        }
      }

      if (!upstream.ok && upstream.status !== 206) {
        res.status(502).json({ error: `Drive returned HTTP ${upstream.status}` });
        return;
      }

      const upstreamCt = (upstream.headers.get('content-type') || '').toLowerCase();
      if (upstreamCt.includes('text/html')) {
        res.status(502).json({ error: 'Drive file is not directly downloadable' });
        return;
      }

      // Check %PDF- magic bytes on full/initial-byte responses before committing headers
      if (!upstream.body) {
        res.status(502).json({ error: 'Empty Drive response' });
        return;
      }

      const reader = upstream.body.getReader();
      const firstChunk = await reader.read();
      if (firstChunk.done || !firstChunk.value) {
        res.status(502).json({ error: 'Empty Drive stream' });
        return;
      }

      const startsAtZero = !rangeHeader || rangeHeader.startsWith('bytes=0-');
      if (startsAtZero) {
        const b = firstChunk.value;
        const isPdf =
          b.length >= 5 &&
          b[0] === 0x25 &&
          b[1] === 0x50 &&
          b[2] === 0x44 &&
          b[3] === 0x46 &&
          b[4] === 0x2d;
        if (!isPdf) {
          void reader.cancel().catch(() => {});
          res.status(502).json({ error: 'Upstream file is not a valid PDF' });
          return;
        }
      }

      res.status(upstream.status === 206 ? 206 : 200);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'private, max-age=300, no-transform');
      const contentLength = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);
      res.setHeader(
        'Content-Disposition',
        asAttachment
          ? `attachment; filename="${slug}.pdf"`
          : `inline; filename="${slug}.pdf"`
      );

      res.write(Buffer.from(firstChunk.value));
      res.on('close', () => {
        if (!res.writableEnded) {
          void reader.cancel().catch(() => {});
        }
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!res.writableEnded) {
          const canContinue = res.write(Buffer.from(value));
          if (!canContinue) {
            await new Promise<void>((resolve) => res.once('drain', resolve));
          }
        }
      }
      if (!res.writableEnded) res.end();
    } catch (err) {
      console.warn('Drive PDF proxy error:', err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Unable to fetch PDF from Drive' });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // ------------------------------------------------------------------
  // Public Reader User Authentication API
  // ------------------------------------------------------------------
  app.get('/api/auth/me', (req, res) => {
    const session = getUserSessionFromRequest(req);
    if (!session) {
      res.json({ authenticated: false, user: null });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === session.userId);
    if (!user || user.status === 'blocked') {
      revokeUserSession(req);
      clearUserSessionCookie(req, res);
      res.json({ authenticated: false, user: null });
      return;
    }
    user.last_active_at = new Date().toISOString();
    saveDb(db);
    res.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.created_at,
      },
      savedSlugs: user.saved_slugs,
      bookmarkedSlugs: user.bookmarked_slugs,
      readingHistory: user.reading_history,
      downloads: user.downloads,
    });
  });

  app.post('/api/auth/register', (req, res) => {
    if (!verifyCsrf(req)) {
      res.status(403).json({ error: 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে।' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length > 100) {
      res.status(400).json({ error: 'সঠিক নাম লিখুন।' });
      return;
    }
    if (!email || !email.includes('@') || email.length > 160) {
      res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা লিখুন।' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const db = loadDb();
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে।' });
      return;
    }

    const now = new Date().toISOString();
    db.counters.users += 1;
    const newUser = {
      id: db.counters.users,
      name,
      email,
      password_hash: hashPassword(password),
      role: 'reader' as const,
      status: 'active' as const,
      saved_slugs: [],
      bookmarked_slugs: [],
      reading_history: [],
      downloads: [],
      created_at: now,
      last_active_at: now,
    };
    db.users.push(newUser);
    saveDb(db);

    const token = createUserSession(newUser.id, newUser.email, newUser.name, newUser.role);
    setUserSessionCookie(req, res, token);
    res.status(201).json({
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
        createdAt: newUser.created_at,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    if (!verifyCsrf(req)) {
      res.status(403).json({ error: 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে।' });
      return;
    }
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkLoginRateLimit(clientIp);
    if (!rate.allowed) {
      res.status(429).json({
        error: `অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে বন্ধ। ${Math.ceil(rate.retryAfterSec / 60)} মিনিট পর চেষ্টা করুন।`,
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'ইমেইল এবং পাসওয়ার্ড দিন।' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      recordFailedLogin(clientIp);
      res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
      return;
    }
    if (user.status === 'blocked') {
      res.status(403).json({ error: 'আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে।' });
      return;
    }

    clearFailedLogins(clientIp);
    user.last_active_at = new Date().toISOString();
    saveDb(db);

    const token = createUserSession(user.id, user.email, user.name, user.role);
    setUserSessionCookie(req, res, token);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.created_at,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    revokeUserSession(req);
    clearUserSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/auth/forgot', (_req, res) => {
    res.json({
      message: 'পাসওয়ার্ড পুনরুদ্ধারের জন্য আমাদের অফিশিয়াল সাপোর্ট ইমেইলে যোগাযোগ করুন অথবা নতুন অ্যাকাউন্ট তৈরি করুন।',
    });
  });

  app.patch('/api/auth/profile', requireReaderUser, (req: AuthenticatedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.readerUser?.userId);
    if (!user) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      return;
    }
    if (typeof req.body?.name === 'string') {
      const name = req.body.name.trim();
      if (name && name.length <= 100) user.name = name;
    }
    saveDb(db);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.created_at,
      },
    });
  });

  app.post('/api/user/library/sync', requireReaderUser, (req: AuthenticatedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.readerUser?.userId);
    if (!user) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      return;
    }
    if (Array.isArray(req.body?.savedSlugs)) {
      user.saved_slugs = req.body.savedSlugs.filter((s: unknown) => typeof s === 'string').slice(0, 200);
    }
    if (Array.isArray(req.body?.bookmarkedSlugs)) {
      user.bookmarked_slugs = req.body.bookmarkedSlugs.filter((s: unknown) => typeof s === 'string').slice(0, 200);
    }
    if (Array.isArray(req.body?.readingHistory)) {
      user.reading_history = req.body.readingHistory.slice(0, 100);
    }
    if (Array.isArray(req.body?.downloads)) {
      user.downloads = req.body.downloads.slice(0, 100);
    }
    user.last_active_at = new Date().toISOString();
    saveDb(db);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Admin Auth API
  // ------------------------------------------------------------------
  app.get('/api/admin/me', (req, res) => {
    const session = getSessionFromRequest(req);
    const setupRequired = needsAdminSetup();
    if (!session) {
      const userSession = getUserSessionFromRequest(req);
      if (userSession && userSession.role === 'admin') {
        const db = loadDb();
        const record = db.users.find((u) => u.id === userSession.userId);
        if (record && record.status === 'active' && record.role === 'admin') {
          res.json({
            authenticated: true,
            needsSetup: false,
            user: { id: record.id, email: record.email, createdAt: record.created_at },
          });
          return;
        }
      }
      res.json({ authenticated: false, needsSetup: setupRequired, user: null });
      return;
    }
    res.json({
      authenticated: true,
      needsSetup: false,
      user: {
        id: session.adminId,
        email: session.email,
        createdAt: session.createdAt,
      },
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (!verifyCsrf(req)) {
      res.status(403).json({ error: 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে।' });
      return;
    }
    if (!needsAdminSetup()) {
      res.status(403).json({ error: 'অ্যাডমিন অ্যাকাউন্ট ইতিমধ্যে তৈরি করা হয়েছে।' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !email.includes('@') || email.length > 160) {
      res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা প্রদান করুন।' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
      return;
    }

    const db = loadDb();
    const now = new Date().toISOString();
    db.counters.admins += 1;
    const newAdmin = {
      id: db.counters.admins,
      email,
      password_hash: hashPassword(password),
      created_at: now,
    };
    db.admins.push(newAdmin);
    saveDb(db);

    const token = createSession(newAdmin.id, newAdmin.email, newAdmin.created_at);
    setSessionCookie(req, res, token);
    res.status(201).json({
      user: { id: newAdmin.id, email: newAdmin.email, createdAt: newAdmin.created_at },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!verifyCsrf(req)) {
      res.status(403).json({ error: 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে।' });
      return;
    }
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rateCheck = checkLoginRateLimit(clientIp);
    if (!rateCheck.allowed) {
      res.status(429).json({
        error: `অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে বন্ধ। ${Math.ceil(rateCheck.retryAfterSec / 60)} মিনিট পর চেষ্টা করুন।`,
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'ইমেইল এবং পাসওয়ার্ড দিন।' });
      return;
    }

    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      if (safeEqualStrings(email, envAdmin.email) && safeEqualStrings(password, envAdmin.password)) {
        clearFailedLogins(clientIp);
        const now = new Date().toISOString();
        const token = createSession(0, envAdmin.email, now);
        setSessionCookie(req, res, token);
        res.json({ user: { id: 0, email: envAdmin.email, createdAt: now } });
        return;
      }
      recordFailedLogin(clientIp);
      res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
      return;
    }

    const db = loadDb();
    const admin = db.admins.find((item) => item.email === email);
    if (!admin || !verifyPassword(password, admin.password_hash)) {
      recordFailedLogin(clientIp);
      res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' });
      return;
    }

    clearFailedLogins(clientIp);
    const token = createSession(admin.id, admin.email, admin.created_at);
    setSessionCookie(req, res, token);
    res.json({
      user: { id: admin.id, email: admin.email, createdAt: admin.created_at },
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    revokeSession(req);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Protected Admin Books & Analytics API
  // ------------------------------------------------------------------
  app.get('/api/admin/books', requireAdmin, (_req, res) => {
    const db = loadDb();
    const sorted = [...db.books].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const publishedBooks = db.books.filter((b) => b.published === 1).length;
    const totalDownloads = db.books.reduce((acc, b) => acc + (b.downloads_count ?? 0), 0);
    const totalViews = db.books.reduce((acc, b) => acc + (b.views_count ?? 0), 0);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const activeReaders = db.users.filter(
      (u) => u.status === 'active' && new Date(u.last_active_at).getTime() >= weekAgo
    ).length;

    res.json({
      books: sorted.map((b) => serializeBook(b, true)),
      stats: {
        totalBooks: db.books.length,
        publishedBooks,
        unpublishedBooks: db.books.length - publishedBooks,
        totalUsers: db.users.length,
        activeReaders,
        totalDownloads,
        totalViews,
      },
    });
  });

  app.get('/api/admin/books/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    const book = db.books.find((item) => item.id === id);
    if (!book) {
      res.status(404).json({ error: 'বইটি খুঁজে পাওয়া যায়নি।' });
      return;
    }
    res.json({ book: serializeBook(book, true) });
  });

  app.get('/api/admin/books/:id/cover', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    const book = db.books.find((item) => item.id === id);
    if (!book) {
      res.status(404).end();
      return;
    }
    const filePath = resolveStoragePath(book.cover_key);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', detectMimeFromExt(filePath));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    fs.createReadStream(filePath).pipe(res);
  });

  app.get('/api/admin/books/:id/file', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    const book = db.books.find((item) => item.id === id);
    if (!book) {
      res.status(404).json({ error: 'বইটি খুঁজে পাওয়া যায়নি।' });
      return;
    }
    const filePath = resolveStoragePath(book.pdf_key);
    if (!filePath) {
      res.status(400).json({ error: 'অবৈধ ফাইল নির্দেশনা।' });
      return;
    }
    streamPdfWithRanges(req, res, filePath, `${book.slug}.pdf`, req.query.download === '1');
  });

  app.post(
    '/api/admin/books',
    requireAdmin,
    upload.fields([
      { name: 'cover', maxCount: 1 },
      { name: 'pdf', maxCount: 1 },
    ]),
    (req: AuthenticatedRequest, res: Response) => {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const coverFile = files?.cover?.[0];
      const pdfFile = files?.pdf?.[0];

      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const author = typeof req.body?.author === 'string' ? req.body.author.trim() : '';
      const authorBio = typeof req.body?.authorBio === 'string' ? req.body.authorBio.trim() : '';
      const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const copyrightNote =
        typeof req.body?.copyrightNote === 'string' ? req.body.copyrightNote.trim() : '';
      const chapters = parseChaptersJson(req.body?.chapters);
      const requestedSlug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';
      const published = req.body?.published === 'true' || req.body?.published === '1';
      const isFeatured = req.body?.isFeatured === 'true' || req.body?.isFeatured === '1';
      const isPopular = req.body?.isPopular === 'true' || req.body?.isPopular === '1';
      const pageCountRaw = Number.parseInt(String(req.body?.pageCount ?? ''), 10);
      const pageCount = Number.isFinite(pageCountRaw) && pageCountRaw > 0 ? pageCountRaw : null;

      if (!title || title.length > 200) {
        res.status(400).json({ error: 'বইয়ের শিরোনাম আবশ্যক (সর্বোচ্চ ২০০ অক্ষর)।' });
        return;
      }
      if (!author || author.length > 160) {
        res.status(400).json({ error: 'লেখকের নাম আবশ্যক (সর্বোচ্চ ১৬০ অক্ষর)।' });
        return;
      }
      if (!coverFile) {
        res.status(400).json({ error: 'কভার ছবি নির্বাচন করুন।' });
        return;
      }
      if (coverFile.size > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'কভার ছবির আকার সর্বোচ্চ ৫ এমবি হতে পারবে।' });
        return;
      }
      const coverCheck = isValidImageBuffer(coverFile.buffer);
      if (!coverCheck.valid) {
        res.status(400).json({ error: 'শুধুমাত্র WebP, JPG বা PNG ছবি গ্রহণযোগ্য।' });
        return;
      }
      if (!pdfFile || !isValidPdfBuffer(pdfFile.buffer)) {
        res.status(400).json({ error: 'সঠিক PDF ফাইল নির্বাচন করুন।' });
        return;
      }

      const db = loadDb();
      const existingSlugs = new Set(db.books.map((b) => b.slug));
      const slug = slugifyTitle(requestedSlug || title, existingSlugs);
      const coverKey = `covers/${slug}-${Date.now()}${coverCheck.ext}`;
      const pdfKey = `books/${slug}-${Date.now()}.pdf`;

      const coverPath = resolveStoragePath(coverKey);
      const pdfPath = resolveStoragePath(pdfKey);
      if (!coverPath || !pdfPath) {
        res.status(400).json({ error: 'ফাইল সংরক্ষণের পথ অবৈধ।' });
        return;
      }

      try {
        if (!fs.existsSync(COVERS_DIR)) fs.mkdirSync(COVERS_DIR, { recursive: true });
        if (!fs.existsSync(BOOKS_DIR)) fs.mkdirSync(BOOKS_DIR, { recursive: true });
        fs.writeFileSync(coverPath, coverFile.buffer);
        fs.writeFileSync(pdfPath, pdfFile.buffer);
      } catch {
        safeDeleteStorageFile(coverKey);
        safeDeleteStorageFile(pdfKey);
        res.status(500).json({ error: 'ফাইল সংরক্ষণ করা যায়নি।' });
        return;
      }

      const now = new Date().toISOString();
      db.counters.books += 1;
      const newBook: DbBookRow = {
        id: db.counters.books,
        slug,
        title,
        author,
        author_bio: authorBio,
        description,
        copyright_note: copyrightNote,
        chapters,
        cover_key: coverKey,
        pdf_key: pdfKey,
        page_count: pageCount,
        views_count: 0,
        downloads_count: 0,
        published: published ? 1 : 0,
        is_featured: isFeatured ? 1 : 0,
        is_popular: isPopular ? 1 : 0,
        created_at: now,
        updated_at: now,
      };
      db.books.push(newBook);
      saveDb(db);
      res.status(201).json({ book: serializeBook(newBook, true) });
    }
  );

  app.patch(
    '/api/admin/books/:id',
    requireAdmin,
    upload.fields([
      { name: 'cover', maxCount: 1 },
      { name: 'pdf', maxCount: 1 },
    ]),
    (req: AuthenticatedRequest, res: Response) => {
      const id = Number.parseInt(req.params.id, 10);
      const db = loadDb();
      const book = db.books.find((item) => item.id === id);
      if (!book) {
        res.status(404).json({ error: 'বইটি পাওয়া যায়নি।' });
        return;
      }

      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const coverFile = files?.cover?.[0];
      const pdfFile = files?.pdf?.[0];

      if (typeof req.body?.title === 'string') {
        const title = req.body.title.trim();
        if (!title || title.length > 200) {
          res.status(400).json({ error: 'বইয়ের শিরোনাম আবশ্যক (সর্বোচ্চ ২০০ অক্ষর)।' });
          return;
        }
        book.title = title;
      }
      if (typeof req.body?.author === 'string') {
        const author = req.body.author.trim();
        if (!author || author.length > 160) {
          res.status(400).json({ error: 'লেখকের নাম আবশ্যক।' });
          return;
        }
        book.author = author;
      }
      if (typeof req.body?.authorBio === 'string') book.author_bio = req.body.authorBio.trim();
      if (typeof req.body?.description === 'string') book.description = req.body.description.trim();
      if (typeof req.body?.copyrightNote === 'string')
        book.copyright_note = req.body.copyrightNote.trim();
      if (req.body?.chapters !== undefined) book.chapters = parseChaptersJson(req.body.chapters);

      if (req.body?.pageCount !== undefined && req.body?.pageCount !== '') {
        const parsed = Number.parseInt(String(req.body.pageCount), 10);
        if (Number.isFinite(parsed) && parsed > 0) book.page_count = parsed;
      }
      if (req.body?.published !== undefined) {
        book.published =
          req.body.published === 'true' || req.body.published === '1' || req.body.published === true
            ? 1
            : 0;
      }
      if (req.body?.isFeatured !== undefined) {
        book.is_featured =
          req.body.isFeatured === 'true' || req.body.isFeatured === '1' || req.body.isFeatured === true
            ? 1
            : 0;
      }
      if (req.body?.isPopular !== undefined) {
        book.is_popular =
          req.body.isPopular === 'true' || req.body.isPopular === '1' || req.body.isPopular === true
            ? 1
            : 0;
      }

      if (coverFile) {
        const coverCheck = isValidImageBuffer(coverFile.buffer);
        if (!coverCheck.valid || coverFile.size > 5 * 1024 * 1024) {
          res.status(400).json({ error: 'সঠিক WebP, JPG বা PNG ছবি দিন (সর্বোচ্চ ৫ এমবি)।' });
          return;
        }
        const newCoverKey = `covers/${book.slug}-${Date.now()}${coverCheck.ext}`;
        const newCoverPath = resolveStoragePath(newCoverKey);
        if (newCoverPath) {
          const oldKey = book.cover_key;
          fs.writeFileSync(newCoverPath, coverFile.buffer);
          book.cover_key = newCoverKey;
          if (oldKey && oldKey !== newCoverKey) safeDeleteStorageFile(oldKey);
        }
      }

      if (pdfFile) {
        if (!isValidPdfBuffer(pdfFile.buffer)) {
          res.status(400).json({ error: 'সঠিক PDF ফাইল নির্বাচন করুন।' });
          return;
        }
        const newPdfKey = `books/${book.slug}-${Date.now()}.pdf`;
        const newPdfPath = resolveStoragePath(newPdfKey);
        if (newPdfPath) {
          const oldKey = book.pdf_key;
          fs.writeFileSync(newPdfPath, pdfFile.buffer);
          book.pdf_key = newPdfKey;
          if (oldKey && oldKey !== newPdfKey) safeDeleteStorageFile(oldKey);
        }
      }

      book.updated_at = new Date().toISOString();
      saveDb(db);
      res.json({ book: serializeBook(book, true) });
    }
  );

  app.patch('/api/admin/books/:id/status', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    const book = db.books.find((item) => item.id === id);
    if (!book) {
      res.status(404).json({ error: 'বইটি পাওয়া যায়নি।' });
      return;
    }
    if (typeof req.body?.published === 'boolean') book.published = req.body.published ? 1 : 0;
    if (typeof req.body?.isFeatured === 'boolean') book.is_featured = req.body.isFeatured ? 1 : 0;
    if (typeof req.body?.isPopular === 'boolean') book.is_popular = req.body.isPopular ? 1 : 0;
    book.updated_at = new Date().toISOString();
    saveDb(db);
    res.json({ book: serializeBook(book, true) });
  });

  app.delete('/api/admin/books/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    const idx = db.books.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'বইটি পাওয়া যায়নি।' });
      return;
    }
    const [removed] = db.books.splice(idx, 1);
    saveDb(db);
    safeDeleteStorageFile(removed.cover_key);
    safeDeleteStorageFile(removed.pdf_key);
    res.json({ ok: true, id: removed.id });
  });

  // ------------------------------------------------------------------
  // Admin Homepage & Banner Management API
  // ------------------------------------------------------------------
  app.get('/api/admin/homepage', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({
      banners: [...db.banners].sort((a, b) => a.orderIndex - b.orderIndex),
      sections: [...db.homepage_sections].sort((a, b) => a.orderIndex - b.orderIndex),
    });
  });

  app.put('/api/admin/homepage/sections', requireAdmin, (req, res) => {
    const db = loadDb();
    if (!Array.isArray(req.body?.sections)) {
      res.status(400).json({ error: 'অবৈধ সেকশন তালিকা।' });
      return;
    }
    const allowedIds = new Set([
      'banners',
      'continueReading',
      'popular',
      'newBooks',
      'featured',
      'adSlot',
    ]);
    const nextSections = req.body.sections
      .filter((s: { id?: string }) => s && typeof s.id === 'string' && allowedIds.has(s.id))
      .map((s: { id: string; label?: string; visible?: boolean }, idx: number) => ({
        id: s.id as 'banners' | 'continueReading' | 'popular' | 'newBooks' | 'featured' | 'adSlot',
        label: String(s.label || s.id).slice(0, 60),
        visible: Boolean(s.visible),
        orderIndex: idx,
      }));
    if (nextSections.length > 0) {
      db.homepage_sections = nextSections;
      saveDb(db);
    }
    res.json({ sections: db.homepage_sections });
  });

  app.post('/api/admin/banners', requireAdmin, upload.single('image'), (req, res) => {
    const db = loadDb();
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const subtitle = typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim() : '';
    const ctaLabel = typeof req.body?.ctaLabel === 'string' ? req.body.ctaLabel.trim() : 'বই দেখুন';
    const ctaUrl = sanitizeUrlInput(req.body?.ctaUrl) || '/explore';
    let imageUrl = sanitizeUrlInput(req.body?.imageUrl);

    if (!title) {
      res.status(400).json({ error: 'ব্যানারের শিরোনাম আবশ্যক।' });
      return;
    }

    if (req.file) {
      const check = isValidImageBuffer(req.file.buffer);
      if (!check.valid || req.file.size > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'সঠিক JPG, PNG বা WebP ছবি নির্বাচন করুন।' });
        return;
      }
      if (!fs.existsSync(BANNERS_DIR)) fs.mkdirSync(BANNERS_DIR, { recursive: true });
      const filename = `banner-${Date.now()}${check.ext}`;
      const filePath = resolveStoragePath(`banners/${filename}`);
      if (filePath) {
        fs.writeFileSync(filePath, req.file.buffer);
        imageUrl = `/api/banners/${filename}`;
      }
    }

    if (!imageUrl) {
      imageUrl = '/api/books/gitanjali/cover';
    }

    db.counters.banners += 1;
    const banner = {
      id: db.counters.banners,
      title,
      subtitle,
      ctaLabel,
      ctaUrl,
      imageUrl,
      active: req.body?.active !== 'false',
      orderIndex: db.banners.length,
    };
    db.banners.push(banner);
    saveDb(db);
    res.status(201).json({ banner });
  });

  app.patch('/api/admin/banners/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    const banner = db.banners.find((b) => b.id === id);
    if (!banner) {
      res.status(404).json({ error: 'ব্যানার পাওয়া যায়নি।' });
      return;
    }
    if (typeof req.body?.active === 'boolean') banner.active = req.body.active;
    if (typeof req.body?.orderIndex === 'number') banner.orderIndex = req.body.orderIndex;
    if (typeof req.body?.title === 'string' && req.body.title.trim()) banner.title = req.body.title.trim();
    if (typeof req.body?.subtitle === 'string') banner.subtitle = req.body.subtitle.trim();
    if (typeof req.body?.ctaLabel === 'string') banner.ctaLabel = req.body.ctaLabel.trim();
    if (typeof req.body?.ctaUrl === 'string') banner.ctaUrl = sanitizeUrlInput(req.body.ctaUrl) || '/explore';
    saveDb(db);
    res.json({ banner });
  });

  app.delete('/api/admin/banners/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    const idx = db.banners.findIndex((b) => b.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'ব্যানার পাওয়া যায়নি।' });
      return;
    }
    const [removed] = db.banners.splice(idx, 1);
    if (removed.imageUrl.startsWith('/api/banners/')) {
      const file = path.basename(removed.imageUrl);
      safeDeleteStorageFile(`banners/${file}`);
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Admin User Management API
  // ------------------------------------------------------------------
  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const db = loadDb();
    const users = db.users
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        createdAt: u.created_at,
        lastActiveAt: u.last_active_at,
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ users });
  });

  app.patch('/api/admin/users/:id/status', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    const user = db.users.find((u) => u.id === id);
    if (!user) {
      res.status(404).json({ error: 'ব্যবহারকারী পাওয়া যায়নি।' });
      return;
    }
    if (req.body?.status === 'active' || req.body?.status === 'blocked') {
      user.status = req.body.status;
    }
    if (req.body?.role === 'reader' || req.body?.role === 'admin') {
      user.role = req.body.role;
    }
    saveDb(db);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.created_at,
      },
    });
  });

  // ------------------------------------------------------------------
  // Admin Ads Configuration API (default OFF)
  // ------------------------------------------------------------------
  app.get('/api/admin/ads', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ ads: db.ads_config });
  });

  app.put('/api/admin/ads', requireAdmin, (req, res) => {
    const db = loadDb();
    const body = req.body || {};
    const now = new Date().toISOString();
    const rawItems: unknown[] = Array.isArray(body.items) ? body.items : [];
    const items = rawItems
      .map((entry, idx) => {
        if (!entry || typeof entry !== 'object') return null;
        const raw = entry as Record<string, unknown>;
        const imageUrl = typeof raw.imageUrl === 'string' ? raw.imageUrl.trim() : '';
        const isSafeImage =
          (imageUrl.startsWith('/') && !imageUrl.startsWith('//')) ||
          (/^data:image\/(webp|png|jpeg|jpg|gif);base64,[A-Za-z0-9+/=]+$/i.test(imageUrl) &&
            imageUrl.length <= 480_000) ||
          (() => {
            try {
              const parsed = new URL(imageUrl);
              return parsed.protocol === 'https:' || parsed.protocol === 'http:';
            } catch {
              return false;
            }
          })();
        const rawDest = typeof raw.destinationUrl === 'string' ? raw.destinationUrl.trim() : '';
        let destinationUrl = '';
        try {
          const parsed = new URL(rawDest);
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            destinationUrl = parsed.toString();
          }
        } catch {
          destinationUrl = '';
        }
        if (!isSafeImage || !destinationUrl) return null;
        const id =
          typeof raw.id === 'string' && raw.id.trim()
            ? raw.id.trim().slice(0, 64)
            : `ad_${Date.now()}_${idx}`;
        const orderIndex =
          typeof raw.orderIndex === 'number' && Number.isFinite(raw.orderIndex)
            ? raw.orderIndex
            : idx;
        return {
          id,
          imageUrl,
          destinationUrl,
          active: Boolean(raw.active),
          orderIndex,
          createdAt:
            typeof raw.createdAt === 'string' && raw.createdAt.trim()
              ? raw.createdAt.trim()
              : now,
          updatedAt:
            typeof raw.updatedAt === 'string' && raw.updatedAt.trim()
              ? raw.updatedAt.trim()
              : now,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((item, idx) => ({ ...item, orderIndex: idx }));

    db.ads_config = {
      enabled: Boolean(body.enabled),
      homeBelowBanner: Boolean(body.homeBelowBanner),
      homeMidFeed: Boolean(body.homeMidFeed),
      exploreFeed: Boolean(body.exploreFeed),
      bookDetailsBottom: Boolean(body.bookDetailsBottom),
      items,
      providerName: String(body.providerName || '').trim().slice(0, 80),
      adLabel: String(body.adLabel || 'বিজ্ঞাপন').trim().slice(0, 30),
      adTitle: String(body.adTitle || '').trim().slice(0, 120),
      adDescription: String(body.adDescription || '').trim().slice(0, 220),
      adTargetUrl: sanitizeUrlInput(body.adTargetUrl),
    };
    saveDb(db);
    res.json({ ads: db.ads_config });
  });

  // ------------------------------------------------------------------
  // Admin Notifications API
  // ------------------------------------------------------------------
  app.get('/api/admin/notifications', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({
      notifications: [...db.notifications].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    });
  });

  app.post('/api/admin/notifications', requireAdmin, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!title || !message) {
      res.status(400).json({ error: 'শিরোনাম এবং বার্তা আবশ্যক।' });
      return;
    }
    const db = loadDb();
    db.counters.notifications += 1;
    const item = {
      id: db.counters.notifications,
      title: title.slice(0, 120),
      message: message.slice(0, 400),
      createdAt: new Date().toISOString(),
      active: true,
    };
    db.notifications.push(item);
    saveDb(db);
    res.status(201).json({ notification: item });
  });

  app.delete('/api/admin/notifications/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    const db = loadDb();
    db.notifications = db.notifications.filter((n) => n.id !== id);
    saveDb(db);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Protected Admin Settings API
  // ------------------------------------------------------------------
  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json(toSiteSettings(db));
  });

  app.put(
    '/api/admin/settings',
    requireAdmin,
    upload.single('logo'),
    (req: AuthenticatedRequest, res: Response) => {
      const db = loadDb();
      const stringFields = [
        'siteName',
        'contactEmail',
        'footerTagline',
        'primaryColor',
        'seoDescription',
        'privacyPolicy',
        'termsText',
      ];
      for (const field of stringFields) {
        if (typeof req.body?.[field] === 'string') {
          upsertSetting(db, field, req.body[field].trim().slice(0, 2000));
        }
      }
      if (req.body?.maintenanceMode !== undefined) {
        upsertSetting(
          db,
          'maintenanceMode',
          req.body.maintenanceMode === 'true' || req.body.maintenanceMode === true ? 'true' : 'false'
        );
      }
      if (req.body?.facebookUrl !== undefined)
        upsertSetting(db, 'facebookUrl', sanitizeUrlInput(req.body.facebookUrl));
      if (req.body?.youtubeUrl !== undefined)
        upsertSetting(db, 'youtubeUrl', sanitizeUrlInput(req.body.youtubeUrl));
      if (req.body?.twitterUrl !== undefined)
        upsertSetting(db, 'twitterUrl', sanitizeUrlInput(req.body.twitterUrl));

      if (req.file) {
        const check = isValidImageBuffer(req.file.buffer);
        if (!check.valid || req.file.size > 2 * 1024 * 1024) {
          res.status(400).json({ error: 'সঠিক PNG, JPG বা WebP লোগো দিন (সর্বোচ্চ ২ এমবি)।' });
          return;
        }
        if (!fs.existsSync(LOGOS_DIR)) fs.mkdirSync(LOGOS_DIR, { recursive: true });
        const logoKey = `logos/site-logo-${Date.now()}${check.ext}`;
        const logoPath = resolveStoragePath(logoKey);
        if (logoPath) {
          const prevRow = db.site_settings.find((item) => item.setting_key === 'siteLogoKey');
          fs.writeFileSync(logoPath, req.file.buffer);
          upsertSetting(db, 'siteLogoKey', logoKey);
          if (prevRow?.setting_value) safeDeleteStorageFile(prevRow.setting_value);
        }
      }

      saveDb(db);
      res.json(toSiteSettings(db));
    }
  );

  // Multer error handler
  app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'ফাইলের আকার নির্ধারিত সীমার চেয়ে বেশি।' });
        return;
      }
      res.status(400).json({ error: 'ফাইল আপলোড করতে সমস্যা হয়েছে।' });
      return;
    }
    next(err);
  });

  // Serve Digital Asset Links directly with application/json before Vite/SPA fallback
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const assetLinksPath = IS_PROD
      ? path.resolve(process.cwd(), 'dist', '.well-known', 'assetlinks.json')
      : path.resolve(process.cwd(), 'public', '.well-known', 'assetlinks.json');
    if (!fs.existsSync(assetLinksPath)) {
      res.status(404).type('application/json').send('[]');
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).sendFile(assetLinksPath, { dotfiles: 'allow' });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      plugins: [
        {
          name: 'disable-dev-ws-client',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('vite/dist/client/client.mjs') || id === '/@vite/client') {
              return {
                code: code
                  .replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR WebSocket disabled in Express middleware mode */'
                  )
                  .replace(
                    'else throw new SendBeforeConnectError("send was called before connect");',
                    'else return;'
                  )
                  .replace(
                    'else throw new SendBeforeConnectError("invoke was called before connect");',
                    'else return;'
                  ),
                map: null,
              };
            }
          },
        },
      ],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, '/');
          if (
            normalized.endsWith('/index.html') ||
            normalized.endsWith('/sw.js') ||
            normalized.endsWith('/registerSW.js') ||
            normalized.endsWith('/manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (normalized.includes('/assets/aistudio/')) {
            res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
          } else if (normalized.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MOBILE BOI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start MOBILE BOI server:', error);
  process.exit(1);
});
