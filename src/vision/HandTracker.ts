import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { countRaisedFingers, FingerDetectionResult, GestureDebouncer, NormalizedLandmark } from './fingerCounter';

export type GestureCallback = (result: {
  fingerCount: number;
  raisedFingers: FingerDetectionResult['raisedFingers'];
  landmarks: NormalizedLandmark[] | null;
  changed: boolean;
}) => void;

export class HandTracker {
  private handLandmarker: HandLandmarker | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private animationFrameId: number | null = null;
  private debouncer = new GestureDebouncer(3);

  private isRunning = false;
  private isLoaded = false;
  private callback: GestureCallback | null = null;

  async init(): Promise<void> {
    if (this.isLoaded) return;

    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.6,
      minTrackingConfidence: 0.6,
    });

    this.isLoaded = true;
  }

  setElements(video: HTMLVideoElement, canvas: HTMLCanvasElement): void {
    this.videoElement = video;
    this.canvasElement = canvas;
  }

  onGesture(cb: GestureCallback): void {
    this.callback = cb;
  }

  async startCamera(): Promise<void> {
    if (!this.videoElement) throw new Error('Video element not set');

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: 'user',
      },
    });

    this.videoElement.srcObject = stream;
    await new Promise<void>((resolve) => {
      if (!this.videoElement) return resolve();
      this.videoElement.onloadedmetadata = () => {
        this.videoElement?.play().then(() => resolve());
      };
    });

    if (!this.isLoaded) {
      await this.init();
    }

    this.isRunning = true;
    this.renderLoop();
  }

  stopCamera(): void {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.videoElement && this.videoElement.srcObject) {
      const stream = this.videoElement.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      this.videoElement.srcObject = null;
    }

    if (this.canvasElement) {
      const ctx = this.canvasElement.getContext('2d');
      ctx?.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
    }

    this.debouncer.reset();
  }

  getIsRunning(): boolean {
    return this.isRunning;
  }

  private renderLoop = () => {
    if (!this.isRunning || !this.videoElement || !this.canvasElement || !this.handLandmarker) {
      return;
    }

    const video = this.videoElement;
    const canvas = this.canvasElement;
    const ctx = canvas.getContext('2d');

    if (video.readyState >= 2 && ctx) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const startTimeMs = performance.now();
      const results = this.handLandmarker.detectForVideo(video, startTimeMs);

      let fingerCount = 0;
      let raisedFingers = {
        thumb: false,
        index: false,
        middle: false,
        ring: false,
        pinky: false,
      };
      let landmarks: NormalizedLandmark[] | null = null;

      if (results.landmarks && results.landmarks.length > 0) {
        landmarks = results.landmarks[0] as NormalizedLandmark[];
        const detection = countRaisedFingers(landmarks);
        fingerCount = detection.fingerCount;
        raisedFingers = detection.raisedFingers;

        this.drawHand(ctx, landmarks, raisedFingers, canvas.width, canvas.height);
      }

      const { stableCount, changed } = this.debouncer.process(fingerCount);

      if (this.callback) {
        this.callback({
          fingerCount: stableCount,
          raisedFingers,
          landmarks,
          changed,
        });
      }
    }

    this.animationFrameId = requestAnimationFrame(this.renderLoop);
  };

  private drawHand(
    ctx: CanvasRenderingContext2D,
    landmarks: NormalizedLandmark[],
    raisedFingers: FingerDetectionResult['raisedFingers'],
    width: number,
    height: number
  ) {
    const CONNECTIONS = [
      [0, 1], [1, 2], [2, 3], [3, 4], // thumb
      [0, 5], [5, 6], [6, 7], [7, 8], // index
      [0, 9], [9, 10], [10, 11], [11, 12], // middle
      [0, 13], [13, 14], [14, 15], [15, 16], // ring
      [0, 17], [17, 18], [18, 19], [19, 20], // pinky
      [5, 9], [9, 13], [13, 17], // palm across
    ];

    // Draw skeletal lines
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.7)'; // Indigo glow
    CONNECTIONS.forEach(([start, end]) => {
      const p1 = landmarks[start];
      const p2 = landmarks[end];
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.stroke();
    });

    // Draw landmark joints
    landmarks.forEach((p, idx) => {
      const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
      let isRaised = false;
      if (idx === 4) isRaised = raisedFingers.thumb;
      if (idx === 8) isRaised = raisedFingers.index;
      if (idx === 12) isRaised = raisedFingers.middle;
      if (idx === 16) isRaised = raisedFingers.ring;
      if (idx === 20) isRaised = raisedFingers.pinky;

      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, isTip ? (isRaised ? 8 : 6) : 4, 0, 2 * Math.PI);

      if (isTip && isRaised) {
        ctx.fillStyle = '#10B981'; // Vibrant emerald green for raised finger
        ctx.shadowColor = '#10B981';
        ctx.shadowBlur = 12;
      } else if (isTip) {
        ctx.fillStyle = '#64748B'; // Muted slate for lowered finger
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = '#818CF8';
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }
}
