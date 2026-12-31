import { expect, test } from "@playwright/test";

// Only these visual fixtures replace the opponent. All 42 actions are validated
// and resolved by the production engine. Neither side is obliged to answer check.
const route = ["d7d6", "d6d5", "d5d4", "d4d3", "e8d7", "d7d6", "d6d5"];
const white = ["e2e3", "e3e4", "e4e5", "e5e6", "e1e2", "e2e3", "e3e4"];

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [844, 390],
  [1440, 900],
]) {
  test("Skybound forecasts and Final Island at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((moves) => {
      class Scripted {
        onmessage?: (e: { data: unknown }) => void;
        constructor() {
          queueMicrotask(() => this.onmessage?.({ data: "ready" }));
        }
        postMessage({
          id,
          match,
          position,
        }: {
          id: number;
          match: number;
          position: { round: number };
        }) {
          const r = position.round;
          const path = moves[r - 1] ?? (r % 2 ? "d4d5" : "d5d4");
          const sq = (i: number) =>
            path.charCodeAt(i) - 97 + 8 * (Number(path[i + 1]) - 1);
          queueMicrotask(() =>
            this.onmessage?.({
              data: { match, id, move: { from: sq(0), to: sq(2) } },
            }),
          );
        }
        terminate() {}
      }
      Object.defineProperty(window, "Worker", { value: Scripted });
    }, route);
    await page.goto("/");
    const app = page.locator("#app");
    await expect(app).not.toHaveClass(/intro/);
    await page.getByRole("radio", { name: "English" }).check();
    await expect(page.locator("footer")).toBeInViewport({ ratio: 1 });
    await page.getByRole("radio", { name: "Bahasa Indonesia" }).check();
    await page.locator("[data-action=play]").click();
    await page.locator("[data-action=dismiss]").click();
    for (let i = 0; i < 21; i++) {
      const move = white[i] ?? (i % 2 ? "e4e5" : "e5e4");
      for (const square of [move.slice(0, 2), move.slice(2)])
        await page.locator("[data-square=" + square + "]").tap();
      await expect(app).toHaveAttribute("data-phase", "human");
      if (i === 1 || i === 8 || i === 20) {
        const name = i === 1 ? "warning" : i === 8 ? "holes" : "final";
        await expect(page.getByRole("grid")).toBeInViewport({ ratio: 1 });
        await expect(page.locator("footer")).toBeInViewport({ ratio: 1 });
        await page.screenshot({
          path: "test-results/" + name + "-" + width + ".png",
        });
        if (i === 1 || i === 20) {
          for (const language of ["English", "Bahasa Indonesia"]) {
            await page.locator("[data-action=pause]").click();
            await page.getByRole("radio", { name: language }).check();
            await page.locator("[data-action=resume]").click();
            await expect(page.getByRole("grid")).toBeInViewport({ ratio: 1 });
            await expect(page.locator("footer")).toBeInViewport({ ratio: 1 });
            expect(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
            ).toBe(true);
            if (language === "English")
              await page.screenshot({
                path: "test-results/" + name + "-en-" + width + ".png",
              });
          }
        }
      }
    }
    await expect(page.locator(".alert")).toContainText("Pulau Terakhir");
    await expect(
      page.locator("[role=gridcell][aria-disabled=false]"),
    ).toHaveCount(4);
    if (width === 390) {
      for (const move of ["e4e5", "e5e4", "e4e5"]) {
        for (const at of [move.slice(0, 2), move.slice(2)])
          await page.locator("[data-square=" + at + "]").tap();
        await expect(app).toHaveAttribute("data-phase", /human|finished/);
      }
      await expect(page.locator("dialog p")).toContainText("Kedua raja jatuh");
      await expect(page.locator("dialog p")).toContainText("24");
      await page.locator("[data-action=again]").tap();
      await expect(page.locator(".hud")).toContainText("Ronde 1");
    }
  });
}

test("opening is skippable and only plays once", async ({ page }) => {
  await page.goto("/");
  const app = page.locator("#app");
  await expect(app).toHaveClass(/intro/);
  await page.locator("[data-action=play]").tap();
  await expect(
    page.locator("[role=gridcell][aria-disabled=false]"),
  ).toHaveCount(64);
  await page.locator("[data-square=e2]").tap();
  await expect(page.locator("[data-square=e4]")).toHaveClass(/legal/);
  await page.reload();
  await expect(page.locator("[data-action=play]")).toBeVisible();
  await expect(app).not.toHaveClass(/intro/);
});
