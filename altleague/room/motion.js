"use strict";
let runners, distance, duration, frame, previousFrame;
function stopLap() {
  cancelAnimationFrame(frame);
  frame=null;
  $("runLap").textContent="Play";
}
function drawLap(ms) {
  $("second").value=ms;
  $("second").style.setProperty("--progress",(duration ? ms*100/duration : 0)+"%");
  $("elapsed").textContent=clock(ms);
  for(const {d,time,marker,bar,status} of runners) {
    if(!time) continue;
    const ratio=Math.min(ms/time,1);
    const {x,y}=$("route").getPointAtLength(ratio*distance);
    marker.setAttribute("transform","translate("+x+" "+y+")");
    bar.style.width=ratio*100+"%";
    status.textContent=ms>=time?"Finished":Math.floor(100*ratio)+"%";
  }
  if(ms>=duration) stopLap();
}
function stepLap(now) {
  const ms=Math.min(duration,Math.round(+$("second").value+(now-previousFrame)*+$("factor").value));
  previousFrame=now;
  drawLap(ms);
  if(ms<duration) frame=requestAnimationFrame(stepLap);
}
$("ghosts").onclick=()=>{
  pause();stopLap();
  const host=$("viewer").classList.contains("stage") ? $("viewer") : document.body;
  host.append($("motion"));
  $("motion").showModal();
  $("ghostTitle").textContent=short(race)+" · Lap "+lap;
  $("route").setAttribute("d",race.track+"Z");
  distance=$("route").getTotalLength();
  $("dots").replaceChildren();
  $("lapTimes").replaceChildren();
  runners=["A","B"].map((side,i)=>{
    const d=selected(side), row=sample(d);
    const tint=colors[d.team], color=i && tint===colors[selected("A").team]?"white":tint;
    const box=document.createElement("div");
    $("lapTimes").append(box);
    box.style.setProperty("--tint",color);
    box.innerHTML=`<b>${d.code}</b><span>${row?clock(row[1])+(row[2]?" · PIT":""):"No recorded time"}</span>
      <small></small><i></i>`;
    if(!row) return {};
    const marker=document.createElementNS("http://www.w3.org/2000/svg","g");
    marker.innerHTML=`<circle r="${i?3:5}" fill="${color}" stroke="#090e12" stroke-width="1"/>
      <text text-anchor="middle" y="${i?13:-8}" fill="${color}">${d.code}</text>`;
    $("dots").append(marker);
    return {time:row[1],marker,bar:box.querySelector("i"),status:box.querySelector("small")};
  });
  duration=Math.max(...runners.map(r=>r.time??0));
  $("second").max=duration;
  $("runLap").disabled=$("second").disabled=!duration;
  drawLap(0);
};
$("runLap").onclick=()=>{
  if(frame!==null) {stopLap();return;}
  if(+$("second").value>=duration) drawLap(0);
  previousFrame=performance.now();
  frame=requestAnimationFrame(stepLap);
  $("runLap").textContent="Pause";
};
$("second").oninput=()=>{stopLap();drawLap(+$("second").value);};
$("motion").onclose=stopLap;
