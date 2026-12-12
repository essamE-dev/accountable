def test_create_read_update_delete_organization(client):
    created = client.post(
        "/api/organizations",
        json={"name": "  Acme Ltd ", "website": "acme.com", "industry": "Software", "notes": "Big"},
    )
    assert created.status_code == 201
    org = created.json()
    assert org["name"] == "Acme Ltd"
    assert org["website"] == "https://acme.com"

    read = client.get(f"/api/organizations/{org['id']}").json()
    assert read["industry"] == "Software"
    assert read["contacts"] == [] and read["deals"] == [] and read["timeline"] == []

    updated = client.put(
        f"/api/organizations/{org['id']}", json={"name": "Acme Group", "industry": "Retail"}
    )
    assert updated.status_code == 200
    again = client.get(f"/api/organizations/{org['id']}").json()
    assert again["name"] == "Acme Group"
    assert again["industry"] == "Retail"
    assert again["website"] is None

    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404


def test_list_organizations_includes_counts_and_open_value(client, make):
    acme = make.org(name="Acme Ltd")
    other = make.org(name="Bolt Inc")
    dana = make.contact(acme["id"])
    make.contact(acme["id"], name="Sam Okafor", email="sam@acme.com")
    make.deal(acme["id"], dana["id"], value=10000, stage="new")
    make.deal(acme["id"], dana["id"], value=2500.50, stage="proposal")
    make.deal(acme["id"], dana["id"], value=40000, stage="won")
    make.deal(acme["id"], dana["id"], value=7000, stage="lost")

    rows = {row["name"]: row for row in client.get("/api/organizations").json()}
    assert rows["Acme Ltd"]["contact_count"] == 2
    assert rows["Acme Ltd"]["deal_count"] == 4
    assert rows["Acme Ltd"]["open_deal_count"] == 2
    assert rows["Acme Ltd"]["open_value"] == 12500.50
    assert rows["Bolt Inc"] == {
        **rows["Bolt Inc"],
        "contact_count": 0,
        "deal_count": 0,
        "open_value": 0,
    }
    assert other["id"] != acme["id"]


def test_organization_page_has_contacts_deals_and_one_combined_timeline(client, make):
    org, contact, deal = make.world()
    make.activity(
        contact_id=contact["id"], description="On contact", occurred_at="2026-12-01T09:00:00"
    )
    make.activity(deal_id=deal["id"], description="On deal", occurred_at="2026-12-03T09:00:00")
    make.activity(
        contact_id=contact["id"],
        deal_id=deal["id"],
        description="On both",
        occurred_at="2026-12-05T09:00:00",
    )
    client.patch(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "qualified", "before_id": None, "after_id": None},
    )

    page = client.get(f"/api/organizations/{org['id']}").json()
    assert [c["id"] for c in page["contacts"]] == [contact["id"]]
    assert [d["id"] for d in page["deals"]] == [deal["id"]]
    descriptions = [entry["description"] for entry in page["timeline"]]
    assert descriptions == ["Moved from New to Qualified", "On both", "On deal", "On contact"]
    both = page["timeline"][1]
    assert both["contact_name"] == "Dana Whitfield"
    assert both["deal_name"] == "Multi-site licence"
