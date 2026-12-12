import { describe, expect, it } from "vitest";
import { MESSAGES } from "@/shared/lib/messages";
import { schemaErrors } from "@/shared/lib/validation";
import { activitySchema, toActivityBody } from "./schema";

const valid = {
  type: "call",
  description: "Intro call",
  occurred_at: "2026-12-09T14:30",
  contact_id: "4",
  deal_id: "",
  follow_up_date: "",
};

describe("activity schema", () => {
  it("gives the backend's message for each missing field", () => {
    const empty = {
      type: "",
      description: "",
      occurred_at: "",
      contact_id: "4",
      deal_id: "",
      follow_up_date: "",
    };
    expect(schemaErrors(activitySchema, empty)).toEqual({
      type: MESSAGES.type,
      description: MESSAGES.description,
      occurred_at: MESSAGES.occurred_at,
    });
  });

  it("needs a contact or a deal", () => {
    expect(schemaErrors(activitySchema, { ...valid, contact_id: "" })).toEqual({
      contact_id: MESSAGES.contact_or_deal,
    });
    expect(schemaErrors(activitySchema, { ...valid, contact_id: "", deal_id: "9" })).toEqual({});
  });

  it("builds the API body with seconds and nulls", () => {
    expect(toActivityBody({ ...valid, follow_up_date: "2026-12-12" })).toEqual({
      type: "call",
      description: "Intro call",
      occurred_at: "2026-12-09T14:30:00",
      contact_id: 4,
      deal_id: null,
      follow_up_date: "2026-12-12",
    });
  });
});
