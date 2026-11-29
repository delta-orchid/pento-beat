export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export interface FingerDetectionResult {
  fingerCount: number; // 0..5
  raisedFingers: {
    thumb: boolean;
    index: boolean;
    middle: boolean;
    ring: boolean;
    pinky: boolean;
  };
}

/**
 * Evaluates MediaPipe 21 hand landmarks to count raised fingers (0..5).
 * 
 * MediaPipe Landmark indices:
 * 0: Wrist
 * Thumb:  1 (CMC), 2 (MCP), 3 (IP), 4 (Tip)
 * Index:  5 (MCP), 6 (PIP), 7 (DIP), 8 (Tip)
 * Middle: 9 (MCP), 10 (PIP), 11 (DIP), 12 (Tip)
 * Ring:   13 (MCP), 14 (PIP), 15 (DIP), 16 (Tip)
 * Pinky:  17 (MCP), 18 (PIP), 19 (DIP), 20 (Tip)
 */
export function countRaisedFingers(
  landmarks: NormalizedLandmark[],
  isRightHand = true
): FingerDetectionResult {
  if (!landmarks || landmarks.length < 21) {
    return {
      fingerCount: 0,
      raisedFingers: {
        thumb: false,
        index: false,
        middle: false,
        ring: false,
        pinky: false,
      },
    };
  }

  const wrist = landmarks[0];

  // Helper: Euclidean distance squared between two landmarks
  const distSq = (a: NormalizedLandmark, b: NormalizedLandmark) =>
    (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;

  // 1. Non-thumb fingers: Compare tip distance from wrist vs. PIP joint distance from wrist
  // When a finger is extended upward/outward, tip is significantly further from wrist than PIP
  const isExtended = (tipIdx: number, pipIdx: number, mcpIdx: number) => {
    const tipDist = distSq(landmarks[tipIdx], wrist);
    const pipDist = distSq(landmarks[pipIdx], wrist);
    const mcpDist = distSq(landmarks[mcpIdx], wrist);

    // Tip should be further from wrist than PIP by a comfortable margin
    const distCheck = tipDist > pipDist * 1.15;
    // In typical screen-up orientation, tip is also above the PIP (lower y in canvas coords)
    const yCheck = landmarks[tipIdx].y < landmarks[pipIdx].y || tipDist > mcpDist * 1.35;
    return distCheck && yCheck;
  };

  const index = isExtended(8, 6, 5);
  const middle = isExtended(12, 10, 9);
  const ring = isExtended(16, 14, 13);
  const pinky = isExtended(20, 18, 17);

  // 2. Thumb: Evaluated laterally relative to the MCP joint and index MCP
  // Measure palm reference width (distance between index MCP 5 and pinky MCP 17)
  const palmWidthSq = distSq(landmarks[5], landmarks[17]);
  const thumbTipToPinkyMcp = distSq(landmarks[4], landmarks[17]);
  const thumbMcpToPinkyMcp = distSq(landmarks[2], landmarks[17]);

  // If thumb is extended outward from palm, tip is further away from the pinky MCP than the thumb base
  const thumbOutward = thumbTipToPinkyMcp > thumbMcpToPinkyMcp * 1.15;
  // Also check that thumb tip is not tucked close into the palm / index MCP
  const thumbTipToIndexMcp = distSq(landmarks[4], landmarks[5]);
  const thumbNotTucked = thumbTipToIndexMcp > palmWidthSq * 0.35;

  const thumb = thumbOutward && thumbNotTucked;

  const raisedFingers = { thumb, index, middle, ring, pinky };
  const fingerCount = [thumb, index, middle, ring, pinky].filter(Boolean).length;

  return { fingerCount, raisedFingers };
}

/**
 * Debounces finger changes across consecutive video frames
 * to prevent flickering during gesture transitions.
 */
export class GestureDebouncer {
  private lastCount = 0;
  private pendingCount = 0;
  private consecutiveCount = 0;
  private readonly thresholdFrames: number;

  constructor(thresholdFrames = 3) {
    this.thresholdFrames = thresholdFrames;
  }

  process(detectedCount: number): { stableCount: number; changed: boolean } {
    if (detectedCount === this.pendingCount) {
      this.consecutiveCount++;
    } else {
      this.pendingCount = detectedCount;
      this.consecutiveCount = 1;
    }

    if (this.consecutiveCount >= this.thresholdFrames && this.pendingCount !== this.lastCount) {
      this.lastCount = this.pendingCount;
      return { stableCount: this.lastCount, changed: true };
    }

    return { stableCount: this.lastCount, changed: false };
  }

  getStableCount(): number {
    return this.lastCount;
  }

  reset(): void {
    this.lastCount = 0;
    this.pendingCount = 0;
    this.consecutiveCount = 0;
  }
}
