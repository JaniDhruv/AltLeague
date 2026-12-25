"use strict";
function peopleTab(mode) {
  $("soloPage").hidden = mode!=="solo";
  $("versusPage").hidden = mode!=="rivals";
  $("teamPage").hidden = mode!=="teams";
  for(const tab of $("peopleTabs").children) tab.setAttribute("aria-pressed",tab.id===mode);
}
const pair = ()=>["A","B"].map(side=>baseSeason.drivers.find(d=>d.id===$("rival"+side).value));
for(const side of ["A","B"]) {
  const select = $("rival"+side);
  for(const row of baseSeason.drivers) select.add(new Option(driverName(row.id),row.id));
  select.selectedIndex = side==="A"?0:1;
  select.onchange = ()=>{
    const other = $("rival"+(side==="A"?"B":"A"));
    if(other.value===select.value) other.value=select.dataset.last;
    rivals();
  };
}
function paintCard(rows) {
  const c=$("posterCard").getContext("2d");
  const gradient=c.createLinearGradient(0,0,1200,630);
  gradient.addColorStop(0,"#1c242d");gradient.addColorStop(1,"#101119");
  c.fillStyle=gradient;c.fillRect(0,0,1200,630);
  c.fillStyle="#c1ff43";c.font="italic 900 32px Arial";
  c.fillText("ALTLEAGUE    /    2025 RIVALRIES",52,62);
  c.lineWidth=2;c.strokeStyle="#38404b";
  for(let i=0;i<=4;i++) {
    c.beginPath();c.moveTo(54,248+i*70);c.lineTo(1146,248+i*70);c.stroke();
  }
  const max=Math.max(1,...rows.map(r=>r.beforePoints));
  rows.forEach((r,i)=>{
    const x=54+555*i;
    const d=roster.get(r.id);
    const color=i?"#76cbff":"#ff993e";
    c.fillStyle=color;c.font="italic 900 76px Arial";
    c.fillText(d.code,x,153);
    c.fillStyle="#ffffff";c.font="bold 48px Arial";
    c.fillText(r.beforePoints+" PTS",x+210,151);
    c.font="26px Arial";c.fillText("P"+r.beforeRank+"   "+d.name+"   /   "+(r.beforePlaces[1]||0)+" wins",x,198);
    c.beginPath();c.moveTo(54,528);
    r.timeline.forEach((step,j)=>c.lineTo(54+1092*(j+1)/sessions.length,528-280*step.actual/max));
    c.strokeStyle=color;c.lineWidth=7;c.setLineDash(i?[13,6]:[]);c.stroke();c.setLineDash([]);
  });
  c.font="22px Arial";c.fillStyle="#c0c8cf";
  c.fillText("Cumulative points  /  24 GPs + 6 sprints",54,571);
  c.font="18px Arial";
  c.fillText("Adapted results · F1DB v2026.23.0 · Marcel Overdijk and contributors · github.com/f1db/f1db · creativecommons.org/licenses/by/4.0/",54,603,1092);
}
function rivals() {
  const [a,b]=pair();
  for(const id of ["rivalA","rivalB"]) $(id).dataset.last=$(id).value;
  const first=roster.get(a.id), second=roster.get(b.id);
  let ahead=0,both=0;
  $("duelHead").innerHTML=`<tr><th>R</th><th>Session</th><th>${first.code}</th><th>${second.code}</th><th>Gap</th></tr>`;
  $("duelRows").innerHTML=sessions.map((s,i)=>{
    const [x,y]=[a,b].map(record=>s.rows.find(row=>row.id===record.id));
    if(s.session==="race" && Number.isInteger(x?.position) && Number.isInteger(y?.position)) {
      both++;ahead+=Number(x.position<y.position);
    }
    const gap=a.timeline[i].actual-b.timeline[i].actual;
    const title=races[s.round-1].location;
    return `<tr><td>${pad(s.round)}</td><td>${s.session==="sprint" ? title+" sprint" : x && y ?
      '<button data-race="'+s.round+'">'+title+" ↗</button>" : title}</td>
      <td>${x?.points??"—"}</td><td>${y?.points??"—"}</td><td>${gap>0?"+":""}${gap}</td></tr>`;
  }).join("");
  $("versus").innerHTML=`<h2>${first.code} ${a.beforePoints} · ${second.code} ${b.beforePoints}</h2>
    <p>${first.name} finished ahead in ${ahead} of ${both} GPs with two numbered finishes. Gap shows ${first.code} minus ${second.code} in season points.</p>`;
  paintCard([a,b]);
}
$("card").onclick=()=>{
  const link=document.createElement("a");
  link.download="AltLeague-"+pair().map(r=>roster.get(r.id).code).join("-")+"-2025.png";
  link.href=$("posterCard").toDataURL();
  link.click();
};
$("duelRows").onclick=e=>{
  const round=+e.target.dataset.race;
  if(!round) return;
  const [a,b]=pair();
  watch(round,1,roster.get(a.id).code);
  choose("B",roster.get(b.id).code);
};
for(const t of baseSeason.teams) $("constructor").add(new Option(driverName(t.id),t.id));
function contributions() {
  const t=baseSeason.teams.find(r=>r.id===$("constructor").value);
  const sums=new Map();
  for(const session of sessions) for(const row of session.rows) {
    if(row.team===t.id) sums.set(row.id,(sums.get(row.id)||0)+row.points);
  }
  $("contributors").innerHTML=`<div class="kicker">P${t.beforeRank} / CONSTRUCTORS</div>
    <h1>${driverName(t.id)} · ${t.beforePoints} pts</h1><p>All 30 sessions · Points earned with this constructor only</p>`+
    [...sums].sort((a,b)=>b[1]-a[1]).map(([id,pts])=>{
      const pct=100*pts/Math.max(1,t.beforePoints);
      return `<button class="share" data-id="${id}" style="--accent:${colors[t.id]};--value:${pct}%">${driverName(id)} ↗
        <b>${pts} pts · ${pct.toFixed(1)}%</b></button>`;
    }).join("");
}
$("contributors").onclick=e=>{
  const id=e.target.closest("button")?.dataset.id;
  if(id){$("person").value=roster.get(id).code;peopleTab("solo");driverSeason();}
};
$("constructor").onchange=contributions;
$("solo").onclick=()=>peopleTab("solo");
$("teams").onclick=()=>{peopleTab("teams");contributions();};
$("rivals").onclick=()=>{
  peopleTab("rivals");
  const id=[...roster.values()].find(d=>d.code===$("person").value).id;
  $("rivalA").value=id;
  if($("rivalB").value===id) $("rivalB").selectedIndex=$("rivalA").selectedIndex===0?1:0;
  rivals();
};
