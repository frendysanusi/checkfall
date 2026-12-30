import { test, expect } from "@playwright/test";
test("pick all three local bots and cancel active search offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const action = (name: string) =>
    page.locator("[data-action=" + name + "]").click();
  await page.getByRole("radio", { name: "English" }).check();
  await expect(page.getByRole("radio", { name: "Normal" })).toBeChecked();
  await context.setOffline(true);
  for (const name of ["Chill", "Normal", "Ruthless"]) {
    await page.getByRole("radio", { name }).check();
    if (name === "Ruthless")
      await page.screenshot({ path: "test-results/opponents.png" });
    await action("play");
    await expect(page.locator(".hud")).toContainText(name);
    await page.locator("[data-square=e2]").tap();
    await page.locator("[data-square=e4]").tap();
    if (name === "Ruthless") {
      await expect(page.locator("#app")).toHaveAttribute("data-phase", "bot");
      await action("pause");
      await action("retry");
      await expect(page.locator(".hud")).toContainText("Round 1");
      await page.locator("[data-square=d2]").tap();
      await page.locator("[data-square=d4]").tap();
    }
    await expect(page.locator("#app")).toHaveAttribute("data-phase", "human");
    await expect(page.locator(".hud")).toContainText("Round 2");
    await action("pause");
    await action("home");
  }
});
