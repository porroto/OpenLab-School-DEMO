"""Backend tests for Emergent Google Auth (Iteration 5).

Covers:
- GET /api/auth/me unauthenticated -> 401
- GET /api/auth/me with Bearer session_token -> 200 + user JSON
- POST /api/auth/logout with Bearer -> session deleted, subsequent /auth/me -> 401
- role_map seeded for 4 demo emails
- Bypass-Google path: manual seed + /auth/me works
"""
import os
import time
import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://sat-academy.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "test_database")


@pytest.fixture(scope="module")
def mongo_db():
    client = MongoClient(MONGO_URL)
    yield client[DB_NAME]
    client.close()


@pytest.fixture(scope="module")
def seeded_teacher_session(mongo_db):
    """Seed a bypass-Google teacher session for tests. Cleaned up at teardown."""
    user_id = "user_test_teacher_pytest"
    session_token = f"pytest_teacher_{int(time.time())}"
    mongo_db.users.delete_many({"user_id": user_id})
    mongo_db.user_sessions.delete_many({"session_token": session_token})
    mongo_db.users.insert_one({
        "user_id": user_id,
        "email": "teacher.demo@openlab.test",
        "name": "Ms. Chen (Pytest)",
        "picture": "https://example.com/pic.png",
        "role": "teacher",
    })
    from datetime import datetime, timezone, timedelta
    mongo_db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc),
    })
    yield {"user_id": user_id, "session_token": session_token}
    mongo_db.users.delete_many({"user_id": user_id})
    mongo_db.user_sessions.delete_many({"session_token": session_token})


# ==================== /api/auth/me ====================
class TestAuthMe:
    def test_auth_me_no_credentials_returns_401(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401, f"expected 401, got {r.status_code}: {r.text}"

    def test_auth_me_invalid_bearer_returns_401(self):
        r = requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer completely-bogus-token"})
        assert r.status_code == 401

    def test_auth_me_with_valid_bearer_returns_user(self, seeded_teacher_session):
        tok = seeded_teacher_session["session_token"]
        r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {tok}"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["user_id"] == seeded_teacher_session["user_id"]
        assert data["email"] == "teacher.demo@openlab.test"
        assert data["name"] == "Ms. Chen (Pytest)"
        assert data["picture"] == "https://example.com/pic.png"
        assert data["role"] == "teacher"


# ==================== /api/auth/logout ====================
class TestAuthLogout:
    def test_logout_deletes_session_and_subsequent_me_401(self, mongo_db):
        # Fresh session so we can safely destroy it
        from datetime import datetime, timezone, timedelta
        user_id = "user_test_logout_pytest"
        token = f"pytest_logout_{int(time.time())}"
        mongo_db.users.delete_many({"user_id": user_id})
        mongo_db.user_sessions.delete_many({"session_token": token})
        mongo_db.users.insert_one({
            "user_id": user_id,
            "email": "logout.demo@openlab.test",
            "name": "Logout Demo",
            "picture": "",
            "role": "student",
        })
        mongo_db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": token,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
            "created_at": datetime.now(timezone.utc),
        })

        # /auth/me OK first
        r_before = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r_before.status_code == 200

        r_logout = requests.post(f"{API}/auth/logout", headers={"Authorization": f"Bearer {token}"})
        assert r_logout.status_code == 200
        assert r_logout.json().get("ok") is True

        # Session gone from DB
        assert mongo_db.user_sessions.find_one({"session_token": token}) is None

        # subsequent /auth/me now 401
        r_after = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r_after.status_code == 401

        mongo_db.users.delete_many({"user_id": user_id})


# ==================== role_map seed ====================
class TestRoleMapSeed:
    def test_role_map_has_all_four_demo_emails(self, mongo_db):
        expected = {
            "teacher.demo@openlab.test": "teacher",
            "admin.demo@openlab.test": "admin",
            "family.demo@openlab.test": "family",
            "student.demo@openlab.test": "student",
        }
        for email, role in expected.items():
            doc = mongo_db.role_map.find_one({"email": email})
            assert doc is not None, f"role_map missing {email}"
            assert doc["role"] == role, f"{email} expected {role}, got {doc.get('role')}"


# ==================== Bypass-Google path ====================
class TestBypassGoogle:
    def test_bypass_path_manual_seed_returns_user(self, mongo_db):
        from datetime import datetime, timezone, timedelta
        user_id = "user_bypass_pytest"
        token = f"pytest_bypass_{int(time.time())}"
        mongo_db.users.delete_many({"user_id": user_id})
        mongo_db.user_sessions.delete_many({"session_token": token})
        mongo_db.users.insert_one({
            "user_id": user_id,
            "email": "admin.demo@openlab.test",
            "name": "Bypass Admin",
            "picture": "",
            "role": "admin",
        })
        mongo_db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": token,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
            "created_at": datetime.now(timezone.utc),
        })
        try:
            r = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
            assert r.status_code == 200
            j = r.json()
            assert j["email"] == "admin.demo@openlab.test"
            assert j["role"] == "admin"
        finally:
            mongo_db.users.delete_many({"user_id": user_id})
            mongo_db.user_sessions.delete_many({"session_token": token})


# ==================== Regression: prior iteration flows still work ====================
class TestRegressionCore:
    def test_students_list(self):
        r = requests.get(f"{API}/students")
        assert r.status_code == 200
        assert isinstance(r.json(), list) and len(r.json()) >= 5

    def test_badge_templates(self):
        r = requests.get(f"{API}/badge-templates")
        assert r.status_code == 200
        names = [t["name"] for t in r.json()]
        assert "OpenLab Portfolio" in names

    def test_admin_stats(self):
        r = requests.get(f"{API}/admin/stats")
        assert r.status_code == 200
        j = r.json()
        assert "total_students" in j and "adoption_rate" in j

    def test_admin_audit(self):
        r = requests.get(f"{API}/admin/audit")
        assert r.status_code == 200
        j = r.json()
        assert "ai_drafts" in j and "family_requests" in j

    def test_teacher_issue_badge_and_public_gate(self, mongo_db):
        # pick first student + first template
        students = requests.get(f"{API}/students").json()
        templates = requests.get(f"{API}/badge-templates").json()
        sid = students[0]["id"]
        tid = templates[0]["id"]
        r = requests.post(f"{API}/badges/issue", json={
            "student_id": sid, "template_id": tid, "teacher_name": "Ms. Chen (Pytest)", "note": "regression"
        })
        assert r.status_code == 200, r.text
        badge_id = r.json()["id"]

        # Default private
        pr = requests.get(f"{API}/public/badges/{badge_id}")
        assert pr.status_code == 200
        # If share_consent flipped by earlier tests, tolerate either shape; assert schema
        j = pr.json()
        assert ("private" in j) and (j["private"] is True or ("badge" in j and j["badge"]["id"] == badge_id))
