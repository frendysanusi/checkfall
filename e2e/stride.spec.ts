import { test, expect } from "@playwright/test";
test("e2 to e4 plants both feet before the reply", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 800 });
  await page.goto("/");
  await page.locator("[data-action=play]").tap();
  await page.locator("[data-square=e2]").tap();
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
  await page.locator("[data-square=e4]").dispatchEvent("click");
  for (const n of [1, 2, 3, 4]) {
    await page.clock.runFor(175);
    await expect(page.locator(".stage")).toHaveAttribute("data-effect", "move");
    await page.screenshot({ path: "test-results/stride-" + n + ".png" });
  }
  await page.clock.runFor(166);
  await expect(page.locator("[data-square=e4]")).toHaveAttribute(
    "aria-label",
    /Pion/,
  );
});
