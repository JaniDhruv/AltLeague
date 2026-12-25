import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser = await chromium.launch(process.env.CHROME_PATH ?
  {executablePath:process.env.CHROME_PATH} : {channel:"chrome"});
try {
  const page = await browser.newPage({viewport:{width:1440,height:980},reducedMotion:"reduce"});
  const errors = [];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{ if (r.url().startsWith("http")) errors.push(r.url()); });
  page.setDefaultTimeout(3000);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el = s=>page.locator(s);
  const click = s=>el(s).click();
  const text = s=>el(s).innerText();
  async function fit(name) {
    for(const width of [1440,1024,768,390,320]) {
      await page.setViewportSize({width,height:960});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        [...document.querySelectorAll("dialog[open]")].every(d=>d.scrollWidth<=d.clientWidth)),name+" overflow "+width);
      if ([1440,390].includes(width)) await page.screenshot({path:"data/normalized/"+name+width+".png"});
    }
    await page.setViewportSize({width:1440,height:980});
  }
  await click("#paddock");
  assert.equal(await el("#garages button").count(),10);
  assert.match(await text("#garage"),/McLaren/i);
  assert.match(await text("#garage"),/MCL39/);
  await fit("paddock");
  const snapshot = ()=>el("#showCar").evaluate(c=>c.toDataURL());
  const before = await snapshot();
  const box = await el("#showCar").boundingBox();
  await page.mouse.move(box.x+box.width*.4,box.y+box.height*.6);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.7,box.y+box.height*.54,{steps:8});
  await page.mouse.up();
  assert((await snapshot())!==before,"drag changes the camera");
  await click('[data-angle="overhead"]');
  assert.equal(await el('[data-angle="overhead"]').getAttribute("aria-pressed"),"true");
  await click("#turntable");
  assert.equal(await el("#turntable").getAttribute("aria-pressed"),"true");
  await click("#turntable");
  for (let i=0;i<10;i++) {
    await el("#garages button").nth(i).click();
    assert((await snapshot()).length>20000);
    assert.match(await text("#motor"),/V6/);
  }
  await click('[data-bay="ferrari"]');
  assert.match(await text("#garage"),/SF-25/);
  await click("#home");
  assert(await el("#garage").isHidden());
  await click("#paddock");
  assert.match(await text("#garage"),/SF-25/);
  assert.deepEqual(errors,[]);
  console.log("Paddock checks passed");
} finally { await browser.close(); }
