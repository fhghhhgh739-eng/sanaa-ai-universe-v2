"""Observable, non-destructive self-improvement assessment for SANAA.

The evaluator inspects project structure and selected safety settings. It does
not execute generated code, change source files, access external services, or deploy.
"""
from datetime import datetime, timezone
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = PROJECT_ROOT / "backend"


def _check(check_id: str, path: Path, detail: str, severity: str = "medium") -> dict:
    exists = path.is_file()
    return {"id": check_id, "passed": exists, "severity": severity,
            "detail": detail if exists else f"Missing: {path.relative_to(PROJECT_ROOT)}"}


def evaluate_project() -> dict:
    checks = [
        _check("chat_api", BACKEND_ROOT / "app" / "main.py", "Chat API entry point exists", "high"),
        _check("learning_module", BACKEND_ROOT / "app" / "learning.py", "Learning workflow exists"),
        _check("video_renderer", BACKEND_ROOT / "app" / "editor_render.py", "FFmpeg renderer module exists"),
        _check("editor_planner", BACKEND_ROOT / "app" / "editor.py", "Editing plan module exists"),
        _check("api_tests", BACKEND_ROOT / "tests" / "test_api.py", "API regression tests exist", "high"),
        _check("evolution_tests", BACKEND_ROOT / "tests" / "test_evolution.py", "Evolution evaluator tests exist", "high"),
        _check("container_build", BACKEND_ROOT / "Dockerfile", "Backend container build definition exists"),
        _check("frontend_entry", PROJECT_ROOT / "frontend" / "app" / "page.tsx", "Frontend application entry point exists"),
        _check("dependency_manifest", BACKEND_ROOT / "requirements.txt", "Backend dependency manifest exists", "high"),
        _check("operator_guide", PROJECT_ROOT / "README.md", "Operator documentation exists"),
    ]

    config_path = BACKEND_ROOT / "app" / "config.py"
    config_text = config_path.read_text(encoding="utf-8") if config_path.is_file() else ""
    checks.append({
        "id": "secret_not_hardcoded", "passed": 'app_secret: str = "change-me"' not in config_text,
        "severity": "critical",
        "detail": "No known placeholder application secret in settings" if 'app_secret: str = "change-me"' not in config_text
                  else "Default placeholder secret is active; configure a unique secret before deployment.",
    })

    passed = sum(item["passed"] for item in checks)
    total = len(checks)
    recommendations = []
    for item in checks:
        if not item["passed"]:
            recommendations.append(f"Resolve {item['id']}: {item['detail']}")
    if not checks[-1]["passed"]:
        recommendations.append("Load APP_SECRET from a strong environment secret; never commit production secrets.")
    recommendations.extend([
        "Add owner authentication and authorization before exposing write or render endpoints publicly.",
        "Run the regression suite in CI before accepting a release candidate.",
        "Use an isolated staging environment, signed release artifacts, backups, and verified rollback before deployment.",
    ])
    return {
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
        "status": "healthy" if passed == total else "needs_attention",
        "score": round(passed / total * 100),
        "checks_passed": passed,
        "checks_total": total,
        "checks": checks,
        "recommendations": recommendations,
        "mode": "read_only_advisory",
        "code_modified": False,
        "deployment_performed": False,
        "limitations": [
            "This cycle checks repository files and one known placeholder setting only.",
            "It does not prove runtime availability, security, model learning, or deployment readiness.",
        ],
    }
