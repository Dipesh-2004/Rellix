import io
import time
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import Avatar, User
from ..schemas.auth import UserOut

router = APIRouter(tags=["avatars"])

MAX_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_PIXELS = 40_000_000  # refuse enormous pictures that could use up the server's memory
SIZE = 256  # the saved photo is 256 x 256


def make_square_jpeg(raw: bytes) -> bytes:
    """Read an uploaded picture, crop it to a square, shrink it, and return it as a JPEG."""
    bad = HTTPException(
        status.HTTP_400_BAD_REQUEST,
        "We couldn't read that picture. Please try a JPEG, PNG or WebP photo.",
    )
    try:
        img = Image.open(io.BytesIO(raw))
        if img.format not in ("JPEG", "PNG", "WEBP"):
            raise bad
        if img.width * img.height > MAX_PIXELS:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "That picture is too large. Please use a smaller one.")

        img = ImageOps.exif_transpose(img)  # phones save photos sideways with a note. Turn them upright.
        img = img.convert("RGBA")
        flat = Image.new("RGB", img.size, (20, 19, 18))  # see-through areas become dark
        flat.paste(img, mask=img.getchannel("A"))
        flat = ImageOps.fit(flat, (SIZE, SIZE), method=Image.Resampling.LANCZOS)

        out = io.BytesIO()
        flat.save(out, "JPEG", quality=85, optimize=True)
        return out.getvalue()
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise bad


@router.post("/me/avatar", response_model=UserOut)
def upload_avatar(
    file: UploadFile = File(...),
    me: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw = file.file.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "That photo is too big. Please use one under 5 MB.")

    data = make_square_jpeg(raw)

    row = db.get(Avatar, me.id)
    if row is None:
        db.add(Avatar(user_id=me.id, data=data))
    else:
        row.data = data

    # The ?v= number changes with every new photo, so browsers fetch the new one.
    me.avatar_url = f"/avatars/{me.id}?v={int(time.time())}"
    db.commit()
    db.refresh(me)
    return me


@router.delete("/me/avatar", response_model=UserOut)
def remove_avatar(me: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.get(Avatar, me.id)
    if row is not None:
        db.delete(row)
    me.avatar_url = None
    db.commit()
    db.refresh(me)
    return me


@router.get("/avatars/{user_id}")
def read_avatar(user_id: uuid.UUID, db: Session = Depends(get_db)):
    row = db.get(Avatar, user_id)
    owner = db.get(User, user_id)
    if row is None or owner is None or owner.status != "active":
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No photo.")
    return Response(
        content=row.data,
        media_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=86400"},
    )