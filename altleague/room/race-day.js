"use strict";
(()=>{
  const gp=grandPrix,dialog=$("gp"),sound=trackside($("gpSound"),engineerRadio.clip);
  const nextCall=engineerRadio.create(),radio=$("gpRadio");
  const press=pressRoom(sound,()=>timingBoard(!canReplay));
  let canReplay=true;
  let radioOn=readLocal("harbour.radio",true),currentCall=null,radioTimer;
  radio.setAttribute("aria-pressed",radioOn);
  const briefing=$("briefing");
  $("harbourOutline").setAttribute("d","M"+gp.track.filter((_,i)=>i%4===0)
    .map(p=>Math.round(p.x)+","+Math.round(p.y)).join(" ")+"Z");
  const keys=new Set();
  const bind={KeyW:"gas",ArrowUp:"gas",KeyS:"brake",ArrowDown:"brake",
    KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"};
  let tyre="medium",s,phase,overhead,visor,last,frame,lights,carry;
  let driver=true,paddles=false,previousButtons=[],heldPad=new Set();
  let prepared=false;
  let lastPractice,bestPractice;
  let practiceSplits,practiceBests,qualifyingSplits;
  let broadcast;
  const needsPrep=()=>dialog.dataset.route==="weekend" && !prepared;
  const gamepad=()=>Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==="standard");
  const pressed=button=>button.pressed || button.value>.05;
  const presets={
    easy:{assist:"full",pace:"Slower rivals leave room and lift earlier."},
    medium:{assist:"light",pace:"Rivals defend their line and occasionally lift early."},
    hard:{assist:"off",pace:"Faster rivals defend and use ERS on straights."}
  };
  const stored=readLocal("harbour.setup",null);
  let difficulty=Object.hasOwn(presets,stored?.difficulty)?stored.difficulty:"medium";
  const assist=$("gpAssist");
  assist.value=["full","light","off"].includes(stored?.assist)?stored.assist:presets[difficulty].assist;
  const settings=()=>({difficulty,assist:assist.value});
  const levelName=()=>difficulty[0].toUpperCase()+difficulty.slice(1);
  function draw(state,preview){
    if(!driver)return overhead(state,preview);
    visor(state,preview);
    overhead.mini(state);
  }
  const active=()=>phase==="drive" || phase==="lights";
  function time(n){
    const ticks=Math.round(n*100);
    return Math.floor(ticks/6000)+":"+pad(Math.floor(ticks/100)%60)+"."+pad(ticks%100);
  }
  function audio(){
    const place=s.targets?0:gp.order(s).indexOf(s.player)+1;
    return {...s.player,elapsed:s.elapsed,pitch:s.player.rpm/60,passed:place===1,podium:place>0 && place<=3};
  }
  function syncRadio(position){
    const session=phase==="qualified" && s.drawnSlot?"draw":s.targets && phase==="drive"?"solo":phase;
    const now=performance.now()/1000;
    const {times,contact,rearContact,impact,off}=s.player;
    const call=nextCall({phase:session,position,lap:times.length+1,enabled:radioOn,
      contact,rearContact,impact,off},now);
    if(call===currentCall)return;
    clearTimeout(radioTimer);
    currentCall=call;
    sound.transmit(call);
    // Keep the completed quote on its own result sheet so the action
    // buttons don't move underneath the pointer when speech ends.
    if(!call && radioOn && (phase==="qualified" || phase==="flag")){
      delete $("gpResultCall").dataset.call;
      return;
    }
    for(const id of ["gpCall","gpResultCall"]){
      const bar=$(id);
      bar.hidden=true;
      bar.replaceChildren();
      delete bar.dataset.call;
    }
    if(!call)return;
    const bar=$(phase==="drive"?"gpCall":"gpResultCall");
    const name=document.createElement("strong");
    name.textContent="RIO VEGA";
    bar.dataset.call=call.id;
    bar.append(name,document.createTextNode(call.text));
    bar.hidden=false;
    // The result screens have no driving loop to retire captions.
    if(!active())radioTimer=setTimeout(()=>syncRadio(position),call.duration*1000+20);
  }
  radio.onclick=()=>{
    radioOn=!radioOn;
    radio.setAttribute("aria-pressed",radioOn);
    saveLocal("harbour.radio",radioOn);
    syncRadio(gp.order(s).indexOf(s.player)+1);
  };
  function showPhase(next,position){
    phase=dialog.dataset.phase=next;
    if(phase!=="flag")$("gpTrack").setAttribute("aria-label",phase==="preparation"?
      "Driver preparing for "+(s.practice?"practice":"qualifying"):(driver?"Cockpit":"Overhead")+" view of Harbour Circuit");
    $("gpResultCall").hidden=true;
    if(next!=="flag"){
      press.close();
      $("gpInterview").hidden=true;
      if(result)stopFilm();
      result=null;
      $("gpReplayFinish").hidden=true;
    }
    keys.clear();
    $("gpGrid").hidden=phase!=="grid";
    $("gpExit").hidden=phase!=="grid";
    $("gpSkip").hidden=phase!=="preparation";
    $("gpHud").hidden=$("gpPause").hidden=!active();
    $("gpLights").hidden=phase!=="lights";
    $("gpResult").hidden=!["pause","flag","qualified"].includes(phase);
    $("gpResume").hidden=phase!=="pause";
    $("gpRace").hidden=phase!=="qualified";
    $("gpChequered").hidden=phase!=="flag" && !(phase==="qualified" && !s.drawnSlot);
    $("gpRestart").textContent=phase==="pause" && !s.targets?"Restart race":
      s.practice || s.drawnSlot?"Back to setup":phase==="flag"?"New qualifying":"Retry qualifying";
    sound.update(phase,audio());
    syncRadio(position??gp.order(s).indexOf(s.player)+1);
    last=null;
    if(frame) cancelAnimationFrame(frame);
    frame=null;
    if(active()){
      // An input already down in a menu must be released before it can drive.
      const pad=gamepad();
      previousButtons=pad?.buttons.map(b=>b.pressed)??[];
      heldPad=new Set(pad?[0,6,7].filter(i=>pressed(pad.buttons[i])):[]);
      if(pad && Math.abs(pad.axes[0])>.1)heldPad.add("steer");
      $("gpPause").focus({preventScroll:true});
      frame=requestAnimationFrame(tick);
    }
  }
  function grid(next="grid"){
    dialog.dataset.view=driver?"driver":"assisted";
    s=gp.qualifying(tyre,dialog.dataset.view,settings());
    s.player.manual=paddles;
    for(const button of $("gpDifficulty").children)
      button.setAttribute("aria-pressed",button.dataset.level===difficulty);
    $("gpPole").textContent=time(s.targets[0]);
    $("gpPace").textContent=presets[difficulty].pace;
    const weekend=dialog.dataset.route==="weekend";
    $("gpDraw").hidden=weekend;
    $("gpPractice").hidden=!weekend;
    $("gpPracticeSplits").hidden=!lastPractice;
    $("gpPracticeSplits").innerHTML=lastPractice?splitRow(practiceSplits):"";
    $("gpStart").textContent=needsPrep()?"Ready · Qualifying ▶":"Start qualifying ▶";
    $("gpFormat").textContent=!weekend?"Three laps. Seven rivals. Draw a grid spot or earn it in one lap.":
      lastPractice?"Practice "+duration(lastPractice)+" · Best "+duration(bestPractice):
      "Practise as often as you like. One qualifying lap sets the grid for three race laps.";
    $("gpStage").textContent=(weekend?"RACE WEEKEND":"DIRECT GP")+"  /  "+levelName().toUpperCase();
    $("gpSessionLabel").textContent=(weekend?"RACE WEEKEND":"DIRECT GP")+" / "+levelName();
    $("meetEngineer").textContent=weekend?"Replay briefing ↻":"Meet engineer ↗";
    $("gpDriver").setAttribute("aria-pressed",driver);
    $("gpOverhead").setAttribute("aria-pressed",!driver);
    $("gpShift").hidden=!paddles;
    $("gpPaddles").textContent=paddles?"Manual · Q / E":"Automatic";
    $("gpPaddles").setAttribute("aria-pressed",paddles);
    $("gpHelp").textContent={
      full:"The car follows bends. Brake on red and steer to pass.",
      light:"Steer into bends with a little help. Brake on red.",
      off:"You control every turn. Brake before steering."
    }[s.assist];
    lights=3;carry=0;
    showPhase(next);
    $("gpSoft").setAttribute("aria-pressed",tyre==="soft");
    $("gpMedium").setAttribute("aria-pressed",tyre==="medium");
    draw(s,true);
  }
  function pause(){
    if(phase==="preparation"){
      grid();
      $("gpStart").focus({preventScroll:true});
      return;
    }
    if(!active())return;
    showPhase("pause");
    $("gpStatus").textContent=s.practice?"Practice paused":s.targets?"Qualifying paused":"Race paused";
    $("gpSummary").innerHTML="<p>"+levelName()+" · Steering assist "+s.assist+"</p><p>W / ↑ gas · S / ↓ brake · A / D or ← / → to steer</p><p>Match the target speed. Brake on red, ease off on amber and accelerate on green. "+
      (s.practice?"Return to setup to discard this lap.":s.targets?"Beat "+time(s.targets[0])+" for pole.":"Follow a rival to draft, then pull alongside before contact.")+"</p>";
    $("gpSummary").innerHTML+="<p>Space deploys ERS on throttle. Brake to recharge. "+
      (paddles?"Q downshifts and E upshifts.":"The gearbox shifts automatically.")+"</p>";
    $("gpResume").focus();
  }
  function startingGrid(lapTime,drawnSlot){
    if(s.targets)qualifyingSplits=s.player.splits;
    s=gp.grid(tyre,dialog.dataset.view,lapTime,{...settings(),drawnSlot});
    broadcast=raceTV.create(s);
    s.player.manual=paddles;
    lights=3;carry=0;
    const slot=s.cars.indexOf(s.player)+1;
    showPhase("qualified",slot);
    $("gpStatus").textContent=s.drawnSlot?"Starting P"+slot:slot===1?"Pole position · P1":"Qualified P"+slot;
    const intro=s.drawnSlot?"Random draw": "Your lap · <b>"+time(lapTime)+"</b>";
    $("gpSummary").innerHTML=`<p>${intro} · ${tyre} tyres · 3 laps</p>
      ${s.drawnSlot?"":splitRow(qualifyingSplits)}
      <header class="gridTitle">Starting grid <small>${levelName()} / Harbour</small></header>
      <ol class="lineup" aria-label="Starting grid">${s.cars.map((c,i)=>
        `<li class="${c===s.player?"you":""}" style="--paint:${c.color};--row:${Math.floor(i/2)}">
          <b>P${i+1}</b>
          <svg aria-hidden="true" viewBox="0 0 36 76">
            <path stroke="#030610" stroke-width="10" stroke-dasharray="13 28" d="M6 12v55M30 12v55"/>
            <path stroke="#95a0b4" stroke-width="2" d="M6 20h24M6 59h24"/>
            <path fill="currentColor" d="M3 2h30v6H21l1 19 8 5-3 15-5 9v11h10v7H4v-7h10V56L9 47 6 32l8-5 1-19H3Z"/>
            <path fill="#111728" d="M12 31l6-6 6 6-2 15-4 9-4-9Z"/>
            <circle cx="18" cy="35" r="4" fill="white"/>
          </svg>
          <strong>${c.name}${s.drawnSlot?"":"<time>"+time(c.qualifyingTime)+"</time>"}</strong>
          <abbr class="${c.tyre}" title="${c.tyre} tyres">${c.tyre[0].toUpperCase()}</abbr>
        </li>`).join("")}</ol>`;
    draw(s,false);
    $("gpRace").focus({preventScroll:true});
    $("gpResult").scrollTop=0;
  }
  const duration=seconds=>clock(Math.round(seconds*1000));
  const marks={base:"REF",equal:"=",best:"BEST",pb:"PB",slow:"+"};
  const splitTime=ms=>(ms/1000).toFixed(3);
  const deltaText=d=>d===null?"":(d>0?"+":"")+splitTime(d);
  function splitRow(splits,live=false){
    return '<section class="sectorRow">'+[0,1,2].map(i=>{
      const split=splits[i];
      const mark=split?.mark??"pending";
      const value=split?(live?marks[mark]:splitTime(split.ms)):"";
      const detail=split && !live?'<small>'+(mark==="slow"?"":marks[mark]+" ")+deltaText(split.delta)+'</small>':"";
      return `<span class="sectorCell" data-mark="${mark}">S${i+1} ${value}${detail}</span>`;
    }).join("")+"</section>";
  }
  let shownSplits,shownCount;
  function liveSectors(p){
    const splits=p.splits,n=splits.length;
    if(shownSplits===splits && shownCount===n)return;
    shownSplits=splits;shownCount=n;
    // Retain the completed lap through the straight until the next S1.
    const row=splits.slice(n?3*Math.floor((n-1)/3):0),latest=row.at(-1);
    const detail=latest?`S${row.length} ${splitTime(latest.ms)} ${deltaText(latest.delta)}`:"";
    $("gpSectors").innerHTML=splitRow(row,true)+
      `<output data-mark="${latest?.mark??"pending"}">${detail}</output>`;
  }
  function timingSheet(rows){
    const winner=rows[0].finish;
    const pick=raceTV.award(s,rows);
    const list=rows.map((c,i)=>{
      const gap=i?"+"+(c.finish-winner).toFixed(3):duration(winner);
      return `<li class="${c.player?"you":""}" style="--paint:${c.color}">
        <span>${i+1}</span><strong>${c.name}${c.estimated?'<em class="estimated">Est.</em>':""}</strong>
        <time title="${duration(c.finish)}">${gap}</time><span class="score">${c.points}</span>
      </li>`;
    }).join("");
    return `<section id="gpClassification" aria-label="Race classification">
      <header><span>Pos</span><span>Driver</span><span>Time / gap</span><span>Pts</span></header>
      <ol>${list}</ol>
      ${rows.some(c=>c.estimated)?"<small>Est. · Projected finish for cars still racing when you crossed.</small>":""}
      ${pick?`<aside id="gpAward" style="--paint:${pick.color}">
        <span>★ Driver of the Day</span>
        <section><em>${pick.name}</em> P${pick.grid} → P${pick.place}${pick.estimated?" Est.":""}</section>
        <small>Best ${clock(pick.best)} · Spread ${splitTime(pick.spread)} s</small>
      </aside>`:""}
    </section>`;
  }
  let result,finishTime=0;
  function stopFilm(){
    if(frame)cancelAnimationFrame(frame);
    frame=null;
    delete dialog.dataset.finish;
    $("gpTiming").hidden=$("gpFinishDetail").hidden=$("gpPodium").hidden=true;
    $("gpPodium").replaceChildren();
    $("gpSummary").hidden=false;
  }
  function timingBoard(fallback=false){
    stopFilm();
    press.close();
    $("gpTrack").setAttribute("aria-label","Harbour Circuit results");
    $("gpResult").hidden=false;
    canReplay=!fallback;
    $("gpReplayFinish").hidden=fallback;
    $("gpResult").scrollTop=0;
    $(fallback?"gpRestart":"gpReplayFinish").focus({preventScroll:true});
  }
  function paintFinish(){
    const screen=$("gpTrack");
    const ratio=Math.min(1.6,devicePixelRatio,1710/screen.clientWidth);
    const w=Math.round(screen.clientWidth*ratio),h=Math.round(screen.clientHeight*ratio);
    if(!w || !h)return;
    if(w!==screen.width || h!==screen.height){screen.width=w;screen.height=h;}
    try{
      garageBriefing.finish(screen,ceremony.pose(result,finishTime,reduced()));
    }catch(error){
      console.warn("Showing the classification without the finish scene",error);
      timingBoard(true);
    }
  }
  function playFinish(){
    if(!dialog.open || phase!=="flag" || !result)return;
    stopFilm();
    dialog.dataset.finish=result.kind;
    $("gpTrack").setAttribute("aria-label",result.kind==="garage"?
      "Post-race garage debrief":"Harbour Circuit podium");
    $("gpSummary").hidden=$("gpReplayFinish").hidden=true;
    $("gpTiming").hidden=$("gpFinishDetail").hidden=false;
    const me=result.rows[result.position-1],won=result.position===1;
    $("gpFinishDetail").textContent="Grid P"+result.grid+"   /   "+duration(me.finish)+"   /   +"+me.points+" pts";
    const stage=$("gpPodium");
    stage.hidden=!result.steps.length;
    result.steps.forEach((row,i)=>{
      const rank=[2,1,3][i],step=document.createElement("div");
      step.className="step"+(row.player?" you":"");
      step.style.setProperty("--bay",row.color);
      step.textContent="P"+rank+"  "+row.name+(row.estimated?" · Est.":"");
      if(won && rank===1){
        const cup=document.createElement("span");
        cup.className="cup";
        cup.setAttribute("aria-label","Winner's trophy");
        step.prepend(cup);
      }
      stage.append(step);
    });
    $("gpResult").scrollTop=0;
    $("gpTiming").focus({preventScroll:true});
    finishTime=0;
    paintFinish();
    let start;
    function roll(now){
      if(!dialog.open || !dialog.dataset.finish)return;
      start??=now;
      finishTime=Math.min(ceremony.duration,(now-start)/1000);
      paintFinish();
      if(dialog.dataset.finish && finishTime<ceremony.duration && !reduced())frame=requestAnimationFrame(roll);
      else frame=null;
    }
    if(dialog.dataset.finish && !reduced())frame=requestAnimationFrame(roll);
  }
  $("gpTiming").onclick=()=>timingBoard();
  $("gpReplayFinish").onclick=playFinish;
  $("gpInterview").onclick=()=>{
    if(phase!=="flag" || !result)return;
    stopFilm();
    clearTimeout(radioTimer);
    sound.update("interview",audio());
    $("gpResult").hidden=true;
    $("gpTrack").setAttribute("aria-label","Post-race interview with Kai Mercer");
    press.open(result);
  };
  function finish(){
    if(s.practice){
      lastPractice=s.player.finish;
      bestPractice=Math.min(bestPractice,lastPractice);
      practiceSplits=s.player.splits;
      practiceBests=s.player.personal;
      grid();
      $("gpGrid").scrollTop=0;
      $("gpStart").focus({preventScroll:true});
      return;
    }
    if(s.targets)return startingGrid(s.player.finish);
    result=ceremony.snapshot(gp.classify(s),s.cars.indexOf(s.player)+1,tyre);
    const {rows,position}=result;
    const p=s.player,fast=Math.min(...p.times);
    const recordLap=broadcast.fastest();
    const key=["harbour",s.difficulty,s.assist,p.manual?"manual":"auto",tyre].join(".");
    const best=readLocal(key,null);
    showPhase("flag",position);
    canReplay=true;
    $("gpInterview").hidden=false;
    $("gpStatus").textContent=position===1?"Race winner · P1":position<=3?"Podium · P"+position:"Finished P"+position;
    const record=typeof best!=="number" || p.finish<best;
    if(record)saveLocal(key,p.finish);
    $("gpSummary").innerHTML=`<section id="gpPersonal">
      <small>${levelName()} · Started P${s.cars.indexOf(p)+1} · ${tyre} tyres</small>
      <p><strong>${duration(p.finish)}</strong><b id="gpEarned">+${rows[position-1].points} pts</b></p>
      ${p.times.map((t,i)=>`<div class="lapRow">Lap ${i+1}
        <span>${t===fast?"<b>Fastest</b> ":""}${duration(t)}</span></div>${splitRow(p.splits.slice(i*3,i*3+3))}`).join("")}
      <small>Personal best · ${duration(record?p.finish:best)}</small>
      ${recordLap?`<aside class="tvRecord">Fastest lap · ${recordLap.name} · ${clock(recordLap.ms)}</aside>`:""}
    </section>${timingSheet(rows)}`;
    playFinish();
  }
  let displayed=null;
  function showEvent(event){
    if(event===displayed)return;
    displayed=event;
    const bar=$("gpFlash");
    bar.hidden=!event;
    bar.replaceChildren();
    if(!event)return;
    bar.dataset.event=event.type;
    const title=document.createElement("strong"),detail=document.createElement("span");
    if(event.type==="final"){
      title.textContent="Final lap";
      detail.textContent=event.left===1?"Last sector":event.left+" sectors left";
    }else if(event.type==="pass"){
      title.textContent="Overtake";
      detail.innerHTML=`P${event.from} <i>→</i> P${event.to}`;
    }else{
      title.textContent="Fastest lap";
      detail.textContent=event.name+"  "+clock(event.ms);
    }
    bar.append(title,detail);
  }
  function raceBoard(){
    const p=s.player,field=gp.order(s),position=field.indexOf(p);
    showEvent(broadcast.update(field));
    if(phase==="drive" && !s.finished)syncRadio(position+1);
    $("gpPlace").textContent="P"+(position+1)+" / 8";
    $("gpLap").textContent=p.times.length===gp.laps-1?"FINAL LAP":"LAP "+Math.min(p.times.length+1,gp.laps)+" / "+gp.laps;
    const tower=$("gpOrder"),gaps=broadcast.gaps(field);
    if(tower.dataset.list!=="tower"){
      tower.dataset.list="tower";
      tower.innerHTML='<small>GAP TO LEADER · EST.</small>'+field.map((_,i)=>
        `<div class="tvRow"><i>${i+1}</i><b></b><span></span></div>`).join("");
    }
    field.forEach((c,i)=>{
      const row=tower.children[i+1],name=row.children[1],gap=row.lastChild;
      if(name.textContent!==c.name){
        name.textContent=c.name;
        row.style.setProperty("--paint",c.color);
        row.classList.toggle("you",c===p);
      }
      const text=i===0?(c.finish===null?"LEADER":"FLAG"):gaps[i]===null?"—":"+"+gaps[i].toFixed(2);
      if(gap.textContent!==text)gap.textContent=text;
    });
  }
  function trackStatus(){
    const flag=$("gpFlag"),sectors=gp.cautions(s);
    const signal=phase==="lights"?"start":s.finished?"finish":sectors.length?"yellow":"green";
    const label=signal==="yellow"?"YELLOW  S"+sectors.join("/") :
      signal==="start"?"START LIGHTS":signal==="finish"?"CHEQUERED":"GREEN FLAG";
    if(flag.textContent===label)return;
    flag.dataset.signal=signal;
    flag.textContent=label;
  }
  function display(){
    const p=s.player;
    trackStatus();
    liveSectors(p);
    if(s.targets){
      showEvent(null);
      if(phase==="drive" && !s.finished)syncRadio(1);
      $("gpPlace").textContent=s.practice?"PRACTICE":"QUALI";
      $("gpLap").textContent="SOLO · 1 LAP";
      const target=s.practice?"Best <span>"+(lastPractice?time(bestPractice):"—"):"Pole <span>"+time(s.targets[0]);
      if($("gpOrder").dataset.list!==target){
        $("gpOrder").dataset.list=target;
        $("gpOrder").innerHTML='<div style="--paint:var(--lime)">'+target+'</span></div>';
      }
    }else raceBoard();
    const target=gp.sample(p.distance).target*gp.grip(p);
    $("gpSpeed").textContent=Math.round(p.speed*3.6);
    $("gpGear").textContent="G"+p.gear;
    $("gpBend").hidden=driver;
    if(!driver){
      const d=(p.distance%gp.length+gp.length)%gp.length;
      const next=gp.corners.find(turn=>turn>=d)??gp.length+gp.corners[0];
      const finish=p.distance+next-d>=s.laps*gp.length;
      const right=gp.sample(next).curve>0;
      const label=finish?"Flag":right?"↱ Right":"↰ Left";
      const metres=finish?s.laps*gp.length-p.distance:next-d;
      $("gpBend").textContent=label+" · "+Math.max(0,Math.ceil(metres))+" m";
      $("gpBend").classList.toggle("near",metres<80);
    }
    $("gpEnergy").value=p.energy;
    $("gpDeploy").classList.toggle("using",p.deployed);
    $("gpClock").textContent=time(p.finish===null?s.elapsed-p.lastLine:p.times.at(-1));
    $("gpTarget").textContent="Target "+Math.round(target*3.6)+" km/h";
    $("gpTyre").textContent=tyre+" · Grip "+Math.round(gp.grip(p)*100)+"%";
    const coach=$("gpCoach");
    const brake=p.speed>target+1;
    coach.textContent=phase==="lights"?"Hold gas for launch":p.off?"Return to track":p.contact?"Contact":brake?"BRAKE":
      p.drafting?"Slipstream":p.speed>target-4?"Lift":p.speed<5?"Hold gas":"Accelerate";
    if(phase==="drive"){
      const beside=s.cars.find(c=>c!==p && c.finish===null && Math.abs(gp.gap(p,c))<5 && Math.abs(p.lane-c.lane)<4.5);
      if(p.impact)coach.textContent="Wall contact";
      else if(!brake && !p.off && !p.contact){
        if(beside)coach.textContent=beside.lane>p.lane?"Car right":"Car left";
        else if(p.manual && p.rpm>12000)coach.textContent="Shift up";
        else if(p.deployed)coach.textContent="ERS active";
        else if(!p.drafting && p.speed>5)coach.textContent="";
      }
    }
    coach.classList.toggle("warning",brake || p.off || !!p.contact || !!p.impact);
    if(phase==="lights") Array.from($("gpLights").children).forEach((lamp,i)=>lamp.classList.toggle("red",3-lights>=i*.5));
    sound.update(phase,audio());
    draw(s,false);
  }
  function tick(now){
    if(!active())return;
    carry+=last===null?0:Math.min(.15,(now-last)/1000);
    last=now;
    const input={gas:keys.has("gas"),brake:keys.has("brake"),left:keys.has("left"),right:keys.has("right")};
    input.deploy=keys.has("deploy");
    const pad=gamepad();
    if(pad){
      const buttons=pad.buttons.map(b=>b.pressed),axis=pad.axes[0];
      for(const i of heldPad){
        if(i==="steer"?Math.abs(axis)<=.1:!pressed(pad.buttons[i]))heldPad.delete(i);
      }
      if(!heldPad.has("steer") && Math.abs(axis)>.1) input.steer=Math.sign(axis)*(Math.abs(axis)-.1)/.9;
      input.gas||=heldPad.has(7)?0:pad.buttons[7].value;
      input.brake||=heldPad.has(6)?0:pad.buttons[6].value;
      input.deploy||=!heldPad.has(0) && buttons[0];
      if(buttons[4] && !previousButtons[4]) changeGear(-1);
      if(buttons[5] && !previousButtons[5]) changeGear(1);
      previousButtons=buttons;
    }
    while(carry>=1/60){
      carry-=1/60;
      if(phase==="lights"){
        lights-=1/60;
        if(lights<=0) phase=dialog.dataset.phase="drive";
        $("gpLights").hidden=phase==="drive";
      }else gp.step(s,input,1/60);
    }
    display();
    if(s.finished) finish();
    else frame=requestAnimationFrame(tick);
  }
  function enter(route){
    if(dialog.open)return;
    dialog.dataset.route=route;
    prepared=false;
    lastPractice=null;bestPractice=Infinity;
    practiceSplits=[];practiceBests=[];qualifyingSplits=[];
    dialog.showModal();
    driver=true;tyre="medium";paddles=false;
    overhead??=harbourView($("gpTrack"),$("gpMap"));
    visor??=driverView($("gpTrack"));
    $("gpSummary").replaceChildren();
    $("gpGrid").scrollTop=0;
    const intro=route==="weekend";
    grid(intro?"briefing":"grid");
    if(intro)openBriefing(true);
    else $("gpDraw").focus({preventScroll:true});
  }
  $("enterGP").onclick=()=>enter("quick");
  $("enterWeekend").onclick=()=>enter("weekend");
  $("meetEngineer").onclick=()=>{
    if(phase!=="grid")return;
    showPhase("briefing");
    openBriefing(false);
  };
  function baySetup(){
    return {...settings(),tyre,view:dialog.dataset.view,manual:paddles};
  }
  function editSetup(field,value){
    if(field==="tyre")tyre=value;
    if(field==="view")driver=value==="driver";
    if(field==="manual")paddles=value==="manual";
    if(field==="difficulty"){
      difficulty=value;
      assist.value=presets[difficulty].assist;
    }
    if(field==="assist")assist.value=value;
    if(field==="assist" || field==="difficulty")saveLocal("harbour.setup",settings());
    grid(phase);
    return baySetup();
  }
  function openBriefing(intro){
    garageBriefing.open(intro,baySetup(),editSetup,exit=>{
      if(!dialog.open || phase!=="briefing")return;
      if(exit)return dialog.close();
      // Keep the existing qualifying session, including any setup edits.
      showPhase("grid");
      $(intro?"gpStart":"meetEngineer").focus({preventScroll:true});
    });
  }
  for(const button of $("gpDifficulty").children)button.onclick=()=>editSetup("difficulty",button.dataset.level);
  assist.onchange=()=>editSetup("assist",assist.value);
  $("gpMedium").onclick=()=>editSetup("tyre","medium");
  $("gpSoft").onclick=()=>editSetup("tyre","soft");
  $("gpDriver").onclick=()=>editSetup("view","driver");
  $("gpOverhead").onclick=()=>editSetup("view","assisted");
  $("gpPaddles").onclick=()=>editSetup("manual",paddles?"auto":"manual");
  function changeGear(direction){
    if(phase==="drive" && s.player.manual)gp.shift(s.player,direction);
  }
  $("gpDown").onclick=()=>changeGear(-1);
  $("gpUp").onclick=()=>changeGear(1);
  bind.Space="deploy";
  function launch(){
    prepared=true;
    showPhase(lights>0?"lights":"drive");
    display();
  }
  function prepareTick(now){
    if(!dialog.open || phase!=="preparation")return;
    last??=now;
    const t=(now-last)/1000;
    if(t>=preparation.duration || reduced())return launch();
    const shot=preparation.pose(t);
    try{
      if(t<1.46){
        if(!garageBriefing.release($("gpTrack"),shot,tyre))return launch();
      }else visor(s,false,shot);
    }catch(error){
      console.warn("Skipping driver preparation",error);
      return launch();
    }
    sound.visor(shot.seal);
    frame=requestAnimationFrame(prepareTick);
  }
  $("gpDraw").onclick=()=>{
    if(phase==="grid" && dialog.dataset.route==="quick")startingGrid(null);
  };
  $("gpPractice").onclick=()=>startSolo(true);
  $("gpStart").onclick=()=>startSolo(false);
  function startSolo(practice){
    if(phase!=="grid")return;
    if(practice && dialog.dataset.route!=="weekend")return;
    if(practice){
      s=gp.practice(tyre,dialog.dataset.view,settings(),practiceBests);
      s.player.manual=paddles;
    }
    if(!needsPrep() || reduced())return launch();
    showPhase("preparation");
    $("gpSkip").focus({preventScroll:true});
    frame=requestAnimationFrame(prepareTick);
  }
  $("gpSkip").onclick=()=>{if(phase==="preparation")launch();};
  $("gpRace").onclick=()=>{if(phase==="qualified")launch();};
  $("gpResume").onclick=()=>{if(phase==="pause")launch();};
  $("gpSound").onclick=async()=>{
    const talking=press.active();
    await sound.toggle(talking?"interview":phase,audio());
    if(talking && press.active())press.replayLine();
  };
  $("gpPause").onclick=pause;
  $("gpRestart").onclick=()=>{
    if(phase==="pause" && !s.targets)return startingGrid(s.player.qualifyingTime,s.drawnSlot);
    grid();
    $("gpGrid").scrollTop=0;
    $($("gpDraw").hidden?"gpStart":"gpDraw").focus({preventScroll:true});
  };
  $("gpExit").onclick=$("gpQuit").onclick=()=>dialog.close();
  dialog.oncancel=e=>{
    if(press.active()){e.preventDefault();timingBoard(!canReplay);}
    else if(dialog.dataset.finish){e.preventDefault();timingBoard();}
    else if(active() || phase==="preparation"){e.preventDefault();pause();}
  };
  dialog.onclose=()=>{
    if(dialog.open)return;
    if(briefing.open)briefing.close();
    showPhase("closed");
  };
  dialog.addEventListener("keydown",e=>{
    if(e.repeat && (e.code==="Enter" || e.code==="Space"))e.preventDefault();
    if(!e.repeat && (e.code==="KeyQ" || e.code==="KeyE"))changeGear(e.code==="KeyQ"?-1:1);
    if(!active() || !bind[e.code])return;
    e.preventDefault();
    if(!e.repeat)keys.add(bind[e.code]);
  });
  addEventListener("keyup",e=>keys.delete(bind[e.code]));
  for(const button of dialog.querySelectorAll("[data-gp]")){
    button.onpointerdown=e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(button.dataset.gp);
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>keys.delete(button.dataset.gp);
    button.oncontextmenu=e=>e.preventDefault();
  }
  addEventListener("blur",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  new ResizeObserver(()=>{
    if(!dialog.open || !s || phase==="preparation")return;
    if(press.active())press.resize();
    else if(dialog.dataset.finish)paintFinish();
    else draw(s,phase==="grid");
  }).observe(dialog);
})();
