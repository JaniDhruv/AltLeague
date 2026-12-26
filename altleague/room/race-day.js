"use strict";
(()=>{
  const gp=grandPrix,dialog=$("gp"),sound=trackside($("gpSound"));
  const keys=new Set();
  const bind={KeyW:"gas",ArrowUp:"gas",KeyS:"brake",ArrowDown:"brake",
    KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right"};
  let tyre="medium",s,phase,overhead,visor,last,frame,lights,carry;
  let driver=true,paddles=false,previousButtons=[];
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
  const shifts=[22,31,40,49,58,67,77,90];
  const gear=()=>driver?s.player.gear-1:shifts.findIndex(limit=>s.player.speed<limit);
  function audio(){
    const revs=s.player.speed/shifts[gear()];
    return {...s.player,elapsed:s.elapsed,pitch:driver?s.player.rpm/60:78+158*revs,passed:gp.order(s)[0]===s.player};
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
    dialog.dataset.view=driver?"driver":"assisted";
    s=gp.grid(tyre,dialog.dataset.view);
    s.player.manual=driver && paddles;
    $("gpDriver").setAttribute("aria-pressed",driver);
    $("gpOverhead").setAttribute("aria-pressed",!driver);
    $("gpPaddles").hidden=$("gpDriverTools").hidden=!driver;
    $("gpShift").hidden=!paddles;
    $("gpPaddles").textContent=paddles?"Manual · Q down / E up":"Gearbox · Automatic";
    $("gpPaddles").setAttribute("aria-pressed",paddles);
    $("gpHelp").textContent=driver?
      "W throttle · S brake · A / D steer. Turn into every bend. Hold Space on the straights to deploy energy. Brake to recharge.":
      "Hold W to accelerate. Brake with S on red. The car follows the bends. Use A / D to pick your line.";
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
    if(driver)$("gpSummary").innerHTML+="<p>Space deploys ERS on throttle. Brake to recharge. "+
      (paddles?"Q downshifts and E upshifts.":"The gearbox shifts automatically.")+"</p>";
    $("gpResume").focus();
  }
  function finish(){
    const p=s.player,position=gp.order(s).indexOf(p)+1,fast=Math.min(...p.times);
    const key=(driver?"cockpit.":"harbour.")+tyre;
    const best=readLocal(key,null);
    showPhase("flag");
    $("gpStatus").textContent=position===1?"Race win!":"Finished P"+position;
    const record=typeof best!=="number" || p.finish<best;
    if(record)saveLocal(key,p.finish);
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
    if(driver){
      $("gpEnergy").value=p.energy;
      $("gpDeploy").classList.toggle("using",p.deployed);
    }
    $("gpClock").textContent=time(s.elapsed-p.lastLine);
    $("gpTarget").textContent="Target "+Math.round(target*3.6)+" km/h";
    $("gpTyre").textContent=tyre+" · Grip "+Math.round(gp.grip(p)*100)+"%";
    const coach=$("gpCoach");
    const brake=p.speed>target+1;
    coach.textContent=phase==="lights"?"Hold gas for launch":p.off?"Return to track":p.contact?"Contact":brake?"BRAKE":
      p.drafting?"Slipstream":p.speed>target-4?"Lift":p.speed<5?"Hold gas":"Accelerate";
    if(driver && phase==="drive"){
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
    if(driver){
      input.deploy=keys.has("deploy");
      const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==="standard");
      if(pad){
        const buttons=pad.buttons.map(b=>b.pressed),axis=pad.axes[0];
        if(Math.abs(axis)>.1) input.steer=Math.sign(axis)*(Math.abs(axis)-.1)/.9;
        input.gas||=pad.buttons[7].value;
        input.brake||=pad.buttons[6].value;
        input.deploy||=buttons[0];
        if(buttons[4] && !previousButtons[4]) changeGear(-1);
        if(buttons[5] && !previousButtons[5]) changeGear(1);
        previousButtons=buttons;
      }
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
  $("enterGP").onclick=()=>{
    dialog.showModal();
    driver=true;
    overhead??=harbourView($("gpTrack"),$("gpMap"));
    visor??=driverView($("gpTrack"));
    grid();
    $("gpStart").focus({preventScroll:true});
  };
  $("gpMedium").onclick=()=>{tyre="medium";grid();};
  $("gpSoft").onclick=()=>{tyre="soft";grid();};
  $("gpDriver").onclick=()=>{driver=true;grid();};
  $("gpOverhead").onclick=()=>{driver=false;grid();};
  $("gpPaddles").onclick=()=>{paddles=!paddles;grid();};
  function changeGear(direction){
    if(phase==="drive" && s.player.manual)gp.shift(s.player,direction);
  }
  $("gpDown").onclick=()=>changeGear(-1);
  $("gpUp").onclick=()=>changeGear(1);
  bind.Space="deploy";
  $("gpStart").onclick=$("gpResume").onclick=()=>showPhase(lights>0?"lights":"drive");
  $("gpSound").onclick=()=>sound.toggle(phase,audio());
  $("gpPause").onclick=pause;
  $("gpRestart").onclick=grid;
  $("gpExit").onclick=$("gpQuit").onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(active()){e.preventDefault();pause();}};
  dialog.onclose=()=>showPhase("closed");
  dialog.addEventListener("keydown",e=>{
    if(!e.repeat && (e.code==="KeyQ" || e.code==="KeyE"))changeGear(e.code==="KeyQ"?-1:1);
    if(!active() || !bind[e.code])return;
    e.preventDefault();keys.add(bind[e.code]);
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
  new ResizeObserver(()=>{if(dialog.open && s)draw(s,phase==="grid");}).observe(dialog);
})();
