import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#7565F6]/40 bg-[#7565F6]/15 text-[#A5B4FC]',
        cyan: 'border-[#22D3EE]/40 bg-[#22D3EE]/12 text-[#22D3EE]',
        emerald: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
        amber: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
        rose: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
        slate: 'border-slate-600/50 bg-slate-800/60 text-slate-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
