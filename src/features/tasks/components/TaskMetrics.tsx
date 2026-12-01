import { useMemo } from 'react';
import { GlassCard } from '@/core/ui/GlassCard';
import { completionByHour, completionByWeekday, completionRate, computeStreaks } from '@/features/tasks/lib/metrics';
import type { TaskOccurrence } from '@/features/tasks/types';

interface Props { occurrences: Pick<TaskOccurrence, 'task_id' | 'occurrence_date' | 'status' | 'completed_at'>[]; }

export function TaskMetrics({ occurrences }: Props) {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 6);
  const monthAgo = new Date(now); monthAgo.setDate(monthAgo.getDate() - 29);
  const fromWeek = weekAgo.toISOString().slice(0, 10);
  const fromMonth = monthAgo.toISOString().slice(0, 10);

  const day = useMemo(() => completionRate(occurrences, todayStr, todayStr), [occurrences, todayStr]);
  const week = useMemo(() => completionRate(occurrences, fromWeek, todayStr), [occurrences, fromWeek, todayStr]);
  const month = useMemo(() => completionRate(occurrences, fromMonth, todayStr), [occurrences, fromMonth, todayStr]);
  const streaks = useMemo(() => computeStreaks(occurrences), [occurrences]);
  const byWeekday = useMemo(() => completionByWeekday(occurrences), [occurrences]);
  const byHour = useMemo(() => completionByHour(occurrences), [occurrences]);
  const bestHour = byHour.reduce((a, b) => (b.count > a.count ? b : a), byHour[0]!);

  const totals = useMemo(() => {
    const done = occurrences.filter((o) => o.status === 'done').length;
    const pending = occurrences.filter((o) => o.status === 'pending').length;
    const skipped = occurrences.filter((o) => o.status === 'skipped').length;
    return { done, pending, skipped };
  }, [occurrences]);

  // Heatmap last 84 days
  const heat = useMemo(() => {
    const days: { date: string; rate: number; total: number }[] = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      const ds = d.toISOString().slice(0, 10);
      const dayOcc = occurrences.filter((o) => o.occurrence_date === ds);
      const done = dayOcc.filter((o) => o.status === 'done').length;
      days.push({ date: ds, rate: dayOcc.length ? done / dayOcc.length : -1, total: dayOcc.length });
    }
    return days;
  }, [occurrences, now]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <GlassCard className="p-4"><div className="text-xs text-muted">Hoy</div><div className="font-display text-xl text-primary">{day.rate.toFixed(0)}%</div><div className="text-xs text-muted">{day.done}/{day.total}</div></GlassCard>
        <GlassCard className="p-4"><div className="text-xs text-muted">Semana</div><div className="font-display text-xl text-primary">{week.rate.toFixed(0)}%</div><div className="text-xs text-muted">{week.done}/{week.total}</div></GlassCard>
        <GlassCard className="p-4"><div className="text-xs text-muted">Mes</div><div className="font-display text-xl text-primary">{month.rate.toFixed(0)}%</div><div className="text-xs text-muted">{month.done}/{month.total}</div></GlassCard>
        <GlassCard className="p-4"><div className="text-xs text-muted">Racha</div><div className="font-display text-xl text-success">{streaks.current}d</div><div className="text-xs text-muted">Mejor: {streaks.best}d</div></GlassCard>
      </div>

      <GlassCard className="p-4">
        <div className="font-display text-sm tracking-widest text-primary/90 mb-2">COMPLETADAS / PENDIENTES / OMITIDAS</div>
        <div className="flex gap-3 text-sm">
          <span className="text-success">Hechas: {totals.done}</span>
          <span className="text-warning">Pendientes: {totals.pending}</span>
          <span className="text-muted">Omitidas: {totals.skipped}</span>
        </div>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="font-display text-sm tracking-widest text-primary/90 mb-3">MAPA DE CALOR (12 SEMANAS)</div>
        <div className="grid grid-cols-12 gap-1">
          {heat.map((d) => {
            const bg = d.rate < 0 ? 'bg-white/5' : d.rate === 0 ? 'bg-danger/20' : d.rate < 0.5 ? 'bg-primary/20' : d.rate < 1 ? 'bg-primary/45' : 'bg-success/60';
            return <div key={d.date} title={`${d.date}: ${d.total ? Math.round(d.rate * 100) : 0}%`} className={`aspect-square rounded-sm ${bg}`} />;
          })}
        </div>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="font-display text-sm tracking-widest text-primary/90 mb-3">CUMPLIMIENTO POR DÍA</div>
        <div className="space-y-2">
          {byWeekday.map((d) => (
            <div key={d.label} className="flex items-center gap-2 text-sm">
              <span className="w-8 text-muted">{d.label}</span>
              <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-primary to-accent" style={{ width: `${d.rate}%` }} /></div>
              <span className="w-10 text-right text-muted">{d.rate.toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="p-4">
        <div className="font-display text-sm tracking-widest text-primary/90 mb-2">HORA MÁS PRODUCTIVA</div>
        <div className="text-sm text-muted">Completas más tareas alrededor de las <span className="text-primary font-semibold">{String(bestHour.hour).padStart(2, '0')}:00</span> ({bestHour.count} tareas).</div>
      </GlassCard>
    </div>
  );
}
