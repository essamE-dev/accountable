import { describe, expect, it } from "vitest";
import { MESSAGES } from "@/shared/lib/messages";
import { schemaErrors } from "@/shared/lib/validation";
import { contactSchema, emptyContact, toContactBody } from "./schema";

const valid = {
  ...emptyContact,
  name: "Dana",
  email: "dana@acme.com",
  organization_id: "3",
  status: "lead",
};

describe("contact schema", () => {
  it("gives the backend's message for each missing field", () => {
    expect(schemaErrors(contactSchema, emptyContact)).toEqual({
      name: MESSAGES.name,
      email: MESSAGES.email,
      organization_id: MESSAGES.organization_id,
      status: MESSAGES.status,
    });
  });

  it("refuses a bad email", () => {
    expect(schemaErrors(contactSchema, { ...valid, email: "dana-at-acme" })).toEqual({
      email: MESSAGES.email,
    });
  });

  it("accepts a full contact and builds the API body", () => {
    expect(schemaErrors(contactSchema, valid)).toEqual({});
    expect(toContactBody({ ...valid, phone: "555 0100" })).toEqual({
      name: "Dana",
      email: "dana@acme.com",
      phone: "555 0100",
      job_title: null,
      organization_id: 3,
      status: "lead",
    });
  });
});
