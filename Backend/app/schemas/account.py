from pydantic import BaseModel, Field


class ProfileUpdate(BaseModel):
    """Only the fields you send are changed. An empty name or bio clears it."""

    display_name: str | None = Field(default=None, max_length=50)
    bio: str | None = Field(default=None, max_length=300)
    is_private: bool | None = None