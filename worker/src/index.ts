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
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowedOrigin = origin === env.ALLOWED_ORIGIN ? origin : undefined;

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...(allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin } : {}),
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With, Range',
          'Access-Control-Allow-Credentials': 'true',
        },
      });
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
