import { expect, test } from "@playwright/test";

test("health check reports the site and database up", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  expect(await res.json()).toMatchObject({ ok: true, db: true });
});

test("security headers are sent", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("installable: manifest, icons and the offline page", async ({ page, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  expect((await request.get("/sw.js")).status()).toBe(200);
  await page.goto("/offline");
  await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
});

test("search engines: robots and sitemap", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toMatch(/Sitemap:/i);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/product/");
  expect(sitemap).not.toContain("/admin");
});

test("admin pages are hidden from visitors", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText(/page has moved on|not found/i).first()).toBeVisible();
});
