"""Every route needs a signed-in person, apart from the few in BR-15.

The routes come from the app itself, so a new one that forgets to ask can't be missed.
"""

import re

import pytest
from fastapi.routing import APIRoute, iter_route_contexts
from fastapi.testclient import TestClient

from backend.app.main import create_app

OPEN = {("GET", "/api/health"), ("GET", "/api/config"), ("POST", "/api/local-sign-in")}


def api_routes() -> set[tuple[str, str]]:
    return {
        (method, str(context.path))
        for context in iter_route_contexts(create_app().routes)
        if isinstance(context.original_route, APIRoute)
        for method in context.original_route.methods or ()
    }


def test_the_list_has_every_kind_of_route():
    """A guard on the test itself: an empty list would pass everything below."""
    routes = api_routes()
    assert len(routes) >= 27
    assert OPEN < routes
    sections = {path.split("/")[2] for _, path in routes}
    assert {"organizations", "contacts", "deals", "activities", "dashboard", "me"} < sections


def test_every_route_refuses_a_request_without_a_good_token(anonymous):
    for method, path in api_routes() - OPEN:
        address = re.sub(r"\{\w+\}", "1", path)
        for headers in ({}, {"Authorization": "Bearer forged"}):
            response = anonymous.request(method, address, headers=headers)
            assert response.status_code == 401, f"{method} {path}"
            assert response.json().keys() == {"detail"}


def test_the_open_routes_return_no_business_data(anonymous):
    assert anonymous.get("/api/health").json() == {"status": "ok"}
    assert anonymous.get("/api/config").json().keys() == {"local", "email", "password"}
    assert anonymous.post("/api/local-sign-in", json={}).status_code == 422


@pytest.mark.parametrize("address", ["/docs", "/openapi.json"])
def test_the_docs_hold_no_business_data_either(address):
    with TestClient(create_app()) as app:
        assert "Kestrel" not in app.get(address).text
