"""Add resume association to applications

Revision ID: 1a8f3c2d6e71
Revises: 5d4c2a8f1b90
"""
from alembic import op
import sqlalchemy as sa


revision = "1a8f3c2d6e71"
down_revision = "5d4c2a8f1b90"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("applications", sa.Column("resume_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        "fk_applications_resume_id",
        "applications",
        "resumes",
        ["resume_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_applications_resume_id", "applications", type_="foreignkey")
    op.drop_column("applications", "resume_id")
