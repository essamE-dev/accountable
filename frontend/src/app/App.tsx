import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, type RouteObject, createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { SignInGate } from "@/features/accounts/SignInGate";
import { UserMenu } from "@/features/accounts/UserMenu";
import { SessionProvider, createSession, useSession } from "@/features/accounts/session";
import { SearchBar } from "@/features/search/SearchBar";
import { TopBar } from "@/shared/layout/TopBar";
import { Sidebar } from "@/shared/layout/Sidebar";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { OrganizationsPage } from "@/features/organizations/OrganizationsPage";
import { OrganizationPage } from "@/features/organizations/OrganizationPage";
import { ContactPage } from "@/features/contacts/ContactPage";
import { DealPage } from "@/features/deals/DealPage";
import { ContactsPage } from "@/features/contacts/ContactsPage";
import { DealsPage } from "@/features/deals/DealsPage";
import { PipelinePage } from "@/features/pipeline/PipelinePage";
import { NotFoundPage } from "./NotFoundPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 0, refetchOnWindowFocus: false, retry: false } },
});

const session = createSession(() => queryClient.clear());

function Frame() {
  const { local } = useSession();
  return (
    <div className="shell">
      <Sidebar local={local} />
      <div className="content">
        <TopBar search={<SearchBar />} menu={<UserMenu />} />
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Layout() {
  return (
    <SignInGate>
      <Frame />
    </SignInGate>
  );
}

/** The app's pages. Exported so tests can render them in a memory router. */
export const routes: RouteObject[] = [
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: DashboardPage },
      { path: "organizations", Component: OrganizationsPage },
      { path: "organizations/:id", Component: OrganizationPage },
      { path: "contacts", Component: ContactsPage },
      { path: "contacts/:id", Component: ContactPage },
      { path: "deals", Component: DealsPage },
      { path: "deals/:id", Component: DealPage },
      { path: "pipeline", Component: PipelinePage },
      { path: "*", Component: NotFoundPage },
    ],
  },
];

const router = createBrowserRouter(routes);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider session={session}>
        <RouterProvider router={router} />
      </SessionProvider>
    </QueryClientProvider>
  );
}
