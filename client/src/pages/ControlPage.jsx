import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Eraser, Star, Upload, Lock,
  AlertCircle, QrCode, Monitor, Wifi, WifiOff, Palette, Keyboard,
  Sparkles, User, Sun, Moon
} from 'lucide-react';
import { fetchBibles, fetchBooks, fetchVerse, saveUserHistory, toggleUserFavourite } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { generateRoomCode, getSavedRoom, saveRoom } from '../lib/storage.js';
import { useRoomSync } from '../hooks/useRoomSync.js';
import { useVoice } from '../hooks/useVoice.js';
import { useShortcuts } from '../hooks/useShortcuts.js';
import VerseCanvas from '../components/VerseCanvas.jsx';
import VoiceControlBar from '../components/VoiceControlBar.jsx';
import ManualLookup from '../components/ManualLookup.jsx';
import HistoryFavPanel from '../components/HistoryFavPanel.jsx';
import ImportBibleModal from '../components/ImportBibleModal.jsx';
import PairModal from '../components/PairModal.jsx';
import ThemeEditor from '../components/ThemeEditor.jsx';
import ShortcutsModal from '../components/ShortcutsModal.jsx';

export default function ControlPage() {
  const { user, isAdmin, uiTheme, toggleUiTheme } = useAuth();
  const searchInputRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const roomCode = useMemo(() => {
    const fromUrl = searchParams.get('room');
    if (fromUrl) return fromUrl.trim().toUpperCase();
    return getSavedRoom() || generateRoomCode();
  }, [searchParams]);

  useEffect(() => {
    saveRoom(roomCode);
    if (!searchParams.get('room')) {
      setSearchParams({ room: roomCode }, { replace: true });
    }
  }, [roomCode, searchParams, setSearchParams]);

  const {
    roomState,
    isConnected,
    voiceFeedback,
    clearVoiceFeedback,
    setVerse,
    stepVerse,
    setCleared,
    setDisplayMode,
    updateTheme,
    toggleFavourite,
    clearHistory,
    sendVoiceUtterance
  } = useRoomSync(roomCode, 'control');

  const voice = useVoice({
    onUtterance: (transcript, confidence) => {
      sendVoiceUtterance(transcript, confidence);
    }
  });

  const [books, setBooks] = useState([]);
  const [biblesInfo, setBiblesInfo] = useState({ translations: [], hasEnglish: false, hasTelugu: false });
  const [showImport, setShowImport] = useState(false);
  const [showPair, setShowPair] = useState(false);
  const [showTheme, setShowTheme] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [biblesRes, booksRes] = await Promise.all([fetchBibles(), fetchBooks()]);
      setBiblesInfo(biblesRes);
      setBooks(booksRes.books || []);
      setErrorBanner('');
    } catch (err) {
      setErrorBanner(err.message || 'Cannot reach Voice Verse backend.');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Operator keyboard shortcuts (disabled automatically while typing in inputs)
  const anyModalOpen = showImport || showPair || showTheme || showShortcuts;
  useShortcuts({
    onNext: () => !anyModalOpen && stepVerse(1),
    onPrev: () => !anyModalOpen && stepVerse(-1),
    onClear: () => {
      if (anyModalOpen) {
        setShowImport(false);
        setShowPair(false);
        setShowTheme(false);
        setShowShortcuts(false);
      } else {
        setCleared(true);
      }
    },
    onToggleMic: () => !anyModalOpen && voice.toggle(),
    onFocusSearch: () => !anyModalOpen && searchInputRef.current?.focus(),
    onMode: (mode) => !anyModalOpen && setDisplayMode(mode),
    onHelp: () => setShowShortcuts((s) => !s)
  });

  const activeVerse = roomState.verse;
  const cleared = roomState.cleared;
  const displayMode = roomState.displayMode || 'en';
  const history = roomState.history || [];
  const favourites = roomState.favourites || [];

  const isActiveFav =
    !cleared && activeVerse ? favourites.some((f) => f.label === activeVerse.label) : false;

  const handleOpenDisplay = () => {
    window.open(`/display?room=${encodeURIComponent(roomCode)}`, 'voice-verse-display', 'noopener');
  };

  const handleSelectSuggestion = async (ref) => {
    try {
      const payload = await fetchVerse(ref.bookId, ref.chapter, ref.verseStart, ref.verseEnd);
      setVerse(payload);
      clearVoiceFeedback();
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-zinc-950 text-zinc-100 lg:overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 min-h-14 px-4 py-2 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to="/" className="font-serif font-bold text-lg tracking-tight text-amber-400 shrink-0">
            Voice Verse
          </Link>
          <span className="hidden xl:inline-block text-xs px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400">
            Operator
          </span>
          <span
            className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${
              isConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
            title="Room connection status"
          >
            {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            <span className="font-mono">{roomCode}</span>
          </span>
        </div>

        {/* Translation Display Mode Switch */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-900 border border-zinc-800">
          {[
            { id: 'en', label: 'EN' },
            { id: 'te', label: 'తెలుగు' },
            { id: 'both', label: 'Both' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setDisplayMode(m.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                displayMode === m.id
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowTheme(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition"
            title="Customize Display Theme & Layout"
          >
            <Palette className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden md:inline">Theme</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPair(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition"
          >
            <QrCode className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Pair</span>
            <span className="text-[10px] px-1 rounded bg-zinc-800 text-zinc-400">
              {roomState.connected?.displays || 0} TV
            </span>
          </button>
          <button
            type="button"
            onClick={handleOpenDisplay}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition"
            title="Open Projector Display in new window"
          >
            <Monitor className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Display</span>
          </button>
          <Link
            to="/voice"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 transition"
            title="Open Smart Telugu Voice Assistant"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Smart Voice</span>
          </Link>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition"
              title="Admin: Upload or update permanently protected Bible JSON"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden lg:inline">Admin Bible</span>
            </button>
          ) : (
            <span
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
              title="Telugu Bible is permanently protected (read-only for normal users)"
            >
              <Lock className="w-3 h-3" />
              Bible Locked
            </span>
          )}
          <button
            type="button"
            onClick={toggleUiTheme}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-zinc-100 transition"
            title="Toggle light/dark theme"
          >
            {uiTheme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <Link
            to={user ? '/profile' : '/login'}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs transition"
            title={user ? `Signed in as ${user.email}` : 'Sign in with email'}
          >
            <User className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setShowShortcuts(true)}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-zinc-100 transition"
            title="Keyboard shortcuts (?)"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {errorBanner && (
        <div className="shrink-0 px-4 py-2 bg-red-500/10 border-b border-red-500/30 text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Voice Control Bar */}
      <div className="shrink-0 px-4 pt-3">
        <VoiceControlBar
          voice={voice}
          feedback={voiceFeedback}
          onClearFeedback={clearVoiceFeedback}
          onSelectSuggestion={handleSelectSuggestion}
          onSimulateUtterance={sendVoiceUtterance}
        />
      </div>

      {/* Main Split Workspace */}
      <main className="flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 lg:overflow-hidden">
        {/* Left: Search & Dropdowns */}
        <section className="lg:col-span-6 xl:col-span-5 flex flex-col min-h-[420px] lg:min-h-0">
          <ManualLookup
            books={books}
            searchInputRef={searchInputRef}
            onSelectVerse={(v) => {
              setVerse(v);
              if (user && v) saveUserHistory(v).catch(() => {});
            }}
            displayMode={displayMode}
          />
        </section>

        {/* Right: Live Verse Preview + Controls + History/Favourites */}
        <section className="lg:col-span-6 xl:col-span-7 flex flex-col gap-4 lg:min-h-0">
          {/* Preview Card */}
          <div className="flex flex-col gap-2 shrink-0">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Live Preview (Synced to /display)</span>
              <span className="truncate text-amber-400 font-medium">
                {cleared ? 'Cleared' : (activeVerse?.label || 'No verse selected')}
              </span>
            </div>
            <div className="aspect-video max-h-[300px] w-full rounded-xl overflow-hidden border border-zinc-800 shadow-lg bg-zinc-950">
              <VerseCanvas
                verse={activeVerse}
                displayMode={displayMode}
                theme={roomState.theme}
                cleared={cleared}
                compact
                emptyLabel="Search, speak, or pick a verse to display"
              />
            </div>

            {/* Playback Controls */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => stepVerse(-1)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-sm font-medium text-zinc-100 transition"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => stepVerse(1)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-sm font-semibold text-zinc-950 transition"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCleared(true)}
                className="flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-zinc-900 hover:bg-red-500/20 hover:border-red-500/40 hover:text-red-300 border border-zinc-800 text-sm font-medium text-zinc-300 transition"
              >
                <Eraser className="w-4 h-4" />
                Clear
              </button>
              <button
                type="button"
                disabled={!activeVerse || cleared}
                onClick={() => {
                  toggleFavourite(activeVerse);
                  if (user && activeVerse) toggleUserFavourite(activeVerse).catch(() => {});
                }}
                title={isActiveFav ? 'Remove from favourites' : 'Save to favourites'}
                className={`p-2.5 rounded-xl border transition disabled:opacity-40 ${
                  isActiveFav
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                }`}
              >
                <Star className={`w-4 h-4 ${isActiveFav ? 'fill-amber-400' : ''}`} />
              </button>
            </div>
          </div>

          {/* History & Favourites */}
          <div className="min-h-[220px] flex-1 lg:min-h-0">
            <HistoryFavPanel
              history={history}
              favourites={favourites}
              activeLabel={cleared ? '' : activeVerse?.label}
              onSelect={setVerse}
              onToggleFav={toggleFavourite}
              onClearHistory={clearHistory}
            />
          </div>
        </section>
      </main>

      {isAdmin && (
        <ImportBibleModal
          isOpen={showImport}
          onClose={() => setShowImport(false)}
          onImported={() => {
            loadData();
            if (activeVerse?.reference) {
              const r = activeVerse.reference;
              fetchVerse(r.bookId, r.chapter, r.verseStart, r.verseEnd)
                .then((payload) => setVerse(payload))
                .catch(() => {});
            }
          }}
        />
      )}

      <PairModal
        isOpen={showPair}
        onClose={() => setShowPair(false)}
        roomCode={roomCode}
        connected={roomState.connected}
      />

      <ThemeEditor
        isOpen={showTheme}
        onClose={() => setShowTheme(false)}
        theme={roomState.theme}
        onUpdateTheme={updateTheme}
      />

      <ShortcutsModal
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />
    </div>
  );
}
