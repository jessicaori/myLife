import { useEffect } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/core/ui/Modal';
import { Input } from '@/core/ui/Input';
import { Select } from '@/core/ui/Select';
import { Button } from '@/core/ui/Button';
import { useCreateTransaction, useUpdateTransaction } from '@/features/finance/hooks/useFinanceData';
import type { Category, Transaction } from '@/features/finance/types';

const schema = z.object({
  type: z.enum(['expense', 'income']),
  amount: z.coerce.number().positive('Monto debe ser mayor a 0'),
  category_id: z.string().optional(),
  occurred_on: z.string().min(1),
  note: z.string().optional(),
  is_recurring_daily: z.boolean().optional(),
  recurring_daily_amount: z.coerce.number().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  monthStart: string;
  categories: Category[];
  editing?: Transaction | null;
}

export function TransactionForm({ open, onClose, monthStart, categories, editing }: Props) {
  const create = useCreateTransaction(monthStart);
  const update = useUpdateTransaction(monthStart);
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'expense', amount: 0, category_id: '', occurred_on: new Date().toISOString().slice(0, 10), note: '', is_recurring_daily: false, recurring_daily_amount: 0 },
  });
  const type = watch('type');
  const isRecurring = watch('is_recurring_daily');

  useEffect(() => {
    if (editing) {
      reset({
        type: editing.type, amount: Number(editing.amount), category_id: editing.category_id ?? '',
        occurred_on: editing.occurred_on, note: editing.note ?? '',
        is_recurring_daily: editing.is_recurring_daily, recurring_daily_amount: Number(editing.recurring_daily_amount ?? 0),
      });
    } else {
      reset({ type: 'expense', amount: 0, category_id: '', occurred_on: new Date().toISOString().slice(0, 10), note: '', is_recurring_daily: false, recurring_daily_amount: 0 });
    }
  }, [editing, open, reset]);

  const filteredCats = categories.filter((c) => c.type === type);

  const onSubmit = async (v: FormValues) => {
    const payload = {
      type: v.type,
      amount: v.amount,
      category_id: v.category_id || null,
      occurred_on: v.occurred_on,
      occurred_at: new Date(`${v.occurred_on}T12:00:00`).toISOString(),
      note: v.note?.trim() || null,
      is_recurring_daily: !!v.is_recurring_daily && v.type === 'expense',
      recurring_daily_amount: v.is_recurring_daily && v.type === 'expense' ? Number(v.recurring_daily_amount || v.amount) : null,
    };
    if (editing) await update.mutateAsync({ id: editing.id, ...payload });
    else await create.mutateAsync(payload);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar movimiento' : 'Nuevo movimiento'}>
      <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
        <Select label="Tipo" {...register('type')} options={[{ value: 'expense', label: 'Gasto' }, { value: 'income', label: 'Ingreso' }]} />
        <Input label="Monto (Bs)" type="number" step="0.01" min="0" error={errors.amount?.message} {...register('amount')} />
        <Select label="Categoría" {...register('category_id')} options={[{ value: '', label: 'Sin categoría' }, ...filteredCats.map((c) => ({ value: c.id, label: c.name }))]} />
        <Input label="Fecha" type="date" error={errors.occurred_on?.message} {...register('occurred_on')} />
        <Input label="Nota" {...register('note')} placeholder="Opcional" />
        {type === 'expense' && (
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" {...register('is_recurring_daily')} className="accent-cyan-400" />
            Gasto diario recurrente (ej. almuerzo)
          </label>
        )}
        {type === 'expense' && isRecurring && (
          <Input label="Monto diario recurrente (Bs)" type="number" step="0.01" min="0" {...register('recurring_daily_amount')} />
        )}
        <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? 'Guardando...' : 'Guardar'}</Button>
      </form>
    </Modal>
  );
}
