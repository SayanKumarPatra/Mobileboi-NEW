import { useState } from 'react';

interface LiquidTabOption<T extends string> {
  value: T;
  label: string;
}

interface LiquidTabsProps<T extends string> {
  options: LiquidTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function LiquidTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: LiquidTabsProps<T>) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activeIndex = Math.max(
    0,
    options.findIndex((item) => item.value === value)
  );
  const count = options.length;
  const widthPercent = count > 0 ? 100 / count : 100;

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="relative inline-flex w-full items-center rounded-[14px] border border-[#E2E8F0] bg-[#EEF2F6] p-1 dark:border-[#24395A] dark:bg-[#0B1526]"
      onMouseLeave={() => setHoveredIdx(null)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-[10px] bg-[#112440] shadow-[0_2px_6px_rgba(17,36,64,0.18)] transition-transform duration-[220ms] ease-in-out"
        style={{
          width: `calc(${widthPercent}% - ${8 / count}px)`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />

      {options.map((option, idx) => {
        const isActive = option.value === value;
        const isHovered = hoveredIdx === idx && !isActive;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            onMouseEnter={() => setHoveredIdx(idx)}
            className={`relative z-10 flex min-h-[40px] flex-1 items-center justify-center rounded-[10px] px-2 py-1.5 text-[13px] font-medium leading-[1.35] whitespace-nowrap transition-colors duration-200 sm:px-3 sm:text-[13.5px] ${
              isActive
                ? 'font-semibold text-white'
                : isHovered
                  ? 'text-[#101828] dark:text-white'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
