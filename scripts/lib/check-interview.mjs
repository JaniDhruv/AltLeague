import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";

export async function checkInterview(page,position,before,slot){
  const el=id=>page.locator("#"+id),click=id=>el(id).click();
  const q=el("pressQuote"),choices=page.locator("#pressAnswers button");
  const summary=await el("gpSummary").textContent();
  const check=async()=>{
    assert(await el("gpClassification").isVisible());
    assert.equal(await el("gpSummary").textContent(),summary);
    assert.equal(await page.evaluate(()=>classifications),before+1);
  };
  assert(await el("gpInterview").isVisible(),"Missing interview after the flag");
  if(!before)await page.evaluate(()=>{
    window.hostFrames=0;
    const draw=garageBriefing.press;
    garageBriefing.press=(screen,p)=>{hostFrames++;return draw(screen,p);};
  });
  await click("gpInterview");
  if(position!==8)assert.equal(await el("gpPress").getAttribute("data-flat"),null);
  const pattern=({1:slot===1?/pole/i:/came through to win/i,2:/moved up/i,3:/where you started/i,4:/dropped back/i,8:/dropped back/i})[position];
  assert.match(await q.innerText(),pattern);
  assert.equal(await choices.count(),2);
  if(position===2){
    await page.waitForFunction(()=>voices.at(-1)>=24 && voices.at(-1)<28);
    assert.match(await el("pressScore").innerText(),/P7.*P2/);
    await page.waitForTimeout(590);
    await page.screenshot({path:"data/normalized/interview.png"});
    for(const [width,height] of [[390,844],[320,568],[844,390]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(170);
      for(const b of await page.locator("#gpPress button:visible,#gpSound").all()){
        const r=await b.boundingBox();
        assert(r && r.x>=0 && r.y>=0 && r.x+r.width<=width+1 && r.y+r.height<=height+1);
      }
      await page.screenshot({path:"data/normalized/interview-"+width+".png"});
    }
    await page.setViewportSize({width:1280,height:800});
    if(process.argv.includes("--preview"))await preview(page);
  }
  if(position===3){
    const first=await page.evaluate(()=>hostFrames);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(()=>hostFrames),first);
  }
  if(position===8){
    await page.keyboard.press("Escape");await check();
    await click("gpInterview");await click("pressSkip");await check();
    await click("gpQuit");assert(!(await el("gp").isVisible()));
    return;
  }
  const tape=({1:slot===1?0:12,2:24,3:48,4:36})[position];
  for(const index of [0,1]){
    if(index)await click("pressReplay");
    const label=await choices.nth(index).innerText();
    const count=await page.evaluate(()=>voices.length);
    await choices.nth(index).click();
    assert.equal(await choices.count(),0);
    assert((await el("pressAnswer").innerText()).includes(label));
    assert.doesNotMatch(await q.innerText(),pattern);
    if(position===2 && index===1){
      assert.match(await q.innerText(),/brakes/);
      assert.equal(await page.evaluate(()=>voices.length),count);
      await click("gpSound");
    }
    await page.waitForFunction(({count,start})=>voices.length>count &&
      voices.at(-1)>=start && voices.at(-1)<start+4,{count,start:tape+4*(index+1)});
    if(position===2 && index===0){
      await page.waitForTimeout(400);
      await page.screenshot({path:"data/normalized/interview-answer.png"});
      await click("gpSound");
      await page.waitForFunction(()=>document.querySelector("#gpSound").ariaPressed==="false");
    }
  }
  await click("pressSkip");await check();
  await click("gpReplayFinish");await click("gpTiming");await check();
  if(position===4){
    await page.evaluate(()=>{garageBriefing.press=()=>{throw Error("Test 3D fallback");};});
    await click("gpInterview");
    assert(await q.isVisible());
    await page.keyboard.press("Escape");await check();
  }
}

// Render the same two cues at fixed times, including the HTML captions.
// A deterministic review can run slower than real time on software WebGL.
async function preview(page){
  const frames=[],fps=25;
  await page.setViewportSize({width:1152,height:648});
  await page.mouse.move(0,0);
  const [question,reply]=await page.evaluate(()=>{
    const q=interview.ask({grid:7,position:2}),a=q.answers[0];
    const draw=garageBriefing.press;
    garageBriefing.press=()=>{};
    window.sampleInterview=(index,t)=>{
      draw(document.querySelector("#gpTrack"),interview.pose(index?a:q,t,false,index));
    };
    window.restorePress=()=>{garageBriefing.press=draw;};
    return [q,a];
  });
  const change=Math.ceil((question.duration+1.12)*fps);
  const length=change+Math.ceil((reply.duration+.64)*fps);
  for(let i=0;i<length;i++){
    if(i===change)await page.locator("#pressAnswers button").first().click();
    await page.evaluate(([index,t])=>window.sampleInterview(index,t),
      i<change?[0,i/fps]:[1,(i-change)/fps]);
    frames.push(await page.screenshot({type:"jpeg",quality:94}));
  }
  const trim=cue=>"atrim=start="+cue.start+":duration="+cue.duration+",asetpts=PTS-STARTPTS";
  const mix="[1:a]"+trim(question)+",apad=whole_dur="+change/fps+"[q];"+
    "[1:a]"+trim(reply)+",apad=whole_dur="+(length-change)/fps+"[a];[q][a]concat=n=2:v=0:a=1[out]";
  const movie=spawnSync(process.env.FFMPEG_PATH || "ffmpeg",[
    "-v","error","-y","-f","image2pipe","-framerate",String(fps),"-vcodec","mjpeg","-i","pipe:0",
    "-i","altleague/room/kai-interview.mp3","-filter_complex",mix,"-map","0:v","-map","[out]",
    "-c:v","libx264","-crf","18","-pix_fmt","yuv420p","-c:a","aac","-movflags","+faststart",
    "data/normalized/harbour-interview.mp4"
  ],{input:Buffer.concat(frames),windowsHide:true});
  assert.equal(movie.status,0,movie.stderr.toString());
  await page.evaluate(()=>window.restorePress());
  await page.locator("#pressReplay").click();
}
