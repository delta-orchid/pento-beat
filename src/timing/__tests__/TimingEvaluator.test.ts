import { describe, it, expect, beforeEach } from 'vitest';
import { TimingEvaluator } from '../TimingEvaluator';

describe('TimingEvaluator', () => {
  let evaluator: TimingEvaluator;

  beforeEach(() => {
    evaluator = new TimingEvaluator();
  });

  it('grades near-zero offset as PERFECT', () => {
    // 120 BPM -> 0.5s per beat. At t = 1.04s (latencyComp 40ms -> compensated 1.00s exactly on beat 2)
    const result = evaluator.evaluateTransition({
      transitionTimeSec: 1.04,
      bpm: 120,
      actualDegree: 1,
    });

    expect(result.grade).toBe('PERFECT');
    expect(Math.abs(result.offsetMs)).toBeLessThanOrEqual(35);
    expect(result.streak).toBe(1);
    expect(result.accuracyScore).toBe(100);
  });

  it('grades small offset as GOOD', () => {
    // Offset ~ 60ms
    const result = evaluator.evaluateTransition({
      transitionTimeSec: 1.10,
      bpm: 120,
      actualDegree: 2,
    });

    expect(result.grade).toBe('GOOD');
    expect(result.streak).toBe(1);
  });

  it('grades large negative offset as EARLY and resets streak', () => {
    // Early by 150ms
    const result = evaluator.evaluateTransition({
      transitionTimeSec: 0.89,
      bpm: 120,
      actualDegree: 3,
    });

    expect(result.grade).toBe('EARLY');
    expect(result.offsetMs).toBeLessThan(0);
    expect(result.streak).toBe(0);
  });

  it('grades large positive offset as LATE and resets streak', () => {
    // Late by 180ms
    const result = evaluator.evaluateTransition({
      transitionTimeSec: 1.22,
      bpm: 120,
      actualDegree: 4,
    });

    expect(result.grade).toBe('LATE');
    expect(result.offsetMs).toBeGreaterThan(0);
    expect(result.streak).toBe(0);
  });
});
