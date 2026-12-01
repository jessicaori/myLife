import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/core/lib/utils';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, className, id, options, ...props },
  ref,
) {
  const inputId = id ?? props.name;
  return (
    <label className="flex flex-col gap-1.5 text-sm" htmlFor={inputId}>
      {label ? <span className="font-medium text-muted">{label}</span> : null}
      <select ref={ref} id={inputId} className={cn('input-glass', className)} {...props}>
        {options.map((o) => <option key={o.value} value={o.value} className="bg-slate-900 text-text">{o.label}</option>)}
      </select>
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </label>
  );
});
