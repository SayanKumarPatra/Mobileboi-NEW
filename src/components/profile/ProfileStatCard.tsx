import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

export type ProfileStatAccent = 'mint' | 'orange' | 'sky' | 'lavender' | 'yellow' | 'pink';

interface ProfileStatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  accent: ProfileStatAccent;
  to?: string;
}

const ACCENT_STYLES: Record<
  ProfileStatAccent,
  {
    surface: string;
    icon: string;
  }
> = {
  mint: {
    surface:
      'border-[#059669]/12 bg-[linear-gradient(135deg,#DCFCE7_0%,#F2FDF6_55%,#FFFFFF_100%)] dark:border-[#34D399]/18 dark:bg-[linear-gradient(135deg,rgba(5,150,105,0.22)_0%,rgba(5,150,105,0.07)_55%,#13223A_100%)]',
    icon: 'text-[#059669] dark:text-[#34D399]',
  },
  orange: {
    surface:
      'border-[#EA9237]/15 bg-[linear-gradient(135deg,#FFF0E0_0%,#FFF8F0_55%,#FFFFFF_100%)] dark:border-[#FDBA74]/18 dark:bg-[linear-gradient(135deg,rgba(234,146,55,0.22)_0%,rgba(234,146,55,0.07)_55%,#13223A_100%)]',
    icon: 'text-[#EA9237] dark:text-[#FDBA74]',
  },
  sky: {
    surface:
      'border-[#2563EB]/12 bg-[linear-gradient(135deg,#E0F2FE_0%,#F2F9FF_55%,#FFFFFF_100%)] dark:border-[#60A5FA]/18 dark:bg-[linear-gradient(135deg,rgba(37,99,235,0.22)_0%,rgba(37,99,235,0.07)_55%,#13223A_100%)]',
    icon: 'text-[#2563EB] dark:text-[#60A5FA]',
  },
  lavender: {
    surface:
      'border-[#7C3AED]/12 bg-[linear-gradient(135deg,#EDE9FE_0%,#F7F5FF_55%,#FFFFFF_100%)] dark:border-[#A78BFA]/18 dark:bg-[linear-gradient(135deg,rgba(124,58,237,0.22)_0%,rgba(124,58,237,0.07)_55%,#13223A_100%)]',
    icon: 'text-[#7C3AED] dark:text-[#A78BFA]',
  },
  yellow: {
    surface:
      'border-[#D97706]/14 bg-[linear-gradient(135deg,#FEF3C7_0%,#FFFBEF_55%,#FFFFFF_100%)] dark:border-[#FCD34D]/18 dark:bg-[linear-gradient(135deg,rgba(217,119,6,0.22)_0%,rgba(217,119,6,0.07)_55%,#13223A_100%)]',
    icon: 'text-[#D97706] dark:text-[#FCD34D]',
  },
  pink: {
    surface:
      'border-[#DB2777]/12 bg-[linear-gradient(135deg,#FCE7F3_0%,#FEF5FA_55%,#FFFFFF_100%)] dark:border-[#F472B6]/18 dark:bg-[linear-gradient(135deg,rgba(219,39,119,0.22)_0%,rgba(219,39,119,0.07)_55%,#13223A_100%)]',
    icon: 'text-[#DB2777] dark:text-[#F472B6]',
  },
};

export function ProfileStatCard({ label, value, icon: Icon, accent, to }: ProfileStatCardProps) {
  const palette = ACCENT_STYLES[accent];
  const baseClass = `flex min-h-[54px] min-w-0 flex-col justify-between rounded-[10px] border px-2 py-1.5 transition-[background-color,border-color,opacity] duration-150 ease-out sm:min-h-[64px] sm:px-2.5 sm:py-2 ${palette.surface}`;

  const content = (
    <>
      <span className="truncate text-[10.5px] font-medium leading-[1.25] tracking-[-0.01em] text-[#334155] min-[380px]:text-[11px] sm:text-[12px] dark:text-[#CBD5E1]">
        {label}
      </span>
      <div className="mt-1 flex items-center gap-1.5">
        <Icon className={`h-[15px] w-[15px] shrink-0 sm:h-[17px] sm:w-[17px] ${palette.icon}`} strokeWidth={2} />
        <p className="truncate text-[18px] font-bold leading-[1.1] tracking-[-0.01em] text-[#0B192C] tabular-nums sm:text-[21px] dark:text-white">
          {value}
        </p>
      </div>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={`${baseClass} hover:opacity-92 active:opacity-85`}
      >
        {content}
      </Link>
    );
  }

  return <div className={baseClass}>{content}</div>;
}
