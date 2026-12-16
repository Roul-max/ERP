import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import Select from '../../components/ui/Select';
import Input from '../../components/ui/Input';
import { toastError, toastSuccess } from '../../utils/toast';
import { CheckCircle2, XCircle, Clock, Users } from 'lucide-react';

const STATUS_STYLES: Record<string, string> = {
  Present: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  Absent:  'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800',
  Late:    'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800',
};
const INACTIVE = 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700';

const MarkAttendance: React.FC = () => {
  const [courses, setCourses]           = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [students, setStudents]         = useState<any[]>([]);
  const [attendance, setAttendance]     = useState<Record<string, string>>({});
  const [date, setDate]                 = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving]             = useState(false);

  useEffect(() => {
    client.get('/courses/my').then(res => setCourses(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedCourse) { setStudents([]); setAttendance({}); return; }
    client.get(`/enrollments/course/${selectedCourse}`)
      .then(res => {
        const list: any[] = (res.data || []).map((e: any) => e.student);
        const init: Record<string, string> = {};
        list.forEach(s => { init[s.id] = 'Present'; });
        setStudents(list);
        setAttendance(init);
      })
      .catch(() => {});
  }, [selectedCourse]);

  const markAll = (status: string) => {
    setAttendance(prev => {
      const next = { ...prev };
      students.forEach(s => { next[s.id] = status; });
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!selectedCourse) return;
    setSaving(true);
    try {
      const records = Object.entries(attendance).map(([studentId, status]) => ({ student: studentId, status }));
      await client.post('/attendance', { courseId: selectedCourse, date, records });
      toastSuccess('Attendance saved successfully');
    } catch {
      toastError('Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const counts = students.reduce((acc, s) => {
    const st = attendance[s.id] || 'Present';
    acc[st] = (acc[st] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader title="Mark attendance" description="Record attendance for a class session." />

      <Card className="p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select label="Course" value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}>
            <option value="">Select course</option>
            {courses.map((c: any) => (
              <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
            ))}
          </Select>
          <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>

        {selectedCourse && students.length > 0 && (
          <>
            {/* Summary bar */}
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Users size={14} /> {students.length} students
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={14} /> {counts.Present || 0} Present
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
                <XCircle size={14} /> {counts.Absent || 0} Absent
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Clock size={14} /> {counts.Late || 0} Late
              </div>
              <div className="ml-auto flex gap-2">
                {['Present', 'Absent', 'Late'].map(s => (
                  <button key={s} type="button" onClick={() => markAll(s)}
                    className="text-xs px-2.5 py-1 rounded-lg border font-semibold transition-colors hover:opacity-80"
                    style={{ background: 'transparent' }}
                  >
                    All {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {students.map(student => (
                <div key={student.id} className="flex items-center justify-between px-4 py-3 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{student.user?.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{student.roll_number}</p>
                  </div>
                  <div className="flex gap-2">
                    {(['Present', 'Absent', 'Late'] as const).map(status => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setAttendance(prev => ({ ...prev, [student.id]: status }))}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                          attendance[student.id] === status ? STATUS_STYLES[status] : INACTIVE
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Button onClick={handleSubmit} className="w-full" disabled={saving}>
              {saving ? 'Saving…' : 'Save attendance'}
            </Button>
          </>
        )}

        {selectedCourse && students.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-6">No students found for this course's department.</p>
        )}
      </Card>
    </div>
  );
};

export default MarkAttendance;
