"""Training scaffold. Requires a licensed, annotated YOLO-format dataset."""
import argparse
from pathlib import Path
from ultralytics import YOLO

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--data", required=True)
    p.add_argument("--weights", default="yolo11n.pt")
    p.add_argument("--epochs", type=int, default=30)
    p.add_argument("--imgsz", type=int, default=416)
    p.add_argument("--device", default="cpu")
    a = p.parse_args()
    if not Path(a.data).exists():
        raise SystemExit("Dataset YAML missing. No model will be trained.")
    model = YOLO(a.weights)
    model.train(data=a.data, epochs=a.epochs, imgsz=a.imgsz, device=a.device,
                project="runs/sanaa", name="drone_detector", patience=8, seed=42,
                workers=2, batch=4)
if __name__ == "__main__":
    main()
