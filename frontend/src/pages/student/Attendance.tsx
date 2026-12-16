import React, { useEffect, useMemo, useState } from 'react';
import client from '../../api/client';
import { CalendarCheck, CheckCircle2, XCircle, Clock, AlertTriangle } from 'lucide-react';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import MetricCard from '../../components/ui/MetricCard';
import Skeleton from '../../components/ui/Skeleton';

const STATUS_BADGE: Record<string, string> = {
  Present: 'badge-green',
  Absent:  'badge-red',
  Late:    'badge-amber',
};

const StudentAttendance: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    client.get('/attendance/my')
      .then(res => setRecords(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const present = records.filter(r => r.status === 'Present').length;
    const late    = records.filter(r => r.status === 'Late').length;
    const absent  = records.filter(r => r.status === 'Absent').length;
    const total   = records.length;
    const rate    = total ? Math.round(((present + late) / total) * 100) : 0;
    return { present, late, absent, total, rate };
  }, [records]);

  // per-course breakdown
  const byCourse = useMemo(() => {
    const map = new Map<string, { name: string; code: string; present: number; total: number }>();
    for (const r of records) {
      const key = r.course?.id || r.course?.code || 'unknown';
      const cur = map.get(key) || { name: r.course?.name || '—', code: r.course?.code || '—', present: 0, total: 0 };
      cur.total += 1;
      if (r.status === 'Present' || r.status === 'Late') cur.present += 1;
      map.set(key, cur);
    }
    return [...map.values()].map(c => ({ ...c, rate: c.total ? Math.round((c.present / c.total) * 100) : 0 }));
  }, [records]);

  const warnings = byCourse.filter(c => c.rate < 75);

  return (
    <div className="space-y-6">
      <PageHeader title="My Attendance" description="Track your attendance across all courses." />

      {/* Low attendance warnings */}
      {!loading && warnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/20 p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-semibold text-sm">
            <AlertTriangle size={16} />
            Low attendance warning — below 75% in {warnings.length} course{warnings.length > 1 ? 's' : ''}
          </div>
          {warnings.map(w => (
            <div key={w.code} className="flex items-center justify-between text-xs text-amber-600 dark:text-amber-500 pl-6">
              <span>{w.name} ({w.code})</span>
              <span className="font-bold">{w.rate}%</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard label="Attendance rate" value={`${stats.rate}%`}  icon={CalendarCheck}  accent="text-blue-600 dark:text-blue-400"    iconBg="bg-blue-50 dark:bg-blue-950/40"    loading={loading} />
        <MetricCard label="Present"         value={stats.present}     icon={CheckCircle2}   accent="text-emerald-600 dark:text-emerald-400" iconBg="bg-emerald-50 dark:bg-emerald-950/40" loading={loading} />
        <MetricCard label="Late"            value={stats.late}        icon={Clock}          accent="text-amber-600 dark:text-amber-400"   iconBg="bg-amber-50 dark:bg-amber-950/40"  loading={loading} />
        <MetricCard label="Absent"          value={stats.absent}      icon={XCircle}        accent="text-red-600 dark:text-red-400"       iconBg="bg-red-50 dark:bg-red-950/40"      loading={loading} />
      </div>

      {/* Per-course breakdown */}
      {!loading && byCourse.length > 0 && (
        <Card className="p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Attendance by Course</h2>
          <div className="space-y-3">
            {byCourse.map(c => (
              <div key={c.code}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{c.name} <span className="text-slate-400 font-mono">({c.code})</span></span>
                  <span className={`font-bold ${c.rate < 75 ? 'text-red-500' : c.rate < 85 ? 'text-amber-500' : 'text-emerald-500'}`}>{c.rate}%</span>
                </div>
                <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${c.rate < 75 ? 'bg-red-500' : c.rate < 85 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${c.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th className="table-th">Date</th>
                <th className="table-th">Course</th>
                <th className="table-th">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {[1,2,3].map(j => <td key={j} className="table-td"><Skeleton className="h-4" /></td>)}
                  </tr>
                ))
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={3} className="table-td py-10 text-center text-slate-400">No attendance records found.</td>
                </tr>
              ) : records.map((record: any, idx) => (
                <tr key={idx}>
                  <td className="table-td text-sm text-slate-700 dark:text-slate-300">
                    {new Date(record.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="table-td">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{record.course?.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{record.course?.code}</p>
                  </td>
                  <td className="table-td">
                    <span className={STATUS_BADGE[record.status] || 'badge-slate'}>{record.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default StudentAttendance;
