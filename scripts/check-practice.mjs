import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,reducedMotion:"no-preference"});
  const errors=[];
  page.on("pageerror",e=>{console.error(e);errors.push(e.message);});
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(15000);
  const el=id=>page.locator("#"+id),click=id=>el(id).click();
  const phase=name=>page.locator('#gp[data-phase="'+name+'"]').waitFor();
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  await click("enterGP");
  assert(await el("gpPractice").isHidden());
  await click("gpExit");
  const weekend=async()=>{
    await click("enterWeekend");
    await click("briefBack");
    await phase("grid");
    assert(await el("gpPractice").isVisible(),"weekend offers free practice");
    assert.doesNotMatch(await el("gpFormat").innerText(),/best/i);
  };
  await weekend();
  await page.evaluate(()=>{
    const gp=grandPrix,step=gp.step,raf=requestAnimationFrame.bind(window);
    let clock=performance.now();
    window.requestAnimationFrame=fn=>fn.name==="tick"?raf(()=>fn(clock+=140)):raf(fn);
    window.starts=[];
    gp.step=(s,input,dt)=>{
      const p=s.player;
      if(!s.elapsed)starts.push([!!s.practice,s.mode,p.tyre,p.energy,p.distance,p.times.length,s.cars.length]);
      if(window.practiceTestTime){
        const sector=p.splits.length+1;
        p.distance=gp.length*sector/3-.2;
        p.speed=48;
        s.elapsed=window.practiceTestTime*sector/3;
        if(sector===3)window.practiceTestTime=0;
      }
      step(s,input,dt);
    };
  });
  const complete=async seconds=>{
    await page.evaluate(t=>window.practiceTestTime=t,seconds);
    await phase("grid");
    assert(await el("gpRace").isHidden());
    assert(await el("gpInterview").isHidden());
    assert(await el("gpResultCall").isHidden());
    assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes("harbour.")&&!k.endsWith(".setup")).length),0);
  };
  await click("gpPractice");
  await phase("preparation");
  assert.match(await el("gpTrack").getAttribute("aria-label"),/practice/i);
  await click("gpSkip");
  await phase("drive");
  assert.match(await el("gpPlace").innerText(),/practice/i);
  await page.waitForFunction(()=>starts.length===1);
  await click("gpPause");
  assert.match(await el("gpStatus").innerText(),/practice/i);
  await click("gpRestart");
  await phase("grid");
  assert.doesNotMatch(await el("gpFormat").innerText(),/best/i);
  await click("gpPractice");
  await phase("drive");
  await complete(54);
  assert.match(await el("gpFormat").innerText(),/best.*0:54/i);
  await click("gpSoft");
  await click("gpOverhead");
  await page.setViewportSize({width:390,height:844});
  await el("gpPractice").tap();
  await phase("drive");
  assert.match(await el("gpOrder").innerText(),/0:54/);
  await complete(58);
  assert.equal(await page.locator("#gpPracticeSplits .sectorCell").count(),3);
  assert.doesNotMatch(await el("gpPracticeSplits").innerText(),/\+\s*\+/);
  assert.match(await el("gpFormat").innerText(),/0:58.*best.*0:54/is);
  await page.screenshot({path:"data/normalized/practice-return.png"});
  await click("gpStart");
  await phase("drive");
  assert.equal(await el("gpPlace").innerText(),"QUALI");
  await page.evaluate(()=>window.practiceTestTime=60);
  await phase("qualified");
  assert.match(await el("gpSummary").innerText(),/1:00/);
  assert.deepEqual(await page.evaluate(()=>starts),[
    [true,"driver","medium",.68,0,0,1],[true,"driver","medium",.68,0,0,1],
    [true,"assisted","soft",.68,0,0,1],[false,"assisted","soft",.68,0,0,1]
  ]);
  await click("gpQuit");
  await page.emulateMedia({reducedMotion:"reduce"});
  await weekend();
  await click("gpStart");
  await phase("lights");
  assert.equal(await el("gpPlace").innerText(),"QUALI");
  assert.deepEqual(errors,[]);
  console.log("Weekend practice, abort, two laps, best, setup changes, qualifying reset and re-entry passed");
}finally{await browser.close();}
