import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from '../components/NotificationBell';
import {
  LayoutDashboard, Users, BookOpen, Settings, LogOut, Menu, X,
  CalendarCheck, Moon, Sun, Library, DollarSign, ClipboardList,
  FileText, Briefcase, BarChart2, TrendingUp, MessageSquare,
  Calendar, Building2, GraduationCap, ChevronRight, ShieldCheck, BrainCircuit,
} from 'lucide-react';
import { cn } from '../utils/cn';

const Logo = () => (
  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/30 shrink-0">
    <GraduationCap size={18} className="text-white" strokeWidth={2} />
  </div>
);

type NavItemProps = { to: string; icon: any; label: string; collapsed?: boolean };

const NavItem: React.FC<NavItemProps> = ({ to, icon: Icon, label, collapsed }) => {
  const location = useLocation();
  const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to + '/'));
  return (
    <Link
      to={to}
      title={collapsed ? label : undefined}
      className={cn('nav-item', isActive && 'nav-item-active')}
    >
      <Icon size={17} className="shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
      {!collapsed && isActive && <ChevronRight size={14} className="ml-auto opacity-60" />}
    </Link>
  );
};

const SectionLabel: React.FC<{ label: string; collapsed?: boolean }> = ({ label, collapsed }) =>
  collapsed ? <div className="my-1 mx-4 h-px bg-slate-200 dark:bg-slate-800" /> :
  <p className="nav-section">{label}</p>;

const MainLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useContext(AuthContext)!;
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (window.innerWidth < 1024) setSidebarOpen(false);
  }, [location.pathname]);

  const pageTitle = location.pathname === '/'
    ? 'Dashboard'
    : location.pathname.split('/').filter(Boolean).map(s => s.replace(/-/g, ' ')).join(' › ');

  return (
    <div className="flex h-screen bg-[#f8fafc] dark:bg-[#0a0f1e] overflow-hidden">

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={cn(
        'fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-[#111827]',
        'border-r border-slate-200 dark:border-slate-800',
        'transition-all duration-300 ease-in-out',
        collapsed ? 'w-[68px]' : 'w-[260px]',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        'lg:relative lg:translate-x-0'
      )}>

        {/* Logo */}
        <div className={cn(
          'h-16 flex items-center border-b border-slate-100 dark:border-slate-800 shrink-0',
          collapsed ? 'justify-center px-0' : 'px-5 gap-3'
        )}>
          <Logo />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">ACE ERP</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium tracking-wide">University Platform</p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors hidden lg:flex"
            >
              <ChevronRight size={15} className="rotate-180" />
            </button>
          )}
          {collapsed && (
            <button
              onClick={() => setCollapsed(false)}
              className="absolute -right-3 top-5 w-6 h-6 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm hidden lg:flex"
            >
              <ChevronRight size={12} className="text-slate-500" />
            </button>
          )}
          <button onClick={() => setSidebarOpen(false)} className="ml-auto lg:hidden p-1.5 text-slate-400">
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 scrollbar-thin">
          <NavItem to="/" icon={LayoutDashboard} label="Dashboard" collapsed={collapsed} />

          {user?.role === 'admin' && (
            <>
              <SectionLabel label="Academic" collapsed={collapsed} />
              <NavItem to="/students"     icon={Users}          label="Students"       collapsed={collapsed} />
              <NavItem to="/academics"    icon={BookOpen}       label="Academics"      collapsed={collapsed} />
              <NavItem to="/scheduler"    icon={Calendar}       label="Timetable"      collapsed={collapsed} />
              <NavItem to="/exams"        icon={ClipboardList}  label="Exams & Results" collapsed={collapsed} />
              <SectionLabel label="Resources" collapsed={collapsed} />
              <NavItem to="/library"      icon={Library}        label="Library"        collapsed={collapsed} />
              <NavItem to="/hostel"       icon={Building2}      label="Hostel"         collapsed={collapsed} />
              <NavItem to="/documents"    icon={FileText}       label="Documents"      collapsed={collapsed} />
              <SectionLabel label="Administration" collapsed={collapsed} />
              <NavItem to="/communication" icon={MessageSquare} label="Communication"  collapsed={collapsed} />
              <NavItem to="/hr"           icon={Briefcase}      label="HR & Payroll"   collapsed={collapsed} />
              <NavItem to="/finance"      icon={DollarSign}     label="Finance"        collapsed={collapsed} />
              <NavItem to="/reports"      icon={BarChart2}      label="Reports"        collapsed={collapsed} />
              <NavItem to="/analytics"    icon={TrendingUp}     label="Analytics"      collapsed={collapsed} />
              <NavItem to="/audit"         icon={ShieldCheck}    label="Audit Log"      collapsed={collapsed} />
              <NavItem to="/ai-insights"   icon={BrainCircuit}   label="AI Insights"    collapsed={collapsed} />
              <NavItem to="/settings"     icon={Settings}       label="Settings"       collapsed={collapsed} />
            </>
          )}

          {user?.role === 'faculty' && (
            <>
              <SectionLabel label="Teaching" collapsed={collapsed} />
              <NavItem to="/faculty/courses"  icon={BookOpen}      label="My Courses"      collapsed={collapsed} />
              <NavItem to="/scheduler"        icon={Calendar}      label="Schedule"        collapsed={collapsed} />
              <NavItem to="/faculty/exams"    icon={ClipboardList} label="Exams & Grading" collapsed={collapsed} />
              <NavItem to="/attendance/mark"  icon={CalendarCheck} label="Attendance"      collapsed={collapsed} />
              <SectionLabel label="Other" collapsed={collapsed} />
              <NavItem to="/communication"    icon={MessageSquare} label="Messages"        collapsed={collapsed} />
              <NavItem to="/settings"         icon={Settings}      label="Settings"        collapsed={collapsed} />
            </>
          )}

          {user?.role === 'student' && (
            <>
              <SectionLabel label="My Academics" collapsed={collapsed} />
              <NavItem to="/my-courses"     icon={BookOpen}       label="My Courses"     collapsed={collapsed} />
              <NavItem to="/my-attendance" icon={CalendarCheck}  label="Attendance"     collapsed={collapsed} />
              <NavItem to="/my-results"    icon={ClipboardList}  label="Results"        collapsed={collapsed} />
              <NavItem to="/scheduler"     icon={Calendar}       label="Timetable"      collapsed={collapsed} />
              <SectionLabel label="Other" collapsed={collapsed} />
              <NavItem to="/my-fees"       icon={DollarSign}     label="Fees"           collapsed={collapsed} />
              <NavItem to="/communication" icon={MessageSquare}  label="Announcements"  collapsed={collapsed} />
              <NavItem to="/settings"      icon={Settings}       label="Settings"       collapsed={collapsed} />
            </>
          )}
        </nav>

        {/* User footer */}
        <div className="shrink-0 border-t border-slate-100 dark:border-slate-800 p-3">
          <Link
            to="/profile"
            className={cn(
              'flex items-center gap-3 p-2 rounded-xl transition-colors',
              'hover:bg-slate-100 dark:hover:bg-slate-800 group',
              collapsed && 'justify-center'
            )}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0 ring-2 ring-white dark:ring-slate-800">
              {user?.avatar
                ? <img src={user.avatar} alt="" className="w-full h-full object-cover rounded-full" />
                : user?.name?.charAt(0)
              }
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-800 dark:text-white truncate">{user?.name}</p>
                <p className="text-[10px] text-slate-400 capitalize">{user?.role}</p>
              </div>
            )}
          </Link>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className={cn(
              'mt-1 flex items-center gap-2 w-full px-3 py-2 rounded-xl text-xs font-medium',
              'text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400',
              'hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors',
              collapsed && 'justify-center'
            )}
          >
            <LogOut size={15} />
            {!collapsed && 'Sign out'}
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Topbar */}
        <header className="h-16 shrink-0 flex items-center justify-between px-6 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-sm font-bold text-slate-900 dark:text-white capitalize tracking-tight">
                {pageTitle}
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700" />
            <NotificationBell />
            <Link
              to="/profile"
              className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold ring-2 ring-white dark:ring-slate-800 hover:ring-blue-300 transition-all"
            >
              {user?.avatar
                ? <img src={user.avatar} alt="" className="w-full h-full object-cover rounded-full" />
                : user?.name?.charAt(0)
              }
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-[#f8fafc] dark:bg-[#0a0f1e]">
          <div className="max-w-7xl mx-auto p-6 animate-fade-up">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
