import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

// Exercise every route / viewport combination and reopen the same race
// repeatedly. Keep the hardware-dependent timings out of pass/fail assertions.
const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({hasTouch:true,viewport:{width:1440,height:900}});
  const errors=[],runs=[],memory=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  page.setDefaultTimeout(12000);
  const el=id=>page.locator("#"+id);
  const phase=name=>page.locator('#gp[data-phase="'+name+'"]').waitFor();
  const scene=async pattern=>assert.match(await el("gpTrack").getAttribute("aria-label"),pattern);
  const session=await page.context().newCDPSession(page);
  async function measure(){
    await session.send("HeapProfiler.collectGarbage");
    const {usedSize}=await session.send("Runtime.getHeapUsage");
    const {nodes,jsEventListeners}=await session.send("Memory.getDOMCounters");
    memory.push({usedSize,nodes,jsEventListeners,canvases:await page.locator("canvas").count()});
  }
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  await el("enterGP").click();
  await scene(/cockpit/i);
  await el("gpOverhead").click();
  await scene(/overhead/i);
  await el("gpExit").click();
  await el("gp").waitFor({state:"hidden"});
  await page.evaluate(()=>{
    const step=grandPrix.step;
    window.run={};
    // Keep the 60 Hz simulation, batching steps between drawings to shorten
    // the rehearsal. The slower run deliberately leaves the field ahead.
    grandPrix.step=(s,input,dt)=>{
      for(let i=0;i<(run.batch||1) && !s.finished;i++){
        const p=s.player;
        const goal=grandPrix.sample(p.distance).target*grandPrix.grip(p)*(run.slow?.64:1);
        step(s,{gas:p.speed<goal,brake:p.speed>goal+1},dt);
      }
    };
    const draw=WebGL2RenderingContext.prototype.drawElements;
    const arrays=WebGL2RenderingContext.prototype.drawArrays;
    window.sceneDraws=0;
    function count(fn){
      return function(...args){
        if(document.querySelector("#gp").dataset.phase==="drive" &&
           this.canvas.id==="engineerScene")sceneDraws++;
        return fn.apply(this,args);
      };
    }
    WebGL2RenderingContext.prototype.drawElements=count(draw);
    WebGL2RenderingContext.prototype.drawArrays=count(arrays);
  });
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
    const use=async id=>{
      if(width===1440)return el(id).press("Enter");
      await el(id).tap();
    };
    await page.setViewportSize({width,height});
    for(const weekend of [true,false]){
      await page.emulateMedia({reducedMotion:width===390?"reduce":"no-preference"});
      await use(weekend?"enterWeekend":"enterGP");
      if(weekend){
        await phase("briefing");
        if(width===1440){
          await use("briefSound");
          await page.locator('#briefing[data-state="ended"]').waitFor({timeout:26000});
          assert.equal(await el("briefing").getAttribute("data-scene"),"briefing");
        }
        await use("briefBack");
      }
      await phase("grid");
      await use("gpEasy");
      if(!weekend)await use("gpOverhead");
      if((await el("gpSound").getAttribute("aria-pressed")==="true")!==weekend)await use("gpSound");
      await page.evaluate(slow=>window.run={slow,batch:1},!weekend);
      await use("gpStart");
      await phase("drive");
      await scene(weekend?/cockpit/i:/overhead/i);
      await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
      await phase("pause");
      await use("gpResume");
      await phase("drive");
      const timing=await page.evaluate(async()=>{
        const times=[];
        while(times.length<32)times.push(await new Promise(resolve=>requestAnimationFrame(resolve)));
        const gaps=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);
        run.batch=72;
        return {median:gaps[15],p95:gaps[29]};
      });
      await phase("qualified");
      await use("gpRace");
      await phase("flag");
      await scene(weekend?/podium/i:/garage/i);
      const summary=await el("gpSummary").textContent();
      const finish=await el("gp").getAttribute("data-finish");
      await page.waitForTimeout(width===1440?3100:350);
      await page.screenshot({path:"data/normalized/review-"+width+"-"+finish+".png"});
      await use("gpInterview");
      await scene(/interview/i);
      assert(await el("pressQuote").isVisible());
      const first=page.locator("#pressAnswers button").first();
      if(width===1440)await first.press("Enter");else await first.tap();
      await use("pressSkip");
      assert(await el("gpClassification").isVisible());
      assert.equal(await el("gpSummary").textContent(),summary);
      assert.equal(await page.evaluate(()=>sceneDraws),0);
      assert(await el("gp").evaluate(d=>d.scrollWidth<=d.clientWidth));
      runs.push({width,height,weekend,finish,timing});
      if(width===1440 && weekend){
        await measure();
        for(let j=0;j<5;j++){
          await use("gpRestart");
          await use("gpStart");
          await phase("qualified");
          await use("gpRace");
          await phase("flag");
          await use("gpInterview");
          await use("pressSkip");
          await measure();
        }
        assert.equal(memory.at(-1).canvases,memory[0].canvases);
      }
      await use("gpQuit");
      await el("gp").waitFor({state:"hidden"});
    }
  }
  assert.deepEqual(errors,[]);
  const report={browser:browser.version(),runs,memory};
  writeFileSync("data/normalized/harbour-review.json",JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify(report));
}finally{await browser.close();}
