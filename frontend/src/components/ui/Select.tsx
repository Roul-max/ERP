import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: string;
  error?: string;
};

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, hint, error, id, children, ...props }, ref) => {
    const selectId = id || React.useId();
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={selectId} className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'input appearance-none pr-9',
              error ? 'border-red-400 dark:border-red-700 focus:border-red-500' : '',
              className
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>
        {error
          ? <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
          : hint
          ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
          : null}
      </div>
    );
  }
);
Select.displayName = 'Select';
export default Select;
