import { test } from "@playwright/test";

/**
 * Guest checkout up to the payment page. This creates a real (pending, unpaid) order in the
 * database, so it only runs with E2E_CHECKOUT=1, ideally with Paystack TEST keys. Paying is
 * left to a person on Paystack's test page (card 4084 0840 8408 4081).
 */
test.skip(process.env.E2E_CHECKOUT !== "1", "Set E2E_CHECKOUT=1 to run (creates a pending order).");

test("guest checkout reaches the Paystack payment page", async ({ page }) => {
  await page.goto(`/product/${process.env.E2E_PRODUCT ?? "damilola-boubou-brown"}`);
  await page.locator('label:has(input[name="size"]:not([disabled]))').first().click();
  await page.getByRole("button", { name: /add to bag/i }).filter({ visible: true }).first().click();
  await page.goto("/checkout");
  await page.getByLabel("Email").fill("e2e-test@example.com");
  await page.getByLabel("Phone number").fill("08000000000");
  await page.getByLabel("Full name").fill("E2E Test");
  await page.getByLabel("Street address").fill("1 Test Street");
  await page.getByLabel("Town or city").fill("Lagos");
  await page.getByLabel("State").selectOption("Lagos");
  await page.locator('input[name="rate"]').first().check({ force: true });
  await page.getByRole("button", { name: /^pay /i }).click();
  await page.waitForURL(/paystack\.(com|co)/, { timeout: 30_000 });
});
