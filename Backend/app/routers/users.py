from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import User
from ..schemas.account import ProfileUpdate
from ..schemas.auth import UserOut

router = APIRouter(tags=["me"])


@router.get("/me", response_model=UserOut)
def read_me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=UserOut)
def update_me(
    payload: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    for name in payload.model_fields_set:
        value = getattr(payload, name)
        if name in ("display_name", "bio"):
            value = (value or "").strip() or None  # empty text means "clear it"
        elif value is None:
            continue  # is_private can't be empty
        setattr(user, name, value)
    db.commit()
    db.refresh(user)
    return user