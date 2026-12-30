import type { ReadingProgressItem } from '../types/index.ts';
import { toBengaliNumber } from './format.ts';

/**
 * Computes consistent reading progress percentage.
 * Always reflects the furthest confirmed reading position / total pages so
 * progress updates immediately as the reader turns pages and never drops when
 * briefly flipping back to re-read an earlier page.
 */
export function getHonestProgressPercent(item: ReadingProgressItem): number {
  const total = Math.max(1, item.totalPages || 1);
  if (typeof item.progressPercent === 'number' && Number.isFinite(item.progressPercent)) {
    return Math.min(100, Math.max(0, Math.round(item.progressPercent)));
  }
  const visitedCount = Array.isArray(item.visitedPages)
    ? item.visitedPages.length
    : item.uniqueVisitedCount ?? 0;
  const pageCount = Math.max(visitedCount, item.currentPage || 0);
  return Math.min(100, Math.max(0, Math.round((pageCount / total) * 100)));
}

/**
 * Returns the real count of pages read for a book (capped at totalPages).
 */
export function getPagesReadCount(item: ReadingProgressItem): number {
  const total = Math.max(1, item.totalPages || 1);
  const visitedCount = Array.isArray(item.visitedPages)
    ? item.visitedPages.length
    : item.uniqueVisitedCount ?? 0;
  const current = Math.max(0, item.currentPage || 0);
  return Math.min(total, Math.max(visitedCount, current));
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

export function formatReadingDuration(seconds: number | undefined, language: 'bn' | 'en'): string {
  if (language !== 'en') return formatReadingDurationBn(seconds);
  if (!seconds || seconds <= 0) return '';
  const totalSec = Math.floor(seconds);
  if (totalSec < 60) {
    return `${totalSec} sec`;
  }
  const mins = Math.floor(totalSec / 60);
  if (mins < 60) {
    return `${mins} min`;
  }
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (remMins === 0) {
    return `${hours} hr`;
  }
  return `${hours} hr ${remMins} min`;
}

/**
 * Deduplicates and merges newly confirmed visited page numbers with existing history.
 */
export function mergeVisitedPages(
  existing: number[] | undefined,
  incoming: number[],
  totalPages: number
): number[] {
  const set = new Set<number>();
  for (const p of existing ?? []) {
    if (Number.isInteger(p) && p >= 1 && p <= totalPages) set.add(p);
  }
  for (const p of incoming) {
    if (Number.isInteger(p) && p >= 1 && p <= totalPages) set.add(p);
  }
  return Array.from(set).sort((a, b) => a - b);
}
