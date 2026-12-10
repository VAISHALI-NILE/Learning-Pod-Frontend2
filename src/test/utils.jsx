import { vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "../components/ui/Toast";

export function renderWithProviders(ui, { route = "/" } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

export function mockFetch(handler) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init = {}) => {
    const { status = 200, body = {} } = (await handler(String(url), init)) || {};
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  });
}
