import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { BookOpen, Users, Clock, ArrowLeft, Mail, ClipboardList, TrendingUp } from 'lucide-react';
import Card from '../../components/ui/Card';
import Skeleton from '../../components/ui/Skeleton';

const CourseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse]   = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [exams, setExams]     = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      client.get(`/courses/${id}`),
      client.get(`/enrollments/course/${id}`),
      client.get('/exams/faculty'),
    ]).then(([courseRes, enrollmentsRes, examsRes]) => {
      setCourse(courseRes.data);
      setStudents((enrollmentsRes.data || []).map((e: any) => e.student));
      setExams((examsRes.data || []).filter((e: any) => e.course_id === id || e.course?.id === id));
    }).catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-48 rounded-2xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2"><Skeleton className="h-64 rounded-2xl" /></div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );

  if (!course) return (
    <div className="text-center py-20 text-slate-400">Course not found.</div>
  );

  const avgScore = exams.length
    ? exams.reduce((s: number, e: any) => {
        const pct = e.total_marks > 0 ? ((e.avg_marks ?? 0) / e.total_marks) * 100 : 0;
        return s + pct;
      }, 0) / exams.length
    : null;

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
      >
        <ArrowLeft size={16} /> Back
      </button>

      {/* Header */}
      <Card className="p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 pointer-events-none" />
        <div className="relative flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="badge-blue text-sm px-3 py-1">{course.code}</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">Semester {course.semester}</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{course.name}</h1>
            <div className="flex items-center gap-6 text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <BookOpen size={18} className="text-blue-500" />
                <span className="font-medium">{course.department}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={18} className="text-amber-500" />
                <span className="font-medium">{course.credits} Credits</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 min-w-[260px]">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Instructor</p>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-blue-600 text-white rounded-xl flex items-center justify-center font-bold text-lg shadow-lg shadow-blue-600/20">
                {course.faculty?.name?.charAt(0) || 'U'}
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{course.faculty?.name || 'Unassigned'}</p>
                <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                  <Mail size={11} /> {course.faculty?.email || '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Students', value: students.length, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/40' },
          { label: 'Exams', value: exams.length, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-950/40' },
          { label: 'Avg Score', value: avgScore !== null ? `${avgScore.toFixed(1)}%` : '—', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
          { label: 'Dept', value: course.department.split(' ')[0], color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{s.label}</p>
            <p className={`text-2xl font-extrabold mt-1 ${s.color}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Students table */}
        <div className="lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <Users size={16} className="text-blue-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Enrolled Students</h2>
              <span className="ml-auto badge-slate">{students.length}</span>
            </div>
            <div className="table-wrapper rounded-none border-0">
              <table className="table">
                <thead>
                  <tr>
                    <th className="table-th">Student</th>
                    <th className="table-th">Roll No</th>
                    <th className="table-th">Batch</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length === 0 ? (
                    <tr><td colSpan={3} className="table-td py-8 text-center text-slate-400">No students found.</td></tr>
                  ) : students.map((s: any) => (
                    <tr key={s.id}>
                      <td className="table-td">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-bold">
                            {s.user?.name?.charAt(0)}
                          </div>
                          <span className="text-sm font-medium text-slate-900 dark:text-white">{s.user?.name}</span>
                        </div>
                      </td>
                      <td className="table-td text-xs font-mono text-slate-500">{s.roll_number}</td>
                      <td className="table-td"><span className="badge-slate">{s.batch}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Exams panel */}
        <div>
          <Card className="overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <ClipboardList size={16} className="text-violet-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Exams</h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {exams.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">No exams scheduled.</p>
              ) : exams.map((e: any) => {
                const isPast = new Date(e.date) < new Date();
                const avgPct = e.total_marks > 0 && e.avg_marks != null
                  ? Math.round((e.avg_marks / e.total_marks) * 100)
                  : null;
                return (
                  <div key={e.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{e.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          {' · '}{e.total_marks} marks
                        </p>
                      </div>
                      <span className={isPast ? 'badge-slate' : 'badge-blue'}>{isPast ? 'Done' : 'Upcoming'}</span>
                    </div>
                    {avgPct !== null && (
                      <div className="mt-2">
                        <div className="flex justify-between text-xs text-slate-400 mb-1">
                          <span className="flex items-center gap-1"><TrendingUp size={11} /> Avg</span>
                          <span>{avgPct}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${avgPct >= 70 ? 'bg-emerald-500' : avgPct >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                            style={{ width: `${avgPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;
