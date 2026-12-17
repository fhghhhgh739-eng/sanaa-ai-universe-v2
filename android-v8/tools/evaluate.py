"""Evaluate a trained model on an untouched test split."""
import argparse
from pathlib import Path
from ultralytics import YOLO

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--weights", required=True)
    p.add_argument("--data", required=True)
    a = p.parse_args()
    if not Path(a.weights).exists() or not Path(a.data).exists():
        raise SystemExit("Model weights or dataset YAML missing; evaluation not run.")
    metrics = YOLO(a.weights).val(data=a.data, split="test")
    print("Measured metrics from this evaluation run:")
    print(metrics.results_dict)
if __name__ == "__main__":
    main()
