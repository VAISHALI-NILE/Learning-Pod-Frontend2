import { expect, request as pwRequest } from "@playwright/test";

export const API = process.env.E2E_API_URL || "http://127.0.0.1:8000";
let n = 0;
export const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

export function person(first) {
  const id = uid();
  return { first, last: "Tester", email: `${first.toLowerCase()}.${id}@example.com`, password: "studyHard123" };
}

// Sign up through the UI.
export async function signupUI(page, p) {
  await page.goto("/signup");
  await page.getByLabel("First name").fill(p.first);
  await page.getByLabel("Last name").fill(p.last);
  await page.getByLabel("Email").fill(p.email);
  await page.getByLabel("Password", { exact: true }).fill(p.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
}

export async function skipOnboarding(page) {
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

export async function loginUI(page, p) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(p.email);
  await page.getByLabel("Password", { exact: true }).fill(p.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/(dashboard|onboarding)/);
}

// API helpers for seeding data quickly (real backend, no mocks).
export async function apiClient(token) {
  return pwRequest.newContext({ baseURL: API, extraHTTPHeaders: token ? { Authorization: `Bearer ${token}` } : {} });
}

export async function signupAPI(p, profile) {
  const ctx = await apiClient();
  const res = await ctx.post("/api/auth/signup", { data: { first_name: p.first, last_name: p.last, email: p.email, password: p.password } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  const authed = await apiClient(body.token);
  if (profile) await authed.patch("/api/users/me", { data: { onboarded: true, ...profile } });
  return { token: body.token, user: body.user, api: authed };
}

export async function loginWithToken(page, token) {
  await page.goto("/");
  await page.evaluate((t) => localStorage.setItem("lp_token", t), token);
}

export function localInput(date) {
  const pad = (x) => String(x).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
