"""Safe, single-clip MP4 rendering using the local FFmpeg executable."""
from __future__ import annotations
import shutil
import subprocess
from pathlib import Path

MAX_UPLOAD_BYTES = 250 * 1024 * 1024
ALLOWED_SUFFIXES = {".mp4", ".mov", ".m4v", ".webm", ".mkv"}

class RenderError(RuntimeError):
    pass

def ffmpeg_available() -> bool:
    return shutil.which("ffmpeg") is not None and shutil.which("ffprobe") is not None

def probe_duration(path: Path) -> float:
    if not shutil.which("ffprobe"):
        raise RenderError("FFprobe غير مثبت على الخادم.")
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        capture_output=True, text=True, timeout=20, check=False,
    )
    if result.returncode != 0:
        raise RenderError("تعذر قراءة الفيديو؛ تحقق من سلامة الملف.")
    try:
        duration = float(result.stdout.strip())
    except ValueError as exc:
        raise RenderError("مدة الفيديو غير صالحة.") from exc
    if duration <= 0 or duration > 3600:
        raise RenderError("يجب أن تكون مدة الفيديو بين ثانية واحدة وساعة.")
    return duration

def render_command(source: Path, target: Path, aspect: str, duration: float) -> list[str]:
    if aspect == "9:16":
        vf = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p"
    elif aspect == "16:9":
        vf = "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p"
    else:
        raise RenderError("نسبة العرض غير مدعومة.")
    return ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
            "-t", f"{min(duration, 600):.3f}", "-vf", vf, "-c:v", "libx264", "-preset", "veryfast",
            "-crf", "23", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(target)]

def render_video(source: Path, target: Path, aspect: str) -> dict:
    if not ffmpeg_available():
        raise RenderError("محرك FFmpeg غير متاح على الخادم.")
    duration = probe_duration(source)
    cmd = render_command(source, target, aspect, duration)
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=900, check=False)
    if result.returncode != 0 or not target.exists() or target.stat().st_size == 0:
        target.unlink(missing_ok=True)
        raise RenderError("فشل تصدير الفيديو. جرّب ملف MP4 صالحاً.")
    return {"duration_seconds": round(min(duration, 600), 2), "aspect_ratio": aspect,
            "resolution": "1080x1920" if aspect == "9:16" else "1920x1080",
            "format": "mp4", "bytes": target.stat().st_size, "rendered": True}
