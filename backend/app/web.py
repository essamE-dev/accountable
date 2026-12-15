"""Serves the built frontend, so one address gives both the app and its API (spec CMD-6)."""

from pathlib import Path

from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

BUILT_FRONTEND = Path(__file__).resolve().parents[2] / "frontend" / "dist"
PAGE = "index.html"


class Frontend(StaticFiles):
    """The built files. Any other address is a page of the app, which finds its own way."""

    async def get_response(self, path: str, scope: Scope) -> Response:
        section = Path(path).parts[:1]
        if section == ("api",):
            raise HTTPException(status_code=404)
        try:
            return await super().get_response(path, scope)
        except HTTPException as error:
            if error.status_code != 404 or section == ("assets",):
                raise
        page = await super().get_response(PAGE, scope)
        # Ask again each time: a deploy renames the files the page points to.
        page.headers["Cache-Control"] = "no-cache"
        return page
