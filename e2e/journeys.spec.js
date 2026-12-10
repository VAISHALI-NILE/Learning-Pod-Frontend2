import { test, expect } from "@playwright/test";
import { person, signupUI, loginUI, signupAPI, loginWithToken, uid } from "./helpers";

test("new student signs up, completes onboarding and sees an honest empty dashboard", async ({ page }) => {
  const p = person("Maya");
  await signupUI(page, p);
  await expect(page.getByRole("heading", { name: /Welcome, Maya/ })).toBeVisible();
  const topics = page.getByLabel("Subjects and topics you're interested in");
  await topics.fill("calculus");
  await topics.press("Enter");
  await page.getByRole("button", { name: "+ statistics" }).click();
  await page.getByLabel("Academic level").selectOption("undergraduate");
  await page.getByLabel("School or university").fill("Riverside College");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Short bio").fill("First-year maths student.");
  await page.getByRole("button", { name: "Finish setup" }).click();
  await expect(page).toHaveURL(/\/discover/);

  await page.getByRole("link", { name: "Home" }).first().click();
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Maya/ })).toBeVisible();
  await expect(page.getByText("You're not in any pods yet")).toBeVisible();
  await expect(page.getByText("Nothing scheduled")).toBeVisible();

  // Profile shows saved onboarding data, never the email.
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "My profile" }).click();
  await expect(page.getByRole("heading", { name: "Maya Tester" })).toBeVisible();
  await expect(page.getByText("Riverside College")).toBeVisible();
  await expect(page.getByText("calculus")).toBeVisible();
});

test("auth validation, wrong password, logout and protected routes", async ({ page }) => {
  await page.goto("/signup");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("First name is required")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Use at least 8 characters")).toBeVisible();

  const p = person("Omar");
  await signupAPI(p);
  await page.goto("/login");
  await page.getByLabel("Email").fill(p.email);
  await page.getByLabel("Password", { exact: true }).fill("wrongPass1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();

  await loginUI(page, p);
  await expect(page).toHaveURL(/\/onboarding/); // not onboarded yet
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("owner creates a pod, schedules a session, posts and shares a resource", async ({ page }) => {
  const owner = await signupAPI(person("Priya"), { interests: ["chemistry"] });
  await loginWithToken(page, owner.token);
  await page.goto("/pods/new");
  const name = `Orgo Problem Solvers ${uid()}`;
  await page.getByLabel("Pod name").fill(name);
  await page.getByLabel(/What will you study together/).fill("Reaction mechanisms practice for CHEM 210 every week.");
  await page.getByLabel("Subject").selectOption("Chemistry");
  await page.getByLabel("Usual schedule").fill("Wednesdays 6pm");
  const topics = page.getByLabel("Topics");
  await topics.fill("mechanisms");
  await topics.press("Enter");
  await page.getByLabel(/What should the pod achieve/).fill("Finish all past papers");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByLabel("Preview")).toContainText(name);
  await page.getByRole("button", { name: "Create pod" }).click();

  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByText("Your pod is ready.")).toBeVisible();
  await expect(page.getByText("Finish all past papers")).toBeVisible();

  // Schedule a session (default time is tomorrow 6 PM local).
  await page.getByRole("tab", { name: "Sessions" }).click();
  await page.getByRole("button", { name: "Schedule session" }).click();
  await page.getByLabel("Title").fill("SN1 vs SN2 drills");
  await page.getByLabel("Topic").fill("Substitution reactions");
  await page.getByLabel("Where").fill("Library room 2B");
  await page.getByRole("button", { name: "Schedule session" }).last().click();
  await expect(page.getByText("Session scheduled.")).toBeVisible();
  const card = page.locator(".session-card", { hasText: "SN1 vs SN2 drills" });
  await expect(card).toContainText("Tomorrow, 6:00 PM");
  await expect(card).toContainText("1 going");

  // Discussion with an announcement
  await page.getByRole("tab", { name: "Discussion" }).click();
  await page.getByLabel("Write a post").fill("Bring your mechanism flashcards!");
  await page.getByRole("switch", { name: /Post as announcement/ }).check();
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByLabel("Announcements")).toContainText("Bring your mechanism flashcards!");

  // Share a link resource
  await page.getByRole("tab", { name: "Resources" }).click();
  await page.getByRole("button", { name: "Share resource" }).click();
  await page.getByLabel("Title").fill("Mechanism cheat sheet");
  await page.getByLabel("Link").fill("https://example.com/mechanisms");
  await page.getByLabel("Folder", { exact: true }).fill("Cheat sheets");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByText("Mechanism cheat sheet")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cheat sheets" })).toBeVisible();

  // Upload a file resource
  await page.getByRole("button", { name: "Share resource" }).click();
  await page.getByRole("radio", { name: "File" }).click();
  await page.getByLabel("Title").fill("Week 1 notes");
  await page.locator("#res-file").setInputFiles({ name: "week1.txt", mimeType: "text/plain", buffer: Buffer.from("Nucleophiles attack electrophiles.") });
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByText("week1.txt")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toBe("week1.txt");

  // Dashboard reflects real data
  await page.getByRole("link", { name: "Home" }).first().click();
  await expect(page.getByRole("heading", { name: "SN1 vs SN2 drills" })).toBeVisible();
  await expect(page.getByText("Scheduled “SN1 vs SN2 drills", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name }).first()).toBeVisible();
  await expect(page.getByText(`Created ${name}`)).toBeVisible();
});

test("student discovers a pod, requests to join, owner approves, times show in each viewer's zone", async ({ page, browser }) => {
  const owner = await signupAPI(person("Lena"));
  const name = `Linear Algebra Night Owls ${uid()}`;
  const tag = `eigen${uid()}`;
  const created = await owner.api.post("/api/pods", { data: {
    name, description: "Weekly problem sets and midterm prep for MATH 201.", subject: "Mathematics",
    tags: [tag], max_members: 8, is_public: true, join_policy: "approval", schedule: "Tue & Thu 7pm",
  } });
  const podId = (await created.json()).pod.id;
  const start = new Date(Date.now() + 2 * 86400000);
  start.setUTCHours(13, 30, 0, 0); // 13:30 UTC = 19:00 Kolkata = 08:30/09:30 New York
  await owner.api.post(`/api/pods/${podId}/sessions`, { data: { title: "Eigenvalues review", starts_at: start.toISOString(), duration_minutes: 90 } });

  // Student in New York
  const student = await signupAPI(person("Sam"), { interests: ["linear algebra"] });
  const ny = await browser.newContext({ timezoneId: "America/New_York", locale: "en-US" });
  const sp = await ny.newPage();
  await loginWithToken(sp, student.token);
  await sp.goto("/discover");
  await sp.getByLabel("Search pods").fill(name.slice(0, 18));
  await sp.getByLabel("Subject").selectOption("Mathematics");
  await sp.getByRole("button", { name: `#${tag}` }).click();
  await expect(sp.getByRole("link", { name })).toBeVisible();
  await expect(sp.locator(".pod-card", { hasText: name })).toContainText("1/8");
  await sp.getByRole("link", { name }).click();
  await expect(sp.getByText("You're viewing a preview.")).toBeVisible();
  await expect(sp.getByRole("tab", { name: "Discussion" })).toHaveCount(0);
  await sp.getByRole("button", { name: "Request to join" }).click();
  await sp.getByLabel(/Message to the owner/).fill("I'm in MATH 201 this term!");
  await sp.getByRole("button", { name: "Send request" }).click();
  await expect(sp.getByText("Request pending")).toBeVisible();

  // Owner (Kolkata) sees the request in notifications and approves it from Manage.
  await loginWithToken(page, owner.token);
  await page.goto("/notifications");
  await expect(page.getByText(`Sam asked to join ${name}`)).toBeVisible();
  await page.getByText(`Sam asked to join ${name}`).click();
  await expect(page).toHaveURL(new RegExp(`/pods/${podId}\\?tab=manage`));
  await expect(page.getByText("“I'm in MATH 201 this term!”")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Request approved.")).toBeVisible();
  await page.getByRole("tab", { name: "Sessions" }).click();
  await expect(page.locator(".session-card", { hasText: "Eigenvalues review" })).toContainText("7:00 PM to 8:30 PM");

  // Student now has full access and sees the session in New York time.
  await sp.reload();
  await expect(sp.getByRole("button", { name: "Leave pod" })).toBeVisible();
  await sp.getByRole("tab", { name: "Sessions" }).click();
  const card = sp.locator(".session-card", { hasText: "Eigenvalues review" });
  await expect(card).toContainText(/(8|9):30 AM to (10|11):00 AM/);
  await card.getByRole("button", { name: "I'm going" }).click();
  await expect(card).toContainText("2 going");
  await sp.goto("/schedule");
  await expect(sp.getByText("Eigenvalues review")).toBeVisible();
  await sp.goto("/notifications");
  await expect(sp.getByText(`You're in! Welcome to ${name}`)).toBeVisible();
  await ny.close();
});

test("private pods are hidden from discovery and joined with an invite link", async ({ page, browser }) => {
  const owner = await signupAPI(person("Ines"));
  const name = `Secret Study Club ${uid()}`;
  const res = await owner.api.post("/api/pods", { data: { name, description: "Invite-only group for our lab section.", subject: "Biology", is_public: false } });
  const { pod } = await res.json();

  const guest = await signupAPI(person("Theo"));
  await loginWithToken(page, guest.token);
  await page.goto(`/discover?q=${encodeURIComponent(name)}`);
  await expect(page.getByText("No pods match")).toBeVisible();
  await page.goto(`/pods/${pod.id}`);
  await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();

  // Owner copies the invite link from Manage
  const oc = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const op = await oc.newPage();
  await loginWithToken(op, owner.token);
  await op.goto(`/pods/${pod.id}?tab=manage`);
  const link = await op.locator(".invite-link").innerText();
  expect(link).toContain(`/join/${pod.invite_code}`);
  await oc.close();

  await page.goto(new URL(link).pathname);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Discussion" })).toBeVisible();
});

test("owner invites a student from their profile and the student accepts", async ({ page }) => {
  const owner = await signupAPI(person("Ravi"));
  const name = `Physics Problem Club ${uid()}`;
  await owner.api.post("/api/pods", { data: { name, description: "Mechanics and E&M practice.", subject: "Physics", join_policy: "approval" } });
  const student = await signupAPI(person("Zoe"), { interests: ["physics"], bio: "Loves mechanics" });

  await loginWithToken(page, owner.token);
  await page.goto(`/u/${student.user.id}`);
  await expect(page.getByText("Loves mechanics")).toBeVisible();
  await page.getByRole("button", { name: "Invite to pod" }).click();
  await page.getByLabel("Pod", { exact: true }).selectOption({ label: name });
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByText("Invite sent to Zoe.")).toBeVisible();

  await loginWithToken(page, student.token);
  await page.goto("/dashboard");
  const invites = page.getByLabel("Pod invitations");
  await expect(invites).toContainText(name);
  await invites.getByRole("button", { name: "Join" }).click();
  await expect(page.getByText(`You joined ${name}.`)).toBeVisible();
  await expect(page.getByRole("link", { name }).first()).toBeVisible();
});
