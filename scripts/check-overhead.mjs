import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el=id=>page.locator("#"+id);
  await el("enterGP").click();
  await el("gpOverhead").click();
  await el("gpStart").click();
  assert(await el("gpBend").isVisible());
  assert.match(await el("gpBend").innerText(),/Right.*m/i);
  // Hold a close pack at the first braking zone for reproducible layout checks.
  await page.evaluate(()=>{
    const gp=grandPrix;
    const race=gp.grid("medium","assisted",56);
    gp.step=s=>{
      Object.assign(s,race);
      delete s.targets;
      for(const [i,c] of s.cars.entries()){
        c.distance=285+(s.cars.indexOf(s.player)-i)*8;
        c.speed=70;c.gear=7;c.braking=i%2===0;
      }
    };
  });
  await page.waitForFunction(()=>document.getElementById("gpSpeed").textContent==="252");
  assert.match(await el("gpBend").innerText(),/Right.*m/i);
  assert.match(await el("gpCoach").innerText(),/BRAKE/);
  for(const [width,height] of [[1440,900],[390,844],[844,390],[320,700]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(120);
    assert(await el("gpBend").evaluate(n=>{
      const b=n.getBoundingClientRect();
      return b.left>=0 && b.right<=innerWidth && ["gpMap","gpTools","gpClock","gpCoach","gpBoard","gpDriverTools"].every(id=>{
        const a=document.getElementById(id).getBoundingClientRect();
        return b.left>=a.right || b.right<=a.left || b.top>=a.bottom || b.bottom<=a.top;
      });
    }),"turn cue overlaps dashboard at "+width);
    await page.screenshot({path:"data/normalized/overhead-"+width+".png"});
  }
  await el("gpPause").click();
  await el("gpRestart").click();
  await el("gpRestart").click();
  await el("gpDriver").click();
  await el("gpStart").click();
  assert(await el("gpBend").isHidden());
  assert.deepEqual(errors,[]);
  console.log("Overhead camera, bend approach, controls and layout checks passed");
} finally {await browser.close();}
