from fastapi import APIRouter, Depends

from ..deps import get_current_user
from ..models import User
from ..schemas.auth import UserOut

router = APIRouter(tags=["me"])


@router.get("/me", response_model=UserOut)
def read_me(user: User = Depends(get_current_user)):
    return user