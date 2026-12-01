import { cn } from '@/core/lib/utils';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

export function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl px-1 py-1 text-left"
    >
      <div className="min-w-0">
        <div className="font-medium text-text">{label}</div>
        {description ? <div className="text-sm text-muted">{description}</div> : null}
      </div>
      <span
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition',
          checked
            ? 'border-primary/50 bg-primary/30 shadow-glow'
            : 'border-border/30 bg-white/10',
        )}
      >
        <span
          className={cn(
            'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-6 bg-cyan-200' : 'translate-x-1 bg-slate-200',
          )}
        />
      </span>
    </button>
  );
}
