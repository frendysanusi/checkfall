import { test, expect } from "@playwright/test";
test("a queen offer gets a localized reaction until the next selection", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const moves = [
      [52, 36],
      [54, 46],
      [55, 46],
    ];
    class Replies {
      onmessage?: (e: { data: unknown }) => void;
      constructor() {
        queueMicrotask(() => this.onmessage?.({ data: "ready" }));
      }
      postMessage({ match, id }: { match: number; id: number }) {
        const [from, to] = moves.shift()!;
        queueMicrotask(() =>
          this.onmessage?.({ data: { match, id, move: { from, to } } }),
        );
      }
      terminate() {}
    }
    Object.defineProperty(window, "Worker", { value: Replies });
  });
  await page.goto("/");
  await page.locator("[data-action=play]").click();
  for (const move of ["e2e4", "d1h5", "h5g6"]) {
    for (const at of [move.slice(0, 2), move.slice(2)])
      await page.locator("[data-square=" + at + "]").tap();
    await expect(page.locator("#app")).toHaveAttribute("data-phase", "human");
  }
  await expect(page.locator(".quip")).toContainText("ngorbanin menteri");
  await page.screenshot({ path: "test-results/queen-offer.png" });
  await page.locator("[data-action=pause]").tap();
  await page.getByRole("radio", { name: "English" }).check();
  await page.locator("[data-action=resume]").tap();
  await expect(page.locator(".quip")).toContainText("gave up the queen");
  await page.locator("[data-square=d2]").tap();
  await expect(page.locator(".quip")).toHaveCount(0);
});
