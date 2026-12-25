
from uuid import UUID

from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_role
from app.models import (
    Application,
    CandidateProfile,
    Job,
    MatchResult,
    RecruiterProfile,
    User,
    Resume
)
from app.schemas.application import (
    ApplicationCreate,
    ApplicationResponse,
    ApplicationStatusUpdate,
    CandidateApplicationResponse,
    RecruiterApplicationResponse
)
from app.services.application_service import apply_for_job

router = APIRouter(
    prefix="/applications",
    tags=["Applications"]
)


@router.post(
    "/",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED
)
def create_application(
    application_data: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("candidate"))
):
    candidate = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Candidate profile not found"
        )

    return apply_for_job(
        db=db,
        candidate=candidate,
        job_id=application_data.job_id,
        resume_id=application_data.resume_id
    )


@router.get(
    "/my-applications",
    response_model=list[CandidateApplicationResponse]
)
def get_my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("candidate"))
):
    candidate = db.query(CandidateProfile).filter(
        CandidateProfile.user_id == current_user.id
    ).first()

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Candidate profile not found"
        )

    applications = (
        db.query(
            Application,
            Job.title,
            Job.company_name,
            Job.location,
            MatchResult.matching_score,
            Resume.file_name
        )
        .join(Job, Application.job_id == Job.id)
        .outerjoin(
            MatchResult,
            (MatchResult.candidate_id == Application.candidate_id)
            & (MatchResult.job_id == Application.job_id)
        )
        .outerjoin(Resume, Application.resume_id == Resume.id)
        .filter(Application.candidate_id == candidate.id)
        .order_by(Application.applied_at.desc())
        .all()
    )

    return [
        CandidateApplicationResponse(
            id=application.id,
            candidate_id=application.candidate_id,
            job_id=application.job_id,
            status=application.status,
            applied_at=application.applied_at,
            job_title=job_title,
            company_name=company_name,
            job_location=job_location,
            matching_score=float(matching_score)
            if matching_score is not None else None,
            resume_id=application.resume_id,
            resume_file_name=resume_file_name
        )
        for (
            application,
            job_title,
            company_name,
            job_location,
            matching_score,
            resume_file_name
        ) in applications
    ]


@router.get(
    "/received",
    response_model=list[RecruiterApplicationResponse]
)
def get_received_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter"))
):
    recruiter = db.query(RecruiterProfile).filter(
        RecruiterProfile.user_id == current_user.id
    ).first()

    if not recruiter:
        raise HTTPException(
            status_code=404,
            detail="Recruiter profile not found"
        )

    applications = (
        db.query(
            Application,
            CandidateProfile.full_name,
            User.email,
            Job.title,
            Job.company_name,
            MatchResult.matching_score,
            Resume.file_name
        )
        .join(Job, Application.job_id == Job.id)
        .join(
            CandidateProfile,
            Application.candidate_id == CandidateProfile.id
        )
        .join(User, CandidateProfile.user_id == User.id)
        .outerjoin(
            MatchResult,
            (MatchResult.candidate_id == Application.candidate_id)
            & (MatchResult.job_id == Application.job_id)
        )
        .outerjoin(Resume, Application.resume_id == Resume.id)
        .filter(Job.recruiter_id == recruiter.id)
        .order_by(Application.applied_at.desc())
        .all()
    )

    return [
        RecruiterApplicationResponse(
            id=application.id,
            candidate_id=application.candidate_id,
            job_id=application.job_id,
            status=application.status,
            applied_at=application.applied_at,
            candidate_name=full_name,
            candidate_email=email,
            job_title=job_title,
            company_name=company_name,
            matching_score=float(matching_score)
            if matching_score is not None else None,
            resume_id=application.resume_id,
            resume_file_name=resume_file_name
        )
        for (
            application,
            full_name,
            email,
            job_title,
            company_name,
            matching_score,
            resume_file_name
        ) in applications
    ]


@router.get("/{application_id}/resume")
def download_application_resume(
    application_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter"))
):
    recruiter = db.query(RecruiterProfile).filter(
        RecruiterProfile.user_id == current_user.id
    ).first()
    if not recruiter:
        raise HTTPException(status_code=404, detail="Recruiter profile not found")

    application = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .filter(
            Application.id == application_id,
            Job.recruiter_id == recruiter.id
        )
        .first()
    )
    if not application or not application.resume_id:
        raise HTTPException(status_code=404, detail="Application resume not found")

    resume = db.query(Resume).filter(Resume.id == application.resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    storage_dir = (
        Path(__file__).resolve().parents[2] / "storage" / "resumes"
    ).resolve()
    file_path = Path(resume.file_path).resolve()
    if file_path.parent != storage_dir or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Resume file not found")

    media_type = (
        "application/pdf"
        if file_path.suffix.lower() == ".pdf"
        else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    return FileResponse(
        path=str(file_path),
        filename=resume.file_name,
        media_type=media_type
    )


@router.patch(
    "/{application_id}/status",
    response_model=ApplicationResponse
)
def update_application_status(
    application_id: UUID,
    status_data: ApplicationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("recruiter"))
):
    recruiter = db.query(RecruiterProfile).filter(
        RecruiterProfile.user_id == current_user.id
    ).first()

    if not recruiter:
        raise HTTPException(
            status_code=404,
            detail="Recruiter profile not found"
        )

    application = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .filter(
            Application.id == application_id,
            Job.recruiter_id == recruiter.id
        )
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    application.status = status_data.status

    db.commit()
    db.refresh(application)

    return application
