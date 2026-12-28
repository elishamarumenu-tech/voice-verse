import React, { useState, useEffect } from 'react';
import { Search, BookOpen, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { searchBible, fetchChapter } from '../lib/api.js';

export default function ManualLookup({
  books = [],
  searchInputRef,
  onSelectVerse,
  displayMode = 'en'
}) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);

  const [selectedBookId, setSelectedBookId] = useState('JHN');
  const [selectedChapter, setSelectedChapter] = useState(3);
  const [selectedVerse, setSelectedVerse] = useState(16);
  const [chapterData, setChapterData] = useState(null);
  const [loadingChapter, setLoadingChapter] = useState(false);

  const selectedBook = books.find((b) => b.id === selectedBookId) || books[0];
  const chapterCount = selectedBook?.chapters || 1;
  const verseCount =
    selectedBook?.chapterVerseCounts?.[selectedChapter - 1] ||
    chapterData?.verses?.length ||
    1;

  // Load chapter preview list when book/chapter changes
  useEffect(() => {
    if (!selectedBookId || !selectedChapter) return;
    let active = true;
    setLoadingChapter(true);
    fetchChapter(selectedBookId, selectedChapter)
      .then((data) => {
        if (!active) return;
        setChapterData(data);
        if (selectedVerse > data.verses.length) setSelectedVerse(1);
      })
      .catch(() => {
        if (active) setChapterData(null);
      })
      .finally(() => {
        if (active) setLoadingChapter(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBookId, selectedChapter]);

  // Debounced manual search (references + keywords)
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResult(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchBible(trimmed, 'all', 25);
        setSearchResult(res);
      } catch {
        setSearchResult({ mode: 'error', results: [] });
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    try {
      const res = await searchBible(trimmed, 'all', 25);
      setSearchResult(res);
      if (res.mode === 'reference' && res.results?.[0]) {
        onSelectVerse(res.results[0]);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleShowDropdownVerse = () => {
    const vObj = chapterData?.verses?.find((v) => v.number === selectedVerse);
    if (!vObj || !selectedBook) return;
    onSelectVerse({
      reference: {
        bookId: selectedBook.id,
        bookName: selectedBook.name,
        teName: selectedBook.teName,
        chapter: selectedChapter,
        verseStart: selectedVerse,
        verseEnd: selectedVerse
      },
      label: `${selectedBook.name} ${selectedChapter}:${selectedVerse}`,
      teLabel: `${selectedBook.teName} ${selectedChapter}:${selectedVerse}`,
      chapterVerseCount: chapterData.verses.length,
      verses: [vObj]
    });
  };

  const handleBookChange = (newBookId) => {
    setSelectedBookId(newBookId);
    setSelectedChapter(1);
    setSelectedVerse(1);
  };

  const handleChapterChange = (newChapter) => {
    setSelectedChapter(Number(newChapter));
    setSelectedVerse(1);
  };

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      {/* Search box */}
      <form onSubmit={handleSubmit} className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={searchInputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search "John 3:16", "యోహాను 3 16" or keyword…'
          className="w-full pl-10 pr-24 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/70 focus:ring-1 focus:ring-amber-500/40 transition"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {searching && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSearchResult(null);
              }}
              className="text-xs px-2 py-1 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
            >
              Clear
            </button>
          )}
          <button
            type="submit"
            className="text-xs font-medium px-2.5 py-1 rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 transition"
          >
            Go
          </button>
        </div>
      </form>

      {/* Book / Chapter / Verse Dropdowns */}
      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-6 sm:col-span-6">
          <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Book</label>
          <select
            value={selectedBookId}
            onChange={(e) => handleBookChange(e.target.value)}
            className="w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
          >
            <optgroup label="Old Testament">
              {books.filter((b) => b.testament === 'OT').map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {displayMode !== 'en' && b.teName ? `(${b.teName})` : ''}
                </option>
              ))}
            </optgroup>
            <optgroup label="New Testament">
              {books.filter((b) => b.testament === 'NT').map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {displayMode !== 'en' && b.teName ? `(${b.teName})` : ''}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="col-span-3 sm:col-span-2">
          <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Ch.</label>
          <select
            value={selectedChapter}
            onChange={(e) => handleChapterChange(e.target.value)}
            className="w-full px-2 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
          >
            {Array.from({ length: chapterCount }, (_, i) => i + 1).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="col-span-3 sm:col-span-2">
          <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Verse</label>
          <select
            value={selectedVerse}
            onChange={(e) => setSelectedVerse(Number(e.target.value))}
            className="w-full px-2 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
          >
            {Array.from({ length: verseCount }, (_, i) => i + 1).map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div className="col-span-12 sm:col-span-2 flex items-end">
          <button
            type="button"
            onClick={handleShowDropdownVerse}
            className="w-full flex items-center justify-center gap-1 py-2 px-3 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-sm font-medium text-zinc-100 transition border border-zinc-700 hover:border-amber-500"
          >
            Show
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Results area: search results when query active, else chapter verses */}
      <div className="flex-1 min-h-0 overflow-y-auto rounded-xl bg-zinc-900/60 border border-zinc-800/80 divide-y divide-zinc-800/60">
        {query.trim() ? (
          searchResult ? (
            <>
              {/* Suggestions banner when ambiguous or not exact */}
              {searchResult.parsed?.suggestions?.length > 0 && searchResult.mode !== 'reference' && (
                <div className="p-3 bg-amber-500/5">
                  <div className="flex items-center gap-1.5 text-xs text-amber-300 mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{searchResult.parsed.reason || 'Did you mean:'}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {searchResult.parsed.suggestions.map((s) => (
                      <button
                        key={`${s.label}`}
                        type="button"
                        onClick={() => {
                          const r = s.reference;
                          setQuery(`${r.bookName} ${r.chapter}:${r.verseStart}`);
                        }}
                        className="text-xs px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-zinc-200 transition border border-zinc-700"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResult.results?.length > 0 ? (
                searchResult.results.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onSelectVerse(item)}
                    className="w-full text-left px-4 py-3 hover:bg-zinc-800/70 transition group"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-amber-400">
                        {item.label}
                        {item.teLabel && displayMode !== 'en' && (
                          <span className="text-zinc-400 font-telugu font-normal ml-2">{item.teLabel}</span>
                        )}
                      </span>
                      <span className="text-[11px] text-zinc-500 opacity-0 group-hover:opacity-100 transition">
                        Click to display
                      </span>
                    </div>
                    <p className="text-sm text-zinc-200 leading-relaxed line-clamp-2">
                      {item.verses.map((v) => v.en || v.te).filter(Boolean).join(' ')}
                    </p>
                  </button>
                ))
              ) : (
                <div className="px-4 py-10 text-center text-sm text-zinc-500">
                  No matching verses found for “{query}”.
                </div>
              )}
            </>
          ) : (
            <div className="px-4 py-8 text-center text-sm text-zinc-500">Searching…</div>
          )
        ) : (
          <>
            <div className="sticky top-0 z-10 px-4 py-2 bg-zinc-900/95 backdrop-blur border-b border-zinc-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                {selectedBook?.name} {selectedChapter}
              </span>
              <span className="text-[11px] text-zinc-500">
                {chapterData ? `${chapterData.verses.length} verses` : ''}
              </span>
            </div>

            {loadingChapter ? (
              <div className="px-4 py-10 text-center text-sm text-zinc-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" /> Loading chapter…
              </div>
            ) : chapterData?.verses?.length ? (
              chapterData.verses.map((v) => (
                <button
                  key={v.number}
                  type="button"
                  onClick={() => {
                    setSelectedVerse(v.number);
                    onSelectVerse({
                      reference: {
                        bookId: chapterData.bookId,
                        bookName: chapterData.bookName,
                        teName: chapterData.teName,
                        chapter: chapterData.chapter,
                        verseStart: v.number,
                        verseEnd: v.number
                      },
                      label: `${chapterData.bookName} ${chapterData.chapter}:${v.number}`,
                      teLabel: `${chapterData.teName} ${chapterData.chapter}:${v.number}`,
                      chapterVerseCount: chapterData.verses.length,
                      verses: [v]
                    });
                  }}
                  className={`w-full text-left px-4 py-2.5 hover:bg-zinc-800/70 transition flex gap-3 items-start ${
                    v.number === selectedVerse ? 'bg-amber-500/5 border-l-2 border-amber-500' : ''
                  }`}
                >
                  <span className="text-xs font-semibold text-amber-400/90 w-6 shrink-0 pt-0.5 tabular-nums">
                    {v.number}
                  </span>
                  <div className="flex-1 min-w-0 space-y-1">
                    {(displayMode === 'en' || displayMode === 'both' || !v.te) && v.en && (
                      <p className="text-sm text-zinc-200 leading-relaxed">{v.en}</p>
                    )}
                    {(displayMode === 'te' || displayMode === 'both') && v.te && (
                      <p className="text-sm text-zinc-300 font-telugu leading-relaxed">{v.te}</p>
                    )}
                  </div>
                </button>
              ))
            ) : (
              <div className="px-4 py-10 text-center text-sm text-zinc-500">
                Select a book and chapter to browse verses.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
