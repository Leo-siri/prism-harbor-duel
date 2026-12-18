// Tiny WebAudio chimes, generated live — no audio files, no network.
let ctx = null;
export function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
const NOTES = { play: [523, 784], hit: [196, 147], draw: [659], win: [523, 659, 784, 1047], lose: [392, 330, 262], click: [440], confluence: [784, 988, 1175] };
export function chime(kind = 'click') {
  const ac = ensureAudio();
  if (!ac) return;
  (NOTES[kind] || NOTES.click).forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = kind === 'hit' ? 'sawtooth' : 'sine';
    osc.frequency.value = freq;
    const t = ac.currentTime + i * 0.09;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(gain).connect(ac.destination);
    osc.start(t); osc.stop(t + 0.3);
  });
}
