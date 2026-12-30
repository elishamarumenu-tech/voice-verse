import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User, Mail, ShieldCheck, Lock, LogOut, Sun, Moon, Upload, Database,
  Star, History, CheckCircle2, AlertCircle, Mic, SlidersHorizontal, Save
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  fetchBibles,
  fetchBibleBackups,
  fetchUserSaved,
  triggerBibleBackup
} from '../lib/api.js';
import ImportBibleModal from '../components/ImportBibleModal.jsx';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, isAdmin, loading, logout, saveProfile, uiTheme, toggleUiTheme } = useAuth();

  const [nameDraft, setNameDraft] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [bibles, setBibles] = useState([]);
  const [backups, setBackups] = useState([]);
  const [saved, setSaved] = useState({ history: [], favourites: [] });
  const [showImport, setShowImport] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const bRes = await fetchBibles();
      setBibles(bRes.translations || []);
    } catch {}

    if (user) {
      setNameDraft(user.name);
      try {
        const sRes = await fetchUserSaved();
        setSaved({ history: sRes.history || [], favourites: sRes.favourites || [] });
      } catch {}
      if (user.role === 'admin') {
        try {
          const bkRes = await fetchBibleBackups();
          setBackups(bkRes.backups || []);
        } catch {}
      }
    }
  }, [user]);

  useEffect(() => {
    if (!loading) loadAll();
  }, [loading, loadAll]);

  const handleSaveName = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      await saveProfile({ name: nameDraft.trim() });
      setStatusMsg('Profile updated.');
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleBackup = async (id) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await triggerBibleBackup(id);
      setBackups(res.backups || []);
      setStatusMsg(`Backup created: ${res.backup.backupPath || res.backup.fileName}`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950 text-sm text-zinc-400">
        Loading profile…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 gap-4">
        <Lock className="w-10 h-10 text-amber-500" />
        <h1 className="text-xl font-bold">Sign in to view your profile</h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 text-center max-w-sm">
          Create a free Voice Verse account to save your personal history, favourites, and preferences.
        </p>
        <div className="flex gap-2">
          <Link to="/login" className="px-5 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm">
            Sign In
          </Link>
          <Link to="/register" className="px-5 py-2.5 rounded-xl bg-slate-200 dark:bg-zinc-800 font-medium text-sm">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100">
      <header className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 font-serif font-bold text-lg text-amber-600 dark:text-amber-400">
            <Mic className="w-5 h-5" />
            Voice Verse
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/voice" className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-zinc-950 hover:bg-amber-400 transition">
              Voice Assistant
            </Link>
            <Link to="/control" className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Operator
            </Link>
            <button type="button" onClick={toggleUiTheme} className="p-2 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
              {uiTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {statusMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Account Profile Card */}
        <section className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <User className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold">{user.name}</h1>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full uppercase ${
                      isAdmin
                        ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30'
                        : 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30'
                    }`}
                  >
                    {isAdmin ? 'Admin' : 'User'}
                  </span>
                </div>
                <p className="text-sm text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                  <Mail className="w-3.5 h-3.5" />
                  {user.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-500/30 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>

          <form onSubmit={handleSaveName} className="flex flex-wrap gap-2 pt-3 border-t border-slate-200 dark:border-zinc-800">
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" />
              Save Name
            </button>
          </form>
        </section>

        {/* Permanent Telugu Bible Protection Panel */}
        <section className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <div>
                <h2 className="text-base font-bold">Permanent Bible Storage</h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {isAdmin
                    ? 'As Admin, you can upload updates (automatic backup created first). Deletion is permanently disabled.'
                    : 'Protected by database-level triggers. Normal users have read, search, and voice-listening access only.'}
                </p>
              </div>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowImport(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload / Update Bible JSON
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bibles.map((b) => (
              <div key={b.id} className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{b.name}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                    <Lock className="w-3 h-3" />
                    Protected
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {b.bookCount} books • {b.chapterCount.toLocaleString()} chapters • {b.verseCount.toLocaleString()} verses
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleBackup(b.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    <Database className="w-3.5 h-3.5" />
                    Create backup snapshot
                  </button>
                )}
              </div>
            ))}
          </div>

          {isAdmin && backups.length > 0 && (
            <div className="pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-2">
                Recent Backups ({backups.length})
              </h3>
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-200 dark:divide-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-800">
                {backups.map((bk) => (
                  <div key={bk.id} className="px-3 py-2 text-xs flex items-center justify-between gap-2">
                    <span className="font-mono truncate">{bk.backupPath}</span>
                    <span className="text-slate-500 dark:text-zinc-500 shrink-0">
                      {bk.verseCount.toLocaleString()} verses
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Per-User Saved Verses */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3">
            <h2 className="flex items-center gap-1.5 text-sm font-bold">
              <Star className="w-4 h-4 text-amber-500" />
              My Favourites ({saved.favourites.length})
            </h2>
            {saved.favourites.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-zinc-500">Star verses in Voice Assistant or Operator Console to save them here.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-zinc-800 max-h-60 overflow-y-auto">
                {saved.favourites.map((f) => (
                  <div key={f.label} className="py-2.5">
                    <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 font-telugu">
                      {f.teLabel || f.label} <span className="text-slate-400 font-sans">({f.label})</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 font-telugu line-clamp-2 mt-0.5">
                      {f.verses?.[0]?.te || f.verses?.[0]?.en}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-3">
            <h2 className="flex items-center gap-1.5 text-sm font-bold">
              <History className="w-4 h-4 text-sky-500" />
              My Recent History ({saved.history.length})
            </h2>
            {saved.history.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-zinc-500">Verses you speak or display while signed in are tracked privately per account.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-zinc-800 max-h-60 overflow-y-auto">
                {saved.history.map((h) => (
                  <div key={h.label} className="py-2.5">
                    <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 font-telugu">
                      {h.teLabel || h.label}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 font-telugu line-clamp-1 mt-0.5">
                      {h.verses?.[0]?.te || h.verses?.[0]?.en}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {isAdmin && (
        <ImportBibleModal
          isOpen={showImport}
          onClose={() => setShowImport(false)}
          onImported={() => loadAll()}
        />
      )}
    </div>
  );
}
