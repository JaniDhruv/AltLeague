"use strict";
(()=>{
  const gp=grandPrix,dialog=$("gp"),sound=trackside($("gpSound"));
  const keys=new Set();
  const bind={KeyW:"gas",ArrowUp:"gas",KeyS:"brake",ArrowDown:"brake",
    KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"};
  let tyre="medium",s,phase,draw,last,frame,lights,carry;
  const active=()=>phase==="drive" || phase==="lights";
  function time(n){
    const ticks=Math.round(n*100);
    return Math.floor(ticks/6000)+":"+pad(Math.floor(ticks/100)%60)+"."+pad(ticks%100);
  }
  const shifts=[22,31,40,49,58,67,77,90];
  const gear=()=>shifts.findIndex(limit=>s.player.speed<limit);
  function audio(){
    const revs=s.player.speed/shifts[gear()];
    return {...s.player,elapsed:s.elapsed,pitch:78+158*revs,passed:gp.order(s)[0]===s.player};
  }
  function showPhase(next){
    phase=dialog.dataset.phase=next;
    keys.clear();
    $("gpGrid").hidden=phase!=="grid";
    $("gpExit").hidden=phase!=="grid";
    $("gpHud").hidden=$("gpPause").hidden=!active();
    $("gpLights").hidden=phase!=="lights";
    $("gpResult").hidden=!["pause","flag"].includes(phase);
    $("gpResume").hidden=phase!=="pause";
    sound.update(phase,audio());
    last=null;
    if(frame) cancelAnimationFrame(frame);
    frame=null;
    if(active()){
      $("gpPause").focus({preventScroll:true});
      frame=requestAnimationFrame(tick);
    }
  }
  function grid(){
    s=gp.grid(tyre);
    lights=3;carry=0;
    showPhase("grid");
    $("gpSoft").setAttribute("aria-pressed",tyre==="soft");
    $("gpMedium").setAttribute("aria-pressed",tyre==="medium");
    draw(s,true);
  }
  function pause(){
    if(!active())return;
    showPhase("pause");
    $("gpStatus").textContent="Race paused";
    $("gpSummary").innerHTML="<p>W / ↑ gas · S / ↓ brake · A / D or ← / → to steer</p><p>Match the target speed. Brake on red, ease off on amber and accelerate on green. Follow a rival to draft, then pull alongside before contact.</p>";
    $("gpResume").focus();
  }
  function finish(){
    const p=s.player,position=gp.order(s).indexOf(p)+1,fast=Math.min(...p.times);
    const best=readLocal("harbour."+tyre,null);
    showPhase("flag");
    $("gpStatus").textContent=position===1?"Race win!":"Finished P"+position;
    const record=typeof best!=="number" || p.finish<best;
    if(record)saveLocal("harbour."+tyre,p.finish);
    const field=gp.order(s);
    const runningOrder=field.map(c=>{
      const gap=c.finish===null?Math.ceil(gp.length*gp.laps-c.distance)+" m left":
        c===field[0]?time(c.finish):"+"+(c.finish-field[0].finish).toFixed(2)+" s";
      return '<li style="color:'+c.color+'">'+c.name+'<span>'+gap+'</span></li>';
    }).join("");
    $("gpSummary").innerHTML="<p>"+time(p.finish)+" · "+tyre+" tyres</p>"+
      p.times.map((t,i)=>'<div class="lapRow">Lap '+(i+1)+" <b>"+time(t)+(t===fast?" · Fastest":"")+"</b></div>").join("")+
      "<p>"+(record?"New personal best on "+tyre+" tyres":"Personal best · "+time(best))+"</p>"+
      "<small>Order when you crossed the line</small><ol>"+runningOrder+"</ol>";
    $("gpRestart").focus();
  }
  function display(){
    const p=s.player,field=gp.order(s),position=field.indexOf(p);
    $("gpPlace").textContent="P"+(position+1)+" / 8";
    $("gpLap").textContent="LAP "+Math.min(p.times.length+1,gp.laps)+" / "+gp.laps;
    const start=Math.min(5,Math.max(0,position-1));
    const order=field.slice(start,start+3).map((c,i)=>{
      const gap=Math.round(c.distance-p.distance);
      const text=c===p?"":c.finish!==null?"Flag":(gap>0?"+":"")+gap+" m";
      return '<div style="--paint:'+c.color+'">'+(i+1+start)+" "+c.name+"<span>"+text+"</span></div>";
    }).join("");
    if($("gpOrder").dataset.list!==order){
      $("gpOrder").innerHTML=order;
      $("gpOrder").dataset.list=order;
    }
    const target=gp.sample(p.distance).target*gp.grip(p);
    $("gpSpeed").textContent=Math.round(p.speed*3.6);
    $("gpGear").textContent="G"+(gear()+1);
    $("gpClock").textContent=time(s.elapsed-p.lastLine);
    $("gpTarget").textContent="Target "+Math.round(target*3.6)+" km/h";
    $("gpTyre").textContent=tyre+" · Grip "+Math.round(gp.grip(p)*100)+"%";
    const coach=$("gpCoach");
    const brake=p.speed>target+1;
    coach.textContent=phase==="lights"?"Hold gas for launch":p.off?"Return to track":p.contact?"Contact":brake?"BRAKE":
      p.drafting?"Slipstream":p.speed>target-4?"Lift":p.speed<5?"Hold gas":"Accelerate";
    coach.classList.toggle("warning",brake || p.off || !!p.contact);
    if(phase==="lights") Array.from($("gpLights").children).forEach((lamp,i)=>lamp.classList.toggle("red",3-lights>=i*.5));
    sound.update(phase,audio());
    draw(s,false);
  }
  function tick(now){
    if(!active())return;
    carry+=last===null?0:Math.min(.15,(now-last)/1000);
    last=now;
    const input={gas:keys.has("gas"),brake:keys.has("brake"),left:keys.has("left"),right:keys.has("right")};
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
  $("enterGP").onclick=()=>{
    dialog.showModal();
    draw??=harbourView($("gpTrack"),$("gpMap"));
    grid();
    $("gpStart").focus({preventScroll:true});
  };
  $("gpMedium").onclick=()=>{tyre="medium";grid();};
  $("gpSoft").onclick=()=>{tyre="soft";grid();};
  $("gpStart").onclick=$("gpResume").onclick=()=>showPhase(lights>0?"lights":"drive");
  $("gpSound").onclick=()=>sound.toggle(phase,audio());
  $("gpPause").onclick=pause;
  $("gpRestart").onclick=grid;
  $("gpExit").onclick=$("gpQuit").onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(active()){e.preventDefault();pause();}};
  dialog.onclose=()=>showPhase("closed");
  dialog.addEventListener("keydown",e=>{
    if(!active() || !bind[e.code])return;
    e.preventDefault();keys.add(bind[e.code]);
  });
  addEventListener("keyup",e=>keys.delete(bind[e.code]));
  for(const button of $("gpPad").children){
    button.onpointerdown=e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(button.dataset.gp);
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>keys.delete(button.dataset.gp);
    button.oncontextmenu=e=>e.preventDefault();
  }
  addEventListener("blur",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  new ResizeObserver(()=>{if(dialog.open && s)draw(s,phase==="grid");}).observe(dialog);
})();
