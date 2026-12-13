/* Dezente Klänge, live erzeugt (keine Audiodateien) */
import { getProfile } from './store';

type Kind = 'move' | 'capture' | 'check' | 'good' | 'bad' | 'win' | 'star' | 'tap';
let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
    return ctx;
  } catch { return null; }
}

function knock(c: AudioContext, t: number, freq: number, dur: number, vol: number) {
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 2.2;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);
}

function tone(c: AudioContext, t: number, freq: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export function sound(kind: Kind) {
  if (!getProfile().settings.sound) return;
  const c = ac();
  if (!c) return;
  try {
    const t = c.currentTime + 0.005;
    switch (kind) {
      case 'move': knock(c, t, 900, 0.07, 0.9); break;
      case 'capture': knock(c, t, 650, 0.09, 1.1); knock(c, t + 0.045, 1100, 0.06, 0.6); break;
      case 'check': knock(c, t, 900, 0.07, 0.9); tone(c, t + 0.03, 880, 0.18, 0.06, 'triangle'); break;
      case 'tap': knock(c, t, 1400, 0.04, 0.35); break;
      case 'good': tone(c, t, 660, 0.12, 0.07); tone(c, t + 0.09, 990, 0.18, 0.07); break;
      case 'star': tone(c, t, 1046, 0.12, 0.06); tone(c, t + 0.07, 1318, 0.16, 0.05); break;
      case 'bad': tone(c, t, 196, 0.22, 0.07, 'triangle'); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(c, t + i * 0.11, f, 0.25, 0.06)); break;
    }
  } catch { /* Ton nicht möglich */ }
}
