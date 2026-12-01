import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMonthLabel } from '@/features/finance/lib/calculations';

interface Props {
  monthStart: string;
  onChange: (monthStart: string) => void;
}

export function MonthSelector({ monthStart, onChange }: Props) {
  const shift = (delta: number) => {
    const [ys, ms] = monthStart.split('-');
    const y = Number(ys); const m = Number(ms);
    const d = new Date(y, m - 1 + delta, 1);
    onChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
  };
  return (
    <div className="flex items-center gap-2">
      <button className="btn-ghost !p-2" onClick={() => shift(-1)} aria-label="Mes anterior"><ChevronLeft size={18} /></button>
      <div className="min-w-[10rem] text-center font-display text-sm tracking-wide capitalize text-text">{getMonthLabel(monthStart)}</div>
      <button className="btn-ghost !p-2" onClick={() => shift(1)} aria-label="Mes siguiente"><ChevronRight size={18} /></button>
    </div>
  );
}
