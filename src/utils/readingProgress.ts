import type { ReadingProgressItem } from '../types/index.ts';
import { toBengaliNumber } from './format.ts';

/**
 * Computes honest reading progress percentage.
 * Uses unique visited pages whenever recorded; falls back to currentPage / totalPages
 * only for legacy saved records created before unique-page tracking existed.
 */
export function getHonestProgressPercent(item: ReadingProgressItem): number {
  const total = Math.max(1, item.totalPages || 1);
  if (typeof item.progressPercent === 'number' && Number.isFinite(item.progressPercent)) {
    return Math.min(100, Math.max(0, Math.round(item.progressPercent)));
  }
  if (Array.isArray(item.visitedPages) && item.visitedPages.length > 0) {
    return Math.min(100, Math.max(0, Math.round((item.visitedPages.length / total) * 100)));
  }
  if (typeof item.uniqueVisitedCount === 'number' && item.uniqueVisitedCount > 0) {
    return Math.min(100, Math.max(0, Math.round((item.uniqueVisitedCount / total) * 100)));
  }
  return Math.min(100, Math.max(0, Math.round((item.currentPage / total) * 100)));
}

/**
 * Formats real active reading duration in Bengali.
 * Returns empty string when duration is 0 or unavailable (never shows fake time).
 */
export function formatReadingDurationBn(seconds?: number): string {
  if (!seconds || seconds <= 0) return '';
  const totalSec = Math.floor(seconds);
  if (totalSec < 60) {
    return `${toBengaliNumber(totalSec)} সেকেন্ড`;
  }
  const mins = Math.floor(totalSec / 60);
  if (mins < 60) {
    return `${toBengaliNumber(mins)} মিনিট`;
  }
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (remMins === 0) {
    return `${toBengaliNumber(hours)} ঘণ্টা`;
  }
  return `${toBengaliNumber(hours)} ঘণ্টা ${toBengaliNumber(remMins)} মিনিট`;
}

/**
 * Deduplicates and merges newly confirmed visited page numbers with existing history.
 */
export function mergeVisitedPages(existing: number[] | undefined, incoming: number[], totalPages: number): number[] {
  const set = new Set<number>();
  for (const p of existing ?? []) {
    if (Number.isInteger(p) && p >= 1 && p <= totalPages) set.add(p);
  }
  for (const p of incoming) {
    if (Number.isInteger(p) && p >= 1 && p <= totalPages) set.add(p);
  }
  return Array.from(set).sort((a, b) => a - b);
}
