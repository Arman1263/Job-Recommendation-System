"""Add candidate profile details and saved jobs

Revision ID: 5d4c2a8f1b90
Revises: 73f8f49819bf
"""
from alembic import op
import sqlalchemy as sa


revision = "5d4c2a8f1b90"
down_revision = "73f8f49819bf"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("candidate_profiles", sa.Column("experience", sa.JSON(), nullable=True))
    op.add_column("candidate_profiles", sa.Column("education", sa.JSON(), nullable=True))
    op.add_column("candidate_profiles", sa.Column("preferences", sa.JSON(), nullable=True))
    op.create_table(
        "saved_jobs",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("candidate_id", sa.Uuid(), nullable=False),
        sa.Column("job_id", sa.Uuid(), nullable=False),
        sa.Column("saved_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["candidate_id"], ["candidate_profiles.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["job_id"], ["jobs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("candidate_id", "job_id", name="uq_candidate_saved_job"),
    )


def downgrade() -> None:
    op.drop_table("saved_jobs")
    op.drop_column("candidate_profiles", "preferences")
    op.drop_column("candidate_profiles", "education")
    op.drop_column("candidate_profiles", "experience")
