from app.evolution import evaluate_project


def test_evolution_report_is_well_formed():
    report = evaluate_project()
    assert report["status"] in {"healthy", "needs_attention"}
    assert 0 <= report["score"] <= 100
    assert report["checks_total"] == len(report["checks"])
    assert report["checks_passed"] == sum(x["passed"] for x in report["checks"])
    assert all(x["severity"] in {"low", "medium", "high", "critical"} for x in report["checks"])


def test_evolution_is_read_only():
    report = evaluate_project()
    assert report["mode"] == "read_only_advisory"
    assert report["code_modified"] is False
    assert report["deployment_performed"] is False
    assert report["limitations"]


def test_evolution_reports_security_warning_for_placeholder_secret():
    report = evaluate_project()
    secret_check = next(x for x in report["checks"] if x["id"] == "secret_not_hardcoded")
    assert secret_check["severity"] == "critical"
    assert isinstance(secret_check["passed"], bool)
