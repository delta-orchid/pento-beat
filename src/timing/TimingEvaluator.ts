export type TimingGrade = 'PERFECT' | 'GOOD' | 'EARLY' | 'LATE' | 'NONE';

export interface TimingEvaluation {
  offsetMs: number; // negative = early, positive = late
  grade: TimingGrade;
  timestamp: number;
  beatIndex: number; // closest quarter beat (0..3)
  streak: number;
  accuracyScore: number; // 0..100%
  targetDegree?: number;
  isGuidedMatch?: boolean;
}

export interface GuidedPrompt {
  targetDegree: number; // 1..5
  targetMeasure: number; // which measure
  targetBeat: number; // which beat (1..4)
  remainingBeats: number;
}

export class TimingEvaluator {
  private currentStreak = 0;
  private bestStreak = 0;
  private totalTransitions = 0;
  private onBeatHits = 0; // PERFECT or GOOD
  private recentHistory: TimingEvaluation[] = [];

  // Webcam latency compensation in milliseconds (~40ms typical frame pipeline delay)
  private latencyCompMs = 40;

  evaluateTransition(params: {
    transitionTimeSec: number;
    bpm: number;
    targetDegree?: number;
    actualDegree: number;
    isGuidedMode?: boolean;
  }): TimingEvaluation {
    const { transitionTimeSec, bpm, targetDegree, actualDegree, isGuidedMode } = params;

    const beatDurationSec = 60 / bpm;
    const beatDurationMs = beatDurationSec * 1000;

    // Compensate for camera acquisition & processing delay
    const compensatedSec = Math.max(0, transitionTimeSec - this.latencyCompMs / 1000);

    // Find position within the quarter note beat
    const beatPhaseSec = compensatedSec % beatDurationSec;
    // Offset relative to the nearest beat boundary:
    // If beatPhaseSec < beatDurationSec / 2 -> late (+offset)
    // If beatPhaseSec >= beatDurationSec / 2 -> early (-offset)
    let offsetSec = beatPhaseSec;
    if (beatPhaseSec > beatDurationSec / 2) {
      offsetSec = beatPhaseSec - beatDurationSec;
    }
    const offsetMs = Math.round(offsetSec * 1000);

    const closestBeat = Math.round((compensatedSec / beatDurationSec) % 4) % 4;

    // Timing thresholds (adaptive to BPM, but capped for realism)
    const perfectThresholdMs = Math.max(35, Math.round(0.08 * beatDurationMs));
    const goodThresholdMs = Math.max(75, Math.round(0.18 * beatDurationMs));

    let grade: TimingGrade = 'NONE';
    const absOffset = Math.abs(offsetMs);

    let isGuidedMatch = true;
    if (isGuidedMode && targetDegree !== undefined && targetDegree !== actualDegree) {
      isGuidedMatch = false;
    }

    if (absOffset <= perfectThresholdMs) {
      grade = 'PERFECT';
    } else if (absOffset <= goodThresholdMs) {
      grade = 'GOOD';
    } else if (offsetMs < 0) {
      grade = 'EARLY';
    } else {
      grade = 'LATE';
    }

    if ((grade === 'PERFECT' || grade === 'GOOD') && isGuidedMatch) {
      this.currentStreak++;
      this.onBeatHits++;
      if (this.currentStreak > this.bestStreak) {
        this.bestStreak = this.currentStreak;
      }
    } else {
      this.currentStreak = 0;
    }

    this.totalTransitions++;
    const accuracyScore = Math.round((this.onBeatHits / this.totalTransitions) * 100);

    const result: TimingEvaluation = {
      offsetMs,
      grade,
      timestamp: Date.now(),
      beatIndex: closestBeat,
      streak: this.currentStreak,
      accuracyScore,
      targetDegree,
      isGuidedMatch,
    };

    this.recentHistory = [result, ...this.recentHistory.slice(0, 19)];
    return result;
  }

  getStreak(): { current: number; best: number } {
    return { current: this.currentStreak, best: this.bestStreak };
  }

  getAccuracyScore(): number {
    if (this.totalTransitions === 0) return 100;
    return Math.round((this.onBeatHits / this.totalTransitions) * 100);
  }

  getRecentHistory(): TimingEvaluation[] {
    return this.recentHistory;
  }

  reset(): void {
    this.currentStreak = 0;
    this.bestStreak = 0;
    this.totalTransitions = 0;
    this.onBeatHits = 0;
    this.recentHistory = [];
  }
}
