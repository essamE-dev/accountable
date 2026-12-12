import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, type RouteObject, createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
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

function Layout() {
  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        <Outlet />
      </main>
    </div>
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
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
