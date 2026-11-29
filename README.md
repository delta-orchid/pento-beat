# Pento-Beat 🎹🖐️

<p align="center">
  <strong>Master Rhythm, Internalize Scales, and Train Your Ear Through Multimodal Computer Vision</strong>
</p>

<p align="center">
  <a href="#the-pedagogy-why-it-works"><img src="https://img.shields.io/badge/Pedagogy-Multimodal%20Embodiment-6366f1?style=for-the-badge&logo=soundcharts&logoColor=white" alt="Pedagogy: Multimodal Embodiment" /></a>
  <a href="#the-pedagogy-why-it-works"><img src="https://img.shields.io/badge/Audio-100%25%20Procedural%20Synthesis-10b981?style=for-the-badge&logo=audioboom&logoColor=white" alt="100% Procedural Synthesis" /></a>
  <a href="#engineering-deep-dive"><img src="https://img.shields.io/badge/Vision-MediaPipe%20Hand%20Tracking-f59e0b?style=for-the-badge&logo=google&logoColor=white" alt="MediaPipe Hand Tracking" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 18" />
  <img src="https://img.shields.io/badge/Tone.js-Web_Audio_API-orange?style=flat-square" alt="Tone.js" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Vitest-14_Tests_Passing-729B1B?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License" />
</p>

---

## Overview

Traditional ear training and scale practice are notorious for being sterile, tedious, and disconnected from natural physical movement. Staring at sheet music or drilling flashcards turns musical intuition into an academic chore.

**Pento-Beat** reimagines music fundamentals as an intuitive, full-body flow state. By fusing real-time **MediaPipe hand landmark computer vision** with a zero-sample **Tone.js procedural audio engine**, Pento-Beat lets you conduct continuous, quantized piano riffs over an infectious 4-on-the-floor groove using only your hands.

Hold up **1 to 5 fingers** in front of your webcam to control diatonic scale degrees. Change gestures on the beat to lock into the groove, train your internal clock, and internalize beautiful scale patterns and interval relationships—**all without touching an instrument or memorizing music theory.**

---

## The Pedagogy: Why It Works

Most beginner musicians struggle with two core hurdles: **rhythmic insecurity (poor timing)** and **pitch dissonance (fear of hitting wrong notes)**. Pento-Beat eliminates both barriers through three targeted pedagogical pillars:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            THE PENTO-BEAT TRIAD                             │
├──────────────────────┬───────────────────────────────┬──────────────────────┤
│ 1. Multimodal        │ 2. Subconscious Scale         │ 3. Metronomic        │
│    Embodiment        │    Absorption                 │    Internal Clock    │
│                      │                               │                      │
│ Tactile fingers      │ Pentatonic voicings ensure    │ Real-time ms scoring │
│ + visual skeleton    │ zero dissonance; syncopated   │ locks your groove to │
│ + instant pitch      │ riffs imprint intervals       │ the pocket without   │
│ builds muscle memory │ effortlessly onto your ear.   │ rigid metronomes.    │
└──────────────────────┴───────────────────────────────┴──────────────────────┘
```

### 1. Full-Body Multimodal Embodiment
Learning is deepest when multiple sensory pathways fire simultaneously. Pento-Beat grounds abstract musical intervals into physical proprioception:
* **Proprioceptive**: Your brain senses how many fingers are extended (e.g., three fingers up).
* **Visual**: The real-time HUD highlights your skeletal joints and fingertips in responsive neon indicators.
* **Auditory**: The audio engine triggers the corresponding scale degree and its diatonic companion harmonies.

By tightly binding physical hand gestures to tonal pitch, intervals cease to be abstract concepts on a staff—they become intuitive, physical sensations anchored into muscle memory.

### 2. Subconscious Scale Absorption ("Impossible to Sound Bad")
Beginner ear training often stalls because wrong notes sound jarring, creating performance anxiety. Pento-Beat sidesteps this through the mathematical elegance of **pentatonic scales**:
* **Harmonic Consonance**: Pentatonic scales omit minor seconds and tritones, virtually guaranteeing harmonic agreement over the backing pulse.
* **Diatonic Ostinato Voicings**: Instead of firing isolated, static beeps, holding a finger degree triggers a dynamically voiced 1-bar rhythmic ostinato:
  - An **anchor root** and **low octave foundation** on the downbeat.
  - A **syncopated bounce** moving to adjacent scale neighbors.
  - A **harmonic punch** and high-octave resolution.
* **Effortless Ear Training**: Because every note sounds musical, users naturally spend hours improvising and experimenting. Without conscious effort, your ear learns to recognize the bright stability of the **Major Pentatonic**, the soulful melancholy of the **Minor Pentatonic**, and the suspended mystery of the **Egyptian (Suspended) Pentatonic**.

### 3. Metronomic Internal Clock & Gamification
Good musicians don't count time—they feel the pocket. Pento-Beat features an active timing engine with millisecond precision:
* **Quantized Flow**: Audio transitions are rhythmically quantized to the 16th-note grid, keeping the musical performance locked in groove.
* **Microsecond Accuracy Evaluation**: An underlying evaluator analyzes exactly when your gesture transition landed relative to the nearest quarter beat, accounting for camera pipeline latency.
* **Visual Timing Feedback**: An instant visual meter (`EARLY ◄── ● ──► LATE`) awards `PERFECT!`, `GOOD`, or corrective feedback, tracking accuracy percentages and hit streaks.
* **Dual Game Modes**:
  - **Free Jam**: Pure exploratory improvisation where you focus on pocket, groove, and melodic phrasing.
  - **Guided Drills**: Visual prompts challenge you to anticipate and hit specific scale degrees on upcoming measures, turning sight-response and pitch memory into an addictive rhythm game.

---

## Architecture & Data Flow

Pento-Beat runs entirely client-side with zero external sample downloads or server dependencies.

```
 [ Webcam Feed ] ────► [ MediaPipe HandLandmarker ] ────► [ Multi-Frame Debouncer ]
                                                                   │
                                                                   ▼
                                                          [ Detected Fingers: 0..5 ]
                                                                   │
                                  ┌────────────────────────────────┴────────────────────────┐
                                  ▼                                                         ▼
                      [ Timing Evaluator ]                                         [ AudioEngine (Tone.js) ]
                   • ~40ms Latency Compensation                                • 16th-note Quantized Transport
                   • Phase Offset Calculation                                  • Procedural Drum Synthesis (Kick/Snare/Hat)
                   • Early / Late Grading & Streaks                            • Polyphonic Ostinato Voicing
                                  │                                                         │
                                  └────────────────────────────────┬────────────────────────┘
                                                                   ▼
                                                        [ Tone.Draw Frame Sync ]
                                                                   │
                                                                   ▼
                                                       [ UI & Skeletal Canvas HUD ]
```

---

## Musical Theory & Voicing Matrix

Pento-Beat provides 36 unique sonic palettes (3 scale flavors across all 12 chromatic root keys):

| Scale | Interval Formula | Mood & Pedagogical Application |
| :--- | :--- | :--- |
| **Major Pentatonic** | `1 - 2 - 3 - 5 - 6` | Uplifting, radiant, folk & pop; trains recognition of major 3rds and 6ths |
| **Minor Pentatonic** | `1 - ♭3 - 4 - 5 - ♭7` | Bluesy, gritty, rock & soul; trains recognition of minor 3rds and flat 7ths |
| **Egyptian (Suspended)** | `1 - 2 - 4 - 5 - ♭7` | Ancient, unresolved, cinematic; trains recognition of suspended 4ths |

### Hand-to-Sound Mapping Matrix

Each extended finger corresponds to an active scale degree, triggering multi-voice procedural harmony:

| Extended Fingers | Scale Degree | Harmonic Function | Ostinato Voicing Elements |
| :---: | :---: | :--- | :--- |
| **0** (Fist/None) | *Mute* | Rest / Dynamic Pause | Drum groove continues; piano drops out |
| **1 Finger** | **Degree 1** | Tonal Center (Root) | Fundamental anchor + low bass octave + scale neighbor accent |
| **2 Fingers** | **Degree 2** | Suspended Second | Melodic step + diatonic tension |
| **3 Fingers** | **Degree 3** | Modal Identifier (3rd / 4th) | Defines scale character (Major 3rd, Minor 3rd, or Perf 4th) |
| **4 Fingers** | **Degree 4** | Dominant Pillar (5th) | Powerful fifth anchor + high octave bounce |
| **5 Fingers** | **Degree 5** | Color Extension (6th / ♭7) | Upper extension resolution note |

---

## Engineering Deep-Dive

### 1. 100% Procedural Synthesis (Zero Audio Samples)
Unlike typical web audio apps that fetch megabytes of static `.wav`/`.mp3` audio files, Pento-Beat synthesizes every drum strike and piano note on the fly via the Web Audio API and Tone.js:
* **Kick Drum**: `Tone.MembraneSynth` with 6-octave exponential pitch sweeps and custom attack curves.
* **Snare / Clap**: `Tone.NoiseSynth` routed through a 2.2 kHz bandpass filter for an authentic acoustic transient bite.
* **Hi-Hats**: `Tone.MetalSynth` with high harmonicity ratio (4.8) delivering crisp off-beat 8ths and subtle closed downbeat ghosts.
* **Piano Riff Engine**: `Tone.PolySynth` with triangle waveforms, fast attack, and gentle decay, routed through a warm stereo chorus and algorithmic `Tone.Reverb`.
* **Master Limiter**: Hardware-modeled brickwall limiting at -0.5 dB preventing digital clipping under dense polyphony.

### 2. Multi-Frame Computer Vision Debouncing
Webcam frame rates, rapid hand motions, and lighting variations can introduce transient gesture flicker (e.g., passing through 3 fingers while moving from 2 to 4). Pento-Beat solves this with a temporal ring-buffer debouncer (`fingerCounter.ts`):
* Samples fingertip-to-wrist and knuckle vectors across consecutive frames.
* Requires consistent state confirmation over a configurable temporal window before committing a degree switch.
* Eliminates accidental audio retriggers while preserving sub-frame responsiveness.

### 3. Latency-Compensated Timing Analysis
Calculating human rhythmic timing via video capture poses a fundamental challenge: webcam frame acquisition, browser texture transfer, and neural network inference introduce ~30–50 ms of pipeline delay.
* Pento-Beat incorporates a predictive latency-compensation offset (`latencyCompMs = 40ms`) into the timing evaluator.
* Measures user transitions relative to the high-precision Web Audio hardware clock (`Tone.Transport.seconds`), not jittery `Date.now()` timestamps.
* Provides musical evaluation thresholds adaptive to the active BPM:
  $$\text{Threshold}_{\text{PERFECT}} = \max(35\,\text{ms},\, 0.08 \times \text{BeatDuration})$$
  $$\text{Threshold}_{\text{GOOD}} = \max(75\,\text{ms},\, 0.18 \times \text{BeatDuration})$$

### 4. Frame-Synchronous UI Repainting
To prevent stutter between audio generation (which runs on high-priority audio threads) and DOM rendering (which runs on the main thread), visual events are scheduled via `Tone.Draw.schedule()`. Visual feedback fires in exact lockstep with display refresh intervals.

---

## Core Features

- 🖐️ **Webcam Gesture Control**: Real-time hand landmark tracking powered by `@mediapipe/tasks-vision`.
- 🎛️ **Dual Input Modality**: Seamless fallback to keyboard keys `1`–`5` and clickable degree pads for silent or no-camera environments.
- 🥁 **Dynamic 4-on-the-Floor Engine**: Real-time tempo control (60 to 180 BPM) with authentic electronic/house groove subdivisions.
- 🎯 **Gamified Timing Evaluator**: Real-time feedback HUD with hit streaks, accuracy percentage, and millisecond early/late indicators.
- 🎼 **Guided Drills & Free Jam Modes**: Choose between exploratory improvisation or reactive sight-and-timing drills.
- 👁️ **Neon Skeletal HUD**: Mirrored video preview with real-time joint tracking and gesture stability badges.
- 🛡️ **Comprehensive Test Suite**: 14 unit tests validating scale theory intervals, finger detection heuristics, and timing evaluation mathematics.

---

## Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm** or **pnpm**
- A modern browser with WebCam and Web Audio API support (Chrome, Edge, Firefox, Brave, Safari)

### Installation

```bash
# Clone the repository
git clone https://github.com/leouofa/pento-beat.git
cd pento-beat

# Install dependencies
npm install
```

### Running the Development Server

```bash
npm run dev
```

Visit `http://localhost:3000/` in your browser.

### Running Unit Tests

Run the Vitest test suite covering scale theory, finger detection heuristics, and timing evaluation:

```bash
npm test -- --run
```

```text
 ✓ src/timing/__tests__/TimingEvaluator.test.ts (4 tests)
 ✓ src/vision/__tests__/fingerCounter.test.ts (5 tests)
 ✓ src/music/__tests__/scales.test.ts (5 tests)

 Test Files  3 passed (3)
      Tests  14 passed (14)
```

### Production Build

```bash
npm run build
```

The optimized static production assets will be output to `/dist`.

---

## How to Play

1. **Start the Groove**: Click **PLAY** or press the **Spacebar** to engage the 4-on-the-floor beat.
2. **Configure Scale & Key**: Select your root key (e.g., `C`) and choose between `Major Pentatonic`, `Minor Pentatonic`, or `Egyptian Pentatonic`.
3. **Activate Camera**: Click **Start Camera** (or simply use keys `1`–`5` on your keyboard).
4. **Hold Up Fingers**:
   - `1 finger`  ➔ **Root (1)**
   - `2 fingers` ➔ **Degree 2**
   - `3 fingers` ➔ **Degree 3**
   - `4 fingers` ➔ **Degree 4**
   - `5 fingers` ➔ **Degree 5**
   - `0 fingers` (fist or hand lowered) ➔ **Mute piano** while drums groove.
5. **Lock in to the Beat**: Switch fingers directly on the quarter-note downbeats. Build your streak, hit `PERFECT` timing, and watch your rhythmic ear and intuition sharpen!

---

## Tech Stack

| Domain | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite | Reactive UI state, component modularity, and lightning-fast HMR |
| **Audio DSP** | [Tone.js](https://tonejs.github.io/) / Web Audio API | Procedural drum synthesis, polyphonic piano ostinatos, algorithmic FX |
| **Computer Vision** | [@mediapipe/tasks-vision](https://developers.google.com/mediapipe) | Low-latency 21-point hand landmark tracking directly in browser |
| **Styling & UI** | Tailwind CSS / CSS Modules, Lucide React | Modern dark-mode audio workstation aesthetic |
| **Testing** | [Vitest](https://vitest.dev/) | Unit test suite for music theory math, timing heuristics, and debouncing |

---

## License

This project is licensed under the [MIT License](LICENSE).
