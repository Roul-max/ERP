import React from 'react';
import { cn } from '../../utils/cn';

type SectionHeaderProps = {
  title: string;
  description?: string;
  right?: React.ReactNode;
  className?: string;
};

const SectionHeader: React.FC<SectionHeaderProps> = ({ title, description, right, className }) => (
  <div className={cn('flex items-start justify-between gap-4 mb-4', className)}>
    <div className="min-w-0">
      <h2 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h2>
      {description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>}
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </div>
);

export default SectionHeader;
