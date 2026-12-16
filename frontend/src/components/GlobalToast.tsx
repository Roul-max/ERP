import React, { useEffect } from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useUI } from '../context/UIContext';
import { cn } from '../utils/cn';

const config = {
  success: { icon: CheckCircle2, cls: 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200' },
  info:    { icon: Info,         cls: 'border-blue-200 dark:border-blue-900/50 bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-200' },
  warning: { icon: AlertTriangle,cls: 'border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200' },
  error:   { icon: XCircle,      cls: 'border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200' },
} as const;

const GlobalToast: React.FC = () => {
  const { toast, setToast } = useUI();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast, setToast]);

  if (!toast) return null;

  const { icon: Icon, cls } = config[toast.type];

  return (
    <div className="fixed top-4 right-4 z-[110] w-full max-w-sm">
      <div className={cn('card px-4 py-3 flex items-start gap-3 shadow-lg animate-fade-up', cls)} role="status">
        <Icon size={16} className="shrink-0 mt-0.5" />
        <p className="text-sm font-semibold flex-1">{toast.message}</p>
        <button onClick={() => setToast(null)} className="opacity-60 hover:opacity-100 transition-opacity shrink-0">
          <X size={15} />
        </button>
      </div>
    </div>
  );
};

export default GlobalToast;
