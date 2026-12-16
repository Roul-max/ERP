import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'badge-green',
  UPDATE: 'badge-blue',
  DELETE: 'badge-red',
};

const AuditLog: React.FC = () => {
  const [logs, setLogs]         = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [page, setPage]         = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal]       = useState(0);
  const [tableFilter, setTableFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = async (p = page) => {
    setLoading(true);
    try {
      const params: any = { page: p, limit: 20 };
      if (tableFilter)  params.table  = tableFilter;
      if (actionFilter) params.action = actionFilter;
      const res = await client.get('/audit', { params });
      setLogs(res.data.logs || []);
      setTotalPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(1); setPage(1); }, [tableFilter, actionFilter]);

  const TABLES = ['students','courses','staff','exams','fees','books','hostel_rooms','timetable','batches','documents','notifications','institution_settings','enrollments'];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="Track every create, update, and delete action across the system."
      />

      <Card className="p-6">
        <div className="flex flex-wrap gap-3 mb-6">
          <select value={tableFilter} onChange={e => setTableFilter(e.target.value)} className="input w-48">
            <option value="">All tables</option>
            {TABLES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={actionFilter} onChange={e => setActionFilter(e.target.value)} className="input w-40">
            <option value="">All actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
          </select>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th className="table-th">Time</th>
                <th className="table-th">User</th>
                <th className="table-th">Action</th>
                <th className="table-th">Table</th>
                <th className="table-th">Record ID</th>
                <th className="table-th">IP</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="table-td"><Skeleton className="h-4" /></td>
                    ))}
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-td py-10 text-center text-slate-400">
                    No audit logs found.
                  </td>
                </tr>
              ) : logs.map((log: any) => (
                <tr key={log.id}>
                  <td className="table-td text-xs text-slate-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('en-IN')}
                  </td>
                  <td className="table-td">
                    {log.user ? (
                      <>
                        <p className="text-sm font-medium text-slate-800 dark:text-white">{log.user.name}</p>
                        <p className="text-xs text-slate-400">{log.user.role}</p>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">System</span>
                    )}
                  </td>
                  <td className="table-td">
                    <span className={ACTION_COLORS[log.action] || 'badge-slate'}>{log.action}</span>
                  </td>
                  <td className="table-td">
                    <span className="badge-slate font-mono text-xs">{log.table_name}</span>
                  </td>
                  <td className="table-td">
                    <span className="text-xs font-mono text-slate-500 truncate max-w-[120px] block">
                      {log.record_id || '—'}
                    </span>
                  </td>
                  <td className="table-td text-xs text-slate-400">{log.ip_address || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 mt-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Page <span className="font-semibold text-slate-700 dark:text-slate-300">{page}</span> of{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{totalPages}</span> · {total} records
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => { const p = Math.max(1, page - 1); setPage(p); fetchLogs(p); }} disabled={page === 1}>
              <ChevronLeft size={14} /> Prev
            </Button>
            <Button variant="secondary" size="sm" onClick={() => { const p = Math.min(totalPages, page + 1); setPage(p); fetchLogs(p); }} disabled={page === totalPages}>
              Next <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AuditLog;
