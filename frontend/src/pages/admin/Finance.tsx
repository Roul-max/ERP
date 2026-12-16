import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import client from '../../api/client';
import {
  ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  IndianRupee, Plus, Search, Wallet, AlertTriangle, Download,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency } from '../../utils/format';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import MetricCard from '../../components/ui/MetricCard';
import SectionHeader from '../../components/ui/SectionHeader';
import Skeleton from '../../components/ui/Skeleton';

// Group flat fee rows by student
const groupByStudent = (fees: any[]) => {
  const map = new Map<string, { student: any; fees: any[] }>();
  for (const f of fees) {
    const sid = f.student_id;
    if (!map.has(sid)) map.set(sid, { student: f.student, fees: [] });
    map.get(sid)!.fees.push(f);
  }
  return [...map.values()];
};

const Finance: React.FC = () => {
  const [fees, setFees] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [summary, setSummary] = useState<{ totalAmount: number; paid: number; pending: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'All' | 'Paid' | 'Pending'>('All');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { register, handleSubmit, reset } = useForm();

  const fetchSummary = async () => {
    try {
      const res = await client.get('/analytics/overview', { ui: { silent: true } } as any);
      const byStatus = res.data?.fees?.byStatus || {};
      const paid = byStatus.Paid?.amount ?? 0;
      const pending = byStatus.Pending?.amount ?? 0;
      setSummary({ totalAmount: paid + pending, paid, pending });
    } catch { setSummary(null); }
  };

  const fetchFees = async (p = page) => {
    try {
      const params: any = { page: p, limit: 100 }; // load more so grouping works per page
      if (filter !== 'All') params.status = filter;
      const res = await client.get('/finance/all', { params });
      setFees(res.data.fees || []);
      setTotalPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch { setFees([]); }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchFees(1),
      fetchSummary(),
      client.get('/students', { ui: { silent: true } } as any),
    ])
      .then(([,, studentsRes]) => {
        if (!active) return;
        setStudents(studentsRes.data.students || []);
      })
      .catch(() => { if (!active) return; })
      .finally(() => { if (!active) return; setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => { setPage(1); fetchFees(1); setExpanded(new Set()); }, [filter]);

  const onSubmit = async (data: any) => {
    try {
      await client.post('/finance', { ...data, amount: Number(data.amount) });
      reset();
      fetchFees(page);
      fetchSummary();
    } catch {}
  };

  const toggle = (sid: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(sid) ? next.delete(sid) : next.add(sid);
      return next;
    });
  };

  const feeStats = {
    totalAmount: summary?.totalAmount ?? 0,
    paid: summary?.paid ?? 0,
    pending: summary?.pending ?? 0,
    totalCount: total,
  };

  const grouped = useMemo(() => {
    const groups = groupByStudent(fees);
    const query = q.trim().toLowerCase();
    if (!query) return groups;
    return groups.filter(g =>
      (g.student?.user?.name || '').toLowerCase().includes(query) ||
      (g.student?.rollNumber || '').toLowerCase().includes(query)
    );
  }, [fees, q]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Finance"
        description="Track fees, collections, and outstanding balances."
        actions={
          <Button variant="secondary" size="sm" leftIcon={<Download size={16} />} onClick={() => {
            const doc = new jsPDF();
            doc.setFontSize(16);
            doc.text('Fee Ledger', 14, 18);
            doc.setFontSize(10);
            doc.text(`Total records: ${total}  |  Generated: ${new Date().toLocaleDateString('en-IN')}`, 14, 26);
            autoTable(doc, {
              startY: 32,
              head: [['Student', 'Roll No', 'Type', 'Amount', 'Due Date', 'Status']],
              body: fees.map((f: any) => [
                f.student?.user?.name || 'Unknown',
                f.student?.roll_number || '',
                f.type,
                `₹${Number(f.amount).toLocaleString('en-IN')}`,
                new Date(f.due_date).toLocaleDateString('en-IN'),
                f.status,
              ]),
              styles: { fontSize: 8 },
              headStyles: { fillColor: [37, 99, 235] },
            });
            doc.save(`finance-${new Date().toISOString().slice(0, 10)}.pdf`);
          }}>
            Export PDF
          </Button>
        }
      />

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard label="Total fees"  value={formatCurrency(feeStats.totalAmount)} icon={Wallet}        accent="text-slate-600 dark:text-slate-300"    iconBg="bg-slate-100 dark:bg-slate-800"        loading={loading} />
        <MetricCard label="Paid"        value={formatCurrency(feeStats.paid)}         icon={IndianRupee}  accent="text-emerald-600 dark:text-emerald-400" iconBg="bg-emerald-50 dark:bg-emerald-950/40"  loading={loading} />
        <MetricCard label="Pending"     value={formatCurrency(feeStats.pending)}      icon={AlertTriangle} accent="text-amber-600 dark:text-amber-400"   iconBg="bg-amber-50 dark:bg-amber-950/40"      loading={loading} />
        <MetricCard label="Students"    value={grouped.length.toString()}             icon={Plus}         accent="text-blue-600 dark:text-blue-400"       iconBg="bg-blue-50 dark:bg-blue-950/40"        loading={loading} />
      </div>

      {/* Create fee */}
      <Card className="p-6">
        <SectionHeader title="Create fee record" description="Add a new charge for a student." />
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          <select {...register('student', { required: true })} className="input">
            <option value="">Select Student</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.user?.name} ({s.roll_number})
              </option>
            ))}
          </select>
          <div className="relative">
            <IndianRupee size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input {...register('amount', { required: true })} type="number" placeholder="Amount" className="input pl-9" />
          </div>
          <select {...register('type', { required: true })} className="input">
            <option value="Tuition">Tuition Fee</option>
            <option value="Hostel">Hostel Fee</option>
            <option value="Library">Library Fee</option>
            <option value="Other">Other</option>
          </select>
          <input {...register('dueDate', { required: true })} type="date" className="input" />
          <Button type="submit" leftIcon={<Plus size={18} />} className="w-full">Create</Button>
        </form>
      </Card>

      {/* Student fee list */}
      <Card className="p-6">
        <SectionHeader
          title="Fee ledger"
          description="Click a student to view their individual fee records."
          right={
            <div className="flex items-center gap-2">
              {(['All', 'Paid', 'Pending'] as const).map(f => (
                <Button key={f} variant={filter === f ? 'primary' : 'secondary'} size="sm" onClick={() => setFilter(f)} type="button">{f}</Button>
              ))}
            </div>
          }
        />

        <div className="mt-4 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by student name or roll number…" className="input pl-9 w-full" />
        </div>

        <div className="mt-4 space-y-2">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))
          ) : grouped.length === 0 ? (
            <p className="text-center text-slate-400 py-10 text-sm">No records found.</p>
          ) : grouped.map(({ student, fees: studentFees }) => {
            const sid = student?.id;
            const isOpen = expanded.has(sid);
            const paid = studentFees.filter(f => f.status === 'Paid').reduce((s, f) => s + Number(f.amount), 0);
            const pending = studentFees.filter(f => f.status === 'Pending').reduce((s, f) => s + Number(f.amount), 0);

            return (
              <div key={sid} className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {/* Student summary row — clickable */}
                <button
                  onClick={() => toggle(sid)}
                  className="w-full flex items-center gap-4 px-4 py-3 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {student?.user?.name?.charAt(0) || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{student?.user?.name || 'Unknown'}</p>
                    <p className="text-xs text-slate-400 font-mono">{student?.roll_number}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-6 shrink-0">
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Paid</p>
                      <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(paid)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Pending</p>
                      <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">{formatCurrency(pending)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Records</p>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{studentFees.length}</p>
                    </div>
                  </div>
                  <div className="ml-2 text-slate-400 shrink-0">
                    {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {/* Expanded fee rows */}
                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40">
                    <table className="table w-full">
                      <thead>
                        <tr>
                          <th className="table-th">Type</th>
                          <th className="table-th">Amount</th>
                          <th className="table-th">Due Date</th>
                          <th className="table-th">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentFees.map((fee: any) => (
                          <tr key={fee.id}>
                            <td className="table-td"><span className="badge-slate">{fee.type}</span></td>
                            <td className="table-td font-semibold text-slate-900 dark:text-white">{formatCurrency(fee.amount)}</td>
                            <td className="table-td text-slate-500">{new Date(fee.due_date).toLocaleDateString('en-IN')}</td>
                            <td className="table-td">
                              <span className={fee.status === 'Paid' ? 'badge-green' : 'badge-amber'}>{fee.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Page <span className="font-semibold text-slate-700 dark:text-slate-300">{page}</span> of{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{totalPages}</span> · {total} records
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => { const p = Math.max(1, page - 1); setPage(p); fetchFees(p); setExpanded(new Set()); }} disabled={page === 1}>
              <ChevronLeft size={14} /> Prev
            </Button>
            <Button variant="secondary" size="sm" onClick={() => { const p = Math.min(totalPages, page + 1); setPage(p); fetchFees(p); setExpanded(new Set()); }} disabled={page === totalPages}>
              Next <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Finance;
