import { describe, expect, it, vi } from "vitest";
import { api, ApiError, qs, setUnauthorizedHandler, tokenStore } from "./api";
import { mockFetch } from "../test/utils";

describe("api client", () => {
  it("sends the bearer token and JSON body", async () => {
    tokenStore.set("abc");
    const spy = mockFetch(() => ({ body: { ok: true } }));
    await api.post("/api/x", { a: 1 });
    const [, init] = spy.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer abc");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
  });

  it("raises ApiError with field errors", async () => {
    mockFetch(() => ({ status: 400, body: { message: "Please check", fields: { email: "Bad" } } }));
    await expect(api.post("/api/x", {})).rejects.toMatchObject({ status: 400, message: "Please check", fields: { email: "Bad" } });
  });

  it("calls the unauthorized handler on 401 when signed in", async () => {
    tokenStore.set("expired");
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    mockFetch(() => ({ status: 401, body: { message: "Expired" } }));
    await expect(api.get("/api/me")).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalled();
  });

  it("reports network failures clearly", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api.get("/api/x")).rejects.toMatchObject({ status: 0 });
  });

  it("builds query strings without empty values", () => {
    expect(qs({ q: "a b", subject: "", page: 2, tag: undefined })).toBe("?q=a+b&page=2");
    expect(qs({})).toBe("");
  });
});
