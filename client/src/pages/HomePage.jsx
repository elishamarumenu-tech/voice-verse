import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Monitor, Smartphone, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { generateRoomCode, getSavedRoom, saveRoom } from '../lib/storage.js';

export default function HomePage() {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState(() => getSavedRoom() || generateRoomCode());

  const go = (path) => {
    const clean = roomCode.trim().toUpperCase() || generateRoomCode();
    saveRoom(clean);
    navigate(`${path}?room=${encodeURIComponent(clean)}`);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#1e2330_0%,_#09090b_65%)] text-zinc-100 flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-3xl w-full space-y-10">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium tracking-wide">
            <Mic className="w-3.5 h-3.5" />
            English (en-IN) &amp; Telugu (te-IN)
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight font-serif">
            Voice Verse
          </h1>
          <p className="text-zinc-400 text-base sm:text-lg max-w-xl mx-auto">
            Voice-controlled Bible verse presentation for churches. Control your projector from a laptop or phone in real time.
          </p>
        </div>

        {/* Room Code Bar */}
        <div className="max-w-sm mx-auto flex items-center gap-2 p-2 rounded-2xl bg-zinc-900/80 border border-zinc-800 shadow-lg">
          <div className="flex-1 pl-3">
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500">Room Code</label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 8))}
              className="w-full bg-transparent text-lg font-mono font-semibold tracking-[0.2em] text-amber-300 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setRoomCode(generateRoomCode())}
            className="px-3 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-800 hover:bg-zinc-700 transition"
          >
            New Code
          </button>
        </div>

        {/* Screen Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => go('/control')}
            className="group text-left p-6 rounded-2xl bg-zinc-900/75 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 transition flex flex-col gap-3"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                Operator
                <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition" />
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Search, dropdowns, voice control, preview, history, favourites, themes &amp; Telugu importer.
              </p>
            </div>
            <span className="mt-auto text-xs font-mono text-zinc-500">/control</span>
          </button>

          <button
            type="button"
            onClick={() => go('/display')}
            className="group text-left p-6 rounded-2xl bg-zinc-900/75 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 transition flex flex-col gap-3"
          >
            <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                Display
                <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-sky-400 group-hover:translate-x-0.5 transition" />
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Full-screen projector/TV output with auto-fitting typography and smooth fade transitions.
              </p>
            </div>
            <span className="mt-auto text-xs font-mono text-zinc-500">/display</span>
          </button>

          <button
            type="button"
            onClick={() => go('/remote')}
            className="group text-left p-6 rounded-2xl bg-zinc-900/75 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 transition flex flex-col gap-3"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                Remote
                <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition" />
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Mobile-friendly mic controller so a phone can drive the church display live.
              </p>
            </div>
            <span className="mt-auto text-xs font-mono text-zinc-500">/remote</span>
          </button>
        </div>
      </div>
    </div>
  );
}
