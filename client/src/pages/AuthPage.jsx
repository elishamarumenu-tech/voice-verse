import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail, Lock, User, Eye, EyeOff, ArrowRight, CheckCircle2, AlertCircle,
  Mic, Sun, Moon, ShieldCheck, Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { requestPasswordReset } from '../lib/api.js';

export default function AuthPage({ defaultMode = 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, uiTheme, toggleUiTheme } = useAuth();

  const [mode, setMode] = useState(() => {
    if (location.pathname === '/register') return 'register';
    if (location.pathname === '/forgot-password') return 'forgot';
    return defaultMode;
  });

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setSuccess('');
    setDevResetUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setDevResetUrl('');

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode !== 'forgot' && password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await login({ email: cleanEmail, password, remember });
        setSuccess(res.message || 'Signed in!');
        const redirectTo = location.state?.from || '/voice';
        setTimeout(() => navigate(redirectTo, { replace: true }), 300);
      } else if (mode === 'register') {
        const res = await register({ name: name.trim(), email: cleanEmail, password, remember });
        setSuccess(res.message || 'Account created!');
        setTimeout(() => navigate('/voice', { replace: true }), 450);
      } else {
        const res = await requestPasswordReset(cleanEmail);
        setSuccess(res.message || 'If an account exists, a reset link has been sent.');
        if (res.devResetUrl) {
          setDevResetUrl(res.devResetUrl);
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[radial-gradient(ellipse_at_top,_#1e2330_0%,_#09090b_65%)] text-slate-900 dark:text-zinc-100">
      <header className="px-5 py-4 flex items-center justify-between max-w-5xl w-full mx-auto">
        <Link to="/" className="flex items-center gap-2 font-serif font-bold text-xl text-amber-600 dark:text-amber-400">
          <Mic className="w-5 h-5" />
          Voice Verse
        </Link>
        <button
          type="button"
          onClick={toggleUiTheme}
          className="p-2 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-amber-500/50 transition"
          title="Toggle light/dark theme"
        >
          {uiTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white dark:bg-zinc-900/90 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl overflow-hidden">
          {/* Tabs */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 border-b border-slate-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-3.5 text-sm font-semibold transition border-b-2 ${
                  mode === 'login'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50/60 dark:bg-amber-500/5'
                    : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-3.5 text-sm font-semibold transition border-b-2 ${
                  mode === 'register'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50/60 dark:bg-amber-500/5'
                    : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="space-y-1">
              <h1 className="text-xl font-bold tracking-tight">
                {mode === 'login' && 'Welcome back to Voice Verse'}
                {mode === 'register' && 'Create your Voice Verse account'}
                {mode === 'forgot' && 'Reset your password'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {mode === 'login' && 'Sign in with email to access your saved verses, favourites, and Telugu Bible voice assistant.'}
                {mode === 'register' && 'The first account registered becomes Admin. All later accounts get read/search/voice User access.'}
                {mode === 'forgot' && 'Enter your email address and we will send you a password reset link.'}
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="space-y-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
                {devResetUrl && (
                  <div className="pt-1 border-t border-emerald-200 dark:border-emerald-500/20">
                    <span className="block text-[11px] opacity-80 mb-1">Local Dev Mode (no SMTP set):</span>
                    <a
                      href={devResetUrl}
                      className="font-mono text-[11px] underline break-all text-amber-600 dark:text-amber-300"
                    >
                      Open Reset Link
                    </a>
                  </div>
                )}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Pastor Paul"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@church.org"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-600 dark:text-zinc-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="accent-amber-500 rounded"
                  />
                  Remember me (30 days)
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-amber-600 dark:text-amber-400 hover:underline font-medium"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition shadow-lg shadow-amber-500/20"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>
                    {mode === 'login' && 'Sign In'}
                    {mode === 'register' && 'Create Account'}
                    {mode === 'forgot' && 'Send Reset Link'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-center text-xs text-slate-500 dark:text-zinc-400 hover:text-amber-500 pt-1"
              >
                Back to Sign In
              </button>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-500">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Passwords hashed with scrypt. Sessions secured with HttpOnly cookies. Telugu Bible permanently protected.</span>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
