import type { Book, Category } from '../types/index.ts';

/**
 * Normalizes Bengali Unicode variants (e.g. composed vs decomposed য়/ড়/ঢ়),
 * trims whitespace, collapses internal spaces, and lowercases for duplicate detection & matching.
 */
export function normalizeCategoryName(value: string): string {
  return value
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, '\u09DF') // য + ় -> য়
    .replace(/\u09A1\u09BC/g, '\u09DC') // ড + ় -> ড়
    .replace(/\u09A2\u09BC/g, '\u09DD') // ঢ + ় -> ঢ়
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/** Creates a URL-safe RTDB key/slug from a category name (ASCII slug when possible). */
export function makeCategorySlug(raw: string): string {
  const ascii = raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  if (ascii) return ascii;
  // Deterministic compact fallback for purely non-ASCII Bengali names
  let hash = 0;
  const normalized = normalizeCategoryName(raw);
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `cat-${hash.toString(36)}`;
}

/** Generates a guaranteed-unique category ID against an existing set of IDs. */
export function generateUniqueCategoryId(name: string, existingIds: Set<string>): string {
  const base = makeCategorySlug(name);
  if (!existingIds.has(base)) return base;
  let counter = 2;
  while (existingIds.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

/** Returns a deduplicated list of clean non-empty category IDs. */
export function deduplicateCategoryIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of ids) {
    if (typeof raw !== 'string') continue;
    const clean = raw.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

/** Finds a category by its ID or slug (case-insensitive trimmed). */
export function resolveCategoryByIdOrSlug(
  categories: Category[],
  idOrSlug: string | null | undefined
): Category | null {
  if (!idOrSlug) return null;
  const target = idOrSlug.trim().toLowerCase();
  if (!target) return null;
  return (
    categories.find(
      (cat) => cat.id.toLowerCase() === target || cat.slug.toLowerCase() === target
    ) ?? null
  );
}

/** Builds a fast lookup index mapping category id, slug, and normalized name -> Category. */
export function buildCategoryLookup(categories: Category[]): {
  byId: Map<string, Category>;
  bySlug: Map<string, Category>;
  byNormName: Map<string, Category>;
} {
  const byId = new Map<string, Category>();
  const bySlug = new Map<string, Category>();
  const byNormName = new Map<string, Category>();
  for (const cat of categories) {
    byId.set(cat.id, cat);
    bySlug.set(cat.slug.toLowerCase(), cat);
    byNormName.set(normalizeCategoryName(cat.name), cat);
  }
  return { byId, bySlug, byNormName };
}

/**
 * Extracts all deduplicated category IDs assigned to a book.
 * - Uses `book.categoryIds` when present.
 * - Gracefully supports legacy single `book.category` string by resolving it against live categories.
 */
export function getBookCategoryIds(book: Book, categories?: Category[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  if (Array.isArray(book.categoryIds)) {
    for (const raw of book.categoryIds) {
      if (typeof raw !== 'string') continue;
      const clean = raw.trim();
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      result.push(clean);
    }
  }

  // Legacy single `category` field backward compatibility
  const legacy = (book.category ?? '').trim();
  if (legacy && result.length === 0) {
    if (categories && categories.length > 0) {
      const lower = legacy.toLowerCase();
      const norm = normalizeCategoryName(legacy);
      const matched = categories.find(
        (c) =>
          c.id.toLowerCase() === lower ||
          c.slug.toLowerCase() === lower ||
          normalizeCategoryName(c.name) === norm
      );
      if (matched && !seen.has(matched.id)) {
        seen.add(matched.id);
        result.push(matched.id);
      }
    } else if (!seen.has(legacy)) {
      seen.add(legacy);
      result.push(legacy);
    }
  }

  return result;
}

/** Returns true if a book belongs to the given category (matching ID, slug, or legacy field). */
export function bookBelongsToCategory(
  book: Book,
  categoryIdOrSlug: string,
  categories?: Category[]
): boolean {
  const target = categoryIdOrSlug.trim().toLowerCase();
  if (!target) return false;

  const resolvedCat = categories ? resolveCategoryByIdOrSlug(categories, target) : null;
  const targetId = resolvedCat ? resolvedCat.id : categoryIdOrSlug.trim();
  const targetIdLower = targetId.toLowerCase();

  const ids = getBookCategoryIds(book, categories);
  return ids.some((id) => id === targetId || id.toLowerCase() === targetIdLower || id.toLowerCase() === target);
}

/**
 * Computes deduplicated real book counts per dynamic category in a single pass.
 * A book assigned to multiple categories counts once in each assigned category,
 * never twice in the same category and never creating duplicate book records.
 */
export function computeDynamicCategoryBookCounts(
  books: Book[],
  categories: Category[],
  options: { publishedOnly?: boolean } = {}
): Record<string, number> {
  const publishedOnly = options.publishedOnly !== false;
  const counts: Record<string, number> = {};
  for (const cat of categories) {
    counts[cat.id] = 0;
  }

  const lookup = buildCategoryLookup(categories);
  const seenBooks = new Set<string>();

  for (const book of books) {
    if (!book) continue;
    if (publishedOnly && book.published !== true) continue;
    const dedupeKey = book.slug ? `slug:${book.slug}` : `id:${book.id}`;
    if (seenBooks.has(dedupeKey)) continue;
    seenBooks.add(dedupeKey);

    const countedForBook = new Set<string>();

    if (Array.isArray(book.categoryIds) && book.categoryIds.length > 0) {
      for (const rawId of book.categoryIds) {
        if (typeof rawId !== 'string') continue;
        const clean = rawId.trim();
        const cat = lookup.byId.get(clean) ?? lookup.bySlug.get(clean.toLowerCase());
        if (cat && !countedForBook.has(cat.id)) {
          countedForBook.add(cat.id);
          counts[cat.id] = (counts[cat.id] ?? 0) + 1;
        }
      }
    } else if (book.category && book.category.trim()) {
      const legacy = book.category.trim();
      const cat =
        lookup.byId.get(legacy) ??
        lookup.bySlug.get(legacy.toLowerCase()) ??
        lookup.byNormName.get(normalizeCategoryName(legacy));
      if (cat && !countedForBook.has(cat.id)) {
        countedForBook.add(cat.id);
        counts[cat.id] = (counts[cat.id] ?? 0) + 1;
      }
    }
  }

  return counts;
}

/** Filters dynamic categories by Bengali/English name or slug. */
export function filterCategoriesByQuery(categories: Category[], query: string): Category[] {
  const q = normalizeCategoryName(query);
  if (!q) return categories;
  return categories.filter(
    (cat) =>
      normalizeCategoryName(cat.name).includes(q) ||
      cat.slug.toLowerCase().includes(q) ||
      cat.id.toLowerCase().includes(q)
  );
}

/** Optional starter templates ONLY for explicit one-click Admin import (never hardcoded for readers). */
export interface StarterCategoryTemplate {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  orderIndex: number;
}

export const STARTER_CATEGORY_TEMPLATES: StarterCategoryTemplate[] = [
  { id: 'programming', name: 'প্রোগ্রামিং', slug: 'programming', icon: 'code', color: '#9333EA', orderIndex: 0 },
  { id: 'web-development', name: 'ওয়েব ডেভেলপমেন্ট', slug: 'web-development', icon: 'monitor-code', color: '#0284C7', orderIndex: 1 },
  { id: 'data-science', name: 'ডেটা সায়েন্স', slug: 'data-science', icon: 'chart', color: '#7C3AED', orderIndex: 2 },
  { id: 'it-software', name: 'আইটি ও সফটওয়্যার', slug: 'it-software', icon: 'layers', color: '#EA580C', orderIndex: 3 },
  { id: 'education-career', name: 'শিক্ষা ও ক্যারিয়ার', slug: 'education-career', icon: 'graduation', color: '#16A34A', orderIndex: 4 },
  { id: 'others', name: 'অন্যান্য বিষয়', slug: 'others', icon: 'book', color: '#DB2777', orderIndex: 5 },
];
