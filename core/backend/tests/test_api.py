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
