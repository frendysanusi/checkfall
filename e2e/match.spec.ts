import { test, expect } from "@playwright/test";

test("offline game, language, worker restart, result, retry and rematch", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const workers: string[] = [];
  page.on("worker", (w) => workers.push(w.url()));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await expect(page.getByText("Gas main", { exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/home.png" });
  await context.setOffline(true);
  await page.getByText("Gas main", { exact: true }).tap();
  const seed = page.locator("footer small");
  const original = (await seed.innerText()).split("#")[1];
  await page.screenshot({ path: "test-results/start.png" });
  await page.locator("[data-square=e2]").tap();
  // Pause in the same task, before a slow browser can finish Black's turn
  // between two automation calls. Resume must start a new offline worker.
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>("[data-square=e4]")!.click();
    document.querySelector<HTMLButtonElement>("[data-action=pause]")!.click();
  });
  await page.getByRole("radio", { name: "English" }).check();
  await expect(page.locator("#app")).toHaveAttribute("data-phase", "paused");
  await page.getByText("Back in").click();
  await expect(page.locator("#app")).toHaveAttribute("data-phase", "human");
  await expect(page.locator(".hud")).toContainText("Round 2");
  expect(workers.length).toBeGreaterThanOrEqual(2);
  await page.screenshot({ path: "test-results/round2.png" });
  async function finish() {
    // Leave the white king on its starting square for the round-nine wave.
    for (let turn = 0; turn < 24; turn++) {
      await page.locator("[data-phase=human],[data-phase=finished]").waitFor();
      if (await page.locator("dialog").isVisible()) break;
      const pieces = page.locator('[data-square][aria-label*="White"]');
      for (const piece of await pieces.all()) {
        if ((await piece.getAttribute("aria-label"))?.includes("King"))
          continue;
        await piece.tap();
        const choices = page.locator(".legal,.capture");
        if (await choices.count()) {
          await choices.first().tap();
          break;
        }
      }
    }
    await expect(page.locator("dialog h2")).toHaveText(/Big W|Took an L|Draw/);
    await expect(page.locator("dialog p")).toContainText("round");
  }
  await finish();
  await page.getByText("Copy score").click();
  await expect(page.locator("textarea")).toHaveValue(new RegExp(original));
  await page.screenshot({ path: "test-results/finish.png" });
  await page.getByText("Retry this island").click();
  await expect(seed).toContainText(original);
  await expect(page.locator(".hud")).toContainText("Round 1");
  await page.locator("[data-square=e2]").tap();
  await page.locator("[data-square=e4]").tap();
  await finish();
  await page.getByText("Run it back", { exact: true }).click();
  await expect(seed).not.toContainText("#" + original);
  expect(errors).toEqual([]);
});
test("language persists, blocked storage is optional and a missing worker still plays", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "English" }).check();
  await page.reload();
  await expect(page.getByText("Let’s play", { exact: true })).toBeVisible();
  await page.evaluate(() =>
    localStorage.setItem("checkfall.language", "invalid"),
  );
  await page.reload();
  await expect(page.getByText("Gas main", { exact: true })).toBeVisible();
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    });
    Object.defineProperty(window, "Worker", { value: undefined });
  });
  await page.reload();
  await page.getByText("Gas main", { exact: true }).click();
  await page.locator("[data-square=e2]").tap();
  await page.locator("[data-square=e4]").tap();
  await expect(page.locator(".hud")).toContainText("Ronde 2");
});
