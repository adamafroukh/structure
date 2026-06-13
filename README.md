# Structure | Interactive Architectural 3D Simulation

A high-performance, minimalist 3D stacking simulation built from scratch using pure WebGL technologies. Inspired by drafting blueprints and modern industrial architectural aesthetics, **Structure** challenges users to build a perfectly stable tower by placing overlapping blocks with absolute precision. 

The project features dynamic real-time mesh slicing, procedurally generated industrial synthesizer audio via the Web Audio API, and a clean, responsive blueprint-inspired interface.



## Live Demo
*Insert your GitHub Pages or Vercel link here, e.g.,* [Play Structure Live](https://adamafroukh.github.io/structure/)



## Tech Stack & Architecture

* **Core Engine:** `Three.js (r128)` for 3D rendering, lighting, and custom shadows.
* **Physics & Logic:** Custom native JavaScript implementation of a dynamic **Axis-Aligned Bounding Box (AABB) slicing algorithm** and gravity debris simulation.
* **Audio Synthesis:** Native `Web Audio API` (zero external asset overhead; fully programmatic oscillator-based sound design).
* **UI Framework:** `Tailwind CSS (v4)` paired with the **Inter** font family for a sleek, hardware-software hybrid configuration utility layout.



## Key Technical Features

### 1. Dynamic Mesh Slicing Engine
Instead of just checking for collisions, the game dynamically calculates the overlap between the current moving block and the top block of the tower. It then procedurally recalculates a new `BoxGeometry` for the stable portion and generates independent physics-bound debris for the chopped segment, throwing it into the scene with custom simulated mass, velocity, and rotational torque.

### 2. Zero-Asset Synthesizer Audio
To keep the application lightning-fast and fully self-contained, a custom `SoundManager` class hooks directly into the browser's `AudioContext`. It shapes sounds programmatically using `sine`, `triangle`, and `sawtooth` oscillators combined with exponential gain ramps (`exponentialRampToValueAtTime`) to deliver high-quality, tactile feedback on perfect placements and structural collapses.

### 3. Kinematic Camera Tracking & Impact Effects
* **Interpolated Tracking:** Uses smooth linear interpolation (`lerp`) to transition camera vectors as the structure rises.
* **Impact Feel:** Implements structural impact feedback via a localized camera-shake decay matrix whenever a block is dropped or a perfect alignment is struck.
* **Volumetric Simulation:** Procedural particle system that emits structural dust puffs scaling in opacity and dimensions upon perfect alignment.

### 4. Production-Ready UI Design
* **Industrial Palette:** Muted slate blues, safety oranges, terracotta tones, and raw concrete hues.
* **Performance First:** Handled input bounds efficiently by neutralizing event propagation on overlay screens and utilizing hardware-accelerated pointer events (`pointerdown`).



## Controls & Gameplay Rules

* **Spacebar / Enter / Left-Click / Tap:** Release and drop the actively sliding structural block.
* **Perfect Stacks:** Matching a block within a tolerance threshold of **0.14 units** triggers a `PERFECT` bonus, gives $+2$ points, triggers a dust cloud, and maintains maximum surface area.
* **Partial Stacks:** Parts extending beyond the edge are sliced and discarded. The structural surface area permanently shrinks.
* **Total Miss:** Triggers structural failure, inducing a total tower collapse sequence driven by randomized procedural momentum vectors.



## Codebase Structure

The project follows a highly optimized single-file deployment structure, making it ideal for edge delivery networks and rapid prototyping.

```html
index.html
├── HTML5 Skeleton & Viewport Metas
├── Custom Blueprint CSS Modules
├── Web Audio API Synthesizer Class (SoundManager)
├── Three.js Stage Setup (Scene, Lights, Soft Shadow Maps)
├── Structural Math Engines (dropBlock, finalizeBlock, createFallingDebris)
├── Particle System Loop (createDustPuff)
├── UI State Machine Managers (startGame, endGame, resetGame)
└── Kinematic Animation Matrix (requestAnimationFrame Loop)
```

