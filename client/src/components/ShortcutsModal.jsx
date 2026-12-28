import React from 'react';
import { X, Keyboard } from 'lucide-react';

const SHORTCUTS = [
  { keys: '→  /  ↓  /  Space', action: 'Next verse' },
  { keys: '←  /  ↑', action: 'Previous verse' },
  { keys: 'C  /  Esc', action: 'Clear / blank display' },
  { keys: 'M', action: 'Start / stop voice microphone' },
  { keys: '/  or  F', action: 'Focus manual search box' },
  { keys: '1', action: 'Display English only (EN)' },
  { keys: '2', action: 'Display Telugu only (తెలుగు)' },
  { keys: '3', action: 'Display Both (English + Telugu)' },
  { keys: '?', action: 'Toggle this shortcuts modal' }
];

export default function ShortcutsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Keyboard Shortcuts</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 divide-y divide-zinc-800/70">
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-zinc-300">{s.action}</span>
              <kbd className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-xs font-mono text-amber-300">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
