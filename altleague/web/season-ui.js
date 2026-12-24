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
function drawSeason(){
  const session=raceCalendar[$("weekend").selectedIndex];
  const count=session.rows.filter(r=>r.eligible).length;
  $("availability").textContent=count ? count+" eligible for a finish change." : "No eligible mechanical retirements in this session.";
  $("seasonSummary").textContent=raceCalendar.length+" sessions · "+session.rows.length+" entries in this session";
  seasonTable(sessionName(session),["Driver","Result","Laps","Points","Eligibility"],
    session.rows.map(r=>{
      const driver=element("th",label(r.id));
      driver.append(element("small",label(r.team)));
      return [driver,place(r.position),r.laps??"—",r.points,
        element("td",r.reason,r.eligible?"reason eligible":"reason")];
    }));
}
$("singleMode").onclick=()=>showSeason(false);
$("seasonMode").onclick=()=>showSeason(true);
choices("weekend",raceCalendar.map(s=>[s.key,sessionName(s)]));
$("weekend").onchange=drawSeason;
drawSeason();
