export type SoundKey = 'bubble' | 'droplet' | 'chime';

export const SOUND_OPTIONS: { key: SoundKey; label: string; description: string }[] = [
  { key: 'bubble', label: 'Burbujas', description: 'Suave y acuático' },
  { key: 'droplet', label: 'Gota de agua', description: 'Corto y limpio' },
  { key: 'chime', label: 'Chime futurista', description: 'Brillante y digital' },
];

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

function tone(freq: number, start: number, duration: number, type: OscillatorType, gain = 0.08) {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(g).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export async function playNotificationSound(key: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const ctx = getCtx();
  if (ctx.state === 'suspended') await ctx.resume();
  const now = ctx.currentTime;

  if (key === 'droplet') {
    tone(900, now, 0.18, 'sine', 0.09);
    tone(1400, now + 0.02, 0.12, 'sine', 0.04);
    return;
  }
  if (key === 'chime') {
    tone(660, now, 0.25, 'triangle', 0.07);
    tone(990, now + 0.05, 0.3, 'sine', 0.06);
    tone(1320, now + 0.1, 0.35, 'sine', 0.04);
    return;
  }
  // bubble default
  tone(320, now, 0.22, 'sine', 0.07);
  tone(520, now + 0.06, 0.2, 'sine', 0.05);
  tone(740, now + 0.12, 0.16, 'sine', 0.03);
}
