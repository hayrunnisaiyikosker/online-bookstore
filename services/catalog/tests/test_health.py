def test_health_reports_database_down(client):
    response = client.get("/health")
    assert response.status_code == 503
    assert response.json() == {"status": "unavailable", "service": "catalog", "database": "down"}


def test_health_reports_database_up(client, monkeypatch):
    monkeypatch.setattr("app.api.health.is_database_available", lambda _: True)
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "catalog", "database": "up"}
