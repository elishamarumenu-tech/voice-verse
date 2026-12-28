import React, { useState, useRef } from 'react';
import { X, Upload, FileJson, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { previewImportBible, commitImportBible } from '../lib/api.js';

export default function ImportBibleModal({ isOpen, onClose, onImported }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [name, setName] = useState('Telugu Bible');
  const [language, setLanguage] = useState('te');
  const [id, setId] = useState('te');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleFilePick = async (pickedFile) => {
    if (!pickedFile) return;
    setFile(pickedFile);
    setError('');
    setSuccessMsg('');
    setPreview(null);
    setLoading(true);
    try {
      const res = await previewImportBible(pickedFile, { language, id, name });
      setPreview(res.report);
      if (!res.ok) {
        setError('File was parsed but no valid verses were detected.');
      }
    } catch (err) {
      setError(err.message || 'Could not parse this JSON file.');
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const res = await commitImportBible(file, { language, id, name });
      setSuccessMsg(`Imported ${res.report.bookCount} books and ${res.report.verseCount.toLocaleString()} verses.`);
      if (onImported) onImported(res);
    } catch (err) {
      setError(err.message || 'Failed to save translation.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setPreview(null);
    setError('');
    setSuccessMsg('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <FileJson className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-semibold text-zinc-100">Import Bible JSON</h2>
              <p className="text-xs text-zinc-400">Supply your own Telugu (or other) Bible JSON file. No text is invented.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => {
                  const val = e.target.value;
                  setLanguage(val);
                  setId(val);
                  if (val === 'te') setName('Telugu Bible');
                }}
                className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                <option value="te">Telugu (te)</option>
                <option value="en">English (en)</option>
              </select>
            </div>
          </div>

          {/* Drop zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilePick(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-zinc-700 hover:border-amber-500/70 bg-zinc-950/60 rounded-xl p-6 text-center cursor-pointer transition"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
            <Upload className="w-7 h-7 text-amber-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-zinc-200">
              {file ? file.name : 'Click or drop a Bible JSON file here'}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Auto-detects array-of-chapters, nested book/chapter/verse objects, and flat verse arrays.
            </p>
          </div>

          {loading && (
            <div className="flex items-center gap-2 text-sm text-amber-300">
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing JSON file…
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {preview && (
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Detected format</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-800 text-amber-300">
                  {preview.detectedSchema}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 rounded-lg bg-zinc-900 text-center">
                  <div className="text-lg font-semibold text-zinc-100">{preview.bookCount}</div>
                  <div className="text-[11px] text-zinc-500">Books</div>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900 text-center">
                  <div className="text-lg font-semibold text-zinc-100">{preview.chapterCount.toLocaleString()}</div>
                  <div className="text-[11px] text-zinc-500">Chapters</div>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-900 text-center">
                  <div className="text-lg font-semibold text-zinc-100">{preview.verseCount.toLocaleString()}</div>
                  <div className="text-[11px] text-zinc-500">Verses</div>
                </div>
              </div>
              {preview.sample && (
                <div className="p-2.5 rounded-lg bg-zinc-900/80 border border-zinc-800/80">
                  <div className="text-[11px] text-amber-400 font-medium mb-1">
                    Preview ({preview.sample.reference})
                  </div>
                  <p className="text-xs text-zinc-200 font-telugu leading-relaxed">{preview.sample.text}</p>
                </div>
              )}
              {preview.warnings?.length > 0 && (
                <div className="text-xs text-amber-300/90 space-y-1 pt-1">
                  {preview.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-zinc-500">
              CLI: <code className="text-zinc-300">npm run import:bible -- file.json --lang te</code>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800 transition"
              >
                {successMsg ? 'Done' : 'Cancel'}
              </button>
              {!successMsg && (
                <button
                  type="button"
                  disabled={!preview || preview.verseCount === 0 || loading}
                  onClick={handleCommit}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-amber-500 text-zinc-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Import &amp; Save
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
