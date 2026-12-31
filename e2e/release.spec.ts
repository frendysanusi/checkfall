import { test, expect } from "@playwright/test";
import { id } from "../src/ui/i18n/id";
import { en } from "../src/ui/i18n/en";

for (const lang of ["id", "en"] as const) {
  test(
    "decisive offline match and rematch in " + lang,
    async ({ page, context }) => {
      const t = lang === "id" ? id : en;
      await page.addInitScript(() =>
        Object.defineProperty(crypto, "getRandomValues", {
          value: (a: Uint32Array) => a.fill(42),
        }),
      );
      await page.goto("/");
      await page.reload();
      if (lang === "en")
        await page.getByRole("radio", { name: "English" }).check();
      await context.setOffline(true);
      await page.locator("[data-action=play]").click();
      // Walk White's king toward the opposing army. Use the real bundled worker.
      const tap = (name: string) =>
        page.locator("[data-square=" + name + "]").tap();
      await tap("e2");
      await tap("e4");
      for (let i = 0; i < 24; i++) {
        await page
          .locator("[data-phase=finished],[data-phase=human]")
          .waitFor();
        if (await page.locator("dialog").isVisible()) break;
        const king = page.locator('.king[aria-label*="' + t.white + '"]');
        await king.tap();
        const moves = page.locator(".legal,.capture");
        if (!(await moves.count())) {
          for (const piece of await page
            .locator('[aria-label*="' + t.white + '"][data-square]')
            .all()) {
            await piece.tap();
            if (await moves.count()) break;
          }
        }
        await moves.first().tap();
      }
      const reason = await page.locator("dialog p").innerText();
      const winner = await page.locator("dialog h2").innerText();
      expect([t.win, t.lose]).toContain(winner);
      const at = reason.match(/[a-h][1-8]/)![0];
      const tile = page.locator("[data-square=" + at + "]");
      const lost = winner === t.win ? t.black : t.white;
      const round = Number(
        (await page.locator(".hud span").first().innerText()).match(/\d+/)![0],
      );
      expect(reason).toBe(
        t.result(
          lost,
          !(await tile.getAttribute("class"))?.includes("void"),
          at,
          round,
        ),
      );
      console.log(lang, reason);
      await page.locator("[data-action=again]").tap();
      await expect(page.locator(".hud")).toContainText(t.round + " 1");
    },
  );
}
