import { test, expect } from "@playwright/test";
test("WebGL unavailable at startup still allows play and retry", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value: function (this: HTMLCanvasElement, ...args: unknown[]) {
        if (args[0] === "webgl2") return null;
        return Reflect.apply(original, this, args);
      },
    });
    Object.assign(window, {
      allow3D: () =>
        Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
          value: original,
        }),
    });
  });
  await page.goto("/");
  await page.locator("[data-action=play]").click();
  await expect(page.locator("#app")).toHaveClass(/flat/);
  await page.locator("[data-square=e2]").tap();
  await expect(page.locator("[data-square=e4]")).toHaveClass(/legal/);
  await page.screenshot({ path: "test-results/flat.png" });
  await page.evaluate(() =>
    (window as unknown as { allow3D(): void }).allow3D(),
  );
  await page.locator("[data-action=restore]").click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator("[data-square=e4]")).toHaveClass(/legal/);
});
test("lose graphics during a move, restore offline and resume once", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await context.setOffline(true);
  await page.locator("[data-action=play]").tap();
  const seed = await page.locator("footer small").textContent();
  await page.locator("[data-square=e2]").tap();
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>("[data-square=e4]")!.click();
    const ext = document
      .querySelector("canvas")!
      .getContext("webgl2")!
      .getExtension("WEBGL_lose_context")!;
    ext.loseContext();
    Object.assign(window, { recover: () => ext.restoreContext() });
  });
  await expect(page.locator("#app")).toHaveAttribute("data-phase", "paused");
  await expect(page.locator("#app")).toHaveClass(/flat/);
  await page.evaluate(() =>
    (window as unknown as { recover(): void }).recover(),
  );
  await expect(page.locator("#app")).not.toHaveClass(/flat/);
  await page.locator("[data-action=resume]").click();
  await expect(page.locator("#app")).toHaveAttribute("data-phase", "human");
  await expect(page.locator("footer small")).toContainText(seed!);
  await expect(page.locator(".hud")).toContainText("Ronde 2");
  await expect(page.locator("canvas")).toHaveCount(1);
});
