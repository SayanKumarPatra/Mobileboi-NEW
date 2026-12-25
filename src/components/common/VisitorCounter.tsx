import { Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { recordVisitSession, subscribeTotalVisits } from '../../services/visitorCounter.ts';
import { toBengaliNumber } from '../../utils/format.ts';

export function VisitorCounter() {
  const [totalVisits, setTotalVisits] = useState<number | null>(null);

  useEffect(() => {
    void recordVisitSession();
    const unsubscribe = subscribeTotalVisits((count) => {
      setTotalVisits(count);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  if (totalVisits === null) {
    return null;
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap text-[#475569] tabular-nums dark:text-[#94A3B8]"
      aria-label={`মোট ভিজিট ${toBengaliNumber(totalVisits)}`}
    >
      <Users className="h-3.5 w-3.5 shrink-0 text-[#102447] dark:text-[#C4A46B]" strokeWidth={2} />
      <span>মোট ভিজিট: {toBengaliNumber(totalVisits)}</span>
    </span>
  );
}
