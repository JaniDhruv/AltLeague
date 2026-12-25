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
