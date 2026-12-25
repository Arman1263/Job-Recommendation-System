import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import Base, get_db
from app.core.security import create_access_token
from app.models import CandidateProfile, RecruiterProfile, Resume, User


engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


@pytest.fixture
def client():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    def override_db():
        yield db

    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    db.close()
    Base.metadata.drop_all(bind=engine)


def test_registration_login_and_role_profiles(client):
    registered = client.post("/auth/register", json={
        "email": "candidate@example.com",
        "password": "strong-pass",
        "role": "candidate",
        "full_name": "Test Candidate",
    })
    assert registered.status_code == 201

    login = client.post("/auth/login", json={
        "email": "candidate@example.com",
        "password": "strong-pass",
    })
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get("/users/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["role"] == "candidate"


def test_recruiter_job_crud_and_ownership(client):
    db = SessionLocal()
    recruiter = User(email="recruiter@example.com", hashed_password="x", role="recruiter")
    db.add(recruiter)
    db.flush()
    profile = RecruiterProfile(user_id=recruiter.id, full_name="Recruiter", company_name="Company")
    db.add(profile)
    db.commit()
    db.refresh(profile)
    token = create_access_token(str(recruiter.id))

    created = client.post("/jobs/", json={
        "title": "Python Developer",
        "description": "Build APIs with Python and FastAPI using PostgreSQL.",
        "required_skills": ["Python", "FastAPI", "PostgreSQL"],
        "location": "Remote",
        "employment_type": "Full-time",
        "experience_required": 2,
    }, headers={"Authorization": f"Bearer {token}"})
    assert created.status_code == 201

    job_id = created.json()["id"]
    updated = client.patch(f"/jobs/{job_id}", json={"title": "Senior Python Developer"}, headers={
        "Authorization": f"Bearer {token}",
    })
    assert updated.status_code == 200
    assert updated.json()["title"] == "Senior Python Developer"

    browsed = client.get("/jobs/", params={"skill": "Python"})
    assert browsed.status_code == 200
    assert len(browsed.json()) == 1
    db.close()


def test_application_duplicate_prevention(client):
    db = SessionLocal()
    candidate_user = User(email="applicant@example.com", hashed_password="x", role="candidate")
    recruiter_user = User(email="owner@example.com", hashed_password="x", role="recruiter")
    db.add_all([candidate_user, recruiter_user])
    db.flush()
    candidate = CandidateProfile(user_id=candidate_user.id, full_name="Applicant")
    recruiter = RecruiterProfile(user_id=recruiter_user.id, full_name="Owner", company_name="Company")
    db.add_all([candidate, recruiter])
    db.flush()
    resume = Resume(
        candidate_id=candidate.id,
        file_name="resume.pdf",
        file_path="resume.pdf",
        extracted_text="Python FastAPI PostgreSQL",
        is_active=True,
    )
    db.add(resume)
    db.commit()
    db.refresh(candidate)
    db.refresh(recruiter)

    token = create_access_token(str(candidate_user.id))
    recruiter_token = create_access_token(str(recruiter_user.id))
    created = client.post("/jobs/", json={
        "title": "Backend Engineer",
        "description": "Develop reliable Python APIs and database integrations.",
        "required_skills": ["Python", "FastAPI"],
    }, headers={"Authorization": f"Bearer {recruiter_token}"})
    assert created.status_code == 201
    job_id = created.json()["id"]

    first = client.post("/applications/", json={"job_id": job_id}, headers={
        "Authorization": f"Bearer {token}",
    })
    assert first.status_code == 201

    second = client.post("/applications/", json={"job_id": job_id}, headers={
        "Authorization": f"Bearer {token}",
    })
    assert second.status_code == 409
    db.close()
