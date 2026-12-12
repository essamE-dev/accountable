from urllib.parse import urlsplit

from pydantic import BaseModel, field_validator

from backend.app.core.schema_types import OptionalText, RequiredText


def normalise_website(value: str | None) -> str | None:
    """Accept http and https addresses. `acme.com` is saved as `https://acme.com`."""
    if value is None:
        return None
    if "://" not in value:
        value = f"https://{value}"
    parts = urlsplit(value)
    host = parts.hostname or ""
    if (
        parts.scheme not in ("http", "https")
        or "." not in host
        or " " in value
        or host.startswith(".")
    ):
        raise ValueError("invalid website")
    return value


class OrganizationIn(BaseModel):
    name: RequiredText
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None

    @field_validator("website")
    @classmethod
    def check_website(cls, value: str | None) -> str | None:
        return normalise_website(value)
