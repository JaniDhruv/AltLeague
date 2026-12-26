import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"no-preference",hasTouch:true});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(6000);
  const el=id=>page.locator("#"+id);
  const click=id=>el(id).click();
  const phase=name=>page.locator('#gp[data-phase="'+name+'"]').waitFor();
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  assert(await el("enterWeekend").isVisible(),"Race weekend entry");
  assert.match(await el("enterGP").innerText(),/direct gp/i);
  assert(await el("harbourOutline").evaluate(path=>{
    const b=path.getBBox(),v=path.ownerSVGElement.viewBox.baseVal;
    return b.x-8>=v.x && b.y-8>=v.y && b.x+b.width+8<=v.x+v.width && b.y+b.height+8<=v.y+v.height;
  }),"circuit outline clipped");
  for(const width of [1440,320,390,844]){
    await page.setViewportSize({width,height:width===844?390:900});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await el("harbourEntry").screenshot({path:"data/normalized/harbour-entry-"+width+".png"});
  }
  // Stage the end of qualifying so every path earns exactly the same lap.
  // The independent check-gp run drives all the laps without this shortcut.
  await page.evaluate(()=>{
    const advance=grandPrix.step,score=grandPrix.classify;
    window.starts=[];
    window.scores=0;
    window.padHeld=false;
    navigator.getGamepads=()=>[{
      mapping:"standard",axes:[padHeld?1:0],
      buttons:Array.from({length:8},(_,i)=>({
        pressed:padHeld && [0,5,7].includes(i),value:padHeld && i===7?1:0
      }))
    }];
    grandPrix.classify=s=>{scores++;return score(s);};
    grandPrix.step=(s,input,dt)=>{
      if(!s.elapsed){
        starts.push(structuredClone({s,input}));
        if(s.targets){
          s.player.distance=grandPrix.length-.1;
          s.player.speed=45;
          s.elapsed=s.targets[2]+.15;
        }
      }
      advance(s,input,dt);
    };
  });
  const starts=()=>page.evaluate(()=>window.starts);
  const sessions=[];
  for(const route of ["full","skip","quick"]){
    await page.setViewportSize({width:route==="full"?390:1440,height:844});
    const before=(await starts()).length;
    if(route==="quick"){
      await click("enterGP");
      assert(await el("briefing").isHidden());
    }else{
      await el("enterWeekend").tap();
      await phase("briefing");
      assert(await el("gpStart").isHidden());
      assert(await el("gpHud").isHidden());
      assert.match(await el("briefBack").innerText(),/skip/i);
      if(route==="full"){
        await page.locator('#briefing:is([data-state="ended"],[data-state="unavailable"])').waitFor({timeout:21000});
        assert.equal(await el("briefing").getAttribute("data-state"),"ended");
        assert.equal(await el("briefing").getAttribute("data-scene"),"briefing");
        assert.match(await el("briefBack").innerText(),/setup/i);
        await page.screenshot({path:"data/normalized/weekend-end.png"});
      }
      assert.equal((await starts()).length,before);
      await page.evaluate(()=>window.padHeld=true);
      await page.keyboard.down("KeyW");
      await click("briefBack");
    }
    await phase("grid");
    assert.equal(await el("gpDraw").isVisible(),route==="quick");
    assert.equal(await el("gp").getAttribute("data-route"),route==="quick"?"quick":"weekend");
    assert(await el("briefVoice").evaluate(a=>a.paused));
    await click("gpHard");
    await click("gpOverhead");
    await click("gpSoft");
    await el("gpAssist").selectOption("full");
    if(await el("gpPaddles").getAttribute("aria-pressed")==="false")await click("gpPaddles");
    if(route==="full")await page.screenshot({path:"data/normalized/weekend-setup.png"});
    await click("gpStart");
    if(route!=="quick"){
      await phase("preparation");
      assert(await el("gpLights").isHidden());
      assert(await el("gpHud").isHidden());
      if(route==="skip")await click("gpSkip");
    }
    await phase("lights");
    assert.equal(await el("gpClock").innerText(),"0:00.00");
    if(route!=="quick")await page.keyboard.down("KeyW"); // OS repeat after skipping
    await phase("qualified");
    await page.evaluate(()=>window.padHeld=false);
    if(route!=="quick")await page.keyboard.up("KeyW");
    const grid=await page.locator("#gpSummary li").allInnerTexts();
    const slot=grid.findIndex(row=>row.includes("YOU"))+1;
    assert(slot>1 && slot<8);
    await click("gpRace");
    await phase("lights");
    assert.equal(await el("gpPlace").innerText(),"P"+slot+" / 8");
    await phase("drive");
    await page.waitForFunction(n=>window.starts.length===n,before+2);
    const [solo,race]=(await starts()).slice(before);
    assert(!solo.input.gas && !solo.input.deploy && !solo.input.steer,"held controls leaked from briefing "+JSON.stringify(solo.input));
    assert.equal(race.s.player.tyre,"soft");
    assert.equal(race.s.player.manual,true);
    assert.equal(race.s.difficulty,"hard");
    assert.equal(race.s.assist,"full");
    assert.equal(race.s.mode,"assisted");
    assert.equal(await page.evaluate(()=>window.scores),0);
    sessions.push({solo,race,grid});
    await click("gpPause");
    await click("gpQuit");
    await el("gp").waitFor({state:"hidden"});
  }
  assert.deepEqual(sessions[1],sessions[0]);
  assert.deepEqual(sessions[2],sessions[0]);
  await page.emulateMedia({reducedMotion:"reduce"});
  await click("enterWeekend");
  await phase("briefing");
  assert.equal(await el("briefing").getAttribute("data-state"),"paused");
  assert(await el("gpEarned").count()===0);
  await click("briefExit");
  await el("gp").waitFor({state:"hidden"});
  assert(await el("briefing").isHidden());
  await click("enterWeekend");
  await page.keyboard.press("Escape");
  await phase("grid");
  assert.equal(await el("gpPaddles").getAttribute("aria-pressed"),"false");
  assert.equal(await el("gpMedium").getAttribute("aria-pressed"),"true");
  await click("gpExit");
  await click("enterGP");
  await phase("grid");
  assert.equal(await el("gp").getAttribute("data-route"),"quick");
  assert.equal((await starts()).length,6);
  assert.deepEqual(errors,[]);
  console.log("Weekend, skip and quick entry agree on both starts and the earned grid");
}finally{await browser.close();}
