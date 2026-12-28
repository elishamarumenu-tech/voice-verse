const KEYS = {
  room: 'voice-verse:room',
  history: 'voice-verse:history',
  favourites: 'voice-verse:favourites',
  displayMode: 'voice-verse:displayMode',
  speechLang: 'voice-verse:speechLang'
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export function getSavedRoom() {
  try {
    return localStorage.getItem(KEYS.room) || '';
  } catch {
    return '';
  }
}

export function saveRoom(code) {
  try {
    localStorage.setItem(KEYS.room, code);
  } catch {
    // Ignore
  }
}

export function generateRoomCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function loadHistory() {
  return readJson(KEYS.history, []);
}

export function saveHistory(items) {
  writeJson(KEYS.history, items.slice(0, 40));
}

export function loadFavourites() {
  return readJson(KEYS.favourites, []);
}

export function saveFavourites(items) {
  writeJson(KEYS.favourites, items);
}

export function loadDisplayMode() {
  try {
    return localStorage.getItem(KEYS.displayMode) || 'en';
  } catch {
    return 'en';
  }
}

export function saveDisplayMode(mode) {
  try {
    localStorage.setItem(KEYS.displayMode, mode);
  } catch {
    // Ignore
  }
}

export function loadSpeechLang() {
  try {
    return localStorage.getItem(KEYS.speechLang) || 'en-IN';
  } catch {
    return 'en-IN';
  }
}

export function saveSpeechLang(lang) {
  try {
    localStorage.setItem(KEYS.speechLang, lang);
  } catch {
    // Ignore
  }
}
