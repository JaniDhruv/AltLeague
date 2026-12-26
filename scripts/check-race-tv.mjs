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
  assert.deepEqual(errors,[]);
  console.log("Broadcast checks passed");
}finally{await browser.close();}
