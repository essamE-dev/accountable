import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeleteFlow } from "./DeleteFlow";

afterEach(() => vi.unstubAllGlobals());

describe("DeleteFlow", () => {
  it("names the right record and blocks the delete when its counts fail to load", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 500 })));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <DeleteFlow
          request={{ kind: "organization", id: 1, name: "Acme Ltd" }}
          onDone={() => {}}
          onCancel={() => {}}
        />
      </QueryClientProvider>,
    );
    const dialog = await screen.findByRole("alertdialog", { name: "Delete organization" });
    expect(dialog).toHaveTextContent("Delete Acme Ltd?");
    expect(dialog).not.toHaveTextContent("activity");
    expect(dialog).toHaveTextContent("Something went wrong");
    expect(screen.getByRole("button", { name: "Delete organization" })).toBeDisabled();
  });
});
