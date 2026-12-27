/**
 * MobileBoi — Cloudflare Workers API Blueprint (D1 + Private R2)
 *
 * Implements the same public & admin API contract used by the local Express
 * server (`server.ts`) so the React frontend can deploy seamlessly to
 * Cloudflare Pages + Workers + D1 + R2.
 */

export interface Env {
  DB: D1Database;
  LIBRARY_BUCKET: R2Bucket;
  SESSION_SECRET: string;
  ALLOWED_ORIGIN: string;
  FIREBASE_RTDB_URL?: string;
}

const DEFAULT_RTDB_URL = 'https://mobileboi-default-rtdb.asia-southeast1.firebasedatabase.app';
const SAFE_SLUG_RE = /^[a-zA-Z0-9._-]{1,160}$/;
const SAFE_DRIVE_ID_RE = /^[A-Za-z0-9_-]{10,120}$/;
const DEFAULT_ALLOWED_ORIGINS = new Set([
  'https://mobileboi.web.app',
  'https://mobileboi.firebaseapp.com',
]);

function resolveAllowedOrigin(origin: string, env: Env): string | undefined {
  if (!origin) return undefined;
  if (DEFAULT_ALLOWED_ORIGINS.has(origin)) return origin;
  if (env.ALLOWED_ORIGIN && origin === env.ALLOWED_ORIGIN) return origin;
  return undefined;
}

function isAllowedGoogleHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === 'drive.google.com' ||
    h === 'www.drive.google.com' ||
    h === 'drive.usercontent.google.com' ||
    h === 'docs.google.com' ||
    h.endsWith('.googleusercontent.com')
  );
}

function extractDriveFileInfo(rawUrl: string): { fileId: string; resourceKey: string | null } | null {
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
}

async function fetchDriveWithSafeRedirects(
  initialUrl: string,
  rangeHeader?: string,
  maxRedirects = 5
): Promise<Response> {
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
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = unknown>(): Promise<{ results: T[] }>;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface R2ObjectBody {
  body: ReadableStream;
  size: number;
  httpEtag: string;
  httpMetadata?: { contentType?: string };
}

interface R2Bucket {
  get(key: string, options?: { range?: { offset: number; length?: number } }): Promise<R2ObjectBody | null>;
  delete(key: string): Promise<void>;
}

function json(data: unknown, status = 200, origin?: string): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowedOrigin = resolveAllowedOrigin(origin, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...(allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin, Vary: 'Origin' } : {}),
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With, Range',
          'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    // Public: Safe Allowlisted Google Drive PDF Delivery Proxy (published books only, no open proxy)
    const drivePdfMatch = url.pathname.match(/^\/api\/books\/([^/]+)\/drive-pdf$/);
    if (request.method === 'GET' && drivePdfMatch) {
      let slug = '';
      try {
        slug = decodeURIComponent(drivePdfMatch[1]).trim();
      } catch {
        return json({ error: 'Invalid book slug' }, 400, allowedOrigin);
      }
      if (!SAFE_SLUG_RE.test(slug)) {
        return json({ error: 'Invalid book slug' }, 400, allowedOrigin);
      }

      try {
        const rtdbBase = (env.FIREBASE_RTDB_URL || DEFAULT_RTDB_URL).replace(/\/+$/, '');
        let bookPdfUrl: string | null = null;

        const metaResp = await fetch(`${rtdbBase}/books/${encodeURIComponent(slug)}.json`);
        if (metaResp.ok) {
          const meta = (await metaResp.json()) as { published?: boolean; pdfUrl?: string } | null;
          if (meta && meta.published === true && typeof meta.pdfUrl === 'string') {
            bookPdfUrl = meta.pdfUrl;
          }
        }

        if (!bookPdfUrl && env.DB) {
          const row = await env.DB.prepare(
            'SELECT pdf_key FROM books WHERE slug = ? AND published = 1 LIMIT 1'
          )
            .bind(slug)
            .first<{ pdf_key: string }>();
          if (row?.pdf_key) bookPdfUrl = row.pdf_key;
        }

        if (!bookPdfUrl) {
          return json({ error: 'Book not found' }, 404, allowedOrigin);
        }

        const drive = extractDriveFileInfo(bookPdfUrl);
        if (!drive) {
          return json({ error: 'Book is not backed by Google Drive' }, 404, allowedOrigin);
        }

        const rawRange = (request.headers.get('Range') || '').trim();
        const rangeHeader = /^bytes=\d*-\d*$/.test(rawRange) ? rawRange : undefined;
        const rkParam = drive.resourceKey
          ? `&resourcekey=${encodeURIComponent(drive.resourceKey)}`
          : '';
        let driveUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(drive.fileId)}${rkParam}`;
        let upstream = await fetchDriveWithSafeRedirects(driveUrl, rangeHeader);

        const ct = (upstream.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('text/html')) {
          const html = await upstream.text();
          const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/i);
          const confirmMatch =
            html.match(/name="confirm"\s+value="([^"]+)"/i) ||
            html.match(/[?&]confirm=([0-9A-Za-z_-]+)/i);
          if (uuidMatch?.[1] || confirmMatch?.[1]) {
            const confirmVal = confirmMatch?.[1] || 't';
            const uuidParam = uuidMatch?.[1] ? `&uuid=${encodeURIComponent(uuidMatch[1])}` : '';
            driveUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(drive.fileId)}&export=download&confirm=${encodeURIComponent(confirmVal)}${uuidParam}${rkParam}`;
            upstream = await fetchDriveWithSafeRedirects(driveUrl, rangeHeader);
          } else {
            return json({ error: 'Drive returned HTML instead of PDF' }, 502, allowedOrigin);
          }
        }

        if (!upstream.ok && upstream.status !== 206) {
          return json({ error: `Drive returned HTTP ${upstream.status}` }, 502, allowedOrigin);
        }

        const upstreamCt = (upstream.headers.get('content-type') || '').toLowerCase();
        if (upstreamCt.includes('text/html') || !upstream.body) {
          return json({ error: 'Drive file is not directly downloadable' }, 502, allowedOrigin);
        }

        const reader = upstream.body.getReader();
        const firstChunk = await reader.read();
        if (firstChunk.done || !firstChunk.value) {
          return json({ error: 'Empty Drive stream' }, 502, allowedOrigin);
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
            return json({ error: 'Upstream file is not a valid PDF' }, 502, allowedOrigin);
          }
        }

        const firstBytes = firstChunk.value;
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(firstBytes);
          },
          async pull(controller) {
            const { done, value } = await reader.read();
            if (done) {
              controller.close();
              return;
            }
            if (value) controller.enqueue(value);
          },
          cancel() {
            void reader.cancel().catch(() => {});
          },
        });

        const headers = new Headers({
          'Content-Type': 'application/pdf',
          'X-Content-Type-Options': 'nosniff',
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=300',
          'Content-Disposition':
            url.searchParams.get('download') === '1'
              ? `attachment; filename="${slug}.pdf"`
              : `inline; filename="${slug}.pdf"`,
        });
        const contentLength = upstream.headers.get('content-length');
        const contentRange = upstream.headers.get('content-range');
        if (contentLength) headers.set('Content-Length', contentLength);
        if (contentRange) headers.set('Content-Range', contentRange);
        if (allowedOrigin) {
          headers.set('Access-Control-Allow-Origin', allowedOrigin);
          headers.set('Vary', 'Origin');
          headers.set('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');
        }

        return new Response(stream, {
          status: upstream.status === 206 ? 206 : 200,
          headers,
        });
      } catch {
        return json({ error: 'Unable to fetch PDF from Drive' }, 502, allowedOrigin);
      }
    }

    // Public: List Published Books
    if (request.method === 'GET' && url.pathname === '/api/books') {
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();
      const sort = url.searchParams.get('sort') === 'oldest' ? 'ASC' : 'DESC';
      const featured = url.searchParams.get('featured') === 'true';
      const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);
      const limit = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '12', 10) || 12));
      const offset = (page - 1) * limit;

      const clauses = ['published = 1'];
      const bindings: unknown[] = [];

      if (featured) clauses.push('is_featured = 1');
      if (q) {
        clauses.push('(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(description) LIKE ?)');
        const like = `%${q}%`;
        bindings.push(like, like, like);
      }

      const whereSql = clauses.join(' AND ');
      const listRes = await env.DB.prepare(
        `SELECT * FROM books WHERE ${whereSql} ORDER BY created_at ${sort} LIMIT ? OFFSET ?`
      )
        .bind(...bindings, limit, offset)
        .all();

      const countRes = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM books WHERE ${whereSql}`
      )
        .bind(...bindings)
        .first<{ total: number }>();

      const total = countRes?.total ?? 0;
      return json(
        {
          books: listRes.results,
          total,
          page,
          limit,
          hasMore: offset + listRes.results.length < total,
        },
        200,
        allowedOrigin
      );
    }

    // Public: Single Published Book Metadata
    const bookMatch = url.pathname.match(/^\/api\/books\/([^/]+)$/);
    if (request.method === 'GET' && bookMatch) {
      const slug = decodeURIComponent(bookMatch[1]);
      const book = await env.DB.prepare(
        'SELECT * FROM books WHERE slug = ? AND published = 1 LIMIT 1'
      )
        .bind(slug)
        .first();
      if (!book) {
        return json({ error: 'বইটি পাওয়া যায়নি।' }, 404, allowedOrigin);
      }
      return json({ book }, 200, allowedOrigin);
    }

    // Public: Stream PDF from Private R2 with Range Support
    const fileMatch = url.pathname.match(/^\/api\/books\/([^/]+)\/file$/);
    if (request.method === 'GET' && fileMatch) {
      const slug = decodeURIComponent(fileMatch[1]);
      const book = await env.DB.prepare(
        'SELECT pdf_key, slug FROM books WHERE slug = ? AND published = 1 LIMIT 1'
      )
        .bind(slug)
        .first<{ pdf_key: string; slug: string }>();

      if (!book) {
        return json({ error: 'PDF ফাইল পাওয়া যায়নি।' }, 404, allowedOrigin);
      }

      const rangeHeader = request.headers.get('Range');
      let r2Obj: R2ObjectBody | null = null;
      let status = 200;
      const headers = new Headers({
        'Content-Type': 'application/pdf',
        'Accept-Ranges': 'bytes',
        'X-Content-Type-Options': 'nosniff',
        'Content-Disposition':
          url.searchParams.get('download') === '1'
            ? `attachment; filename="${book.slug}.pdf"`
            : `inline; filename="${book.slug}.pdf"`,
      });
      if (allowedOrigin) {
        headers.set('Access-Control-Allow-Origin', allowedOrigin);
        headers.set('Vary', 'Origin');
        headers.set('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');
      }

      if (rangeHeader?.startsWith('bytes=')) {
        const [startStr, endStr] = rangeHeader.replace('bytes=', '').split('-');
        const offset = Number.parseInt(startStr, 10);
        const end = endStr ? Number.parseInt(endStr, 10) : undefined;
        const length = end !== undefined ? end - offset + 1 : undefined;
        r2Obj = await env.LIBRARY_BUCKET.get(book.pdf_key, { range: { offset, length } });
        if (r2Obj) {
          status = 206;
          const finalEnd = end !== undefined ? end : r2Obj.size - 1;
          headers.set('Content-Range', `bytes ${offset}-${finalEnd}/${r2Obj.size}`);
        }
      } else {
        r2Obj = await env.LIBRARY_BUCKET.get(book.pdf_key);
      }

      if (!r2Obj) {
        return json({ error: 'R2 স্টোরেজে ফাইল পাওয়া যায়নি।' }, 404, allowedOrigin);
      }
      return new Response(r2Obj.body, { status, headers });
    }

    return json({ error: 'API রুট পাওয়া যায়নি।' }, 404, allowedOrigin);
  },
};
