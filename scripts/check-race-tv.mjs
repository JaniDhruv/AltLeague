import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"no-preference"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(7000);
  const el=id=>page.locator("#"+id),click=id=>el(id).click();
  const shot=name=>page.screenshot({path:"data/normalized/broadcast-"+name+".png"});
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  // Stop only the race clock. Feed the real controller repeatable inputs.
  await page.evaluate(()=>{
    const gp=grandPrix,grid=gp.grid,raf=requestAnimationFrame.bind(window);
    let tick,t=0;
    window.requestAnimationFrame=fn=>fn.name==="tick"?(tick=fn,0):raf(fn);
    window.drive=n=>{for(let i=0;i<n;i++)tick(t+=100);};
    gp.grid=(tyre,mode,lap,options)=>window.testGP=grid(tyre,mode,lap,{...options,random:()=>.51});
  });
  const advance=n=>page.evaluate(n=>drive(n),n);
  await click("enterGP");
  await click("gpSoft");
  await click("gpDraw");
  const grid=page.locator("#gpSummary .lineup li");
  assert.equal(await grid.count(),8);
  const expected=await page.evaluate(()=>testGP.cars.map(c=>[c.name,c.tyre,c.color]));
  for(const [i,[name,tyre,paint]] of expected.entries()){
    const item=grid.nth(i);
    assert.match(await item.innerText(),new RegExp("P"+(i+1)+"\\s*"+name));
    assert.equal(await item.locator("abbr").getAttribute("title"),tyre+" tyres");
    assert.equal(await item.evaluate(e=>e.style.getPropertyValue("--paint").trim()),paint);
  }
  assert(await grid.nth(4).evaluate(e=>e.classList.contains("you")));
  assert(await grid.last().evaluate(e=>getComputedStyle(e).animationName!=="none"));
  await page.emulateMedia({reducedMotion:"reduce"});
  assert(await grid.last().evaluate(e=>e.getAnimations().length===0));
  await shot("grid");
  await click("gpRestart");
  await click("gpStart");
  await advance(34);
  await page.evaluate(()=>{
    const step=grandPrix.step;
    grandPrix.step=(s,input,dt)=>{
      s.player.distance=grandPrix.length-.1;s.player.speed=42;s.elapsed=57;
      grandPrix.step=step;step(s,input,dt);
    };
    drive(1);
  });
  assert.equal(await grid.count(),8);
  assert.equal(await grid.locator("time").count(),8);
  await click("gpRace");
  await advance(34);
  const tower=page.locator("#gpOrder .tvRow");
  assert.equal(await tower.count(),8);
  await page.evaluate(()=>{
    testGP.cars.forEach((c,i)=>{c.distance=300-24*i;c.speed=30;});
    testGP.elapsed=10;
    drive(1);
  });
  assert.match(await tower.nth(1).innerText(),/\+\d+\.\d/);
  assert.equal(await page.locator("#gpOrder .you").count(),1);
  for(const [width,height] of [[320,640],[390,844],[844,390],[1366,768]]){
    await page.setViewportSize({width,height});
    await shot("tower-"+width);
    assert(await tower.last().isVisible());
    assert(await el("gpBoard").evaluate(board=>{
      const a=board.getBoundingClientRect();
      return ["gpClock","gpDash","gpCoach","gpCall","gpTools","gpPad"].every(id=>{
        const b=document.getElementById(id).getBoundingClientRect();
        return !b.width || a.right<=b.left || a.left>=b.right || a.bottom<=b.top || a.top>=b.bottom;
      });
    }),"tower overlap at "+width);
  }
  await page.evaluate(()=>{
    const a=testGP.cars[0];
    a.times.push(52.345);a.lastLine=52.345;testGP.elapsed=52.345;
    drive(1);
  });
  assert.equal(await el("gpFlash").getAttribute("data-event"),"fastest");
  assert.match(await el("gpFlash").innerText(),/0:52\.345/);
  await shot("fastest");
  await page.evaluate(()=>{
    const p=testGP.player;
    const field=testGP.cars.filter(c=>c!==p);
    field.splice(4,0,p);
    testGP.elapsed=60;
    field.forEach((c,i)=>{c.distance=400-24*i;c.speed=0;});
    drive(7);
    p.distance=340;
    drive(7);
  });
  assert.equal(await el("gpFlash").getAttribute("data-event"),"pass");
  assert.match(await el("gpFlash").innerText(),/P5.*→.*P4/);
  await shot("pass");
  await page.evaluate(()=>{
    const p=testGP.player;
    p.times=[56,55];p.splits=Array.from({length:6},()=>({ms:18000,delta:null,mark:"base"}));
    p.lastLine=testGP.elapsed=111;drive(1);
  });
  assert.match(await el("gpFlash").innerText(),/final lap/i);
  assert.match(await el("gpFlash").innerText(),/3 sectors/i);
  await page.setViewportSize({width:390,height:844});
  await shot("final");
  await page.evaluate(()=>{
    testGP.player.splits.push({ms:18000,delta:0,mark:"equal"});
    drive(1);
  });
  assert.match(await el("gpFlash").innerText(),/2 sectors/i);
  await page.setViewportSize({width:1366,height:768});
  await page.evaluate(()=>{
    const s=testGP;
    s.elapsed=161;
    for(const [i,c] of s.cars.entries()){
      c.times=[55+i/10,54];c.lastLine=c.times[0]+54;
      c.distance=grandPrix.length*3-25-i*12;c.speed=47;
    }
    s.player.distance=grandPrix.length*3-.1;
    drive(1);
  });
  await click("gpTiming");
  assert.match(await el("gpAward").innerText(),/driver of the day/i);
  assert.match(await el("gpAward").innerText(),/spread/i);
  assert.match(await el("gpAward").innerText(),/P\d.*→.*P\d/);
  const award=await el("gpAward").innerText();
  await shot("award");
  await click("gpReplayFinish");
  await click("gpTiming");
  assert.equal(await el("gpAward").innerText(),award);
  assert.deepEqual(errors,[]);
  console.log("Broadcast checks passed");
}finally{await browser.close();}
