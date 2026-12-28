/**
 * Built-in church presentation themes & default display settings.
 * Shared across server room state, /control theme editor, and /display renderer.
 */
export const THEME_PRESETS = [
  {
    id: 'classic-dark',
    name: 'Classic Dark',
    bgColor: '#09090b',
    bgGradient: 'radial-gradient(circle at 50% 35%, #1f2430 0%, #09090b 75%)',
    textColor: '#ffffff',
    referenceColor: '#f5c451',
    teluguColor: '#e4e7ef',
    scrimOpacity: 0.45,
    fontFamily: 'serif'
  },
  {
    id: 'sanctuary-navy',
    name: 'Sanctuary Navy',
    bgColor: '#0a1628',
    bgGradient: 'linear-gradient(160deg, #102542 0%, #081221 55%, #050b14 100%)',
    textColor: '#f8fafc',
    referenceColor: '#7dd3fc',
    teluguColor: '#e0f2fe',
    scrimOpacity: 0.45,
    fontFamily: 'sans'
  },
  {
    id: 'cathedral-gold',
    name: 'Cathedral Gold',
    bgColor: '#140f08',
    bgGradient: 'radial-gradient(circle at 50% 25%, #2e2111 0%, #120d06 72%)',
    textColor: '#fef9ef',
    referenceColor: '#fbbf24',
    teluguColor: '#f5e6c8',
    scrimOpacity: 0.48,
    fontFamily: 'serif'
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    bgColor: '#160b24',
    bgGradient: 'linear-gradient(145deg, #2b1347 0%, #140a21 60%, #0b0512 100%)',
    textColor: '#faf5ff',
    referenceColor: '#e9d5ff',
    teluguColor: '#f3e8ff',
    scrimOpacity: 0.48,
    fontFamily: 'serif'
  },
  {
    id: 'warm-charcoal',
    name: 'Warm Charcoal',
    bgColor: '#1c1917',
    bgGradient: 'linear-gradient(180deg, #292524 0%, #141210 100%)',
    textColor: '#fafaf9',
    referenceColor: '#fdba74',
    teluguColor: '#e7e5e4',
    scrimOpacity: 0.45,
    fontFamily: 'sans'
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    bgColor: '#f8fafc',
    bgGradient: 'linear-gradient(180deg, #ffffff 0%, #eef2f7 100%)',
    textColor: '#0f172a',
    referenceColor: '#1d4ed8',
    teluguColor: '#1e293b',
    scrimOpacity: 0.15,
    fontFamily: 'sans'
  }
];

export const DEFAULT_THEME = {
  presetId: 'classic-dark',
  bgColor: '#09090b',
  bgGradient: 'radial-gradient(circle at 50% 35%, #1f2430 0%, #09090b 75%)',
  bgImageUrl: '',
  scrimOpacity: 0.45,
  textColor: '#ffffff',
  referenceColor: '#f5c451',
  teluguColor: '#e4e7ef',
  fontFamily: 'serif',      // 'serif' | 'sans'
  fontSizeScale: 1,         // 0.7 .. 1.4
  textAlign: 'center',      // 'left' | 'center' | 'right'
  verticalAlign: 'center',  // 'top' | 'center' | 'bottom'
  showReference: true,
  referencePosition: 'bottom' // 'top' | 'bottom'
};
