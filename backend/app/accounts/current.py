"""Who is asking. Taken from the token and nothing else in the request (spec BR-16)."""

from typing import Annotated

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.app.accounts import people
from backend.app.accounts.tokens import InvalidToken, SignInUnavailable, TokenPerson
from backend.app.core.db import Conn

# Without auto_error, a missing header gets the same answer as a bad token.
_bearer = HTTPBearer(auto_error=False)


def _checked_token(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> TokenPerson:
    refused = HTTPException(401, "Sign in first", headers={"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise refused
    try:
        return request.app.state.tokens.person(credentials.credentials)
    except InvalidToken as error:
        raise refused from error
    except SignInUnavailable as error:
        raise HTTPException(503, "Can't check who you are right now") from error


# The token comes before the connection, so a slow check never holds one of the few there are.
def current_person(
    person: Annotated[TokenPerson, Depends(_checked_token)], conn: Conn
) -> TokenPerson:
    """The signed-in person, saved in the people table. Answers 401 or 503 if there's nobody."""
    people.save(conn, person)
    return person


CurrentPerson = Annotated[TokenPerson, Depends(current_person)]
