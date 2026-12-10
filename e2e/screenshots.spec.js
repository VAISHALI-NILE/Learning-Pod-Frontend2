// Captures screenshots of the major pages with realistic data created through the real API.
import { test, expect } from "@playwright/test";
import { person, signupAPI, loginWithToken, uid } from "./helpers";

const OUT = process.env.SCREENSHOT_DIR || "screenshots";
const sizes = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

async function shoot(page, name, { full = true } = {}) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  for (const [label, size] of Object.entries(sizes)) {
    await page.setViewportSize(size);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${OUT}/${label}/${name}.png`, fullPage: full });
  }
  await page.setViewportSize(sizes.desktop);
}

test("capture screenshots of major pages", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const s = uid();

  // Public pages
  await page.goto("/");
  await shoot(page, "01-landing");
  await page.goto("/signup");
  await shoot(page, "02-signup", { full: false });
  await page.goto("/login");
  await shoot(page, "03-login", { full: false });

  // Seed a small, realistic community
  const owner = await signupAPI(person("Aisha"), { interests: ["linear algebra", "statistics"], academic_level: "undergraduate", institution: "Northfield University", bio: "Maths student who likes explaining things on whiteboards." });
  const others = [];
  for (const [first, interests] of [["Ben", ["calculus"]], ["Chloe", ["statistics", "data science"]], ["Diego", ["linear algebra"]], ["Emma", ["organic chemistry"]]]) {
    others.push(await signupAPI(person(first), { interests, academic_level: "undergraduate", bio: `${first} studies ${interests[0]}.` }));
  }
  const mk = async (who, data) => (await (await who.api.post("/api/pods", { data })).json()).pod;
  const la = await mk(owner, { name: `Linear Algebra Night Owls`, description: "Weekly problem sets and midterm prep for MATH 201. We work through the hardest questions together and explain our reasoning.", subject: "Mathematics", tags: ["linear algebra", "exam prep"], goals: ["Finish problem sets 1 to 6 before the midterm", "Everyone can explain eigenvectors in their own words"], max_members: 8, join_policy: "approval", schedule: "Tue & Thu, 7pm" });
  await mk(others[1], { name: "Stats for Social Science", description: "Regression, hypothesis testing and R practice for PSY 230.", subject: "Mathematics", tags: ["statistics", "r"], max_members: 12, join_policy: "open", schedule: "Mondays 5pm" });
  await mk(others[3], { name: "Orgo Mechanism Lab", description: "Arrow-pushing drills and past papers for CHEM 210.", subject: "Chemistry", tags: ["organic chemistry"], max_members: 6, join_policy: "open", schedule: "Weekends" });
  await mk(others[0], { name: `Calculus II Survival ${s}`, description: "Series, integrals and the occasional pep talk.", subject: "Mathematics", tags: ["calculus"], max_members: 10, join_policy: "open" });
  for (const o of [others[0], others[2]]) {
    await o.api.post(`/api/pods/${la.id}/requests`, { data: { message: "I'm in MATH 201 too, would love to join!" } });
  }
  const reqs = await (await owner.api.get(`/api/pods/${la.id}/requests`)).json();
  await owner.api.post(`/api/pods/${la.id}/requests/${reqs.items[0].id}/approve`);
  await others[3].api.post(`/api/pods/${la.id}/requests`, { data: { message: "Brushing up for a quantum chem course." } });

  const day = (d, h, m = 0) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0); return x.toISOString(); };
  const live = await (await owner.api.post(`/api/pods/${la.id}/sessions`, { data: { title: "Eigenvalues review", topic: "Chapter 5", starts_at: new Date(Date.now() + 2 * 60000).toISOString(), duration_minutes: 90, location: "Library room 2B", description: "Bring problem set 4. We'll split into pairs for 30 minutes, then regroup." } })).json();
  await owner.api.post(`/api/sessions/${live.session.id}/checkin`, { data: { note: "Reviewed 5.1 to 5.3" } });
  await owner.api.post(`/api/pods/${la.id}/sessions`, { data: { title: "Midterm mock exam", topic: "Chapters 1 to 5", starts_at: day(3, 19), duration_minutes: 120, location: "https://meet.example.com/la-mock" } });
  await owner.api.post(`/api/pods/${la.id}/posts`, { data: { body: "Midterm is moved to the 18th. Mock exam on Thursday!", kind: "announcement" } });
  await others[0].api.post(`/api/pods/${la.id}/posts`, { data: { body: "Has anyone got a clean way to explain why similar matrices share eigenvalues?" } });
  await owner.api.post(`/api/pods/${la.id}/resources/link`, { data: { title: "3Blue1Brown: Eigenvectors and eigenvalues", url: "https://www.youtube.com/watch?v=PFDu9oVAE-g", folder: "Videos", note: "The best visual intuition." } });
  await owner.api.post(`/api/pods/${la.id}/resources/link`, { data: { title: "MIT 18.06 problem sets", url: "https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/", folder: "Practice" } });
  await owner.api.post("/api/goals", { data: { title: "Finish problem set 5" } });
  await owner.api.post("/api/goals", { data: { title: "Re-read lecture notes on determinants" } });

  await loginWithToken(page, owner.token);
  await page.goto("/dashboard");
  await expect(page.getByText("Eigenvalues review").first()).toBeVisible();
  await shoot(page, "04-dashboard");
  await page.goto("/discover");
  await expect(page.locator(".pod-card").first()).toBeVisible();
  await shoot(page, "05-discover");
  await page.goto("/pods/new");
  await page.getByLabel("Pod name").fill("Spanish Conversation Circle");
  await page.getByLabel(/What will you study together/).fill("Relaxed speaking practice for intermediate learners.");
  await page.getByLabel("Subject").selectOption("Languages");
  await shoot(page, "06-create-pod");
  await page.goto(`/pods/${la.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await shoot(page, "07-pod-overview");
  await page.goto(`/pods/${la.id}?tab=sessions`);
  await expect(page.locator(".session-card").first()).toBeVisible();
  await shoot(page, "08-pod-sessions");
  await page.goto(`/pods/${la.id}?tab=discussion`);
  await expect(page.locator(".post").first()).toBeVisible();
  await shoot(page, "09-pod-discussion");
  await page.goto(`/pods/${la.id}?tab=resources`);
  await shoot(page, "10-pod-resources");
  await page.goto(`/pods/${la.id}?tab=manage`);
  await expect(page.getByText("Join requests")).toBeVisible();
  await shoot(page, "11-pod-manage");
  await page.goto(`/pods/${la.id}?tab=sessions`);
  await page.getByRole("button", { name: "Schedule session" }).click();
  await shoot(page, "12-schedule-session-dialog", { full: false });
  await page.goto("/schedule");
  await shoot(page, "13-schedule");
  await page.goto("/people");
  await shoot(page, "14-students");
  await page.goto(`/u/${owner.user.id}`);
  await shoot(page, "15-profile");
  await page.goto("/notifications");
  await shoot(page, "16-notifications");
  await page.goto("/settings");
  await shoot(page, "17-settings");

  // New user experience: onboarding and empty dashboard
  const fresh = await signupAPI(person("Noah"));
  const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata" });
  const np = await ctx.newPage();
  await loginWithToken(np, fresh.token);
  await np.goto("/onboarding");
  await shoot(np, "18-onboarding", { full: false });
  await np.goto("/dashboard");
  await expect(np.getByText("You're not in any pods yet")).toBeVisible();
  await shoot(np, "19-empty-dashboard");
  await ctx.close();
});
