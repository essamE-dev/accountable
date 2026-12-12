import pytest

MESSAGES = {
    "name": "Enter a name",
    "email": "Enter an email address, like name@company.com",
    "website": "Enter a web address, like acme.com",
    "organization_id": "Pick an organization",
    "contact_id": "Pick a main contact",
    "status": "Pick a status",
    "stage": "Pick a stage",
    "value": "Enter a value from $0 to $1,000,000,000",
    "probability": "Enter a probability from 0 to 100",
    "close_date": "Pick a close date",
    "type": "Pick note, call or email",
    "description": "Enter a description",
    "occurred_at": "Pick when it happened",
    "contact_or_deal": "Pick a contact or a deal",
}


def errors_of(response):
    assert response.status_code == 422, response.text
    return response.json()["errors"]


def test_organization_name_is_required(client):
    assert errors_of(client.post("/api/organizations", json={})) == {"name": MESSAGES["name"]}
    assert errors_of(client.post("/api/organizations", json={"name": "   "})) == {
        "name": MESSAGES["name"]
    }


@pytest.mark.parametrize("field", ["name", "email", "organization_id", "status"])
def test_each_required_contact_field(client, make, field):
    org = make.org()
    body = {
        "name": "Dana",
        "email": "dana@acme.com",
        "organization_id": org["id"],
        "status": "lead",
    }
    del body[field]
    assert errors_of(client.post("/api/contacts", json=body)) == {field: MESSAGES[field]}


@pytest.mark.parametrize(
    "field", ["name", "organization_id", "contact_id", "stage", "value", "close_date"]
)
def test_each_required_deal_field(client, make, field):
    org = make.org()
    contact = make.contact(org["id"])
    body = {
        "name": "Deal",
        "organization_id": org["id"],
        "contact_id": contact["id"],
        "stage": "new",
        "value": 100,
        "close_date": "2027-01-01",
    }
    del body[field]
    assert errors_of(client.post("/api/deals", json=body)) == {field: MESSAGES[field]}


@pytest.mark.parametrize("field", ["type", "description", "occurred_at"])
def test_each_required_activity_field(client, make, field):
    org = make.org()
    contact = make.contact(org["id"])
    body = {
        "type": "note",
        "description": "Hi",
        "occurred_at": "2026-12-08T10:00:00",
        "contact_id": contact["id"],
    }
    del body[field]
    assert errors_of(client.post("/api/activities", json=body)) == {field: MESSAGES[field]}


def test_activity_needs_a_contact_or_a_deal(client):
    body = {"type": "note", "description": "Hi", "occurred_at": "2026-12-08T10:00:00"}
    assert errors_of(client.post("/api/activities", json=body)) == {
        "contact_id": MESSAGES["contact_or_deal"]
    }


def test_several_missing_fields_each_get_a_message(client):
    errors = errors_of(client.post("/api/contacts", json={}))
    assert set(errors) == {"name", "email", "organization_id", "status"}


def test_bad_email_is_refused(client, make):
    org = make.org()
    body = {"name": "Dana", "email": "dana-at-acme", "organization_id": org["id"], "status": "lead"}
    assert errors_of(client.post("/api/contacts", json=body)) == {"email": MESSAGES["email"]}


@pytest.mark.parametrize("website", ["not a site", "ftp://acme.com", "acme", "https://"])
def test_bad_website_is_refused(client, website):
    errors = errors_of(client.post("/api/organizations", json={"name": "Acme", "website": website}))
    assert errors == {"website": MESSAGES["website"]}


def test_website_without_scheme_is_saved_with_https(client):
    org = client.post("/api/organizations", json={"name": "Acme", "website": "acme.com"}).json()
    assert org["website"] == "https://acme.com"
    plain = client.post(
        "/api/organizations", json={"name": "Bolt", "website": "http://bolt.io/about"}
    ).json()
    assert plain["website"] == "http://bolt.io/about"
    blank = client.post("/api/organizations", json={"name": "Cog", "website": "  "}).json()
    assert blank["website"] is None


def test_negative_value_is_refused(client, make):
    org, contact, _ = make.world()
    body = {
        "name": "Deal",
        "organization_id": org["id"],
        "contact_id": contact["id"],
        "stage": "new",
        "value": -1,
        "close_date": "2027-01-01",
    }
    assert errors_of(client.post("/api/deals", json=body)) == {"value": MESSAGES["value"]}


@pytest.mark.parametrize("probability", [-1, 101])
def test_probability_outside_0_to_100_is_refused(client, make, probability):
    _org, _contact, deal = make.world()
    body = {**deal, "probability": probability}
    assert errors_of(client.put(f"/api/deals/{deal['id']}", json=body)) == {
        "probability": MESSAGES["probability"]
    }


def test_unknown_organization_is_refused(client):
    body = {"name": "Dana", "email": "dana@acme.com", "organization_id": 999, "status": "lead"}
    assert errors_of(client.post("/api/contacts", json=body)) == {
        "organization_id": MESSAGES["organization_id"]
    }


def test_orphaned_deal_can_be_moved_but_its_edit_needs_an_organization(client, make):
    org, _contact, deal = make.world()
    client.delete(f"/api/organizations/{org['id']}")
    orphan = client.get(f"/api/deals/{deal['id']}").json()
    assert orphan["organization_id"] is None

    moved = client.patch(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "proposal", "before_id": None, "after_id": None},
    )
    assert moved.status_code == 200
    assert moved.json()["stage"] == "proposal"

    body = {k: orphan[k] for k in ("name", "organization_id", "contact_id", "value", "close_date")}
    body["stage"] = "proposal"
    assert errors_of(client.put(f"/api/deals/{deal['id']}", json=body)) == {
        "organization_id": MESSAGES["organization_id"]
    }

    new_org = make.org(name="New home")
    body["organization_id"] = new_org["id"]
    assert client.put(f"/api/deals/{deal['id']}", json=body).status_code == 200


def test_a_value_over_the_limit_is_refused_with_a_field_message(client, make):
    org, contact, _ = make.world()
    body = {
        "name": "Huge",
        "organization_id": org["id"],
        "contact_id": contact["id"],
        "stage": "new",
        "value": 1e30,
        "close_date": "2027-01-31",
    }
    response = client.post("/api/deals", json=body)
    assert response.status_code == 422
    assert response.json() == {"errors": {"value": MESSAGES["value"]}}
    assert client.post("/api/deals", json={**body, "value": 1_000_000_000}).status_code == 201
