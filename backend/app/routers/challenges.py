
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID

from app.database import get_db
from app.models.challenge import Challenge
from app.schemas.challenge import ChallengeCreate, ChallengeUpdate

router = APIRouter()


# CREATE challenge
@router.post("/challenges", status_code=status.HTTP_201_CREATED)
def create_challenge(
    challenge: ChallengeCreate,
    db: Session = Depends(get_db)
):

    new_challenge = Challenge(
        title=challenge.title,
        description=challenge.description,
        duration=challenge.duration,
        progress=challenge.progress
    )

    db.add(new_challenge)
    db.commit()
    db.refresh(new_challenge)

    return {
        "message": "Challenge created successfully",
        "challenge": new_challenge
    }


# READ all challenges
@router.get("/challenges")
def get_challenges(db: Session = Depends(get_db)):

    return db.query(Challenge).all()


# READ one challenge
@router.get("/challenges/{challenge_id}")
def get_challenge(
    challenge_id: UUID,
    db: Session = Depends(get_db)
):

    challenge = db.query(Challenge).filter(
        Challenge.id == challenge_id
    ).first()

    if not challenge:
        raise HTTPException(
            status_code=404,
            detail="Challenge not found"
        )

    return challenge


# UPDATE challenge
@router.put("/challenges/{challenge_id}")
def update_challenge(
    challenge_id: UUID,
    updated_data: ChallengeUpdate,
    db: Session = Depends(get_db)
):

    challenge = db.query(Challenge).filter(
        Challenge.id == challenge_id
    ).first()

    if not challenge:
        raise HTTPException(
            status_code=404,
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


# DELETE challenge
@router.delete("/challenges/{challenge_id}")
def delete_challenge(
    challenge_id: UUID,
    db: Session = Depends(get_db)
):

    challenge = db.query(Challenge).filter(
        Challenge.id == challenge_id
    ).first()

    if not challenge:
        raise HTTPException(
            status_code=404,
            detail="Challenge not found"
        )

    db.delete(challenge)
    db.commit()

    return {
        "message": "Challenge deleted successfully",
        "challenge": challenge
    }
