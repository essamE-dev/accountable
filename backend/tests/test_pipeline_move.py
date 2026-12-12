def move(client, deal_id, stage, before_id=None, after_id=None):
    response = client.patch(
        f"/api/deals/{deal_id}/move",
        json={"stage": stage, "before_id": before_id, "after_id": after_id},
    )
    assert response.status_code == 200, response.text
    return response.json()


def column(client, stage):
    deals = [d for d in client.get("/api/deals").json() if d["stage"] == stage]
    return [d["name"] for d in sorted(deals, key=lambda d: d["position"])]


def stage_changes(client, deal_id):
    return [
        e
        for e in client.get(f"/api/deals/{deal_id}").json()["timeline"]
        if e["type"] == "stage_change"
    ]


def setup_columns(make):
    org = make.org()
    contact = make.contact(org["id"])
    made = {}
    # Each new deal goes to the top, so make them bottom-up.
    for name, stage in [
        ("N3", "new"),
        ("N2", "new"),
        ("N1", "new"),
        ("P2", "proposal"),
        ("P1", "proposal"),
    ]:
        made[name] = make.deal(org["id"], contact["id"], name=name, stage=stage)
    return made


def test_new_deal_goes_to_the_top_of_its_column(client, make):
    setup_columns(make)
    assert column(client, "new") == ["N1", "N2", "N3"]
    assert column(client, "proposal") == ["P1", "P2"]


def test_moving_to_another_column_changes_stage_probability_and_place(client, make):
    deals = setup_columns(make)
    moved = move(
        client,
        deals["N2"]["id"],
        "proposal",
        before_id=deals["P1"]["id"],
        after_id=deals["P2"]["id"],
    )
    assert moved["stage"] == "proposal"
    assert moved["probability"] == 50
    assert column(client, "proposal") == ["P1", "N2", "P2"]
    assert column(client, "new") == ["N1", "N3"]
    changes = stage_changes(client, deals["N2"]["id"])
    assert [c["description"] for c in changes] == ["Moved from New to Proposal"]


def test_moving_within_a_column_changes_only_position(client, make):
    deals = setup_columns(make)
    client.put(f"/api/deals/{deals['N1']['id']}", json={**deals["N1"], "probability": 15})
    moved = move(
        client, deals["N1"]["id"], "new", before_id=deals["N2"]["id"], after_id=deals["N3"]["id"]
    )
    assert column(client, "new") == ["N2", "N1", "N3"]
    assert moved["probability"] == 15
    assert stage_changes(client, deals["N1"]["id"]) == []


def test_moving_to_top_bottom_and_an_empty_column(client, make):
    deals = setup_columns(make)
    move(client, deals["N3"]["id"], "new", before_id=None, after_id=deals["N1"]["id"])
    assert column(client, "new") == ["N3", "N1", "N2"]
    move(client, deals["N3"]["id"], "new", before_id=deals["N2"]["id"], after_id=None)
    assert column(client, "new") == ["N1", "N2", "N3"]
    move(client, deals["N2"]["id"], "negotiation")
    assert column(client, "negotiation") == ["N2"]
    assert column(client, "new") == ["N1", "N3"]


def test_moving_to_won_applies_100_percent_and_close_date_rule(client, make):
    org, contact, _ = make.world()
    future = make.deal(
        org["id"], contact["id"], name="Future", stage="negotiation", close_date="2027-03-01"
    )
    past = make.deal(
        org["id"], contact["id"], name="Past", stage="negotiation", close_date="2026-12-01"
    )
    won_future = move(client, future["id"], "won")
    won_past = move(client, past["id"], "won")
    assert won_future["probability"] == 100 and won_future["close_date"] == "2026-12-09"
    assert won_past["close_date"] == "2026-12-01"
    assert won_future["is_late"] is False and won_past["is_late"] is False


def test_changing_stage_through_put_puts_deal_at_top_of_new_column(client, make):
    deals = setup_columns(make)
    body = {**deals["N3"], "stage": "proposal"}
    updated = client.put(f"/api/deals/{deals['N3']['id']}", json=body).json()
    assert updated["probability"] == 50
    assert column(client, "proposal") == ["N3", "P1", "P2"]
    assert len(stage_changes(client, deals["N3"]["id"])) == 1


def test_put_that_keeps_the_stage_leaves_position_alone(client, make):
    deals = setup_columns(make)
    client.put(f"/api/deals/{deals['N3']['id']}", json={**deals["N3"], "name": "N3 renamed"})
    assert column(client, "new") == ["N1", "N2", "N3 renamed"]
    assert stage_changes(client, deals["N3"]["id"]) == []


def test_sixty_drops_in_the_same_gap_keep_their_order(client, make):
    org, contact, _ = make.world()
    bottom = make.deal(org["id"], contact["id"], name="B", stage="qualified")
    top = make.deal(org["id"], contact["id"], name="A", stage="qualified")
    expected = ["A", "B"]
    for i in range(60):
        dropped = make.deal(org["id"], contact["id"], name=f"d{i}", stage="new")
        below = next(d for d in client.get("/api/deals").json() if d["name"] == expected[1])
        move(client, dropped["id"], "qualified", before_id=top["id"], after_id=below["id"])
        expected.insert(1, f"d{i}")
    assert column(client, "qualified") == expected
    assert bottom["id"] != top["id"]


def test_put_keeps_a_typed_probability_when_the_stage_changes(client, make):
    org, contact, _ = make.world()
    deal = make.deal(org["id"], contact["id"], stage="qualified")
    body = {**deal, "stage": "proposal", "probability": 25, "probability_typed": True}
    updated = client.put(f"/api/deals/{deal['id']}", json=body).json()
    assert updated["stage"] == "proposal" and updated["probability"] == 25
