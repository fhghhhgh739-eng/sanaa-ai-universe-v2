"""Deterministic first-pass editing assistant. Produces an editable EDL, not a rendered video."""
from math import ceil

STYLE = {
    "gaming": {"pace": 2.4, "hook": 2.0, "label": "مونتاج ألعاب سريع"},
    "cinematic": {"pace": 5.5, "hook": 4.0, "label": "سينمائي"},
    "vlog": {"pace": 4.0, "hook": 3.0, "label": "فلوق"},
    "educational": {"pace": 7.0, "hook": 5.0, "label": "تعليمي"},
}

def build_edit_plan(data):
    spec = STYLE[data.style]
    beat = 60.0 / data.music_bpm
    target = spec["pace"]
    # Align average cut length to a whole or half beat for a usable first-pass timeline.
    beat_units = max(1, round(target / beat * 2))
    cut_len = beat * beat_units / 2
    segments, cursor, idx = [], 0.0, 0
    while cursor < data.footage_seconds:
        end = min(data.footage_seconds, cursor + cut_len)
        segments.append({"index": idx + 1, "source_in": round(cursor, 3), "source_out": round(end, 3),
                         "duration": round(end-cursor, 3), "action": "keep", "note": "راجع اللحظة بصرياً واختر أقوى لقطة"})
        cursor, idx = end, idx + 1
    ratio = "9:16" if data.platform == "shorts" else "16:9"
    max_len = 60 if data.platform == "shorts" else (600 if data.platform == "youtube" else 180)
    tips = [f"ابدأ بخطاف بصري خلال أول {spec['hook']:.0f} ثوانٍ.",
            f"متوسط طول القطعة المقترح {cut_len:.2f} ثانية، متزامن تقريبياً مع إيقاع {data.music_bpm} BPM.",
            "أضف انتقالاً فقط عندما يخدم الحركة؛ لا تضع انتقالاً بين كل قصتين.",
            "وازن الصوت: اخفض الموسيقى تحت التعليق الصوتي، وأضف مؤثرات قصيرة عند لحظات الحدث.",
            "راجع حقوق الموسيقى واللقطات قبل النشر."]
    if data.style == "gaming": tips += ["احتفظ بلحظات اللعب الحاسمة، واحذف فترات الانتظار.", "استخدم تكبيراً خفيفاً عند اللقطة المهمة دون مبالغة."]
    if data.notes: tips.append("ملاحظات صاحب المشروع: " + data.notes)
    return {"project_name": data.project_name, "style": spec["label"], "aspect_ratio": ratio,
            "recommended_max_duration_seconds": max_len, "source_duration_seconds": data.footage_seconds,
            "music_bpm": data.music_bpm, "suggested_cut_seconds": round(cut_len, 3),
            "segments": segments, "tips": tips,
            "status": "plan_only", "rendered": False,
            "disclaimer": "هذه خطة مونتاج أولية قابلة للتعديل؛ لم تتم مشاهدة ملف فيديو أو إنشاء فيديو نهائي."}
