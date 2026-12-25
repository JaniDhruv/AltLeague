import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH ?
  {executablePath:process.env.CHROME_PATH} : {channel:"chrome"});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{ if(r.url().startsWith("http")) errors.push(r.url()); });
  page.setDefaultTimeout(3000);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const get=id=>page.locator("#"+id);
  const click=id=>get(id).click();
  assert(await get("circuitView").isVisible(),"opening chase");
  const first=await get("circuitView").evaluate(c=>c.toDataURL());
  await page.waitForTimeout(250);
  assert.notEqual(await get("circuitView").evaluate((c,before)=>c.toDataURL()===before,first),true);
  async function shot(name,width) {
    await page.setViewportSize({width,height:width===1440?900:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:"data/normalized/"+name+width+".png"});
  }
  for(const w of [1440,390,320,768,1440]) await shot("opening",w);
  assert.equal(await get("soundDash").getAttribute("aria-pressed"),"false");
  await click("soundDash");
  assert.equal(await get("soundDash").getAttribute("aria-pressed"),"true");
  await click("startDash");
  assert.equal(await page.locator("#lamps i").count(),5);
  await page.waitForFunction(()=>document.getElementById("sprint").dataset.phase==="drive",null,{timeout:7000});
  await page.waitForFunction(()=>document.getElementById("message").textContent.includes("Pull alongside"),null,{timeout:8500});
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(420);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("Space");
  await page.waitForFunction(()=>document.getElementById("meters").textContent.startsWith("P1"),null,{timeout:6500});
  await page.keyboard.up("Space");
  await shot("inrace",1440);
  await click("holdDash");
  assert.equal(await get("sprint").getAttribute("data-phase"),"pause");
  await click("continueDash");
  await shot("inrace",390);
  await page.waitForFunction(()=>document.getElementById("sprint").dataset.phase==="flag",null,{timeout:47000});
  assert.match(await get("afterDash").innerText(),/P18/);
  assert.match(await get("afterDash").innerText(),/made the pass/);
  assert(await get("celebration").isVisible());
  await click("soundDash");
  assert.equal(await get("soundDash").getAttribute("aria-pressed"),"false");
  await shot("after",390);
  await click("impactDash");
  assert(await get("branch").isVisible());
  assert.equal(await get("case").inputValue(),"0");
  await page.keyboard.press("Escape");
  await click("leaveDash");
  await page.setViewportSize({width:1440,height:900});
  await click("nextEpisode");
  assert.match(await get("sprint").innerText(),/Imola/i);
  await click("startDash");
  await page.keyboard.press("Escape");
  await click("quitDash");
  assert.equal(await get("sprint").getAttribute("data-phase"),"intro");
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.reload();
  assert.equal(await get("animateDash").getAttribute("aria-pressed"),"false");
  assert.deepEqual(errors,[]);
  console.log("Opening, animated chase, pause, flag, scenario handoff and reduced motion passed.");
} finally {await browser.close();}
