import os
os.environ.setdefault("GROQ_API_KEY", "test-key")

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from main import app, get_db
from database import Base

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine, autoflush=False)
Base.metadata.create_all(bind=engine)

def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

def login_as(username):
    client.post("/register", json={"shop_name": username + " stores",
                                   "username": username, "password": "1234"})
    r = client.post("/login", data={"username": username, "password": "1234"})
    return {"Authorization": "Bearer " + r.json()["access_token"]}

def test_home():
    assert client.get("/").status_code == 200

def test_customers_need_login():
    assert client.get("/customers").status_code == 401

def test_balance():
    h = login_as("ravi")
    cid = client.post("/customers", json={"name": "Ramesh", "phone": "9876543210"}, headers=h).json()["id"]
    client.post("/purchase", json={"customer_id": cid, "item": "rice", "quantity": 2, "price": 60}, headers=h)
    client.post("/payment", json={"customer_id": cid, "amount": 100}, headers=h)
    b = client.get(f"/customers/{cid}/balance", headers=h).json()
    assert b["balance_due"] == 20

def test_shops_cannot_see_each_other():
    h1 = login_as("shop_one")
    h2 = login_as("shop_two")
    cid = client.post("/customers", json={"name": "Secret", "phone": "1111111111"}, headers=h1).json()["id"]
    assert client.get(f"/customers/{cid}/balance", headers=h2).status_code == 404
    assert client.get("/customers", headers=h2).json() == []