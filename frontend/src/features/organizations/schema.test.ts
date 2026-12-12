import { describe, expect, it } from "vitest";
import { MESSAGES } from "@/shared/lib/messages";
import { schemaErrors } from "@/shared/lib/validation";
import { emptyOrganization, organizationSchema, toOrganizationBody } from "./schema";

const valid = { ...emptyOrganization, name: "Acme Ltd" };

describe("organization schema", () => {
  it("needs a name, same message as the backend", () => {
    expect(schemaErrors(organizationSchema, emptyOrganization)).toEqual({ name: MESSAGES.name });
    expect(schemaErrors(organizationSchema, { ...valid, name: "   " })).toEqual({
      name: MESSAGES.name,
    });
  });

  it.each(["not a site", "ftp://acme.com", "acme", "https://"])(
    "refuses the website %s",
    (website) => {
      expect(schemaErrors(organizationSchema, { ...valid, website })).toEqual({
        website: MESSAGES.website,
      });
    },
  );

  it.each(["acme.com", "https://acme.com", "http://bolt.io/about", ""])(
    "accepts the website '%s'",
    (website) => {
      expect(schemaErrors(organizationSchema, { ...valid, website })).toEqual({});
    },
  );

  it("turns blank optional fields into null for the API", () => {
    expect(
      toOrganizationBody({ name: " Acme ", website: " ", industry: "Retail", notes: "" }),
    ).toEqual({
      name: "Acme",
      website: null,
      industry: "Retail",
      notes: null,
    });
  });
});
