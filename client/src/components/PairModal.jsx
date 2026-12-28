import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Check, ExternalLink, Smartphone, Monitor } from 'lucide-react';

export default function PairModal({ isOpen, onClose, roomCode, connected = {} }) {
  const [copiedKey, setCopiedKey] = useState('');

  const { remoteUrl, displayUrl } = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const enc = encodeURIComponent(roomCode || '');
    return {
      remoteUrl: `${origin}/remote?room=${enc}`,
      displayUrl: `${origin}/display?room=${enc}`
    };
  }, [roomCode]);

  if (!isOpen) return null;

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">Pair Devices</h2>
            <p className="text-xs text-zinc-400">
              Room code <span className="font-mono text-amber-400 font-semibold">{roomCode}</span> ·{' '}
              {connected.displays || 0} display(s), {connected.remotes || 0} remote(s), {connected.controls || 0} operator(s)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Remote QR */}
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col items-center text-center gap-3">
            <div className="flex items-center gap-1.5 text-sm font-medium text-emerald-400">
              <Smartphone className="w-4 h-4" />
              Phone Remote (/remote)
            </div>
            <div className="p-3 rounded-xl bg-white">
              <QRCodeSVG value={remoteUrl} size={156} level="M" />
            </div>
            <p className="text-xs text-zinc-400">
              Scan on a phone to control verses by voice. Requires HTTPS for phone microphones.
            </p>
            <div className="w-full flex gap-2">
              <button
                type="button"
                onClick={() => copyText(remoteUrl, 'remote')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition"
              >
                {copiedKey === 'remote' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'remote' ? 'Copied' : 'Copy Link'}
              </button>
              <a
                href={remoteUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                title="Open remote in new tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Display QR */}
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-col items-center text-center gap-3">
            <div className="flex items-center gap-1.5 text-sm font-medium text-sky-400">
              <Monitor className="w-4 h-4" />
              Projector Display (/display)
            </div>
            <div className="p-3 rounded-xl bg-white">
              <QRCodeSVG value={displayUrl} size={156} level="M" />
            </div>
            <p className="text-xs text-zinc-400">
              Open full-screen on your projector, TV, or secondary monitor. No controls shown.
            </p>
            <div className="w-full flex gap-2">
              <button
                type="button"
                onClick={() => copyText(displayUrl, 'display')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition"
              >
                {copiedKey === 'display' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'display' ? 'Copied' : 'Copy Link'}
              </button>
              <a
                href={displayUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                title="Open display in new tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
