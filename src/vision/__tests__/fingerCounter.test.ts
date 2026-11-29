import { describe, it, expect } from 'vitest';
import { countRaisedFingers, GestureDebouncer, NormalizedLandmark } from '../fingerCounter';

// Helper to create synthetic 21 hand landmarks
function makeHand(raised: { thumb: boolean; index: boolean; middle: boolean; ring: boolean; pinky: boolean }): NormalizedLandmark[] {
  const lm: NormalizedLandmark[] = new Array(21).fill(null).map(() => ({ x: 0.5, y: 0.8, z: 0 }));
  
  // Wrist
  lm[0] = { x: 0.5, y: 0.8, z: 0 };

  // Thumb
  lm[1] = { x: 0.45, y: 0.75, z: 0 };
  lm[2] = { x: 0.42, y: 0.70, z: 0 };
  lm[3] = { x: 0.38, y: 0.65, z: 0 };
  lm[4] = raised.thumb ? { x: 0.25, y: 0.55, z: 0 } : { x: 0.45, y: 0.68, z: 0 };

  // Index
  lm[5] = { x: 0.45, y: 0.60, z: 0 };
  lm[6] = { x: 0.45, y: 0.50, z: 0 };
  lm[7] = { x: 0.45, y: 0.40, z: 0 };
  lm[8] = raised.index ? { x: 0.45, y: 0.25, z: 0 } : { x: 0.45, y: 0.55, z: 0 };

  // Middle
  lm[9] = { x: 0.50, y: 0.58, z: 0 };
  lm[10] = { x: 0.50, y: 0.48, z: 0 };
  lm[11] = { x: 0.50, y: 0.38, z: 0 };
  lm[12] = raised.middle ? { x: 0.50, y: 0.22, z: 0 } : { x: 0.50, y: 0.55, z: 0 };

  // Ring
  lm[13] = { x: 0.55, y: 0.60, z: 0 };
  lm[14] = { x: 0.55, y: 0.50, z: 0 };
  lm[15] = { x: 0.55, y: 0.40, z: 0 };
  lm[16] = raised.ring ? { x: 0.55, y: 0.26, z: 0 } : { x: 0.55, y: 0.55, z: 0 };

  // Pinky
  lm[17] = { x: 0.60, y: 0.63, z: 0 };
  lm[18] = { x: 0.60, y: 0.54, z: 0 };
  lm[19] = { x: 0.60, y: 0.45, z: 0 };
  lm[20] = raised.pinky ? { x: 0.60, y: 0.32, z: 0 } : { x: 0.60, y: 0.58, z: 0 };

  return lm;
}

describe('Finger Counter & Debouncer', () => {
  it('detects 0 fingers (fist / retracted)', () => {
    const lm = makeHand({ thumb: false, index: false, middle: false, ring: false, pinky: false });
    const res = countRaisedFingers(lm);
    expect(res.fingerCount).toBe(0);
  });

  it('detects 1 finger (index extended)', () => {
    const lm = makeHand({ thumb: false, index: true, middle: false, ring: false, pinky: false });
    const res = countRaisedFingers(lm);
    expect(res.fingerCount).toBe(1);
    expect(res.raisedFingers.index).toBe(true);
    expect(res.raisedFingers.middle).toBe(false);
  });

  it('detects 2 fingers (peace / V sign)', () => {
    const lm = makeHand({ thumb: false, index: true, middle: true, ring: false, pinky: false });
    const res = countRaisedFingers(lm);
    expect(res.fingerCount).toBe(2);
    expect(res.raisedFingers.index).toBe(true);
    expect(res.raisedFingers.middle).toBe(true);
  });

  it('detects 5 fingers (open hand)', () => {
    const lm = makeHand({ thumb: true, index: true, middle: true, ring: true, pinky: true });
    const res = countRaisedFingers(lm);
    expect(res.fingerCount).toBe(5);
  });

  it('debouncer requires consecutive frames before triggering change', () => {
    const debouncer = new GestureDebouncer(3);
    
    // Frame 1 of '2'
    let res = debouncer.process(2);
    expect(res.changed).toBe(false);
    expect(res.stableCount).toBe(0);

    // Frame 2 of '2'
    res = debouncer.process(2);
    expect(res.changed).toBe(false);
    expect(res.stableCount).toBe(0);

    // Frame 3 of '2' -> should trigger change!
    res = debouncer.process(2);
    expect(res.changed).toBe(true);
    expect(res.stableCount).toBe(2);

    // Frame 4 of '2' -> unchanged
    res = debouncer.process(2);
    expect(res.changed).toBe(false);
    expect(res.stableCount).toBe(2);
  });
});
