import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { Button } from '@/core/ui/Button';
import { Input } from '@/core/ui/Input';
import { Select } from '@/core/ui/Select';
import { formatBs } from '@/core/lib/format';
import { formatDate } from '@/core/lib/date';
import type { Category, Transaction, TransactionType } from '@/features/finance/types';
import { useDeleteTransaction } from '@/features/finance/hooks/useFinanceData';

interface Props {
  monthStart: string;
  transactions: Transaction[];
  categories: Category[];
  onNew: () => void;
  onEdit: (tx: Transaction) => void;
}

export function TransactionsTable({ monthStart, transactions, categories, onNew, onEdit }: Props) {
  const del = useDeleteTransaction(monthStart);
  const [q, setQ] = useState('');
  const [type, setType] = useState<'all' | 'expense' | 'income'>('all');
  const [cat, setCat] = useState('');

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (type !== 'all' && t.type !== type) return false;
      if (cat && t.category_id !== cat) return false;
      if (q) {
        const hay = `${t.note ?? ''} ${t.category?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [transactions, type, cat, q]);

  const totalIncome = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-sm tracking-widest text-primary/90">MOVIMIENTOS</h3>
        <Button variant="ghost" className="!px-3 !py-1.5 text-sm" onClick={onNew}><Plus size={16} /> Nuevo</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <Input placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Select value={type} onChange={(e) => setType(e.target.value as TransactionType | 'all')} options={[{ value: 'all', label: 'Todos' }, { value: 'expense', label: 'Gastos' }, { value: 'income', label: 'Ingresos' }]} />
        <Select value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: '', label: 'Todas las categorías' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
      </div>

      <div className="space-y-2">
        {filtered.map((t) => (
          <div key={t.id} className="flex items-center gap-3 rounded-xl border border-border/15 bg-white/5 px-3 py-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="min-w-0 truncate text-sm font-medium" title={t.category?.name ?? undefined}>{t.category?.name ?? (t.type === 'income' ? 'Ingreso' : 'Gasto')}</span>
                {t.is_recurring_daily && <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] text-primary">diario</span>}
              </div>
              <div className="text-xs text-muted truncate">{formatDate(t.occurred_on)}{t.note ? ` · ${t.note}` : ''}</div>
            </div>
            <div className={`shrink-0 font-display font-semibold tabular-nums ${t.type === 'income' ? 'text-success' : 'text-danger'}`}>
              {t.type === 'income' ? '+' : '-'}{formatBs(Number(t.amount))}
            </div>
            <button className="btn-ghost !p-2" title="Editar movimiento" aria-label="Editar movimiento" onClick={() => onEdit(t)}><Pencil size={15} /></button>
            <button className="btn-ghost !p-2 text-danger" title="Eliminar movimiento" aria-label="Eliminar movimiento" onClick={() => { if (confirm('¿Eliminar movimiento?')) del.mutate(t.id); }}><Trash2 size={15} /></button>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-sm text-muted">No hay movimientos para este filtro.</p>}
      </div>

      <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 border-t border-border/15 pt-3 text-sm">
        <span className="text-muted">Totales filtrados</span>
        <span className="shrink-0 tabular-nums"><span className="text-success">+{formatBs(totalIncome)}</span> <span className="text-muted">/</span> <span className="text-danger">-{formatBs(totalExpense)}</span></span>
      </div>
    </GlassCard>
  );
}
