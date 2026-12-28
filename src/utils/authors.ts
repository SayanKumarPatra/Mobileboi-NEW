import type { Book } from '../types/index.ts';
import {
  classifyBookCategory,
  getSubjectCategoryById,
  type SubjectCategoryId,
} from './categories.ts';
import { isSafeHttpUrl } from './format.ts';

export interface AuthorSummary {
  /** Stable unique key for React rendering & navigation (`id:<authorId>` or `name:<normalized>`). */
  key: string;
  /** Real author identifier from the database, if available. */
  authorId?: string;
  /** Exact author name as stored in the database. */
  name: string;
  /** Real author profile photo URL from the database, if safe and available. */
  imageUrl?: string;
  /** Real primary subject category label derived from the author's books, or empty if unknown. */
  categoryLabel?: string;
  /** Optional stored alternative names / aliases from DB metadata for search. */
  aliases: string[];
  /** Deduplicated count of published books by this author on Mobile Boi. */
  bookCount: number;
}

/** Normalizes Bengali Unicode variants (e.g. composed vs decomposed য়/ড়/ঢ়) for reliable matching. */
export function normalizeAuthorText(value: string): string {
  return value
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, '\u09DF') // য + ় -> য়
    .replace(/\u09A1\u09BC/g, '\u09DC') // ড + ় -> ড়
    .replace(/\u09A2\u09BC/g, '\u09DD') // ঢ + ় -> ঢ়
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/** Safely splits multi-author metadata strings only on explicit list separators. */
export function splitBookAuthors(rawAuthor: string): string[] {
  const cleaned = rawAuthor.trim();
  if (!cleaned) return [];
  const parts = cleaned
    .split(/[,;|]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return [];
  // Deduplicate identical names within the same book record while preserving order
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const key = normalizeAuthorText(part);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(part);
  }
  return unique;
}

function isValidAuthorImageUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (trimmed.startsWith('/assets/')) return trimmed;
  return undefined;
}

/**
 * Checks whether a published book matches a specific author filter (by authorId when
 * provided, otherwise exact normalized author name match — never matching unrelated
 * authors whose names only appear in another book's description).
 */
export function bookMatchesAuthor(
  book: Book,
  authorName: string,
  authorId?: string
): boolean {
  if (authorId && book.authorId && book.authorId.trim() === authorId.trim()) {
    return true;
  }
  if (authorId && !book.authorId) {
    return false;
  }
  const target = normalizeAuthorText(authorName);
  if (!target) return false;
  return splitBookAuthors(book.author ?? '').some(
    (part) => normalizeAuthorText(part) === target
  );
}

/**
 * Builds a deduplicated, sorted list of real authors strictly from published books metadata.
 * - Never fabricates names, bios, images, or counts.
 * - Uses `authorId` when present so distinct authors sharing a name remain separate.
 * - Deduplicates books by `slug`/`id` per author so book counts are always exact.
 * - Derives `categoryLabel` only from explicit DB category or specific non-`others` categories.
 */
export function buildAuthorsList(books: Book[]): AuthorSummary[] {
  interface Bucket {
    key: string;
    authorId?: string;
    name: string;
    imageUrl?: string;
    aliases: Set<string>;
    bookKeys: Set<string>;
    explicitCategoryCounts: Map<SubjectCategoryId, number>;
    inferredSpecificCategoryCounts: Map<SubjectCategoryId, number>;
  }

  const buckets = new Map<string, Bucket>();

  for (const book of books) {
    if (!book || book.published !== true) continue;
    const rawNames = splitBookAuthors(book.author ?? '');
    if (rawNames.length === 0) continue;

    const bookKey = book.slug ? `slug:${book.slug}` : `id:${book.id}`;
    const safeImg = isValidAuthorImageUrl(book.authorImage);
    const explicitCatRaw = (book.category ?? '').trim();
    const explicitCat = explicitCatRaw ? getSubjectCategoryById(explicitCatRaw) : null;
    const inferredCatId = classifyBookCategory(book);

    // If a single-author book carries an authorId, use it to avoid merging same-name authors
    const singleAuthorId =
      rawNames.length === 1 && book.authorId?.trim() ? book.authorId.trim() : undefined;

    for (const name of rawNames) {
      const normName = normalizeAuthorText(name);
      const bucketKey = singleAuthorId ? `id:${singleAuthorId}` : `name:${normName}`;

      let bucket = buckets.get(bucketKey);
      if (!bucket) {
        bucket = {
          key: bucketKey,
          ...(singleAuthorId ? { authorId: singleAuthorId } : {}),
          name,
          ...(safeImg ? { imageUrl: safeImg } : {}),
          aliases: new Set<string>(),
          bookKeys: new Set<string>(),
          explicitCategoryCounts: new Map<SubjectCategoryId, number>(),
          inferredSpecificCategoryCounts: new Map<SubjectCategoryId, number>(),
        };
        buckets.set(bucketKey, bucket);
      }

      if (!bucket.imageUrl && safeImg) {
        bucket.imageUrl = safeImg;
      }

      if (rawNames.length === 1 && Array.isArray(book.authorAliases)) {
        for (const alias of book.authorAliases) {
          if (typeof alias === 'string' && alias.trim()) {
            bucket.aliases.add(alias.trim());
          }
        }
      }

      if (!bucket.bookKeys.has(bookKey)) {
        bucket.bookKeys.add(bookKey);

        if (explicitCat) {
          bucket.explicitCategoryCounts.set(
            explicitCat.id,
            (bucket.explicitCategoryCounts.get(explicitCat.id) ?? 0) + 1
          );
        } else if (inferredCatId !== 'others') {
          bucket.inferredSpecificCategoryCounts.set(
            inferredCatId,
            (bucket.inferredSpecificCategoryCounts.get(inferredCatId) ?? 0) + 1
          );
        }
      }
    }
  }

  const result: AuthorSummary[] = [];

  for (const bucket of buckets.values()) {
    // Prefer explicit DB category; otherwise use specific matched category; hide generic fallback
    let categoryLabel: string | undefined;
    const categorySource =
      bucket.explicitCategoryCounts.size > 0
        ? bucket.explicitCategoryCounts
        : bucket.inferredSpecificCategoryCounts;

    if (categorySource.size > 0) {
      let bestId: SubjectCategoryId | null = null;
      let bestCount = 0;
      for (const [catId, count] of categorySource.entries()) {
        if (count > bestCount) {
          bestId = catId;
          bestCount = count;
        }
      }
      if (bestId) {
        categoryLabel = getSubjectCategoryById(bestId)?.label;
      }
    }

    result.push({
      key: bucket.key,
      ...(bucket.authorId ? { authorId: bucket.authorId } : {}),
      name: bucket.name,
      ...(bucket.imageUrl ? { imageUrl: bucket.imageUrl } : {}),
      ...(categoryLabel ? { categoryLabel } : {}),
      aliases: Array.from(bucket.aliases),
      bookCount: bucket.bookKeys.size,
    });
  }

  // Sort alphabetically by author name in Bengali locale
  return result.sort((a, b) => a.name.localeCompare(b.name, 'bn'));
}

/** Filters authors using instant Bengali/English partial matching against name and stored aliases. */
export function filterAuthors(authors: AuthorSummary[], query: string): AuthorSummary[] {
  const q = normalizeAuthorText(query);
  if (!q) return authors;

  return authors.filter((author) => {
    if (normalizeAuthorText(author.name).includes(q)) return true;
    if (author.aliases.some((alias) => normalizeAuthorText(alias).includes(q))) return true;
    if (author.categoryLabel && normalizeAuthorText(author.categoryLabel).includes(q)) return true;
    return false;
  });
}

/** Builds the /explore URL that displays exclusively this author's books. */
export function getAuthorBooksUrl(author: Pick<AuthorSummary, 'name' | 'authorId'>): string {
  const params = new URLSearchParams();
  params.set('author', author.name);
  if (author.authorId) {
    params.set('authorId', author.authorId);
  }
  return `/explore?${params.toString()}`;
}
