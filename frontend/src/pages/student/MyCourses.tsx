import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { BookOpen, Plus, Trash2, Search } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import ConfirmModal from '../../components/ConfirmModal';
import Skeleton from '../../components/ui/Skeleton';
import { toastSuccess, toastError } from '../../utils/toast';

const StudentMyCourses: React.FC = () => {
  const [enrolled, setEnrolled]     = useState<any[]>([]);
  const [available, setAvailable]   = useState<any[]>([]);
  const [search, setSearch]         = useState('');
  const [loading, setLoading]       = useState(true);
  const [dropId, setDropId]         = useState<string | null>(null);
  const [enrolling, setEnrolling]   = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [enrollRes, allRes] = await Promise.all([
        client.get('/enrollments/my'),
        client.get('/courses'),
      ]);
      const enrolledIds = new Set((enrollRes.data || []).map((e: any) => e.course.id));
      setEnrolled(enrollRes.data || []);
      setAvailable((allRes.data || []).filter((c: any) => !enrolledIds.has(c.id)));
    } catch {
      setEnrolled([]); setAvailable([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleEnroll = async (courseId: string) => {
    setEnrolling(courseId);
    try {
      await client.post('/enrollments', { courseId });
      toastSuccess('Enrolled successfully');
      fetchData();
    } catch {
      toastError('Enrollment failed');
    } finally {
      setEnrolling(null);
    }
  };

  const handleDrop = async () => {
    if (!dropId) return;
    try {
      await client.delete(`/enrollments/my/${dropId}`);
      toastSuccess('Course dropped');
      fetchData();
    } catch {
      toastError('Failed to drop course');
    } finally {
      setDropId(null);
    }
  };

  const filtered = available.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.code.toLowerCase().includes(search.toLowerCase()) ||
    c.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader title="My Courses" description="Manage your course enrollments." />

      {/* Enrolled */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <BookOpen size={16} className="text-blue-500" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Enrolled Courses</h2>
          <span className="ml-auto badge-blue">{enrolled.length}</span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="px-5 py-4"><Skeleton className="h-5 w-full" /></div>
          )) : enrolled.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">You are not enrolled in any courses yet.</p>
          ) : enrolled.map((e: any) => (
            <div key={e.id} className="px-5 py-3 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="badge-blue text-[10px]">{e.course.code}</span>
                  <span className="text-xs text-slate-400">{e.course.credits} cr · Sem {e.course.semester}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{e.course.name}</p>
                <p className="text-xs text-slate-400">{e.course.department} · {e.course.faculty_name || 'Unassigned'}</p>
              </div>
              <button
                onClick={() => setDropId(e.course.id)}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors shrink-0"
                title="Drop course"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </Card>

      {/* Available */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Available Courses</h2>
          <div className="ml-auto relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search courses..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-blue-500 w-48"
            />
          </div>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="px-5 py-4"><Skeleton className="h-5 w-full" /></div>
          )) : filtered.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">No courses available to enroll.</p>
          ) : filtered.map((c: any) => (
            <div key={c.id} className="px-5 py-3 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="badge-slate text-[10px]">{c.code}</span>
                  <span className="text-xs text-slate-400">{c.credits} cr · Sem {c.semester}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{c.name}</p>
                <p className="text-xs text-slate-400">{c.department} · {c.faculty?.name || 'Unassigned'}</p>
              </div>
              <Button
                size="sm"
                leftIcon={<Plus size={13} />}
                disabled={enrolling === c.id}
                onClick={() => handleEnroll(c.id)}
              >
                {enrolling === c.id ? 'Enrolling…' : 'Enroll'}
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <ConfirmModal
        isOpen={!!dropId}
        onClose={() => setDropId(null)}
        onConfirm={handleDrop}
        title="Drop course"
        message="Are you sure you want to drop this course? Your attendance and results will remain."
        confirmText="Drop"
        isDestructive
      />
    </div>
  );
};

export default StudentMyCourses;
