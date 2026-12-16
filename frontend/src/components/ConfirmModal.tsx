import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from './ui/Button';
import Modal from './ui/Modal';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen, onClose, onConfirm, title, message,
  confirmText = 'Confirm', cancelText = 'Cancel', isDestructive = false,
}) => (
  <Modal open={isOpen} onClose={onClose} title={title} size="sm">
    <div className="flex items-start gap-3 mb-5">
      <div className={`p-2 rounded-xl shrink-0 ${isDestructive ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400' : 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'}`}>
        <AlertTriangle size={18} />
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{message}</p>
    </div>
    <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
      <Button variant="secondary" size="sm" onClick={onClose}>{cancelText}</Button>
      <Button variant={isDestructive ? 'destructive' : 'primary'} size="sm" onClick={() => { onConfirm(); onClose(); }}>
        {confirmText}
      </Button>
    </div>
  </Modal>
);

export default ConfirmModal;
