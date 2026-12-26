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
  page.setDefaultTimeout(6500);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el=id=>page.locator("#"+id);
  const click=id=>el(id).click();
  const phase=name=>page.locator('#gp[data-phase="'+name+'"]').waitFor();
  // check-gp drives an entire race. Here place each car just before or
  // after the line so we can inspect several specific outcomes quickly.
  await page.evaluate(()=>{
    const gp=grandPrix,advance=gp.step;
    gp.step=(s,input,dt)=>{
      if(!s.elapsed){
        const rank=window.finishRank;
        s.elapsed=s.targets?54:165;
        let next=1;
        s.cars.forEach(c=>{
          if(next===rank)next++;
          const pos=c===s.player?rank:next++;
          c.finish=pos<rank?165-(rank-pos)*1.234:null;
          c.distance=gp.length*s.laps+(rank-pos)*15-.25;
          c.times=s.targets?[]:c.finish?[55,54,c.finish-109]:[55,54];
          c.lastLine=s.targets?0:c.finish??109;
          c.speed=50;
          c.gear=5;
        });
      }
      advance(s,input,dt);
    };
    const raf=window.requestAnimationFrame.bind(window);
    let t=performance.now();
    window.requestAnimationFrame=fn=>raf(()=>fn(t+=145));
  });
  await click("enterGP");
  for(const position of [1,2,3,4,8,1]){
    const reduce=position===3;
    await page.emulateMedia({reducedMotion:reduce?"reduce":"no-preference"});
    await page.evaluate(rank=>window.finishRank=rank,position);
    await click("gpStart");
    await phase("qualified");
    assert.equal(await page.locator("#gpPodium .step").count(),0);
    await click("gpRace");
    await phase("flag");
    assert.equal(await el("gpResultCall").getAttribute("data-call"),
      position===1?"win":position<=3?"podium":"finish");
    const count=await page.locator("#gpPodium .step").count();
    assert.equal(count,position<=3?3:0);
    assert.equal(await el("gpPodium").isVisible(),position<=3);
    assert.equal(await page.locator("#gpPodium .cup").count(),position===1?1:0);
    if(position<=3){
      assert.match(await page.locator("#gpPodium .you").innerText(),new RegExp("P"+position));
      if(reduce)assert.equal(await el("gpPodium").evaluate(n=>n.getAnimations({subtree:true}).length),0);
      else await page.waitForTimeout(720);
    }
    const summary=await el("gpSummary").innerText();
    assert.doesNotMatch(summary,/m left|metres left/i);
    assert.match(summary,/2:\d{2}\.\d{3}/);
    assert.match(summary,/\+\d+\.\d{3}/);
    assert.equal(await page.locator("#gpClassification li").count(),8);
    assert.equal(await page.locator("#gpClassification .estimated").count(),8-position);
    assert.equal(await page.locator("#gpClassification .you .score").innerText(),String([25,18,15,12,10,8,6,4][position-1]));
    assert.match(await el("gpEarned").innerText(),new RegExp([25,18,15,12,10,8,6,4][position-1]+" pts","i"));
    for(const width of [1440,390,320]){
      await page.setViewportSize({width,height:width>400?900:844});
      assert(await el("gpResult").evaluate(n=>n.scrollWidth<=n.clientWidth));
      if(width!==320)await page.screenshot({path:"data/normalized/flag-p"+position+"-"+width+".png"});
    }
    await click("gpRestart");
    await phase("grid");
    assert.equal(await page.locator("#gpPodium .step").count(),0);
  }
  assert.deepEqual(errors,[]);
  console.log("Race classifications passed in desktop and mobile layouts.");
} finally {await browser.close();}
