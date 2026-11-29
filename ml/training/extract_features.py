"""Turn driver videos into windowed fatigue features.

Uses the same landmark indices and thresholds as the web app, so training and
the app see identical numbers.
Layout: ml/data/raw/<subject>/<label>/<video>   (label = alert or drowsy)
"""
import argparse
import csv
from pathlib import Path

import cv2
import numpy as np
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision

RIGHT_EYE = [33, 160, 158, 133, 153, 144]
LEFT_EYE = [362, 385, 387, 263, 373, 380]
MOUTH = (13, 14, 78, 308)
EAR_CLOSED = 0.21
MAR_YAWN = 0.45
WINDOW_S = 30.0
STEP_S = 10.0
MIN_VALID = 0.6
VIDEO_EXT = {".mp4", ".avi", ".mov", ".mkv", ".webm"}
FIELDS = ["subject", "label", "video", "start_s", "perclos", "blink_rate", "mean_blink_dur",
          "long_closures", "yawns", "mean_ear", "std_ear", "mean_mar", "valid_frac"]
ROOT = Path(__file__).resolve().parents[2]


def frame_features(lm, w, h):
    p = np.array([[l.x * w, l.y * h] for l in lm])

    def d(a, b):
        return float(np.hypot(*(p[a] - p[b])))

    try:
        def eye(i):
            return (d(i[1], i[5]) + d(i[2], i[4])) / (2 * d(i[0], i[3]))
        ear = (eye(RIGHT_EYE) + eye(LEFT_EYE)) / 2
        mar = d(MOUTH[0], MOUTH[1]) / d(MOUTH[2], MOUTH[3])
    except ZeroDivisionError:
        return None
    if not (np.isfinite(ear) and np.isfinite(mar)):
        return None
    return ear, mar


def process_video(path, model_path, max_fps=15.0):
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise RuntimeError("cannot open " + str(path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step = max(1, int(round(fps / max_fps)))
    opts = vision.FaceLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=str(model_path)),
        running_mode=vision.RunningMode.VIDEO,
        num_faces=1,
    )
    t, ear, mar, ok = [], [], [], []
    i = 0
    with vision.FaceLandmarker.create_from_options(opts) as lm:
        while True:
            good, frame = cap.read()
            if not good:
                break
            if i % step == 0:
                ts = i / fps
                h, w = frame.shape[:2]
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                img = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
                res = lm.detect_for_video(img, int(ts * 1000))
                f = frame_features(res.face_landmarks[0], w, h) if res.face_landmarks else None
                t.append(ts)
                ear.append(f[0] if f else np.nan)
                mar.append(f[1] if f else np.nan)
                ok.append(f is not None)
            i += 1
    cap.release()
    return np.array(t), np.array(ear), np.array(mar), np.array(ok, dtype=bool)


def runs(t, mask):
    out, start = [], None
    for k, m in enumerate(mask):
        if m and start is None:
            start = k
        elif not m and start is not None:
            out.append((t[start], t[k]))
            start = None
    if start is not None:
        out.append((t[start], t[-1]))
    return out


def find_events(t, ear, mar, ok):
    closed = ok & (ear < EAR_CLOSED)
    wide = ok & (mar > MAR_YAWN)
    blinks = [(e, e - s) for s, e in runs(t, closed) if 0.06 <= e - s < 0.8]
    longs = [e for s, e in runs(t, closed) if e - s >= 1.0]
    yawns = [s + 1.0 for s, e in runs(t, wide) if e - s >= 1.0]
    return blinks, longs, yawns


def make_windows(t, ear, mar, ok, blinks, longs, yawns):
    rows = []
    if len(t) == 0:
        return rows
    total = t[-1]
    start = 0.0
    while start + WINDOW_S <= total + 1e-9:
        end = start + WINDOW_S
        m = (t >= start) & (t < end)
        if int(m.sum()) >= 30:
            valid = ok[m]
            vf = float(valid.mean())
            if vf >= MIN_VALID:
                e = ear[m][valid]
                g = mar[m][valid]
                bl = [d for te, d in blinks if start <= te < end]
                rows.append({
                    "start_s": round(start, 1),
                    "perclos": float((e < EAR_CLOSED).mean()),
                    "blink_rate": len(bl) * 60.0 / WINDOW_S,
                    "mean_blink_dur": float(np.mean(bl)) if bl else 0.0,
                    "long_closures": sum(1 for te in longs if start <= te < end),
                    "yawns": sum(1 for te in yawns if start <= te < end),
                    "mean_ear": float(e.mean()),
                    "std_ear": float(e.std()),
                    "mean_mar": float(g.mean()),
                    "valid_frac": vf,
                })
        start += STEP_S
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", default=str(ROOT / "ml" / "data" / "raw"))
    ap.add_argument("--out", default=str(ROOT / "ml" / "data" / "features.csv"))
    ap.add_argument("--model", default=str(ROOT / "public" / "models" / "face_landmarker.task"))
    ap.add_argument("--video")
    ap.add_argument("--subject", default="me")
    ap.add_argument("--label", default="alert")
    a = ap.parse_args()

    jobs = []
    if a.video:
        jobs.append((a.subject, a.label, Path(a.video)))
    else:
        root = Path(a.input)
        for p in sorted(root.rglob("*")):
            if p.suffix.lower() not in VIDEO_EXT:
                continue
            parts = p.relative_to(root).parts
            if len(parts) < 3:
                print("skip (need subject/label/video folders):", p)
                continue
            jobs.append((parts[0], parts[1], p))
    if not jobs:
        print("No videos found. Put them in", a.input)
        return

    all_rows = []
    for subject, label, path in jobs:
        print("Processing", path.name, "...")
        t, ear, mar, ok = process_video(path, a.model)
        rows = make_windows(t, ear, mar, ok, *find_events(t, ear, mar, ok))
        for r in rows:
            r.update({"subject": subject, "label": label, "video": path.name})
        print("  ", len(rows), "windows from", round(float(t[-1]), 1) if len(t) else 0, "s of video")
        if not rows:
            print("   (need at least 30 s of video with the face visible)")
        all_rows += rows

    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with open(out, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(all_rows)
    print("Wrote", len(all_rows), "rows to", out)


if __name__ == "__main__":
    main()
