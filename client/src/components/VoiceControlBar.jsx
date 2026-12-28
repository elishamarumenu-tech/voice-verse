import React, { useState } from 'react';
import { Mic, MicOff, AlertTriangle, CheckCircle2, Sparkles, Send, X } from 'lucide-react';

export default function VoiceControlBar({
  voice,
  feedback,
  onClearFeedback,
  onSelectSuggestion,
  onSimulateUtterance,
  compact = false
}) {
  const [testInput, setTestInput] = useState('');
  const [showSimulator, setShowSimulator] = useState(false);

  const handleSimulateSubmit = (e) => {
    e.preventDefault();
    const text = testInput.trim();
    if (!text) return;
    onSimulateUtterance?.(text, 0.95);
    setTestInput('');
  };

  const statusTone =
    feedback?.type === 'reference' || feedback?.type === 'command'
      ? 'emerald'
      : feedback?.type === 'ambiguous' || feedback?.type === 'not_found'
        ? 'amber'
        : null;

  return (
    <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Mic Toggle Button */}
        <button
          type="button"
          onClick={voice.toggle}
          className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition shrink-0 ${
            voice.isListening
              ? 'bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/25'
              : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
          }`}
        >
          {voice.isListening && (
            <span className="absolute inset-0 rounded-xl bg-red-500/60 mic-pulse-ring pointer-events-none" />
          )}
          {voice.isListening ? (
            <>
              <MicOff className="w-4 h-4 relative z-10" />
              <span className="relative z-10">Stop Mic</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span>Start Voice</span>
            </>
          )}
        </button>

        {/* Language Switch */}
        <div className="flex items-center p-0.5 rounded-lg bg-zinc-950 border border-zinc-800 shrink-0">
          {[
            { id: 'en-IN', label: 'EN (en-IN)' },
            { id: 'te-IN', label: 'తెలుగు (te-IN)' }
          ].map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => voice.setLang(l.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                voice.lang === l.id
                  ? 'bg-zinc-800 text-amber-300'
                  : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Live Transcript */}
        <div className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-zinc-950/90 border border-zinc-800/80 text-sm flex items-center gap-2 overflow-hidden">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              voice.isListening ? 'bg-red-500 animate-pulse' : 'bg-zinc-600'
            }`}
          />
          <span className={`truncate ${voice.interimTranscript ? 'text-amber-300 italic' : 'text-zinc-300'}`}>
            {voice.interimTranscript || voice.lastFinal || (
              voice.isListening
                ? 'Listening continuously… say "John 3 16" or "తర్వాత వచనం"'
                : 'Mic off — press Start Voice or shortcut M'
            )}
          </span>
        </div>

        {/* Voice Command Tester toggle (great for silent testing / rehearsals) */}
        {!compact && onSimulateUtterance && (
          <button
            type="button"
            onClick={() => setShowSimulator((s) => !s)}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition shrink-0"
            title="Test a voice transcript without speaking"
          >
            Test Voice
          </button>
        )}
      </div>

      {/* Optional transcript test bar */}
      {showSimulator && onSimulateUtterance && (
        <form onSubmit={handleSimulateSubmit} className="flex gap-2">
          <input
            type="text"
            value={testInput}
            onChange={(e) => setTestInput(e.target.value)}
            placeholder='Type a spoken phrase e.g. "First Corinthians 13 4 to 7", "next verse", "యోహాను 3 16", "John 3 99"'
            className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-medium text-zinc-950 transition"
          >
            <Send className="w-3 h-3" />
            Send
          </button>
        </form>
      )}

      {/* Warnings / Errors */}
      {(!voice.supported || !voice.secureContext || voice.error) && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            {voice.error ||
              (!voice.supported
                ? 'Web Speech API is unavailable in this browser. Use Chrome/Edge or the manual search box.'
                : 'Insecure HTTP origin detected — mobile/LAN microphones require HTTPS.')}
          </span>
        </div>
      )}

      {/* Parsed Feedback & Suggestions */}
      {feedback && (
        <div
          className={`flex flex-col gap-2 px-3 py-2 rounded-lg border text-xs ${
            statusTone === 'emerald'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {statusTone === 'emerald' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              )}
              <span className="truncate">
                {feedback.applied
                  ? `Displayed: ${feedback.label} (heard "${feedback.raw}")`
                  : `${feedback.reason || 'Could not match verse.'} Display unchanged.`}
              </span>
            </div>
            {onClearFeedback && (
              <button
                type="button"
                onClick={onClearFeedback}
                className="p-0.5 rounded hover:bg-white/10"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {feedback.suggestions?.length > 0 && !feedback.applied && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-amber-300/80">Suggestions:</span>
              {feedback.suggestions.map((s) => (
                <button
                  key={`${s.label}-${s.score}`}
                  type="button"
                  onClick={() => onSelectSuggestion?.(s.reference)}
                  className="px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 border border-amber-500/40 font-medium transition"
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
