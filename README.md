# Pento-Beat 🎹🖐️

**Pento-Beat** is an interactive browser-based music creation and rhythm timing trainer powered by **Tone.js** and **MediaPipe Hand Landmarker**.

Choose a pentatonic scale, dial in your BPM, and start the synthesized 4-on-the-floor beat. Hold up **1 to 5 fingers** in front of your webcam (or hold keys **1–5** on your keyboard) to trigger continuous, quantized piano riffs locked to the beat. Train your internal clock by changing fingers right on the beat while real-time feedback scores your accuracy!

---

## Features

- **Synthesized 4-on-the-Floor Beat (Tone.js)**:
  - 100% synthesized audio with zero external audio sample files required.
  - Deep quarter-note kick drum (beats 1, 2, 3, 4).
  - Crisp backbeat snare/clap on 2 & 4.
  - Off-beat 8th-note hi-hat groove with ghost ticks.
- **Three Pentatonic Scales**:
  - **Major Pentatonic**: `1 - 2 - 3 - 5 - 6` (Bright and resonant)
  - **Minor Pentatonic**: `1 - ♭3 - 4 - 5 - ♭7` (Soulful and bluesy)
  - **Egyptian (Suspended) Pentatonic**: `1 - 2 - 4 - 5 - ♭7` (Open and suspended)
  - Selectable across all 12 chromatic root keys (`C` through `B`).
- **Continuous Quantized Piano Riffs**:
  - Raising 1 to 5 fingers maps to ascending scale degrees 1 to 5.
  - As long as the hand stays up, a syncopated piano ostinato loops diatonic companion notes around that scale degree.
  - Audio transitions are quantized so the music always stays in groove.
- **Real-Time Webcam Hand Tracking (MediaPipe)**:
  - Computer vision detection of 1–5 raised fingers on one hand.
  - Multi-frame stability debouncer preventing accidental flickers during hand transitions.
  - Mirrored webcam HUD with neon skeletal joints and raised fingertip indicators.
- **Timing Trainer & Accuracy Scoring**:
  - Millisecond-accurate evaluation of when your gesture or key change landed relative to the beat (with webcam latency compensation).
  - Visual timing meter (`EARLY ◄── ● ──► LATE`), grading hits as `PERFECT`, `GOOD`, `EARLY`, or `LATE`.
  - Tracks hit streaks and timing accuracy percentage.
  - **Free Jam** mode for creative exploration or **Guided Drills** mode that prompts target scale degrees for upcoming bars.
- **Keyboard & Click Fallback**:
  - Hold keys `1`–`5` on your keyboard or click/touch the degree pads directly.

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- npm or pnpm

### Installation

```bash
git clone https://github.com/leouofa/pento-beat.git
cd pento-beat
npm install
```

### Development Server

Start the local dev server:

```bash
npm run dev
```

Open `http://localhost:3000/` in your browser.

### Running Unit Tests

Run Vitest unit tests covering scale theory, finger detection, and timing accuracy:

```bash
npm test
```

### Production Build

```bash
npm run build
```

---

## How to Play

1. **Start the Beat**: Click **PLAY** or press the **Spacebar** to start the 4-on-the-floor drum groove.
2. **Choose Scale & Key**: Select your preferred root key (e.g. `C`) and one of the three pentatonic scales.
3. **Turn on Camera**: Click **Start** under the Webcam Hand Tracker (or simply use keyboard keys **1–5**).
4. **Hold Up Fingers**:
   - `1 finger`  ➔ Scale Degree 1 (Root)
   - `2 fingers` ➔ Scale Degree 2
   - `3 fingers` ➔ Scale Degree 3
   - `4 fingers` ➔ Scale Degree 4
   - `5 fingers` ➔ Scale Degree 5
   - `0 fingers` (fist or hand lowered) ➔ Mutes the piano riff while the drum groove continues.
5. **Lock In to the Beat**: Change fingers on the beat to see your timing feedback (`PERFECT!`, `GOOD`), build your streak, and improve your groove pocket!

---

## Tech Stack

- **Framework**: React 18 + TypeScript + Vite
- **Audio**: [Tone.js](https://tonejs.github.io/)
- **Vision**: [@mediapipe/tasks-vision](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) (MediaPipe HandLandmarker)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Testing**: [Vitest](https://vitest.dev/)
