import {
  BookOpen,
  BarChart3,
  Briefcase,
  Code2,
  Cpu,
  Database,
  Feather,
  FlaskConical,
  Folder,
  Globe,
  GraduationCap,
  Heart,
  Landmark,
  Layers,
  Lightbulb,
  Music,
  Palette,
  Shield,
  Sparkles,
  Terminal,
  type LucideIcon,
} from 'lucide-react';

/** Crisp Monitor-with-Code icon matching the existing Homepage Web Development shortcut. */
function MonitorCodeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="3.5" width="19" height="13" rx="2.2" />
      <path d="M8.5 20.5h7" />
      <path d="M12 16.5v4" />
      <path d="M10.1 8.1L8.3 10l1.8 1.9" />
      <path d="M13.9 8.1L15.7 10l-1.8 1.9" />
    </svg>
  );
}

export interface CategoryIconOption {
  key: string;
  label: string;
  component: LucideIcon | typeof MonitorCodeIcon;
}

export const CATEGORY_ICON_OPTIONS: CategoryIconOption[] = [
  { key: 'code', label: 'কোডিং', component: Code2 },
  { key: 'monitor-code', label: 'ওয়েব', component: MonitorCodeIcon },
  { key: 'chart', label: 'ডেটা', component: BarChart3 },
  { key: 'layers', label: 'সফটওয়্যার', component: Layers },
  { key: 'graduation', label: 'শিক্ষা', component: GraduationCap },
  { key: 'book', label: 'বই', component: BookOpen },
  { key: 'terminal', label: 'টার্মিনাল', component: Terminal },
  { key: 'cpu', label: 'প্রযুক্তি', component: Cpu },
  { key: 'database', label: 'ডেটাবেস', component: Database },
  { key: 'globe', label: 'বিশ্ব', component: Globe },
  { key: 'briefcase', label: 'ক্যারিয়ার', component: Briefcase },
  { key: 'shield', label: 'নিরাপত্তা', component: Shield },
  { key: 'flask', label: 'বিজ্ঞান', component: FlaskConical },
  { key: 'feather', label: 'সাহিত্য', component: Feather },
  { key: 'landmark', label: 'ইতিহাস', component: Landmark },
  { key: 'palette', label: 'শিল্পকলা', component: Palette },
  { key: 'music', label: 'সংগীত', component: Music },
  { key: 'lightbulb', label: 'চিন্তা', component: Lightbulb },
  { key: 'heart', label: 'স্বাস্থ্য', component: Heart },
  { key: 'sparkles', label: 'জনপ্রিয়', component: Sparkles },
  { key: 'folder', label: 'অন্যান্য', component: Folder },
];

const ICON_MAP = new Map(CATEGORY_ICON_OPTIONS.map((item) => [item.key, item.component]));

export const CATEGORY_COLOR_OPTIONS = [
  { hex: '#9333EA', label: 'বেগুনি' },
  { hex: '#0284C7', label: 'নীল' },
  { hex: '#7C3AED', label: 'ইন্ডিগো' },
  { hex: '#EA580C', label: 'কমলা' },
  { hex: '#16A34A', label: 'সবুজ' },
  { hex: '#DB2777', label: 'গোলাপি' },
  { hex: '#0D9488', label: 'টিল' },
  { hex: '#102447', label: 'নেভি' },
  { hex: '#B45309', label: 'অ্যাম্বার' },
  { hex: '#DC2626', label: 'লাল' },
] as const;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function normalizeCategoryColor(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : '#102447';
}

export function getCategorySoftBg(hex?: string, alpha = 0.14): string {
  const safe = normalizeCategoryColor(hex);
  const r = Number.parseInt(safe.slice(1, 3), 16);
  const g = Number.parseInt(safe.slice(3, 5), 16);
  const b = Number.parseInt(safe.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function renderCategoryIcon(iconKey?: string, className = 'h-5 w-5') {
  const Component = (iconKey && ICON_MAP.get(iconKey.trim())) || BookOpen;
  return <Component className={className} strokeWidth={2} aria-hidden="true" />;
}
