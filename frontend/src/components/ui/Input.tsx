import React from 'react';
import { cn } from '../../utils/cn';

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
};

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, leftIcon, id, ...props }, ref) => {
    const inputId = id || React.useId();
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{leftIcon}</span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'input',
              leftIcon ? 'pl-9' : '',
              error ? 'border-red-400 dark:border-red-700 focus:border-red-500' : '',
              className
            )}
            {...props}
          />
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
Input.displayName = 'Input';
export default Input;
