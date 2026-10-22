import uuid

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import MovieList, MovieListItem, User
from ..schemas.lists import (
    ListCreate,
    ListDetail,
    ListItemAdd,
    ListItemOut,
    ListSummary,
    ListUpdate,
)
from .profiles import optional_user

router = APIRouter(prefix="/lists", tags=["lists"])

MAX_LISTS_PER_MEMBER = 100
MAX_FILMS_PER_LIST = 200


def _summary(db: Session, lst: MovieList, owner: User, film: int | None = None) -> ListSummary:
    count = db.scalar(select(func.count()).select_from(MovieListItem).where(MovieListItem.list_id == lst.id)) or 0
    covers = db.scalars(
        select(MovieListItem.poster_url)
        .where(MovieListItem.list_id == lst.id, MovieListItem.poster_url.is_not(None))
        .order_by(MovieListItem.position)
        .limit(4)
    ).all()
    has_film = film is not None and db.get(MovieListItem, (lst.id, film)) is not None
    return ListSummary(
        id=lst.id,
        title=lst.title,
        description=lst.description,
        is_public=lst.is_public,
        film_count=count,
        covers=list(covers),
        owner_username=owner.username,
        owner_display_name=owner.display_name,
        has_film=has_film,
        created_at=lst.created_at,
        updated_at=lst.updated_at,
    )


def _owned(db: Session, user: User, list_id: uuid.UUID) -> MovieList:
    """A member can only change their own lists. Someone else's list looks like "not found"."""
    lst = db.get(MovieList, list_id)
    if lst is None or lst.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "List not found.")
    return lst


@router.get("", response_model=list[ListSummary])
def public_lists(
    limit: int = Query(24, ge=1, le=50),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """Newest public lists from active members. Empty lists are left out."""
    has_films = select(MovieListItem.list_id).where(MovieListItem.list_id == MovieList.id).exists()
    rows = db.execute(
        select(MovieList, User)
        .join(User, User.id == MovieList.user_id)
        .where(MovieList.is_public.is_(True), User.status == "active", User.is_private.is_(False), has_films)
        .order_by(MovieList.created_at.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return [_summary(db, lst, owner) for lst, owner in rows]


@router.get("/mine", response_model=list[ListSummary])
def my_lists(
    film: int | None = Query(None, gt=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Your own lists. Pass ?film=603 to see which ones already contain that film."""
    lists = db.scalars(
        select(MovieList).where(MovieList.user_id == user.id).order_by(MovieList.updated_at.desc())
    ).all()
    return [_summary(db, lst, user, film) for lst in lists]


@router.post("", response_model=ListSummary, status_code=status.HTTP_201_CREATED)
def create_list(
    payload: ListCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    owned = db.scalar(select(func.count()).select_from(MovieList).where(MovieList.user_id == user.id)) or 0
    if owned >= MAX_LISTS_PER_MEMBER:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"You can have up to {MAX_LISTS_PER_MEMBER} lists.")
    lst = MovieList(
        user_id=user.id,
        title=payload.title.strip(),
        description=(payload.description or "").strip() or None,
        is_public=payload.is_public,
    )
    db.add(lst)
    db.commit()
    db.refresh(lst)
    return _summary(db, lst, user)


@router.get("/{list_id}", response_model=ListDetail)
def read_list(
    list_id: uuid.UUID,
    viewer: User | None = Depends(optional_user),
    db: Session = Depends(get_db),
):
    lst = db.get(MovieList, list_id)
    owner = db.get(User, lst.user_id) if lst else None
    if lst is None or owner is None or owner.status != "active":
        raise HTTPException(status.HTTP_404_NOT_FOUND, "List not found.")

    is_owner = viewer is not None and viewer.id == owner.id
    # Private lists exist only for their owner. Everyone else gets "not found".
    if not is_owner and not lst.is_public:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "List not found.")

    items = db.scalars(
        select(MovieListItem).where(MovieListItem.list_id == lst.id).order_by(MovieListItem.position)
    ).all()
    summary = _summary(db, lst, owner)
    return ListDetail(
        **summary.model_dump(),
        items=[
            ListItemOut(tmdb_id=i.tmdb_id, title=i.title, year=i.year, poster_url=i.poster_url, position=i.position)
            for i in items
        ],
        is_owner=is_owner,
    )


@router.patch("/{list_id}", response_model=ListSummary)
def update_list(
    list_id: uuid.UUID,
    payload: ListUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lst = _owned(db, user, list_id)
    for name in payload.model_fields_set:
        value = getattr(payload, name)
        if name == "description":
            value = (value or "").strip() or None
        elif value is None:
            continue  # title and is_public can't be empty
        elif name == "title":
            value = value.strip()
            if not value:
                continue
        setattr(lst, name, value)
    db.commit()
    db.refresh(lst)
    return _summary(db, lst, user)


@router.delete("/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_list(
    list_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lst = _owned(db, user, list_id)
    db.delete(lst)  # its films go with it
    db.commit()


@router.put("/{list_id}/items/{tmdb_id}", response_model=ListItemOut)
def add_film(
    payload: ListItemAdd,
    list_id: uuid.UUID,
    tmdb_id: int = Path(gt=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lst = _owned(db, user, list_id)

    # Adding a film that is already there is fine: it just returns the one we have.
    existing = db.get(MovieListItem, (lst.id, tmdb_id))
    if existing is None:
        count = db.scalar(select(func.count()).select_from(MovieListItem).where(MovieListItem.list_id == lst.id)) or 0
        if count >= MAX_FILMS_PER_LIST:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, f"A list can hold up to {MAX_FILMS_PER_LIST} films.")
        last = db.scalar(select(func.max(MovieListItem.position)).where(MovieListItem.list_id == lst.id))
        existing = MovieListItem(
            list_id=lst.id,
            tmdb_id=tmdb_id,
            title=payload.title.strip(),
            year=payload.year,
            poster_url=payload.poster_url,
            position=(last + 1) if last is not None else 0,
        )
        db.add(existing)
        lst.updated_at = func.now()
        try:
            db.commit()
        except IntegrityError:
            db.rollback()  # two clicks at the same moment; the other one won
            existing = db.get(MovieListItem, (lst.id, tmdb_id))
        else:
            db.refresh(existing)

    return ListItemOut(
        tmdb_id=existing.tmdb_id,
        title=existing.title,
        year=existing.year,
        poster_url=existing.poster_url,
        position=existing.position,
    )


@router.delete("/{list_id}/items/{tmdb_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_film(
    list_id: uuid.UUID,
    tmdb_id: int = Path(gt=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lst = _owned(db, user, list_id)
    item = db.get(MovieListItem, (lst.id, tmdb_id))
    if item is not None:
        db.delete(item)
        lst.updated_at = func.now()
        db.commit()