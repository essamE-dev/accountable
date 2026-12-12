def test_create_update_delete_activity(client, make):
    _, contact, deal = make.world()
    activity = make.activity(contact_id=contact["id"], follow_up_date="2026-12-12")
    assert activity["follow_up_done"] is False
    assert activity["contact_name"] == "Dana Whitfield"

    body = {**activity, "type": "email", "description": "Sent pricing", "deal_id": deal["id"]}
    updated = client.put(f"/api/activities/{activity['id']}", json=body)
    assert updated.status_code == 200
    timeline = client.get(f"/api/deals/{deal['id']}").json()["timeline"]
    assert [(e["type"], e["description"]) for e in timeline] == [("email", "Sent pricing")]

    assert client.delete(f"/api/activities/{activity['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").json()["timeline"] == []


def test_activity_on_contact_and_deal_shows_in_both_timelines(client, make):
    _, contact, deal = make.world()
    make.activity(contact_id=contact["id"], deal_id=deal["id"], description="Both")
    contact_timeline = client.get(f"/api/contacts/{contact['id']}").json()["timeline"]
    deal_timeline = client.get(f"/api/deals/{deal['id']}").json()["timeline"]
    assert [e["description"] for e in contact_timeline] == ["Both"]
    assert [e["description"] for e in deal_timeline] == ["Both"]


def test_marking_a_follow_up_done_and_undoing_it(client, make):
    _, contact, _ = make.world()
    activity = make.activity(contact_id=contact["id"], follow_up_date="2026-12-12")
    done = client.patch(f"/api/activities/{activity['id']}/follow-up", json={"done": True})
    assert done.status_code == 200 and done.json()["follow_up_done"] is True
    timeline = client.get(f"/api/contacts/{contact['id']}").json()["timeline"]
    assert timeline[0]["follow_up_done"] is True

    undone = client.patch(f"/api/activities/{activity['id']}/follow-up", json={"done": False})
    assert undone.json()["follow_up_done"] is False


def test_stage_change_activities_cannot_be_created_edited_or_deleted(client, make):
    _, _contact, deal = make.world()
    refused = client.post(
        "/api/activities",
        json={
            "type": "stage_change",
            "description": "x",
            "occurred_at": "2026-12-08T10:00:00",
            "deal_id": deal["id"],
        },
    )
    assert refused.status_code == 422
    assert "type" in refused.json()["errors"]

    client.patch(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "qualified", "before_id": None, "after_id": None},
    )
    entry = client.get(f"/api/deals/{deal['id']}").json()["timeline"][0]
    body = {
        "type": "note",
        "description": "edited",
        "occurred_at": "2026-12-08T10:00:00",
        "deal_id": deal["id"],
    }
    assert client.put(f"/api/activities/{entry['id']}", json=body).status_code == 400
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 400
    assert (
        client.get(f"/api/deals/{deal['id']}").json()["timeline"][0]["description"]
        == "Moved from New to Qualified"
    )
