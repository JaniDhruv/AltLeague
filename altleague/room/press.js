"use strict";
// Keep the conversation local to the current result. A late audio decode
// must never restart speech after an answer, a skip or a new session.
function pressRoom(sound,leave){
  const dialog=$("gp"),panel=$("gpPress"),screen=$("gpTrack"),choices=$("pressAnswers");
  const answer=$("pressAnswer"),skip=$("pressSkip"),replay=$("pressReplay");
  const active=()=>!panel.hidden;
  const still=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  let question,line,frame,seconds=0,turn=0,reach=0;
  function stop(){
    turn++;
    cancelAnimationFrame(frame);
    sound.transmit(null);
  }
  function close(){
    if(!active())return;
    stop();
    panel.hidden=true;
    delete dialog.dataset.press;
    delete panel.dataset.flat;
    choices.replaceChildren();
    answer.textContent="";
    question=line=null;
  }
  function resize(){
    if(!active() || panel.dataset.flat)return;
    const w=screen.clientWidth,h=screen.clientHeight;
    if(!w || !h)return;
    const ratio=Math.min(1.6,devicePixelRatio,1710/w);
    if(screen.width!==Math.round(w*ratio) || screen.height!==Math.round(h*ratio)){
      screen.width=Math.round(w*ratio);screen.height=Math.round(h*ratio);
    }
    try{
      garageBriefing.press(screen,interview.pose(line,seconds,still(),reach));
    }catch{
      panel.dataset.flat="true";
    }
  }
  async function replayLine(){
    stop();
    const token=turn;
    seconds=0;
    resize();
    const loading=sound.loadPress(interview.clip);
    let clock;
    if(loading){
      const tape=await Promise.race([loading,new Promise(resolve=>setTimeout(resolve,900))]);
      if(token!==turn || !active())return;
      if(tape)clock=sound.transmit({offset:line.start,duration:line.duration},tape);
    }
    const start=performance.now();
    function animate(){
      if(token!==turn || !active() || still() || panel.dataset.flat)return;
      seconds=clock?clock():(performance.now()-start)/1000;
      resize();
      if(seconds<line.duration+.55)frame=requestAnimationFrame(animate);
    }
    if(!still())frame=requestAnimationFrame(animate);
  }
  function speak(cue){
    reach=cue===question?0:interview.pose(question,seconds,still()).offer;
    line=cue;
    const asking=cue===question;
    $("pressQuote").textContent=cue.text;
    answer.hidden=asking;
    answer.textContent=asking?"":"You  ·  "+cue.label;
    skip.textContent=asking?"Skip interview":"Timing board →";
    skip.className=asking?"ghost":"primary";
    replay.hidden=asking;
    choices.replaceChildren();
    if(asking){
      for(const option of question.answers){
        const b=document.createElement("button");
        b.textContent=option.label;
        b.onclick=()=>speak(option);
        choices.append(b);
      }
    }
    (asking?choices.firstElementChild:skip).focus({preventScroll:true});
    replayLine();
  }
  function open(result){
    question=interview.ask(result);
    dialog.dataset.press="on";
    panel.hidden=false;
    $("pressScore").textContent="GRID P"+result.grid+"  →  P"+result.position+
      "   /   +"+result.rows[result.position-1].points+" PTS";
    speak(question);
  }
  replay.onclick=()=>speak(question);
  skip.onclick=leave;
  document.addEventListener("visibilitychange",()=>{
    if(!active())return;
    if(document.hidden)stop();
    else replayLine();
  });
  return {open,close,active,replayLine,resize};
}
