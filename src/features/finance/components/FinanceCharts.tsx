import { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { GlassCard } from '@/core/ui/GlassCard';
import { formatBs } from '@/core/lib/format';
import type { Transaction } from '@/features/finance/types';

export function FinanceCharts({ transactions }: { transactions: Transaction[] }) {
  const byCategory = useMemo(() => {
    const map = new Map<string, { name: string; value: number; color: string }>();
    for (const t of transactions.filter((t) => t.type === 'expense')) {
      const key = t.category_id ?? 'none';
      const prev = map.get(key);
      const color = t.category?.color ?? '#94a3b8';
      const name = t.category?.name ?? 'Sin categoría';
      map.set(key, { name, value: (prev?.value ?? 0) + Number(t.amount), color });
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [transactions]);

  const daily = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of transactions.filter((t) => t.type === 'expense')) {
      map.set(t.occurred_on, (map.get(t.occurred_on) ?? 0) + Number(t.amount));
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([date, amount]) => ({ date: date.slice(8, 10), amount }));
  }, [transactions]);

  return (
    <div className="grid gap-4">
      <GlassCard className="p-5">
        <h3 className="font-display text-sm tracking-widest text-primary/90 mb-3">GASTOS POR CATEGORÍA</h3>
        {byCategory.length === 0 ? <p className="text-sm text-muted">Sin datos de gastos este mes.</p> : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {byCategory.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatBs(Number(v))} contentStyle={{ background: '#0b1020', border: '1px solid rgba(34,211,238,0.3)', borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="mt-2 space-y-1">
          {byCategory.slice(0, 5).map((c) => (
            <div key={c.name} className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
              <span className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} /><span className="truncate">{c.name}</span></span>
              <span className="shrink-0 text-muted tabular-nums">{formatBs(c.value)}</span>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <h3 className="font-display text-sm tracking-widest text-primary/90 mb-3">TENDENCIA DIARIA (GASTOS)</h3>
        {daily.length === 0 ? <p className="text-sm text-muted">Sin datos aún.</p> : (
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily}>
                <CartesianGrid stroke="rgba(125,211,252,0.1)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 10 }} interval="preserveStartEnd" minTickGap={24} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} width={40} />
                <Tooltip formatter={(v: number) => formatBs(Number(v))} contentStyle={{ background: '#0b1020', border: '1px solid rgba(34,211,238,0.3)', borderRadius: 12 }} />
                <Line type="monotone" dataKey="amount" stroke="#22d3ee" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
