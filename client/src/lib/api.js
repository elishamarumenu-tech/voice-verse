const API_BASE = '/api';

async function jsonRequest(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function fetchBibles() {
  return jsonRequest(`${API_BASE}/bibles`);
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

export function resolveTranscript(transcript, confidence = 1) {
  return jsonRequest(`${API_BASE}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript, confidence })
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
