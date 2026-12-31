import { expect, test } from "@playwright/test";

test("rook lesson, retry and blocker lead to a clean game offline", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const action = (key: string) =>
    page.locator("[data-action=" + key + "]").tap();
  const step = async () => {
    await page.locator("[data-square=e1]").tap();
    await expect(page.locator("[data-square=e2]")).toHaveClass(/guide/);
    await page.locator("[data-square=e2]").tap();
    await expect(page.locator("#app")).toHaveAttribute(
      "data-phase",
      "explained",
    );
  };
  await context.setOffline(true);
  await action("lesson");
  await action("pause");
  await page.getByRole("radio", { name: "English" }).check();
  await action("resume");
  await step();
  await expect(page.locator(".coach")).toContainText("captured");
  await action("lesson");
  await step();
  await action("block");
  await expect(page.locator("[data-square=c2]")).toHaveAttribute(
    "aria-label",
    /Pawn/,
  );
  await page.screenshot({ path: "test-results/lesson.png" });
  await step();
  await expect(page.locator(".coach")).toContainText("blocked");
  await action("play");
  await expect(page.locator(".hud")).toContainText("Tiles 64");
  await expect(page.locator(".hud")).toContainText("Round 1");
  await expect(page.locator("[data-action=dismiss]")).toBeVisible();
  await action("dismiss");
  await page.locator("[data-square=e2]").tap();
  await page.locator("[data-square=e4]").tap();
  await expect(page.locator(".hud")).toContainText("Round 2");
  await action("pause");
  await action("home");
  await action("play");
  await expect(page.locator("[data-action=dismiss]")).toHaveCount(0);
});
