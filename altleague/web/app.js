"use strict";
const $ = id => document.getElementById(id);
const names = {"mclaren":"McLaren","haas":"Haas","red-bull":"Red Bull","kick-sauber":"Kick Sauber",
  "nico-hulkenberg":"Nico Hülkenberg","emilia-romagna":"Emilia Romagna","miami":"Miami"};
const label = id => names[id] || id.split("-").map(w=>w[0].toUpperCase()+w.slice(1)).join(" ");
const signed = n => n>0 ? "+"+n : String(n);
const place = n => typeof n==="number" ? "P"+n : n;
const deltaClass = n => n>0 ? "plus" : n<0 ? "minus" : "";
const tabs = {race:"Race classification", drivers:"Drivers’ championship", teams:"Constructors’ championship"};
let cases, current, active = null, view = "race";

function choices(id, items) {
  $(id).replaceChildren(...items.map(([value,text])=>new Option(text,value)));
}
function element(tag,text,cls="") {
  const node=document.createElement(tag);
  node.textContent=text;
  node.className=cls;
  return node;
}
function render() {
  const data = active || current.outcomes[0];
  const driver = data.drivers.find(d=>d.id===current.driver);
  const team = data.teams.find(t=>t.id===current.team);
  const race = data.race.find(d=>d.id===current.driver);
  $("status").textContent=active ? "Assumed finish · "+place(race.after)+" / 2025 impact" : "Actual results · 2025";
  const metrics = [["Race points",race],["Driver points",driver],["Team points",team]];
  $("metrics").replaceChildren(...metrics.map(([title,row])=>{
    const box=element("div","","metric");
    const value=active ? row.afterPoints : row.beforePoints;
    box.append(element("span",title),element("b",value),
      element("small",active ? signed(row.delta)+" vs "+row.beforePoints :
        row===team ? label(current.team) : row===race ? place(current.position) : place(driver.beforeRank),
        active ? deltaClass(row.delta) : ""));
    return box;
  }));
  const lost=data.race.find(row=>row.lostCutoff);
  $("cutoff").textContent=active ? (lost ? label(lost.id)+" moves from P10 to P11 and loses one point for "+
    label(lost.team)+"." : "No driver drops out of the points.") : "Choose a finish to see who moves and how the championship changes.";
  const isRace=view==="race";
  const field=[...data[view]];
  const before=isRace ? "before" : "beforeRank";
  const after=isRace ? "after" : "afterRank";
  if(!active) field.sort((a,b)=>(Number(a[before])||999)-(Number(b[before])||999));
  $("caption").textContent=tabs[view];
  const header=document.createElement("tr");
  const headings=[view==="teams"?"Constructor":"Driver","Actual","Actual pts"];
  if(active) headings.push("Scenario","New pts","Change");
  for(const text of headings){
    const th=element("th",text); th.scope="col"; header.append(th);
  }
  $("head").replaceChildren(header);
  $("body").replaceChildren(...field.map(row=>{
    const tr=document.createElement("tr");
    if(row.id===(view==="teams"?current.team:current.driver)) tr.className="selected";
    const title=element("th",label(row.id)); title.scope="row";
    if(isRace) title.append(element("small",label(row.team)));
    const rank=(key,tie)=>place(row[key])+(row[tie]?" *":"");
    tr.append(title,element("td",rank(before,"beforeTied")),element("td",row.beforePoints));
    if(active) tr.append(element("td",rank(after,"afterTied")),element("td",row.afterPoints),
      element("td",signed(row.delta),deltaClass(row.delta)));
    return tr;
  }));
  $("tie").textContent=field.some(r=>r.beforeTied||(active&&r.afterTied)) ? "* Countback exhausted. FIA determination required." : "";
  for(const button of document.querySelectorAll("[data-view]"))
    button.setAttribute("aria-pressed",String(button.dataset.view===view));
  $("save").disabled=!active;
}
function clearResult(){
  active=null;
  $("error").textContent="";
  render();
}
function selectEvent(){
  current=cases.find(c=>c.driver===$("driver").value && c.raceId===$("event").value && String(c.season)===$("season").value);
  $("round").textContent="ROUND "+current.round+"  /  "+label(current.event).toUpperCase()+" GP";
  $("question").textContent="What if "+label(current.driver)+" finished?";
  $("subtitle").textContent=label(current.team)+" · Confirmed mechanical retirement";
  $("finish").textContent="Actual result · "+place(current.position)+" · "+current.laps+" laps";
  $("note").textContent=current.note;
  $("source").href=current.url;
  $("position").max=current.outcomes.length;
  $("position").value=Math.min(4,current.outcomes.length);
  $("range").textContent="P1 to P"+current.outcomes.length+" · Other classified drivers keep their relative order.";
  $("ack").checked=false;
  view="race";
  clearResult();
}
function selectDriver(){
  choices("event",cases.filter(c=>c.driver===$("driver").value && String(c.season)===$("season").value)
    .map(c=>[c.raceId,"R"+c.round+" · "+label(c.event)]));
  selectEvent();
}
function selectSeason(){
  const drivers=new Set(cases.filter(c=>String(c.season)===$("season").value).map(c=>c.driver));
  choices("driver",[...drivers].map(id=>[id,label(id)]));
  selectDriver();
}
function showError(message){
  $("error").textContent=message;
  $("error").scrollIntoView({block:"nearest"});
}
try {
  cases=demoCases;
  choices("season",[...new Set(cases.map(c=>c.season))].map(n=>[n,n]));
  selectSeason();
  $("season").onchange=selectSeason;
  $("driver").onchange=selectDriver;
  $("event").onchange=selectEvent;
  $("position").oninput=clearResult;
  $("ack").onchange=clearResult;
  $("reset").onclick=()=>{selectEvent();$("position").focus();};
  $("controls").onsubmit=e=>{
    e.preventDefault();
    const pos=$("position").valueAsNumber;
    if(!$("ack").checked || !Number.isInteger(pos) || !current.outcomes[pos-1]){
      showError("Choose an eligible position and confirm the assumption.");
      return;
    }
    $("error").textContent="";
    active=current.outcomes[pos-1];
    render();
    $("status").scrollIntoView({block:"nearest"});
  };
  for(const button of document.querySelectorAll("[data-view]")){
    button.onclick=()=>{view=button.dataset.view;render();};
  }
  $("run").disabled=false;
  $("save").onclick=()=>{
    if(!active) return;
    const position=current.outcomes.indexOf(active)+1;
    const text=scenarioFiles.encode(current,position);
    const url=URL.createObjectURL(new Blob([text],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url;
    link.download="altleague-"+current.driver+"-"+current.event+"-p"+position+".json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $("open").onclick=()=>$("file").click();
  $("file").onchange=async()=>{
    const file=$("file").files[0];
    if(!file) return;
    $("open").disabled=true;
    try {
      if(file.size>scenarioFiles.maxBytes) throw Error("Scenario file exceeds 4 KB.");
      const {race,position}=scenarioFiles.decode(await file.text(),cases);
      $("season").value=race.season;
      selectSeason();
      $("driver").value=race.driver;
      selectDriver();
      $("event").value=race.raceId;
      selectEvent();
      $("position").value=position;
      $("ack").checked=true;
      $("controls").requestSubmit();
      $("status").textContent+=" · Imported";
    } catch (error) {
      showError(error.message);
    } finally {
      $("file").value="";
      $("open").disabled=false;
    }
  };
} catch {
  $("status").textContent="Demo unavailable";
  showError("Run python -m altleague.demo from the project root, then reload. For a local server, serve the project root.");
}
