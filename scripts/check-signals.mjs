import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(8000);
  const el=id=>page.locator("#"+id),click=id=>el(id).click();
  const phase=name=>page.locator('#gp[data-phase="'+name+'"]').waitFor();
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  // Stop the driving clock so every capture uses the same crossing.
  await page.evaluate(()=>{
    const gp=grandPrix,advance=gp.step,raf=requestAnimationFrame.bind(window);
    let t=0,tick;
    window.requestAnimationFrame=fn=>fn.name==="tick"?(tick=fn,0):raf(fn);
    window.frames=n=>{for(let i=0;i<n;i++)tick(t+=100);};
    gp.step=(s,input,dt)=>{window.session=s;advance(s,input,dt);};
  });
  const frames=n=>page.evaluate(n=>frames(n),n);
  await click("enterGP");
  await click("gpStart");
  await phase("lights");
  assert(await el("gpSectors").isVisible(),"timing strip missing");
  await frames(34);
  await page.evaluate(()=>{
    const p=session.player;
    p.distance=grandPrix.length/3-.1;p.speed=30;session.elapsed=5;
    frames(1);
  });
  assert.match(await el("gpSectors").innerText(),/BEST/);
  await page.evaluate(()=>{
    const p=session.player;
    p.distance=grandPrix.length-.1;p.speed=30;session.elapsed=55;
    frames(1);
  });
  await phase("qualified");
  assert.equal(await page.locator("#gpSummary .sectorCell").count(),3);
  await click("gpRace");
  await phase("lights");
  assert.doesNotMatch(await el("gpSectors").innerText(),/BEST/);
  await frames(34);
  await page.evaluate(()=>{
    const p=session.player;
    p.distance=grandPrix.length/3-.1;p.speed=30;session.elapsed=18;
    p.personal=[19000];session.sectorTargets[0]=17000;
    frames(1);
  });
  assert.match(await el("gpSectors").innerText(),/PB/);
  assert.match(await el("gpSectors").innerText(),/-0\.99/);
  for(const [width,height] of [[1440,900],[390,844],[320,700],[844,390]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>frames(1));
    await page.screenshot({path:"data/normalized/signals-"+width+".png"});
    assert(await el("gpSectors").evaluate(strip=>{
      const a=strip.getBoundingClientRect();
      return a.left>=0 && a.right<=innerWidth && strip.scrollWidth<=strip.clientWidth &&
        ["gpClock","gpCoach","gpCall","gpTools","gpMap","gpDash","gpBend"].every(id=>{
          const b=document.getElementById(id).getBoundingClientRect();
          return b.width===0 || a.right<=b.left || a.left>=b.right || a.bottom<=b.top || a.top>=b.bottom;
        });
    }),"sector strip collision "+width);
  }
  assert.deepEqual(errors,[]);
  console.log("Live sector colours, gaps, qualifying, session reset and four HUD sizes passed");
}finally{await browser.close();}
