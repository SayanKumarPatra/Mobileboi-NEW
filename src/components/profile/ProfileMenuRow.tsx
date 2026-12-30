import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface ProfileMenuRowProps {
  label: string;
  description?: string;
  icon: LucideIcon;
  iconColorClass: string;
  iconBgClass?: string;
  labelClassName?: string;
  meta?: ReactNode;
  to?: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  showChevron?: boolean;
  isLast?: boolean;
}

export function ProfileMenuRow({
  label,
  description,
  icon: Icon,
  iconColorClass,
  iconBgClass,
  labelClassName,
  meta,
  to,
  href,
  onClick,
  disabled = false,
  showChevron = false,
  isLast = false,
}: ProfileMenuRowProps) {
  const isInteractive = Boolean((to || href || onClick) && !disabled);
  const outerClass = `flex w-full items-center gap-2.5 px-3 text-left transition-colors duration-150 ease-out ${
    isInteractive
      ? 'cursor-pointer hover:bg-[#0B192C]/[0.03] active:bg-[#0B192C]/[0.06] dark:hover:bg-white/[0.04] dark:active:bg-white/[0.08]'
      : disabled
        ? 'cursor-default'
        : ''
  }`;

  const inner = (
    <>
      <span
        className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] ${
          iconBgClass ?? 'bg-[#F1F5F9] dark:bg-white/10'
        }`}
      >
        <Icon className={`h-[17px] w-[17px] ${iconColorClass}`} strokeWidth={1.9} />
      </span>
      <div
        className={`flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2 py-1 sm:min-h-[45px] ${
          isLast ? '' : 'border-b border-[#EEF2F6] dark:border-[#223552]'
        }`}
      >
        <div className="min-w-0">
          <span
            className={`block truncate text-[14.5px] font-medium leading-[1.3] sm:text-[15px] ${
              labelClassName ?? 'text-[#0F172A] dark:text-white'
            }`}
          >
            {label}
          </span>
          {description && (
            <span className="mt-0.5 block truncate text-[11.5px] leading-[1.3] text-[#64748B] dark:text-[#94A3B8]">
              {description}
            </span>
          )}
        </div>

        {(meta !== undefined && meta !== null) || showChevron ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-[#64748B] tabular-nums sm:text-[13.5px] dark:text-[#94A3B8]">
            {meta}
            {showChevron && (
              <ChevronRight
                className="h-[16px] w-[16px] shrink-0 text-[#334155] dark:text-[#94A3B8]"
                strokeWidth={2}
              />
            )}
          </span>
        ) : null}
      </div>
    </>
  );

  if (to && !disabled) {
    return (
      <Link to={to} className={outerClass}>
        {inner}
      </Link>
    );
  }

  if (href && !disabled) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={outerClass}>
        {inner}
      </a>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} disabled={disabled} className={outerClass}>
        {inner}
      </button>
    );
  }

  return <div className={outerClass}>{inner}</div>;
}
