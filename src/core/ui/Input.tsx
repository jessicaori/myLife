import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/core/lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, className, id, ...props },
  ref,
) {
  const inputId = id ?? props.name;
  return (
    <label className="flex flex-col gap-1.5 text-sm" htmlFor={inputId}>
      {label ? <span className="font-medium text-muted">{label}</span> : null}
      <input ref={ref} id={inputId} className={cn('input-glass', className)} {...props} />
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </label>
  );
});
