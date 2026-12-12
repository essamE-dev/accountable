def test_create_read_update_delete_contact(client, make):
    org = make.org()
    created = client.post(
        "/api/contacts",
        json={
            "name": "Dana Whitfield",
            "email": "dana@acme.com",
            "phone": "555 0100",
            "job_title": "Buyer",
            "organization_id": org["id"],
            "status": "lead",
        },
    )
    assert created.status_code == 201
    contact = created.json()
    assert contact["organization_name"] == "Acme Ltd"

    page = client.get(f"/api/contacts/{contact['id']}").json()
    assert page["job_title"] == "Buyer"
    assert page["deals"] == [] and page["timeline"] == []

    body = {**contact, "status": "customer", "phone": None}
    assert client.put(f"/api/contacts/{contact['id']}", json=body).status_code == 200
    again = client.get(f"/api/contacts/{contact['id']}").json()
    assert again["status"] == "customer"
    assert again["phone"] is None

    assert client.delete(f"/api/contacts/{contact['id']}").status_code == 204
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 404


def test_contacts_can_be_filtered_by_status(client, make):
    org = make.org()
    make.contact(org["id"], name="Lee", email="lee@a.com", status="lead")
    make.contact(org["id"], name="Quinn", email="quinn@a.com", status="qualified")
    make.contact(org["id"], name="Cass", email="cass@a.com", status="customer")

    assert [c["name"] for c in client.get("/api/contacts?status=lead").json()] == ["Lee"]
    assert [c["name"] for c in client.get("/api/contacts?status=customer").json()] == ["Cass"]
    assert len(client.get("/api/contacts").json()) == 3


def test_contact_page_lists_its_deals_and_timeline_newest_first(client, make):
    _org, contact, deal = make.world()
    make.activity(contact_id=contact["id"], description="Older", occurred_at="2026-11-01T09:00:00")
    make.activity(contact_id=contact["id"], description="Newer", occurred_at="2026-12-01T09:00:00")
    client.patch(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "qualified", "before_id": None, "after_id": None},
    )

    page = client.get(f"/api/contacts/{contact['id']}").json()
    assert [d["id"] for d in page["deals"]] == [deal["id"]]
    # Stage changes belong to the deal, not the contact.
    assert [e["description"] for e in page["timeline"]] == ["Newer", "Older"]
