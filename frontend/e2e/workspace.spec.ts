import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";

async function signIn(page: Page, role = "supervisor") {
  const credentials = JSON.parse(readFileSync(".e2e-credentials.json", "utf8"))[
    role
  ];
  await page.goto("/");
  await page.getByLabel("Email address").fill(credentials.email);
  await page.getByLabel("Password", { exact: true }).fill(credentials.password);
  await page.getByRole("button", { name: "Enter workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "A little clarity. A lot of progress." }),
  ).toBeVisible();
  await expect(
    page.getByText("Conversations", { exact: true }).first(),
  ).toBeVisible();
}

test("order answer, refund approval, private note and customer handoff", async ({
  page,
  context,
}) => {
  await signIn(page);
  const customer = await context.newPage();
  await customer.goto("/chat");
  await customer.getByRole("button", { name: "Track my order" }).click();
  await customer
    .getByRole("button", { name: "Send message", exact: true })
    .click();
  await expect(customer.locator(".customer-chat")).toContainText("in transit");
  await expect(customer.locator(".customer-chat")).toContainText(
    "Order tracking & delivery",
  );
  await customer.getByRole("button", { name: "New conversation" }).click();
  await customer.getByRole("button", { name: "Request a refund" }).click();
  await customer
    .getByRole("button", { name: "Send message", exact: true })
    .click();
  await expect(customer.locator(".customer-chat")).toContainText(
    "Pending Approval",
  );
  await page
    .getByRole("button", { name: "Unified Inbox", exact: false })
    .click();
  const refundRow = page
    .locator(".conversation-row")
    .filter({ hasText: "Maya Chen" })
    .filter({ hasText: "Pending Approval" });
  await expect(refundRow).toBeVisible({ timeout: 10000 });
  await refundRow.click();
  await page
    .getByRole("button", { name: "Internal note", exact: true })
    .click();
  await page
    .getByLabel("Internal note", { exact: true })
    .fill("Private: inspected the synthetic order.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.locator(".messages")).toContainText("Private: inspected");
  await expect(customer.locator(".customer-chat")).not.toContainText(
    "Private: inspected",
  );
  await page
    .getByLabel("Decision reason")
    .fill("Verified synthetic return eligibility and order ownership.");
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.locator(".approval-card")).toContainText("Approved");
  await expect(customer.locator(".customer-chat")).toContainText(
    "no real money moved",
    { timeout: 10000 },
  );
  await expect(customer.locator(".customer-chat")).toContainText(
    "Human Resolved",
  );
  await page.screenshot({
    path: "../docs/screenshots/inbox.png",
    fullPage: true,
  });
  await customer.screenshot({
    path: "../docs/screenshots/customer-chat.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A little clarity. A lot of progress." }),
  ).toBeVisible();
  await page.screenshot({
    path: "../docs/screenshots/overview.png",
    fullPage: true,
  });
});

test("secondary views display working data and evaluation", async ({
  page,
}) => {
  await signIn(page);
  for (const name of [
    "AI Agents",
    "Customer 360",
    "Workflows",
    "Knowledge Base",
    "Routing Rules",
    "Analytics",
    "AI Evaluation",
    "Audit Logs",
    "Settings",
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator("#main")).not.toContainText(
      "The service is unavailable",
    );
    if (name !== "Analytics")
      await expect(
        page.getByRole("heading", { name, exact: true }),
      ).toBeVisible();
    if (name === "AI Evaluation")
      await expect(
        page.getByRole("heading", { name: "Scenario results" }),
      ).toBeVisible();
    if (name === "Knowledge Base")
      await expect(
        page.getByRole("heading", { name: "Order tracking & delivery" }),
      ).toBeVisible();
  }
});

test("overview accessibility, themes and responsive layout", async ({
  page,
}) => {
  await signIn(page);
  const light = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(light.violations).toEqual([]);
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.locator(".page-heading > .button")).toHaveCSS(
    "background-color",
    "rgb(166, 213, 181)",
  );
  const dark = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(dark.violations).toEqual([]);
  await page.getByRole("button", { name: "Use light theme" }).click();
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "../docs/screenshots/mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("button", { name: "Unified Inbox", exact: false })
    .click();
  await expect(
    page.getByRole("heading", { name: "Unified inbox", exact: false }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
});

test("customer chat accessibility and mobile layout", async ({ page }) => {
  await page.goto("/chat");
  await expect(
    page.getByRole("button", { name: "Track my order" }),
  ).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page.setViewportSize({ width: 320, height: 900 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
});
