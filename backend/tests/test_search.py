import pytest

EMPTY = {"total": 0, "results": []}


@pytest.fixture
def search(client):
    def ask(text):
        response = client.get("/api/search", params={"q": text})
        assert response.status_code == 200, response.text
        return response.json()

    return ask


@pytest.fixture
def found(search):
    """The names of the organizations that match, in order."""
    return lambda text: [result["name"] for result in search(text)["organizations"]["results"]]


def test_finds_part_of_a_name_in_any_case(make, found):
    make.org(name="Northwind Traders")
    make.org(name="Élan Studio")
    assert found("WIND t") == ["Northwind Traders"]
    assert found("élan") == ["Élan Studio"]
    assert found("ÉLAN") == ["Élan Studio"]


def test_accents_matter_however_they_were_typed(make, found):
    make.org(name="Élan Studio")
    assert found("elan") == []
    # The same letter as an E followed by a separate accent, as macOS sometimes gives it.
    assert found("Élan") == ["Élan Studio"]


def test_ignores_spaces_at_either_end(make, found):
    make.org(name="Acme Ltd")
    assert found("  acme ") == ["Acme Ltd"]


def test_percent_underscore_and_backslash_are_ordinary_characters(make, found):
    for name in ("100% Wool", "Snake_Case", "Back\\slash", "Plain"):
        make.org(name=name)
    assert found("%") == ["100% Wool"]
    assert found("_") == ["Snake_Case"]
    assert found("\\") == ["Back\\slash"]


def test_names_that_start_with_the_text_come_first_then_alphabetical(make, found):
    for name in ("Big Arc", "arcadia", "Arc Ltd", "A Arc", "Other"):
        make.org(name=name)
    assert found("arc") == ["Arc Ltd", "arcadia", "A Arc", "Big Arc"]


def test_the_same_name_twice_is_in_the_order_added(make, search):
    ids = [make.org(name="Twin")["id"] for _ in range(3)]
    assert [result["id"] for result in search("twin")["organizations"]["results"]] == ids


def test_gives_at_most_five_with_the_total(make, search):
    for number in range(7):
        make.org(name=f"Acme {number}")
    group = search("acme")["organizations"]
    assert group["total"] == 7
    assert [result["name"] for result in group["results"]] == [f"Acme {n}" for n in range(5)]


def test_each_kind_has_its_own_group_and_detail(make, search):
    org = make.org(name="Match Ltd", industry="Retail")
    contact = make.contact(org["id"], name="Match Person")
    deal = make.deal(org["id"], contact["id"], name="Match deal", stage="proposal")
    assert search("match") == {
        "organizations": {
            "total": 1,
            "results": [{"id": org["id"], "name": "Match Ltd", "detail": "Retail"}],
        },
        "contacts": {
            "total": 1,
            "results": [{"id": contact["id"], "name": "Match Person", "detail": "Match Ltd"}],
        },
        "deals": {
            "total": 1,
            "results": [{"id": deal["id"], "name": "Match deal", "detail": "Match Ltd, Proposal"}],
        },
    }


def test_says_when_there_is_no_industry_or_organization(client, make, search):
    org = make.org(name="Gone Ltd", industry=None)
    contact = make.contact(org["id"], name="Left Person")
    make.deal(org["id"], contact["id"], name="Left deal", stage="new")
    assert search("gone")["organizations"]["results"][0]["detail"] is None
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    left = search("left")
    assert left["contacts"]["results"][0]["detail"] == "No organization"
    assert left["deals"]["results"][0]["detail"] == "No organization, New"


@pytest.mark.parametrize("text", ["", "   "])
def test_blank_text_gives_empty_groups(make, search, text):
    make.org()
    assert search(text) == {"organizations": EMPTY, "contacts": EMPTY, "deals": EMPTY}


def test_no_text_at_all_gives_empty_groups(client, make):
    make.org()
    assert client.get("/api/search").json()["organizations"] == EMPTY


def test_looks_at_names_only(make, search):
    org = make.org(name="Acme Ltd", notes="zebra", website="https://zebra.example.com")
    make.contact(org["id"], name="Dana", email="zebra@acme.com", notes="zebra")
    assert search("zebra") == {"organizations": EMPTY, "contacts": EMPTY, "deals": EMPTY}
