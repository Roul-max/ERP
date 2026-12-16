import React from 'react';
import { cn } from '../../utils/cn';

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string;
};

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, hint, error, id, ...props }, ref) => {
    const textareaId = id || React.useId();
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={textareaId} className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className={cn(
            'input min-h-[100px] resize-y py-2.5',
            error ? 'border-red-400 dark:border-red-700 focus:border-red-500' : '',
            className
          )}
          {...props}
        />
        {error
          ? <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
          : hint
          ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
          : null}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
export default Textarea;
