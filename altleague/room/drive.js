"use strict";
(() => {
  const episodes=[
    {round:15,code:"NOR",hook:"Eight laps.<br><em>One shot.</em>",goal:1,
      text:"Norris was second at Zandvoort when his race ended. Take the restart and chase the win."},
    {round:7,code:"ANT",hook:"Home race.<br><em>Huge stakes.</em>",goal:2,
      text:"Antonelli retired at Imola. Put him in the fight for second and you could change the world champion."},
    {round:8,code:"ALO",hook:"One pass.<br><em>For Monaco.</em>",goal:1,
      text:"Alonso’s race ended after 36 laps. Give him one last shot at the top step."}
  ];
  const stage=$("sprint"), renderer=makeCircuit($("circuitView"));
  const sound=trackside();
  const motionQuery=matchMedia("(prefers-reduced-motion: reduce)");
  let index=0, phase, state, animating=!motionQuery.matches, onscreen=false, handle, last=0, count, lastCall;
  let ride=0;
  const keys=new Set();
  const show=(id,visible)=>$(id).hidden=!visible;
  const active=()=>phase==="drive" || phase==="lights";
  function paint() {
    if(phase==="intro"){
      renderer.draw({travel:ride,x:0,rival:.39*Math.sin(ride*.007),gap:8+2*Math.sin(ride*.006)},index,true);
    } else renderer.draw(state,index,false);
  }
  function setPhase(next) {
    phase=next;
    stage.dataset.phase=next;
    keys.clear();
    document.body.classList.toggle("racing",next!=="intro");
    document.querySelector("header").inert=next!=="intro";
    for(const child of $("discover").children) if(child!==stage) child.inert=next!=="intro";
    show("animateDash",next==="intro");
    show("holdDash",active());
    show("hud",active());
    show("lamps",next==="lights");
    show("celebration",next==="flag" && state.passed && !motionQuery.matches);
    sound.update(next,state);
    show("brief",next==="pause");
    show("afterDash",next==="flag");
    show("buildUp",next==="intro");
    show("episode",next==="intro");
    last=0;
    renderer.resize();
    paint();
    schedule();
  }
  function intro(i) {
    index=(i+episodes.length)%episodes.length;
    const item=episodes[index];
    $("hook").innerHTML=item.hook;
    $("context").textContent=item.text;
    $("placeName").textContent=pad(index+1)+" / 03   ·   "+races[item.round-1].location;
    $("animateDash").setAttribute("aria-pressed",animating);
    $("animateDash").textContent=animating?"Ⅱ":"▶";
    const returnFocus=phase && phase!=="intro";
    setPhase("intro");
    if(returnFocus) $("startDash").focus({preventScroll:true});
  }
  function call(text) {
    if(lastCall!==text) $("message").textContent=lastCall=text;
  }
  function telemetry() {
    sound.update(phase,state);
    if(phase==="lights") Array.from($("lamps").children).forEach((lamp,i)=>{
      lamp.classList.toggle("lit",i<1+Math.floor((3-count)/.55));
    });
    const pos=episodes[index].goal+Number(!state.passed);
    $("meters").textContent="P"+pos+"    /    "+Math.max(0,Math.ceil(dash.length-state.travel))+" m";
    $("velocity").textContent=Math.round(state.speed*3.6)+" km/h";
    $("finishLine").firstElementChild.style.width=100*state.travel/dash.length+"%";
    $("power").lastElementChild.firstElementChild.style.width=state.charge*100+"%";
    if(phase==="lights") call("Stay behind to charge · Pass on either side");
    else if(state.hit) call("Contact! Move out to pass.");
    else if(state.off) call("Wide! Steer back to the centre.");
    else if(state.passed) call(dash.length-state.travel<250?"Bring it home!":"You’re ahead. Keep it on track!");
    else if(state.deployed) call("Boost on · "+Math.round(state.gap)+" m to go past");
    else if(state.drafting) call(state.charge>.68?"Pull alongside now · Hold boost!":"In the slipstream · Charging");
    else call(state.charge>.18?"Hold boost to close the gap":"Tuck in behind to recharge");
  }
  function start() {
    state=dash.grid(index);
    count=3;
    setPhase("lights");
    telemetry();
    $("holdDash").focus({preventScroll:true});
  }
  function pauseRace() {
    if(!active()) return;
    $("briefTitle").textContent="Race paused";
    setPhase("pause");
    $("continueDash").focus({preventScroll:true});
  }
  function finish() {
    const item=episodes[index], assumed=item.goal+Number(!state.passed);
    const caseIndex=cases.findIndex(c=>c.round===item.round && c.code===item.code);
    const c=cases[caseIndex], result=c.outcomes[assumed-1], row=result.drivers.find(r=>r.id===c.driver);
    const champ=result.drivers[0], lead=champ.afterPoints-result.drivers[1].afterPoints;
    const actual=Number.isInteger(c.position)?"P"+c.position:c.position;
    $("outcome").innerHTML=`<div class="kicker">${item.code} / ARCADE FINISH</div>
      <h2>${state.passed?"You made the pass!":"So close!"} <em>P${assumed}</em></h2>
      <p>In reality, ${c.name} retired after ${c.laps} laps and was recorded as ${actual}.</p>
      <p>With your assumed P${assumed}, ${c.code} gains <b>${row.delta} points</b>.
      ${driverName(champ.id)} ${champ.id===titleHolder?"keeps":"takes"} the title by ${lead} points.</p>
      <small>Other drivers keep their relative order. <a href="${c.url}" target="_blank" rel="noopener noreferrer">Race evidence ↗</a></small>`;
    $("impactDash").onclick=()=>{
      openBranch(caseIndex);
      $("place").value=assumed;
      $("branch").addEventListener("close",()=>{
        if(!$("viewer").hidden) intro(index);
      },{once:true});
    };
    if(state.passed && !motionQuery.matches) {
      $("celebration").replaceChildren(...Array.from({length:100},(_,i)=>{
        const strip=document.createElement("i");
        strip.style.cssText="left:"+Math.random()*100+"%;background:"+["#ffe06e","#bfff50","#ff6937","#86e0ff"][i%4]+
          ";animation-duration:"+(2+Math.random()*3)+"s;animation-delay:"+Math.random()*1.3+"s";
        return strip;
      }));
    }
    setPhase("flag");
    $("retry").focus({preventScroll:true});
  }
  function schedule() {
    if(!handle && !document.hidden && !$("gp").open && onscreen && (active() || phase==="intro" && animating)) handle=requestAnimationFrame(tick);
  }
  function tick(now) {
    handle=null;
    if(!active() && !(phase==="intro" && animating)) return;
    if(phase==="intro" && now-last<33) { schedule(); return; }
    const dt=last ? Math.min(.12,(now-last)/1000) : 0;
    last=now;
    if(phase==="intro") ride+=dt*35;
    else if(phase==="lights") {
      count-=dt;
      if(count<=0) setPhase("drive");
      telemetry();
    } else {
      const input={steer:Number(keys.has("right"))-Number(keys.has("left")),boost:keys.has("boost")};
      const parts=Math.ceil(dt*90);
      for(let i=0;i<parts;i++) dash.step(state,input,dt/parts);
      telemetry();
      if(state.finished) {finish();return;}
    }
    paint();
    schedule();
  }
  const bindings={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",Space:"boost"};
  addEventListener("keydown",e=>{
    if(!active()) return;
    if(e.code==="Escape") {pauseRace();return;}
    if(bindings[e.code]) {e.preventDefault();keys.add(bindings[e.code]);}
  });
  addEventListener("keyup",e=>keys.delete(bindings[e.code]));
  for(const button of $("pad").children){
    const action=button.dataset.action;
    button.onpointerdown=e=>{
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      keys.add(action);
    };
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>keys.delete(action);
    button.oncontextmenu=e=>e.preventDefault();
  }
  $("animateDash").onclick=()=>{animating=!animating;intro(index);};
  $("soundDash").onclick=()=>sound.toggle(phase,state);
  $("startDash").onclick=$("retry").onclick=start;
  $("nextEpisode").onclick=()=>intro(index+1);
  $("prevEpisode").onclick=()=>intro(index-1);
  $("holdDash").onclick=pauseRace;
  $("quitDash").onclick=$("leaveDash").onclick=()=>intro(index);
  $("continueDash").onclick=()=>{setPhase(count>0?"lights":"drive");$("holdDash").focus({preventScroll:true});};
  document.addEventListener("visibilitychange",()=>document.hidden?pauseRace():schedule());
  window.addEventListener("blur",pauseRace);
  $("gp").addEventListener("close",schedule);
  motionQuery.onchange=()=>{animating=!motionQuery.matches;if(phase==="intro") intro(index);};
  new ResizeObserver(()=>{if(stage.clientWidth){renderer.resize();paint();}}).observe(stage);
  new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;schedule();}).observe(stage);
  intro(0);
})();
