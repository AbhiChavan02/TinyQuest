
from pydantic import BaseModel, Field


class ChallengeCreate(BaseModel):

    title: str = Field(
        min_length=3,
        max_length=100
    )

    description: str | None = None

    duration: int = Field(
        gt=0,
        le=365
    )

    progress: int = Field(
        default=0,
        ge=0,
        le=100
    )


class ChallengeUpdate(BaseModel):

    title: str = Field(
        min_length=3,
        max_length=100
    )

    description: str | None = None

    duration: int = Field(
        gt=0,
        le=365
    )

    progress: int = Field(
        default=0,
        ge=0,
        le=100
    )
