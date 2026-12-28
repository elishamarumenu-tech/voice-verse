import React, { useState } from 'react';
import { History, Star, Trash2 } from 'lucide-react';

export default function HistoryFavPanel({
  history = [],
  favourites = [],
  activeLabel = '',
  onSelect,
  onToggleFav,
  onClearHistory
}) {
  const [tab, setTab] = useState('history');
  const items = tab === 'history' ? history : favourites;
  const favSet = new Set(favourites.map((f) => f.label));

  return (
    <div className="flex flex-col h-full min-h-0 bg-zinc-900/60 border border-zinc-800/80 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-2 pt-2 border-b border-zinc-800/80">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition ${
              tab === 'history'
                ? 'border-amber-500 text-amber-300 bg-zinc-800/40'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            History
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
              {history.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('favourites')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition ${
              tab === 'favourites'
                ? 'border-amber-500 text-amber-300 bg-zinc-800/40'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            Favourites
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
              {favourites.length}
            </span>
          </button>
        </div>

        {tab === 'history' && history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            title="Clear history"
            className="p-1.5 mr-1 mb-1 rounded-md text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-zinc-800/50">
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-zinc-500">
            {tab === 'history'
              ? 'Verses you display will appear here.'
              : 'Click the star icon on a verse to save favourites.'}
          </div>
        ) : (
          items.map((item) => {
            const isFav = favSet.has(item.label);
            const isActive = item.label === activeLabel;
            return (
              <div
                key={item.label}
                className={`flex items-start gap-2 px-3 py-2.5 hover:bg-zinc-800/60 transition ${
                  isActive ? 'bg-amber-500/10' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="text-xs font-semibold text-amber-400">{item.label}</div>
                  <div className="text-xs text-zinc-400 truncate mt-0.5">
                    {item.verses?.map((v) => v.en || v.te).filter(Boolean).join(' ')}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFav(item)}
                  title={isFav ? 'Remove from favourites' : 'Add to favourites'}
                  className={`p-1 rounded transition shrink-0 ${
                    isFav ? 'text-amber-400' : 'text-zinc-600 hover:text-zinc-300'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
