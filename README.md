# DriveGuard AI

A software-only, offline-first Progressive Web App that uses a phone's front camera to surface possible driver fatigue indicators. **Research prototype - not a certified automotive safety system or medical device.**

Live app: driveguard-ai-dusky.vercel.app

## Features
- Live camera monitoring with on-device face landmark tracking (MediaPipe Face Landmarker)
- Eye Aspect Ratio (EAR), Mouth Aspect Ratio (MAR), blink and yawn detection, PERCLOS-like measure
- INSUFFICIENT DATA state instead of guessing when the signal is poor
- Local alerts (visual, optional speech and vibration) with a configurable cooldown
- Journey history and weekly summary stored in IndexedDB
- Nearby rest areas, service areas, petrol/diesel stations and EV chargers (OpenStreetMap data)
- Installable PWA with offline app shell

## Privacy
Video never leaves the device and is not saved. Only session metadata is stored locally. All sharing features are opt-in.

## Status and honesty
The fatigue score is a transparent, **uncalibrated demonstration rule**, not a validated model. A subject-independent XGBoost training pipeline exists in `ml/`, but it has only been tested on synthetic data. No accuracy is claimed.

## Run locally
```
npm install
npm run dev
npm test
npm run build
```

## ML pipeline (`ml/`)
Requires Python 3.12.
1. `ml/training/extract_features.py` - videos to windowed features (same math as the app)
2. `ml/training/train.py` - XGBoost with GroupKFold by subject, compared against the app rule, exported to ONNX

Datasets are not included. Check each dataset's license and access terms before use.

## Tech
React, Vite, TypeScript, Tailwind CSS, vite-plugin-pwa, MediaPipe, Leaflet, Vitest, Python (XGBoost, scikit-learn).

## Limitations
Lighting, glasses, occlusion and camera angle affect reliability. Browsers cannot guarantee camera access when the tab is hidden or the phone is locked. Rest-stop data is not safety-verified.
