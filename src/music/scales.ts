export type ScaleType = 'major_pentatonic' | 'minor_pentatonic' | 'egyptian_pentatonic';

export interface ScaleDefinition {
  id: ScaleType;
  name: string;
  description: string;
  intervals: number[]; // semitone offsets from root
  degreeNames: string[]; // friendly scale degree descriptors
}

export const ROOT_KEYS = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'
] as const;

export type RootKey = typeof ROOT_KEYS[number];

export const CHROMATIC_SCALE = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'
];

export const SCALES: Record<ScaleType, ScaleDefinition> = {
  major_pentatonic: {
    id: 'major_pentatonic',
    name: 'Major Pentatonic',
    description: 'Bright, uplifting, and resonant (1 - 2 - 3 - 5 - 6)',
    intervals: [0, 2, 4, 7, 9],
    degreeNames: ['1 (Root)', '2 (Maj 2nd)', '3 (Maj 3rd)', '5 (Perf 5th)', '6 (Maj 6th)'],
  },
  minor_pentatonic: {
    id: 'minor_pentatonic',
    name: 'Minor Pentatonic',
    description: 'Soulful, bluesy, and introspective (1 - ♭3 - 4 - 5 - ♭7)',
    intervals: [0, 3, 5, 7, 10],
    degreeNames: ['1 (Root)', '♭3 (Min 3rd)', '4 (Perf 4th)', '5 (Perf 5th)', '♭7 (Min 7th)'],
  },
  egyptian_pentatonic: {
    id: 'egyptian_pentatonic',
    name: 'Egyptian (Suspended) Pentatonic',
    description: 'Ancient, open, and suspended sound (1 - 2 - 4 - 5 - ♭7)',
    intervals: [0, 2, 5, 7, 10],
    degreeNames: ['1 (Root)', '2 (Maj 2nd)', '4 (Perf 4th)', '5 (Perf 5th)', '♭7 (Min 7th)'],
  },
};

export interface DegreeInfo {
  degree: number; // 1 to 5
  note: string; // e.g. "C4"
  midi: number; // MIDI note number
  name: string; // degree name, e.g. "1 (Root)"
  noteName: string; // e.g. "C"
  octave: number;
}

export function getScaleNotes(root: RootKey, scaleType: ScaleType, baseOctave = 4): DegreeInfo[] {
  const rootIndex = CHROMATIC_SCALE.indexOf(root);
  if (rootIndex === -1) {
    throw new Error(`Invalid root key: ${root}`);
  }

  const def = SCALES[scaleType];
  const rootMidi = 12 * (baseOctave + 1) + rootIndex; // C4 is 60

  return def.intervals.map((interval, idx) => {
    const midi = rootMidi + interval;
    const semitone = (rootIndex + interval) % 12;
    const noteName = CHROMATIC_SCALE[semitone];
    const octave = Math.floor(midi / 12) - 1;
    const note = `${noteName}${octave}`;

    return {
      degree: idx + 1,
      note,
      midi,
      name: def.degreeNames[idx],
      noteName,
      octave,
    };
  });
}

// Generate companion notes for an active degree in the riff
export function getRiffVoicing(root: RootKey, scaleType: ScaleType, degree: number, baseOctave = 4): {
  anchorNote: string;
  lowAnchorNote: string;
  accentNote: string;
  highNote: string;
} {
  const notes = getScaleNotes(root, scaleType, baseOctave);
  const clampedDegree = Math.max(1, Math.min(5, degree));
  const active = notes[clampedDegree - 1];

  // Lower octave anchor for bass foundation
  const lowMidi = active.midi - 12;
  const lowSemitone = (lowMidi % 12 + 12) % 12;
  const lowOctave = Math.floor(lowMidi / 12) - 1;
  const lowAnchorNote = `${CHROMATIC_SCALE[lowSemitone]}${lowOctave}`;

  // Next pentatonic step in sequence for syncopated melodic movement
  const nextDegreeIndex = clampedDegree % 5; // next in scale
  const next = notes[nextDegreeIndex];
  const accentNote = next.note;

  // Higher octave companion
  const highMidi = active.midi + 12;
  const highSemitone = (highMidi % 12 + 12) % 12;
  const highOctave = Math.floor(highMidi / 12) - 1;
  const highNote = `${CHROMATIC_SCALE[highSemitone]}${highOctave}`;

  return {
    anchorNote: active.note,
    lowAnchorNote,
    accentNote,
    highNote,
  };
}
