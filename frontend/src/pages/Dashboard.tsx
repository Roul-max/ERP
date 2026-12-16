import React, { useContext, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import {
  Users, BookOpen, Calendar, IndianRupee, Activity, Bell,
  GraduationCap, TrendingUp, ArrowRight,
  CheckCircle2, AlertCircle, BookMarked,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import { formatCurrency } from '../utils/format';
import MetricCard from '../components/ui/MetricCard';
import Button from '../components/ui/Button';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

const QuickAction = ({ label, sub, icon: Icon, color, onClick }: any) => (
  <button
    onClick={onClick}
    className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-sm transition-all group text-left w-full"
  >
    <div className={`p-2 rounded-lg ${color} shrink-0`}>
      <Icon size={16} />
    </div>
    <div className="min-w-0">
      <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">{label}</p>
      <p className="text-xs text-slate-400 truncate">{sub}</p>
    </div>
    <ArrowRight size={14} className="ml-auto text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0" />
  </button>
);

const ActivityItem = ({ icon: Icon, color, title, desc, time }: any) => (
  <div className="flex items-start gap-3 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
    <div className={`p-2 rounded-xl shrink-0 ${color}`}>
      <Icon size={14} />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-semibold text-slate-800 dark:text-white">{title}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{desc}</p>
    </div>
    <span className="text-[11px] text-slate-400 shrink-0 mt-0.5">{time}</span>
  </div>
);

const Dashboard: React.FC = () => {
  const { user } = useContext(AuthContext)!;
  const navigate = useNavigate();
  const [facultyCourses, setFacultyCourses] = useState<any[]>([]);
  const [overview, setOverview] = useState<any>(null);
  const [facultyStats, setFacultyStats] = useState<{ exams: number; students: number } | null>(null);
  const [studentStats, setStudentStats] = useState<{ attendance: string; pendingFees: number; alerts: number } | null>(null);
  const [recentExams, setRecentExams] = useState<any[]>([]);
  const [studentCgpa, setStudentCgpa] = useState<string>('—');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'faculty') {
      Promise.all([
        client.get('/courses/my', { ui: { silent: true } } as any),
        client.get('/exams/faculty', { ui: { silent: true } } as any),
      ]).then(([coursesRes, examsRes]) => {
        const courses = coursesRes.data || [];
        const exams = examsRes.data || [];
        const totalStudents = courses.reduce((s: number, c: any) => s + (c.student_count || 0), 0);
        setFacultyCourses(courses);
        setFacultyStats({ exams: exams.length, students: totalStudents });
        setRecentExams(exams.slice(0, 3));
      }).catch(() => {}).finally(() => setLoading(false));
    } else if (user.role === 'admin') {
      Promise.all([
        client.get('/analytics/overview', { ui: { silent: true } } as any),
        client.get('/exams/faculty', { ui: { silent: true } } as any),
      ]).then(([overviewRes, examsRes]) => {
        setOverview(overviewRes.data);
        setRecentExams((examsRes.data || []).slice(0, 3));
      }).catch(() => {}).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.role !== 'student') return;
    Promise.all([
      client.get('/attendance/my', { ui: { silent: true } } as any),
      client.get('/finance/my', { ui: { silent: true } } as any),
      client.get('/notifications', { ui: { silent: true } } as any),
      client.get('/exams/my-results', { ui: { silent: true } } as any),
    ]).then(([attRes, feeRes, notifRes, resultsRes]) => {
      const records: any[] = attRes.data || [];
      const present = records.filter((r: any) => r.status === 'Present' || r.status === 'Late').length;
      const attPct = records.length ? Math.round((present / records.length) * 100) : 0;
      const pending = (feeRes.data || []).filter((f: any) => f.status === 'Pending').reduce((s: number, f: any) => s + Number(f.amount || 0), 0);
      const unread = (notifRes.data || []).filter((n: any) => !n.read).length;
      setStudentStats({ attendance: `${attPct}%`, pendingFees: pending, alerts: unread });

      const results: any[] = resultsRes.data || [];
      if (results.length > 0) {
        const avg = results.reduce((s: number, r: any) => {
          const pct = r.exam?.totalMarks > 0 ? (r.marks_obtained / r.exam.totalMarks) * 10 : 0;
          return s + pct;
        }, 0) / results.length;
        setStudentCgpa(avg.toFixed(1));
      }
    }).catch(() => {});
  }, [user?.role]);

  const kpis = useMemo(() => {
    const paid = overview?.fees?.byStatus?.Paid?.amount ?? 0;
    const pending = overview?.fees?.byStatus?.Pending?.amount ?? 0;
    return [
      { label: 'Total Students', value: overview?.totals?.students?.toLocaleString() ?? '—', icon: Users,       accent: 'text-blue-600 dark:text-blue-400',       iconBg: 'bg-blue-50 dark:bg-blue-950/40' },
      { label: 'Active Courses', value: overview?.totals?.courses?.toLocaleString()  ?? '—', icon: BookOpen,    accent: 'text-emerald-600 dark:text-emerald-400', iconBg: 'bg-emerald-50 dark:bg-emerald-950/40' },
      { label: 'Revenue (30d)',  value: formatCurrency(paid),                                icon: IndianRupee, accent: 'text-amber-600 dark:text-amber-400',     iconBg: 'bg-amber-50 dark:bg-amber-950/40' },
      { label: 'Pending Fees',  value: formatCurrency(pending),                             icon: Activity,    accent: 'text-rose-600 dark:text-rose-400',       iconBg: 'bg-rose-50 dark:bg-rose-950/40' },
      { label: 'Unread Alerts', value: overview?.totals?.unreadNotifications?.toLocaleString() ?? '—', icon: Bell, accent: 'text-violet-600 dark:text-violet-400', iconBg: 'bg-violet-50 dark:bg-violet-950/40' },
    ];
  }, [overview]);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {greeting()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Here's what's happening at ACE University today.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-4 py-2 card rounded-xl text-sm">
          <Calendar size={15} className="text-blue-500" />
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {new Date().toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>
      </div>

      {/* ── Admin KPIs ── */}
      {user?.role === 'admin' && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {kpis.map((k) => (
            <MetricCard key={k.label} loading={loading} {...k} />
          ))}
        </div>
      )}

      {/* ── Faculty KPIs ── */}
      {user?.role === 'faculty' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="My Courses"     value={facultyCourses.length}         icon={BookOpen}    accent="text-blue-600 dark:text-blue-400"       iconBg="bg-blue-50 dark:bg-blue-950/40" />
          <MetricCard label="Upcoming Exams" value={facultyStats?.exams ?? '—'}    icon={BookMarked}  accent="text-violet-600 dark:text-violet-400"   iconBg="bg-violet-50 dark:bg-violet-950/40" />
          <MetricCard label="Students"       value={facultyStats?.students ?? '—'} icon={Users}       accent="text-emerald-600 dark:text-emerald-400" iconBg="bg-emerald-50 dark:bg-emerald-950/40" />
          <MetricCard
            label="Attendance Rate"
            value={facultyStats ? `${Math.round(facultyCourses.reduce((s: number, c: any) => s + (c.attendance_rate || 0), 0) / Math.max(facultyCourses.length, 1))}%` : '—'}
            icon={TrendingUp}
            accent="text-amber-600 dark:text-amber-400"
            iconBg="bg-amber-50 dark:bg-amber-950/40"
          />
        </div>
      )}

      {/* ── Student KPIs ── */}
      {user?.role === 'student' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="Attendance"   value={studentStats?.attendance ?? '—'}               icon={CheckCircle2}  accent="text-emerald-600 dark:text-emerald-400" iconBg="bg-emerald-50 dark:bg-emerald-950/40" />
          <MetricCard label="CGPA"         value={studentCgpa}                                   icon={GraduationCap} accent="text-blue-600 dark:text-blue-400"       iconBg="bg-blue-50 dark:bg-blue-950/40" />
          <MetricCard label="Pending Fees" value={formatCurrency(studentStats?.pendingFees ?? 0)} icon={IndianRupee}  accent="text-amber-600 dark:text-amber-400"     iconBg="bg-amber-50 dark:bg-amber-950/40" />
          <MetricCard label="Alerts"       value={studentStats?.alerts ?? '—'}                   icon={AlertCircle}   accent="text-rose-600 dark:text-rose-400"       iconBg="bg-rose-50 dark:bg-rose-950/40" />
        </div>
      )}

      {/* ── Main grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: Activity / Courses */}
        <div className="lg:col-span-2 space-y-6">

          {/* Faculty courses */}
          {user?.role === 'faculty' && facultyCourses.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">My Courses</h2>
                <Button variant="ghost" size="sm" onClick={() => navigate('/faculty/courses')}>
                  View all <ArrowRight size={13} />
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {facultyCourses.slice(0, 4).map((c: any) => (
                  <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="badge-blue text-[10px]">{c.code}</span>
                      <span className="text-[10px] text-slate-400">{c.credits} cr</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-white">{c.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{c.department}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upcoming exams */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Upcoming Exams</h2>
              <span className="badge-slate">Live</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Scheduled assessments</p>
            {recentExams.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">No upcoming exams</p>
            ) : recentExams.map((e: any) => (
              <ActivityItem
                key={e.id}
                icon={BookMarked}
                color="bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400"
                title={e.name}
                desc={`${e.course_name || e.course_code || ''} · ${e.total_marks} marks`}
                time={e.date ? new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
              />
            ))}
          </div>

          {/* Admin: dept breakdown */}
          {user?.role === 'admin' && overview?.studentsByDepartment?.length > 0 && (
            <div className="card p-5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Students by Department</h2>
              <div className="space-y-3">
                {overview.studentsByDepartment.slice(0, 5).map((d: any) => {
                  const pct = Math.round((d.count / overview.totals.students) * 100);
                  return (
                    <div key={d.department}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate">{d.department}</span>
                        <span className="text-slate-400 shrink-0 ml-2">{d.count} · {pct}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Quick actions + upcoming */}
        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Quick Actions</h2>
            <div className="space-y-2">
              {user?.role === 'admin' && (
                <>
                  <QuickAction label="Add Student"   sub="Enroll new admission" icon={Users}       color="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"       onClick={() => navigate('/students')} />
                  <QuickAction label="Create Course" sub="Add to curriculum"    icon={BookOpen}    color="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400" onClick={() => navigate('/academics')} />
                  <QuickAction label="Send Notice"   sub="Broadcast to users"   icon={Bell}        color="bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400" onClick={() => navigate('/communication')} />
                  <QuickAction label="View Finance"  sub="Fees & payments"      icon={IndianRupee} color="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"     onClick={() => navigate('/finance')} />
                </>
              )}
              {user?.role === 'faculty' && (
                <>
                  <QuickAction label="Mark Attendance" sub="Today's records"    icon={CheckCircle2} color="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"       onClick={() => navigate('/attendance/mark')} />
                  <QuickAction label="Schedule Exam"   sub="Create assessment"  icon={BookMarked}   color="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400" onClick={() => navigate('/faculty/exams')} />
                  <QuickAction label="View Schedule"   sub="Your timetable"     icon={Calendar}     color="bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400" onClick={() => navigate('/scheduler')} />
                </>
              )}
              {user?.role === 'student' && (
                <>
                  <QuickAction label="My Attendance" sub="View records"       icon={CheckCircle2}  color="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"       onClick={() => navigate('/my-attendance')} />
                  <QuickAction label="My Results"    sub="Exam grades"        icon={GraduationCap} color="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400" onClick={() => navigate('/my-results')} />
                  <QuickAction label="Pay Fees"      sub="Pending payments"   icon={IndianRupee}   color="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"     onClick={() => navigate('/my-fees')} />
                  <QuickAction label="Timetable"     sub="Class schedule"     icon={Calendar}      color="bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400" onClick={() => navigate('/scheduler')} />
                </>
              )}
            </div>
          </div>

          {/* Upcoming */}
          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Upcoming</h2>
            <div className="space-y-3">
              {recentExams.length > 0 ? recentExams.map((e: any) => (
                <div key={e.id} className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-blue-500" />
                  <p className="text-sm text-slate-700 dark:text-slate-300 flex-1 truncate">{e.name}</p>
                  <span className="text-xs font-medium text-slate-400 shrink-0">
                    {e.date ? new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
                  </span>
                </div>
              )) : (
                <p className="text-xs text-slate-400 text-center py-2">No upcoming events</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
