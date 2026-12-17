# SANAA Anti-Drone AI — Roadmap
1. V8 Android source in android-v8/ (CameraX, capture, manual labels, export). APK build needs GitHub Actions workflow permission.
2. Real object detection live at /detect/ (COCO-SSD, boxes + confidence). Not drone-specific yet.
3. Licensed ground-camera drone/bird/aircraft dataset.
4. Train small YOLO in Colab, test on held-out data, convert to TFLite/LiteRT.
5. Integrate model + tracking + alerts in Android app.
6. Self-learning loop: collect, review, retrain, compare, keep best or roll back.
Passive visual detection only. No jamming, hacking, or disabling.
