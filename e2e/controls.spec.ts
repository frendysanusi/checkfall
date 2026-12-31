import { test, expect, type Page } from "@playwright/test";

const cell = (p: Page, name: string) => p.locator("[data-square=" + name + "]");
const control = (p: Page, name: string) =>
  p.locator("[data-action=" + name + "]");

for (const [width, height, dpr] of [
  [320, 568, 2],
  [390, 844, 3],
  [844, 390, 2],
  [1440, 900, 1],
]) {
  test.describe(width + "×" + height, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: dpr });
    test("pawn base maps to e2, never e1, even after refitting", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(control(page, "play")).toBeVisible();
      await page.screenshot({
        path: "test-results/home-" + width + ".png",
        scale: "css",
      });
      await control(page, "play").tap();
      const pawn = cell(page, "e2");
      const grid = page.getByRole("grid");
      await expect(grid.getByRole("gridcell")).toHaveCount(64);
      const box = (await pawn.boundingBox())!;
      await page.touchscreen.tap(
        box.x + box.width * 0.5,
        box.y + box.height * 0.8,
      );
      await expect(pawn).toHaveAttribute("aria-selected", "true");
      await expect(cell(page, "e1")).toHaveAttribute("aria-selected", "false");
      await expect(cell(page, "e4")).toHaveClass(/legal/);
      await expect(page.locator("footer")).toBeInViewport({ ratio: 1 });
      await expect(grid).toBeInViewport({ ratio: 1 });
      await page.screenshot({
        path: "test-results/board-" + width + ".png",
        scale: "css",
      });
      // Find the actual sloping edge at mid-height. The bounding box includes
      // a triangular space outside the tile under perspective projection.
      const edge = await cell(page, "a2").evaluate((el) => {
        const point = document.createElement("i");
        point.style.cssText =
          "position:absolute;left:0;top:50%;width:0;height:0";
        el.append(point);
        const { x, y } = point.getBoundingClientRect();
        point.remove();
        return { x, y };
      });
      await page.touchscreen.tap(edge.x + 1, edge.y);
      await expect(cell(page, "a2")).toHaveAttribute("aria-selected", "true");
      await page.touchscreen.tap(edge.x - 2, edge.y);
      await expect(grid.locator(".selected")).toHaveCount(0);
      await cell(page, "d2").tap();
      await expect(cell(page, "d2")).toHaveAttribute("aria-selected", "true");
      await cell(page, "d2").tap();
      await expect(grid.locator(".selected")).toHaveCount(0);
      await page.setViewportSize({ width: height, height: width });
      await expect(grid).toBeInViewport();
      await pawn.tap();
      await expect(pawn).toHaveAttribute("aria-selected", "true");
      await cell(page, "e4").tap();
      const dest = (await cell(page, "e4").boundingBox())!;
      await page.touchscreen.tap(
        dest.x + dest.width * 0.5,
        dest.y + dest.height * 0.5,
      );
      await expect(page.locator(".hud")).toContainText("Ronde 2");
      await expect(grid.locator(".target")).toHaveCount(1);
      await expect(grid.locator(".origin")).toHaveCount(1);
    });
  });
}
test("keyboard, void focus, full forecast and critical risk over seven rounds", async ({
  page,
}) => {
  // Make Black take the deterministic fallback so the knight route is repeatable.
  await page.addInitScript(() =>
    Object.defineProperty(window, "Worker", { value: undefined }),
  );
  await page.goto("/");
  await page.getByRole("radio", { name: "English" }).check();
  await control(page, "play").focus();
  const key = async (k: string) => page.keyboard.press(k);
  await key("Enter");
  await expect(cell(page, "e2")).toBeFocused();
  await key("ArrowDown");
  await key("Space");
  await expect(page.locator(".hint")).toContainText("Blocked");
  await key("Escape");
  await expect(page.locator(".selected")).toHaveCount(0);
  for (let j = 0; j < 3; j++) await key("ArrowLeft");
  await key("Space");
  await key("ArrowUp");
  await key("ArrowUp");
  await key("ArrowRight");
  await key("Enter");
  await expect(page.locator("#app")).toHaveAttribute("data-phase", "human");
  await expect(cell(page, "c3")).toBeFocused();
  await key("Enter");
  await key("ArrowDown");
  await key("ArrowDown");
  await key("ArrowLeft");
  await key("Space");
  await expect(page.locator("#app")).toHaveAttribute("data-phase", "human");
  await key("ArrowLeft");
  await key("ArrowUp");
  await key("Enter");
  await key("ArrowUp");
  await expect(cell(page, "a3")).toHaveClass(/danger/);
  await expect(cell(page, "a3")).toHaveAttribute(
    "aria-label",
    /Falls after Black/,
  );
  await page.screenshot({ path: "test-results/risk.png" });
  await key("Space");
  await expect(page.locator(".hud")).toContainText("Round 4");
  await expect(cell(page, "a3")).toHaveAttribute("aria-disabled", "true");
  await expect(cell(page, "a3")).not.toBeFocused();
  await expect(page.locator(".board :focus")).toHaveCount(1);
  await control(page, "preview").click();
  await expect(page.locator(".marker")).toHaveCount(56);
  const due = page.locator(".outline").first();
  const at = (await due.getAttribute("data-square"))!;
  await expect(due.locator(".marker")).toHaveText("6");
  await control(page, "preview").click();
  for (const [from, to, warning] of [
    ["b1", "c3", "amber"],
    ["c3", "b1", "critical"],
    ["b1", "c3", "gone"],
  ]) {
    await cell(page, from).tap();
    await cell(page, to).tap();
    await expect(page.locator("#app")).toHaveAttribute("data-phase", "human");
    if (warning === "gone")
      await expect(cell(page, at)).toHaveAttribute("aria-disabled", "true");
    else await expect(cell(page, at)).toHaveClass(new RegExp(warning));
  }
  await expect(page.locator(".hud")).toContainText("Round 7");
});
test("hold, toggle, threat view, cancel and accessible preferences", async ({
  page,
}) => {
  await page.goto("/");
  await control(page, "play").click();
  const preview = control(page, "preview");
  await preview.hover();
  await page.mouse.down();
  await expect(page.locator(".marker")).toHaveCount(64);
  await page.mouse.up();
  await expect(page.locator(".marker")).toHaveCount(0);
  await control(page, "threats").tap();
  await expect(page.locator(".attack").first()).toBeVisible();
  await cell(page, "a1").tap();
  await expect(page.locator(".hint")).toContainText("Terhalang");
  await cell(page, "e2").tap();
  const move = (await cell(page, "e4").boundingBox())!;
  await page.mouse.move(move.x + 3, move.y + 3);
  await page.mouse.down();
  await page.locator(".stage").dispatchEvent("pointercancel");
  await page.mouse.up();
  await expect(cell(page, "e2")).toHaveAttribute("aria-selected", "true");
  await control(page, "pause").click();
  await page.getByLabel("Kontras tinggi").check();
  await page.getByLabel("Kurangi gerakan").check();
  await control(page, "resume").click();
  await expect(cell(page, "e2")).toBeFocused();
  await page.reload();
  await expect(page.locator("#app")).toHaveClass(/contrast/);
  await control(page, "play").click();
  await control(page, "pause").click();
  await expect(page.getByLabel("Kurangi gerakan")).toBeChecked();
});
