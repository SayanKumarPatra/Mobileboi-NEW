import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface ProfileMenuRowProps {
  label: string;
  description?: string;
  icon: LucideIcon;
  iconColorClass: string;
  meta?: ReactNode;
  to?: string;
  onClick?: () => void;
  showChevron?: boolean;
  isLast?: boolean;
}

export function ProfileMenuRow({
  label,
  description,
  icon: Icon,
  iconColorClass,
  meta,
  to,
  onClick,
  showChevron = false,
  isLast = false,
}: ProfileMenuRowProps) {
  const isInteractive = Boolean(to || onClick);
  const outerClass = `flex w-full items-center gap-2.5 px-3 text-left transition-colors duration-150 ease-out ${
    isInteractive
      ? 'hover:bg-[#0B192C]/[0.03] active:bg-[#0B192C]/[0.06] dark:hover:bg-white/[0.04] dark:active:bg-white/[0.08]'
      : ''
  }`;

  const inner = (
    <>
      <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        <Icon className={`h-[18px] w-[18px] ${iconColorClass}`} strokeWidth={1.9} />
      </span>
      <div
        className={`flex min-h-[40px] min-w-0 flex-1 items-center justify-between gap-2 py-1.5 sm:min-h-[42px] sm:py-2 ${
          isLast ? '' : 'border-b border-[#E5E7EB] dark:border-[#24395A]'
        }`}
      >
        <div className="min-w-0">
          <span className="block truncate text-[13.5px] font-medium leading-[1.3] text-[#0B192C] sm:text-[14px] dark:text-white">
            {label}
          </span>
          {description && (
            <span className="mt-0.5 block truncate text-[11.5px] leading-[1.3] text-[#64748B] dark:text-[#94A3B8]">
              {description}
            </span>
          )}
        </div>

        {(meta !== undefined && meta !== null) || showChevron ? (
          <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-[#64748B] tabular-nums sm:text-[12px] dark:text-[#94A3B8]">
            {meta}
            {showChevron && (
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0 text-[#94A3B8] dark:text-[#64748B]"
                strokeWidth={2}
              />
            )}
          </span>
        ) : null}
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={outerClass}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={outerClass}>
        {inner}
      </button>
    );
  }

  return <div className={outerClass}>{inner}</div>;
}
