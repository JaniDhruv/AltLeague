// Static, original helmet illustrations. Team colour follows the selected entry.
function suit(d,prefix) {
  const lid={
    NOR:"#d1ff17",PIA:"#ff4549",VER:"#f3eddb",LAW:"#ff5488",TSU:"#fb434d",
    HAD:"#ffda32",LEC:"#f7394b",HAM:"#fff142",ANT:"#38edbe",RUS:"#64c6ff",
    SAI:"#ffcb2b",ALB:"#fa989a",GAS:"#fa506f",DOO:"#e1f0ff",COL:"#62dcff",
    ALO:"#51aaff",STR:"#d0f72e",OCO:"#fe5151",BEA:"#f7df79",HUL:"#53e6ff",BOR:"#fcdf36"
  }[d.code]??d.color;
  const id=prefix+d.code;
  return `<svg aria-hidden="true" viewBox="0 0 220 220" class="suit">
    <defs>
      <linearGradient id="glass${id}" x2=".24" y2="1">
        <stop stop-color="#121628"/><stop offset=".4" stop-color="#365175"/>
        <stop offset=".48" stop-color="#a7f2ff"/><stop offset=".55" stop-color="#172539"/>
        <stop offset="1" stop-color="#08070d"/>
      </linearGradient>
      <linearGradient id="shade${id}">
        <stop stop-color="#000" stop-opacity=".6"/><stop offset=".4" stop-color="#fff" stop-opacity=".1"/>
        <stop offset=".72" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".85"/>
      </linearGradient>
    </defs>
    <path fill="var(--bay)" d="M8 220l9-42q2-16 28-24l29-9 6-20h60l6 20 32 11q24 8 26 28l8 36Z"/>
    <path fill="#101723" d="M52 220l-6-42-23-12 24-12 35-11 29 18 27-18 41 13 16 10-20 12-7 42Z"/>
    <path fill="var(--bay)" d="M50 155l30-9 30 20 31-20 30 10-9 49-51-17-53 17Z"/>
    <path fill="url(#shade${id})" d="M8 220l9-42q2-16 28-24l29-9 6-20h60l6 20 32 11q24 8 26 28l8 36Z"/>
    <path stroke="#ffffff8c" stroke-width="2" d="M110 165v55M24 178l14 6m144 0 15-6M68 174l20-4"/>
    <path fill="#0b1019" d="M70 122l4 27 36 20 37-21 4-29Z"/>
    <path fill="${lid}" d="M51 80Q46 13 110 12q63 0 59 68l-5 37-19 23-36 6-36-6-18-23Z"/>
    <path fill="#141826" d="M60 44l34 7-17-30 14-6 18 31 19-31 16 7-20 28 36-8 7 16-56 15-57-16ZM55 99l43 13-23 2 23 23-28-11ZM164 99l-43 13 24 2-23 23 30-12Z"/>
    <path fill="#fff" d="M66 34q12-17 42-19L87 24l13 5Z" opacity=".7"/>
    <path fill="var(--bay)" d="M54 53l57 5 54-5-1 19H56ZM78 142l19-15h26l15 15-26 4Z"/>
    <path fill="url(#shade${id})" d="M51 80Q46 13 110 12q63 0 59 68l-5 37-19 23-36 6-36-6-18-23Z"/>
    <path fill="url(#glass${id})" stroke="#0c101a" stroke-width="5" d="M53 65Q105 73 167 65l-6 29q-46 23-101 0Z"/>
    <path fill="#fff" opacity=".27" d="M69 71l32 3-20 26-12-5Zm38 3h8L93 102l-6-1Z"/>
    <g fill="#10131b" stroke="#84909d" stroke-width="2"><circle cx="55" cy="80" r="6"/><circle cx="165" cy="80" r="6"/></g>
    <path stroke="#151823" stroke-width="3" d="M100 119h19m-17 5h15"/>
    <text x="142" y="187" fill="white" stroke="#0006" stroke-width="2" paint-order="stroke" font-size="24" font-weight="1000" font-style="italic" text-anchor="middle">${d.number}</text>
  </svg>`;
}

for(const r of races) $("lineup").add(new Option("R"+pad(r.round)+" · "+short(r),r.round));
$("lineup").onchange=()=>showLineup($("baySelect").value);
$("meetCrew").onclick=()=>{
  $("pitCrew").scrollIntoView({behavior:reduced()?"instant":"smooth"});
  $("lineup").focus({preventScroll:true});
};
function formTile(d) {
  const podium=Number.isInteger(d.finish) && d.finish<=3;
  return `<i class="${podium?"podium":""}">${d.finish==="WITHDRAWN"?"WD":finish(d)}</i>`;
}
function showLineup(id) {
  const members=new Map();
  for(const r of races) for(const d of r.drivers) {
    if(d.team!==id) continue;
    if(!members.has(d.id)) members.set(d.id,{d,events:[],points:0});
    members.get(d.id).events.push(r);
  }
  for(const s of sessions) for(const row of s.rows)
    if(row.team===id) members.get(row.id).points+=row.points;
  const round=+$("lineup").value;
  showWeekends(id,round);
  $("crew").replaceChildren();
  for(const {d,events,points} of members.values()) {
    if(round && !events.some(r=>r.round===round)) continue;
    const btn=document.createElement("button");
    btn.dataset.pass=d.code;
    const recent=events.filter(r=>!round || r.round<=round).slice(-5);
    const pinned=readLocal("star",null)===d.code;
    btn.innerHTML=`<span class="watermark" aria-hidden="true">${d.number}</span>${suit(d,"card")}
      <small>${pinned?"★ ":""}${d.code} &nbsp; / &nbsp; #${d.number}</small>
      <strong>${d.name}</strong><span>${people[d.id].nationality} · ${events.length} GPs</span>
      <span class="formStrip" aria-label="Recent GP results with this team">${recent.map(r=>
        formTile(r.drivers.find(row=>row.id===d.id))).join("")}</span>
      <b>Open pass ↗</b>`;
    btn.onclick=()=>openPass(d,events,points,round);
    $("crew").append(btn);
  }
}
function openPass(d,events,points,round) {
  const bio=people[d.id];
  const season=baseSeason.drivers.find(row=>row.id===d.id);
  const dialog=$("driverPass");
  const results=events.map(r=>r.drivers.find(row=>row.id===d.id));
  const wins=results.filter(row=>row.finish===1).length;
  const podiums=results.filter(row=>Number.isInteger(row.finish) && row.finish<=3).length;
  $("passRecord").textContent=`${wins} win${wins===1?"":"s"} · ${podiums} podium${podiums===1?"":"s"}`;
  const pin=$("pinDriver");
  function showPin(){
    const active=readLocal("star",null)===d.code;
    pin.textContent=active?"★ Pinned":"☆ Pin driver";
    pin.setAttribute("aria-pressed",active);
  }
  pin.onclick=()=>{
    saveLocal("star",readLocal("star",null)===d.code?null:d.code);
    showPin();
    showWeekends(d.team,round);
    for(const card of $("crew").children) {
      const label=card.querySelector("small");
      label.textContent=(card.dataset.pass===readLocal("star",null)?"★ ":"")+label.textContent.replace(/^★ /,"");
    }
  };
  showPin();
  dialog.style.setProperty("--bay",colors[d.team]);
  $("passFront").innerHTML=`${suit(d,"pass")}
    <small>${team(d)} &nbsp; / &nbsp; #${d.number}</small>
    <h2 id="passName">${d.name}</h2><span>${bio.nationality} · Born ${bio.born}</span>`;
  $("passStats").innerHTML=`<div>${team(d)}<strong>${points} pts</strong>${events.length} GP entries</div>
    <div>2025 season<strong>P${season.beforeRank}</strong>${season.beforePoints} pts</div>
    <small>Points include sprints · Concept helmet and suit</small>`;
  $("passRound").replaceChildren(...events.map(r=>new Option("R"+pad(r.round)+" · "+short(r),r.round)));
  const select=$("passRound");
  function showResult(){
    const row=results[select.selectedIndex];
    for(const b of $("passResults").children)
      b.setAttribute("aria-pressed",b.dataset.round===select.value);
    $("passResult").textContent=`${finish(row)} · ${row.points} GP pts · ${row.laps.length} timed laps`;
    $("followPass").disabled=!row.laps.length;
  }
  $("passResults").replaceChildren(...events.map((r,i)=>{
    const b=document.createElement("button");
    b.dataset.round=r.round;
    b.title=short(r)+" · "+finish(results[i]);
    b.setAttribute("aria-label",b.title);
    b.innerHTML=`R${pad(r.round)}${formTile(results[i])}`;
    b.onclick=()=>{select.value=r.round;showResult();};
    return b;
  }));
  select.value=round || events[0].round;
  select.onchange=showResult;
  showResult();
  $("followPass").onclick=()=>{
    dialog.close();
    followEntry(+$("passRound").value,d.code);
  };
  $("passProfile").onclick=()=>{
    dialog.close();
    $("drivers").click();
    $("person").value=d.code;
    driverSeason();
  };
  dialog.showModal();
  dialog.scrollTop=0;
}
