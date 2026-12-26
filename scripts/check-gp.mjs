import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce",hasTouch:true});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(4500);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el=id=>page.locator("#"+id);
  const click=id=>el(id).click();
  const phase=name=>page.locator('#gp[data-phase="'+name+'"]').waitFor();
  async function shot(name,width,height){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(120);
    assert(await el("gp").evaluate(d=>d.scrollWidth<=d.clientWidth));
    await page.screenshot({path:"data/normalized/"+name+width+".png"});
  }
  assert(await el("startDash").isVisible());
  await click("enterGP");
  await phase("grid");
  assert.match(await el("gpStart").innerText(),/qualifying/i);
  const selected=()=>page.locator('#gpDifficulty [aria-pressed="true"]').getAttribute("data-level");
  assert.equal(await selected(),"medium");
  const pole=async()=>{
    const [min,sec]=(await el("gpPole").innerText()).split(":");
    return 60*Number(min)+Number(sec);
  };
  const medium=await pole();
  assert.equal(await el("gpAssist").inputValue(),"light");
  await click("gpHard");
  assert.equal(await selected(),"hard");
  assert(await pole()<medium);
  assert.equal(await el("gpAssist").inputValue(),"off");
  await el("gpAssist").selectOption("full");
  await click("gpOverhead");
  assert.equal(await selected(),"hard");
  assert.equal(await el("gpAssist").inputValue(),"full");
  await click("gpEasy");
  assert(await pole()>medium);
  assert.equal(await el("gpAssist").inputValue(),"full");
  const easy=await el("gpPole").innerText();
  await click("gpSound");
  assert.equal(await el("gpSound").getAttribute("aria-pressed"),"true");
  await click("gpSound");
  for(const w of [320,390,1440]) await shot("gp-grid",w,850);
  await click("gpSoft");
  assert.equal(await el("gpSoft").getAttribute("aria-pressed"),"true");
  await click("gpStart");
  await phase("lights");
  await page.keyboard.down("KeyW");
  await phase("drive");
  assert.equal(await el("gpPlace").innerText(),"QUALI");
  assert.match(await el("gpOrder").innerText(),/Pole/);
  assert((await el("gpOrder").innerText()).includes(easy));
  assert(await el("gpDeploy").isVisible());
  await page.waitForFunction(()=>parseInt(document.getElementById("gpSpeed").textContent)>45);
  await shot("gp-drive",1440,900);
  assert.match(await el("gpGear").innerText(),/G[1-8]/);
  await page.keyboard.up("KeyW");
  await page.keyboard.press("Escape");
  await phase("pause");
  assert.match(await el("gpStatus").innerText(),/Qualifying/);
  assert.match(await el("gpSummary").innerText(),/Easy/);
  await click("gpResume");
  await shot("gp-drive",390,844);
  await el("gpBrake").tap();
  await click("gpPause");
  await click("gpRestart");
  await phase("grid");
  await click("gpStart");
  await phase("lights");
  await click("gpPause");
  await click("gpQuit");
  assert(await el("gp").isHidden());
  assert(await el("startDash").isVisible());
  // Drive a complete race using the visible target, on an accelerated animation
  // clock. The production physics and finish logic still run every 1/60 second.
  if(process.argv.includes("--weekend")){
    await click("enterWeekend");
    await phase("briefing");
    await click("briefPause"); // reduced motion starts the briefing paused
    await page.locator('#briefing[data-state="ended"]').waitFor({timeout:15000});
    await click("briefBack");
    await phase("grid");
  }else await click("enterGP");
  await click("gpOverhead");
  await click("gpMedium");
  assert.equal(await selected(),"easy");
  await page.evaluate(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    let t=performance.now();
    window.requestAnimationFrame=fn=>raf(()=>fn(t+=140));
  });
  await click("gpStart");
  const drive=()=>page.evaluate(()=>{
    const held=new Set();
    function control(){
      const get=id=>document.getElementById(id);
      const phase=get("gp").dataset.phase;
      if(phase==="flag" || phase==="qualified")return;
      const speed=Number(get("gpSpeed").textContent);
      const goal=Number(get("gpTarget").textContent.split(" ")[1]);
      for(const [code,on] of [["KeyW",speed<=goal],["KeyS",speed>goal+3]]){
        if(held.has(code)===on)continue;
        if(on)held.add(code);else held.delete(code);
        get("gp").dispatchEvent(new KeyboardEvent(on?"keydown":"keyup",{code,bubbles:true}));
      }
      requestAnimationFrame(control);
    }
    control();
  });
  await drive();
  await page.locator('#gp[data-phase="qualified"]').waitFor({timeout:90000});
  const grid=await page.locator("#gpSummary li").allInnerTexts();
  assert.equal(grid.length,8);
  assert.match(await el("gpSummary").innerText(),/Easy/);
  const slot=1+grid.findIndex(t=>t.includes("YOU"));
  assert(slot>0 && slot<6,"clean lap should earn a front grid spot, got "+slot);
  assert.match(await el("gpStatus").innerText(),new RegExp("P"+slot));
  await shot("gp-qualified",390,844);
  await shot("gp-qualified",1440,900);
  await click("gpRace");
  await phase("lights");
  assert.equal(await el("gpPlace").innerText(),"P"+slot+" / 8");
  assert.equal(await el("gpLap").innerText(),"LAP 1 / 3");
  assert.equal(await el("gpSpeed").innerText(),"0");
  await click("gpPause");
  await click("gpRestart");
  await phase("qualified");
  assert.deepEqual(await page.locator("#gpSummary li").allInnerTexts(),grid);
  await click("gpRace");
  await drive();
  await page.locator('#gp[data-phase="flag"]').waitFor({timeout:120000});
  await click("gpTiming");
  assert.equal(await page.locator("#gpSummary .lapRow").count(),3);
  assert.equal(await page.locator("#gpSummary li").count(),8);
  assert.match(await el("gpSummary").innerText(),/YOU/);
  assert.match(await el("gpSummary").innerText(),/Fastest/);
  if(process.argv.includes("--weekend"))assert.match(await el("gpSession").innerText(),/RACE WEEKEND/);
  assert.match(await el("gpSummary").innerText(),/Easy/);
  assert(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.endsWith("harbour.easy.full.auto.medium"))));
  await shot("gp-finish",390,844);
  await click("gpRestart");
  await phase("grid");
  await click("gpStart");
  await phase("lights");
  await click("gpPause");
  await click("gpQuit");
  assert.deepEqual(errors,[]);
  console.log("Circuit race grid, sound, controls, pause, restart, touch, three laps and flag order passed");
} finally {await browser.close();}
