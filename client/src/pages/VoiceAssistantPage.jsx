import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic, MicOff, Eraser, Sparkles, CheckCircle2, AlertTriangle, Loader2,
  Tv, Sun, Moon, User, SlidersHorizontal, Star, ShieldCheck, Send
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useVoice } from '../hooks/useVoice.js';
import { useRoomSync } from '../hooks/useRoomSync.js';
import {
  matchSpokenVerse,
  resolveTranscript,
  saveUserHistory,
  toggleUserFavourite
} from '../lib/api.js';
import { getSavedRoom, generateRoomCode } from '../lib/storage.js';

/**
 * Smart Telugu Bible Voice Assistant (/voice).
 * Speak ANY Telugu (or English) Bible verse directly — e.g.
 *   "యెహోవా నా కాపరి నాకు లేమి కలుగదు"
 * — and it AUTOMATICALLY detects, highlights, and displays the full verse
 * without requiring a book/chapter reference or clicking a search button.
 */
export default function VoiceAssistantPage() {
  const { user, uiTheme, toggleUiTheme } = useAuth();
  const roomCode = useMemo(() => getSavedRoom() || generateRoomCode(), []);
  const { setVerse: pushToDisplay, setCleared: clearDisplay } = useRoomSync(roomCode, 'control');

  const [assistantState, setAssistantState] = useState('idle'); // idle | listening | processing | matched | not_found
  const [liveText, setLiveText] = useState('');
  const [matchResult, setMatchResult] = useState(null);
  const [autoProject, setAutoProject] = useState(true);
  const [testPhrase, setTestPhrase] = useState('');
  const [favSet, setFavSet] = useState(new Set());
  const [showEnglish, setShowEnglish] = useState(true);

  const runAutoDetect = useCallback(async (spoken, confidence = 0.95) => {
    const clean = String(spoken || '').trim();
    if (!clean) return;

    setLiveText(clean);
    setAssistantState('processing');

    try {
      // First check commands/references, then automatic spoken Telugu/English verse text matching
      const res = await resolveTranscript(clean, confidence, 'auto');

      if (res.type === 'command') {
        if (res.command === 'clear') {
          clearDisplay(true);
          setMatchResult({ matchType: 'command', label: 'Display Cleared', query: clean });
          setAssistantState('matched');
        }
        return;
      }

      if (res.type === 'reference' && res.verse) {
        setMatchResult({
          matchType: 'exact',
          confidence: res.confidence || 0.98,
          best: res.verse,
          alternatives: [],
          query: clean
        });
        setAssistantState('matched');
        if (autoProject) pushToDisplay(res.verse);
        if (user) saveUserHistory(res.verse).catch(() => {});
        return;
      }

      if (res.type === 'verse_match' && res.verse) {
        setMatchResult({
          matchType: res.matchType || 'partial',
          confidence: res.confidence,
          best: res.verse,
          alternatives: res.alternatives || [],
          query: clean
        });
        setAssistantState('matched');
        if (autoProject && res.confidence >= 0.72) pushToDisplay(res.verse);
        if (user) saveUserHistory(res.verse).catch(() => {});
        return;
      }

      // Extra fallback direct verse text match call
      const direct = await matchSpokenVerse(clean, 'auto', 6);
      if (direct.best) {
        setMatchResult(direct);
        setAssistantState('matched');
        if (autoProject && direct.confidence >= 0.72) pushToDisplay(direct.best);
        if (user) saveUserHistory(direct.best).catch(() => {});
      } else {
        setMatchResult({
          matchType: 'none',
          confidence: direct.confidence || 0,
          best: null,
          alternatives: direct.alternatives || [],
          query: clean
        });
        setAssistantState('not_found');
      }
    } catch {
      setAssistantState('not_found');
      setMatchResult({ matchType: 'none', best: null, alternatives: [], query: clean });
    }
  }, [autoProject, pushToDisplay, clearDisplay, user]);

  const voice = useVoice({
    onUtterance: (transcript, confidence) => {
      runAutoDetect(transcript, confidence);
    }
  });

  // Default voice language to Telugu (India) on the Smart Telugu Voice Assistant
  useEffect(() => {
    if (voice.lang !== 'te-IN' && voice.lang !== 'en-IN') {
      voice.setLang('te-IN');
    }
  }, []);

  useEffect(() => {
    if (voice.isListening && assistantState !== 'processing' && voice.interimTranscript) {
      setAssistantState('listening');
      setLiveText(voice.interimTranscript);
    } else if (voice.isListening && assistantState === 'idle') {
      setAssistantState('listening');
    } else if (!voice.isListening && assistantState === 'listening') {
      setAssistantState(matchResult?.best ? 'matched' : 'idle');
    }
  }, [voice.isListening, voice.interimTranscript]);

  const handleClear = () => {
    setLiveText('');
    setMatchResult(null);
    setAssistantState(voice.isListening ? 'listening' : 'idle');
  };

  const handleSelectVerse = (verse) => {
    if (!verse) return;
    setMatchResult((prev) => ({
      ...(prev || {}),
      best: verse,
      matchType: 'exact',
      confidence: verse.score || 1
    }));
    setAssistantState('matched');
    pushToDisplay(verse);
    if (user) saveUserHistory(verse).catch(() => {});
  };

  const handleFavourite = async (verse) => {
    if (!user || !verse) return;
    try {
      const res = await toggleUserFavourite(verse);
      setFavSet((prev) => {
        const next = new Set(prev);
        if (res.favourited) next.add(verse.label);
        else next.delete(verse.label);
        return next;
      });
    } catch {}
  };

  const handleTestSubmit = (e) => {
    e.preventDefault();
    if (!testPhrase.trim()) return;
    runAutoDetect(testPhrase.trim(), 0.96);
    setTestPhrase('');
  };

  const stateBadge = {
    idle: { text: 'Ready to listen', cls: 'bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300' },
    listening: { text: 'Listening…', cls: 'bg-red-500/15 text-red-600 dark:text-red-300 border border-red-500/30' },
    processing: { text: 'Matching Telugu Bible…', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30' },
    matched: { text: 'Verse Found!', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30' },
    not_found: { text: 'No exact match', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30' }
  }[assistantState];

  const best = matchResult?.best;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[radial-gradient(ellipse_at_top,_#1a2030_0%,_#09090b_65%)] text-slate-900 dark:text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-20 px-4 py-3 border-b border-slate-200 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-950/85 backdrop-blur">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2 font-serif font-bold text-lg text-amber-600 dark:text-amber-400">
              <Mic className="w-5 h-5" />
              Voice Verse
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-3 h-3" />
              Smart Telugu Assistant
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/control?room=${encodeURIComponent(roomCode)}`}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-amber-500/50 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Operator</span>
            </Link>
            <button
              type="button"
              onClick={toggleUiTheme}
              className="p-2 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800"
              title="Toggle dark/light theme"
            >
              {uiTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to={user ? '/profile' : '/login'}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-zinc-950 hover:bg-amber-400 transition"
            >
              <User className="w-3.5 h-3.5" />
              <span>{user ? user.name : 'Sign In'}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        {/* Hero Microphone Card */}
        <section className="rounded-3xl bg-white dark:bg-zinc-900/85 border border-slate-200 dark:border-zinc-800 shadow-xl p-6 sm:p-8 flex flex-col items-center text-center gap-5">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className={`text-xs font-medium px-3 py-1 rounded-full ${stateBadge.cls}`}>
              {stateBadge.text}
            </span>
            <div className="flex p-0.5 rounded-full bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
              {[
                { id: 'te-IN', label: 'తెలుగు (te-IN)' },
                { id: 'en-IN', label: 'English (en-IN)' }
              ].map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => voice.setLang(l.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    voice.lang === l.id
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold font-telugu">
              వాక్యం చెప్పండి — వెంటనే చూపిస్తాను
            </h1>
            <p className="text-sm text-slate-500 dark:text-zinc-400">
              Speak any Telugu or English Bible verse directly (e.g., <span className="font-telugu text-amber-600 dark:text-amber-300">“యెహోవా నా కాపరి నాకు లేమి కలుగదు”</span>). No verse number needed!
            </p>
          </div>

          {/* Large Glowing Mic Button */}
          <div className="relative py-2">
            {voice.isListening && (
              <>
                <span className="absolute inset-0 m-auto w-36 h-36 rounded-full bg-red-500/40 mic-pulse-ring pointer-events-none" />
                <span className="absolute inset-0 m-auto w-36 h-36 rounded-full bg-amber-500/25 mic-pulse-ring pointer-events-none" style={{ animationDelay: '0.5s' }} />
              </>
            )}
            <button
              type="button"
              onClick={voice.toggle}
              aria-label={voice.isListening ? 'Stop listening' : 'Start listening'}
              className={`relative z-10 w-36 h-36 rounded-full flex flex-col items-center justify-center gap-1.5 transition active:scale-95 shadow-2xl ${
                voice.isListening
                  ? 'bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-red-500/35'
                  : 'bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 shadow-amber-500/30 hover:from-amber-300 hover:to-amber-500'
              }`}
            >
              {assistantState === 'processing' ? (
                <Loader2 className="w-11 h-11 animate-spin" />
              ) : voice.isListening ? (
                <MicOff className="w-11 h-11" />
              ) : (
                <Mic className="w-11 h-11" />
              )}
              <span className="text-[11px] font-bold uppercase tracking-wider">
                {voice.isListening ? 'Stop' : 'Speak'}
              </span>
            </button>
          </div>

          {/* Live Listening Waveform */}
          {voice.isListening && (
            <div className="flex items-center gap-1 h-6">
              {[0, 0.15, 0.3, 0.45, 0.2, 0.35, 0.1].map((delay, idx) => (
                <span
                  key={idx}
                  className="w-1 h-6 rounded-full bg-amber-500 voice-wave-bar"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </div>
          )}

          {/* Live Speech-to-Text Display */}
          <div className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
            <p className={`text-base sm:text-lg font-telugu ${voice.interimTranscript ? 'text-amber-600 dark:text-amber-300 italic' : 'text-slate-700 dark:text-zinc-200'}`}>
              {voice.interimTranscript || liveText || 'మీరు మాట్లాడే తెలుగు వాక్యం ఇక్కడ కనిపిస్తుంది…'}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {voice.isListening && (
              <button
                type="button"
                onClick={voice.stop}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-400 text-white text-xs font-semibold transition"
              >
                <MicOff className="w-3.5 h-3.5" />
                Stop Listening
              </button>
            )}
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-xs font-medium transition"
            >
              <Eraser className="w-3.5 h-3.5" />
              Clear Input
            </button>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={autoProject}
                onChange={(e) => setAutoProject(e.target.checked)}
                className="accent-amber-500"
              />
              <Tv className="w-3.5 h-3.5 text-sky-500" />
              Auto-show on /display
            </label>
          </div>

          {/* Warnings */}
          {(!voice.supported || !voice.secureContext || voice.error) && (
            <div className="w-full flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 text-left">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {voice.error ||
                  (!voice.supported
                    ? 'Speech recognition requires Chrome or Edge. You can still type a spoken Telugu verse below to test instant auto-detection.'
                    : 'Phone/LAN microphones require HTTPS. Use localhost or HTTPS deployment.')}
              </span>
            </div>
          )}

          {/* Silent Test Input (great for desktop testing without speaking) */}
          <form onSubmit={handleTestSubmit} className="w-full flex gap-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
            <input
              type="text"
              value={testPhrase}
              onChange={(e) => setTestPhrase(e.target.value)}
              placeholder='Or paste/type a spoken Telugu verse e.g. "యెహోవా నా కాపరి నాకు లేమి కలుగదు"'
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm font-telugu focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs transition shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Match
            </button>
          </form>
        </section>

        {/* Highlighted Matched Bible Verse */}
        {best && (
          <section className="verse-fade-enter rounded-3xl bg-gradient-to-br from-amber-50 via-white to-amber-50/40 dark:from-amber-500/10 dark:via-zinc-900 dark:to-zinc-900 border-2 border-amber-400/70 dark:border-amber-500/50 shadow-xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <span className="text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-300 font-telugu">
                  {best.teLabel || best.label}
                </span>
                <span className="text-sm text-slate-500 dark:text-zinc-400">({best.label})</span>
              </div>

              <div className="flex items-center gap-2">
                {matchResult?.confidence > 0 && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {Math.round(matchResult.confidence * 100)}% {matchResult.matchType}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => pushToDisplay(best)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition"
                >
                  <Tv className="w-3.5 h-3.5" />
                  Project
                </button>
                {user && (
                  <button
                    type="button"
                    onClick={() => handleFavourite(best)}
                    className={`p-1.5 rounded-lg border transition ${
                      favSet.has(best.label)
                        ? 'bg-amber-500/20 border-amber-500 text-amber-500'
                        : 'border-slate-300 dark:border-zinc-700 text-slate-400 hover:text-amber-500'
                    }`}
                    title="Save to your favourites"
                  >
                    <Star className={`w-4 h-4 ${favSet.has(best.label) ? 'fill-amber-400' : ''}`} />
                  </button>
                )}
              </div>
            </div>

            {/* Telugu Verse Highlight */}
            <div className="p-4 rounded-2xl bg-amber-100/60 dark:bg-amber-500/10 border border-amber-300/60 dark:border-amber-500/25">
              <p className="text-xl sm:text-2xl leading-relaxed font-telugu font-medium text-slate-900 dark:text-zinc-50">
                {best.verses?.map((v) => v.te).filter(Boolean).join(' ') || 'Telugu translation text unavailable.'}
              </p>
            </div>

            {/* Optional English KJV alongside */}
            {showEnglish && best.verses?.some((v) => v.en) && (
              <div className="flex items-start justify-between gap-4 pt-1">
                <p className="text-base font-serif leading-relaxed text-slate-700 dark:text-zinc-300">
                  {best.verses.map((v) => v.en).filter(Boolean).join(' ')}
                </p>
                <button
                  type="button"
                  onClick={() => setShowEnglish(false)}
                  className="text-[11px] text-slate-400 hover:text-slate-600 shrink-0"
                >
                  Hide EN
                </button>
              </div>
            )}
          </section>
        )}

        {/* No match state */}
        {assistantState === 'not_found' && (
          <section className="rounded-2xl bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-500/40 p-5 text-center space-y-2">
            <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto" />
            <h2 className="text-sm font-semibold">No confident match found</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Try speaking a few more distinctive words from the verse clearly in Telugu or English.
            </p>
          </section>
        )}

        {/* Alternative Matches */}
        {matchResult?.alternatives?.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Alternative Matching Verses
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {matchResult.alternatives.map((alt) => (
                <button
                  key={`${alt.label}-${alt.score}`}
                  type="button"
                  onClick={() => handleSelectVerse(alt)}
                  className="text-left p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-amber-500/60 transition space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-amber-700 dark:text-amber-400 font-telugu">
                      {alt.teLabel || alt.label}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400">
                      {Math.round((alt.score || 0) * 100)}%
                    </span>
                  </div>
                  <p className="text-xs font-telugu text-slate-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                    {alt.verses?.map((v) => v.te || v.en).filter(Boolean).join(' ')}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
