import { test, expect } from "@playwright/test";

// Observe submissions to the visible framebuffer. A shadow-map pass targets
// another framebuffer, so its triangles are not counted as visible geometry.
for (const width of [390, 1440]) {
  test("sample production render workload at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype;
      let calls = 0,
        triangles = 0;
      for (const method of [
        "clear",
        "drawArrays",
        "drawElements",
        "drawArraysInstanced",
        "drawElementsInstanced",
      ] as const) {
        const fn = gl[method];
        Object.defineProperty(gl, method, {
          value: function (this: WebGL2RenderingContext, ...args: number[]) {
            if (this.getParameter(this.FRAMEBUFFER_BINDING) === null) {
              if (method === "clear") {
                calls = 0;
                triangles = 0;
              } else {
                calls++;
                const count = method.startsWith("drawElements")
                  ? args[1]
                  : args[2];
                if (args[0] === this.TRIANGLES)
                  triangles +=
                    (count *
                      (method.endsWith("Instanced")
                        ? args[args.length - 1]
                        : 1)) /
                    3;
                const el = this.canvas as HTMLCanvasElement;
                el.dataset.workload = JSON.stringify({ calls, triangles });
              }
            }
            return Reflect.apply(fn, this, args);
          },
        });
      }
    });
    await page.goto("/");
    await page.locator("[data-action=play]").click();
    await page.locator("[data-action=dismiss]").click();
    await page.screenshot({ path: "test-results/workload-" + width + ".png" });
    const stats = JSON.parse(
      (await page.locator("canvas").getAttribute("data-workload"))!,
    );
    console.log(width, stats);
    expect(stats.calls).toBeGreaterThan(0);
    expect(stats.triangles).toBeGreaterThan(0);
  });
}
