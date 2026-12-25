import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser = await chromium.launch(process.env.CHROME_PATH ?
  {executablePath:process.env.CHROME_PATH} : {channel:"chrome"});
try {
  const page = await browser.newPage({viewport:{width:1440,height:960}});
  page.setDefaultTimeout(2500);
  const errors = [];
  page.on("pageerror",e => errors.push(e.message));
  page.on("request",r => { if (r.url().startsWith("http")) errors.push(r.url()); });
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el = s => page.locator(s);
  const click = s => el(s).click();
  const select = (s,v) => el(s).selectOption(String(v));
  const content = s => el(s).innerText();
  async function fit(name) {
    for(const width of [1440,390,320,768,1120]) {
      await page.setViewportSize({width,height:960});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        [...document.querySelectorAll("dialog[open]")].every(d=>d.scrollWidth<=d.clientWidth)),name+" overflow "+width);
      if ([1440,390].includes(width)) await page.screenshot({path:"data/normalized/"+name+width+".png"});
    }
    await page.setViewportSize({width:1440,height:960});
  }
  await click("#heist");
  assert.match(await content("#progress"),/0 of 5/);
  async function attempt(index,place) {
    await select("#target",index);
    await select("#finishPick",place);
    await click("#tryFinish");
  }
  await attempt(0,4);
  assert.match(await content("#verdict"),/Norris/);
  assert.match(await content("#progress"),/0 of 5/);
  await attempt(4,2);
  await attempt(4,2);
  assert.match(await content("#progress"),/1 of 5/);
  assert.match(await content("#realities"),/423.*421.*420/s);
  await attempt(7,2);
  assert.match(await content("#verdict"),/countback.*8.*7/is);
  await fit("heist");
  await attempt(7,1);
  await attempt(5,2);
  await attempt(6,1);
  assert.match(await content("#progress"),/5 of 5/);
  await page.reload();
  await click("#heist");
  assert.match(await content("#progress"),/5 of 5/);
  await click("#resetHeist");
  assert.match(await content("#progress"),/0 of 5/);
  await click("#home");
  await click("#studio");
  await click("#tree");
  await page.evaluate(()=>localStorage.removeItem("altleague.2025.timelines"));
  await page.reload();
  await click("#studio");
  await click("#tree");
  await select("#change",0);
  await select("#assumed",4);
  await click("#fork");
  assert.match(await content("#parallel"),/435/);
  await click("#fork");
  assert.match(await content("#warning"),/already/);
  await select("#change",1);
  await select("#assumed",10);
  await click("#fork");
  assert.equal(await el("#branches button").count(),3);
  await click("#teamView");
  assert.match(await content("#parallel"),/845/);
  await click("#branches button:first-child");
  await select("#scheme","custom");
  await el("#points").fill("10,20");
  await click("#applyRules");
  assert.match(await content("#warning"),/descending/);
  await el("#points").fill("1");
  await click("#applyRules");
  assert.equal(await el("#branches button").count(),4);
  await click("#driverView");
  await fit("tree");
  await page.reload();
  await click("#studio");
  await click("#tree");
  assert.equal(await el("#branches button").count(),4);
  await click("#home");
  await click("#atlas");
  assert.equal(await el("#venue option").count(),24);
  await select("#venue",12);
  assert.match(await content("#destination"),/Silverstone/);
  assert(await el("#earth").evaluate(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(x=>x>0)));
  await fit("atlas");
  await click("#film");
  assert.match(await content("#scene"),/British/);
  await click("#nextScene");
  assert.match(await content("#scene"),/Hülkenberg/);
  await click("#jumpScene");
  assert.equal(await el("#lap").inputValue(),"34");
  await click("#home");
  await click("#drivers");
  await click("#rivals");
  await select("#rivalA","lando-norris");
  await select("#rivalB","max-verstappen");
  assert.match(await content("#versus"),/423.*421/s);
  assert.equal(await el("#duelRows tr").count(),30);
  await fit("rivals");
  const download = page.waitForEvent("download");
  await click("#card");
  const file = await download;
  assert.match(file.suggestedFilename(),/NOR-VER.*png/);
  assert.equal(await file.failure(),null);
  await click("#teams");
  await select("#constructor","mclaren");
  assert.match(await content("#contributors"),/833.*423.*410/s);
  await select("#constructor","red-bull");
  assert.match(await content("#contributors"),/Lawson/);
  assert.match(await content("#contributors"),/Tsunoda/);
  await click("#home");
  await click("#daily");
  await fit("daily");
  for (let i=0;i<3;i++) {
    assert.equal(await el("#answers button").count(),4);
    await el("#answers button").first().click();
    assert.equal(await el("#answers button:disabled").count(),4);
    assert.match(await content("#explain"),/2025/);
    if(i<2) await click("#nextPuzzle");
  }
  const tally = await content("#tally");
  assert.match(tally,/3 played/);
  await page.reload();
  await click("#daily");
  assert.equal(await content("#tally"),tally);
  await page.keyboard.press("Escape");
  assert.deepEqual(errors,[]);
  console.log("Fan acceptance checks passed.");
} finally {
  await browser.close();
}
