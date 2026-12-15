import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { contactPage, fakeApi, lists, renderApp, sample, sent } from "@/test/app";

afterEach(() => vi.unstubAllGlobals());

const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);

describe("ContactsPage", () => {
  it("filters contacts by status, with a count on each chip", async () => {
    fakeApi(lists);
    renderApp("/contacts");
    await screen.findByRole("cell", { name: "Dana Whitfield" });
    expect(names()).toEqual(["Dana Whitfield", "Sam Okafor", "Priya Raman"]);
    const customers = screen.getByRole("button", { name: "Customers 1" });
    await userEvent.click(customers);
    expect(customers).toHaveAttribute("aria-pressed", "true");
    expect(names()).toEqual(["Sam Okafor"]);
    await userEvent.click(screen.getByRole("button", { name: "All 3" }));
    expect(names()).toHaveLength(3);
  });

  it("marks a contact with no organization", async () => {
    fakeApi(lists);
    renderApp("/contacts");
    const row = await screen.findByRole("row", { name: /Priya Raman/ });
    expect(row).toHaveTextContent("No organization");
  });

  it("adds a contact", async () => {
    const api = fakeApi({ ...lists, "POST /contacts": sample.contacts[0] });
    renderApp("/contacts");
    await userEvent.click(await screen.findByRole("button", { name: "Add contact" }));
    const drawer = screen.getByRole("dialog", { name: "Add contact" });
    await userEvent.type(await within(drawer).findByLabelText("Name"), "Lee Chan");
    await userEvent.type(within(drawer).getByLabelText("Email"), "lee@bolt.io");
    await userEvent.selectOptions(within(drawer).getByLabelText("Organization"), "Bolt Inc");
    await userEvent.selectOptions(within(drawer).getByLabelText("Status"), "Lead");
    await userEvent.click(within(drawer).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent(api, "POST")[0]).toEqual({
      route: "POST /contacts",
      body: expect.objectContaining({ name: "Lee Chan", email: "lee@bolt.io", organization_id: 2 }),
    });
  });

  it("edits and deletes contacts from their rows", async () => {
    const api = fakeApi({
      ...lists,
      "GET /contacts/3/delete-impact": { deals: 0, activities_deleted: 0, activities_kept: 0 },
      "DELETE /contacts/3": undefined,
    });
    renderApp("/contacts");
    await userEvent.click(await screen.findByRole("button", { name: "Edit Priya Raman" }));
    expect(await screen.findByLabelText("Name")).toHaveValue("Priya Raman");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete Priya Raman" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Nothing else is linked to this contact.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete contact" }));
    await waitFor(() => expect(sent(api, "DELETE")).toHaveLength(1));
  });

  it("says when the list can't load", async () => {
    fakeApi({ "GET /contacts": new Response(null, { status: 500 }) });
    renderApp("/contacts");
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });
});

describe("ContactPage", () => {
  it("shows the details, deals and timeline", async () => {
    fakeApi({ ...lists, "GET /contacts/1": contactPage });
    renderApp("/contacts/1");
    expect(await screen.findByRole("heading", { name: "Dana Whitfield" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Acme Ltd" })).toHaveAttribute(
      "href",
      "/organizations/1",
    );
    expect(screen.getByRole("link", { name: "dana@example.com" })).toHaveAttribute(
      "href",
      "mailto:dana@example.com",
    );
    expect(screen.getByText("+44 20 7946 0000")).toBeInTheDocument();
    expect(screen.getByText("Called about pricing")).toBeInTheDocument();
  });

  it("marks a contact with no organization", async () => {
    fakeApi({ "GET /contacts/3": { ...sample.contacts[2], deals: [], timeline: [] } });
    renderApp("/contacts/3");
    expect(await screen.findByRole("heading", { name: "Priya Raman" })).toBeInTheDocument();
    expect(screen.getByText("No organization")).toBeInTheDocument();
  });

  it("logs an activity on the contact", async () => {
    const api = fakeApi({ ...lists, "GET /contacts/1": contactPage, "POST /activities": {} });
    renderApp("/contacts/1");
    await userEvent.click(await screen.findByRole("button", { name: "Log activity" }));
    const drawer = screen.getByRole("dialog", { name: "Log activity" });
    const description = await within(drawer).findByLabelText("Description");
    expect(description).toHaveFocus();
    expect(within(drawer).getByLabelText("Contact")).toHaveValue("1");
    await userEvent.type(description, "Lunch meeting");
    await userEvent.click(within(drawer).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent(api, "POST")[0]).toEqual({
      route: "POST /activities",
      body: expect.objectContaining({ description: "Lunch meeting", contact_id: 1 }),
    });
  });

  it("edits and deletes an activity on the timeline", async () => {
    const api = fakeApi({
      ...lists,
      "GET /contacts/1": contactPage,
      "PUT /activities/10": {},
      "DELETE /activities/10": undefined,
    });
    renderApp("/contacts/1");
    await userEvent.click(await screen.findByRole("button", { name: "Edit activity" }));
    const drawer = screen.getByRole("dialog", { name: "Edit activity" });
    expect(await within(drawer).findByLabelText("Description")).toHaveValue("Called about pricing");
    await userEvent.click(within(drawer).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent(api, "PUT")).toHaveLength(1));
    await userEvent.click(screen.getByRole("button", { name: "Delete activity" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Delete this activity? This can't be undone.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete activity" }));
    await waitFor(() => expect(sent(api, "DELETE")).toHaveLength(1));
  });

  it("ticks a follow-up done, and puts it back when the save fails", async () => {
    let fail = false;
    const api = fakeApi({
      ...lists,
      "GET /contacts/1": contactPage,
      "PATCH /activities/10/follow-up": () =>
        fail ? new Response(null, { status: 500 }) : { ok: true },
    });
    renderApp("/contacts/1");
    const tick = await screen.findByRole("checkbox", { name: /Done: follow up/ });
    await userEvent.click(tick);
    await waitFor(() => expect(sent(api, "PATCH")).toHaveLength(1));
    expect(sent(api, "PATCH")[0].body).toEqual({ done: true });
    fail = true;
    await userEvent.click(tick);
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
    expect(tick).not.toBeChecked();
  });

  it("goes back to the list after a delete", async () => {
    fakeApi({
      ...lists,
      "GET /contacts/1": contactPage,
      "GET /contacts/1/delete-impact": { deals: 1, activities_deleted: 2, activities_kept: 1 },
      "DELETE /contacts/1": undefined,
    });
    const router = renderApp("/contacts/1");
    await userEvent.click(await screen.findByRole("button", { name: "Delete contact" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      "Their 1 deal will be kept, with no main contact. 2 activities on this contact will be deleted. 1 activity also on a deal will be kept, without the contact.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete contact" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/contacts"));
  });

  it("edits the contact from its page", async () => {
    fakeApi({ ...lists, "GET /contacts/1": contactPage });
    renderApp("/contacts/1");
    await userEvent.click(await screen.findByRole("button", { name: "Edit contact" }));
    expect(await screen.findByLabelText("Email")).toHaveValue("dana@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ends the details with who added and last changed it", async () => {
    fakeApi({ ...lists, "GET /contacts/1": contactPage });
    renderApp("/contacts/1");
    const details = await screen.findByRole("region", { name: "Details" });
    expect(details).toHaveTextContent(
      /Added by Maya Torres, 1 Dec 2026Last changed by Sam Okafor, 2 Dec 2026, 14:30$/,
    );
  });
});
