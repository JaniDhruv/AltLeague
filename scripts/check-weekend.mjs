import assert from "node:assert/strict";
import {statSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const dir="data/normalized/", file=dir+"race-room.html";
const baseline=process.argv.includes("--baseline");
const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"no-preference"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.url().startsWith("http"))errors.push(r.url());});
  page.setDefaultTimeout(4500);
  const el=id=>page.locator("#"+id);
  const click=id=>el(id).click();
  const stats={browser:browser.version(),bytes:statSync(file).size,loadMs:[]};
  const url=pathToFileURL(file).href;
  for(let i=0;i<3;i++){
    await page.goto(url);
    stats.loadMs.push(await page.evaluate(()=>performance.getEntriesByType("navigation")[0].duration));
  }
  function report(label){
    console.log(JSON.stringify(stats));
    writeFileSync(dir+label+".json",JSON.stringify(stats,null,2)+"\n");
  }
  const sample=()=>page.evaluate(()=>new Promise(resolve=>{
    const times=[];
    function frame(t){
      times.push(t);
      if(t-times[0]<2000)return requestAnimationFrame(frame);
      const intervals=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
      resolve({median:intervals[Math.floor(intervals.length*.5)],p95:intervals[Math.floor(intervals.length*.95)]});
    }
    requestAnimationFrame(frame);
  }));
  stats.discoverFrameMs=await sample();
  assert.deepEqual(errors,[]);
  if(baseline)report("weekend-baseline");
  else{
    await click("enterGP");
    await click("gpHard");
    await click("gpOverhead");
    const t=Date.now();
    await click("meetEngineer");
    await el("engineerScene").waitFor();
    assert.equal(await el("briefing").getAttribute("data-state"),"playing");
    stats.openMs=Date.now()-t;
    stats.previewFrameMs=await sample();
    const session=await page.context().newCDPSession(page);
    // Count handlers on the production controls and global targets. A browser-
    // wide count would include Playwright's own temporary input listeners.
    const listeners=async()=>{
      const {result}=await session.send("Runtime.evaluate",{
        includeCommandLineAPI:true,returnByValue:true,
        expression:'[window,document,document.getElementById("meetEngineer"), ...document.querySelectorAll("#briefing,#briefing *")].map(n=>Object.values(getEventListeners(n)).flat().length)'
      });
      assert(Array.isArray(result.value));
      return result.value;
    };
    const canvases=await page.locator("canvas").count();
    await click("briefPause");
    assert.equal(await el("briefing").getAttribute("data-state"),"paused");
    const seek=async n=>el("briefTime").fill(String(n));
    const caption=()=>el("briefCaption").textContent();
    assert.equal(await el("briefSound").getAttribute("aria-pressed"),"false");
    await seek(2400);
    assert.equal(await caption(),"Radio check.");
    const voice=()=>el("briefVoice").evaluate(a=>({paused:a.paused,muted:a.muted,time:a.currentTime}));
    assert((await voice()).muted);
    await click("briefSound");
    await page.waitForFunction(()=>!document.getElementById("briefVoice").muted);
    assert.equal(await el("gpSound").getAttribute("aria-pressed"),"true");
    await click("briefPause");
    await page.waitForFunction(()=>document.getElementById("briefVoice").currentTime>2.51);
    const playing=await voice();
    assert(!playing.paused && Math.abs(playing.time-Number(await el("briefTime").inputValue())/1000)<.15);
    await click("briefPause");
    const paused=await voice();
    await page.waitForTimeout(150);
    assert(paused.paused && (await voice()).time===paused.time);
    await click("briefSound");
    await page.waitForFunction(()=>document.getElementById("briefVoice").muted);
    await seek(5100);
    assert.equal(await caption(),"Give yourself room into turn one.");
    await click("briefReplay");
    assert.equal(await caption(),"");
    await click("briefBack");
    await el("briefing").waitFor({state:"hidden"});
    assert((await voice()).paused && await caption()==="");
    await click("gpSound");
    await click("meetEngineer");
    assert(!(await voice()).muted);
    await seek(8000);
    assert.equal(await caption(),"");
    for(const [width,height] of [[1440,900],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(110);
      assert(await el("briefing").evaluate(d=>d.scrollWidth<=d.clientWidth && d.scrollHeight<=d.clientHeight));
      const shots=[];
      for(const ms of [0,1900,2160,3200,3770,5100,8000]){
        await seek(ms);
        const shot=await el("engineerScene").evaluate(c=>c.toDataURL("image/jpeg",.45));
        await page.screenshot({path:dir+"engineer-"+width+"-"+ms+".png"});
        assert(!shots.includes(shot));
        shots.push(shot);
      }
    }
    // Take both samples at the same viewport, after the first seek/fill.
    const count=await listeners();
    for(let i=0;i<3;i++){
      await click("briefReplay");
      assert(Number(await el("briefTime").inputValue())<1000);
      await page.keyboard.press("Escape");
      await el("briefing").waitFor({state:"hidden"});
      await click("meetEngineer");
      assert.deepEqual(await listeners(),count,"listeners accumulated after reopen");
    }
    assert.equal(await page.locator("canvas").count(),canvases);
    await session.send("HeapProfiler.collectGarbage");
    assert.deepEqual(await listeners(),count,"listeners accumulated");
    if(process.argv.includes("--record")){
      // Record the audio output alongside the rendered frames. Capturing the
      // element directly can timestamp decoded samples before they play.
      const output=await page.evaluateHandle(async()=>{
        const ctx=new AudioContext();
        await ctx.resume();
        const destination=ctx.createMediaStreamDestination();
        const source=ctx.createMediaElementSource(document.getElementById("briefVoice"));
        source.connect(destination);
        return {ctx,destination,source};
      });
      for(const [width,height] of [[1280,720],[390,844]]){
        await page.setViewportSize({width,height});
        await page.waitForTimeout(150);
        const clip=await page.evaluate(async({ctx,destination})=>{
          const canvas=document.getElementById("engineerScene");
          const stream=canvas.captureStream(30);
          stream.addTrack(destination.stream.getAudioTracks()[0].clone());
          const recorder=new MediaRecorder(stream,{mimeType:"video/webm;codecs=vp8,opus",videoBitsPerSecond:4500000});
          const chunks=[];
          recorder.ondataavailable=e=>chunks.push(e.data);
          const done=new Promise(resolve=>recorder.onstop=resolve);
          recorder.start();
          document.getElementById("briefReplay").click();
          await new Promise(resolve=>setTimeout(resolve,8350));
          recorder.stop();
          await done;
          stream.getTracks().forEach(track=>track.stop());
          const blob=new Blob(chunks,{type:"video/webm"});
          const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());
          const samples=decoded.getChannelData(0);
          const speech=samples.findIndex(v=>Math.abs(v)>.06)/decoded.sampleRate;
          const video=document.createElement("video");
          video.src=URL.createObjectURL(blob);
          video.muted=true;
          await video.play();
          const size=[video.videoWidth,video.videoHeight];
          video.pause();
          URL.revokeObjectURL(video.src);
          const file=new FileReader();
          const result=new Promise(resolve=>file.onload=()=>resolve(file.result.split(",")[1]));
          file.readAsDataURL(blob);
          return {size,speech,base64:await result};
        },output);
        console.log("First recorded syllable",width,clip.speech);
        assert(Math.abs(clip.speech-2.1)<.15,"recorded speech onset");
        assert.deepEqual(clip.size,[width,height]);
        assert.equal(await el("briefing").getAttribute("data-state"),"ended");
        writeFileSync(dir+"briefing-"+width+".webm",Buffer.from(clip.base64,"base64"));
      }
      await output.evaluate(({ctx})=>ctx.close());
      await output.dispose();
    }
    await click("briefBack");
    assert.equal(await el("gp").getAttribute("data-phase"),"grid");
    assert.equal(await el("gp").getAttribute("data-view"),"assisted");
    assert.equal(await el("gpHard").getAttribute("aria-pressed"),"true");
    await page.emulateMedia({reducedMotion:"reduce"});
    await click("meetEngineer");
    assert.equal(await el("briefing").getAttribute("data-state"),"paused");
    await click("briefBack");
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.evaluate(()=>{
      document.getElementById("briefVoice").play=()=>Promise.reject(new DOMException("Blocked","NotAllowedError"));
    });
    await click("meetEngineer");
    await page.waitForFunction(()=>document.getElementById("briefCaption").textContent==="Radio check.");
    assert((await voice()).paused);
    assert(await el("briefSound").isDisabled(),"blocked audio must not toggle the race sound behind the caption indicator");
    await seek(7700);
    await click("briefPause");
    await page.waitForFunction(()=>document.getElementById("briefing").dataset.state==="ended");
    assert.equal(await caption(),"");
    await click("briefBack");
    await click("gpExit");
    await page.reload();
    await page.evaluate(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==="webgl2"?null:get.call(this,type,...args);
      };
    });
    await click("enterGP");
    await click("meetEngineer");
    assert(await el("briefError").isVisible());
    assert((await el("briefError").textContent()).includes("Radio check. One clean lap. Give yourself room into turn one."));
    await click("briefBack");
    assert(await el("gpStart").isVisible());
    assert.deepEqual(errors,[]);
    report("weekend-preview");
  }
}finally{await browser.close()}
