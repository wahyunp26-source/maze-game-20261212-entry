// All sound is synthesised with WebAudio — no audio files. A soft ambient
// pad under chimes for gems, keys, doors, alarms and the portal arpeggio.
let audioContext = null;
let masterGain = null;
let muted = false;
let ambientStarted = false;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === "suspended") audioContext.resume();
    return;
  }
  const ContextClass = window.AudioContext || window.webkitAudioContext;
  if (!ContextClass) return;
  audioContext = new ContextClass();
  masterGain = audioContext.createGain();
  masterGain.gain.value = muted ? 0 : 0.5;
  masterGain.connect(audioContext.destination);
  startAmbientPad();
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() { return muted; }

function tone(frequency, duration, type = "sine", volume = 0.2, delay = 0, slideTo = null) {
  if (!audioContext || muted) return;
  const start = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

function startAmbientPad() {
  if (ambientStarted || !audioContext) return;
  ambientStarted = true;
  const padGain = audioContext.createGain();
  padGain.gain.value = 0.035;
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  for (const frequency of [110, 164.8, 220, 277.2]) {
    const oscillator = audioContext.createOscillator();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    oscillator.connect(filter);
    oscillator.start();
  }
  const lfo = audioContext.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = audioContext.createGain();
  lfoGain.gain.value = 160;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  filter.connect(padGain).connect(masterGain);
}

export const playFootstep = () => tone(90 + Math.random() * 40, 0.07, "triangle", 0.05);
export const playGemChime = (combo = 0) => {
  tone(880 * Math.pow(1.059, Math.min(combo, 8)), 0.32, "sine", 0.16);
  tone(1320 * Math.pow(1.059, Math.min(combo, 8)), 0.24, "sine", 0.07, 0.05);
};
export const playKeyPickup = () => { tone(1174, 0.18, "triangle", 0.16); tone(1568, 0.3, "triangle", 0.14, 0.09); };
export const playDoorUnlock = () => { tone(196, 0.35, "square", 0.05); tone(392, 0.4, "triangle", 0.14, 0.12); tone(587, 0.35, "sine", 0.12, 0.22); };
export const playDoorLocked = () => tone(140, 0.16, "square", 0.07, 0, 110);
export const playSentryAlarm = () => { tone(740, 0.28, "sawtooth", 0.1, 0, 370); tone(740, 0.28, "sawtooth", 0.08, 0.16, 349); };
export const playTeleport = () => tone(320, 0.45, "sine", 0.16, 0, 1280);
export const playPlatePress = () => { tone(98, 0.3, "triangle", 0.2); tone(523, 0.4, "sine", 0.1, 0.14); };
export const playChalkDrop = () => tone(620, 0.08, "triangle", 0.06, 0, 440);
export const playCompassPing = () => { tone(1568, 0.5, "sine", 0.12); tone(2093, 0.6, "sine", 0.06, 0.08); };
export const playDashWhoosh = () => tone(240, 0.18, "triangle", 0.06, 0, 520);
export const playPortalWin = () => {
  [523, 659, 784, 1046, 1318].forEach((note, i) => tone(note, 0.55, "triangle", 0.16, i * 0.11));
  tone(261, 1.1, "sine", 0.12, 0.1);
};
export const playButtonClick = () => tone(740, 0.09, "triangle", 0.1);
