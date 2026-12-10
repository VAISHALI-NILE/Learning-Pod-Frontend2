import { test, expect } from "@playwright/test";
import { person, signupAPI, loginWithToken, uid } from "./helpers";

test("mobile: bottom navigation, discovery and pod detail without horizontal overflow", async ({ page }) => {
  const owner = await signupAPI(person("Kai"));
  const name = `Mobile Spanish Circle ${uid()}`;
  await owner.api.post("/api/pods", { data: { name, description: "Conversation practice for intermediate learners.", subject: "Languages", join_policy: "open" } });
  const me = await signupAPI(person("Ana"), { interests: ["spanish"] });
  await loginWithToken(page, me.token);
  await page.goto("/dashboard");

  const nav = page.getByRole("navigation", { name: "Primary" }).last();
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "Discover" }).click();
  await page.getByLabel("Search pods").fill(name);
  await page.getByRole("link", { name }).click();
  await page.getByRole("button", { name: "Join pod" }).click();
  await expect(page.getByText(`You joined ${name}.`)).toBeVisible();

  for (const path of ["/dashboard", "/discover", "/schedule", "/people", "/notifications", "/settings"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
  }
});
