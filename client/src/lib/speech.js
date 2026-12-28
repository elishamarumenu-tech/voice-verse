/**
 * Continuous Web Speech API wrapper supporting en-IN and te-IN.
 * Keeps listening until explicitly stopped, auto-restarting across browser silences.
 */

export function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechSupported() {
  return Boolean(getSpeechRecognitionCtor());
}

export function isSecureMicContext() {
  if (typeof window === 'undefined') return true;
  if (window.isSecureContext) return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

export class ContinuousSpeechListener {
  constructor({ lang = 'en-IN', onInterim, onFinal, onStatus, onError } = {}) {
    this.lang = lang;
    this.onInterim = onInterim;
    this.onFinal = onFinal;
    this.onStatus = onStatus;
    this.onError = onError;

    this.recognition = null;
    this.wantListening = false;
    this.restartTimer = null;
  }

  setLang(lang) {
    if (this.lang === lang) return;
    this.lang = lang;
    if (this.wantListening && this.recognition) {
      // Restart with the new language cleanly
      try {
        this.recognition.stop();
      } catch {
        // Ignore
      }
    }
  }

  start() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      this.onError?.('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      this.onStatus?.('unsupported');
      return false;
    }

    this.wantListening = true;
    this._createAndStart(Ctor);
    return true;
  }

  stop() {
    this.wantListening = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.recognition) {
      const rec = this.recognition;
      this.recognition = null;
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    }
    this.onStatus?.('idle');
  }

  _createAndStart(Ctor) {
    if (!this.wantListening) return;

    const rec = new Ctor();
    rec.lang = this.lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onstart = () => {
      this.onStatus?.('listening');
    };

    rec.onresult = (event) => {
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const primary = result[0];
        if (result.isFinal) {
          const transcript = String(primary?.transcript || '').trim();
          const confidence = typeof primary?.confidence === 'number' && primary.confidence > 0
            ? primary.confidence
            : 0.92;
          if (transcript) {
            this.onFinal?.({ transcript, confidence, lang: this.lang });
          }
        } else {
          interimText += primary?.transcript || '';
        }
      }
      this.onInterim?.(interimText.trim());
    };

    rec.onerror = (event) => {
      const code = event?.error;
      if (code === 'no-speech' || code === 'aborted') {
        // Normal silence during continuous listening — let onend restart
        return;
      }
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        this.wantListening = false;
        this.onError?.('Microphone permission was denied. Enable mic access in browser settings (HTTPS required on phones).');
        this.onStatus?.('error');
        return;
      }
      if (code === 'network') {
        this.onError?.('Speech recognition network error. Check internet connection.');
        return;
      }
      this.onError?.(`Voice error: ${code}`);
    };

    rec.onend = () => {
      if (this.wantListening) {
        this.onStatus?.('restarting');
        this.restartTimer = setTimeout(() => {
          this._createAndStart(Ctor);
        }, 250);
      } else {
        this.onStatus?.('idle');
      }
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      this.restartTimer = setTimeout(() => {
        if (this.wantListening) this._createAndStart(Ctor);
      }, 450);
    }
  }
}
