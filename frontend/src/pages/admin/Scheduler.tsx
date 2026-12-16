import React, { useState, useEffect, useContext } from 'react';
import { Plus, Clock, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import client from '../../api/client';
import { AuthContext } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import Select from '../../components/ui/Select';
import Input from '../../components/ui/Input';
import ConfirmModal from '../../components/ConfirmModal';
import { toastError, toastSuccess } from '../../utils/toast';

const PERIODS = [
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:15 - 12:15',
  '13:15 - 14:15',
  '14:15 - 15:15',
];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const Scheduler: React.FC = () => {
  const { user } = useContext(AuthContext)!;
  const [batches, setBatches]       = useState<string[]>([]);
  const [classOrBatch, setClassOrBatch] = useState('');
  const [timetable, setTimetable]   = useState<any>({});
  const [loading, setLoading]       = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId]     = useState<string | null>(null);
  const { register, handleSubmit, reset } = useForm();

  // Load distinct class_or_batch values from DB
  useEffect(() => {
    client.get('/timetable/batches', { ui: { silent: true } } as any)
      .then(res => {
        const list: string[] = res.data || [];
        setBatches(list);
        if (list.length > 0) setClassOrBatch(list[0]);
      })
      .catch(() => {
        // fallback: load timetable and extract unique batches
        client.get('/timetable').then(res => {
          const unique = [...new Set((res.data || []).map((r: any) => r.class_or_batch))] as string[];
          setBatches(unique);
          if (unique.length > 0) setClassOrBatch(unique[0]);
        }).catch(() => {});
      });
  }, []);

  const fetchTimetable = async () => {
    if (!classOrBatch) return;
    setLoading(true);
    try {
      const res = await client.get('/timetable', { params: { classOrBatch } });
      const grid: any = {};
      (res.data || []).forEach((entry: any) => {
        if (!grid[entry.day]) grid[entry.day] = {};
        grid[entry.day][`${entry.start_time} - ${entry.end_time}`] = entry;
      });
      setTimetable(grid);
    } catch {
      setTimetable({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTimetable(); }, [classOrBatch]);

  const onSubmit = async (data: any) => {
    const [startTime, endTime] = data.period.split(' - ');
    try {
      await client.post('/timetable', { day: data.day, startTime, endTime, subject: data.subject, teacher: data.teacher, classOrBatch });
      reset();
      setIsModalOpen(false);
      fetchTimetable();
      toastSuccess('Schedule entry added');
    } catch {
      toastError('Failed to add schedule entry');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await client.delete(`/timetable/${deleteId}`);
      setDeleteId(null);
      fetchTimetable();
      toastSuccess('Entry removed');
    } catch {
      toastError('Failed to remove entry');
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable"
        description="Weekly class schedule by batch."
        actions={
          <div className="flex items-center gap-2">
            <Select value={classOrBatch} onChange={e => setClassOrBatch(e.target.value)}>
              {batches.length === 0
                ? <option value="">No batches</option>
                : batches.map(b => <option key={b} value={b}>{b}</option>)
              }
            </Select>
            {isAdmin && (
              <Button onClick={() => setIsModalOpen(true)} leftIcon={<Plus size={16} />}>Add</Button>
            )}
          </div>
        }
      />

      <Card className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
          <thead className="bg-slate-50 dark:bg-slate-900/60">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase sticky left-0 bg-slate-50 dark:bg-slate-900/60 z-10 min-w-[130px]">
                <Clock size={14} className="inline mr-1" /> Time
              </th>
              {DAYS.map(day => (
                <th key={day} className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase min-w-[150px]">{day}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-[#111827]">
            {PERIODS.map(period => (
              <tr key={period}>
                <td className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400 sticky left-0 bg-white dark:bg-[#111827] border-r border-slate-100 dark:border-slate-800 z-10 whitespace-nowrap">
                  {period}
                </td>
                {DAYS.map(day => {
                  const session = timetable[day]?.[period];
                  return (
                    <td key={day} className="px-2 py-2 text-center align-top h-20">
                      {loading ? (
                        <div className="h-full rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
                      ) : session ? (
                        <div className="relative group bg-blue-50 dark:bg-blue-950/30 p-2 rounded-lg border border-blue-100 dark:border-blue-900/40 h-full flex flex-col justify-center">
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteId(session.id)}
                              className="absolute top-1 right-1 p-1 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                          <p className="font-bold text-blue-700 dark:text-blue-300 text-xs line-clamp-2">{session.subject}</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{session.teacher}</p>
                        </div>
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-200 dark:text-slate-700 text-xl">+</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Add modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add Class Schedule</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Select label="Day" {...register('day', { required: true })}>
                  {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                </Select>
                <Select label="Period" {...register('period', { required: true })}>
                  {PERIODS.map(p => <option key={p} value={p}>{p}</option>)}
                </Select>
              </div>
              <Input label="Subject" placeholder="e.g. CS101 - Data Structures" {...register('subject', { required: true })} />
              <Input label="Teacher" placeholder="e.g. Dr. Ananya Sharma" {...register('teacher', { required: true })} />
              <Input label="Batch / Class" value={classOrBatch} disabled />
              <Button className="w-full" type="submit">Add to schedule</Button>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Remove schedule entry"
        message="Remove this class from the timetable?"
        confirmText="Remove"
        isDestructive
      />
    </div>
  );
};

export default Scheduler;
