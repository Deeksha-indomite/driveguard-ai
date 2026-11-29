"""PIPELINE TEST ONLY. Writes random fake features so train.py can be checked.
Results from this data are meaningless and must never be reported."""
import numpy as np
import pandas as pd
from pathlib import Path

rng = np.random.default_rng(0)
rows = []
for s in range(12):
    base_ear = rng.normal(0.28, 0.02)
    for label in ("alert", "drowsy"):
        for k in range(40):
            d = 1 if label == "drowsy" else 0
            perclos = max(0.0, rng.normal(0.03 + 0.18 * d, 0.05))
            rows.append({
                "subject": "fake%02d" % s, "label": label, "video": "fake.mp4", "start_s": k * 10,
                "perclos": perclos,
                "blink_rate": max(0.0, rng.normal(15 - 4 * d, 5)),
                "mean_blink_dur": max(0.05, rng.normal(0.2 + 0.2 * d, 0.08)),
                "long_closures": int(max(0, rng.poisson(0.1 + 0.8 * d))),
                "yawns": int(rng.poisson(0.05 + 0.5 * d)),
                "mean_ear": base_ear - 0.04 * d + rng.normal(0, 0.02),
                "std_ear": abs(rng.normal(0.03, 0.01)),
                "mean_mar": abs(rng.normal(0.05 + 0.05 * d, 0.03)),
                "valid_frac": min(1.0, abs(rng.normal(0.95, 0.04))),
            })
out = Path(__file__).resolve().parents[1] / "data" / "fake_features.csv"
pd.DataFrame(rows).to_csv(out, index=False)
print("Wrote FAKE data to", out)
