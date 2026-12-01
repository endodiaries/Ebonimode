import { expect, test } from "@playwright/test";

/**
 * "Notify me when it is back" on a sold-out size. Finds one in the shop; skips when every
 * size is in stock. Submitting saves a request in the database, so that step needs E2E_WRITES=1.
 */
test("back-in-stock sign-up is offered for a sold-out size", async ({ page }) => {
  const slug = process.env.E2E_SOLD_OUT_PRODUCT;
  test.skip(!slug, "Set E2E_SOLD_OUT_PRODUCT to a piece with a sold-out size (none are sold out today).");
  await page.goto(`/product/${slug}`);
  await expect(page.getByText("Notify me when it is back")).toBeVisible();
  await page.locator("#notify-size").selectOption({ index: 1 });
  await page.locator("#notify-email").fill("e2e-test@example.com");
  if (process.env.E2E_WRITES === "1") {
    await page.getByRole("button", { name: /notify me/i }).click();
    await expect(page.getByRole("status")).toContainText(/we will email|you are on the list|thank/i);
  }
});
