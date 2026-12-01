import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '@/core/ui/GlassCard';
import { Button } from '@/core/ui/Button';
import { Input } from '@/core/ui/Input';
import { Select } from '@/core/ui/Select';
import { Modal } from '@/core/ui/Modal';
import { useCreateCategory, useDeleteCategory, useUpdateCategory } from '@/features/finance/hooks/useFinanceData';
import type { Category, CategoryType } from '@/features/finance/types';

const empty = { name: '', color: '#22d3ee', icon: 'circle', type: 'expense' as CategoryType, monthly_budget: '' };

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(empty);
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const del = useDeleteCategory();

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (c: Category) => {
    setEditing(c);
    setForm({ name: c.name, color: c.color, icon: c.icon, type: c.type, monthly_budget: c.monthly_budget?.toString() ?? '' });
    setOpen(true);
  };

  const submit = async () => {
    if (!form.name.trim()) return;
    const payload = {
      name: form.name.trim(),
      color: form.color,
      icon: form.icon || 'circle',
      type: form.type,
      monthly_budget: form.monthly_budget ? Number(form.monthly_budget) : null,
    };
    if (editing) await update.mutateAsync({ id: editing.id, ...payload });
    else await create.mutateAsync(payload);
    setOpen(false);
  };

  return (
    <GlassCard className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm tracking-widest text-primary/90">CATEGORÍAS</h3>
        <Button variant="ghost" className="!px-3 !py-1.5 text-sm" onClick={openNew}><Plus size={16} /> Nueva</Button>
      </div>
      <div className="space-y-2">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center gap-3 rounded-xl border border-border/15 bg-white/5 px-3 py-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium" title={c.name}>{c.name}</div>
              <div className="text-xs text-muted">{c.type === 'expense' ? 'Gasto' : 'Ingreso'}{c.monthly_budget ? ` · Presupuesto Bs ${Number(c.monthly_budget)}` : ''}</div>
            </div>
            <button className="btn-ghost !p-2" title="Editar categoría" aria-label="Editar categoría" onClick={() => openEdit(c)}><Pencil size={15} /></button>
            <button className="btn-ghost !p-2 text-danger" title="Eliminar categoría" aria-label="Eliminar categoría" onClick={() => { if (confirm('¿Eliminar categoría?')) del.mutate(c.id); }}><Trash2 size={15} /></button>
          </div>
        ))}
        {categories.length === 0 && <p className="text-sm text-muted">Sin categorías. Crea una para empezar.</p>}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar categoría' : 'Nueva categoría'}>
        <div className="space-y-3">
          <Input label="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CategoryType })}
            options={[{ value: 'expense', label: 'Gasto' }, { value: 'income', label: 'Ingreso' }]} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Color" type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-11 !p-1" />
            <Input label="Ícono (nombre)" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="circle" />
          </div>
          <Input label="Presupuesto mensual (opcional)" type="number" min="0" step="0.01" value={form.monthly_budget} onChange={(e) => setForm({ ...form, monthly_budget: e.target.value })} />
          <Button className="w-full" onClick={() => void submit()} disabled={create.isPending || update.isPending}>
            {create.isPending || update.isPending ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </Modal>
    </GlassCard>
  );
}
