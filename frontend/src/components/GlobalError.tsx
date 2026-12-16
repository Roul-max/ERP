import React, { useEffect } from 'react';
import { useUI } from '../context/UIContext';
import { X, AlertCircle } from 'lucide-react';

const GlobalError: React.FC = () => {
  const { error, setError } = useUI();

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 5000);
    return () => clearTimeout(t);
  }, [error, setError]);

  if (!error) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-full max-w-sm px-4">
      <div className="card border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-4 py-3 flex items-start gap-3 shadow-lg animate-fade-up">
        <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
        <p className="text-sm font-medium text-red-800 dark:text-red-200 flex-1">{error}</p>
        <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600 transition-colors shrink-0">
          <X size={15} />
        </button>
      </div>
    </div>
  );
};

export default GlobalError;
