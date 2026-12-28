import React, { useRef, useState } from 'react';
import { X, Palette, ImagePlus, Trash2, AlignLeft, AlignCenter, AlignRight, Loader2 } from 'lucide-react';
import { THEME_PRESETS, DEFAULT_THEME } from '../../../shared/themes.js';
import { uploadBackgroundImage } from '../lib/api.js';

export default function ThemeEditor({ isOpen, onClose, theme = DEFAULT_THEME, onUpdateTheme }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  if (!isOpen) return null;

  const t = { ...DEFAULT_THEME, ...theme };

  const applyPreset = (preset) => {
    onUpdateTheme({
      presetId: preset.id,
      bgColor: preset.bgColor,
      bgGradient: preset.bgGradient,
      bgImageUrl: '',
      textColor: preset.textColor,
      referenceColor: preset.referenceColor,
      teluguColor: preset.teluguColor,
      scrimOpacity: preset.scrimOpacity,
      fontFamily: preset.fontFamily
    });
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const res = await uploadBackgroundImage(file);
      if (res.url) {
        onUpdateTheme({ bgImageUrl: res.url, presetId: 'custom' });
      }
    } catch (err) {
      setUploadError(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-sm h-full bg-zinc-900 border-l border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Display Theme &amp; Layout</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {/* Theme Presets */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-2">
              Theme Presets
            </label>
            <div className="grid grid-cols-2 gap-2">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    t.presetId === preset.id && !t.bgImageUrl
                      ? 'border-amber-500 ring-1 ring-amber-500/40'
                      : 'border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <div
                    className="h-9 rounded-lg mb-2 flex items-center justify-center text-[10px] font-semibold border border-white/10"
                    style={{
                      backgroundColor: preset.bgColor,
                      backgroundImage: preset.bgGradient,
                      color: preset.textColor
                    }}
                  >
                    <span style={{ color: preset.referenceColor }}>John 3:16</span>
                  </div>
                  <div className="text-xs font-medium text-zinc-200">{preset.name}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Background Color */}
          <div className="space-y-2">
            <label className="block text-[11px] uppercase tracking-wider text-zinc-400">
              Colors
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Background', key: 'bgColor', extra: { bgGradient: 'none', presetId: 'custom' } },
                { label: 'Text', key: 'textColor', extra: {} },
                { label: 'Reference', key: 'referenceColor', extra: {} }
              ].map((c) => (
                <label
                  key={c.key}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-lg bg-zinc-950 border border-zinc-800 cursor-pointer"
                >
                  <input
                    type="color"
                    value={t[c.key] || '#000000'}
                    onChange={(e) => onUpdateTheme({ [c.key]: e.target.value, ...c.extra })}
                    className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <span className="text-[11px] text-zinc-400">{c.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Background Image Upload */}
          <div className="space-y-2">
            <label className="block text-[11px] uppercase tracking-wider text-zinc-400">
              Background Image
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e.target.files?.[0])}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-200 transition"
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                {uploading ? 'Uploading…' : (t.bgImageUrl ? 'Replace Image' : 'Upload Image')}
              </button>
              {t.bgImageUrl && (
                <button
                  type="button"
                  onClick={() => onUpdateTheme({ bgImageUrl: '' })}
                  className="p-2 rounded-lg bg-zinc-800 hover:bg-red-500/20 hover:text-red-300 border border-zinc-700 text-zinc-400"
                  title="Remove background image"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {uploadError && <p className="text-xs text-red-400">{uploadError}</p>}
            {t.bgImageUrl && (
              <div className="pt-1">
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Dark Overlay Scrim</span>
                  <span>{Math.round((t.scrimOpacity ?? 0.45) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.85"
                  step="0.05"
                  value={t.scrimOpacity ?? 0.45}
                  onChange={(e) => onUpdateTheme({ scrimOpacity: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
            )}
          </div>

          {/* Font Size Scale */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] uppercase tracking-wider text-zinc-400">
              <span>Font Size</span>
              <span className="text-amber-400">{Math.round((t.fontSizeScale || 1) * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.65"
              max="1.45"
              step="0.05"
              value={t.fontSizeScale || 1}
              onChange={(e) => onUpdateTheme({ fontSizeScale: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </div>

          {/* Font Family */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">
              Typography
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'serif', label: 'Serif (Classic)', cls: 'font-serif' },
                { id: 'sans', label: 'Sans (Modern)', cls: 'font-sans' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onUpdateTheme({ fontFamily: f.id })}
                  className={`py-2 px-3 rounded-lg border text-xs transition ${f.cls} ${
                    t.fontFamily === f.id
                      ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Text Alignment */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">
              Text Alignment
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'left', Icon: AlignLeft, label: 'Left' },
                { id: 'center', Icon: AlignCenter, label: 'Center' },
                { id: 'right', Icon: AlignRight, label: 'Right' }
              ].map(({ id, Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateTheme({ textAlign: id })}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs transition ${
                    t.textAlign === id
                      ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Vertical Position */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">
              Vertical Position
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['top', 'center', 'bottom'].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onUpdateTheme({ verticalAlign: pos })}
                  className={`py-2 rounded-lg border text-xs capitalize transition ${
                    t.verticalAlign === pos
                      ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          {/* Reference options */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-zinc-300">Show Reference Label</span>
            <input
              type="checkbox"
              checked={t.showReference !== false}
              onChange={(e) => onUpdateTheme({ showReference: e.target.checked })}
              className="w-4 h-4 accent-amber-500"
            />
          </div>

          {t.showReference !== false && (
            <div className="grid grid-cols-2 gap-2">
              {['top', 'bottom'].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onUpdateTheme({ referencePosition: pos })}
                  className={`py-1.5 rounded-lg border text-xs capitalize transition ${
                    (t.referencePosition || 'bottom') === pos
                      ? 'bg-amber-500/15 border-amber-500 text-amber-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Ref at {pos}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
