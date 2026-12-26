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
  const lineup=n=>el("#lineup").selectOption(String(n));
  assert.equal(await el('[data-pass="NOR"] .formStrip i').count(),5);
  await click('[data-pass="NOR"]');
  assert.equal(await el("#passResults button").count(),24);
  assert.match(await text("#passRecord"),/7 wins.*18 podiums/i);
  await click('#passResults [data-round="22"]');
  assert.equal(await el("#passRound").inputValue(),"22");
  assert.match(await text("#passResult"),/DISQUALIFIED|DSQ/i);
  await click("#pinDriver");
  await fit("driver-card");
  await page.reload();
  await click("#paddock");
  assert.match(await text('[data-pass="NOR"]'),/★/);
  await click('[data-bay="red-bull"]');
  await click('[data-pass="LAW"]');
  assert.equal(await el("#passResults button").count(),2);
  await el("#passRound").selectOption("2");
  assert.equal(await el('#passResults [aria-pressed="true"]').getAttribute("data-round"),"2");
  await click("#followPass");
  assert.equal(await el("#driverA").inputValue(),"LAW");
  assert.equal(await el("#race").inputValue(),"2");
  await click("#paddock");
  assert.equal(await el("#weekends button").count(),24);
  await click('#weekends [data-week="2"]');
  assert.equal(await el("#lineup").inputValue(),"2");
  assert.match(await text("#teamFeed"),/LAW/);
  await click('[data-bay="ferrari"]');
  assert.match(await text("#weekTitle"),/0 GP pts.*12 sprint pts/i);
  assert.equal((await text("#teamFeed")).match(/DSQ/g)?.length,2);
  await click('[data-bay="red-bull"]');
  await lineup(3);
  assert.match(await text("#teamFeed"),/TSU/);
  await el("#weekends").scrollIntoViewIfNeeded();
  await fit("paddock-feed");
  await click('[data-feed="TSU"]');
  assert.equal(await el("#driverA").inputValue(),"TSU");
  assert.equal(await el("#driverB").inputValue(),"VER");
  await click("#paddock");
  await click('[data-bay="aston-martin"]');
  await lineup(9);
  assert(await el('[data-feed="STR"]').isDisabled());
  await lineup(0);
  assert(await el("#teamFeed").isHidden());
  assert.deepEqual(errors,[]);
  console.log("Broadcast checks passed");
} finally { await browser.close(); }
