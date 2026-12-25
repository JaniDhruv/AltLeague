"use strict";
function dailyGrid(day) {
  // Stable draw for everyone on the same UTC date.
  let state = day;
  function draw(values) {
    state = (Math.imul(state,1664525)+1013904223)>>>0;
    return values[Math.floor(state / 4294967296 * values.length)];
  }
  function choices(correct,pool) {
    const available=pool.filter(v=>v!==correct);
    const answers=[correct];
    while(answers.length<4) {
      answers.splice(draw([0,1,2,3].slice(0,answers.length+1)),0,
        available.splice(available.indexOf(draw(available)),1)[0]);
    }
    return answers;
  }
  const route=draw(races), result=draw(races.filter(r=>r!==route));
  const order=[1,2,3].map(p=>result.drivers.find(d=>d.finish===p).name);
  const missing=draw(order);
  const record=draw(baseSeason.drivers);
  const d=roster.get(record.id);
  const pool=[...names.values()];
  return [
    {clue:"Which circuit is this?",visual:outline(route),answer:route.location,
      options:choices(route.location,races.map(r=>r.location)),proof:route.circuit+" · "+short(route),url:route.official},
    {clue:"Complete the "+short(result)+" podium",answer:missing,
      visual:order.map((name,i)=>"<p>P"+(i+1)+" · "+(name===missing?"?":name)+"</p>").join(""),
      options:choices(missing,pool.filter(n=>!order.includes(n))),proof:short(result)+" · "+order.join(" / "),url:result.official},
    {clue:"Who finished here?",answer:d.name,visual:"<h1>P"+record.beforeRank+"</h1><p>"+record.beforePoints+
      " season points · "+(record.beforePlaces[1]||0)+" Grand Prix wins</p>",
      options:choices(d.name,pool),proof:d.name+" · "+record.beforePoints+" points across races and sprints"}
  ];
}
let today, grid, dailyState;
function puzzle() {
  const count=dailyState.picks.length;
  const i=Math.min(count,2), task=grid[i];
  $("dateKey").textContent=new Date(today*86400000).toISOString().slice(0,10)+" / UTC";
  $("tally").textContent=count+" played · "+dailyState.picks.filter((p,j)=>p===grid[j].answer).length+
    " right · "+dailyState.streak+" day streak";
  $("clue").innerHTML="<h3>"+task.clue+"</h3>"+task.visual;
  $("answers").replaceChildren(...task.options.map(option=>{
    const b=document.createElement("button");
    b.textContent=option;b.className="ghost";
    b.onclick=()=>submitPuzzle(option);
    return b;
  }));
  $("explain").textContent="";
  $("nextPuzzle").hidden=true;
  if(count===3) revealPuzzle(task);
}
function revealPuzzle(task) {
  const pick=dailyState.picks.at(-1);
  for(const b of $("answers").children) {
    b.disabled=true;
    if(b.textContent===task.answer) b.classList.add("right");
  }
  $("explain").innerHTML=(pick===task.answer?"Correct!":"Answer · "+task.answer)+
    "<br>2025 · "+task.proof+(task.url?' <a target="_blank" rel="noopener noreferrer" href="'+task.url+'">Result ↗</a>':"");
  $("nextPuzzle").hidden=dailyState.picks.length===3;
}
function submitPuzzle(option) {
  const i=dailyState.picks.length;
  if(i>=3 || $("answers").firstElementChild.disabled) return;
  dailyState.picks.push(option);
  if(i===2) dailyState.streak++;
  saveLocal("daily",dailyState);
  revealPuzzle(grid[i]);
  $("tally").textContent=(i+1)+" played · "+dailyState.picks.filter((p,j)=>p===grid[j].answer).length+
    " right · "+dailyState.streak+" day streak";
}
$("daily").onclick=()=>{
  today=Math.floor(Date.now()/86400000);
  grid=dailyGrid(today);
  const prior=readLocal("daily",null);
  const valid=Number.isSafeInteger(prior?.streak) && prior.streak>=0 && Array.isArray(prior.picks) && prior.picks.length<=3;
  dailyState=valid && prior.day===today && prior.picks.every((p,j)=>grid[j].options.includes(p)) ?
    prior : {day:today,picks:[],streak:valid && prior.day===today-1 && prior.picks.length===3 ? prior.streak : 0};
  puzzle();
  $("puzzles").showModal();
};
$("nextPuzzle").onclick=()=>{puzzle();$("answers").firstElementChild.focus();};
