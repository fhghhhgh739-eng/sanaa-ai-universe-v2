# Infinix GT 30 Pro target profile

Model: X6873
Chipset: Dimensity 8350 Ultimate
Reported RAM: 12 GB physical + 12 GB memory expansion
Storage: 256 GB
XOS: 16.3.0

Engineering constraints:
- Use CameraX lifecycle-bound camera sessions.
- Keep image capture on demand until the inference pipeline is profiled.
- Run inference off the main thread once a verified mobile model is added.
- Start model input sizing conservatively (e.g. 320–416 px) and benchmark actual FPS, RAM, temperature, and battery.
- Never interpret virtual RAM as physical RAM.
- Confirm Android API level and camera behavior on the device before release.
