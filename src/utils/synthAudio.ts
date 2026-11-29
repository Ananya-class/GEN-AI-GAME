// Procedural Synthwave / Cyberpunk WAV audio generator
// Renders musical tracks into WAV Blob URLs so HTMLAudioElement works offline with zero external dependencies.

export interface SynthTrackConfig {
  id: number;
  title: string;
  artist: string;
  bpm: number;
  bars: number;
  rootMidi: number;
  chords: number[][]; // semitone offsets from rootMidi
  bassPattern: number[]; // indices into chord or root offsets
  leadPattern: number[]; // semitone offsets from rootMidi (-1 = rest)
  style: 'night' | 'pulse' | 'drift';
}

export const SYNTH_TRACKS: SynthTrackConfig[] = [
  {
    id: 1,
    title: 'Synthetic Night [AI Gen]',
    artist: 'SoundHelix Neural Synth Alpha',
    bpm: 112,
    bars: 16,
    rootMidi: 45, // A2
    chords: [
      [0, 3, 7, 12],   // Am
      [-4, 0, 3, 8],   // F
      [-9, -5, 0, 3],  // C
      [-2, 2, 5, 10],  // G
    ],
    bassPattern: [0, 0, 12, 0, 0, 12, 0, 7],
    leadPattern: [12, -1, 15, 19, -1, 17, 15, 14, 12, -1, 10, 12, -1, 7, 10, -1],
    style: 'night',
  },
  {
    id: 2,
    title: 'Neon Pulse [AI Gen]',
    artist: 'SoundHelix Neural Synth Beta',
    bpm: 124,
    bars: 16,
    rootMidi: 40, // E2
    chords: [
      [0, 3, 7, 12],   // Em
      [-4, 0, 4, 8],   // C
      [-2, 2, 5, 10],  // D
      [-5, -2, 2, 7],  // Bm
    ],
    bassPattern: [0, 12, 0, 12, 0, 12, 7, 12],
    leadPattern: [12, 15, 19, -1, 24, 22, 19, 15, 14, -1, 17, 19, 15, 14, 12, -1],
    style: 'pulse',
  },
  {
    id: 3,
    title: 'Cyber Drift [AI Gen]',
    artist: 'SoundHelix Neural Synth Gamma',
    bpm: 98,
    bars: 16,
    rootMidi: 38, // D2
    chords: [
      [0, 3, 7, 12],   // Dm
      [-4, 0, 4, 8],   // Bb
      [-7, -4, 0, 5],  // Gm
      [-5, -1, 2, 7],  // A
    ],
    bassPattern: [0, 0, 7, 0, 12, 0, 7, 10],
    leadPattern: [12, -1, -1, 15, 19, -1, 17, 15, 12, -1, 14, -1, 10, -1, 7, -1],
    style: 'drift',
  },
];

const blobUrlCache = new Map<number, string>();

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function softClip(x: number): number {
  return Math.tanh(x);
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function encodeWavStereo(left: Float32Array, right: Float32Array, sampleRate: number): Blob {
  const numSamples = left.length;
  const buffer = new ArrayBuffer(44 + numSamples * 4);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 4, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true);  // PCM format
  view.setUint16(22, 2, true);  // Stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * 4, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function getSynthTrackUrl(track: SynthTrackConfig): string {
  const cached = blobUrlCache.get(track.id);
  if (cached) return cached;

  const sampleRate = 22050;
  const beatsPerBar = 4;
  const secondsPerBeat = 60 / track.bpm;
  const totalSeconds = track.bars * beatsPerBar * secondsPerBeat;
  const totalSamples = Math.floor(totalSeconds * sampleRate);

  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const stepsPerBar = 16;
  const stepDuration = (beatsPerBar * secondsPerBeat) / stepsPerBar;

  // Deterministic pseudo-random noise for drums
  let seed = track.id * 9973;
  const nextNoise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  let bassFilterL = 0;
  let bassFilterR = 0;
  let padFilterL = 0;
  let padFilterR = 0;
  let snareFilter = 0;

  let bassPhase = 0;
  let leadPhase = 0;
  const padPhases = [0, 0, 0, 0];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const totalStepFloat = t / stepDuration;
    const stepIndex = Math.floor(totalStepFloat);
    const stepFrac = totalStepFloat - stepIndex;
    const stepTime = stepFrac * stepDuration;

    const barIndex = Math.floor(stepIndex / stepsPerBar);
    const stepInBar = stepIndex % stepsPerBar;
    const chord = track.chords[barIndex % track.chords.length];
    const chordRootOffset = chord[0];

    // 1. Kick drum (beats 0, 4, 8, 12 for pulse; 0, 6, 8, 14 for night/drift)
    const kickStep =
      track.style === 'pulse'
        ? stepInBar % 4 === 0
        : stepInBar === 0 || stepInBar === 8 || (track.style === 'night' && stepInBar === 10);
    let kick = 0;
    if (kickStep && stepTime < 0.18) {
      const env = Math.exp(-stepTime * 22);
      const pitch = 48 + 115 * Math.exp(-stepTime * 45);
      kick = Math.sin(2 * Math.PI * pitch * stepTime) * env * 0.65;
    }

    // 2. Gated synth snare (beats 4 and 12)
    let snare = 0;
    if ((stepInBar === 4 || stepInBar === 12) && stepTime < 0.18) {
      const env = Math.exp(-stepTime * 16);
      const body = Math.sin(2 * Math.PI * 185 * stepTime) * Math.exp(-stepTime * 28);
      const rawNoise = nextNoise();
      snareFilter = snareFilter * 0.4 + rawNoise * 0.6;
      snare = (body * 0.45 + snareFilter * 0.45) * env;
    }

    // 3. Hi-hat (offbeats / 16ths)
    let hat = 0;
    const hatHit = track.style === 'pulse' ? stepInBar % 2 === 1 : stepInBar % 2 === 0 || stepInBar % 4 === 3;
    if (hatHit && stepTime < 0.05) {
      const env = Math.exp(-stepTime * 85);
      const raw = nextNoise();
      hat = raw * env * (stepInBar % 4 === 2 ? 0.18 : 0.1);
    }

    // 4. Driving synthwave bass (8th / 16th arpeggiated)
    const bassNoteStep = Math.floor(stepInBar / 2) % track.bassPattern.length;
    const bassMidi = track.rootMidi + chordRootOffset + track.bassPattern[bassNoteStep];
    const bassFreq = midiToFreq(bassMidi);
    bassPhase = (bassPhase + bassFreq / sampleRate) % 1;
    const bassSaw = 2 * bassPhase - 1;
    const bassSub = Math.sin(2 * Math.PI * bassPhase);
    const bassEnv = Math.exp(-((stepInBar % 2) * stepDuration + stepTime) * 7.5);
    const bassRaw = bassSaw * 0.55 + bassSub * 0.45;
    const bassCutoff = 0.14 + 0.22 * bassEnv;
    bassFilterL += bassCutoff * (bassRaw - bassFilterL);
    bassFilterR += bassCutoff * (bassRaw * 0.98 - bassFilterR);

    // 5. Lush detuned pad chords
    const lfo = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.12 * t);
    let padSumL = 0;
    let padSumR = 0;
    for (let c = 0; c < chord.length; c++) {
      const freq = midiToFreq(track.rootMidi + 12 + chord[c]);
      padPhases[c] = (padPhases[c] + freq / sampleRate) % 1;
      const p1 = 2 * padPhases[c] - 1;
      const p2 = 2 * ((padPhases[c] + 0.003 * Math.sin(t * 2 + c)) % 1) - 1;
      padSumL += p1 * 0.11;
      padSumR += p2 * 0.11;
    }
    const padCutoff = 0.06 + 0.09 * lfo;
    padFilterL += padCutoff * (padSumL - padFilterL);
    padFilterR += padCutoff * (padSumR - padFilterR);

    // 6. Melodic cyberpunk lead (active after bar 2, with subtle stereo echo feel)
    let leadL = 0;
    let leadR = 0;
    if (barIndex >= 1) {
      const leadOffset = track.leadPattern[stepInBar % track.leadPattern.length];
      if (leadOffset >= 0) {
        const leadFreq = midiToFreq(track.rootMidi + 12 + leadOffset + (barIndex % 8 >= 4 ? 0 : 0));
        leadPhase = (leadPhase + leadFreq / sampleRate) % 1;
        const sq = leadPhase < 0.38 ? 1 : -1;
        const tri = 1 - 4 * Math.abs(leadPhase - 0.5);
        const leadEnv = Math.min(1, stepTime * 60) * Math.exp(-stepTime * 5.5);
        const leadWave = (sq * 0.5 + tri * 0.5) * leadEnv * 0.22;
        const pan = 0.5 + 0.35 * Math.sin(t * 1.1);
        leadL = leadWave * (1 - pan * 0.5);
        leadR = leadWave * (0.5 + pan * 0.5);
      }
    }

    // Sidechain-style ducking on kick
    const duck = kickStep && stepTime < 0.16 ? 0.45 + 0.55 * (stepTime / 0.16) : 1;

    // Fade in / out at track edges for clean looping
    let masterEnv = 1;
    if (t < 0.05) masterEnv = t / 0.05;
    else if (t > totalSeconds - 0.15) masterEnv = Math.max(0, (totalSeconds - t) / 0.15);

    const mixL = (kick + snare * 0.9 + hat + (bassFilterL * 0.55 + padFilterL * 0.75) * duck + leadL) * masterEnv;
    const mixR = (kick + snare * 0.9 + hat + (bassFilterR * 0.55 + padFilterR * 0.75) * duck + leadR) * masterEnv;

    left[i] = softClip(mixL * 0.85);
    right[i] = softClip(mixR * 0.85);
  }

  const wavBlob = encodeWavStereo(left, right, sampleRate);
  const url = URL.createObjectURL(wavBlob);
  blobUrlCache.set(track.id, url);
  return url;
}
