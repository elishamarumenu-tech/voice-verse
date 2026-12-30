import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mic, Monitor, Smartphone, SlidersHorizontal, ArrowRight,
  User, Sun, Moon, ShieldCheck, Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { generateRoomCode, getSavedRoom, saveRoom } from '../lib/storage.js';

export default function HomePage() {
  const navigate = useNavigate();
  const { user, uiTheme, toggleUiTheme } = useAuth();
  const [roomCode, setRoomCode] = useState(() => getSavedRoom() || generateRoomCode());

  const go = (path) => {
    const clean = roomCode.trim().toUpperCase() || generateRoomCode();
    saveRoom(clean);
    navigate(`${path}?room=${encodeURIComponent(clean)}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[radial-gradient(ellipse_at_top,_#1e2330_0%,_#09090b_65%)] text-slate-900 dark:text-zinc-100 flex flex-col">
      <header className="px-5 py-4 max-w-5xl w-full mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-serif font-bold text-lg text-amber-600 dark:text-amber-400">
          <Mic className="w-5 h-5" />
          Voice Verse
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleUiTheme}
            className="p-2 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-amber-500/50 transition"
            title="Toggle light/dark theme"
          >
            {uiTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link
            to={user ? '/profile' : '/login'}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition"
          >
            <User className="w-3.5 h-3.5" />
            <span>{user ? `${user.name}` : 'Sign In / Register'}</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="max-w-4xl w-full space-y-10">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Permanent Protected Telugu &amp; English Bibles
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight font-serif">
              Voice Verse
            </h1>
            <p className="text-slate-600 dark:text-zinc-400 text-base sm:text-lg max-w-2xl mx-auto">
              Smart Telugu Bible voice assistant &amp; church presentation system. Speak a verse directly — no reference needed — and display it live on your projector.
            </p>
          </div>

          {/* Primary Smart Voice Assistant CTA */}
          <button
            type="button"
            onClick={() => go('/voice')}
            className="w-full p-6 rounded-3xl bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-sky-500/10 dark:from-amber-500/15 dark:via-zinc-900 dark:to-sky-500/10 border-2 border-amber-500/40 hover:border-amber-400 transition shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 text-left group"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500 text-zinc-950 flex items-center justify-center shadow-lg shadow-amber-500/25 shrink-0">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  Smart Telugu Voice Assistant
                  <ArrowRight className="w-5 h-5 text-amber-500 group-hover:translate-x-1 transition" />
                </h2>
                <p className="text-sm text-slate-600 dark:text-zinc-400 font-telugu mt-0.5">
                  “యెహోవా నా కాపరి నాకు లేమి కలుగదు” అని చెబితే వెంటనే కీర్తనలు 23:1 చూపిస్తుంది!
                </p>
              </div>
            </div>
            <span className="px-4 py-2 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-xs shrink-0">
              Launch /voice
            </span>
          </button>

          {/* Room Code Bar */}
          <div className="max-w-sm mx-auto flex items-center gap-2 p-2 rounded-2xl bg-white dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800 shadow-sm">
            <div className="flex-1 pl-3">
              <label className="block text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-500">Projector Room Code</label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 8))}
                className="w-full bg-transparent text-lg font-mono font-semibold tracking-[0.2em] text-amber-600 dark:text-amber-300 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setRoomCode(generateRoomCode())}
              className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 transition"
            >
              New Code
            </button>
          </div>

          {/* Screen Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => go('/control')}
              className="group text-left p-5 rounded-2xl bg-white dark:bg-zinc-900/75 hover:border-amber-500/60 border border-slate-200 dark:border-zinc-800 transition flex flex-col gap-2.5 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">Operator Console</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Search, dropdowns, voice bar, themes, QR pairing &amp; shortcuts.
              </p>
              <span className="mt-auto text-[11px] font-mono text-slate-400 dark:text-zinc-500">/control</span>
            </button>

            <button
              type="button"
              onClick={() => go('/display')}
              className="group text-left p-5 rounded-2xl bg-white dark:bg-zinc-900/75 hover:border-sky-500/60 border border-slate-200 dark:border-zinc-800 transition flex flex-col gap-2.5 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Monitor className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">Projector Display</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Full-screen TV/projector output with auto-fitting typography.
              </p>
              <span className="mt-auto text-[11px] font-mono text-slate-400 dark:text-zinc-500">/display</span>
            </button>

            <button
              type="button"
              onClick={() => go('/remote')}
              className="group text-left p-5 rounded-2xl bg-white dark:bg-zinc-900/75 hover:border-emerald-500/60 border border-slate-200 dark:border-zinc-800 transition flex flex-col gap-2.5 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">Phone Remote</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Mobile mic controller to drive the live church display.
              </p>
              <span className="mt-auto text-[11px] font-mono text-slate-400 dark:text-zinc-500">/remote</span>
            </button>

            <Link
              to={user ? '/profile' : '/login'}
              className="group text-left p-5 rounded-2xl bg-white dark:bg-zinc-900/75 hover:border-purple-500/60 border border-slate-200 dark:border-zinc-800 transition flex flex-col gap-2.5 shadow-sm"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">{user ? 'Profile & Bible' : 'Account Login'}</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {user ? 'Your saved verses, backups & Admin Bible tools.' : 'Email login, saved history, favourites & protected Bible.'}
              </p>
              <span className="mt-auto text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                {user ? '/profile' : '/login'}
              </span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
