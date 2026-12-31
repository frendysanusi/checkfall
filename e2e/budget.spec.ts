import { test, expect } from "@playwright/test";
test("cold start and ten offline retries keep one board and bounded WebGL buffers", async ({
  page,
  context,
}) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 40,
    downloadThroughput: 500000,
    uploadThroughput: 125000,
  });
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    let buffers = 0;
    for (const name of ["createBuffer", "deleteBuffer"] as const) {
      const original = gl[name];
      Object.defineProperty(gl, name, {
        value: function (this: WebGL2RenderingContext, ...args: unknown[]) {
          buffers += name === "createBuffer" ? 1 : -1;
          (this.canvas as HTMLCanvasElement).dataset.buffers = String(buffers);
          return Reflect.apply(original, this, args);
        },
      });
    }
  });
  await page.goto("/");
  const start = await page.evaluate(() => performance.now());
  const action = (s: string) => page.locator("[data-action=" + s + "]").click();
  await action("play");
  await page.locator("[data-square=e2]").tap();
  await expect(page.locator("[data-square=e4]")).toHaveClass(/legal/);
  const stats = await page.evaluate(() => {
    const all = [
      ...performance.getEntriesByType("navigation"),
      ...performance.getEntriesByType("resource"),
    ] as PerformanceResourceTiming[];
    return {
      input: performance.now(),
      bytes: all.reduce((sum, x) => sum + x.transferSize, 0),
    };
  });
  const frames = await page.evaluate(async () => {
    const times: number[] = [];
    const sample = (t: number) => {
      times.push(t);
      if (performance.now() < end) requestAnimationFrame(sample);
    };
    const end = performance.now() + 830;
    document.querySelector<HTMLButtonElement>("[data-square=e4]")!.click();
    requestAnimationFrame(sample);
    await new Promise((r) => setTimeout(r, 890));
    return times.slice(1).map((v, i) => Math.round(v - times[i]));
  });
  await expect(page.locator("#app")).toHaveAttribute("data-phase", "human");
  await context.setOffline(true);
  const samples: number[][] = [];
  for (let i = 0; i <= 10; i++) {
    if (i) {
      await action("pause");
      await action("retry");
    }
    await cdp.send("HeapProfiler.collectGarbage");
    const heap = await cdp.send("Runtime.getHeapUsage");
    samples.push([
      Number(await page.locator("canvas").getAttribute("data-buffers")),
      page.workers().length,
      Math.round(heap.usedSize / 1024),
    ]);
  }
  console.log(JSON.stringify({ start, stats, frames, samples, requests }));
  expect(
    samples.every(
      ([buffers, workers]) => buffers <= samples[0][0] + 5 && workers <= 1,
    ),
  ).toBe(true);
  expect(
    requests
      .filter((url) => /^https?:/.test(url))
      .every((url) => url.startsWith("http://127.0.0.1:4173/")),
  ).toBe(true);
  await expect(page.locator("canvas")).toHaveCount(1);
});
