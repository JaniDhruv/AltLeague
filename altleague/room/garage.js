// Garage order follows the final Constructors' standings.
(()=>{
  const liveries={
    mclaren:["#ff7b0b","#191f29","#83defe"],mercedes:["#a9bdc6","#0b333b","#05ffe0"],
    "red-bull":["#283579","#ed323c","#ffdf29"],ferrari:["#ff182e","#faf8f5","#ffe229"],
    williams:["#145adc","#171d51","#31e7fc"],"aston-martin":["#02806e","#132f32","#d4ff37"],
    "kick-sauber":["#75fb27","#111919","#bcff37"],"racing-bulls":["#eef3ff","#384ced","#ed353c"],
    haas:["#eaeff1","#ec342b","#1c2027"],alpine:["#1e63ae","#ff8dcf","#fffaff"]
  };
  const teams=baseSeason.teams, canvas=$("showCar");
  const presets={hero:[.61,.185],front:[Math.PI/2,.13],side:[0,.07],rear:[-Math.PI/2,.13],overhead:[0,Math.PI/2]};
  let [yaw,tilt]=presets.hero, index=0, mesh, drag, spinning=false, frame, last;
  function draw(time) {
    frame=null;
    if ($("garage").hidden || !canvas.clientWidth) {spin(false);return;}
    if(spinning) {
      yaw+=Math.min(80,time-last)*.0005;
      last=time;
      schedule();
    }
    const overhead=Math.max(0,Math.min(1,(tilt-.38)*2));
    const box=canvas.getBoundingClientRect();
    const label=($("designation").getBoundingClientRect().bottom-box.top)/box.height;
    const controls=(document.querySelector("#showroom .camera").getBoundingClientRect().top-box.top)/box.height;
    drawShowCar(canvas,mesh,yaw,tilt,!!drag || spinning,{label,controls,overhead});
    $("showroom").style.setProperty("--top-view",overhead);
  }
  function schedule() {frame??=requestAnimationFrame(draw);}
  function mark(angle) {
    for(const btn of document.querySelectorAll("[data-angle]"))
      btn.setAttribute("aria-pressed",btn.dataset.angle===angle);
  }
  function spin(on) {
    spinning=on;
    $("turntable").setAttribute("aria-pressed",on);
    if(on){mark();last=performance.now();}
    if(canvas.clientWidth) schedule();
  }
  $("turntable").onclick=()=>spin(!spinning);
  const wide=$("wideBay"),expand=$("expandBay");
  function expandLabel(active) {
    expand.setAttribute("aria-pressed",active);
    expand.title=active?"Exit expanded view":"Expand garage";
    expand.setAttribute("aria-label",expand.title);
  }
  expand.onclick=()=>{
    if(wide.open) return wide.close();
    wide.append($("showroom"));
    expandLabel(true);
    wide.showModal();
    expand.focus();
  };
  wide.onclose=()=>{
    wide.after($("showroom"));
    expandLabel(false);
    expand.focus({preventScroll:true});
  };
  for(const btn of document.querySelectorAll("[data-angle]")) btn.onclick=()=>{
    spin(false);
    [yaw,tilt]=presets[btn.dataset.angle];
    mark(btn.dataset.angle);
  };
  mark("hero");
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return;
    spin(false);
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,tilt};
  };
  const limit=t=>Math.min(Math.PI/2,Math.max(.035,t));
  canvas.onpointermove=e=>{
    if(!drag || !e.isPrimary) return;
    mark();
    yaw=drag.yaw+5*(e.clientX-drag.x)/canvas.clientWidth;
    tilt=limit(drag.tilt+3*(drag.y-e.clientY)/canvas.clientHeight);
    schedule();
  };
  canvas.onlostpointercapture=()=>{drag=null;schedule();};
  canvas.onkeydown=e=>{
    if(!["ArrowDown","ArrowUp","ArrowRight","ArrowLeft"].includes(e.key))return;
    e.preventDefault();spin(false);mark();
    yaw+=e.key==="ArrowRight"?.14:e.key==="ArrowLeft"?-.14:0;
    tilt=limit(tilt+(e.key==="ArrowUp"?.12:e.key==="ArrowDown"?-.12:0));
  };
  new ResizeObserver(()=>{if(mesh)schedule();}).observe(canvas);
  function visit(i) {
    index=(i+teams.length)%teams.length;
    const {id,beforePoints,beforeRank}=teams[index], car=cars[id];
    $("garage").style.setProperty("--bay",colors[id]);
    $("baySelect").value=id;
    for(const el of $("garages").children) el.setAttribute("aria-pressed",el.dataset.bay===id);
    $("constructorName").textContent=team({team:id});
    $("bayNo").textContent="GARAGE  /  "+pad(index+1);
    $("designation").textContent=$("frameName").textContent=car.chassis;
    $("motor").textContent=car.engine;
    $("seasonRank").textContent="P"+beforeRank+" · "+beforePoints+" pts";
    mesh=showModel(...liveries[id],car.chassis);
    showLineup(id);
    schedule();
    saveLocal("garage",id);
  }
  teams.forEach(({id},i)=>{
    const button=document.createElement("button");
    button.dataset.bay=id;
    button.textContent=team({team:id});
    button.style.setProperty("--stripe",colors[id]);
    button.onclick=()=>visit(i);
    $("garages").append(button);
    $("baySelect").add(new Option(button.textContent,id));
  });
  $("baySelect").onchange=()=>visit($("baySelect").selectedIndex);
  $("bayPrev").onclick=()=>visit(index-1);
  $("bayNext").onclick=()=>visit(index+1);
  $("enterGarage").onclick=$("paddock").onclick=()=>{
    view(true);
    $("discover").hidden=true;
    $("home").setAttribute("aria-pressed",false);
    $("paddock").setAttribute("aria-pressed",true);
    $("garage").hidden=false;
    const saved=readLocal("garage","mclaren");
    visit(Math.max(0,teams.findIndex(t=>t.id===saved)));
  };
})();

// Round numbers stay fixed as fans switch garages.
function showWeekends(id,round) {
  const weeks=races.map(r=>{
    const pair=r.drivers.filter(d=>d.team===id);
    const gp=pair.reduce((sum,d)=>sum+d.points,0);
    const sprint=sessions.find(s=>s.round===r.round && s.session==="sprint");
    const extra=sprint?.rows.filter(row=>row.team===id).reduce((sum,row)=>sum+row.points,0);
    return {r,pair,gp,extra,total:gp+(extra??0)};
  });
  const chosen=weeks[round-1];
  const best=weeks.reduce((a,b)=>a.total>=b.total?a:b);
  for(const {r,total} of weeks) {
    const b=$("weekends").children[r.round-1];
    b.setAttribute("aria-pressed",round===r.round);
    b.style.setProperty("--points",total+"%");
    b.title=`R${pad(r.round)} · ${short(r)} · ${total} pts`;
    b.setAttribute("aria-label",b.title);
    b.innerHTML=`<strong>${total}</strong><i></i>${pad(r.round)}`;
  }
  $("weekTitle").textContent=chosen
    ? `${short(chosen.r)} · ${chosen.gp} GP pts`+(chosen.extra===undefined?"":` + ${chosen.extra} sprint pts`)
    : `Best haul · ${short(best.r)} · ${best.total} pts`;
  $("teamFeed").hidden=!chosen;
  $("teamRecap").hidden=!chosen;
  $("teamFeed").replaceChildren();
  if(!chosen) return;
  for(const d of chosen.pair) {
    const b=document.createElement("button");
    b.dataset.feed=d.code;
    b.disabled=!d.laps.length;
    const star=readLocal("star",null)===d.code?"★ ":"";
    b.innerHTML=`<strong>${star}${d.code}</strong> <b>${finish(d)}</b>
      ${lapTrace(d,chosen.r.total)}
      <small>${d.laps.length?`L1 P${d.laps[0][0]} · ${d.laps.length} timed laps`:"No timed laps"}</small>
      <span>${d.laps.length?"▶ Follow "+d.code:"Unavailable"}</span>`;
    b.onclick=()=>followEntry(round,d.code);
    $("teamFeed").append(b);
  }
}
for(const r of races) {
  const b=document.createElement("button");
  b.dataset.week=r.round;
  b.onclick=()=>{
    $("lineup").value=r.round;
    showLineup($("baySelect").value);
  };
  $("weekends").append(b);
}

function lapTrace(d,total) {
  const line=d.laps.map(([p],i)=>`${300*i/(total-1)},${2*p}`).join(" ");
  return `<svg class="lapTrace" viewBox="-1 0 302 42" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 2h300M0 21h300M0 40h300" stroke="#ffffff24" stroke-width=".7"/>
    <polyline points="${line}" stroke="var(--bay)" fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
  </svg>`;
}
