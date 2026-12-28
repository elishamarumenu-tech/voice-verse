import React, { useMemo, useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Mic, MicOff, ChevronLeft, ChevronRight, Eraser, Wifi, WifiOff,
  AlertTriangle, CheckCircle2, Sparkles, SlidersHorizontal, Send
} from 'lucide-react';
import { useRoomSync } from '../hooks/useRoomSync.js';
import { useVoice } from '../hooks/useVoice.js';
import { fetchVerse } from '../lib/api.js';
import { getSavedRoom, saveRoom } from '../lib/storage.js';

export default function RemotePage() {
  const [searchParams] = useSearchParams();
  const roomCode = useMemo(() => {
    const fromUrl = searchParams.get('room');
    if (fromUrl) return fromUrl.trim().toUpperCase();
    return getSavedRoom() || '1001';
  }, [searchParams]);

  const [manualText, setManualText] = useState('');

  useEffect(() => {
    if (roomCode) saveRoom(roomCode);
  }, [roomCode]);

  const {
    roomState,
    isConnected,
    voiceFeedback,
    setVerse,
    stepVerse,
    setCleared,
    setDisplayMode,
    sendVoiceUtterance
  } = useRoomSync(roomCode, 'remote');

  const voice = useVoice({
    onUtterance: (transcript, confidence) => {
      sendVoiceUtterance(transcript, confidence);
    }
  });

  const handleSuggestionTap = async (ref) => {
    try {
      const payload = await fetchVerse(ref.bookId, ref.chapter, ref.verseStart, ref.verseEnd);
      setVerse(payload);
    } catch {
      // Ignore
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const text = manualText.trim();
    if (!text) return;
    sendVoiceUtterance(text, 0.98);
    setManualText('');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between p-4 max-w-md mx-auto">
      {/* Top Status Bar */}
      <header className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <Link to="/" className="font-serif font-bold text-amber-400 text-lg">
            Voice Verse
          </Link>
          <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300">
            #{roomCode}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 text-xs ${
              isConnected ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {isConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {roomState.connected?.displays || 0} TV
          </span>
          <Link
            to={`/control?room=${encodeURIComponent(roomCode)}`}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
            title="Open Operator Console"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Center Display Status & Huge Mic Button */}
      <main className="flex-1 flex flex-col items-center justify-center gap-6 py-6">
        {/* Current On-Screen Verse */}
        <div className="w-full p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 text-center space-y-1.5 min-h-[104px] flex flex-col justify-center">
          <div className="text-[11px] uppercase tracking-widest text-zinc-500">
            {roomState.cleared ? 'Screen Cleared' : 'Now Showing'}
          </div>
          {!roomState.cleared && roomState.verse ? (
            <>
              <div className="text-lg font-semibold text-amber-400">
                {roomState.verse.label}
              </div>
              <p className="text-xs text-zinc-300 line-clamp-2">
                {roomState.verse.verses?.map((v) => v.en || v.te).filter(Boolean).join(' ')}
              </p>
            </>
          ) : (
            <div className="text-sm text-zinc-500 italic">
              {roomState.cleared ? 'Display is blank' : 'Waiting for verse…'}
            </div>
          )}
        </div>

        {/* Language Toggle */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
          {[
            { id: 'en-IN', label: 'English (IN)' },
            { id: 'te-IN', label: 'తెలుగు (IN)' }
          ].map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => voice.setLang(l.id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition ${
                voice.lang === l.id
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Huge Mobile Mic Button */}
        <button
          type="button"
          onClick={voice.toggle}
          aria-label={voice.isListening ? 'Stop listening' : 'Start listening'}
          className={`relative w-44 h-44 rounded-full flex flex-col items-center justify-center gap-2 transition active:scale-95 shadow-2xl ${
            voice.isListening
              ? 'bg-red-500 text-white shadow-red-500/40'
              : 'bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 shadow-amber-500/30'
          }`}
        >
          {voice.isListening && (
            <span className="absolute inset-0 rounded-full bg-red-500/50 mic-pulse-ring pointer-events-none" />
          )}
          {voice.isListening ? (
            <MicOff className="w-14 h-14 relative z-10" />
          ) : (
            <Mic className="w-14 h-14" />
          )}
          <span className="text-sm font-bold tracking-wide uppercase relative z-10">
            {voice.isListening ? 'Listening…' : 'Tap to Speak'}
          </span>
        </button>

        {/* Live Transcript & Feedback */}
        <div className="w-full space-y-2">
          <div className="px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-center text-sm min-h-[44px] flex items-center justify-center">
            <span className={voice.interimTranscript ? 'text-amber-300 italic' : 'text-zinc-300'}>
              {voice.interimTranscript || voice.lastFinal || 'Say "John 3 16", "next verse", or "తర్వాత వచనం"'}
            </span>
          </div>

          {(!voice.secureContext || !voice.supported || voice.error) && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {voice.error ||
                  (!voice.secureContext
                    ? 'HTTPS is required for phone microphones. Open via HTTPS or use quick text below.'
                    : 'Speech API unavailable in this browser.')}
              </span>
            </div>
          )}

          {voiceFeedback && (
            <div
              className={`p-3 rounded-xl border text-xs space-y-2 ${
                voiceFeedback.applied
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {voiceFeedback.applied ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                )}
                <span>
                  {voiceFeedback.applied
                    ? `Shown: ${voiceFeedback.label}`
                    : `${voiceFeedback.reason || 'Low confidence.'} Display unchanged.`}
                </span>
              </div>
              {voiceFeedback.suggestions?.length > 0 && !voiceFeedback.applied && (
                <div className="flex flex-wrap gap-1.5">
                  {voiceFeedback.suggestions.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => handleSuggestionTap(s.reference)}
                      className="px-3 py-1 rounded-full bg-zinc-900 text-amber-200 border border-amber-500/40 font-medium"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Fallback text command */}
        <form onSubmit={handleManualSubmit} className="w-full flex gap-2">
          <input
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder='Type reference e.g. "Psalm 23 1"'
            className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="px-3.5 rounded-xl bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-zinc-200 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </main>

      {/* Bottom Quick Action Bar */}
      <footer className="space-y-2.5 pt-3 border-t border-zinc-800">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => stepVerse(-1)}
            className="flex flex-col items-center justify-center gap-1 py-3 rounded-xl bg-zinc-900 active:bg-zinc-800 border border-zinc-800 text-xs font-medium"
          >
            <ChevronLeft className="w-5 h-5" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => stepVerse(1)}
            className="flex flex-col items-center justify-center gap-1 py-3 rounded-xl bg-amber-500 active:bg-amber-400 text-zinc-950 text-xs font-bold"
          >
            <ChevronRight className="w-5 h-5" />
            Next
          </button>
          <button
            type="button"
            onClick={() => setCleared(!roomState.cleared)}
            className={`flex flex-col items-center justify-center gap-1 py-3 rounded-xl border text-xs font-medium ${
              roomState.cleared
                ? 'bg-red-500/20 border-red-500/40 text-red-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-200'
            }`}
          >
            <Eraser className="w-5 h-5" />
            {roomState.cleared ? 'Show' : 'Clear'}
          </button>
        </div>

        {/* EN / TE / Both quick switch */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
          {[
            { id: 'en', label: 'EN' },
            { id: 'te', label: 'తెలుగు' },
            { id: 'both', label: 'Both' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setDisplayMode(m.id)}
              className={`py-1.5 rounded-lg text-xs font-medium transition ${
                roomState.displayMode === m.id
                  ? 'bg-zinc-700 text-amber-300'
                  : 'text-zinc-500'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}
