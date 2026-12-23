const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(6000);
    await page.goto(process.env.BASE_URL || "http://127.0.0.1:3219", {
      timeout: 30000,
    });
    const client = await page.context().newCDPSession(page);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const dialog = page.locator("dialog[open]");
    const popup = page.locator("[popover]:popover-open");
    async function pull(panel, distance = 130) {
      const handle = panel.locator(".dragHandle:visible").first();
      await handle.waitFor();
      await handle.evaluate(async (el) =>
        Promise.all(
          el
            .closest("dialog,[popover]")
            .getAnimations()
            .map((a) => a.finished),
        ),
      );
      const box = await handle.boundingBox();
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      const touch = (type, dy) =>
        client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x, y: y + dy }],
        });
      await touch("touchStart", 0);
      for (let i = 1; i <= 5; i++) await touch("touchMove", (distance * i) / 5);
      assert.ok((await handle.boundingBox()).y > box.y + distance / 2);
      await touch("touchEnd");
      if (distance > 30) await panel.waitFor({ state: "hidden" });
      else
        await page.waitForFunction(
          (top) =>
            Math.abs(
              document.querySelector("dialog[open]").getBoundingClientRect()
                .top - top,
            ) < 1,
          box.y,
        );
    }
    const allStudents = page.locator(".metric").first();
    await page.locator(".attention").tap();
    await pull(dialog);
    await page.locator(".todayLink").click();
    assert.equal(await allStudents.getAttribute("aria-pressed"), "true");
    await click("Sessions and deadlines");
    await page.locator(".person").first().click();
    await pull(dialog, 16);
    await pull(dialog);
    await click("Filter students");
    await pull(dialog);
    await click("More student actions");
    await pull(popup, 60);
    await click("Tasks");
    await click("Create new task");
    await page.locator(".choices button").first().click();
    await click("Continue");
    await page.locator(".dateTrigger").first().click();
    await pull(popup);
    await pull(dialog);
    await click("Sessions");
    await click("New session");
    await dialog.locator(".event").first().click();
    await dialog.locator(".timeField .dateTrigger").click();
    await pull(popup);
    await pull(dialog);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await click("New session");
    await pull(dialog);
    console.log("Mobile sheet and picker gestures passed");
  } finally {
    await browser.close();
  }
})();
