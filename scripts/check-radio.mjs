import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";
import {writeFileSync} from "node:fs";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(6000);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el=id=>page.locator("#"+id),click=id=>el(id).click();
  const phase=id=>page.locator('#gp[data-phase="'+id+'"]').waitFor();
  const call=id=>page.locator('[data-call="'+id+'"]').waitFor();
  async function inspectHud(width,height){
    await page.setViewportSize({width,height});
    const collisions=await el("gpCall").evaluate(bar=>{
      const b=bar.getBoundingClientRect();
      const blocked=id=>{
        const n=document.getElementById(id);
        if(!n.getClientRects().length)return false;
        const r=n.getBoundingClientRect();
        return b.top<r.bottom && b.bottom>r.top && b.left<r.right && b.right>r.left;
      };
      return ["gpBoard","gpMap","gpCoach","gpBend","gpClock","gpTools",
        "gpDash","gpBrake","gpGas","gpDriverTools"].filter(blocked);
    });
    assert(await el("gpCall").isVisible());
    await page.screenshot({path:"data/normalized/radio-"+width+".png"});
    assert.deepEqual(collisions,[],"Radio covered a control at width "+width+" "+collisions);
  }
  const silent=async()=>{
    assert.equal(await page.locator("[data-call]").count(),0);
    assert.equal(await page.evaluate(()=>live.size),0);
  };
  // Stage race crossings and quick position reversals while leaving the
  // controller, clock, media, audio graph and final classification in place.
  await page.evaluate(()=>{
    window.live=new Set();
    window.plays=[];
    const audio=AudioContext.prototype;
    const buffer=audio.createBufferSource;
    audio.createBufferSource=function(){
      const source=buffer.call(this),start=source.start,stop=source.stop;
      source.start=function(...args){
        if(!source.loop){
          plays.push({overlap:live.size,offset:args[1]});
          live.add(source);
          source.addEventListener("ended",()=>live.delete(source));
        }
        return start.apply(source,args);
      };
      source.stop=function(...args){live.delete(source);return stop.apply(source,args);};
      return source;
    };
    const advance=grandPrix.step;
    window.rank=4;
    grandPrix.step=(s,input,dt)=>{
      if(s.targets){
        s.player.distance=grandPrix.length-.1;
        s.player.speed=45;
        s.elapsed=s.targets[2]+.01;
        return advance(s,input,dt);
      }
      s.elapsed+=dt;
      Object.assign(s.player,{contact:0,rearContact:0,impact:0,off:false},window.incident);
      s.player.distance=0;
      let slot=0;
      for(const car of s.cars)if(car!==s.player)car.distance=(rank-1.5-slot++)*10;
      if(window.finalLap)s.player.times=[52,54];
      if(window.finishRace){
        s.player.times=[52,54,53];
        s.finished=true;
        s.cars.forEach((car,i)=>car.finish=car===s.player?159:160+i);
      }
    };
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(target,...args){
      if(target===this.context.destination && !window.recorder){
        // Record a copy of the player's actual mix, including the engine.
        const dest=this.context.createMediaStreamDestination();
        connect.call(this,dest);
        window.recorder=new MediaRecorder(dest.stream);
        window.chunks=[];
        recorder.ondataavailable=e=>chunks.push(e.data);
        recorder.start();
      }
      return connect.call(this,target,...args);
    };
  });
  await click("enterGP");
  assert.equal(await el("gpRadio").getAttribute("aria-pressed"),"true");
  await click("gpSound");
  await click("gpStart");
  await phase("qualified");
  await call("grid4");
  assert.match(await el("gpStatus").innerText(),/P4/);
  assert.equal(await page.evaluate(()=>live.size),1);
  await page.screenshot({path:"data/normalized/radio-grid.png"});
  await page.waitForTimeout(2200);
  await click("gpRace");
  await phase("lights");
  await silent();
  await phase("drive");
  await call("start");
  await page.screenshot({path:"data/normalized/radio-start.png"});
  await inspectHud(390,844);
  await inspectHud(320,640);
  await page.waitForTimeout(3000);
  const rank=value=>page.evaluate(v=>window.rank=v,value);
  await rank(3);
  await page.waitForTimeout(250);
  await rank(4);
  await page.waitForTimeout(1300);
  await silent();
  await rank(3);
  await call("gain");
  await rank(4);
  await page.waitForTimeout(200);
  await silent();
  await click("gpPause");
  await silent();
  await click("gpResume");
  await page.waitForTimeout(1450);
  await silent();
  await click("gpSound");
  await rank(5);
  await call("loss");
  assert.equal(await page.evaluate(()=>live.size),0);
  await inspectHud(844,390);
  await click("gpRadio");
  await silent();
  await click("gpSound");
  await click("gpRadio");
  await silent();
  await click("gpPause");
  await click("gpRestart");
  await phase("qualified");
  await silent();
  await click("gpRace");
  await phase("drive");
  await call("start");
  await page.waitForTimeout(4000);
  await page.setViewportSize({width:1280,height:800});
  const incidents=[
    ["contact",{contact:.33}],["rear",{rearContact:.33}],
    ["wall",{impact:.65,off:true}],["off",{off:true}],
    ["wallAgain",{impact:.65,off:true}],["offAgain",{off:true}]
  ];
  for(const [id,event] of incidents){
    await page.evaluate(event=>window.incident=event,event);
    await call(id);
    assert.equal(await page.evaluate(()=>live.size),1);
    if(id==="wall")await inspectHud(320,640);
    if(id==="off")await inspectHud(844,390);
    await page.waitForTimeout(2850);
    await page.evaluate(()=>window.incident=null);
    await page.waitForTimeout(1100);
    await silent();
  }
  const offsets=await page.evaluate(()=>plays.slice(-6).map(p=>p.offset));
  assert.deepEqual(offsets,[45.12,48.12,51.12,57.12,54.12,60.12]);
  await page.setViewportSize({width:1280,height:800});
  await page.evaluate(()=>window.finalLap=true);
  await call("last");
  await page.waitForTimeout(2700);
  await page.evaluate(()=>window.finishRace=true);
  await phase("flag");
  await call("win");
  assert.equal(await page.evaluate(()=>live.size),1);
  await page.screenshot({path:"data/normalized/radio-win.png"});
  await page.waitForTimeout(2150);
  await click("gpQuit");
  await page.waitForFunction(()=>document.querySelector("#gp").dataset.phase==="closed");
  await silent();
  await click("enterGP");
  await silent();
  assert.deepEqual(errors,[]);
  const plays=await page.evaluate(()=>window.plays);
  assert(plays.every(p=>!p.overlap));
  const data=await page.evaluate(async()=>{
    await new Promise(resolve=>{recorder.onstop=resolve;recorder.stop();});
    return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()));
  });
  writeFileSync("data/normalized/radio-mix.webm",Buffer.from(data));
  // Persist the preference across an offline reload, then force decoding
  // to fail. The engine and caption must still work without speech.
  await click("gpRadio");
  await page.reload();
  await page.evaluate(()=>{
    window.failedDecode=false;
    AudioContext.prototype.decodeAudioData=async()=>{
      window.failedDecode=true;
      throw new Error("Simulated unsupported speech format");
    };
    const step=grandPrix.step;
    grandPrix.step=(s,input,dt)=>{
      if(s.targets){
        s.player.distance=grandPrix.length-.1;
        s.player.speed=45;
        s.elapsed=45;
      }
      return step(s,input,dt);
    };
  });
  await click("enterGP");
  assert.equal(await el("gpRadio").getAttribute("aria-pressed"),"false");
  await click("gpRadio");
  await click("gpSound");
  await click("gpStart");
  await phase("qualified");
  await call("grid1");
  assert(await page.evaluate(()=>window.failedDecode));
  assert.equal(await el("gpSound").getAttribute("aria-pressed"),"true");
  assert.deepEqual(errors,[]);
  console.log("Radio passed grid, start, pass, repass, pause, mute, six incident calls, last lap, finish and exit.",plays);
}finally{await browser.close();}
