const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(4500);
    await page.clock.setFixedTime(new Date(2026, 11, 23, 17, 30));
    await page.goto(process.env.BASE_URL || "http://127.0.0.1:3219");
    const b = (name) => page.getByRole("button", { name, exact: true }).first();
    const loc = (s) => page.locator(s).first();
    const text = (s) => loc(s).innerText();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await loc(".person").waitFor();
    for (const [v, n] of [
      [3, 5],
      [4, 8],
    ]) {
      await loc(".nav" + v).click();
      assert.equal(await page.locator(".person").count(), n);
    }
    await b("Overview").click();
    await loc(".metric:nth-child(2)").click();
    assert.match(await text(".person"), /Elena Cruz/);
    for (const selected of [2, 1]) {
      if (selected === 1) await loc(".metric").click();
      const assertSelected = async () =>
        assert.equal(
          await loc(`.metric:nth-child(${selected})`).getAttribute(
            "aria-pressed",
          ),
          "true",
        );
      await loc(".attention").click();
      await assertSelected();
      assert.equal(
        await page.locator(".attentionGroup button").count(),
        parseInt(await text(".attention")),
      );
      await loc(".attentionGroup button").click();
      assert.match(await text(".big h2"), /Elena Cruz/);
      await b("Close").click();
      await loc(".todayLink").click();
      await assertSelected();
    }
    await loc(".metric:nth-child(2)").click();
    await b("More student actions").click();
    await b("Start weekly review").click();
    const reviewed = new Set();
    for (let i = 0; i < 36; i++) {
      if (i === 2) {
        const pending = await text(".big h2");
        await b("Save and exit").click();
        await page.reload();
        await b("More student actions").click();
        await b("Resume review").click();
        assert.equal(await text(".big h2"), pending);
      }
      reviewed.add(await text(".big h2"));
      await b(i === 35 ? "Finish review" : "Reviewed and next").click();
    }
    assert.equal(reviewed.size, 36);
    await b("Close").click();
    await b("Open search").click();
    await page.getByLabel("Search students").fill("Lucas");
    await loc(".person").click();
    await b("Confirm information").click();
    await page.getByLabel("Confirmed school").fill("UC Irvine");
    await b("Save correction").click();
    assert.match(await text(".big"), /UC Irvine/);
    await b("+ Add deadline").click();
    await page.getByLabel("Deadline title").fill("Verify transcript");
    await b("Save deadline").click();
    await b("Mark resolved").click();
    await b("Reopen").click();
    await b("Close").click();
    console.log("Review, queues, deadlines and correction passed");
    await b("Tasks").click();
    await page.locator(".workRow input").nth(9).check();
    await b("Create new task").click();
    await loc(".choices button").click();
    await page.getByLabel("Find student").fill("zzzzz");
    assert.ok(await b("Continue").isDisabled());
    await page.getByLabel("Find student").fill("Elena");
    await loc(".choices button").click();
    await b("Continue").click();
    await page.getByLabel("Task title").fill("Review intake");
    await b("Create task").click();
    assert.equal(await page.locator(".selectionBar").count(), 0);
    await b("View task").click();
    assert.match(await text(".workRow"), /Review intake/);
    await b("Clear search").click();
    await loc(".taskGroup input").check();
    await b("Complete selected").click();
    await b("Undo").click();
    await b("Sessions").click();
    assert.equal(await page.locator(".upcoming .event").count(), 7);
    await b("New session").click();
    await loc("dialog .event").click();
    await page.getByLabel("Session title").fill("Test meeting");
    await loc(".timeField .dateTrigger").click();
    await b("Done").click();
    await b("Save session").click();
    assert.match(await text(".timeField [role=alert]"), /future/);
    await b("Close").click();
    await loc(".upcoming .event").click();
    await b("Edit session").click();
    await page.getByLabel("Duration").selectOption("45");
    await b("Save changes").click();
    assert.match(await text(".upcoming .event"), /45 min/);
    page.once("dialog", (d) => d.accept());
    await b("Cancel session").click();
    await b("History").click();
    assert.match(await text(".upcoming"), /Cancelled/);
    await page.clock.setFixedTime(new Date(2027, 0, 7, 17, 30));
    await page.reload();
    await b("More student actions").click();
    await b("Start weekly review").waitFor();
    await page.keyboard.press("Escape");
    assert.match(await text(".person"), /Needs confirmation/);
    await b("Reset demo").click();
    await b("Reset demo data").click();
    assert.match(await text(".person"), /Tomorrow/);
    assert.deepEqual(errors, []);
    console.log("Tasks, sessions, rollover, reset passed");
  } finally {
    await browser.close();
  }
})();
