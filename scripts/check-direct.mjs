import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({hasTouch:true,reducedMotion:"reduce",viewport:{width:1440,height:900}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(6000);
  const el=id=>page.locator("#"+id);
  const phase=name=>page.locator('#gp[data-phase="'+name+'"]').waitFor();
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  await el("enterGP").click();
  await phase("grid");
  assert.match(await el("enterGP").textContent(),/Direct GP/);
  assert.match(await el("gpDraw").innerText(),/skip qualifying/i);
  assert.match(await el("gpStart").innerText(),/qualifying/i);
  await page.evaluate(()=>{
    const gp=grandPrix,grid=gp.grid,step=gp.step;
    window.draws=0;
    window.starts=[];
    gp.grid=(tyre,view,time,options)=>grid(tyre,view,time,{...options,random:()=>draws++?0.99:0});
    // Run every physics step. Use the full assist and brake at the displayed target.
    gp.step=(s,input,dt)=>{
      if(!s.elapsed)starts.push({solo:!!s.targets,slot:s.drawnSlot,tyre:s.player.tyre,gas:input.gas});
      const p=s.player,target=gp.sample(p.distance).target*gp.grip(p);
      step(s,{gas:p.speed<=target,brake:p.speed>target+1},dt);
    };
    const raf=requestAnimationFrame.bind(window);
    let time=performance.now();
    window.requestAnimationFrame=fn=>raf(()=>fn(time+=145));
  });
  await el("gpEasy").click();
  await el("gpSoft").click();
  await el("gpOverhead").click();
  const fits=async (panel,button)=>assert(await el(button).evaluate((b,id)=>{
    const box=document.getElementById(id).getBoundingClientRect(),r=b.getBoundingClientRect();
    return r.top>=box.top && r.bottom<=box.bottom;
  },panel),button+" clipped at "+page.viewportSize().width);
  for(const [width,height] of [[1440,900],[320,700],[844,390],[390,844]]){
    await page.setViewportSize({width,height});
    assert(await el("gpGrid").evaluate(e=>e.scrollWidth<=e.clientWidth));
    await fits("gpGrid","gpDraw");
    await fits("gpGrid","gpStart");
    await fits("gpGrid","gpViews");
    await fits("gpGrid","meetEngineer");
    await page.screenshot({path:"data/normalized/direct-setup-"+width+".png"});
  }
  await el("gpDraw").tap();
  await phase("qualified");
  assert.match(await el("gpStatus").innerText(),/P1\b/);
  assert.match(await el("gpSummary").innerText(),/random/i);
  assert.doesNotMatch(await el("gpSummary").innerText(),/your lap|\d:\d\d/);
  assert(await el("gpResultCall").isHidden());
  const rows=page.locator("#gpSummary li");
  const before=await rows.allInnerTexts();
  assert.equal(before.length,8);
  assert.match(before[0],/YOU/);
  for(const [width,height] of [[320,700],[390,844],[844,390],[1440,900]]){
    await page.setViewportSize({width,height});
    assert(await el("gpResult").evaluate(e=>e.scrollWidth<=e.clientWidth));
    await fits("gpResult","gpRace");
    await page.screenshot({path:"data/normalized/direct-grid-"+width+".png"});
  }
  await el("gpRace").click();
  await phase("drive");
  await el("gpPause").click();
  await el("gpRestart").click();
  await phase("qualified");
  assert.deepEqual(await rows.allInnerTexts(),before);
  assert.equal(await page.evaluate(()=>draws),1);
  await page.keyboard.down("KeyW");
  await el("gpRace").click();
  await page.locator('#gp[data-phase="flag"]').waitFor({timeout:120000});
  await page.keyboard.up("KeyW");
  assert.deepEqual(await page.evaluate(()=>starts),Array(2).fill({solo:false,slot:1,tyre:"soft",gas:false}));
  await el("gpTiming").click();
  assert(await el("gpChequered").isVisible());
  assert.match(await el("gpPersonal").innerText(),/Started P1/);
  assert.equal(await page.locator(".lapRow").count(),3);
  assert.equal(await page.locator("#gpPersonal .sectorCell").count(),9);
  assert.doesNotMatch(await el("gpPersonal").innerText(),/\+\s*\+/);
  await page.screenshot({path:"data/normalized/direct-sectors.png"});
  assert.equal(await rows.count(),8);
  await el("gpRestart").click();
  await el("gpDraw").click();
  await phase("qualified");
  assert.match(await el("gpStatus").innerText(),/P8/);
  assert.match(await rows.last().innerText(),/YOU/);
  await el("gpQuit").click();
  assert.deepEqual(errors,[]);
  console.log("Direct GP passed at four sizes, P1 restart, full race, timing and fresh P8 draw");
}finally{await browser.close();}
