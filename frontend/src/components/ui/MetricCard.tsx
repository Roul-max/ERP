import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';

type MetricCardProps = {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  accent?: string;
  iconBg?: string;
  hint?: string;
  loading?: boolean;
  className?: string;
};

const MetricCard: React.FC<MetricCardProps> = ({
  label, value, icon: Icon, accent = 'text-blue-600 dark:text-blue-400',
  iconBg = 'bg-blue-50 dark:bg-blue-950/40', hint, loading, className,
}) => (
  <div className={cn('card p-5 flex items-start gap-4 card-hover', className)}>
    <div className={cn('p-2.5 rounded-xl shrink-0', iconBg)}>
      <Icon size={20} className={accent} />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide truncate">
        {label}
      </p>
      <div className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {loading
          ? <div className="h-7 w-24 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
          : value
        }
      </div>
      {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  </div>
);

export default MetricCard;
