import { useEffect, type PropsWithChildren } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/core/lib/utils';

interface ModalProps extends PropsWithChildren {
  open: boolean;
  onClose: () => void;
  title: string;
  className?: string;
}

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-md" onClick={onClose} />
      <div
        className={cn(
          'glass-panel-strong relative z-10 w-full max-w-lg max-h-[90dvh] overflow-auto p-5 sm:p-6 rounded-b-none sm:rounded-glass',
          'bg-[rgb(var(--color-bg-elev)/0.96)] border border-primary/20 shadow-glass',
          className,
        )}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="font-display text-lg font-semibold tracking-wide text-text">{title}</h3>
          <button onClick={onClose} className="btn-ghost !p-2" aria-label="Cerrar"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
