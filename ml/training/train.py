"""Train and evaluate an XGBoost fatigue classifier with subject-independent validation."""
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import GroupKFold
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[2]
FEATURES = ["perclos", "blink_rate", "mean_blink_dur", "long_closures", "yawns", "mean_ear", "std_ear", "mean_mar", "valid_frac"]
VERSION = "xgb-0.1"


def baseline_pred(df):
    # The web app's hand-made rule: perclos * 2.5 + long closure + yawns, HIGH at >= 0.6
    score = np.minimum(1.0, df["perclos"] * 2.5 + (df["long_closures"] > 0) * 0.3 + np.minimum(df["yawns"], 3) * 0.1)
    return (score >= 0.6).astype(int).values


def metrics(y, pred, prob=None):
    m = {
        "accuracy": accuracy_score(y, pred),
        "precision": precision_score(y, pred, zero_division=0),
        "recall": recall_score(y, pred, zero_division=0),
        "f1": f1_score(y, pred, zero_division=0),
        "confusion_matrix": confusion_matrix(y, pred, labels=[0, 1]).tolist(),
    }
    if prob is not None and len(set(y)) == 2:
        m["roc_auc"] = roc_auc_score(y, prob)
    return {k: (round(v, 4) if isinstance(v, float) else v) for k, v in m.items()}


def make_model():
    return XGBClassifier(n_estimators=150, max_depth=3, learning_rate=0.08, subsample=0.8,
                         colsample_bytree=0.8, eval_metric="logloss", random_state=0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--features", default=str(ROOT / "ml" / "data" / "features.csv"))
    ap.add_argument("--tag", default="real")
    a = ap.parse_args()

    df = pd.read_csv(a.features)
    df = df[df["label"].isin(["alert", "drowsy"])].dropna(subset=FEATURES)
    y = (df["label"] == "drowsy").astype(int).values
    groups = df["subject"].values
    n_sub = len(set(groups))
    print("Rows:", len(df), "| subjects:", n_sub, "| drowsy share:", round(float(y.mean()), 2))
    if n_sub < 3 or len(set(y)) < 2:
        print("Need at least 3 subjects and both labels (alert and drowsy). Add more data first.")
        return

    X = df[FEATURES].values
    folds = min(5, n_sub)
    oof_prob = np.zeros(len(df))
    for tr, te in GroupKFold(n_splits=folds).split(X, y, groups):
        model = make_model().fit(X[tr], y[tr])
        oof_prob[te] = model.predict_proba(X[te])[:, 1]
    oof_pred = (oof_prob >= 0.5).astype(int)

    report = {
        "version": VERSION,
        "data": a.features,
        "validation": "GroupKFold by subject, %d folds (test subjects never seen in training)" % folds,
        "rows": int(len(df)),
        "subjects": int(n_sub),
        "model": metrics(y, oof_pred, oof_prob),
        "app_baseline_rule": metrics(y, baseline_pred(df)),
        "note": "Only meaningful if the data is real and labels are trustworthy.",
    }
    out_dir = ROOT / "ml" / "evaluation"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / ("metrics_%s.json" % a.tag)).write_text(json.dumps(report, indent=2))
    print(json.dumps({k: report[k] for k in ("model", "app_baseline_rule")}, indent=2))

    final = make_model().fit(X, y)
    exp = ROOT / "ml" / "export"
    exp.mkdir(parents=True, exist_ok=True)
    final.save_model(str(exp / ("model_%s.json" % a.tag)))
    try:
        from onnxmltools import convert_xgboost
        from onnxmltools.convert.common.data_types import FloatTensorType
        onx = convert_xgboost(final, initial_types=[("input", FloatTensorType([None, len(FEATURES)]))])
        (exp / ("model_%s.onnx" % a.tag)).write_bytes(onx.SerializeToString())
        print("Exported ONNX model to ml/export/model_%s.onnx" % a.tag)
    except Exception as e:
        print("ONNX export failed (model JSON was saved):", e)
    (exp / "feature_order.json").write_text(json.dumps(FEATURES))


if __name__ == "__main__":
    main()
