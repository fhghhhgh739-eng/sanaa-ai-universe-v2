from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    r = client.get('/health')
    assert r.status_code == 200
    assert r.json()['status'] == 'ok'

def test_memory_create_and_list():
    r = client.post('/api/memory', json={'title':'Test note','content':'A test memory'})
    assert r.status_code == 200
    assert r.json()['verification_status'] == 'needs_review'
    rows = client.get('/api/memory').json()
    assert any(x['title'] == 'Test note' for x in rows)

def test_improvement_is_only_proposed():
    r = client.post('/api/improvements/propose', json={'title':'Improve retrieval','rationale':'Reduce irrelevant results','test_plan':'Run retrieval benchmark'})
    assert r.status_code == 200
    assert r.json()['status'] == 'proposed'
    assert 'No code was changed' in r.json()['message']


def test_editor_render_command_has_no_shell_and_sets_vertical_dimensions(tmp_path):
    from app.editor_render import render_command
    cmd = render_command(tmp_path / "in.mp4", tmp_path / "out.mp4", "9:16", 30)
    assert cmd[0] == "ffmpeg"
    assert "1080:1920" in cmd[cmd.index("-vf") + 1]
    assert "-y" in cmd
    assert not any(";" in item or "&&" in item for item in cmd)


def test_editor_render_rejects_invalid_aspect(tmp_path):
    from app.editor_render import render_command, RenderError
    import pytest
    with pytest.raises(RenderError):
        render_command(tmp_path / "in.mp4", tmp_path / "out.mp4", "4:3", 10)
