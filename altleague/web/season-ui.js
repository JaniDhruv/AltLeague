"use strict";

function sessionName(s) {
  return "R"+s.round+" · "+label(s.event)+(s.session==="sprint"?" · Sprint":" · GP");
}
function seasonTable(title, columns, rows) {
  $("seasonCaption").textContent=title;
  const header=element("tr","");
  for(const column of columns) {
    const cell=element("th",column);
    cell.scope="col";
    header.append(cell);
  }
  $("seasonHead").replaceChildren(header);
  $("seasonBody").replaceChildren(...rows.map(cells=>{
    const tr=element("tr","");
    cells.forEach((value,i)=>{
      const cell=value instanceof Node ? value : element(i?"td":"th",value);
      if(!i) cell.scope="row";
      tr.append(cell);
    });
    return tr;
  }));
}
function showSeason(editSession) {
  $("singlePanel").hidden=editSession;
  $("seasonPanel").hidden=!editSession;
  $("singleMode").setAttribute("aria-pressed",String(!editSession));
  $("seasonMode").setAttribute("aria-pressed",String(editSession));
}
let edits=[],seasonView="session";
function editRow(edit){
  const {race,position}=edit;
  const row=element("div","","editRow");
  const select=element("button","View session");
  select.onclick=()=>{
    $("weekend").value=seasonLab.key(race);
    chooseSession();
  };
  const remove=element("button","Remove");
  remove.setAttribute("aria-label","Remove "+label(race.event)+" change");
  remove.onclick=()=>{
    edits=edits.filter(e=>e!==edit);
    $("seasonError").textContent="";
    drawSeason();
    $("weekend").focus();
  };
  row.append(element("p","R"+race.round+" · "+label(race.event)+" · "+label(race.driver)+" → P"+position),select,remove);
  return row;
}
function comparisonView(){
  if(seasonView==="ceilings"){
    const type=$("ceilingType").value;
    const full=seasonCeilings.full;
    $("seasonSummary").textContent="Full calendar · "+full.drivers+" driver points and "+
      full.teams.toLocaleString("en-US")+" constructor points";
    const rows=Object.entries(seasonCeilings[type]).sort((a,b)=>b[1].actual-a[1].actual);
    seasonTable("Theoretical ceilings · no performance prediction",
      [type==="drivers"?"Driver":"Constructor","Actual","GP max","Sprint max","Maximum","Gap"],
      rows.map(([name,r])=>[label(name),r.actual,r.race,r.sprint,r.maximum,r.maximum-r.actual]));
    return;
  }
  const result=seasonLab.compare(raceCalendar,edits);
  const delta=n=>element("td",signed(n),deltaClass(n));
  const summary=edits.length+" changes · "+raceCalendar.length+" sessions";
  if(seasonView==="timeline"){
    const [type,id]=$("track").value.split("/");
    const item=result[type].find(r=>r.id===id);
    $("seasonSummary").textContent=summary+" · "+label(id)+" · "+signed(item.delta)+" points";
    seasonTable("Running totals",["Session","Actual","Scenario","Change","Actual total","Scenario total"],
      item.timeline.map((r,i)=>[sessionName(raceCalendar[i]),r.entered?r.before:"—",r.entered?r.after:"—",
        delta(r.delta),r.actual,r.scenario]));
    item.timeline.forEach((r,i)=>$("seasonBody").rows[i].classList.toggle("changed",r.delta!==0));
    return;
  }
  const records=result[seasonView];
  const tied=records.some(r=>r.beforeTied||r.afterTied);
  $("seasonSummary").textContent=summary+(tied?" · * Unresolved tie, FIA decision required":"");
  seasonTable(tabs[seasonView],[seasonView==="drivers"?"Driver":"Constructor","Actual","Actual pts","Scenario","New pts","Change"],
    records.map(r=>[label(r.id),place(r.beforeRank)+(r.beforeTied?" *":""),r.beforePoints,
      place(r.afterRank)+(r.afterTied?" *":""),r.afterPoints,delta(r.delta)]));
}
function drawSeason(){
  const session=raceCalendar[$("weekend").selectedIndex];
  const index=seasonLab.group(edits);
  const edit=index.get(session.key);
  const changes=edit?.race.outcomes[edit.position-1].race;
  $("seasonSave").disabled=!edits.length;
  $("changesTitle").textContent="Changes · "+edits.length;
  $("changes").replaceChildren(...edits.map(editRow));
  $("seasonReset").disabled=!edits.length;
  if(!edits.length) $("changes").textContent="Choose a session with a confirmed mechanical retirement.";
  const count=session.rows.filter(r=>r.eligible).length;
  $("availability").textContent=count ? count+" eligible for a finish change." : "No eligible mechanical retirements in this session.";
  for(const button of document.querySelectorAll("[data-season]"))
    button.setAttribute("aria-pressed",String(button.dataset.season===seasonView));
  $("trackControls").hidden=seasonView!=="timeline";
  $("ceilingControls").hidden=seasonView!=="ceilings";
  if(seasonView!=="session") return comparisonView();
  $("seasonSummary").textContent=raceCalendar.length+" sessions · "+session.rows.length+" entries in this session";
  seasonTable(sessionName(session),["Driver","Actual","Laps","Points",...(edit?["Assumed","Change"]:[]),"Eligibility"],
    session.rows.map(r=>{
      const driver=element("th",label(r.id));
      driver.append(element("small",label(r.team)));
      const change=changes?.find(c=>c.id===r.id);
      return [driver,place(r.position),r.laps??"—",r.points,
        ...(change?[place(change.after),element("td",signed(change.delta),deltaClass(change.delta))]:[]),
        element("td",r.reason,r.eligible?"reason eligible":"reason")];
    }));
}
$("singleMode").onclick=()=>showSeason(false);
$("seasonMode").onclick=()=>showSeason(true);
choices("weekend",raceCalendar.map(s=>[s.key,sessionName(s)]));
function selectedCase(){
  return cases.find(c=>seasonLab.key(c)===$("weekend").value && c.driver===$("candidate").value);
}
function setCandidate(){
  const race=selectedCase();
  $("confirmEdit").checked=false;
  if(!race) return;
  $("assumed").max=race.outcomes.length;
  $("assumed").value=Math.min(4,race.outcomes.length);
  $("editNote").textContent=race.note;
  $("editSource").href=race.url;
}
function chooseSession(){
  seasonView="session";
  const options=cases.filter(c=>seasonLab.key(c)===$("weekend").value);
  $("seasonError").textContent="";
  $("addEdit").hidden=!options.length;
  choices("candidate",options.map(c=>[c.driver,label(c.driver)]));
  setCandidate();
  drawSeason();
}
function applyEdits(next){
  seasonLab.group(next);
  edits=next;
  chooseSession();
}
$("weekend").onchange=chooseSession;
$("seasonReset").onclick=()=>applyEdits([]);
for(const button of document.querySelectorAll("[data-season]")){
  button.onclick=()=>{seasonView=button.dataset.season;drawSeason();};
}
const historical=seasonLab.compare(raceCalendar,[]);
choices("track",["drivers","teams"].flatMap(type=>historical[type].map(r=>
  [type+"/"+r.id,(type==="drivers"?"Driver":"Team")+" · "+label(r.id)])));
$("track").onchange=drawSeason;
$("ceilingType").onchange=drawSeason;
$("candidate").onchange=setCandidate;
$("addEdit").onsubmit=e=>{
  e.preventDefault();
  if(!$("confirmEdit").checked) return;
  try {
    applyEdits([...edits,{race:selectedCase(),position:$("assumed").valueAsNumber}]);
  } catch(error){ $("seasonError").textContent=error.message; }
};
$("seasonSave").onclick=()=>{
  const text=seasonLab.encode(edits);
  const url=URL.createObjectURL(new Blob([text],{type:"application/json"}));
  const link=element("a","");
  link.href=url;
  link.download="altleague-2025-season.json";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$("seasonOpen").onclick=()=>$("seasonFile").click();
$("seasonFile").onchange=async()=>{
  const file=$("seasonFile").files[0];
  if(!file) return;
  try {
    if(file.size>seasonLab.maxBytes) throw Error("File exceeds 32 KB.");
    const next=seasonLab.decode(await file.text(),cases);
    $("weekend").value=seasonLab.key(next[0].race);
    applyEdits(next);
  } catch(error){ $("seasonError").textContent=error.message; }
  finally { $("seasonFile").value=""; }
};
for(const opt of $("weekend").options) {
  if(cases.some(c=>seasonLab.key(c)===opt.value)) opt.textContent+=" · Editable";
}
$("weekend").value=seasonLab.key(cases[0]);
chooseSession();

const templates=seasonLab.presets(cases);
function previewPreset(){
  $("preview").replaceChildren();
  $("presetAck").checked=false;
  const template=templates[$("template").selectedIndex];
  for(const [i,{race,position}] of template.edits.entries()){
    const input=element("input","");
    input.id="finish"+i;
    input.type="number";
    input.min=1;
    input.max=race.outcomes.length;
    input.required=true;
    input.value=position;
    input.oninput=()=>{$("presetAck").checked=false;};
    const prompt=element("label",label(race.driver)+" · "+label(race.event));
    prompt.htmlFor=input.id;
    const evidence=element("a","View evidence ↗");
    evidence.href=race.url;
    evidence.target="_blank";
    evidence.rel="noopener noreferrer";
    $("preview").append(prompt,input,element("small","Actual "+place(race.position)+
      " · Assume P1 to P"+input.max+". "+race.note),evidence);
  }
}
$("templates").hidden=!templates.length;
if(templates.length){
  choices("template",templates.map((t,i)=>[i,t.name]));
  $("template").onchange=previewPreset;
  previewPreset();
}
$("presetForm").onsubmit=e=>{
  e.preventDefault();
  if(!$("presetAck").checked) return;
  const template=templates[$("template").selectedIndex];
  const next=template.edits.map(({race},i)=>({race,position:$("finish"+i).valueAsNumber}));
  $("weekend").value=seasonLab.key(next[0].race);
  applyEdits(next);
  $("templates").open=false;
  $("presetAck").checked=false;
  seasonView="drivers";
  drawSeason();
  $("seasonSummary").focus({preventScroll:true});
  $("seasonSummary").scrollIntoView({block:"nearest"});
};
