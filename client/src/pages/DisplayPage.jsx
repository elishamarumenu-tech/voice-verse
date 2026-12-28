import React, { useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useRoomSync } from '../hooks/useRoomSync.js';
import { getSavedRoom, saveRoom } from '../lib/storage.js';
import VerseCanvas from '../components/VerseCanvas.jsx';

/**
 * Full-screen projector / TV display page.
 * Intentionally has ZERO visible controls — double-clicking toggles browser fullscreen.
 */
export default function DisplayPage() {
  const [searchParams] = useSearchParams();
  const roomCode = useMemo(() => {
    const fromUrl = searchParams.get('room');
    if (fromUrl) return fromUrl.trim().toUpperCase();
    return getSavedRoom() || '1001';
  }, [searchParams]);

  useEffect(() => {
    if (roomCode) saveRoom(roomCode);
  }, [roomCode]);

  const { roomState } = useRoomSync(roomCode, 'display');

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      className="fixed inset-0 w-screen h-screen overflow-hidden cursor-none select-none bg-black"
      onDoubleClick={toggleFullscreen}
      title=""
    >
      <VerseCanvas
        verse={roomState.verse}
        displayMode={roomState.displayMode}
        theme={roomState.theme}
        cleared={roomState.cleared}
      />
    </div>
  );
}
