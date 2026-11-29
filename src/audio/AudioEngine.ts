import * as Tone from 'tone';
import { RootKey, ScaleType, getRiffVoicing } from '../music/scales';

export interface StepTickEvent {
  step: number; // 0..15 in 16th-note measure
  beat: number; // 1..4
  isQuarterBeat: boolean;
  activeDegree: number;
}

export type StepCallback = (event: StepTickEvent) => void;

export class AudioEngine {
  private kickSynth: Tone.MembraneSynth | null = null;
  private snareSynth: Tone.NoiseSynth | null = null;
  private hihatSynth: Tone.MetalSynth | null = null;
  private pianoSynth: Tone.PolySynth | null = null;
  private masterLimiter: Tone.Limiter | null = null;
  private pianoReverb: Tone.Reverb | null = null;

  private isInitialized = false;
  private isPlaying = false;
  private loopId: number | null = null;
  private currentStep = 0;

  private currentBpm = 110;
  private rootKey: RootKey = 'C';
  private scaleType: ScaleType = 'major_pentatonic';
  private activeDegree = 0; // 0 = no hand / off, 1..5 = active degree

  private stepListeners: Set<StepCallback> = new Set();

  async init(): Promise<void> {
    if (this.isInitialized) return;

    await Tone.start();

    // Limiter on master output to avoid clipping
    this.masterLimiter = new Tone.Limiter(-0.5).toDestination();

    // 1. Kick Drum (4-on-the-floor foundation)
    this.kickSynth = new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 6,
      oscillator: { type: 'sine' },
      envelope: {
        attack: 0.001,
        decay: 0.35,
        sustain: 0.01,
        release: 0.4,
      },
    });
    const kickGain = new Tone.Gain(0.9).connect(this.masterLimiter);
    this.kickSynth.connect(kickGain);

    // 2. Snare / Clap (Beats 2 & 4)
    this.snareSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: {
        attack: 0.002,
        decay: 0.18,
        sustain: 0,
      },
    });
    const snareFilter = new Tone.Filter({
      frequency: 2200,
      type: 'bandpass',
      Q: 1.2,
    });
    const snareGain = new Tone.Gain(0.5).connect(this.masterLimiter);
    this.snareSynth.connect(snareFilter);
    snareFilter.connect(snareGain);

    // 3. Hi-Hat (Off-beat 8ths on the "&" of each beat + light ghost notes)
    this.hihatSynth = new Tone.MetalSynth({
      envelope: {
        attack: 0.001,
        decay: 0.06,
        release: 0.04,
      },
      harmonicity: 4.8,
      modulationIndex: 28,
      resonance: 4000,
      octaves: 1.2,
    });
    const hihatGain = new Tone.Gain(0.28).connect(this.masterLimiter);
    this.hihatSynth.connect(hihatGain);

    // 4. Synthesized Piano Riff (PolySynth with warm acoustic/FM tone + chorus & reverb)
    this.pianoReverb = new Tone.Reverb({
      decay: 1.8,
      preDelay: 0.01,
      wet: 0.22,
    });
    await this.pianoReverb.generate();

    const pianoChorus = new Tone.Chorus(2.5, 2.5, 0.2).start();
    const pianoGain = new Tone.Gain(0.7).connect(this.masterLimiter);

    this.pianoSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: 'triangle',
      },
      envelope: {
        attack: 0.004,
        decay: 0.38,
        sustain: 0.15,
        release: 0.5,
      },
    });

    this.pianoSynth.connect(pianoChorus);
    pianoChorus.connect(this.pianoReverb);
    this.pianoReverb.connect(pianoGain);

    Tone.Transport.bpm.value = this.currentBpm;
    Tone.Transport.timeSignature = 4;

    this.setupTransportLoop();
    this.isInitialized = true;
  }

  private setupTransportLoop() {
    // 16th note subdivision loop
    this.loopId = Tone.Transport.scheduleRepeat((time) => {
      const step = this.currentStep;
      const beat = Math.floor(step / 4) + 1; // 1, 2, 3, 4
      const isQuarterBeat = step % 4 === 0;

      // 1. Kick on every quarter note (steps 0, 4, 8, 12)
      if (step === 0 || step === 4 || step === 8 || step === 12) {
        this.kickSynth?.triggerAttackRelease('C1', '8n', time, 0.95);
      }

      // 2. Snare on beats 2 and 4 (steps 4 and 12)
      if (step === 4 || step === 12) {
        this.snareSynth?.triggerAttackRelease('16n', time, 0.7);
      }

      // 3. Off-beat 8th Hi-hats (steps 2, 6, 10, 14) and light ghost hits
      if (step === 2 || step === 6 || step === 10 || step === 14) {
        this.hihatSynth?.triggerAttackRelease('32n', time, 0.6);
      } else if (step % 2 === 0) {
        // subtle pedal/closed hat on the downbeat
        this.hihatSynth?.triggerAttackRelease('64n', time, 0.2);
      }

      // 4. Quantized Piano Riff (Only plays when activeDegree is 1..5)
      if (this.activeDegree >= 1 && this.activeDegree <= 5 && this.pianoSynth) {
        const voicing = getRiffVoicing(this.rootKey, this.scaleType, this.activeDegree);

        // Syncopated 1-bar rhythmic riff pattern:
        // Step 0: Downbeat anchor + low anchor note
        // Step 3: Off-beat bounce
        // Step 6: Syncopated anchor
        // Step 8: Mid-bar punch
        // Step 10: Melodic accent note
        // Step 14: Pick-up high bounce
        switch (step) {
          case 0:
            this.pianoSynth.triggerAttackRelease([voicing.anchorNote, voicing.lowAnchorNote], '8n', time, 0.85);
            break;
          case 3:
            this.pianoSynth.triggerAttackRelease(voicing.accentNote, '16n', time, 0.65);
            break;
          case 6:
            this.pianoSynth.triggerAttackRelease(voicing.anchorNote, '16n', time, 0.75);
            break;
          case 8:
            this.pianoSynth.triggerAttackRelease([voicing.anchorNote, voicing.highNote], '8n', time, 0.8);
            break;
          case 10:
            this.pianoSynth.triggerAttackRelease(voicing.accentNote, '16n', time, 0.7);
            break;
          case 14:
            this.pianoSynth.triggerAttackRelease(voicing.highNote, '16n', time, 0.6);
            break;
          default:
            break;
        }
      }

      // Notify UI via Tone.Draw to stay synchronized with screen repaints
      const activeDeg = this.activeDegree;
      Tone.Draw.schedule(() => {
        const event: StepTickEvent = {
          step,
          beat,
          isQuarterBeat,
          activeDegree: activeDeg,
        };
        this.stepListeners.forEach((fn) => fn(event));
      }, time);

      this.currentStep = (this.currentStep + 1) % 16;
    }, '16n');
  }

  async start(): Promise<void> {
    if (!this.isInitialized) {
      await this.init();
    }
    if (Tone.context.state !== 'running') {
      await Tone.context.resume();
    }
    this.currentStep = 0;
    Tone.Transport.position = 0;
    Tone.Transport.start();
    this.isPlaying = true;
  }

  stop(): void {
    if (this.isPlaying) {
      Tone.Transport.stop();
      this.isPlaying = false;
      this.currentStep = 0;
      this.pianoSynth?.releaseAll();
    }
  }

  togglePlay(): Promise<void> {
    if (this.isPlaying) {
      this.stop();
      return Promise.resolve();
    } else {
      return this.start();
    }
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  setBpm(bpm: number): void {
    const clamped = Math.max(60, Math.min(180, bpm));
    this.currentBpm = clamped;
    Tone.Transport.bpm.rampTo(clamped, 0.05);
  }

  getBpm(): number {
    return this.currentBpm;
  }

  setRootKey(root: RootKey): void {
    this.rootKey = root;
  }

  setScaleType(scaleType: ScaleType): void {
    this.scaleType = scaleType;
  }

  setActiveDegree(degree: number): void {
    // 0 = hands down (no notes), 1..5 = scale degrees
    const clamped = Math.max(0, Math.min(5, Math.floor(degree)));
    if (this.activeDegree !== clamped) {
      this.activeDegree = clamped;
      if (clamped === 0) {
        // Release ongoing piano notes
        this.pianoSynth?.releaseAll();
      }
    }
  }

  getActiveDegree(): number {
    return this.activeDegree;
  }

  subscribeStep(cb: StepCallback): () => void {
    this.stepListeners.add(cb);
    return () => {
      this.stepListeners.delete(cb);
    };
  }

  // Returns current transport position in seconds
  getTransportSeconds(): number {
    return Tone.Transport.seconds;
  }

  dispose(): void {
    if (this.loopId !== null) {
      Tone.Transport.clear(this.loopId);
      this.loopId = null;
    }
    this.stop();
    this.kickSynth?.dispose();
    this.snareSynth?.dispose();
    this.hihatSynth?.dispose();
    this.pianoSynth?.dispose();
    this.pianoReverb?.dispose();
    this.masterLimiter?.dispose();
    this.stepListeners.clear();
    this.isInitialized = false;
  }
}

export const audioEngine = new AudioEngine();
