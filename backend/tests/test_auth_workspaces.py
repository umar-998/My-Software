from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.db.base import Base
from app.db.session import get_db
from app.main import app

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
client = TestClient(app)

def test_register_login_and_current_user():
    response = client.post("/api/v1/auth/register", json={"email":"test@example.com","full_name":"Test User","password":"safe-password-123"})
    assert response.status_code == 201
    token = response.json()["access_token"]
    me = client.get("/api/v1/auth/me", headers={"Authorization":f"Bearer {token}"})
    assert me.status_code == 200 and me.json()["email"] == "test@example.com"
    login = client.post("/api/v1/auth/login", json={"email":"test@example.com","password":"safe-password-123"})
    assert login.status_code == 200

def test_user_can_only_list_own_workspaces():
    first = client.post("/api/v1/auth/register", json={"email":"owner@example.com","full_name":"Owner User","password":"safe-password-123"})
    headers = {"Authorization":f"Bearer {first.json()['access_token']}"}
    created = client.post("/api/v1/businesses", headers=headers, json={"name":"Dental Studio","business_type":"clinic"})
    assert created.status_code == 201
    listed = client.get("/api/v1/businesses", headers=headers)
    assert listed.status_code == 200 and len(listed.json()) == 1
    other = client.post("/api/v1/auth/register", json={"email":"other@example.com","full_name":"Other User","password":"safe-password-123"})
    other_list = client.get("/api/v1/businesses", headers={"Authorization":f"Bearer {other.json()['access_token']}"})
    assert other_list.json() == []
