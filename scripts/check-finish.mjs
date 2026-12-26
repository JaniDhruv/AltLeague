import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";
import {spawnSync} from "node:child_process";
import {checkInterview} from "./lib/check-interview.mjs";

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
  const exporting=process.argv.includes("--export");
  const interviews=process.argv.includes("--interview");
  const frames=[];
  // check-gp drives an entire race. Here place each car just before or
  // after the line so we can inspect several specific outcomes quickly.
  await page.evaluate(()=>{
    const gp=grandPrix,advance=gp.step;
    const classify=gp.classify;
    window.cheers=[];
    const setTarget=AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime=function(value,...args){
      if(document.querySelector("#gp").dataset.phase==="flag" && [.62,.36].includes(value))
        cheers.push(value);
      return setTarget.call(this,value,...args);
    };
    const render=garageBriefing.finish;
    garageBriefing.finish=(screen,shot)=>{
      window.currentShot=shot;
      if(window.failFilm)throw new Error("Simulated WebGL failure");
      return render(screen,shot);
    };
    window.classifications=0;
    gp.classify=s=>{
      classifications++;
      const rows=classify(s);
      window.frozen=structuredClone(rows);
      return rows;
    };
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
    window.requestAnimationFrame=fn=>fn.name==="roll"?raf(fn):raf(()=>fn(t+=145));
  });
  await click("enterGP");
  await click("gpSound");
  if(interviews)await page.evaluate(()=>{
    const grid=grandPrix.grid;
    grandPrix.grid=(...args)=>{
      const s=grid(...args);
      s.cars.splice(s.cars.indexOf(s.player),1);
      s.cars.splice(window.startSlot-1,0,s.player);
      return s;
    };
    window.voices=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(Math.abs(this.buffer?.duration-60)<.1)voices.push(args[1]);
      return start.apply(this,args);
    };
  });
  for(const position of (exporting?[1,4]:interviews?[1,2,3,1,4,8]:[1,2,3,4,8,1])){
    const before=await page.evaluate(()=>classifications);
    const reduce=position===3;
    await page.emulateMedia({reducedMotion:reduce?"reduce":"no-preference"});
    await page.evaluate(rank=>{window.finishRank=rank;cheers.length=0;},position);
    const slot=({1:before?6:1,2:7,3:3,4:2,8:1})[position];
    if(interviews)await page.evaluate(slot=>window.startSlot=slot,slot);
    await page.setViewportSize({width:1280,height:800});
    await click("gpStart");
    await phase("qualified");
    assert.equal(await page.locator("#gpPodium .step").count(),0);
    await click("gpRace");
    await phase("flag");
    assert.equal(await el("gp").getAttribute("data-finish"),
      position===1?"victory":position<=3?"podium":"garage");
    assert(await el("gpTiming").isVisible());
    assert.equal(await page.evaluate(()=>classifications),before+1);
    assert.equal(await el("gpResultCall").getAttribute("data-call"),
      position===1?"win":position<=3?"podium":"finish");
    if(interviews){
      await checkInterview(page,position,before,slot);
      if(position!==8)await click("gpRestart");
      continue;
    }
    const count=await page.locator("#gpPodium .step").count();
    assert.equal(count,position<=3?3:0);
    assert.equal(await el("gpPodium").isVisible(),position<=3);
    assert.equal(await page.locator("#gpPodium .cup").count(),position===1?1:0);
    if(position<=3){
      assert.match(await page.locator("#gpPodium .you").innerText(),new RegExp("P"+position));
      if(reduce)assert.equal(await el("gpPodium").evaluate(n=>n.getAnimations({subtree:true}).length),0);
      else await page.waitForTimeout(720);
      const steps=await page.locator("#gpPodium .step").allInnerTexts();
      const rows=await page.evaluate(()=>window.frozen);
      for(const [j,index] of [1,0,2].entries()){
        assert(steps[j].includes(rows[index].name));
        assert.equal(/Est\./i.test(steps[j]),rows[index].estimated);
      }
    }
    const expectedCheers=position>3?[]:[position===1 ? .62 : .36];
    assert.deepEqual(await page.evaluate(()=>window.cheers),expectedCheers);
    await page.waitForTimeout(1750);
    await page.screenshot({path:"data/normalized/finish-"+position+".png"});
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(250);
    await page.screenshot({path:"data/normalized/finish-phone-"+position+".png"});
    await page.setViewportSize({width:844,height:390});
    await page.waitForTimeout(150);
    await page.screenshot({path:"data/normalized/finish-wide-"+position+".png"});
    if(position===8)await page.keyboard.press("Escape");
    else await click("gpTiming");
    assert(await el("gpClassification").isVisible());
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
    await click("gpReplayFinish");
    assert(await el("gpTiming").isVisible());
    assert(await el("gpTiming").evaluate(b=>b.getBoundingClientRect().left>=0));
    await click("gpTiming");
    assert.equal(await el("gpSummary").innerText(),summary);
    assert.equal(await page.evaluate(()=>classifications),before+1);
    assert.deepEqual(await page.evaluate(()=>window.cheers),expectedCheers);
    if(exporting){
      // Fixed frame times for a silent review of the original game canvas.
      await page.setViewportSize({width:1280,height:720});
      for(let i=0;i<174;i++){
        const jpg=await page.evaluate(t=>{
          const screen=document.querySelector("#gpTrack");
          if(screen.width!==1280 || screen.height!==720){screen.width=1280;screen.height=720;}
          garageBriefing.finish(screen,ceremony.pose(window.currentShot.result,t));
          return screen.toDataURL("image/jpeg",.96).split(",")[1];
        },i/30);
        frames.push(Buffer.from(jpg,"base64"));
      }
    }
    if(position===4){
      await page.evaluate(()=>window.failFilm=true);
      await click("gpReplayFinish");
      assert(await el("gpTiming").isHidden());
      assert(await el("gpReplayFinish").isHidden());
      assert.equal(await el("gpSummary").innerText(),summary);
      assert.equal(await page.evaluate(()=>classifications),before+1);
      await page.evaluate(()=>window.failFilm=false);
    }
    await click("gpRestart");
    await phase("grid");
    assert.equal(await page.locator("#gpPodium .step").count(),0);
  }
  assert.deepEqual(errors,[]);
  if(exporting){
    const video=spawnSync(process.env.FFMPEG_PATH || "ffmpeg",[
      "-v","error","-y","-f","image2pipe","-framerate","30","-vcodec","mjpeg","-i","pipe:0",
      "-c:v","libx264","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",
      "data/normalized/harbour-finish.mp4"
    ],{input:Buffer.concat(frames),windowsHide:true});
    assert.equal(video.status,0,video.stderr.toString());
  }
  console.log("Race classifications passed in desktop and mobile layouts.");
} finally {await browser.close();}
