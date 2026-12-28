import { useEffect } from 'react';

/**
 * Operator keyboard shortcuts (disabled automatically while typing in inputs/selects).
 *  - Right Arrow / Down Arrow / Space : Next verse
 *  - Left Arrow / Up Arrow            : Previous verse
 *  - C / Escape                       : Clear display
 *  - M                                : Toggle microphone
 *  - / or F                           : Focus search box
 *  - 1 / 2 / 3                        : Switch display mode (EN / TE / Both)
 *  - ?                                : Open shortcuts help
 */
export function useShortcuts({
  onNext,
  onPrev,
  onClear,
  onToggleMic,
  onFocusSearch,
  onMode,
  onHelp,
  enabled = true
}) {
  useEffect(() => {
    if (!enabled) return;

    const handler = (e) => {
      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        if (isTyping) {
          target.blur();
        } else {
          onClear?.();
        }
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case ' ':
          e.preventDefault();
          onNext?.();
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault();
          onPrev?.();
          break;
        case 'c':
        case 'C':
          e.preventDefault();
          onClear?.();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          onToggleMic?.();
          break;
        case '/':
        case 'f':
        case 'F':
          e.preventDefault();
          onFocusSearch?.();
          break;
        case '1':
          e.preventDefault();
          onMode?.('en');
          break;
        case '2':
          e.preventDefault();
          onMode?.('te');
          break;
        case '3':
          e.preventDefault();
          onMode?.('both');
          break;
        case '?':
          e.preventDefault();
          onHelp?.();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled, onNext, onPrev, onClear, onToggleMic, onFocusSearch, onMode, onHelp]);
}
