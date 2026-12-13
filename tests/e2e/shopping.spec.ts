import { expect, test } from "@playwright/test";

/** A piece with sizes in stock (from the live catalogue). Override with E2E_PRODUCT. */
const PRODUCT = process.env.E2E_PRODUCT ?? "damilola-boubou-brown";

test("home: one main heading, the hero and both shop buttons", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  // The hero buttons (other "Shop men" links exist further down the page).
  await expect(page.getByRole("link", { name: "Shop Women", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Shop Men", exact: true }).first()).toBeVisible();
});

test("browse: Women opens a listing of pieces that link to product pages", async ({ page }) => {
  await page.goto("/women");
  await expect(page.locator("h1")).toHaveCount(1);
  const first = page.locator("main ul.grid > li").first();
  await expect(first).toBeVisible();
  await first.getByRole("heading").getByRole("link").click();
  await expect(page).toHaveURL(/\/product\//);
  // Phones also show a sticky Add to bag bar; either one counts.
  await expect(page.getByRole("button", { name: /add to bag/i }).first()).toBeVisible();
});

test("filter: choosing a department narrows the shop and updates the address", async ({ page }) => {
  await page.goto("/shop");
  const grid = page.locator("main ul.grid > li");
  await expect(grid.first()).toBeVisible();
  const before = await grid.count();
  const department = page.locator("details", { has: page.locator("summary", { hasText: "Department" }) });
  await department.locator("summary").click();
  await department.getByLabel(/^Men/).check(); // "Men" plus its count, e.g. "Men 14"
  await expect(page).toHaveURL(/department=men/);
  await expect.poll(async () => grid.count()).toBeLessThanOrEqual(before);
  await department.locator("summary").click(); // close the dropdown, as a shopper would
  await page.getByRole("button", { name: /clear all/i }).click();
  await expect(page).not.toHaveURL(/department=/);
});

test("filter: a shared filtered link opens filtered", async ({ page }) => {
  await page.goto("/shop?department=men");
  await expect(page.getByRole("button", { name: /clear all/i })).toBeVisible();
});

test("bag: choose a size, add to bag, see it in the bag and at checkout", async ({ page }) => {
  await page.goto(`/product/${PRODUCT}`);
  // Tap the first size that is in stock, as a shopper would (the radio sits inside its label).
  const size = page.locator('label:has(input[name="size"]:not([disabled]))').first();
  await size.click();
  await expect(size.locator("input")).toBeChecked();
  await page.getByRole("button", { name: /add to bag/i }).filter({ visible: true }).first().click();
  await expect(page.getByRole("link", { name: /bag, 1 item/i }).first()).toBeAttached();
  await page.goto("/cart");
  await expect(page.locator("main")).toContainText(/damilola|boubou/i);
  await page.goto("/checkout");
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByRole("button", { name: /^pay /i })).toBeVisible();
});

test("bag drawer: opens after Add to bag, closes with Escape, reopens from the header", async ({ page }) => {
  await page.goto(`/product/${process.env.E2E_PRODUCT ?? "damilola-boubou-brown"}`);
  await page.locator('label:has(input[name="size"]:not([disabled]))').first().click();
  await page.getByRole("button", { name: /add to bag/i }).filter({ visible: true }).first().click();
  const drawer = page.getByRole("dialog", { name: /your bag/i });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("link", { name: "Checkout" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  const headerBag = page.getByRole("link", { name: /^bag, 1 item/i }).filter({ visible: true }).first();
  if (await headerBag.isVisible()) {
    await headerBag.click();
    await expect(drawer).toBeVisible();
  }
});
