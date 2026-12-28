/**
 * In-memory room state manager for real-time Socket.IO sync.
 * Each room keeps its current verse, display mode, cleared flag, active theme,
 * history, favourites, and connected client counts.
 */
import { DEFAULT_THEME } from '../../shared/themes.js';

function normalizeRoomCode(code) {
  const cleaned = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12);
  return cleaned || '1001';
}

class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  getOrCreate(code) {
    const roomCode = normalizeRoomCode(code);
    let room = this.rooms.get(roomCode);
    if (!room) {
      room = {
        code: roomCode,
        verse: null,
        displayMode: 'en', // 'en' | 'te' | 'both'
        cleared: false,
        theme: { ...DEFAULT_THEME },
        history: [],
        favourites: [],
        lastCommand: null,
        clients: new Map(), // socketId -> { role, joinedAt }
        updatedAt: Date.now()
      };
      this.rooms.set(roomCode, room);
    }
    return room;
  }

  addClient(code, socketId, role = 'control') {
    const room = this.getOrCreate(code);
    room.clients.set(socketId, { role, joinedAt: Date.now() });
    return this.getPublicState(room.code);
  }

  removeClient(code, socketId) {
    const roomCode = normalizeRoomCode(code);
    const room = this.rooms.get(roomCode);
    if (!room) return null;
    room.clients.delete(socketId);
    return this.getPublicState(roomCode);
  }

  setVerse(code, versePayload, { addToHistory = true } = {}) {
    const room = this.getOrCreate(code);
    room.verse = versePayload;
    room.cleared = false;
    room.updatedAt = Date.now();
    if (addToHistory && versePayload?.label) {
      const filtered = room.history.filter((item) => item.label !== versePayload.label);
      room.history = [versePayload, ...filtered].slice(0, 40);
    }
    return this.getPublicState(room.code);
  }

  setCleared(code, cleared = true) {
    const room = this.getOrCreate(code);
    room.cleared = Boolean(cleared);
    room.updatedAt = Date.now();
    return this.getPublicState(room.code);
  }

  setDisplayMode(code, mode) {
    const room = this.getOrCreate(code);
    if (['en', 'te', 'both'].includes(mode)) {
      room.displayMode = mode;
      room.updatedAt = Date.now();
    }
    return this.getPublicState(room.code);
  }

  updateTheme(code, patch = {}) {
    const room = this.getOrCreate(code);
    room.theme = { ...room.theme, ...patch };
    room.updatedAt = Date.now();
    return this.getPublicState(room.code);
  }

  toggleFavourite(code, versePayload) {
    const room = this.getOrCreate(code);
    if (!versePayload?.label) return this.getPublicState(room.code);
    const exists = room.favourites.some((f) => f.label === versePayload.label);
    room.favourites = exists
      ? room.favourites.filter((f) => f.label !== versePayload.label)
      : [versePayload, ...room.favourites];
    room.updatedAt = Date.now();
    return this.getPublicState(room.code);
  }

  clearHistory(code) {
    const room = this.getOrCreate(code);
    room.history = [];
    room.updatedAt = Date.now();
    return this.getPublicState(room.code);
  }

  setLastEvent(code, event) {
    const room = this.getOrCreate(code);
    room.lastCommand = { ...event, at: Date.now() };
    return room.lastCommand;
  }

  getPublicState(code) {
    const room = this.getOrCreate(code);
    let displays = 0;
    let controls = 0;
    let remotes = 0;
    for (const c of room.clients.values()) {
      if (c.role === 'display') displays += 1;
      else if (c.role === 'remote') remotes += 1;
      else controls += 1;
    }

    return {
      code: room.code,
      verse: room.verse,
      displayMode: room.displayMode,
      cleared: room.cleared,
      theme: room.theme,
      history: room.history,
      favourites: room.favourites,
      lastCommand: room.lastCommand,
      connected: { total: room.clients.size, displays, controls, remotes },
      updatedAt: room.updatedAt
    };
  }
}

export const roomManager = new RoomManager();
export { normalizeRoomCode };
