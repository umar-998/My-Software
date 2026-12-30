import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.db.base import Base
from app.db.session import get_db
from app.main import app

@pytest.fixture()
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)
    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()

def test_signup_login_and_workspace_flow(client):
    signup = client.post("/api/v1/auth/signup", json={"email":"owner@example.com","full_name":"Test Owner","password":"StrongTestPass123"})
    assert signup.status_code == 201
    assert signup.json()["email"] == "owner@example.com"
    login = client.post("/api/v1/auth/login", json={"email":"owner@example.com","password":"StrongTestPass123"})
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 200
    created = client.post("/api/v1/businesses", headers=headers, json={"name":"Demo Clinic","business_type":"clinic"})
    assert created.status_code == 201
    assert created.json()["role"] == "owner"
    listed = client.get("/api/v1/businesses", headers=headers)
    assert len(listed.json()) == 1
    assert listed.json()[0]["name"] == "Demo Clinic"

def test_duplicate_signup_and_bad_login(client):
    payload = {"email":"owner@example.com","full_name":"Test Owner","password":"StrongTestPass123"}
    assert client.post("/api/v1/auth/signup", json=payload).status_code == 201
    assert client.post("/api/v1/auth/signup", json=payload).status_code == 409
    bad = client.post("/api/v1/auth/login", json={"email":"owner@example.com","password":"wrong-password"})
    assert bad.status_code == 401

def test_business_requires_auth(client):
    response = client.post("/api/v1/businesses", json={"name":"Private Shop"})
    assert response.status_code == 401
