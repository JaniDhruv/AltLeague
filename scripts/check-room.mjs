// Exercise the real offline build in Chrome. Run from the repository root.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const browser = await chromium.launch(process.env.CHROME_PATH
  ? {executablePath:process.env.CHROME_PATH} : {channel:"chrome"});
try {
  const page = await browser.newPage({viewport: {width: 1440, height: 980}});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => { if (r.url().startsWith("http")) errors.push(r.url()); });
  page.setDefaultTimeout(3000);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el = selector => page.locator(selector);
  const value = selector => el(selector).inputValue();
  const first = () => el("#rows tr").first().innerText();
  const click = selector => el(selector).click();
  const fit = async prefix => {
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({width,height:950});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), prefix + width);
      assert(await page.evaluate(() => [...document.querySelectorAll("dialog[open]")]
        .every(d => d.scrollWidth <= d.clientWidth)), "dialog overflow " + prefix + width);
      if ([390,1440].includes(width)) await page.screenshot({path:"data/normalized/"+prefix+width+".png"});
    }
    await page.setViewportSize({width:1440,height:980});
  };
  assert.equal(await el("#calendar button").count(),24);
  await fit("discover");
  await el("#order").selectOption("leads");
  assert.match(await el("#calendar button").first().innerText(), /Canadian.*8 lead changes/is);
  await click('[data-story="12"]');
  assert.equal(await value("#lap"),"34");
  assert.equal(await value("#driverA"),"HUL");
  assert.equal(await el("#heat button").count(),52);
  await click("#peak");
  assert.equal(await value("#lap"),await el("#peak").getAttribute("data-lap"));
  await click("#home");
  await click("#shuffle");
  assert(await el("#chart").isVisible());
  await click("#home");
  await click("#drivers");
  assert.equal(await el("#person option").count(),21);
  await el("#person").selectOption("HUL");
  assert.equal(await el("#rounds button").count(),24);
  await click("#evidence");
  assert.match(await el("#selected").innerText(), /Hülkenberg/);
  await page.keyboard.press("Escape");
  await fit("season");
  await click('#rounds [data-round="12"]');
  assert.equal(await value("#driverA"),"HUL");
  assert.equal(await value("#driverB"),"BOR");
  assert.match(await el("#pov").innerText(),/HUL.*P11/s);
  await el("#lap").press("End");
  assert.match(await el("#pov").innerText(),/P3.*8 places gained/s);
  await click("#theatre");
  assert(await el("#viewer.stage").isVisible());
  await click("#theatre");
  await click("#forward");
  assert.equal(await value("#driverA"),"HUL");
  await click("#follow");
  await click("#home");
  await click('[data-story="15"]');
  await click("#previous");
  await click("#play");
  await page.waitForFunction(() => document.getElementById("lap").value === "64");
  assert.equal(await el("#play").getAttribute("aria-label"), "Play");
  assert.match(await el("#turn").innerText(), /Norris/);
  await click("#turn");
  assert.equal(await el("#branch").evaluate(root => root.scrollWidth<=root.clientWidth),true);
  assert.equal(await el("#case option").count(),10);
  assert.equal(await el("#place option").count(),18);
  assert(await el("#rewrite").isDisabled());
  await el("#place").selectOption("4");
  await click("#accept");
  await click("#rewrite");
  const effect = () => el("#consequence").innerText();
  assert.match(await effect(),/423.*435/s);
  await click('[data-impact="teams"]');
  assert.match(await effect(),/833.*845/s);
  await click('[data-impact="race"]');
  assert.match(await effect(),/Ocon.*P10.*P11/s);
  await fit("butterfly");
  assert(await el("#atLap").evaluate(button => button.clientHeight < 42), "lap link wraps vertically");
  await el("#case").selectOption("1");
  assert(await el("#rewrite").isDisabled());
  assert.equal(await effect(),"");
  await click("#atLap");
  assert.equal(await value("#race"),"2");
  assert.equal(await value("#lap"),"4");
  assert.equal(await value("#driverA"),"ALO");
  await click("#home");
  await click("#playQuiz");
  let seen = new Set();
  for (let i=1; i<=5; i++) {
    const round = +await el("#quiz").getAttribute("data-round");
    const start = +await el("#quiz").getAttribute("data-start");
    seen.add(round);
    assert.equal(await el("#picks button").count(),3);
    assert.equal(await el("#reveal").innerText(),"");
    assert(await el("#replayAnswer").isHidden());
    const winner = await page.evaluate(({round,start}) => {
      const race = JSON.parse(document.getElementById("archive").textContent).races[round-1];
      const ids = Array.from(document.querySelectorAll("#picks button"),b => b.dataset.pick);
      const drivers = race.drivers.filter(d => ids.includes(d.code));
      return drivers.sort((a,b) => a.laps[start+4][0]-b.laps[start+4][0])[0].code;
    },{round,start});
    if (i===1) await fit("challenge");
    await click('#picks [data-pick="'+winner+'"]');
    assert.equal(await el("#picks button:disabled").count(),3);
    assert.match(await el("#reveal").innerText(),new RegExp(winner));
    assert.match(await el("#score").innerText(),new RegExp("Streak "+i,"i"));
    if(i<5) await click("#another");
  }
  assert.equal(seen.size,5);
  assert.match(await el("#score").innerText(),/5 \/ 5/);
  await click("#replayAnswer");
  assert(await el("#viewer").isVisible());
  await click("#home");
  await click("#watch");
  assert.equal(await el("#race option").count(), 24);
  assert.equal(await el("#track").evaluate(node => getComputedStyle(node).stroke), "rgb(193, 255, 67)");
  assert.equal(await el(".map use").count(), 0, "second stroke obscures the circuit");
  assert.match(await el("#race option").nth(20).innerText(), /São Paulo/);
  assert.match(await el("#race option").first().innerText(), /Australian GP/);
  assert.match(await el("#lapStory").innerText(), /HAM.*lead/i);
  assert.match(await el("#moments .here").first().innerText(), /Hamilton/);
  assert(await el("#moments").evaluate(node => node.scrollTop > 0));
  await el("#chart").hover({position: {x: 30, y: 60}});
  assert.match(await el("#preview").innerText(), /Lap 1.*NOR.*VER/s);
  await page.mouse.move(0,0);
  assert.equal(await value("#lap"), "46");
  assert.match(await first(), /HAM.*1:36\.714/s);
  assert.match(await el("#rows").innerText(), /VER.*PIT/s);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({width, height: 980});
    await page.screenshot({path: `data/normalized/room-${width}.png`, fullPage: true});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "overflow " + width);
  }
  await el("#lap").press("ArrowRight");
  assert.match(await first(), /NOR/);
  await el("#previous").click();
  assert.equal(await value("#lap"), "46");
  await el("#play").click();
  await page.waitForFunction(() => +document.querySelector("#lap").value > 46);
  await el("#play").click();
  await el("#moments button").first().click();
  assert.equal(await value("#lap"), "1");
  await el("#evidence").click();
  assert.match(await el("#sources").innerText(), /1145/);
  assert.match(await el("#sources").innerText(), /846/);
  await page.keyboard.press("Escape");
  await page.setViewportSize({width: 1280, height: 800});
  let observed = 0;
  for (let round = 1; round <= 24; round++) {
    await el("#race").selectOption(String(round));
    assert.equal(await el("#rows tr").count(), 20);
    assert.match(await el("#track").getAttribute("d"), /^M/);
    assert.match(await el("#official").getAttribute("href"), /formula1\.com.*race-result/);
    observed += await page.evaluate(() => {
      const slider = document.querySelector("#lap");
      let count = 0;
      for (let n=1; n<=Number(slider.max); n++) {
        slider.value = n;
        slider.dispatchEvent(new Event("input"));
        const rows = [...document.querySelectorAll("#rows tr")];
        if (rows.length !== 20 || rows[0].cells[0].textContent !== "1") throw Error("No leader on lap " + n);
        for (const row of rows) {
          const time = row.cells[2].textContent;
          if (time === "—") continue;
          if (!/^\d+:\d\d\.\d{3}$/.test(time)) throw Error("Bad time " + time);
          count++;
        }
      }
      return count;
    });
    for (const key of ["Home", "End"]) {
      await el("#lap").press(key);
      assert.equal(await value("#lap"), key === "Home" ? "1" : await el("#lap").getAttribute("max"));
      assert.match(await first(), /^1\s/);
      assert.doesNotMatch(await el("main").innerText(), /undefined|NaN/);
    }
    if (round === 2) {
      await el("#result").click();
      assert.equal(await el("#rows tr").filter({hasText: "DSQ"}).count(), 3);
      await el("#timing").click();
      await el("#rows button").filter({hasText:"HAM"}).click();
      assert.equal(await value("#driverA"), "HAM");
      await el("#driverB").selectOption("LEC");
      assert.match(await el("#compare").innerText(), /Leclerc/);
    }
    if (round === 15) assert.match(await el("#rows").innerText(), /NOR.*—/s);
    if (round === 22) {
      await el("#result").click();
      assert.equal(await el("#rows tr").filter({hasText:"DSQ"}).count(), 2);
    }
  }
  assert.equal(observed, 26657);
  assert.deepEqual(errors, []);
  console.log("Race Room passed 24 races, five widths, controls, classifications and offline checks");
} finally {
  await browser.close();
}
