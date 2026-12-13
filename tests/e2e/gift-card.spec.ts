import { expect, test } from "@playwright/test";

/**
 * Gift card balance check and applying a card at checkout (no order is placed).
 * Needs a real, active card: set E2E_GIFT_CARD to its code.
 */
const CODE = process.env.E2E_GIFT_CARD ?? "";
test.skip(!CODE, "Set E2E_GIFT_CARD to an active gift card code to run.");

test("gift card: balance page and checkout", async ({ page }) => {
  await page.goto("/gift-cards");
  await page.getByLabel("Gift card code").fill("EBO-NOPE-NOPE-NOPE");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status")).toContainText(/not valid/i);
  await page.getByLabel("Gift card code").fill(CODE.toLowerCase());
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status")).toContainText(/left on this card/i);

  await page.goto(`/product/${process.env.E2E_PRODUCT ?? "damilola-boubou-brown"}`);
  await page.locator('label:has(input[name="size"]:not([disabled]))').first().click();
  await page.getByRole("button", { name: /add to bag/i }).filter({ visible: true }).first().click();
  await page.goto("/checkout");
  await page.getByText("Promo code or gift card").click();
  await page.getByLabel("Gift card (optional)").fill(CODE);
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("Gift card", { exact: true })).toBeVisible();
  await expect(page.getByText("To pay")).toBeVisible();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("To pay")).toHaveCount(0);
});
