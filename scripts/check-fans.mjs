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
  assert.deepEqual(errors,[]);
  console.log("Fan acceptance checks passed.");
} finally {
  await browser.close();
}
