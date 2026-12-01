import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
import { cn } from '@/core/lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, PropsWithChildren {
  variant?: 'primary' | 'ghost';
}

export function Button({ variant = 'primary', className, children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(variant === 'primary' ? 'btn-primary' : 'btn-ghost', className)}
      {...props}
    >
      {children}
    </button>
  );
}
