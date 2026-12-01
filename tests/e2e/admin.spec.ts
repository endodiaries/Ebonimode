import { expect, test } from "@playwright/test";

/**
 * Admin adds a product and adjusts its stock. Needs an admin login (E2E_ADMIN_EMAIL and
 * E2E_ADMIN_PASSWORD) and writes to the live database, so it also needs E2E_WRITES=1.
 * The test product is created hidden and named "E2E test piece" so it is easy to delete.
 */
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;
test.skip(!email || !password || process.env.E2E_WRITES !== "1", "Set E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD and E2E_WRITES=1 to run.");
test.use({ viewport: { width: 1280, height: 900 } });

test("admin adds a hidden product and sets its stock", async ({ page }) => {
  await page.goto("/account/sign-in?next=/admin");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  await page.goto("/admin/products/new");
  await page.getByLabel("Name of the piece").fill(`E2E test piece ${Date.now()}`);
  await page.getByLabel("Price (₦)").fill("1000");
  await page.getByRole("button", { name: /create/i }).click();
  await expect(page).toHaveURL(/\/admin\/products\/[0-9a-f-]{36}/);

  await page.getByRole("link", { name: "Change stock" }).click();
  const size = page.locator("form", { has: page.getByText(/^Size /) }).first();
  await size.getByRole("button", { name: /one more of size/i }).click();
  await size.getByRole("button", { name: "Save" }).click();
  await expect(size.getByRole("status")).toContainText(/saved: 1 in stock/i);
});
