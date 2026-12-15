import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { vi } from "vitest";
import { routes } from "@/app/App";
import { type Session, SessionProvider, createSession } from "@/features/accounts/session";
import { connectSignIn } from "@/shared/api/client";
import type {
  ContactPage,
  Dashboard,
  DealPage,
  OrganizationPage,
  Person,
  TimelineEntry,
} from "@/shared/api/types";
import { contact, deal, entry, org } from "./fixtures";

/** A reply, or a function of the request body that returns one. A Response is sent as it is. */
type Reply = unknown;
type Handler = Reply | ((body: unknown) => Reply);

/** Replies keyed by "METHOD /path", the path without its /api prefix. */
export type Routes = Record<string, Handler>;

/** Swaps fetch for a fake backend. Unknown routes get a 404, like the real API. */
export function fakeApi(routes: Routes) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url.replace(/^\/api/, "")}`;
    if (!(key in routes)) return Response.json({ detail: "Not Found" }, { status: 404 });
    const handler = routes[key];
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const reply = await (typeof handler === "function" ? handler(body) : handler);
    if (reply instanceof Response) return reply;
    if (reply === undefined) return new Response(null, { status: 204 });
    return Response.json(reply);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** The requests sent with a method, as "METHOD /path" with their bodies. */
export function sent(fetchMock: ReturnType<typeof fakeApi>, method: string) {
  return fetchMock.mock.calls
    .filter(([, init]) => (init?.method ?? "GET") === method)
    .map(([url, init]) => ({
      route: `${method} ${url.replace(/^\/api/, "")}`,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    }));
}

export const me: Person = {
  id: "sample-maya-torres",
  name: "Maya Torres",
  email: "maya.torres@example.com",
  initials: "MT",
};

/** What signing in needs in local mode. */
export const signInRoutes: Routes = {
  "GET /config": { local: true, email: me.email, password: "sample-password" },
  "POST /local-sign-in": { token: "new-token" },
  "GET /me": me,
};

function renderWith(url: string, makeSession: (clear: () => void) => Session) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const session = makeSession(() => client.clear());
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(
    <QueryClientProvider client={client}>
      <SessionProvider session={session}>
        <RouterProvider router={router} />
      </SessionProvider>
    </QueryClientProvider>,
  );
  return { client, router, session };
}

/** Renders the whole app, sidebar and all, at a URL, with someone already signed in. */
export function renderApp(url: string, signedIn: { person?: Person; local?: boolean } = {}) {
  connectSignIn(null);
  const state = { status: "signed-in", person: me, local: true, ...signedIn } as const;
  return renderWith(url, () => ({
    subscribe: () => () => {},
    getState: () => state,
    start: () => {},
    retry: () => {},
    signIn: async () => {},
    signOut: () => {},
  })).router;
}

/** Renders the whole app as the browser starts it: signed out, unless a token was saved. */
export function renderSignedOut(url: string) {
  connectSignIn(null);
  return renderWith(url, createSession);
}

export const sample = {
  organizations: [
    { ...org(1, "Acme Ltd", "Manufacturing"), website: "https://acme.com", contact_count: 2 },
    org(2, "Bolt Inc", "Software"),
  ],
  contacts: [
    contact(1, "Dana Whitfield", 1, "Acme Ltd"),
    { ...contact(2, "Sam Okafor", 1, "Acme Ltd"), status: "customer" as const },
    contact(3, "Priya Raman", null),
  ],
  deals: [
    deal(1, "Acme renewal"),
    deal(2, "Bolt pilot", {
      organization_id: 2,
      organization_name: "Bolt Inc",
      contact_id: null,
      contact_name: null,
      stage: "new",
      value: 4000,
      probability: 10,
      is_late: true,
    }),
    deal(3, "Old order", { stage: "won", value: 9000, probability: 100 }),
  ],
};

const timeline: TimelineEntry[] = [
  entry(10, { description: "Called about pricing", follow_up_date: "2026-12-20" }),
  entry(11, {
    type: "stage_change",
    description: "Moved from New to Proposal",
    deal_id: 1,
    deal_name: "Acme renewal",
  }),
];

export const organizationPage: OrganizationPage = {
  ...sample.organizations[0],
  notes: "Key account",
  contacts: sample.contacts.slice(0, 2),
  deals: [sample.deals[0]],
  timeline,
};

export const contactPage: ContactPage = {
  ...sample.contacts[0],
  phone: "+44 20 7946 0000",
  deals: [sample.deals[0]],
  timeline,
};

export const dealPage: DealPage = { ...sample.deals[0], timeline };

export const dashboard: Dashboard = {
  tiles: {
    open_value: 16500,
    open_deals: 2,
    late_deals: 1,
    expected_revenue: 6650,
    revenue_won: 9000,
    revenue_won_this_month: 9000,
    deals_won: 1,
    deals_lost: 0,
    win_rate: 100,
  },
  months: [
    { month: "2026-11", label: "Nov", year: 2026, won_value: 0, won_count: 0, lost_count: 0 },
    { month: "2026-12", label: "Dec", year: 2026, won_value: 9000, won_count: 1, lost_count: 0 },
  ],
  pipeline_by_stage: [
    { stage: "new", count: 1, value: 4000, expected_value: 400 },
    { stage: "proposal", count: 1, value: 12500, expected_value: 6250 },
  ],
  funnel: [
    { stage: "new", deals: 3, value: 25500 },
    { stage: "qualified", deals: 2, value: 21500 },
    { stage: "proposal", deals: 2, value: 21500 },
    { stage: "negotiation", deals: 1, value: 9000 },
    { stage: "won", deals: 1, value: 9000 },
  ],
  follow_ups: {
    overdue: [
      entry(20, {
        description: "Send the contract",
        follow_up_date: "2026-12-01",
        deal_id: 1,
        deal_name: "Acme renewal",
      }),
    ],
    upcoming: [entry(21, { description: "Check in", follow_up_date: "2026-12-15" })],
  },
  recent_activity: [
    entry(30, { description: "Sent the quote", deal_id: 1, deal_name: "Acme renewal" }),
  ],
};

/** Every list a page or form drawer loads. */
export const lists: Routes = {
  "GET /organizations": sample.organizations,
  "GET /contacts": sample.contacts,
  "GET /deals": sample.deals,
};
