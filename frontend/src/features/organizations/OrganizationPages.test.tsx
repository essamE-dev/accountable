import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeApi, lists, organizationPage, renderApp, sample, sent } from "@/test/app";

afterEach(() => vi.unstubAllGlobals());

describe("OrganizationsPage", () => {
  it("lists organizations and opens one", async () => {
    fakeApi({ ...lists, "GET /organizations/1": organizationPage });
    const router = renderApp("/organizations");
    const row = await screen.findByRole("row", { name: /Acme Ltd/ });
    expect(within(row).getByRole("link", { name: "https://acme.com" })).toBeInTheDocument();
    await userEvent.click(within(row).getByRole("cell", { name: "Acme Ltd" }));
    expect(router.state.location.pathname).toBe("/organizations/1");
  });

  it("adds an organization, offering the industries already in use", async () => {
    const api = fakeApi({
      ...lists,
      "POST /organizations": (body: object) => ({ id: 9, ...body }),
    });
    renderApp("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: "Add organization" }));
    const drawer = screen.getByRole("dialog", { name: "Add organization" });
    expect(within(drawer).getByLabelText("Name")).toHaveFocus();
    await userEvent.type(within(drawer).getByLabelText("Name"), "Cog Co");
    await userEvent.click(within(drawer).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent(api, "POST")).toEqual([
      { route: "POST /organizations", body: expect.objectContaining({ name: "Cog Co" }) },
    ]);
  });

  it("edits an organization from its row", async () => {
    const api = fakeApi({ ...lists, "PUT /organizations/2": sample.organizations[1] });
    renderApp("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: "Edit Bolt Inc" }));
    const drawer = screen.getByRole("dialog", { name: "Edit organization" });
    expect(within(drawer).getByLabelText("Name")).toHaveValue("Bolt Inc");
    await userEvent.click(within(drawer).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent(api, "PUT")).toHaveLength(1));
  });

  it("closes the drawer with Escape or by clicking outside it", async () => {
    fakeApi(lists);
    renderApp("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: "Add organization" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add organization" }));
    await userEvent.click(screen.getByRole("dialog").parentElement!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("deletes an organization after saying what happens to its records", async () => {
    const api = fakeApi({
      ...lists,
      "GET /organizations/1/delete-impact": { contacts: 2, deals: 1 },
      "DELETE /organizations/1": undefined,
    });
    renderApp("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: "Delete Acme Ltd" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete organization" });
    expect(dialog).toHaveTextContent("Its 2 contacts and 1 deal will be kept");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete organization" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(sent(api, "DELETE")).toEqual([{ route: "DELETE /organizations/1", body: undefined }]);
  });

  it("says when the list can't load", async () => {
    fakeApi({ "GET /organizations": new Response(null, { status: 500 }) });
    renderApp("/organizations");
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });
});

describe("OrganizationPage", () => {
  it("shows the details, contacts, deals and timeline", async () => {
    fakeApi({ ...lists, "GET /organizations/1": organizationPage });
    renderApp("/organizations/1");
    expect(await screen.findByRole("heading", { name: "Acme Ltd" })).toBeInTheDocument();
    expect(screen.getByText("Key account")).toBeInTheDocument();
    const contacts = screen.getByRole("region", { name: "Contacts" });
    expect(
      within(contacts)
        .getAllByRole("link")
        .map((a) => a.textContent),
    ).toEqual(["Dana Whitfield", "Sam Okafor"]);
    const deals = screen.getByRole("region", { name: "Deals" });
    expect(within(deals).getByRole("link", { name: "Acme renewal" })).toBeInTheDocument();
    expect(screen.getByText("Called about pricing")).toBeInTheDocument();
    // Activities are logged on a contact or deal, not on an organization.
    expect(screen.queryByRole("button", { name: "Log activity" })).not.toBeInTheDocument();
  });

  it("shows empty lists and missing details", async () => {
    fakeApi({
      "GET /organizations/2": {
        ...sample.organizations[1],
        contacts: [],
        deals: [],
        timeline: [],
      },
    });
    renderApp("/organizations/2");
    expect(await screen.findByText("No contacts yet.")).toBeInTheDocument();
    expect(screen.getByText("No deals yet.")).toBeInTheDocument();
    expect(screen.getByText("No activity yet.")).toBeInTheDocument();
    expect(screen.getAllByText("Not given").length).toBeGreaterThan(0);
  });

  it("says when the organization no longer exists", async () => {
    fakeApi({});
    renderApp("/organizations/404");
    expect(await screen.findByText("This record no longer exists.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All organizations" })).toBeInTheDocument();
  });

  it("edits the organization from its page", async () => {
    fakeApi({ ...lists, "GET /organizations/1": organizationPage });
    renderApp("/organizations/1");
    await userEvent.click(await screen.findByRole("button", { name: "Edit organization" }));
    expect(screen.getByRole("dialog", { name: "Edit organization" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("goes back to the list after a delete, and stays put after a cancel", async () => {
    fakeApi({
      ...lists,
      "GET /organizations/1": organizationPage,
      "GET /organizations/1/delete-impact": { contacts: 0, deals: 0 },
      "DELETE /organizations/1": undefined,
    });
    const router = renderApp("/organizations/1");
    await userEvent.click(await screen.findByRole("button", { name: "Delete organization" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("It has no contacts or deals.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(router.state.location.pathname).toBe("/organizations/1");
    await userEvent.click(screen.getByRole("button", { name: "Delete organization" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Delete organization",
      }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe("/organizations"));
  });

  it("ends the details with who added and last changed it", async () => {
    fakeApi({ ...lists, "GET /organizations/1": organizationPage });
    renderApp("/organizations/1");
    const details = await screen.findByRole("region", { name: "Details" });
    expect(details).toHaveTextContent(
      /Added by Maya Torres, 1 Dec 2026Last changed by Sam Okafor, 2 Dec 2026, 14:30$/,
    );
  });
});
