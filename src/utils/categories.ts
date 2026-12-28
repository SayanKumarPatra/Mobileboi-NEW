import type { Book } from '../types/index.ts';

export type SubjectCategoryId =
  | 'programming'
  | 'web-development'
  | 'data-science'
  | 'it-software'
  | 'education-career'
  | 'others';

export interface SubjectCategoryDef {
  id: SubjectCategoryId;
  label: string;
  accentColor: string;
  iconBgColor: string;
  darkIconBgColor: string;
  /** Keywords used when searching categories on the Categories page (Bengali + English). */
  searchKeywords: string[];
  /** Keywords used to match explicit book.category values. */
  explicitAliases: string[];
}

export const SUBJECT_CATEGORY_DEFS: SubjectCategoryDef[] = [
  {
    id: 'programming',
    label: 'প্রোগ্রামিং',
    accentColor: '#9333EA',
    iconBgColor: '#F3E8FF',
    darkIconBgColor: 'rgba(147, 51, 234, 0.2)',
    searchKeywords: [
      'প্রোগ্রামিং',
      'প্রোগ্রাম',
      'কোডিং',
      'programming',
      'coding',
      'code',
      'python',
      'পাইথন',
      'javascript',
      'জাভাস্ক্রিপ্ট',
      'java',
      'জাভা',
      'c++',
      'c language',
      'লেট আস সি',
      'algorithm',
      'অ্যালগরিদম',
      'data structure',
    ],
    explicitAliases: ['programming', 'প্রোগ্রামিং', 'coding', 'কোডিং'],
  },
  {
    id: 'web-development',
    label: 'ওয়েব ডেভেলপমেন্ট',
    accentColor: '#0284C7',
    iconBgColor: '#E0F2FE',
    darkIconBgColor: 'rgba(2, 132, 199, 0.2)',
    searchKeywords: [
      'ওয়েব ডেভেলপমেন্ট',
      'ওয়েব ডেভেলপমেন্ট',
      'ওয়েব',
      'ওয়েব',
      'web development',
      'web',
      'html',
      'css',
      'php',
      'mysql',
      'react',
      'node',
      'frontend',
      'backend',
      'website',
      'ওয়েবসাইট',
      'ওয়েবসাইট',
      'পি.এইচ.পি',
      'মাই এস.কিউ.এল',
    ],
    explicitAliases: [
      'web-development',
      'web development',
      'ওয়েব ডেভেলপমেন্ট',
      'ওয়েব ডেভেলপমেন্ট',
      'web',
    ],
  },
  {
    id: 'data-science',
    label: 'ডেটা সায়েন্স',
    accentColor: '#7C3AED',
    iconBgColor: '#EDE9FE',
    darkIconBgColor: 'rgba(124, 58, 237, 0.2)',
    searchKeywords: [
      'ডেটা সায়েন্স',
      'ডেটা সায়েন্স',
      'ডেটা',
      'ডাটা',
      'data science',
      'data',
      'machine learning',
      'মেশিন লার্নিং',
      'artificial intelligence',
      'কৃত্রিম বুদ্ধিমত্তা',
      'ai',
      'ml',
      'analytics',
      'statistics',
      'পরিসংখ্যান',
      'deep learning',
    ],
    explicitAliases: [
      'data-science',
      'data science',
      'ডেটা সায়েন্স',
      'ডেটা সায়েন্স',
      'ডাটা সায়েন্স',
    ],
  },
  {
    id: 'it-software',
    label: 'আইটি ও সফটওয়্যার',
    accentColor: '#EA580C',
    iconBgColor: '#FFF1E6',
    darkIconBgColor: 'rgba(234, 88, 12, 0.2)',
    searchKeywords: [
      'আইটি ও সফটওয়্যার',
      'আইটি ও সফটওয়্যার',
      'আইটি',
      'সফটওয়্যার',
      'সফটওয়্যার',
      'প্রযুক্তি',
      'it',
      'software',
      'tech',
      'technology',
      'git',
      'github',
      'গিট',
      'গিটহাব',
      'linux',
      'windows',
      'network',
      'cyber',
      'security',
      'cloud',
      'devops',
      'ভার্সন কন্ট্রোল',
      'version control',
      'computer',
      'কম্পিউটার',
    ],
    explicitAliases: [
      'it-software',
      'it & software',
      'it',
      'software',
      'আইটি ও সফটওয়্যার',
      'আইটি ও সফটওয়্যার',
      'আইটি',
    ],
  },
  {
    id: 'education-career',
    label: 'শিক্ষা ও ক্যারিয়ার',
    accentColor: '#16A34A',
    iconBgColor: '#DCFCE7',
    darkIconBgColor: 'rgba(22, 163, 74, 0.2)',
    searchKeywords: [
      'শিক্ষা ও ক্যারিয়ার',
      'শিক্ষা ও ক্যারিয়ার',
      'শিক্ষা',
      'ক্যারিয়ার',
      'ক্যারিয়ার',
      'দক্ষতা',
      'ইংরেজি',
      'english',
      'spoken english',
      'communication',
      'কমিউনিকেশন',
      'career',
      'education',
      'study',
      'job',
      'interview',
      'চাকরি',
      'আত্মউন্নয়ন',
      'আত্মউন্নয়ন',
      'self help',
      'motivation',
      'ব্যক্তিত্ব',
      'পড়াশোনা',
      'পরীক্ষা',
      'স্কিল',
      'skill',
      'speaking',
      'যোগাযোগ দক্ষতা',
      'আর্থিক শিক্ষা',
    ],
    explicitAliases: [
      'education-career',
      'education & career',
      'education',
      'career',
      'শিক্ষা ও ক্যারিয়ার',
      'শিক্ষা ও ক্যারিয়ার',
      'শিক্ষা',
    ],
  },
  {
    id: 'others',
    label: 'অন্যান্য বিষয়',
    accentColor: '#DB2777',
    iconBgColor: '#FCE7F3',
    darkIconBgColor: 'rgba(219, 39, 119, 0.2)',
    searchKeywords: [
      'অন্যান্য বিষয়',
      'অন্যান্য বিষয়',
      'অন্যান্য',
      'other',
      'others',
      'general',
      'সাইকোলজি',
      'psychology',
      'মনস্তত্ত্ব',
      'স্বাস্থ্য',
      'health',
      'অর্থনীতি',
      'money',
      'উপন্যাস',
      'গল্প',
      'সাহিত্য',
      'ইতিহাস',
      'ধর্ম',
      'জীবনী',
    ],
    explicitAliases: ['others', 'other', 'অন্যান্য বিষয়', 'অন্যান্য বিষয়', 'অন্যান্য'],
  },
];

export function getSubjectCategoryById(id: string | null | undefined): SubjectCategoryDef | null {
  if (!id) return null;
  const norm = id.trim().toLowerCase();
  return (
    SUBJECT_CATEGORY_DEFS.find(
      (cat) =>
        cat.id === norm ||
        cat.explicitAliases.some((alias) => alias.toLowerCase() === norm)
    ) ?? null
  );
}

const WEB_PATTERNS = [
  'ওয়েব ডেভেলপমেন্ট',
  'ওয়েব ডেভেলপমেন্ট',
  'web development',
  'dynamic website',
  'website',
  'ওয়েবসাইট',
  'ওয়েবসাইট',
  'html',
  'css',
  'php',
  'পি.এইচ.পি',
  'mysql',
  'মাই এস.কিউ.এল',
  'মাইএসকিউএল',
  'react',
  'next.js',
  'node.js',
  'frontend',
  'backend',
  'full stack',
  'fullstack',
  'wordpress',
  'ওয়েব',
  'ওয়েব',
];

const DATA_SCIENCE_PATTERNS = [
  'ডেটা সায়েন্স',
  'ডেটা সায়েন্স',
  'ডাটা সায়েন্স',
  'ডাটা সায়েন্স',
  'data science',
  'machine learning',
  'মেশিন লার্নিং',
  'deep learning',
  'ডিপ লার্নিং',
  'artificial intelligence',
  'কৃত্রিম বুদ্ধিমত্তা',
  'data analysis',
  'data analytics',
  'pandas',
  'numpy',
  'statistics',
  'পরিসংখ্যান',
];

const PROGRAMMING_PATTERNS = [
  'প্রোগ্রামিং',
  'programming',
  'সি প্রোগ্রামিং',
  'লেট আস সি',
  'let us c',
  'python',
  'পাইথন',
  'javascript',
  'জাভাস্ক্রিপ্ট',
  'typescript',
  'c++',
  'java ',
  'জাভা',
  'কোডিং',
  'coding',
  'অ্যালগরিদম',
  'algorithm',
  'data structure',
  'ডেটা স্ট্রাকচার',
];

const IT_SOFTWARE_PATTERNS = [
  'আইটি ও সফটওয়্যার',
  'আইটি ও সফটওয়্যার',
  'গিট ও গিটহাব',
  'গিটহাব',
  'github',
  'git ',
  'ভার্সন কন্ট্রোল',
  'version control',
  'প্রযুক্তিবিষয়ক',
  'প্রযুক্তিবিষয়ক',
  'প্রযুক্তি',
  'সফটওয়্যার',
  'সফটওয়্যার',
  'software',
  'linux',
  'লিনাক্স',
  'সাইবার নিরাপত্তা',
  'cybersecurity',
  'networking',
  'নেটওয়ার্কিং',
  'কম্পিউটার',
  'devops',
  'cloud computing',
];

const EDUCATION_CAREER_PATTERNS = [
  'ইংরেজিতে কথা বলা',
  'ইংরেজি ভাষা',
  'spoken english',
  'english speaking',
  'কমিউনিকেশন হ্যাকস',
  'যোগাযোগ দক্ষতা',
  'communication',
  'লোকে কী বলবে',
  'আত্মউন্নয়ন',
  'আত্মউন্নয়ন',
  'ক্যারিয়ার',
  'ক্যারিয়ার',
  'career',
  'চাকরি',
  'বিসিএস',
  'bcs',
  'আইইএলটিএস',
  'ielts',
  'interview',
  'ইন্টারভিউ',
  'পড়াশোনা',
  'পড়াশোনা',
  'শিক্ষামূলক',
  'দক্ষতা',
  'ব্যক্তিত্ব উন্নয়ন',
  'productivity',
  'study',
  'skill',
];

function includesAny(text: string, patterns: string[]): boolean {
  for (const p of patterns) {
    if (text.includes(p)) return true;
  }
  return false;
}

/**
 * Classifies a published Book into a single primary subject category so each book
 * is counted at most once across the category list.
 *
 * 1. If the database record has an explicit `category` field, that always wins.
 * 2. Otherwise, falls back deterministically to title/description metadata matching
 *    (zero hardcoded counts, automatically updates as books are added/edited/deleted).
 */
export function classifyBookCategory(book: Book): SubjectCategoryId {
  const explicit = (book.category ?? '').trim().toLowerCase();
  if (explicit) {
    const matched = getSubjectCategoryById(explicit);
    if (matched) return matched.id;
  }

  const haystack = `${book.title ?? ''} ${book.description ?? ''}`
    .toLowerCase()
    .replace(/নিউরো[- ]?লিঙ্গুইস্টিক প্রোগ্রামিং|neuro[- ]?linguistic programming/gi, '');
  if (!haystack.trim()) return 'others';

  if (includesAny(haystack, WEB_PATTERNS)) return 'web-development';
  if (includesAny(haystack, DATA_SCIENCE_PATTERNS)) return 'data-science';
  if (includesAny(haystack, PROGRAMMING_PATTERNS)) return 'programming';
  if (includesAny(haystack, IT_SOFTWARE_PATTERNS)) return 'it-software';
  if (includesAny(haystack, EDUCATION_CAREER_PATTERNS)) return 'education-career';
  return 'others';
}

/**
 * Computes deduplicated real counts per category using only published books.
 */
export function computeCategoryBookCounts(books: Book[]): Record<SubjectCategoryId, number> {
  const counts: Record<SubjectCategoryId, number> = {
    programming: 0,
    'web-development': 0,
    'data-science': 0,
    'it-software': 0,
    'education-career': 0,
    others: 0,
  };

  const seen = new Set<string>();
  for (const book of books) {
    if (!book || book.published !== true) continue;
    const dedupeKey = book.slug ? `slug:${book.slug}` : `id:${book.id}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const categoryId = classifyBookCategory(book);
    counts[categoryId] += 1;
  }

  return counts;
}

/**
 * Filters the 6 official subject categories using bilingual Bengali & English search.
 */
export function filterSubjectCategories(query: string): SubjectCategoryDef[] {
  const q = query.trim().toLowerCase();
  if (!q) return SUBJECT_CATEGORY_DEFS;

  return SUBJECT_CATEGORY_DEFS.filter(
    (cat) =>
      cat.label.toLowerCase().includes(q) ||
      cat.searchKeywords.some((kw) => kw.toLowerCase().includes(q))
  );
}
