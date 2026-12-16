import React, { useState, useEffect, useContext } from 'react';
import { Bell, X, CheckCheck, Inbox } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import client, { API_ORIGIN } from '../api/client';
import { AuthContext } from '../context/AuthContext';
import { cn } from '../utils/cn';

let socket: Socket | null = null;

const NotificationBell: React.FC = () => {
  const { user } = useContext(AuthContext)!;
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const fetchAll = async () => {
    try {
      const res = await client.get('/notifications', { ui: { silent: true } } as any);
      setNotifications(res.data);
    } catch {}
  };

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem('token');
    if (!token) return;

    const base = API_ORIGIN || window.location.origin.replace('5173', '5001');
    socket = io(base, { auth: { token }, transports: ['websocket'] });

    socket.on('notification', (notif: any) => {
      setNotifications(prev => [notif, ...prev]);
      window.dispatchEvent(new CustomEvent('ui-toast', { detail: { type: 'info', message: notif.title } }));
    });

    return () => { socket?.disconnect(); socket = null; };
  }, [user]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (!(e.target as HTMLElement)?.closest('[data-notif-panel]')) setIsOpen(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    window.addEventListener('click', handler);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('click', handler); window.removeEventListener('keydown', esc); };
  }, [isOpen]);

  const markRead = async (id: string) => {
    await client.put(`/notifications/${id}/read`, undefined, { ui: { silent: true } } as any);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div className="relative" data-notif-panel>
      <button
        onClick={() => setIsOpen(v => !v)}
        className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 card shadow-xl z-50 animate-scale-in overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Notifications</p>
              <p className="text-xs text-slate-400">{unread ? `${unread} unread` : 'All caught up'}</p>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
              <X size={15} />
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                <Inbox size={28} className="mb-2 opacity-40" />
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => markRead(n.id)}
                className={cn(
                  'w-full text-left px-4 py-3 flex items-start gap-3 border-b border-slate-100 dark:border-slate-800 last:border-0 transition-colors',
                  !n.read ? 'bg-blue-50/60 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                )}
              >
                <div className={cn('p-1.5 rounded-lg mt-0.5 shrink-0', !n.read ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500')}>
                  <CheckCheck size={13} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-white truncate">{n.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                </div>
                {!n.read && <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
