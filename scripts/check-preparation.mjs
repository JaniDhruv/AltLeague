import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {spawnSync} from "node:child_process";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,reducedMotion:"no-preference"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(8000);
  const el=id=>page.locator("#"+id),click=id=>el(id).click();
  const phase=name=>page.locator('#gp[data-phase="'+name+'"]').waitFor();
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  await click("enterWeekend");
  await click("briefBack");
  await click("gpPaddles");
  await page.evaluate(()=>{
    const create=AudioContext.prototype.createBiquadFilter;
    window.filters=[];
    AudioContext.prototype.createBiquadFilter=function(){
      const node=create.call(this);
      filters.push(node);
      return node;
    };
    const grip=driverHands.grip;
    window.inputs={};
    driverHands.grip=(p,...args)=>{
      inputs.steer ||= p.wheel>.1;
      inputs.brake ||= p.acceleration< -5;
      inputs.thumb ||= p.deployed>.5;
      return grip(p,...args);
    };
  });
  await click("gpSound");
  assert.match(await el("gpStart").innerText(),/Ready/);
  // Only stop the cinematic clock. All driving and inputs use real time.
  await page.evaluate(()=>{
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=fn=>fn.name==="prepareTick"?(window.shot=fn,0):raf(fn);
    window.countdowns=0;
    new MutationObserver(()=>{
      if(document.querySelector("#gp").dataset.phase==="lights")countdowns++;
    }).observe(document.querySelector("#gp"),{attributes:true,attributeFilter:["data-phase"]});
  });
  const sample=ms=>page.evaluate(ms=>shot(ms),ms);
  await click("gpStart");
  await phase("preparation");
  await sample(0);
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  await phase("grid");
  await sample(6000);
  assert.equal(await page.evaluate(()=>countdowns),0);
  for(const [width,height] of [[390,844],[844,390],[1280,720]]){
    await page.setViewportSize({width,height});
    await el("gpStart").tap();
    await phase("preparation");
    await sample(0);
    assert(await el("gpHud").isHidden());
    assert(await el("gpLights").isHidden());
    for(const t of (width===1280?[210,1210,1520,1900,2240,2600,2750,3410,3900,4180,4700]:[1120,2230,4560])){
      await sample(t);
      assert(await el("gpSkip").isVisible());
      await page.screenshot({path:"data/normalized/prep-"+width+"-"+t+".png"});
    }
    await page.waitForFunction(()=>filters.some(f=>f.type==="lowpass" && f.frequency.value<1000));
    if(width!==1280){
      await page.keyboard.press("Escape");
      await phase("grid");
    }
  }
  if(process.argv.includes("--export")){
    const frames=[];
    for(let i=0;i<146;i++){
      const jpg=await page.evaluate(t=>{
        shot(t);
        return document.querySelector("#gpTrack").toDataURL("image/jpeg",.96).split(",")[1];
      },i*1000/30);
      frames.push(Buffer.from(jpg,"base64"));
    }
    const out=spawnSync(process.env.FFMPEG_PATH || "ffmpeg",[
      "-v","error","-y","-f","image2pipe","-framerate","30","-vcodec","mjpeg","-i","pipe:0",
      "-c:v","libx264","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",
      "data/normalized/harbour-preparation.mp4"
    ],{input:Buffer.concat(frames),windowsHide:true});
    assert.equal(out.status,0,out.stderr.toString());
  }
  await sample(4900);
  await phase("lights");
  await sample(5000);
  assert.equal(await page.evaluate(()=>countdowns),1);
  assert.equal(await el("gp").getAttribute("data-view"),"driver");
  await page.keyboard.down("w");
  await phase("drive");
  assert(await page.evaluate(()=>filters.some(f=>f.type==="lowpass" && f.frequency.value>15000)));
  await page.waitForFunction(()=>Number(document.querySelector("#gpSpeed").textContent)>58);
  await page.keyboard.press("e");
  await page.waitForFunction(()=>document.querySelector("#gpGear").textContent==="G2");
  await page.keyboard.down("Space");
  await page.waitForFunction(()=>document.querySelector("#gpEnergy").value<.66);
  await page.keyboard.up("Space");
  await page.keyboard.up("w");
  await page.keyboard.down("d");
  await page.keyboard.down("s");
  await page.waitForFunction(()=>Number(document.querySelector("#gpSpeed").textContent)<40);
  await page.keyboard.up("s");
  await page.keyboard.up("d");
  await page.keyboard.press("q");
  await page.waitForFunction(()=>document.querySelector("#gpGear").textContent==="G1");
  assert.deepEqual(await page.evaluate(()=>inputs),{steer:true,brake:true,thumb:true});
  await click("gpPause");
  await click("gpRestart");
  await click("gpStart");
  await phase("lights");
  assert.equal(await page.evaluate(()=>countdowns),2);
  await click("gpPause");
  await click("gpQuit");
  await page.emulateMedia({reducedMotion:"reduce"});
  await click("enterWeekend");
  await click("briefBack");
  await click("gpOverhead");
  await click("gpStart");
  await phase("lights");
  assert(await el("gpBend").isVisible());
  assert.equal(await page.evaluate(()=>countdowns),3);
  assert.deepEqual(errors,[]);
  console.log("Preparation passed framing, cancellation, one countdown, manual driving, retry and reduced overhead.");
}finally{await browser.close();}
