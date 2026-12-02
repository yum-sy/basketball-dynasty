// Run from the project root after npm ci. CHROME_BIN can select a local Chromium.
import assert from "node:assert/strict";
import { chromium, webkit, devices } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0 },
});
let browser;
try {
  await server.listen();
  const deviceName = process.env.BD_TEST_DEVICE;
  const device = deviceName ? devices[deviceName] : null;
  if (deviceName && !device)
    throw new Error("Unknown Playwright device " + deviceName);
  const engine =
    (process.env.BD_TEST_BROWSER ?? device?.defaultBrowserType) === "webkit"
      ? webkit
      : chromium;
  browser = await engine.launch(
    engine === chromium && process.env.CHROME_BIN
      ? { executablePath: process.env.CHROME_BIN }
      : {},
  );
  const page = await browser.newPage(
    device
      ? { ...device, locale: "ko-KR" }
      : { viewport: { width: 1180, height: 820 }, locale: "ko-KR" },
  );
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const action = (name, attributes = "") =>
    page.locator(`[data-act="${name}"]${attributes}`).first();
  const click = (name, attributes = "") => action(name, attributes).click();
  const nav = async (screen) => {
    await page.locator(`nav a[href$="/${screen}"]`).click();
    await page.locator(`nav a[aria-current][href$="/${screen}"]`).waitFor();
  };
  const dismiss = () => page.locator(".dialoghead button").click();
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator(".hero").waitFor();
  const startingViewport = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 720 });
  assert(
    await page
      .locator(".heroCopy")
      .evaluate((el) => el.clientWidth <= el.parentElement.clientWidth),
    "Clipped narrow-screen title",
  );
  await page.setViewportSize(startingViewport);

  await click("choose", "[data-mode=career]");
  await click("start");
  await nav("gacha");
  await page.selectOption("#machine", "enhanced");
  await page.locator("summary", { hasText: "확률 강화 필터" }).click();
  await page.locator("input[data-filter=PG]").check();
  await click("prob");
  await page.selectOption("#probView", "season");
  await page.locator("#probSearch").fill("Eli");
  assert((await page.locator("#dialogbody tbody tr").count()) > 0);
  await dismiss();
  await click("draw", '[data-count="10"]');
  await click("reveal", '[data-index="3"]');
  await click("revealAll");
  for (let remaining = 10; remaining; remaining--) {
    const canSign = action("sign", "[data-choice=sign]");
    await (
      (await canSign.count()) ? canSign : action("sign", "[data-choice=pass]")
    ).click();
    await page.waitForFunction(
      (n) =>
        document.querySelectorAll('[data-act="sign"][data-choice="pass"]')
          .length === n,
      remaining - 1,
    );
  }
  await nav("roster");
  await click("archive");
  await page.locator("#archiveSearch").fill("Eli");
  await click("archivePlayer");
  await dismiss();
  await click("player");
  await click("releaseEdit");
  await click("release");
  await click("emergencyEdit");
  await page.selectOption("#emergencyPos", "C");
  await click("emergency");
  await click("lineup");
  await click("lineupsave");
  await nav("training");
  await page.selectOption("#category", "shooting");
  await click("train");
  await nav("tactics");
  await click("rotationEdit");
  await page.selectOption("#minutes", "27");
  await click("rotation");
  await click("tactics");
  await nav("club");
  await click("upgrade");
  await click("coachEdit");
  await page.selectOption("#coachProfile", "morale");
  await click("coach");
  await nav("match");
  await click("openmatch");
  await click("step");
  await page.locator("summary", { hasText: "수비 매치업" }).click();
  await click("matchup");
  await click("timeout");
  await click("play");
  await page.getByRole("button", { name: "Ⅱ 일시정지" }).click();
  await click("skip");
  await page.locator("h2", { hasText: "경기 하이라이트" }).waitFor();
  await nav("records");
  await nav("achievements");
  await page.reload();
  await click("title");

  await click("choose", "[data-mode=legendary]");
  await click("start");
  await nav("roster");
  assert.equal(await page.locator("tbody tr").count(), 12);
  await nav("match");
  await click("openmatch");
  await click("skip");
  await click("reward", "[data-choice=draw]");
  await click("revealAll");
  await click("sign", "[data-choice=exchange]");
  await nav("home");
  for (const width of [360, 768, 1180]) {
    await page.setViewportSize({ width, height: 820 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Layout overflow at " + width,
    );
  }

  await page.locator("#settings").click();
  const downloading = page.waitForEvent("download");
  await click("export", "[data-mode=career]");
  const stream = await (await downloading).createReadStream(),
    chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);
  const saved = JSON.parse(JSON.parse(buffer.toString("utf8")).data);
  assert.equal(saved.games, 1);
  assert.equal(saved.coachProfiles.head, "morale");
  await page.locator("#importFile").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await page
    .locator("#dialogStatus")
    .getByText("Basketball Dynasty 세이브 파일을 선택해 주세요.")
    .waitFor();
  await page.locator("#importFile").setInputFiles({
    name: "career.json",
    mimeType: "application/json",
    buffer,
  });
  await click("import");
  await page.waitForURL("**/#career/home");
  await nav("roster");
  assert.equal(await page.locator("tbody tr").count(), saved.roster.length);
  assert.deepEqual(errors, []);
  console.log(
    "Passed",
    engine.name(),
    deviceName ?? "desktop",
    "career and Legendary UI flows, coaching, capsules, playback, roster management, responsive layouts and file round trip.",
  );
} finally {
  await browser?.close();
  await server.close();
}
