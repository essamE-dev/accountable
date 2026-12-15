import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dealPage, fakeApi, lists, renderApp, sample, sent } from "@/test/app";

afterEach(() => vi.unstubAllGlobals());

describe("DealsPage", () => {
  it("lists deals with their stage, value and lateness", async () => {
    fakeApi(lists);
    renderApp("/deals");
    const row = await screen.findByRole("row", { name: /Bolt pilot/ });
    expect(row).toHaveTextContent("New");
    expect(row).toHaveTextContent("£4,000");
    expect(row).toHaveTextContent("Late");
    expect(row).toHaveTextContent("No main contact");
  });

  it("sorts deals by stage in pipeline order", async () => {
    fakeApi(lists);
    renderApp("/deals");
    await screen.findByRole("row", { name: /Bolt pilot/ });
    await userEvent.click(screen.getByRole("button", { name: /Stage/ }));
    const first = screen.getAllByRole("row")[1];
    expect(first).toHaveTextContent("Bolt pilot");
  });

  it("adds a deal", async () => {
    const api = fakeApi({ ...lists, "POST /deals": sample.deals[0] });
    renderApp("/deals");
    await userEvent.click(await screen.findByRole("button", { name: "Add deal" }));
    const drawer = screen.getByRole("dialog", { name: "Add deal" });
    await userEvent.type(await within(drawer).findByLabelText("Name"), "Cog upgrade");
    await userEvent.selectOptions(within(drawer).getByLabelText("Organization"), "Acme Ltd");
    await userEvent.selectOptions(within(drawer).getByLabelText("Main contact"), "Dana Whitfield");
    await userEvent.type(within(drawer).getByLabelText("Value (£)"), "5000");
    await userEvent.type(within(drawer).getByLabelText("Close date"), "2027-03-01");
    await userEvent.click(within(drawer).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent(api, "POST")[0]).toEqual({
      route: "POST /deals",
      body: expect.objectContaining({ name: "Cog upgrade", organization_id: 1, value: 5000 }),
    });
  });

  it("edits and deletes deals from their rows", async () => {
    const api = fakeApi({
      ...lists,
      "GET /deals/2/delete-impact": { stage_changes: 2, activities_deleted: 1, activities_kept: 0 },
      "DELETE /deals/2": undefined,
    });
    renderApp("/deals");
    await userEvent.click(await screen.findByRole("button", { name: "Edit Bolt pilot" }));
    expect(await screen.findByLabelText("Name")).toHaveValue("Bolt pilot");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete Bolt pilot" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Its 2 stage changes and 1 activity will be deleted.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete deal" }));
    await waitFor(() => expect(sent(api, "DELETE")).toHaveLength(1));
  });

  it("says when the list can't load", async () => {
    fakeApi({ "GET /deals": new Response(null, { status: 500 }) });
    renderApp("/deals");
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });
});

describe("DealPage", () => {
  it("shows the details and timeline, linking the organization and contact", async () => {
    fakeApi({ ...lists, "GET /deals/1": dealPage });
    renderApp("/deals/1");
    expect(await screen.findByRole("heading", { name: "Acme renewal" })).toBeInTheDocument();
    const details = screen.getByRole("region", { name: "Details" });
    expect(within(details).getByRole("link", { name: "Acme Ltd" })).toHaveAttribute(
      "href",
      "/organizations/1",
    );
    expect(within(details).getByRole("link", { name: "Dana Whitfield" })).toHaveAttribute(
      "href",
      "/contacts/1",
    );
    expect(screen.getByText("Moved from New to Proposal")).toBeInTheDocument();
  });

  it("marks a deal with no organization or contact", async () => {
    fakeApi({
      "GET /deals/2": {
        ...sample.deals[1],
        organization_id: null,
        organization_name: null,
        timeline: [],
      },
    });
    renderApp("/deals/2");
    expect(await screen.findByText("No organization")).toBeInTheDocument();
    expect(screen.getByText("No main contact")).toBeInTheDocument();
  });

  it("says why the page can't load", async () => {
    fakeApi({ "GET /deals/1": new Response(null, { status: 500 }) });
    renderApp("/deals/1");
    expect(await screen.findByText("Something went wrong. Please try again.")).toBeInTheDocument();
  });

  it("edits the deal and logs an activity on it", async () => {
    fakeApi({ ...lists, "GET /deals/1": dealPage });
    renderApp("/deals/1");
    await userEvent.click(await screen.findByRole("button", { name: "Edit deal" }));
    expect(await screen.findByLabelText("Name")).toHaveValue("Acme renewal");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    expect(await screen.findByLabelText("Deal")).toHaveValue("1");
  });

  it("goes back to the list after a delete", async () => {
    fakeApi({
      ...lists,
      "GET /deals/1": dealPage,
      "GET /deals/1/delete-impact": { stage_changes: 0, activities_deleted: 0, activities_kept: 1 },
      "DELETE /deals/1": undefined,
    });
    const router = renderApp("/deals/1");
    await userEvent.click(await screen.findByRole("button", { name: "Delete deal" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      "1 activity also on a contact will be kept, without the deal.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete deal" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/deals"));
  });

  it("ends the details with who added and last changed it", async () => {
    fakeApi({ ...lists, "GET /deals/1": dealPage });
    renderApp("/deals/1");
    const details = await screen.findByRole("region", { name: "Details" });
    expect(details).toHaveTextContent(
      /Added by Maya Torres, 1 Dec 2026Last changed by Sam Okafor, 2 Dec 2026, 14:30$/,
    );
  });
});
