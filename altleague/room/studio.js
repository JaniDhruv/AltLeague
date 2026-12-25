"use strict";
const roster = new Map(races.flatMap(r => r.drivers.map(d => [d.id,d])));
const baseSeason = seasonLab.compare(sessions,[]);
const titleHolder = baseSeason.drivers[0].id;
const driverName = id => roster.get(id)?.name ?? team({team:id});
const sessionStore = new Map();
function saveLocal(key,value) {
  const text = JSON.stringify(value);
  sessionStore.set(key,text);
  try { localStorage.setItem("altleague.2025."+key,text); } catch { /* In-memory fallback. */ }
}
function readLocal(key,fallback) {
  try {
    const text = sessionStore.get(key) ?? localStorage.getItem("altleague.2025."+key);
    return text ? JSON.parse(text) : fallback;
  } catch { return fallback; }
}
function studio(page) {
  view(true);
  $("discover").hidden = true;
  $("home").setAttribute("aria-pressed",false);
  $("studio").setAttribute("aria-pressed",true);
  $("multiverse").hidden = false;
  for (const button of $("worldTabs").children) {
    $(button.id+"Page").hidden = button.id !== page;
    button.setAttribute("aria-pressed",button.id === page);
  }
}
function setCases(select) {
  select.replaceChildren(...cases.map((c,i)=>new Option(c.event.replace("Grand Prix","GP")+" · "+c.name,i)));
}
function setPositions(select,index) {
  select.replaceChildren(...cases[index].outcomes.map((_,i)=>new Option("P"+(i+1),i+1)));
}
function titleReason(rows) {
  const [a,b] = rows;
  if (a.afterTied) return "Unresolved tie requiring an FIA decision.";
  if (a.afterPoints!==b.afterPoints) return driverName(a.id)+" wins by "+(a.afterPoints-b.afterPoints)+" pts.";
  const p = Array.from({length:21},(_,i)=>i).find(i=>i>0 && (a.afterPlaces[i]||0)!==(b.afterPlaces[i]||0));
  return driverName(a.id)+" wins on countback · "+(a.afterPlaces[p]||0)+" vs "+(b.afterPlaces[p]||0)+" GP "+(p===1?"wins":"P"+p+" finishes")+".";
}
function standings(rows,side,label,limit=rows.length) {
  const sorted = [...rows].sort((a,b)=>a[side+"Rank"]-b[side+"Rank"]);
  return `<section class="panel scores"><h3>${label}</h3>` + sorted.slice(0,limit).map(row=>{
    const delta = side==="after" && row.delta;
    return `<div style="--bar:${Math.round(row[side+"Points"]*100/Math.max(1,sorted[0][side+"Points"]))}%">
      <small>P${row[side+"Rank"]}${row[side+"Tied"]?"=":""}</small>
      <b>${driverName(row.id)}</b><span class="${delta>0?"up":"down"}">${delta ? (delta>0?"+":"")+delta : ""}</span>
      <strong>${row[side+"Points"]}</strong></div>`;
  }).join("")+"</section>";
}
function split(rows,limit) {
  return '<div class="split">'+standings(rows,"before","History",limit)+standings(rows,"after","Your universe",limit)+'</div>';
}
const flips = new Set();
cases.forEach((c,i)=>c.outcomes.forEach((o,j)=>{
  if (!o.drivers[0].afterTied && o.drivers[0].id!==titleHolder) flips.add(i+"/"+(j+1));
}));
const stored = readLocal("heist",[]);
const solved = new Set(Array.isArray(stored) ? stored.filter(k=>flips.has(k)) : []);
function vault() {
  $("progress").textContent = solved.size+" of "+flips.size+" found";
  $("vault").innerHTML = [...flips].map((_,i)=>i<solved.size?"<i class='won'></i>":"<i></i>").join("");
  $("found").innerHTML = [...solved].map(key=>{
    const [i,p] = key.split("/");
    return `<button class="ghost" data-key="${key}">✓ ${cases[i].code} · R${cases[i].round} · P${p}</button>`;
  }).join("");
  saveLocal("heist",[...solved]);
}
function tryFinish() {
  const i = +$("target").value, position = +$("finishPick").value, c = cases[i];
  const {drivers} = seasonLab.compare(sessions,[{race:c,position}]);
  const key = i+"/"+position;
  const hit = flips.has(key);
  const label = solved.has(key) ? "Already found" : hit ? "Title changed" : "Champion unchanged";
  if(hit) solved.add(key);
  vault();
  $("verdict").innerHTML = `<div class="kicker">${label} / ${c.code} P${position}</div>
    <h2>${titleReason(drivers)}</h2>
    <button class="ghost" id="checkTurn">See ${short(races[c.round-1])} · L${c.laps} ↗</button>
    <a href="${c.url}" target="_blank" rel="noopener noreferrer">Retirement evidence ↗</a>`;
  $("checkTurn").onclick = ()=>watch(c.round,c.laps,c.code);
  const shifts = c.outcomes[position-1].race.filter(r=>r.delta);
  $("realities").innerHTML = split(drivers,3) + '<div class="changes">' +
    shifts.map(r=>`<span>${roster.get(r.id).code} · ${r.before} → ${r.after} <b class="${r.delta>0?"up":"down"}">${r.delta>0?"+":""}${r.delta}</b></span>`).join("") + "</div>";
}
function clearAttempt() {
  $("verdict").replaceChildren();
  $("realities").innerHTML = standings(baseSeason.drivers,"before","2025 championship · Top three",3);
}
setCases($("target"));
$("target").onchange = ()=>{setPositions($("finishPick"),$("target").value);clearAttempt();};
$("finishPick").onchange = clearAttempt;
$("target").onchange();
$("tryFinish").onclick = tryFinish;
$("found").onclick = e=>{
  if(!e.target.dataset.key) return;
  const [i,p] = e.target.dataset.key.split("/");
  $("target").value = i;
  $("target").onchange();
  $("finishPick").value = p;
  tryFinish();
};
$("resetHeist").onclick = ()=>{solved.clear();vault();clearAttempt();};
$("heist").onclick = $("studio").onclick = $("hunt").onclick = ()=>studio("hunt");
vault();
