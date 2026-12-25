
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.challenge import Challenge
from app.models.user import User
from app.schemas.challenge import ChallengeCreate, ChallengeUpdate
from app.dependencies.auth import get_current_user

router = APIRouter()


# CREATE challenge
@router.post("/challenges", status_code=status.HTTP_201_CREATED)
def create_challenge(
    challenge: ChallengeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_challenge = Challenge(
        title=challenge.title,
        description=challenge.description,
        duration=challenge.duration,
        progress=challenge.progress,
        user_id=current_user.id
    )

    db.add(new_challenge)
    db.commit()
    db.refresh(new_challenge)

    return {
        "message": "Challenge created successfully",
        "challenge": new_challenge
    }


# READ all challenges belonging to current user
@router.get("/challenges")
def get_challenges(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Challenge).filter(
        Challenge.user_id == current_user.id
    ).all()


# READ one challenge belonging to current user
@router.get("/challenges/{challenge_id}")
def get_challenge(
    challenge_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    challenge = db.query(Challenge).filter(
        Challenge.id == challenge_id,
        Challenge.user_id == current_user.id
    ).first()

    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Challenge not found"
        )

    return challenge


# UPDATE challenge belonging to current user
@router.put("/challenges/{challenge_id}")
def update_challenge(
    challenge_id: UUID,
    updated_data: ChallengeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    challenge = db.query(Challenge).filter(
        Challenge.id == challenge_id,
        Challenge.user_id == current_user.id
    ).first()

    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Challenge not found"
        )

    challenge.title = updated_data.title
    challenge.description = updated_data.description
    challenge.duration = updated_data.duration
    challenge.progress = updated_data.progress

    db.commit()
    db.refresh(challenge)

    return {
        "message": "Challenge updated successfully",
        "challenge": challenge
    }


# DELETE challenge belonging to current user
@router.delete("/challenges/{challenge_id}")
def delete_challenge(
    challenge_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    challenge = db.query(Challenge).filter(
        Challenge.id == challenge_id,
        Challenge.user_id == current_user.id
    ).first()

    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Challenge not found"
        )

    db.delete(challenge)
    db.commit()

    return {
        "message": "Challenge deleted successfully",
        "challenge": challenge
    }
