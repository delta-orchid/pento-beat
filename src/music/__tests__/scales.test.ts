import { describe, it, expect } from 'vitest';
import { getScaleNotes, getRiffVoicing, SCALES } from '../scales';

describe('Scales & Music Theory', () => {
  it('correctly builds C Major Pentatonic', () => {
    const notes = getScaleNotes('C', 'major_pentatonic', 4);
    expect(notes.map(n => n.note)).toEqual(['C4', 'D4', 'E4', 'G4', 'A4']);
    expect(notes[0].midi).toBe(60);
    expect(notes[4].midi).toBe(69);
  });

  it('correctly builds C Minor Pentatonic', () => {
    const notes = getScaleNotes('C', 'minor_pentatonic', 4);
    expect(notes.map(n => n.note)).toEqual(['C4', 'D#4', 'F4', 'G4', 'A#4']);
    expect(notes[0].midi).toBe(60);
    expect(notes[1].midi).toBe(63); // 60 + 3 semitones (Eb/D#)
  });

  it('correctly builds C Egyptian (Suspended) Pentatonic', () => {
    const notes = getScaleNotes('C', 'egyptian_pentatonic', 4);
    expect(notes.map(n => n.note)).toEqual(['C4', 'D4', 'F4', 'G4', 'A#4']);
  });

  it('handles octave transitions across root keys, e.g. A Major Pentatonic', () => {
    const notes = getScaleNotes('A', 'major_pentatonic', 4);
    // A4 (69), B4 (71), C#5 (73), E5 (76), F#5 (78)
    expect(notes.map(n => n.note)).toEqual(['A4', 'B4', 'C#5', 'E5', 'F#5']);
  });

  it('produces valid voicing components for riffs', () => {
    const voicing = getRiffVoicing('C', 'major_pentatonic', 1, 4);
    expect(voicing.anchorNote).toBe('C4');
    expect(voicing.lowAnchorNote).toBe('C3');
    expect(voicing.accentNote).toBe('D4');
    expect(voicing.highNote).toBe('C5');
  });
});
