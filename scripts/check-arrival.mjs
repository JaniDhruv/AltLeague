import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";
import {writeFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {captureScene} from "./capture-scene.mjs";
const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce",hasTouch:true});
  const errors=[];
  page.on("console",m=>{if(m.type()==="warning" && m.text().startsWith("Error:"))console.warn(m.text().slice(0,400));});
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(6500);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el=id=>page.locator("#"+id),click=id=>el(id).click();
  const scene=()=>el("briefing").getAttribute("data-scene");
  const seek=ms=>el("briefTime").fill(String(ms));
  const shot=label=>page.screenshot({path:"data/normalized/arrival-"+label+".png"});
  const pixels=()=>el("engineerScene").evaluate(c=>c.toDataURL("image/jpeg",.6));
  await click("enterWeekend");
  assert.equal(await scene(),"arrival");
  assert.equal(await el("briefing").getAttribute("data-state"),"paused");
  assert(await el("briefVoice").evaluate(a=>a.paused));
  for(const [width,height] of [[1440,900],[390,844],[844,390],[320,640]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(110);
    let previous;
    for(const t of [450,2700,4050,5700]){
      await seek(t);
      assert(await el("engineerScene").evaluate(canvas=>{
        const gl=canvas.getContext("webgl2"),data=new Uint8Array(canvas.width*4);
        gl.readPixels(0,Math.floor(canvas.height*.88),canvas.width,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
        let empty=0;
        for(let i=0;i<data.length;i+=4){
          if(data[i]===7 && data[i+1]===12 && data[i+2]===34)empty++;
        }
        return empty<canvas.width*.02;
      }),"missing panorama at "+width+" / "+t);
      const current=await pixels();
      assert(current!==previous,"frozen bay at "+t);
      previous=current;
      if(width!==320)await shot(width+"-"+t);
    }
    await click("bayEdit");
    for(const id of ["bayTyre","bayLevel","bayAssist","bayGear","bayCamera","briefBack","bayEdit"]){
      const b=await el(id).boundingBox();
      assert(b && b.x>=0 && b.y>=0 && b.x+b.width<=width && b.y+b.height<=height,id+" at "+width);
    }
    const tyre=await el("bayTyre").inputValue();
    await el("bayTyre").selectOption(tyre==="medium"?"soft":"medium");
    assert(await pixels()!==previous,"compound changed without updating car");
    await shot(width+"-edit");
    await click("bayEdit");
  }
  await el("enterBay").tap();
  assert.equal(await scene(),"briefing");
  await seek(1900);
  const before=await pixels();
  await click("bayEdit");
  await el("bayLevel").selectOption("hard");
  assert.equal(await el("bayAssist").inputValue(),"off");
  await el("bayAssist").selectOption("light");
  await el("bayGear").selectOption("manual");
  await el("bayCamera").selectOption("assisted");
  assert(await pixels()!==before,"tablet ignored non-tyre settings");
  await el("bayTyre").selectOption("soft");
  await click("bayEdit");
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    await seek(2400);
    assert.equal(await el("briefCaption").textContent(),"Radio check.");
    assert(await page.evaluate(()=>{
      const {pose,framing,model}=engineer;
      const p=pose(2.4),m=model().find(part=>part.name==="tablet").matrix(p);
      const [,scale,,offset]=framing(innerWidth/innerHeight,p);
      const coord=i=>m[i]*1.05-m[i+4]*.6+m[i+8]*.084+m[i+12];
      const bottom=innerHeight*(1-offset-scale*coord(1)/(1-coord(2)/12))/2;
      return bottom<document.getElementById("briefTransport").getBoundingClientRect().top;
    }),"tablet hidden behind transport at "+width);
    await shot(width+"-tablet");
  }
  await click("briefBack");
  for(const id of ["gpOverhead","gpSoft","gpHard","gpPaddles"])
    assert.equal(await el(id).getAttribute("aria-pressed"),"true");
  assert.equal(await el("gpAssist").inputValue(),"light");
  await click("gpMedium");
  await click("meetEngineer");
  assert.equal(await scene(),"briefing");
  await click("bayEdit");
  assert.equal(await el("bayTyre").inputValue(),"medium");
  assert.equal(await el("bayCamera").inputValue(),"assisted");
  await click("briefBack");
  await click("gpExit");
  if(process.argv.includes("--export")){
    // Sample the real scene timeline at fixed times. Real-time MediaRecorder
    // can drop video frames even when every animation callback ran.
    await page.setViewportSize({width:1280,height:720});
    await click("enterWeekend");
    await click("bayEdit");
    await el("bayTyre").selectOption("soft");
    await click("bayEdit");
    const frames=[];
    for(const [name,seconds] of [["arrival",6],["briefing",8]]){
      if(name==="briefing")await click("enterBay");
      assert.equal(await scene(),name);
      for(let second=0;second<seconds;second++){
        const images=await page.evaluate(second=>{
          const seek=document.getElementById("briefTime");
          const canvas=document.getElementById("engineerScene");
          return Array.from({length:30},(_,i)=>{
            seek.value=Math.round((second+i/30)*1000);
            seek.dispatchEvent(new Event("input"));
            return canvas.toDataURL("image/jpeg",.94).split(",")[1];
          });
        },second);
        for(const image of images)frames.push(Buffer.from(image,"base64"));
      }
    }
    assert.equal(frames.length,420);
    const result=spawnSync(process.env.FFMPEG_PATH || "ffmpeg",[
      "-v","error","-y","-f","image2pipe","-framerate","30","-vcodec","mjpeg","-i","pipe:0",
      "-i","altleague/room/rio-briefing.mp3","-af","adelay=6000:all=1","-c:a","aac",
      "-c:v","libx264","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",
      "data/normalized/harbour-arrival.mp4"
    ],{input:Buffer.concat(frames),windowsHide:true});
    if(result.error)throw result.error;
    assert.equal(result.status,0,result.stderr.toString());
    await click("briefExit");
    console.log("Exported 420 frames from the arrival and briefing timelines");
  }
  if(process.argv.includes("--record")){
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.setViewportSize({width:1280,height:720});
    await click("enterWeekend");
    await click("bayEdit");
    await el("bayTyre").selectOption("soft");
    await click("briefSound");
    await page.waitForFunction(()=>!document.getElementById("briefVoice").muted);
    const output=await page.evaluateHandle(async()=>{
      const ctx=new AudioContext();
      await ctx.resume();
      const destination=ctx.createMediaStreamDestination();
      ctx.createMediaElementSource(document.getElementById("briefVoice")).connect(destination);
      return {ctx,destination,ms:14800};
    });
    await page.evaluate(()=>{
      const times=window.arrivalTimes=[];
      function frame(t){
        times.push(t);
        if(document.getElementById("briefing").dataset.scene==="arrival")requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    const clip=await page.evaluate(captureScene,output);
    const gaps=await page.evaluate(()=>arrivalTimes.slice(1).map((t,i)=>t-arrivalTimes[i]).sort((a,b)=>a-b));
    console.log("Arrival callbacks, p95 and longest gap in ms",gaps.length,gaps[Math.floor(gaps.length*.95)],gaps.at(-1));
    assert(gaps.at(-1)<500,"stalled during arrival recording");
    assert.equal(await scene(),"briefing");
    assert.equal(await el("briefing").getAttribute("data-state"),"ended");
    assert.deepEqual(clip.size,[1280,720]);
    assert(clip.speech>=8 && clip.speech<8.7,"unexpected first syllable "+clip.speech);
    writeFileSync("data/normalized/arrival.webm",Buffer.from(clip.base64,"base64"));
    console.log("Recorded arrival and briefing, first syllable",clip.speech);
    await output.evaluate(({ctx})=>ctx.close());
    await output.dispose();
    await click("briefExit");
  }
  await click("enterWeekend");
  await click("briefBack");
  assert.equal(await el("gp").getAttribute("data-phase"),"grid");
  assert(await el("briefVoice").evaluate(a=>a.paused));
  assert.deepEqual(errors,[]);
  console.log("Arrival, crew, garage edits, briefing, tablet, replay and skip passed");
}finally{await browser.close();}
