import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  contactPage,
  dashboard,
  dealPage,
  fakeApi,
  lists,
  organizationPage,
  renderApp,
} from "@/test/app";

afterEach(() => vi.unstubAllGlobals());

describe("TopBar (UI-24)", () => {
  it.each([
    "/",
    "/organizations",
    "/organizations/1",
    "/contacts",
    "/contacts/1",
    "/deals",
    "/deals/1",
    "/pipeline",
    "/nowhere",
  ])("is above the page title, with the search box and your menu, at %s", async (url) => {
    fakeApi({
      ...lists,
      "GET /dashboard": dashboard,
      "GET /organizations/1": organizationPage,
      "GET /contacts/1": contactPage,
      "GET /deals/1": dealPage,
    });
    renderApp(url);
    const title = await screen.findByRole("heading", { level: 1 });
    const bar = screen.getByRole("banner");
    expect(bar).toContainElement(screen.getByRole("combobox", { name: /^Search organizations/ }));
    expect(bar).toContainElement(screen.getByRole("button", { name: /^Your menu/ }));
    expect(bar.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
