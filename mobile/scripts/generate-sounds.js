// Synthesizes the game's sound effects into assets/sounds as 16-bit mono WAV.
// Run: node scripts/generate-sounds.js
const fs = require('fs');
const path = require('path');

const RATE = 44100;
const outDir = path.join(__dirname, '..', 'assets', 'sounds');

// Deterministic noise so the files are reproducible.
let seed = 12345;
const noise = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return (seed / 0x3fffffff) - 1;
};

function writeWav(name, samples, rate = RATE, level = 0.9) {
  const data = Buffer.alloc(samples.length * 2);
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  peak = peak || 1;
  samples.forEach((sample, index) => {
    data.writeInt16LE(Math.round((sample / peak) * level * 32767), index * 2);
  });
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(outDir, name), Buffer.concat([header, data]));
}

// Soft dice: a few quiet muffled taps while the dice tumbles, then a gentle
// low "tok" on each of its two bounces (0.34 s and 0.58 s). Only warm sine
// tones with fast rounded envelopes: no noise, no clatter, no high ring.
function addTok(buffer, atSeconds, frequency, gain, decay = 70) {
  const start = Math.floor(atSeconds * RATE);
  const samples = Math.floor(0.12 * RATE);
  for (let i = 0; i < samples && start + i < buffer.length; i += 1) {
    const t = i / RATE;
    const attack = Math.min(1, t / 0.004); // rounded start, no click
    const body = Math.sin(2 * Math.PI * frequency * t) + 0.3 * Math.sin(2 * Math.PI * frequency * 2.02 * t) * Math.exp(-t * 60);
    buffer[start + i] += gain * body * attack * Math.exp(-t * decay);
  }
}

function diceRoll() {
  const buffer = new Float32Array(Math.floor(0.75 * RATE));
  [[0.03, 520, 0.18], [0.1, 560, 0.2], [0.17, 500, 0.18], [0.24, 540, 0.16]]
    .forEach(([at, frequency, gain]) => addTok(buffer, at, frequency, gain, 95));
  addTok(buffer, 0.34, 330, 0.9, 45); // landing
  addTok(buffer, 0.58, 360, 0.45, 55); // small bounce
  return Array.from(buffer);
}

// Light "pop" for each square a token hops onto.
function hop() {
  const length = Math.floor(0.11 * RATE);
  const samples = [];
  let phase = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / RATE;
    const frequency = 420 + 520 * (t / 0.11);
    phase += (2 * Math.PI * frequency) / RATE;
    const envelope = Math.min(1, t / 0.004) * Math.exp(-t * 38);
    const tap = noise() * Math.exp(-t * 900) * 0.35;
    samples.push(Math.sin(phase) * envelope + tap);
  }
  return samples;
}

// Capture: a punchy impact, then a falling whoosh as the token runs back to base.
function capture() {
  const length = Math.floor(0.85 * RATE);
  const samples = new Float32Array(length);
  // Impact: low thump plus a bright smack.
  for (let i = 0; i < Math.floor(0.18 * RATE); i += 1) {
    const t = i / RATE;
    const thump = Math.sin(2 * Math.PI * (150 - 260 * t) * t) * Math.exp(-t * 22);
    const smack = noise() * Math.exp(-t * 120);
    samples[i] += thump * 1.0 + smack * 0.7;
  }
  // Whoosh: noise through a band-pass whose centre sweeps from high to low.
  let low = 0;
  let band = 0;
  const whooshStart = Math.floor(0.08 * RATE);
  const whooshLength = length - whooshStart;
  for (let i = 0; i < whooshLength; i += 1) {
    const p = i / whooshLength;
    const centre = 2200 * Math.pow(0.12, p);
    const f = 2 * Math.sin((Math.PI * centre) / RATE);
    const high = noise() - low - 0.35 * band;
    band += f * high;
    low += f * band;
    const envelope = Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 1.5;
    samples[whooshStart + i] += band * envelope * 0.55;
  }
  return Array.from(samples);
}

// Background music: a calm 32 s ambient loop. Warm sine pads move through
// eight chords, a low bass hums the root, and a few soft bell notes drift on
// top. Everything is written into a circular buffer, so the end flows into
// the start with no click when the player loops it.
const MUSIC_RATE = 22050;
const midi = (note) => 440 * Math.pow(2, (note - 69) / 12);

function music() {
  const chordSeconds = 4;
  // Cmaj7, Am7, Fmaj7, G6, Em7, Am7, Dm7, Gsus
  const chords = [
    [48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 52, 59],
    [40, 47, 50, 55], [45, 52, 55, 60], [38, 45, 48, 53], [43, 50, 53, 55],
  ];
  const length = chords.length * chordSeconds * MUSIC_RATE;
  const out = new Float32Array(length);
  const add = (index, value) => { out[((index % length) + length) % length] += value; };

  // Pads: each chord swells in and out over its slot plus 1.5 s either side,
  // so neighbouring chords crossfade.
  const overlap = 1.5;
  chords.forEach((notes, chordIndex) => {
    const start = (chordIndex * chordSeconds - overlap) * MUSIC_RATE;
    const span = (chordSeconds + 2 * overlap) * MUSIC_RATE;
    notes.forEach((note, voice) => {
      const frequency = midi(note + 12);
      const detune = frequency * 1.003;
      const gain = voice === 0 ? 0.16 : 0.12;
      for (let i = 0; i < span; i += 1) {
        const t = i / MUSIC_RATE;
        const envelope = Math.sin(Math.PI * (i / span)) ** 2;
        const tone = Math.sin(2 * Math.PI * frequency * t) + Math.sin(2 * Math.PI * detune * t + voice)
          + 0.15 * Math.sin(2 * Math.PI * frequency * 2 * t);
        add(Math.floor(start) + i, tone * envelope * gain);
      }
    });
    // Bass: the chord root, an octave down, very round.
    const bass = midi(notes[0] - 12);
    for (let i = 0; i < span; i += 1) {
      const t = i / MUSIC_RATE;
      const envelope = Math.sin(Math.PI * (i / span)) ** 2;
      add(Math.floor(start) + i, Math.sin(2 * Math.PI * bass * t) * envelope * 0.22);
    }
  });

  // Bells: sparse notes from the C major pentatonic, gentle attack, long fade.
  const pentatonic = [72, 74, 76, 79, 81, 84];
  let bellSeed = 7;
  const random = () => {
    bellSeed = (bellSeed * 16807) % 2147483647;
    return bellSeed / 2147483647;
  };
  const beat = 0.5; // seconds
  for (let step = 0; step < (chords.length * chordSeconds) / beat; step += 1) {
    if (random() > 0.22) continue;
    const frequency = midi(pentatonic[Math.floor(random() * pentatonic.length)]);
    const start = Math.floor(step * beat * MUSIC_RATE);
    const ring = Math.floor(2.5 * MUSIC_RATE);
    for (let i = 0; i < ring; i += 1) {
      const t = i / MUSIC_RATE;
      const envelope = Math.min(1, t / 0.02) * Math.exp(-t * 1.8);
      const tone = Math.sin(2 * Math.PI * frequency * t) + 0.2 * Math.sin(2 * Math.PI * frequency * 3.01 * t) * Math.exp(-t * 4);
      add(start + i, tone * envelope * 0.07);
    }
  }
  return Array.from(out);
}

// Bright bell-like note used by the two celebration sounds.
function addChime(buffer, atSeconds, note, gain, decay) {
  const start = Math.floor(atSeconds * RATE);
  const frequency = midi(note);
  for (let i = 0; start + i < buffer.length; i += 1) {
    const t = i / RATE;
    const tone = Math.sin(2 * Math.PI * frequency * t) + 0.35 * Math.sin(4 * Math.PI * frequency * t) * Math.exp(-t * 4)
      + 0.12 * Math.sin(6 * Math.PI * frequency * t) * Math.exp(-t * 8);
    buffer[start + i] += gain * tone * Math.min(1, t / 0.005) * Math.exp(-t * decay);
  }
}

const fadeOut = (buffer) => Array.from(buffer, (value, i) => value * Math.min(1, (buffer.length - i) / (0.1 * RATE)));

// A token gets home: four quick rising notes.
function tokenHome() {
  const buffer = new Float32Array(Math.floor(0.9 * RATE));
  [72, 76, 79, 84].forEach((note, i) => addChime(buffer, i * 0.08, note, 0.5, 6));
  return fadeOut(buffer);
}

// A player wins: "ta-ta-ta-taaa", a lift, then a held major chord.
function win() {
  const buffer = new Float32Array(Math.floor(2.8 * RATE));
  [[0, 67], [0.14, 67], [0.28, 67], [0.42, 72], [0.72, 69], [0.92, 71]]
    .forEach(([at, note]) => [0, -12, 4].forEach((shift, i) => addChime(buffer, at, note + shift, i ? 0.25 : 0.5, 5)));
  [60, 67, 72, 76, 79, 84].forEach((note) => addChime(buffer, 1.14, note, 0.4, 1.9));
  return fadeOut(buffer);
}

fs.mkdirSync(outDir, { recursive: true });
writeWav('music.wav', music(), MUSIC_RATE, 0.7);
writeWav('dice.wav', diceRoll());
writeWav('hop.wav', hop());
writeWav('capture.wav', capture());
writeWav('home.wav', tokenHome());
writeWav('win.wav', win());
console.log(`Wrote music.wav, dice.wav, hop.wav, capture.wav, home.wav and win.wav to ${outDir}`);
