import { useState, useEffect, useCallback, useRef } from 'react';
import { getSocket } from '../lib/socket.js';
import { DEFAULT_THEME } from '../../../shared/themes.js';

const INITIAL_STATE = {
  code: '',
  verse: null,
  displayMode: 'en',
  cleared: false,
  theme: DEFAULT_THEME,
  history: [],
  favourites: [],
  lastCommand: null,
  connected: { total: 0, displays: 0, controls: 0, remotes: 0 }
};

export function useRoomSync(roomCode, role = 'control') {
  const [roomState, setRoomState] = useState({ ...INITIAL_STATE, code: roomCode });
  const [isConnected, setIsConnected] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!roomCode) return;
    const socket = getSocket();
    socketRef.current = socket;

    const join = () => {
      socket.emit('room:join', { roomCode, role }, (res) => {
        if (res?.ok && res.state) setRoomState(res.state);
      });
    };

    const onConnect = () => {
      setIsConnected(true);
      join();
    };
    const onDisconnect = () => setIsConnected(false);
    const onState = (state) => {
      if (state) setRoomState(state);
    };
    const onVoiceFeedback = (feedback) => {
      setVoiceFeedback(feedback);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onState);
    socket.on('voice:feedback', onVoiceFeedback);

    if (socket.connected) {
      setIsConnected(true);
      join();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onState);
      socket.off('voice:feedback', onVoiceFeedback);
    };
  }, [roomCode, role]);

  const setVerse = useCallback((versePayload) => {
    socketRef.current?.emit('verse:set', versePayload);
  }, []);

  const stepVerse = useCallback((delta = 1) => {
    socketRef.current?.emit('verse:step', { delta });
  }, []);

  const setCleared = useCallback((cleared = true) => {
    socketRef.current?.emit('display:clear', { cleared });
  }, []);

  const setDisplayMode = useCallback((mode) => {
    socketRef.current?.emit('display:mode', { mode });
  }, []);

  const updateTheme = useCallback((patch) => {
    socketRef.current?.emit('theme:update', patch);
  }, []);

  const toggleFavourite = useCallback((versePayload) => {
    socketRef.current?.emit('fav:toggle', versePayload);
  }, []);

  const clearHistory = useCallback(() => {
    socketRef.current?.emit('history:clear');
  }, []);

  const sendVoiceUtterance = useCallback((transcript, confidence = 1) => {
    return new Promise((resolve) => {
      if (!socketRef.current) return resolve(null);
      socketRef.current.emit(
        'voice:utterance',
        { transcript, confidence, source: role },
        (res) => resolve(res?.feedback || null)
      );
    });
  }, [role]);

  const clearVoiceFeedback = useCallback(() => setVoiceFeedback(null), []);

  return {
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
  };
}
