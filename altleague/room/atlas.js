"use strict";
// Natural Earth v5.1.2 ne_110m_land, public domain. One bit per 1° cell
// centre, west to east from the southernmost row, least significant bit first.
const mask = atob(land);
const earth = $("earth"), context = earth.getContext("2d");
const radians = Math.PI/180;
const coast = [];
for(let i=0;i<64800;i++) {
  if(mask.charCodeAt(i>>3)&(1<<(i%8))) coast.push([i%360-179.5,Math.floor(i/360)-89.5]);
}
let longitude=0, latitude=0, spin, pins=[], drag;
const destination = ()=>races[+$("venue").value-1];
function globe() {
  const sin = Math.sin(latitude*radians), cos = Math.cos(latitude*radians);
  function project(lon,lat) {
    const angle = (lon-longitude)*radians, y = Math.sin(lat*radians), radius = Math.cos(lat*radians);
    const z = radius*Math.cos(angle);
    if (sin*y+cos*z<0) return;
    return [380+348*radius*Math.sin(angle),380-348*(cos*y-sin*z)];
  }
  const g=context.createRadialGradient(250,180,20,380,380,350);
  g.addColorStop(0,"#264b50");g.addColorStop(1,"#0b171f");
  context.clearRect(0,0,760,760);
  function dot(x,y,r,fill) {
    context.beginPath();context.arc(x,y,r,0,2*Math.PI);
    context.fillStyle=fill;context.fill();
  }
  dot(380,380,352,"#598789");dot(380,380,350,g);
  context.fillStyle="#66878a";
  for(const [lon,lat] of coast) {
    const p=project(lon,lat);
    if(p) context.fillRect(p[0],p[1],3,3);
  }
  context.fillStyle="#ffffff40";
  for(let x=-180;x<180;x+=2) for(let y=-90;y<=90;y+=2) {
    if(x%20 && y%20) continue;
    const p=project(x,y);
    if(p) context.fillRect(p[0],p[1],1.8,1.8);
  }
  pins=[];
  for (const r of [...races].sort((a,b)=>Number(a===destination())-Number(b===destination()))) {
    const p=project(r.lon,r.lat);
    if(!p) continue;
    pins.push({r,x:p[0],y:p[1]});
    const chosen=r===destination();
    if(chosen) dot(...p,32,"#bcff492e");
    dot(...p,chosen?15:8,"#10141a");
    dot(...p,chosen?11:5,chosen?"#bcff49":"#f2fbff");
    if(chosen) {
      context.font="bold 22px monospace";context.fillStyle="#ceff79";
      context.fillText("R"+pad(r.round),p[0]>600?p[0]-71:p[0]+22,p[1]-16);
    }
  }
}
const reduced = ()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function fly() {
  const r=destination();
  $("destination").innerHTML=`<h1>${r.location}</h1><p>${r.circuit}</p>
    <p>${r.date} · ${r.total} laps</p>${outline(r)}`;
  cancelAnimationFrame(spin);
  const start=performance.now(), x=longitude, y=latitude;
  const delta=((r.lon-x)%360+540)%360-180;
  function move(t) {
    const k=reduced()?1:1-(1-Math.min(1,(t-start)/800))**3;
    longitude=x+delta*k;latitude=y+(r.lat-y)*k;
    globe();
    if(k<1) spin=requestAnimationFrame(move);
  }
  move(start);
}
earth.onpointerdown=e=>{
  cancelAnimationFrame(spin);
  earth.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,longitude,latitude};
};
earth.onpointermove=e=>{
  if(!drag) return;
  longitude=drag.longitude-(e.clientX-drag.x)*130/earth.clientWidth;
  latitude=Math.max(-85,Math.min(85,drag.latitude+(e.clientY-drag.y)*130/earth.clientHeight));
  globe();
};
earth.onpointercancel=()=>{drag=null;};
earth.onpointerup=e=>{
  if(!drag) return;
  const distance=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
  drag=null;
  if(distance>6) return;
  const rect=earth.getBoundingClientRect(), scale=760/rect.width;
  const dist=p=>Math.hypot(p.x-(e.clientX-rect.left)*scale,p.y-(e.clientY-rect.top)*scale);
  const near=pins.sort((a,b)=>dist(a)-dist(b))[0];
  if(near && dist(near)<30) { $("venue").value=near.r.round;fly(); }
};
for(const r of races) $("venue").add(new Option(pad(r.round)+" · "+short(r),r.round));
$("atlas").onclick=()=>{
  $("venue").value=race.round;
  $("tour").showModal();
  showMap();
};
$("venue").onchange=fly;
$("tourNext").onclick=()=>{ $("venue").value=destination().round%24+1;fly(); };

function chapters(r) {
  const at=n=>r.drivers.find(d=>d.laps[n-1]?.[0]===1);
  const pivot=stories.find(s=>s[0]===r.round);
  const {peak}=stats[r.round-1];
  const win=r.drivers.find(d=>d.finish===1);
  const dsq=r.drivers.filter(d=>d.finish==="DSQ");
  return [
    [1,at(1).code,"Lights out",at(1).name+" leads after the first recorded lap at "+r.circuit+"."],
    pivot ? [pivot[1],pivot[2],pivot[3],pivot[4]] :
      [peak.n,at(peak.n).code,"The busiest lap",peak.moves+" drivers changed position. "+peak.pits+" pit visits were recorded. "+at(peak.n).name+" led."],
    [r.total,win.code,"The verdict",win.name+" wins. "+(dsq.length ?
      "Disqualified after the race · "+dsq.map(d=>d.code).join(", ") :
      "The podium · "+[1,2,3].map(p=>r.drivers.find(d=>d.finish===p).name).join(" / "))]
  ];
}
let chapter, advance;
function showMap() {
  clearTimeout(advance);
  $("cinema").hidden=true;$("planet").hidden=false;
  fly();
}
function tell(index,auto) {
  clearTimeout(advance);cancelAnimationFrame(spin);
  chapter=index;
  $("cinema").hidden=false;$("planet").hidden=true;
  const r=destination(),[n,code,title,description]=chapters(r)[index];
  const d=r.drivers.find(entry=>entry.code===code);
  $("scene").style.setProperty("--accent",colors[d.team]);
  $("scene").innerHTML=`${outline(r)}<b>${short(r)} · Chapter ${index+1}/3</b>
    <div class="kicker">LAP ${n} / ${r.total} · ${code}</div><h1>${title}</h1><p>${description}</p>`;
  $("nextScene").textContent=index===2?"Restart":"Next chapter";
  $("pauseScene").hidden=index===2;
  $("pauseScene").textContent=auto?"Pause":"Play";
  if(auto && index<2) advance=setTimeout(()=>tell(index+1,true),6500);
  $("jumpScene").onclick=()=>{$("tour").close();watch(r.round,n,code);};
}
$("film").onclick=()=>tell(0,!reduced());
$("mapBack").onclick=showMap;
$("pauseScene").onclick=()=>tell(chapter,$("pauseScene").textContent==="Play");
$("nextScene").onclick=()=>tell((chapter+1)%3,false);
$("tour").onclose=()=>{clearTimeout(advance);cancelAnimationFrame(spin);};
