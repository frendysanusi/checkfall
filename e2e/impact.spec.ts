import { test, expect } from "@playwright/test";

test("mute survives reload and a blocked audio device never blocks the wave", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "AudioContext", { value: undefined }),
  );
  await page.goto("/");
  const sound = page.locator("[data-action=sound]");
  await sound.tap();
  await page.reload();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await page.locator("[data-action=lesson]").tap();
  await sound.tap();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  const move = async () => {
    await page.locator("[data-square=e1]").tap();
    await page.locator("[data-square=e2]").tap();
  };
  await move();
  await page.locator("[data-action=block]").tap();
  await move();
  await page.locator("[data-effect=quake]").waitFor();
  await page.waitForTimeout(245);
  await page.screenshot({ path: "test-results/quake.png" });
  await expect(page.locator("#app")).toHaveAttribute("data-phase", "explained");
  await expect(page.locator(".stage")).not.toHaveAttribute(
    "data-effect",
    "quake",
  );
});
