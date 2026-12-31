// Run from the project root after npm ci. CHROME_BIN can select a local Chromium.
import {cities} from "../src/ko.js";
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
    const target = page.locator(`nav a[href$="/${screen}"]`);
    await target.waitFor({state:"attached"});
    if (!(await target.isVisible())) await page.locator(".more-tab").click();
    await target.click();
    await page.locator(`main[data-screen="${screen}"]`).waitFor();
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

  await click("enterClub");
  await click("finishStory");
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
  await page.locator(".drawFilm[open] .drawEgg").waitFor();
  await page.locator(".drawFilm").waitFor({state:"detached"});
  assert.equal(await page.locator(".recruitTray .traySlot").count(),10);
  await click("reveal", '[data-index="3"]');
  await click("revealAll");
  assert.equal(await page.locator(".scoutSheet").count(),1);
  assert.equal(await page.locator(".scoutStats .inspectRating").count(),4);
  for (let remaining = 10; remaining; remaining--) {
    const canSign = action("sign", "[data-choice=sign]");
    await (
      (await canSign.count()) ? canSign : action("sign", "[data-choice=pass]")
    ).click();
    await page.waitForFunction(
      (n) =>
        Number(document.querySelector(".recruitDesk")?.dataset.remaining ?? 0) === n,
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
  await click("focusCourt");
  await click("step");
  await page.setViewportSize({ width: 360, height: 720 });
  for (const id of ["quickOffense", "quickDefense"]) {
    const input = page.locator("#" + id);
    const next = await input.locator("option").nth(1).getAttribute("value");
    await input.selectOption(next);
    await click("matchCoaching");
    assert.equal(await page.locator(id === "quickOffense" ? "#offense" : "#defense").inputValue(), next);
    await dismiss();
  }
  await click("matchStats");
  await page.locator("#dialogbody table").first().waitFor();
  await dismiss();
  await click("matchPlayers");
  await page.locator("#dialogbody .lineItem").first().waitFor();
  await dismiss();
  await page.setViewportSize(startingViewport);
  await click("matchCoaching");
  await page.locator("summary", { hasText: "수비 매치업" }).click();
  await click("matchup");
  await dismiss();
  await click("timeout");
  const huddle=page.locator('dialog[open] canvas[data-arena="timeout"]');
  await huddle.waitFor();
  assert(await huddle.evaluate(canvas=>canvas.width>0 && canvas.height>0 && canvas.clientHeight>=80));
  await click("callSide",'[data-side="1"]');
  await huddle.waitFor();
  await click("resumeCourt");
  await huddle.waitFor({state:"hidden"});
  await page.getByRole("button", { name: "Ⅱ 일시정지" }).click();
  await click("skip");
  await click("finalHighlights");
  await page.locator("#dialogbody h2", { hasText: "경기 하이라이트" }).waitFor();
  await dismiss();
  await nav("records");
  await nav("achievements");
  await page.reload();
  await click("modes");
  await page.locator(".modeSelection").waitFor();
  await click("choose", "[data-mode=legendary]");
  await click("start");
  await nav("roster");
  const rosterButtons = page.locator(".rosterPlayer");
  assert.equal(await rosterButtons.count(), 12);
  await page.setViewportSize({ width: 360, height: 740 });
  const tiles = await rosterButtons.evaluateAll((buttons) =>
    buttons.map((button) => button.getBoundingClientRect().toJSON()),
  );
  assert.equal(tiles[0].y, tiles[1].y);
  assert(tiles.every((tile) => tile.height >= 44));
  assert(tiles.at(-1).bottom - tiles[0].top < 360);
  const lastPlayer = rosterButtons.last();
  const playerName = await lastPlayer.locator("strong").getAttribute("aria-label");
  await lastPlayer.click();
  await page.getByRole("dialog", { name: playerName, exact: true }).waitFor();
  await dismiss();
  await page.setViewportSize(startingViewport);
  await nav("match");
  await click("openmatch");
  await click("focusCourt");
  await page.locator("#quickDefense").waitFor();
  assert.equal(await page.locator("#quickDefense, [data-act=timeout]").count(), 2);
  await click("skip");
  await page.locator(".legendResult").waitFor();
  assert.equal(await page.locator(".rewardCard").count(),3);
  await click("reward", "[data-choice=draw]");
  await page.locator(".scoutSheet").waitFor();
  assert.equal(await page.locator(".traySlot").count(),1);
  if(await action("chooseRecruitTarget","[data-choice=exchange]").count()){
    await click("chooseRecruitTarget","[data-choice=exchange]");
    await page.locator("[data-transfer-preview] .transferStat").first().waitFor();
    await click("sign","[data-choice=exchange]");
  }else{
    await click("sign","[data-choice=pass]");
  }
  await page.locator(".office").waitFor();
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
    .getByText("바스켓볼 다이너스티 세이브 파일을 선택해 주세요.")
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
  // A seeded season supplies a complete 30-team awards ballot. The minor
  // injury and low morale are deliberate fixtures for otherwise rare UI paths.
  const scenario = await page.evaluate(async () => {
    const { createGame, command } = await import("/src/game.js");
    const { save } = await import("/src/storage.js");
    const { freshHealth } = await import("/src/health.js");
    const { offerFor } = await import("/src/events.js");
    const { events } = await import("/data/events.js");
    const { players, profileName, seasonDetailsFor } =
      await import("/src/data.js");
    let s = createGame("career", "BOS", 890);
    for (let i = 0; i < 12; i++) s = command(s, "emergency");
    for (let i = 0; i < 29; i++) s = command(s, "skip");
    const p = s.roster.find((p) => p.pos === "PG");
    p.morale = 40;
    p.injury = 0;
    p.health = freshHealth(p);
    const definition = events.find((e) => e.kind === "role-PG-confidence");
    s.event = offerFor(s, definition);
    const target = s.event.targets[0];
    const medical = s.roster.find((r) => r.id === target.id);
    medical.injury = 1;
    medical.health = {
      ...freshHealth(medical),
      kind: "minor",
      daysRemaining: 3,
    };
    await save(s);
    const observed =
      profileName === "historical"
        ? players.find(
            (p) => seasonDetailsFor(p.id)?.shooting?.avg_dist_fga != null,
          )
        : null;
    return {
      id: target.id,
      offer: s.event.title,
      year: s.seasonAwards.season,
      observed: observed ? { id: observed.id, name: observed.name } : null,
    };
  });
  await page.reload();
  await nav("home");
  await page.getByRole("heading", { name: scenario.offer }).waitFor();
  await click("event", "[data-choice=pass]");
  await nav("records");
  await page.getByRole("heading", { name: "시즌 시상식" }).waitFor();
  assert.equal(
    await page.locator("#awardYear").inputValue(),
    String(scenario.year),
  );
  assert((await page.locator("main").innerText()).includes("시즌 추정"));
  await nav("achievements");
  await page.selectOption("#milestoneTeam", "CHI");
  assert((await page.locator("main").innerText()).includes(cities.CHI+" · "));
  await nav("roster");
  await click("player", '[data-id="' + scenario.id + '"]');
  await page.getByText("컨디션 및 건강", { exact: true }).click();
  await click("availability");
  if (
    !(await page.locator("#dialogbody details").last().getAttribute("open"))
  ) {
    await page.getByText("컨디션 및 건강", { exact: true }).click();
  }
  await page.getByText("출전 허용", { exact: true }).waitFor();
  await dismiss();
  if (scenario.observed) {
    await click("archive");
    await page.locator("#archiveSearch").fill(scenario.observed.name);
    await click("archivePlayer", '[data-id="' + scenario.observed.id + '"]');
    await page.getByText("역사적 시즌 기록", { exact: true }).click();
    await page.getByText("평균 슛 거리", { exact: true }).waitFor();
    await dismiss();
  }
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
