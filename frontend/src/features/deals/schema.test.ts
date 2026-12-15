import { describe, expect, it } from "vitest";
import { MESSAGES } from "@/shared/lib/messages";
import { schemaErrors } from "@/shared/lib/validation";
import { dealSchema, emptyDeal, toDealBody } from "./schema";

const valid = {
  name: "Licence",
  organization_id: "1",
  contact_id: "2",
  stage: "proposal",
  value: "12500.50",
  probability: "50",
  close_date: "2027-01-31",
};

describe("deal schema", () => {
  it("gives the backend's message for each missing field", () => {
    expect(schemaErrors(dealSchema, { ...emptyDeal, stage: "", probability: "" })).toEqual({
      name: MESSAGES.name,
      organization_id: MESSAGES.organization_id,
      contact_id: MESSAGES.contact_id,
      stage: MESSAGES.stage,
      value: MESSAGES.value,
      close_date: MESSAGES.close_date,
    });
  });

  it.each(["-1", "abc", "1000000000.01", "1e30"])("refuses the value %s", (value) => {
    expect(schemaErrors(dealSchema, { ...valid, value })).toEqual({ value: MESSAGES.value });
  });

  it.each(["-1", "101", "12.5", "x"])("refuses the probability %s", (probability) => {
    expect(schemaErrors(dealSchema, { ...valid, probability })).toEqual({
      probability: MESSAGES.probability,
    });
  });

  it("accepts a value with a pound sign and commas, and builds the API body", () => {
    const values = { ...valid, value: "£12,500.50" };
    expect(schemaErrors(dealSchema, values)).toEqual({});
    expect(toDealBody(values)).toEqual({
      name: "Licence",
      organization_id: 1,
      contact_id: 2,
      stage: "proposal",
      value: 12500.5,
      probability: 50,
      probability_typed: false,
      close_date: "2027-01-31",
    });
  });

  it("refuses a value in another currency", () => {
    expect(schemaErrors(dealSchema, { ...valid, value: "$12,500" }).value).toBe(MESSAGES.value);
  });
});
