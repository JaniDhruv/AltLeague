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
let edits=[];
function drawSeason(){
  const session=raceCalendar[$("weekend").selectedIndex];
  const index=seasonLab.group(edits);
  const edit=index.get(session.key);
  const changes=edit?.race.outcomes[edit.position-1].race;
  $("seasonSave").disabled=!edits.length;
  $("changesTitle").textContent="Changes · "+edits.length;
  $("changes").replaceChildren(...edits.map(({race,position})=>
    element("p","R"+race.round+" · "+label(race.driver)+" → P"+position)));
  if(!edits.length) $("changes").textContent="Choose a session with a confirmed mechanical retirement.";
  const count=session.rows.filter(r=>r.eligible).length;
  $("availability").textContent=count ? count+" eligible for a finish change." : "No eligible mechanical retirements in this session.";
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
