import { useState, useEffect, useRef, useCallback } from 'react';
import { ContinuousSpeechListener, isSpeechSupported, isSecureMicContext } from '../lib/speech.js';
import { loadSpeechLang, saveSpeechLang } from '../lib/storage.js';

export function useVoice({ onUtterance } = {}) {
  const [lang, setLangState] = useState(() => loadSpeechLang());
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | listening | restarting | error | unsupported
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastFinal, setLastFinal] = useState('');
  const [error, setError] = useState('');

  const listenerRef = useRef(null);
  const onUtteranceRef = useRef(onUtterance);
  onUtteranceRef.current = onUtterance;

  const supported = isSpeechSupported();
  const secureContext = isSecureMicContext();

  useEffect(() => {
    const listener = new ContinuousSpeechListener({
      lang,
      onInterim: (text) => setInterimTranscript(text),
      onFinal: ({ transcript, confidence }) => {
        setInterimTranscript('');
        setLastFinal(transcript);
        setError('');
        onUtteranceRef.current?.(transcript, confidence);
      },
      onStatus: (st) => {
        setStatus(st);
        setIsListening(st === 'listening' || st === 'restarting');
      },
      onError: (msg) => setError(msg)
    });
    listenerRef.current = listener;

    return () => {
      listener.stop();
      listenerRef.current = null;
    };
  }, []);

  const setLang = useCallback((nextLang) => {
    setLangState(nextLang);
    saveSpeechLang(nextLang);
    listenerRef.current?.setLang(nextLang);
  }, []);

  const start = useCallback(() => {
    setError('');
    if (!secureContext) {
      setError('Phone/LAN microphone access requires HTTPS. Use npm run dev:https or deploy behind HTTPS.');
    }
    listenerRef.current?.setLang(lang);
    listenerRef.current?.start();
  }, [lang, secureContext]);

  const stop = useCallback(() => {
    listenerRef.current?.stop();
    setInterimTranscript('');
    setIsListening(false);
  }, []);

  const toggle = useCallback(() => {
    if (isListening) stop();
    else start();
  }, [isListening, start, stop]);

  return {
    lang,
    setLang,
    isListening,
    status,
    supported,
    secureContext,
    interimTranscript,
    lastFinal,
    error,
    setError,
    start,
    stop,
    toggle
  };
}
