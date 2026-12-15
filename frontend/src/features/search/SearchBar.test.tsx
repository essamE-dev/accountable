import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { contactPage, dashboard, dealPage, fakeApi, lists, renderApp, sent } from "@/test/app";
import type { SearchResults } from "./api";

afterEach(() => vi.unstubAllGlobals());

const none = { total: 0, results: [] };
const results: SearchResults = {
  organizations: { total: 1, results: [{ id: 1, name: "Acme Ltd", detail: "Retail" }] },
  contacts: {
    total: 12,
    results: [1, 2, 3, 4, 5].map((id) => ({ id, name: `Acme person ${id}`, detail: "Acme Ltd" })),
  },
  deals: { total: 1, results: [{ id: 1, name: "Acme renewal", detail: "Acme Ltd, Proposal" }] },
};
const nothing: SearchResults = { organizations: none, contacts: none, deals: none };
const pages = {
  ...lists,
  "GET /dashboard": dashboard,
  "GET /contacts/1": contactPage,
  "GET /deals/1": dealPage,
};

const box = () =>
  screen.getByRole("combobox", { name: "Search organizations, contacts and deals" });
const options = () => screen.queryAllByRole("option");
const highlighted = () => {
  const selected = options().filter((option) => option.getAttribute("aria-selected") === "true");
  expect(selected).toHaveLength(1);
  // What a screen reader hears has to be the one that looks highlighted.
  expect(box()).toHaveAttribute("aria-activedescendant", selected[0].id);
  return selected[0].textContent;
};

async function open(answers: Record<string, unknown> = { "GET /search?q=acme": results }) {
  const fetchMock = fakeApi({ ...pages, ...answers });
  const router = renderApp("/");
  await screen.findByRole("heading", { name: "Dashboard" });
  return { fetchMock, router, user: userEvent.setup({ delay: null }) };
}

async function searchAcme(answers?: Record<string, unknown>) {
  const opened = await open(answers);
  await opened.user.click(box());
  await opened.user.paste("acme");
  await screen.findByRole("listbox");
  return opened;
}

describe("the search box's results (UI-26)", () => {
  it("shows three groups, each result with its detail, and how many more there are", async () => {
    await searchAcme();
    const groups = screen.getAllByRole("group");
    expect(groups.map((group) => within(group).getAllByRole("option").length)).toEqual([1, 5, 1]);
    expect(screen.getByRole("group", { name: "Organizations" })).toHaveTextContent(
      "Acme LtdRetail",
    );
    expect(screen.getByRole("group", { name: "Contacts, 5 of 12" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Deals" })).toHaveTextContent(
      "Acme renewalAcme Ltd, Proposal",
    );
  });

  it("leaves out a group with no matches", async () => {
    await searchAcme({ "GET /search?q=acme": { ...results, contacts: none } });
    expect(screen.getAllByRole("group")).toHaveLength(2);
  });

  it("asks for nothing until there's text, and then from the first character", async () => {
    const { fetchMock, user } = await open({ "GET /search?q=a": results });
    const searches = () =>
      sent(fetchMock, "GET").filter(({ route }) => route.startsWith("GET /search"));
    await user.type(box(), "  ");
    expect(searches()).toEqual([]);
    expect(box()).toHaveAttribute("aria-expanded", "false");
    await user.type(box(), "a");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    expect(box()).toHaveAttribute("aria-expanded", "true");
    expect(searches()).toHaveLength(1);
  });

  it("sends characters that mean something in an address as plain text", async () => {
    const { user } = await open({ "GET /search?q=50%25%20%26%20up": results });
    await user.click(box());
    await user.paste("50% & up");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });
});

describe("using the search box (UI-27)", () => {
  it("moves through all the groups as one list with the arrow keys, and round the ends", async () => {
    const { user } = await searchAcme();
    expect(highlighted()).toBe("Acme LtdRetail");
    await user.keyboard("{ArrowDown}");
    expect(highlighted()).toBe("Acme person 1Acme Ltd");
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(highlighted()).toBe("Acme renewalAcme Ltd, Proposal");
    await user.keyboard("{ArrowDown}");
    expect(highlighted()).toBe("Acme LtdRetail");
  });

  it("opens the highlighted result with Enter, closes and clears", async () => {
    const { router, user } = await searchAcme();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(router.state.location.pathname).toBe("/contacts/1");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(box()).toHaveValue("");
  });

  it("opens a result with a click", async () => {
    const { router, user } = await searchAcme();
    await user.click(screen.getByRole("option", { name: /Acme renewal/ }));
    expect(router.state.location.pathname).toBe("/deals/1");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(box()).toHaveValue("");
  });

  it("closes with Escape and keeps the text, and the down arrow opens it again", async () => {
    const { user } = await searchAcme();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(box()).toHaveValue("acme");
    expect(box()).not.toHaveAttribute("aria-activedescendant");
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    expect(highlighted()).toBe("Acme LtdRetail");
  });

  it("closes with a click outside and keeps the text", async () => {
    const { user } = await searchAcme();
    await user.click(screen.getByRole("heading", { name: "Dashboard" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(box()).toHaveValue("acme");
  });

  it("highlights the first result again when the text changes", async () => {
    const { user } = await searchAcme({
      "GET /search?q=acme": results,
      "GET /search?q=acmes": results,
    });
    await user.keyboard("{ArrowDown}");
    await user.keyboard("s");
    await screen.findByRole("listbox");
    expect(highlighted()).toBe("Acme LtdRetail");
  });
});

describe("when there's nothing to show (UI-28)", () => {
  it("says when nothing matches", async () => {
    const { user } = await open({ "GET /search?q=xyz": nothing });
    await user.click(box());
    await user.paste(" xyz ");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "No organizations, contacts or deals match 'xyz'",
    );
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("says when the search fails, and Enter tries again", async () => {
    let down = true;
    const answer = () => (down ? Response.json({}, { status: 500 }) : results);
    const { user } = await open({ "GET /search?q=acme": answer });
    await user.click(box());
    await user.paste("acme");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Search isn't working right now. Try again.",
      ),
    );
    down = false;
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });

  it("ignores an early search that answers late", async () => {
    let answerLate: (value: unknown) => void = () => {};
    const late = new Promise((resolve) => (answerLate = resolve));
    const wrong = {
      ...nothing,
      deals: { total: 1, results: [{ id: 9, name: "Wrong", detail: "" }] },
    };
    const { user } = await open({ "GET /search?q=a": () => late, "GET /search?q=ac": results });
    await user.type(box(), "ac");
    await screen.findByRole("option", { name: /Acme renewal/ });
    await act(async () => answerLate(wrong));
    expect(screen.queryByRole("option", { name: /Wrong/ })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Acme renewal/ })).toBeInTheDocument();
  });
});
