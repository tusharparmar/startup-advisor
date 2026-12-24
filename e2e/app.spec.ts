import { readdir, readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "a-long-test-password";
const run = Date.now().toString(36);
const founder = `asha-${run}@example.test`;
const teammate = `ravi-${run}@example.test`;
const startup = `Chai Labs ${run}`;
const slug = `chai-labs-${run}`;

async function emailLink(to: string, subject: RegExp): Promise<string> {
  let link = "";
  await expect
    .poll(async () => {
      for (const file of (await readdir(".mail/e2e").catch(() => [])).sort().reverse()) {
        const mail = JSON.parse(await readFile(`.mail/e2e/${file}`, "utf8"));
        if (mail.to === to && subject.test(mail.subject)) link = mail.text.match(/https?:\/\/\S+/)?.[0] ?? "";
        if (link) return true;
      }
      return false;
    })
    .toBe(true);
  return link;
}

async function createAccount(page: Page, name: string, email: string) {
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("Check your email");
  await page.goto(await emailLink(email, /Confirm/));
}

test("founder sets up a workspace, tracks a goal and invites a teammate", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/sign-up");
  await createAccount(page, "Asha Founder", founder);
  await page.getByLabel("Startup name").fill(startup);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL(new RegExp(`/w/${slug}$`));

  const nav = page.getByRole("navigation", { name: "Main" });

  // Goal with a key result
  await nav.getByRole("link", { name: "Goals" }).click();
  await page.getByLabel("Goal", { exact: true }).fill("Find product-market fit");
  await page.getByRole("button", { name: "Add goal" }).click();
  await page.getByRole("link", { name: "Find product-market fit" }).click();
  await page.getByText("Add a key result", { exact: true }).click();
  await page.getByLabel("Key result", { exact: true }).fill("Paying customers");
  await page.getByLabel("Target").fill("10");
  await page.getByRole("button", { name: "Add key result" }).click();
  await page.getByLabel("New value").fill("4");
  await page.getByRole("button", { name: "Update Paying customers" }).click();
  await expect(page.getByRole("progressbar", { name: "Goal progress" })).toHaveAttribute("aria-valuenow", "40");

  // A server error keeps what was typed
  await page.getByLabel("New value").fill("not a number");
  await page.getByRole("button", { name: "Update Paying customers" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Value" })).toBeVisible();
  await expect(page.getByLabel("New value")).toHaveValue("not a number");

  // Checklist
  await nav.getByRole("link", { name: "What to do" }).click();
  await page.getByRole("button", { name: "Mark done: Talk to potential customers" }).click();
  await expect(page.getByText("1 of 6 done")).toBeVisible();

  // Finance drives runway
  await nav.getByRole("link", { name: "Finance" }).click();
  await page.getByLabel("Amount").first().fill("1,000");
  await page.getByLabel("Category").first().fill("Cloud");
  await page.getByRole("button", { name: "Add entry" }).click();
  await expect(page.getByRole("cell", { name: "Cloud" }).first()).toBeVisible();
  await page.getByLabel("Closing balance").fill("10,000");
  await page.getByRole("button", { name: "Save balance" }).click();
  await expect(page.getByText("10 months")).toBeVisible();

  // Invite a member, who must not see finance
  await nav.getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("Email").fill(teammate);
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText(`${teammate} · member · pending`)).toBeVisible();
  const invite = await emailLink(teammate, /Join Chai Labs/);

  const other = await browser.newContext();
  const ravi = await other.newPage();
  await ravi.goto(invite);
  await ravi.getByRole("link", { name: "Create account" }).click();
  await createAccount(ravi, "Ravi Member", teammate);
  await ravi.getByRole("button", { name: "Accept invitation" }).click();
  await expect(ravi).toHaveURL(new RegExp(`/w/${slug}$`));
  await expect(ravi.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Finance" })).toHaveCount(0);
  await expect(ravi.getByText("Runway")).toHaveCount(0);
  // The status is already sent when the page streams, so check what is shown.
  await ravi.goto(`/w/${slug}/finance`);
  await expect(ravi.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(ravi.getByText("Cash balance")).toHaveCount(0);
  await other.close();

  // Every page renders, and fits a phone screen
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ["", "/goals", "/guidance", "/finance", "/fundraising", "/fundraising/cap-table", "/team", "/legal", "/settings"]) {
    await page.goto(`/w/${slug}${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal scroll on ${path || "/"}`).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});
