import { expect, test } from "@playwright/test";
test("first visit follows the pawn and king, allows replay, skip and immediate play", async ({
  page,
}) => {
  await page.goto("/");
  const app = page.locator("#app"),
    film = page.locator("[data-action=film]");
  await expect(app).toHaveAttribute("data-shot", "1", { timeout: 10000 });
  await page.screenshot({ path: "test-results/first-crack.png" });
  await page.getByRole("radio", { name: "English" }).check();
  await expect(app).toHaveAttribute("data-shot", "2", { timeout: 10000 });
  await page.screenshot({ path: "test-results/crown.png" });
  await expect(app).toHaveAttribute("data-shot", "-1", { timeout: 10000 });
  await film.tap();
  await expect(app).toHaveAttribute("data-shot", "0");
  await film.tap();
  await expect(app).toHaveAttribute("data-shot", "-1");
  await film.tap();
  await page.locator("[data-action=play]").tap();
  await expect(page.locator("[data-phase=human]")).toBeVisible();
  await expect(film).toBeHidden();
});
