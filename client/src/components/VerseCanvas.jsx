import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { DEFAULT_THEME } from '../../../shared/themes.js';

/**
 * Reusable auto-fitting Bible verse renderer.
 * Used both as the full-screen /display projector canvas and as the operator preview card.
 */
export default function VerseCanvas({
  verse = null,
  displayMode = 'en', // 'en' | 'te' | 'both'
  theme = DEFAULT_THEME,
  cleared = false,
  compact = false,
  emptyLabel = 'No verse displayed'
}) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [fontPx, setFontPx] = useState(compact ? 22 : 52);

  const mergedTheme = useMemo(() => ({ ...DEFAULT_THEME, ...(theme || {}) }), [theme]);

  const showEn = displayMode === 'en' || displayMode === 'both';
  const showTe = displayMode === 'te' || displayMode === 'both';

  const hasEnText = Boolean(verse?.verses?.some((v) => v.en));
  const hasTeText = Boolean(verse?.verses?.some((v) => v.te));

  const renderKey = useMemo(() => {
    if (cleared || !verse?.reference) return 'cleared';
    const r = verse.reference;
    return `${r.bookId}-${r.chapter}-${r.verseStart}-${r.verseEnd}-${displayMode}`;
  }, [verse, displayMode, cleared]);

  const totalChars = useMemo(() => {
    if (!verse?.verses) return 0;
    return verse.verses.reduce((sum, v) => {
      let c = 0;
      if (showEn && v.en) c += v.en.length;
      if (showTe && v.te) c += v.te.length * 1.15;
      return sum + c;
    }, 0);
  }, [verse, showEn, showTe]);

  const fitText = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content || cleared || !verse) return;

    const maxH = container.clientHeight * 0.88;
    const maxW = container.clientWidth * 0.94;
    if (maxH <= 20 || maxW <= 20) return;

    const scale = mergedTheme.fontSizeScale || 1;
    const maxFont = (compact ? 30 : Math.min(84, Math.max(40, container.clientWidth / 16))) * scale;
    const minFont = compact ? 11 : 18;

    // Heuristic initial guess for speed, then refine
    let lo = minFont;
    let hi = Math.max(minFont, maxFont);
    let best = minFont;

    for (let step = 0; step < 10; step += 1) {
      const mid = (lo + hi) / 2;
      content.style.fontSize = `${mid}px`;
      if (content.scrollHeight <= maxH && content.scrollWidth <= maxW) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    content.style.fontSize = `${best}px`;
    setFontPx(best);
  }, [cleared, verse, compact, mergedTheme.fontSizeScale]);

  useEffect(() => {
    const raf = requestAnimationFrame(fitText);
    const observer = new ResizeObserver(() => fitText());
    if (containerRef.current) observer.observe(containerRef.current);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [fitText, renderKey, totalChars]);

  const backgroundStyle = useMemo(() => {
    if (mergedTheme.bgImageUrl) {
      return {
        backgroundColor: mergedTheme.bgColor,
        backgroundImage: `url("${mergedTheme.bgImageUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      };
    }
    return {
      backgroundColor: mergedTheme.bgColor,
      backgroundImage: mergedTheme.bgGradient || 'none'
    };
  }, [mergedTheme.bgColor, mergedTheme.bgGradient, mergedTheme.bgImageUrl]);

  const alignClass =
    mergedTheme.textAlign === 'left'
      ? 'text-left items-start'
      : mergedTheme.textAlign === 'right'
        ? 'text-right items-end'
        : 'text-center items-center';

  const verticalClass =
    mergedTheme.verticalAlign === 'top'
      ? 'justify-start'
      : mergedTheme.verticalAlign === 'bottom'
        ? 'justify-end'
        : 'justify-center';

  const fontFamilyClass = mergedTheme.fontFamily === 'sans' ? 'font-sans' : 'font-serif';

  const referenceBlock = mergedTheme.showReference && verse && !cleared && (
    <div
      className="font-semibold tracking-wide"
      style={{
        color: mergedTheme.referenceColor,
        fontSize: `${Math.max(compact ? 11 : 18, fontPx * 0.46)}px`,
        lineHeight: 1.25
      }}
    >
      {showEn && verse.label}
      {showEn && showTe && hasTeText && <span className="opacity-60 mx-2">•</span>}
      {showTe && (
        <span className="font-telugu">
          {hasTeText ? verse.teLabel : (showEn ? '' : `${verse.teLabel} (Telugu not imported)`)}
        </span>
      )}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden flex flex-col ${verticalClass} ${compact ? 'rounded-xl px-6 py-5' : 'px-[6vw] py-[5vh]'}`}
      style={backgroundStyle}
    >
      {/* Background image readability scrim */}
      {mergedTheme.bgImageUrl && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-500"
          style={{ backgroundColor: `rgba(0,0,0,${mergedTheme.scrimOpacity ?? 0.45})` }}
        />
      )}

      {/* Smooth fade container */}
      <div
        key={renderKey}
        className={`relative z-10 w-full flex flex-col ${alignClass} transition-opacity duration-500 ${cleared || !verse ? 'opacity-0' : 'verse-fade-enter'}`}
      >
        {verse && !cleared && (
          <div
            ref={contentRef}
            className={`w-full max-w-[96%] flex flex-col gap-[0.45em] ${alignClass} ${fontFamilyClass}`}
            style={{ fontSize: `${fontPx}px`, lineHeight: 1.38 }}
          >
            {mergedTheme.referencePosition === 'top' && referenceBlock}

            {/* English verse text */}
            {showEn && (
              <div
                className="w-full drop-shadow-[0_2px_12px_rgba(0,0,0,0.4)]"
                style={{ color: mergedTheme.textColor }}
              >
                {hasEnText ? (
                  verse.verses.map((v) => (
                    <span key={`en-${v.number}`} className="mr-[0.22em]">
                      {verse.verses.length > 1 && (
                        <sup
                          className="font-sans font-semibold mr-1 opacity-75"
                          style={{ color: mergedTheme.referenceColor, fontSize: '0.52em' }}
                        >
                          {v.number}
                        </sup>
                      )}
                      {v.en}
                    </span>
                  ))
                ) : (
                  <span className="opacity-60 italic text-[0.7em]">English translation not loaded.</span>
                )}
              </div>
            )}

            {/* Subtle divider in bilingual mode */}
            {showEn && showTe && hasTeText && (
              <div
                className={`h-px w-24 opacity-30 my-[0.12em] ${
                  mergedTheme.textAlign === 'center' ? 'mx-auto' : mergedTheme.textAlign === 'right' ? 'ml-auto' : ''
                }`}
                style={{ backgroundColor: mergedTheme.referenceColor }}
              />
            )}

            {/* Telugu verse text */}
            {showTe && (
              <div
                className="w-full font-telugu drop-shadow-[0_2px_12px_rgba(0,0,0,0.4)]"
                style={{
                  color: showEn ? mergedTheme.teluguColor : mergedTheme.textColor,
                  fontSize: showEn ? '0.88em' : '1em',
                  lineHeight: 1.5
                }}
              >
                {hasTeText ? (
                  verse.verses.map((v) => (
                    <span key={`te-${v.number}`} className="mr-[0.22em]">
                      {verse.verses.length > 1 && (
                        <sup
                          className="font-sans font-semibold mr-1 opacity-75"
                          style={{ color: mergedTheme.referenceColor, fontSize: '0.52em' }}
                        >
                          {v.number}
                        </sup>
                      )}
                      {v.te}
                    </span>
                  ))
                ) : (
                  <span className="opacity-60 italic text-[0.65em] font-sans">
                    Telugu Bible not imported yet. Use the Import tool on /control.
                  </span>
                )}
              </div>
            )}

            {mergedTheme.referencePosition !== 'top' && referenceBlock}
          </div>
        )}
      </div>

      {/* Subtle empty label only for operator preview compact mode */}
      {compact && (cleared || !verse) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-xs uppercase tracking-widest text-zinc-500">
            {cleared ? 'Display Cleared' : emptyLabel}
          </span>
        </div>
      )}
    </div>
  );
}
