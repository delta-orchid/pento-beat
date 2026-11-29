import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Square,
  Volume2,
  Camera,
  CameraOff,
  Flame,
  Award,
  Music,
  Target,
  Sparkles,
  Info,
  Radio
} from 'lucide-react';
import { audioEngine, StepTickEvent } from './audio/AudioEngine';
import {
  ROOT_KEYS,
  RootKey,
  SCALES,
  ScaleType,
  getScaleNotes,
  DegreeInfo
} from './music/scales';
import { HandTracker } from './vision/HandTracker';
import { TimingEvaluator, TimingEvaluation, TimingGrade } from './timing/TimingEvaluator';

export default function App() {
  // Transport & Music state
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(110);
  const [rootKey, setRootKey] = useState<RootKey>('C');
  const [scaleType, setScaleType] = useState<ScaleType>('major_pentatonic');
  const [activeDegree, setActiveDegree] = useState<number>(0); // 0 = none, 1..5
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [currentBeat, setCurrentBeat] = useState<number>(1);

  // Vision state
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraLoading, setCameraLoading] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [detectedFingers, setDetectedFingers] = useState<number>(0);

  // Timing & Trainer state
  const [trainerMode, setTrainerMode] = useState<'free' | 'guided'>('free');
  const [targetDegree, setTargetDegree] = useState<number>(1);
  const [nextTargetDegree, setNextTargetDegree] = useState<number>(2);
  const [lastTiming, setLastTiming] = useState<TimingEvaluation | null>(null);
  const [streak, setStreak] = useState<{ current: number; best: number }>({ current: 0, best: 0 });
  const [accuracyScore, setAccuracyScore] = useState<number>(100);

  // DOM Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handTrackerRef = useRef<HandTracker>(new HandTracker());
  const timingEvaluatorRef = useRef<TimingEvaluator>(new TimingEvaluator());

  // Current scale degree notes
  const scaleNotes: DegreeInfo[] = getScaleNotes(rootKey, scaleType, 4);

  // Handle active degree changes (from webcam or keyboard)
  const handleDegreeChange = useCallback((newDegree: number) => {
    setActiveDegree((prev) => {
      if (prev === newDegree) return prev;

      // When transitioning into or between active degrees (1..5), evaluate timing against the beat
      if (newDegree >= 1 && newDegree <= 5) {
        const transSec = audioEngine.getTransportSeconds();
        const evalResult = timingEvaluatorRef.current.evaluateTransition({
          transitionTimeSec: transSec,
          bpm,
          targetDegree: trainerMode === 'guided' ? targetDegree : undefined,
          actualDegree: newDegree,
          isGuidedMode: trainerMode === 'guided',
        });
        setLastTiming(evalResult);
        setStreak(timingEvaluatorRef.current.getStreak());
        setAccuracyScore(timingEvaluatorRef.current.getAccuracyScore());
      }

      audioEngine.setActiveDegree(newDegree);
      return newDegree;
    });
  }, [bpm, trainerMode, targetDegree]);

  // Subscribe to transport steps from AudioEngine
  useEffect(() => {
    const unsubscribe = audioEngine.subscribeStep((ev: StepTickEvent) => {
      setCurrentStep(ev.step);
      setCurrentBeat(ev.beat);

      // In Guided Mode, every bar (beat 1, step 0), prompt a new target degree
      if (ev.step === 0 && trainerMode === 'guided') {
        setTargetDegree((prevTarget) => {
          // Choose a new degree from 1..5 different from the current
          let nextDeg = Math.floor(Math.random() * 5) + 1;
          while (nextDeg === prevTarget) {
            nextDeg = Math.floor(Math.random() * 5) + 1;
          }
          setNextTargetDegree(Math.floor(Math.random() * 5) + 1);
          return nextDeg;
        });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [trainerMode]);

  // Sync parameters with audio engine
  useEffect(() => {
    audioEngine.setBpm(bpm);
  }, [bpm]);

  useEffect(() => {
    audioEngine.setRootKey(rootKey);
  }, [rootKey]);

  useEffect(() => {
    audioEngine.setScaleType(scaleType);
  }, [scaleType]);

  // Play / Stop toggle
  const togglePlay = async () => {
    try {
      await audioEngine.togglePlay();
      setIsPlaying(audioEngine.getIsPlaying());
    } catch (err) {
      console.error('Audio toggle error:', err);
    }
  };

  // Keyboard 1-5 fallback & degree controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const deg = parseInt(e.key, 10);
        handleDegreeChange(deg);
      } else if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const deg = parseInt(e.key, 10);
        // Only set to 0 if the released key matches current active degree
        setActiveDegree((current) => {
          if (current === deg) {
            audioEngine.setActiveDegree(0);
            return 0;
          }
          return current;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleDegreeChange]);

  // Webcam setup and gesture callback
  const toggleCamera = async () => {
    if (isCameraActive) {
      handTrackerRef.current.stopCamera();
      setIsCameraActive(false);
      setDetectedFingers(0);
      handleDegreeChange(0);
    } else {
      setCameraLoading(true);
      setCameraError(null);
      try {
        if (videoRef.current && canvasRef.current) {
          handTrackerRef.current.setElements(videoRef.current, canvasRef.current);
          handTrackerRef.current.onGesture(({ fingerCount, changed }) => {
            setDetectedFingers(fingerCount);
            if (changed) {
              handleDegreeChange(fingerCount);
            }
          });
          await handTrackerRef.current.startCamera();
          setIsCameraActive(true);
        }
      } catch (err: any) {
        console.error('Camera error:', err);
        setCameraError(err.message || 'Could not access webcam');
      } finally {
        setCameraLoading(false);
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      handTrackerRef.current.stopCamera();
      audioEngine.dispose();
    };
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', padding: '16px 24px', maxWidth: '1440px', margin: '0 auto', width: '100%' }}>
      {/* Top Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: isPlaying ? '#10B981' : '#64748B', boxShadow: isPlaying ? '0 0 12px #10B981' : 'none' }}></div>
            <h1 style={{ fontSize: '26px', fontWeight: '800', letterSpacing: '-0.03em', background: 'linear-gradient(90deg, #38BDF8, #818CF8, #C084FC)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              PENTO-BEAT
            </h1>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', backgroundColor: 'rgba(99, 102, 241, 0.15)', color: '#A5B4FC', border: '1px solid rgba(99, 102, 241, 0.3)', padding: '2px 8px', borderRadius: '999px', fontWeight: '600' }}>
              Gesture & Rhythm Trainer
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '3px' }}>
            Synthesized 4-on-the-floor beat • Hold 1–5 fingers for continuous quantized pentatonic piano riffs
          </p>
        </div>

        {/* Global Transport Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', backgroundColor: 'rgba(30, 41, 59, 0.7)', border: '1px solid rgba(51, 65, 85, 0.8)', padding: '8px 16px', borderRadius: '12px', backdropFilter: 'blur(8px)' }}>
          {/* Play/Stop Button */}
          <button
            onClick={togglePlay}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              borderRadius: '10px',
              fontWeight: '700',
              fontSize: '14px',
              color: '#ffffff',
              backgroundColor: isPlaying ? '#EF4444' : '#10B981',
              boxShadow: isPlaying ? '0 0 16px rgba(239, 68, 68, 0.5)' : '0 0 16px rgba(16, 185, 129, 0.5)',
              border: 'none',
            }}
          >
            {isPlaying ? <Square size={16} fill="#ffffff" /> : <Play size={16} fill="#ffffff" />}
            {isPlaying ? 'STOP' : 'PLAY'}
          </button>

          {/* BPM Control */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingLeft: '8px', borderLeft: '1px solid #334155' }}>
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#94A3B8' }}>BPM</span>
            <input
              type="range"
              min="70"
              max="150"
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              style={{ width: '90px', accentColor: '#38BDF8', cursor: 'pointer' }}
            />
            <span className="mono" style={{ fontSize: '14px', fontWeight: '700', color: '#38BDF8', minWidth: '32px' }}>
              {bpm}
            </span>
          </div>

          {/* Mode Selector */}
          <div style={{ display: 'flex', backgroundColor: '#0F172A', padding: '3px', borderRadius: '8px', border: '1px solid #334155' }}>
            <button
              onClick={() => setTrainerMode('free')}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                border: 'none',
                backgroundColor: trainerMode === 'free' ? '#3B82F6' : 'transparent',
                color: trainerMode === 'free' ? '#FFFFFF' : '#94A3B8',
              }}
            >
              Free Jam
            </button>
            <button
              onClick={() => setTrainerMode('guided')}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                border: 'none',
                backgroundColor: trainerMode === 'guided' ? '#8B5CF6' : 'transparent',
                color: trainerMode === 'guided' ? '#FFFFFF' : '#94A3B8',
              }}
            >
              Guided Drills
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Workspace Grid */}
      <main style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px', flex: 1, minHeight: 0 }}>
        {/* Left Column: Scale Selector, Metronome, Timing Meter, and 5 Pentatonic Pads */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          
          {/* Scale & Root Selection Toolbar */}
          <div style={{ backgroundColor: '#1E293B', padding: '14px 18px', borderRadius: '12px', border: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase' }}>Root:</span>
              <select
                value={rootKey}
                onChange={(e) => setRootKey(e.target.value as RootKey)}
                style={{ backgroundColor: '#0F172A', color: '#38BDF8', border: '1px solid #475569', borderRadius: '8px', padding: '6px 12px', fontWeight: '700', fontSize: '14px', outline: 'none' }}
              >
                {ROOT_KEYS.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {(Object.keys(SCALES) as ScaleType[]).map((key) => {
                const isSelected = scaleType === key;
                return (
                  <button
                    key={key}
                    onClick={() => setScaleType(key)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: isSelected ? '700' : '500',
                      backgroundColor: isSelected ? 'rgba(56, 189, 248, 0.15)' : '#0F172A',
                      color: isSelected ? '#38BDF8' : '#94A3B8',
                      border: isSelected ? '1px solid #38BDF8' : '1px solid #334155',
                    }}
                  >
                    {SCALES[key].name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-on-the-Floor Beat Metronome & Real-Time Timing Meter */}
          <div style={{ backgroundColor: '#111827', padding: '18px 22px', borderRadius: '14px', border: '1px solid #1F2937', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {/* 4-Beat LED Indicators */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Beat Grid</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[1, 2, 3, 4].map((b) => {
                    const isBeatActive = isPlaying && currentBeat === b;
                    const isDownbeat = b === 1;
                    return (
                      <div
                        key={b}
                        style={{
                          width: '42px',
                          height: '28px',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '800',
                          fontSize: '13px',
                          transition: 'all 0.08s ease-out',
                          backgroundColor: isBeatActive
                            ? (isDownbeat ? '#10B981' : '#38BDF8')
                            : '#1E293B',
                          color: isBeatActive ? '#000000' : '#475569',
                          boxShadow: isBeatActive
                            ? `0 0 16px ${isDownbeat ? '#10B981' : '#38BDF8'}`
                            : 'none',
                        }}
                      >
                        {b}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Timing Trainer Stats */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Flame size={18} color="#F59E0B" />
                  <span style={{ fontSize: '13px', color: '#94A3B8' }}>Streak:</span>
                  <span className="mono" style={{ fontSize: '15px', fontWeight: '800', color: '#F59E0B' }}>
                    {streak.current}
                  </span>
                  <span style={{ fontSize: '11px', color: '#64748B' }}>(Best: {streak.best})</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderLeft: '1px solid #374151', paddingLeft: '14px' }}>
                  <Award size={18} color="#10B981" />
                  <span style={{ fontSize: '13px', color: '#94A3B8' }}>Accuracy:</span>
                  <span className="mono" style={{ fontSize: '15px', fontWeight: '800', color: '#10B981' }}>
                    {accuracyScore}%
                  </span>
                </div>
              </div>
            </div>

            {/* Timing Accuracy Needle / Bar */}
            <div style={{ position: 'relative', height: '36px', backgroundColor: '#0B0F19', borderRadius: '8px', border: '1px solid #1E293B', display: 'flex', alignItems: 'center', padding: '0 12px', overflow: 'hidden' }}>
              {/* Early / Perfect / Late Zones */}
              <div style={{ position: 'absolute', left: 0, width: '40%', height: '100%', display: 'flex', alignItems: 'center', paddingLeft: '12px' }}>
                <span style={{ fontSize: '11px', fontWeight: '600', color: '#EF4444' }}>◄ EARLY</span>
              </div>
              <div style={{ position: 'absolute', left: '42%', width: '16%', height: '100%', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderLeft: '1px dashed #10B981', borderRight: '1px dashed #10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '10px', fontWeight: '700', color: '#10B981', letterSpacing: '0.05em' }}>PERFECT</span>
              </div>
              <div style={{ position: 'absolute', right: 0, width: '40%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '12px' }}>
                <span style={{ fontSize: '11px', fontWeight: '600', color: '#38BDF8' }}>LATE ►</span>
              </div>

              {/* Animated Timing Marker based on last evaluation */}
              {lastTiming && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${Math.max(5, Math.min(95, 50 + (lastTiming.offsetMs / 250) * 50))}%`,
                    top: '4px',
                    bottom: '4px',
                    width: '6px',
                    borderRadius: '3px',
                    backgroundColor:
                      lastTiming.grade === 'PERFECT' ? '#10B981' :
                      lastTiming.grade === 'GOOD' ? '#F59E0B' :
                      lastTiming.grade === 'EARLY' ? '#EF4444' : '#38BDF8',
                    boxShadow: '0 0 12px #ffffff',
                    transition: 'left 0.12s ease-out',
                  }}
                />
              )}
            </div>

            {/* Last Hit Feedback Badge */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {lastTiming ? (
                  <>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: '800',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        backgroundColor:
                          lastTiming.grade === 'PERFECT' ? 'rgba(16, 185, 129, 0.2)' :
                          lastTiming.grade === 'GOOD' ? 'rgba(245, 158, 11, 0.2)' :
                          lastTiming.grade === 'EARLY' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(56, 189, 248, 0.2)',
                        color:
                          lastTiming.grade === 'PERFECT' ? '#10B981' :
                          lastTiming.grade === 'GOOD' ? '#F59E0B' :
                          lastTiming.grade === 'EARLY' ? '#EF4444' : '#38BDF8',
                        border: `1px solid ${
                          lastTiming.grade === 'PERFECT' ? '#10B981' :
                          lastTiming.grade === 'GOOD' ? '#F59E0B' :
                          lastTiming.grade === 'EARLY' ? '#EF4444' : '#38BDF8'
                        }`,
                      }}
                    >
                      {lastTiming.grade} ({lastTiming.offsetMs > 0 ? `+${lastTiming.offsetMs}` : lastTiming.offsetMs} ms)
                    </span>
                    <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                      {lastTiming.grade === 'PERFECT' && 'Dead on the pocket! 🔥'}
                      {lastTiming.grade === 'GOOD' && 'Clean groove hit'}
                      {lastTiming.grade === 'EARLY' && 'Rushed the beat slightly'}
                      {lastTiming.grade === 'LATE' && 'Dragged slightly behind'}
                    </span>
                  </>
                ) : (
                  <span style={{ fontSize: '12px', color: '#64748B' }}>
                    Raise 1–5 fingers or press keys 1–5 on the beat to see timing feedback
                  </span>
                )}
              </div>

              {trainerMode === 'guided' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: 'rgba(139, 92, 246, 0.15)', padding: '4px 10px', borderRadius: '8px', border: '1px solid rgba(139, 92, 246, 0.3)' }}>
                  <Target size={15} color="#A78BFA" />
                  <span style={{ fontSize: '12px', color: '#DDD6FE', fontWeight: '600' }}>
                    Target: Degree {targetDegree} ({scaleNotes[targetDegree - 1]?.note})
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 5 Pentatonic Scale Degree Pads */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', flex: 1 }}>
            {scaleNotes.map((item) => {
              const isActive = activeDegree === item.degree;
              const isTarget = trainerMode === 'guided' && targetDegree === item.degree;

              return (
                <div
                  key={item.degree}
                  onMouseDown={() => handleDegreeChange(item.degree)}
                  onMouseUp={() => handleDegreeChange(0)}
                  onTouchStart={() => handleDegreeChange(item.degree)}
                  onTouchEnd={() => handleDegreeChange(0)}
                  style={{
                    backgroundColor: isActive ? 'rgba(56, 189, 248, 0.15)' : '#1E293B',
                    border: isActive
                      ? '2px solid #38BDF8'
                      : isTarget
                      ? '2px dashed #A78BFA'
                      : '1px solid #334155',
                    borderRadius: '14px',
                    padding: '16px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    boxShadow: isActive ? '0 0 24px rgba(56, 189, 248, 0.35)' : 'none',
                    transform: isActive ? 'scale(1.02)' : 'none',
                    transition: 'all 0.12s ease-out',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* Target Badge */}
                  {isTarget && (
                    <div style={{ position: 'absolute', top: '8px', right: '8px', backgroundColor: '#8B5CF6', color: '#ffffff', fontSize: '9px', fontWeight: '800', padding: '2px 6px', borderRadius: '4px' }}>
                      GOAL
                    </div>
                  )}

                  {/* Top: Finger Count Badge */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: isActive ? '#38BDF8' : '#0F172A',
                        color: isActive ? '#000000' : '#94A3B8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '800',
                        fontSize: '15px',
                      }}
                    >
                      {item.degree}
                    </div>
                    <span style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                      {item.degree === 1 ? '1 Finger' : `${item.degree} Fingers`}
                    </span>
                  </div>

                  {/* Middle: Note & Degree Interval */}
                  <div style={{ textAlign: 'center', margin: '14px 0' }}>
                    <div className="mono" style={{ fontSize: '28px', fontWeight: '800', color: isActive ? '#38BDF8' : '#F1F5F9' }}>
                      {item.note}
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: isActive ? '#BAE6FD' : '#94A3B8', marginTop: '2px' }}>
                      {item.name}
                    </div>
                  </div>

                  {/* Bottom: Riff Activity & Key Hint */}
                  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    {/* Active Riff Indicator Pulse */}
                    <div style={{ height: '4px', width: '80%', borderRadius: '2px', backgroundColor: isActive ? '#38BDF8' : '#334155', boxShadow: isActive ? '0 0 8px #38BDF8' : 'none' }}></div>
                    <span style={{ fontSize: '10px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Key [{item.degree}]
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Webcam Video Stage & HUD */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ backgroundColor: '#1E293B', borderRadius: '14px', border: '1px solid #334155', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Camera size={18} color="#38BDF8" />
                <span style={{ fontSize: '14px', fontWeight: '700', color: '#F1F5F9' }}>Webcam Hand Tracker</span>
              </div>
              <button
                onClick={toggleCamera}
                disabled={cameraLoading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: '600',
                  border: 'none',
                  backgroundColor: isCameraActive ? '#EF4444' : '#0284C7',
                  color: '#FFFFFF',
                }}
              >
                {cameraLoading ? (
                  'Starting...'
                ) : isCameraActive ? (
                  <>
                    <CameraOff size={14} /> Stop
                  </>
                ) : (
                  <>
                    <Camera size={14} /> Start
                  </>
                )}
              </button>
            </div>

            {/* Video Viewport Container */}
            <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3', backgroundColor: '#0B0F19', borderRadius: '10px', overflow: 'hidden', border: '1px solid #334155', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <video
                ref={videoRef}
                playsInline
                muted
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scaleX(-1)', // Mirrored for intuitive hand movement
                  display: isCameraActive ? 'block' : 'none',
                }}
              />
              <canvas
                ref={canvasRef}
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scaleX(-1)',
                  display: isCameraActive ? 'block' : 'none',
                }}
              />

              {!isCameraActive && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#64748B', padding: '16px', textAlign: 'center' }}>
                  <Radio size={36} color="#475569" />
                  <span style={{ fontSize: '13px', fontWeight: '600' }}>Camera is idle</span>
                  <span style={{ fontSize: '11px', color: '#475569' }}>
                    Click "Start" to detect fingers via MediaPipe, or hold keys 1–5 on keyboard
                  </span>
                </div>
              )}

              {cameraError && (
                <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.95)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '16px', textAlign: 'center' }}>
                  <span style={{ color: '#EF4444', fontWeight: '700', fontSize: '13px' }}>Camera Access Error</span>
                  <span style={{ color: '#94A3B8', fontSize: '11px', marginTop: '4px' }}>{cameraError}</span>
                  <span style={{ color: '#64748B', fontSize: '11px', marginTop: '8px' }}>You can still play using keys 1 to 5</span>
                </div>
              )}

              {/* HUD Badge Over Video */}
              {isCameraActive && (
                <div style={{ position: 'absolute', bottom: '10px', left: '10px', right: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(15, 23, 42, 0.85)', padding: '6px 12px', borderRadius: '8px', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>Detected Fingers:</span>
                  <span className="mono" style={{ fontSize: '16px', fontWeight: '800', color: detectedFingers > 0 ? '#10B981' : '#64748B' }}>
                    {detectedFingers > 0 ? `${detectedFingers} (Degree ${detectedFingers})` : 'Hands Down (Muted)'}
                  </span>
                </div>
              )}
            </div>

            {/* Quick Instruction Guide */}
            <div style={{ backgroundColor: '#0F172A', borderRadius: '8px', padding: '12px', border: '1px solid #1E293B', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Info size={14} color="#38BDF8" />
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#38BDF8' }}>How to play</span>
              </div>
              <ul style={{ fontSize: '11px', color: '#94A3B8', paddingLeft: '16px', lineHeight: '1.6' }}>
                <li>Press <strong>PLAY</strong> to start the synthesized 4-on-the-floor drums.</li>
                <li>Hold up <strong>1 to 5 fingers</strong> to play the pentatonic piano riff.</li>
                <li>Keep your hand up — the riff loops continuously in lockstep with the beat.</li>
                <li>Change fingers on the beat to train your internal rhythm and clock!</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
