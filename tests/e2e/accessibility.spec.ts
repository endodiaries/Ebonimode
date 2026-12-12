import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Automated WCAG 2.2 AA checks (axe). Fails on serious or critical problems.
 * Reduced motion is on so text is checked at its final colour, not mid-way through the
 * fade-in (the site honours that preference, so this is a real visitor setting too).
 */
test.use({ contextOptions: { reducedMotion: "reduce" } });
const PAGES = ["/", "/women", "/shop", "/collections", `/product/${process.env.E2E_PRODUCT ?? "damilola-boubou-brown"}`, "/about", "/size-guide", "/checkout", "/search", "/search?q=boubou", "/search?q=bubuo"];

for (const path of PAGES) {
  test(`no serious accessibility problems on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}
