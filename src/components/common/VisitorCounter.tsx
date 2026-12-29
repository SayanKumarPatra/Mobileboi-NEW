import { BarChart3 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getCachedTotalVisits,
  recordVisitSession,
  subscribeTotalVisits,
} from '../../services/visitorCounter.ts';
import { toBengaliNumber } from '../../utils/format.ts';

interface VisitorCounterProps {
  tone?: 'default' | 'on-dark';
  layout?: 'inline' | 'stacked' | 'footer-inline';
}

export function VisitorCounter({ tone = 'default', layout = 'inline' }: VisitorCounterProps) {
  const [totalVisits, setTotalVisits] = useState<number | null>(() => getCachedTotalVisits());

  useEffect(() => {
    void recordVisitSession();
    const unsubscribe = subscribeTotalVisits((count) => {
      setTotalVisits(count);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  if (layout === 'footer-inline') {
    const formatted = totalVisits === null ? '—' : toBengaliNumber(totalVisits);
    return (
      <div
        className="inline-flex items-baseline justify-center gap-1.5 whitespace-nowrap leading-none"
        aria-label={totalVisits === null ? 'মোট ভিজিট' : `মোট ভিজিট ${formatted}`}
      >
        <span className="text-[12.5px] font-medium text-[#CBD5E1] sm:text-[13.5px]">
          মোট ভিজিট
        </span>
        <span className="text-[15.5px] font-bold text-white tabular-nums sm:text-[17px]">
          {formatted}
        </span>
      </div>
    );
  }

  if (layout === 'stacked') {
    const formatted = totalVisits === null ? '—' : toBengaliNumber(totalVisits);
    return (
      <div
        className="flex flex-col items-center justify-center text-center"
        aria-label={totalVisits === null ? 'মোট ভিজিট' : `মোট ভিজিট ${formatted}`}
      >
        <BarChart3 className="h-4 w-4 shrink-0 text-white" strokeWidth={2} aria-hidden="true" />
        <span className="mt-0.5 text-[11.5px] leading-[16px] whitespace-nowrap text-[#CBD5E1] min-[360px]:text-[12px]">
          মোট ভিজিট
        </span>
        <span className="mt-0.5 text-[16px] font-bold leading-[20px] text-white tabular-nums min-[390px]:text-[18px]">
          {formatted}
        </span>
      </div>
    );
  }

  if (totalVisits === null) {
    return null;
  }

  const isOnDark = tone === 'on-dark';

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap tabular-nums sm:text-[12.5px] ${
        isOnDark ? 'text-[#DCE7F5]' : 'text-[#475569] dark:text-[#94A3B8]'
      }`}
      aria-label={`মোট ভিজিট ${toBengaliNumber(totalVisits)}`}
    >
      <BarChart3
        className={`h-3.5 w-3.5 shrink-0 ${
          isOnDark ? 'text-white/85' : 'text-[#102447] dark:text-[#C4A46B]'
        }`}
        strokeWidth={2}
        aria-hidden="true"
      />
      <span>মোট ভিজিট: {toBengaliNumber(totalVisits)}</span>
    </span>
  );
}
