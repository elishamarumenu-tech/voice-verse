const API_BASE = '/api';

async function jsonRequest(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

// ---- Auth & Profile ----

export function fetchCurrentUser() {
  return jsonRequest(`${API_BASE}/auth/me`);
}

export function registerUser({ name, email, password, remember = true }) {
  return jsonRequest(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, remember })
  });
}

export function loginUser({ email, password, remember = true }) {
  return jsonRequest(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, remember })
  });
}

export function logoutUser() {
  return jsonRequest(`${API_BASE}/auth/logout`, { method: 'POST' });
}

export function updateUserProfile(patch) {
  return jsonRequest(`${API_BASE}/auth/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch)
  });
}

export function requestPasswordReset(email) {
  return jsonRequest(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
}

export function confirmPasswordReset({ token, password }) {
  return jsonRequest(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password })
  });
}

export function fetchUserSaved() {
  return jsonRequest(`${API_BASE}/auth/saved`);
}

export function saveUserHistory(verse) {
  return jsonRequest(`${API_BASE}/auth/saved/history`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verse })
  });
}

export function clearUserHistory() {
  return jsonRequest(`${API_BASE}/auth/saved/history`, { method: 'DELETE' });
}

export function toggleUserFavourite(verse) {
  return jsonRequest(`${API_BASE}/auth/saved/favourite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verse })
  });
}

// ---- Bible Data & Smart Spoken Verse Matching ----

export function fetchBibles() {
  return jsonRequest(`${API_BASE}/bibles`);
}

export function fetchBibleBackups() {
  return jsonRequest(`${API_BASE}/bibles/backups`);
}

export function triggerBibleBackup(translationId = 'te') {
  return jsonRequest(`${API_BASE}/bibles/backup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ translationId })
  });
}

export function fetchBooks() {
  return jsonRequest(`${API_BASE}/books`);
}

export function fetchVerse(book, chapter, start, end = start) {
  const params = new URLSearchParams({
    book,
    chapter: String(chapter),
    start: String(start),
    end: String(end)
  });
  return jsonRequest(`${API_BASE}/verse?${params}`);
}

export function fetchChapter(book, chapter) {
  const params = new URLSearchParams({ book, chapter: String(chapter) });
  return jsonRequest(`${API_BASE}/chapter?${params}`);
}

export function stepVerse(reference, delta = 1) {
  return jsonRequest(`${API_BASE}/step`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference, delta })
  });
}

export function searchBible(query, lang = 'all', limit = 30) {
  const params = new URLSearchParams({ q: query, lang, limit: String(limit) });
  return jsonRequest(`${API_BASE}/search?${params}`);
}

export function matchSpokenVerse(text, language = 'auto', limit = 6) {
  return jsonRequest(`${API_BASE}/match-verse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language, limit })
  });
}

export function resolveTranscript(transcript, confidence = 1, language = 'auto') {
  return jsonRequest(`${API_BASE}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript, confidence, language })
  });
}

export async function previewImportBible(file, { language = 'te', id = 'te', name = 'Telugu Bible' } = {}) {
  const form = new FormData();
  form.append('file', file);
  form.append('language', language);
  form.append('id', id);
  form.append('name', name);
  return jsonRequest(`${API_BASE}/import/preview`, { method: 'POST', body: form });
}

export async function commitImportBible(file, { language = 'te', id = 'te', name = 'Telugu Bible' } = {}) {
  const form = new FormData();
  form.append('file', file);
  form.append('language', language);
  form.append('id', id);
  form.append('name', name);
  return jsonRequest(`${API_BASE}/import/commit`, { method: 'POST', body: form });
}

export async function uploadBackgroundImage(file) {
  const form = new FormData();
  form.append('image', file);
  return jsonRequest(`${API_BASE}/themes/background`, { method: 'POST', body: form });
}
