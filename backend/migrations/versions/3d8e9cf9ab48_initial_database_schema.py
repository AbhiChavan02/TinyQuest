
"""initial database schema

Revision ID: 3d8e9cf9ab48
Revises:
Create Date: 2026-12-23 19:46:19.355190
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "3d8e9cf9ab48"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Apply the migration."""

    op.create_index(
        op.f("ix_challenges_user_id"),
        "challenges",
        ["user_id"],
        unique=False,
    )


def downgrade() -> None:
    """Reverse the migration."""

    op.drop_index(
        op.f("ix_challenges_user_id"),
        table_name="challenges",
    )
