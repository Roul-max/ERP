import React, { useState, useContext, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import client from '../api/client';
import {
  Lock, Mail, ArrowRight, ArrowLeft, Loader2,
  Eye, EyeOff, CheckCircle, AlertCircle, Sun, Moon,
  GraduationCap, Sparkles,
} from 'lucide-react';

/* ── Input Field ─────────────────────────────────────────── */
const Field = ({ label, icon: Icon, error, suffix, registerProps, ...rest }: any) => (
  <div className="space-y-1.5">
    <label className="block text-[11px] font-bold tracking-[0.14em] uppercase text-slate-400 dark:text-slate-500">
      {label}
    </label>
    <div className="relative group">
      <Icon
        size={14}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-600 group-focus-within:text-blue-500 transition-colors duration-150 pointer-events-none"
      />
      <input
        className={`
          w-full pl-9 ${suffix ? 'pr-10' : 'pr-3.5'} py-[11px] rounded-lg text-sm font-medium outline-none transition-all duration-150
          bg-slate-50 dark:bg-[#0d1117]
          text-slate-900 dark:text-slate-100
          placeholder-slate-400 dark:placeholder-slate-600
          ${error
            ? 'border border-red-400 dark:border-red-500/60 ring-1 ring-red-400/20 dark:ring-red-500/10'
            : 'border border-slate-200 dark:border-white/[0.07] focus:border-blue-500 dark:focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 dark:focus:ring-blue-500/10'
          }
        `}
        {...registerProps}
        {...rest}
      />
      {suffix && (
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2">{suffix}</div>
      )}
    </div>
    {error && (
      <p className="flex items-center gap-1 text-[11px] text-red-500 dark:text-red-400 font-medium pl-0.5">
        <AlertCircle size={11} />{error}
      </p>
    )}
  </div>
);

/* ── Main ────────────────────────────────────────────────── */
const Login: React.FC = () => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const { login } = useContext(AuthContext)!;
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [view, setView]         = useState<'login' | 'forgot'>('login');
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [ready, setReady]       = useState(false);

  useEffect(() => { setTimeout(() => setReady(true), 60); }, []);

  const onLogin = async (data: any) => {
    setLoading(true); setError('');
    try {
      const res = await client.post('/auth/login', data);
      login(res.data.token, res.data);
      navigate('/');
    } catch (e: any) {
      setError(e.response?.data?.message || 'Invalid credentials.');
    } finally { setLoading(false); }
  };

  const onForgot = async (data: any) => {
    setLoading(true); setError(''); setSuccess('');
    try { await client.post('/auth/forgot-password', data); } catch {}
    setSuccess('If that email exists, a reset link is on its way.');
    setLoading(false);
  };

  const toForgot = () => { setView('forgot'); setError(''); setSuccess(''); reset(); };
  const toLogin  = () => { setView('login');  setError(''); setSuccess(''); reset(); };

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#080c14] text-slate-900 dark:text-white transition-colors duration-300 font-sans">

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        className="fixed top-5 right-5 z-50 w-8 h-8 flex items-center justify-center rounded-lg
          bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10
          border border-slate-200 dark:border-white/[0.07]
          text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white
          transition-all duration-150"
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
      </button>

      {/* ══════════════════════════════════════
          LEFT PANEL
      ══════════════════════════════════════ */}
      <div className="hidden lg:flex lg:w-[54%] relative flex-col overflow-hidden
        bg-gradient-to-br from-slate-900 via-[#0f1729] to-slate-900
        dark:from-[#080c14] dark:via-[#0a1020] dark:to-[#080c14]">

        {/* Orbs */}
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-blue-600/10 blur-[140px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-indigo-600/10 blur-[120px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-sky-500/5 blur-[100px] pointer-events-none" />

        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-1.2.1&auto=format&fit=crop&w=1920&q=80")' }}
        />
        {/* Image overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 via-[#0f1729]/85 to-slate-900/90" />

        {/* Grid */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)',
            backgroundSize: '72px 72px',
          }}
        />

        {/* Noise */}
        <div className="absolute inset-0 opacity-[0.025] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
            backgroundSize: '160px',
          }}
        />

        <div className="relative z-10 flex flex-col h-full px-14 py-12 xl:px-20 xl:py-16">

          {/* Logo */}
          <div className={`flex items-center gap-3 transition-all duration-700 ${ready ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}>
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500 rounded-xl blur-md opacity-50" />
              <div className="relative w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-xl">
                <GraduationCap size={20} className="text-white" strokeWidth={1.8} />
              </div>
            </div>
            <div>
              <p className="text-white font-bold text-[15px] tracking-tight leading-none">ACE ERP</p>
              <p className="text-blue-400/60 text-[10px] font-semibold tracking-[0.2em] uppercase mt-0.5">University Portal</p>
            </div>
          </div>

          {/* Hero */}
          <div className="flex-1 flex flex-col justify-center">
            <div className={`max-w-md space-y-8 transition-all duration-700 delay-100 ${ready ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'}`}>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 w-fit">
                <Sparkles size={11} className="text-blue-400" />
                <span className="text-blue-300 text-[11px] font-semibold tracking-wide">Academic Year 2025–26</span>
              </div>

              <div className="space-y-4">
                <h1 className="text-[3.2rem] xl:text-[3.8rem] font-black leading-[1.04] tracking-[-0.03em] text-white">
                  One platform.<br />
                  <span className="text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(135deg,#60a5fa 0%,#818cf8 45%,#38bdf8 100%)' }}>
                    Every campus.
                  </span>
                </h1>
                <p className="text-slate-400 text-[15px] leading-relaxed max-w-sm font-normal">
                  Manage courses, attendance, fees, and results — all from a single unified dashboard built for modern universities.
                </p>
              </div>

              {/* Feature pills */}
              <div className="flex flex-wrap gap-2">
                {['Role-based access', 'Real-time analytics', 'Secure & fast', 'Mobile ready'].map(f => (
                  <span key={f} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold text-slate-400 border border-white/[0.07] bg-white/[0.03]">
                    <span className="w-1 h-1 rounded-full bg-blue-500 inline-block" />{f}
                  </span>
                ))}
              </div>

              {/* Stats */}
              <div className="flex items-center gap-8 pt-2">
                {[['12,000+', 'Students'], ['340+', 'Courses'], ['99.9%', 'Uptime']].map(([val, lbl]) => (
                  <div key={lbl}>
                    <p className="text-white font-bold text-lg leading-none">{val}</p>
                    <p className="text-slate-500 text-xs mt-1">{lbl}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={`flex items-center gap-5 text-[11px] text-slate-600 font-medium transition-all duration-700 delay-200 ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <span>© 2026 ACE University</span>
            <span className="w-px h-3 bg-slate-800" />
            <a href="#" className="hover:text-slate-400 transition-colors">Privacy</a>
            <a href="#" className="hover:text-slate-400 transition-colors">Terms</a>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
          RIGHT PANEL
      ══════════════════════════════════════ */}
      <div className="w-full lg:w-[46%] flex items-center justify-center px-6 py-12 sm:px-12 relative
        bg-white dark:bg-[#080c14] transition-colors duration-300">

        {/* Subtle top accent */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />

        {/* Right orb */}
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-blue-600/5 dark:bg-blue-600/10 blur-[100px] pointer-events-none" />

        <div className={`relative z-10 w-full max-w-[360px] transition-all duration-700 delay-150 ${ready ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <GraduationCap size={18} className="text-white" strokeWidth={1.8} />
            </div>
            <span className="font-bold text-[15px] text-slate-900 dark:text-white">ACE ERP</span>
          </div>

          {view === 'login'
            ? <LoginView {...{ errors, error, loading, showPass, setShowPass, register, handleSubmit, onLogin, toForgot }} />
            : <ForgotView {...{ errors, error, success, loading, register, handleSubmit, onForgot, toLogin }} />
          }
        </div>
      </div>
    </div>
  );
};

/* ── Login View ──────────────────────────────────────────── */
const LoginView = ({ errors, error, loading, showPass, setShowPass, register, handleSubmit, onLogin, toForgot }: any) => (
  <div className="space-y-6">
    <div>
      <h2 className="text-[1.65rem] font-bold tracking-tight text-slate-900 dark:text-white">Welcome back</h2>
      <p className="text-slate-500 dark:text-slate-500 text-sm mt-1">Sign in to your university account.</p>
    </div>

    <form onSubmit={handleSubmit(onLogin)} className="space-y-4">
      {error && (
        <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-lg text-xs font-medium
          bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20
          text-red-600 dark:text-red-400">
          <AlertCircle size={14} className="shrink-0" />{error}
        </div>
      )}

      <Field
        label="Email"
        icon={Mail}
        type="email"
        placeholder="you@university.com"
        error={errors.email?.message}
        registerProps={register('email', { required: 'Email is required' })}
      />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="block text-[11px] font-bold tracking-[0.14em] uppercase text-slate-400 dark:text-slate-500">Password</label>
          <button type="button" onClick={toForgot}
            className="text-[11px] font-semibold text-blue-600 dark:text-blue-500 hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
            Forgot password?
          </button>
        </div>
        <div className="relative group">
          <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-600 group-focus-within:text-blue-500 transition-colors pointer-events-none" />
          <input
            type={showPass ? 'text' : 'password'}
            placeholder="••••••••"
            className={`w-full pl-9 pr-10 py-[11px] rounded-lg text-sm font-medium outline-none transition-all duration-150
              bg-slate-50 dark:bg-[#0d1117]
              text-slate-900 dark:text-slate-100
              placeholder-slate-400 dark:placeholder-slate-600
              ${errors.password
                ? 'border border-red-400 dark:border-red-500/60 ring-1 ring-red-400/20'
                : 'border border-slate-200 dark:border-white/[0.07] focus:border-blue-500 dark:focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 dark:focus:ring-blue-500/10'
              }`}
            {...register('password', { required: 'Password is required' })}
          />
          <button type="button" onClick={() => setShowPass((p: boolean) => !p)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400 transition-colors">
            {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>
        {errors.password && (
          <p className="flex items-center gap-1 text-[11px] text-red-500 dark:text-red-400 font-medium pl-0.5">
            <AlertCircle size={11} />{errors.password.message as string}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 pt-0.5">
        <input id="remember" type="checkbox"
          className="w-3.5 h-3.5 rounded border-slate-300 dark:border-white/10 bg-white dark:bg-white/5 text-blue-600 focus:ring-blue-500/30 cursor-pointer" />
        <label htmlFor="remember" className="text-xs text-slate-500 cursor-pointer select-none">Keep me signed in for 30 days</label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="relative w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold text-white overflow-hidden group transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed mt-1 shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30"
        style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5)' }}
      >
        <div className="absolute inset-0 bg-white/0 group-hover:bg-white/[0.07] transition-colors duration-150" />
        {loading ? <Loader2 size={16} className="animate-spin" /> : <><span>Sign In</span><ArrowRight size={14} strokeWidth={2.5} /></>}
      </button>
    </form>

    {/* Demo credentials */}
    <div className="rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-white/[0.02] p-4">
      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-600 uppercase tracking-[0.18em] text-center mb-3">Demo Credentials</p>
      <div className="grid grid-cols-3 gap-3">
        {[
          { role: 'Admin',   email: 'admin@university.com',   pass: 'admin123'   },
          { role: 'Faculty', email: 'ananya.sharma@university.com', pass: 'faculty123' },
          { role: 'Student', email: 'see seed',               pass: 'student123' },
        ].map(({ role, email, pass }) => (
          <div key={role} className="flex flex-col items-center gap-1.5 text-center">
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 px-2 py-0.5 rounded-full">
              {role}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-500 font-mono leading-tight break-all">{email}</span>
            <span className="text-[10px] text-slate-400 dark:text-slate-600 font-mono">{pass}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ── Forgot Password View ────────────────────────────────── */
const ForgotView = ({ errors, error, success, loading, register, handleSubmit, onForgot, toLogin }: any) => (
  <div className="space-y-7">
    <button onClick={toLogin}
      className="flex items-center gap-1.5 text-xs font-semibold transition-colors group text-slate-500 hover:text-slate-900 dark:text-slate-500 dark:hover:text-white">
      <ArrowLeft size={13} className="group-hover:-translate-x-0.5 transition-transform" />
      Back to sign in
    </button>

    <div>
      <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5
        bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20">
        <Lock size={18} className="text-blue-600 dark:text-blue-400" />
      </div>
      <h2 className="text-[1.65rem] font-bold tracking-tight text-slate-900 dark:text-white">Reset password</h2>
      <p className="text-slate-500 dark:text-slate-500 text-sm mt-1">We'll send a reset link to your email.</p>
    </div>

    {success ? (
      <div className="flex items-start gap-3 p-4 rounded-xl
        bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20">
        <CheckCircle size={16} className="text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Check your inbox</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-500/80 mt-0.5">{success}</p>
        </div>
      </div>
    ) : (
      <form onSubmit={handleSubmit(onForgot)} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-lg text-xs font-medium
            bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20
            text-red-600 dark:text-red-400">
            <AlertCircle size={14} className="shrink-0" />{error}
          </div>
        )}
        <Field
          label="Email Address"
          icon={Mail}
          type="email"
          placeholder="name@university.com"
          error={errors.email?.message}
          registerProps={register('email', { required: 'Email is required' })}
        />
        <button
          type="submit"
          disabled={loading}
          className="relative w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold text-white overflow-hidden group transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30"
          style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5)' }}
        >
          <div className="absolute inset-0 bg-white/0 group-hover:bg-white/[0.07] transition-colors duration-150" />
          {loading ? <Loader2 size={16} className="animate-spin" /> : 'Send Reset Link'}
        </button>
      </form>
    )}
  </div>
);

export default Login;
