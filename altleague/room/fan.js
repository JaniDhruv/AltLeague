// Lap activity counts observed movement, not inferred overtakes.
function analyse(event) {
  const activity = Array.from({length:event.total}, (_, i) => {
    const rows = event.drivers.filter(d => d.laps[i]);
    const moves = rows.filter(d => i && d.laps[i][0] !== d.laps[i-1][0]).length;
    const pits = rows.filter(d => d.laps[i][2]).length;
    const first = rows.find(d => d.laps[i][0] === 1);
    const newLead = i > 0 && first.laps[i-1][0] !== 1;
    return {n:i+1, moves, pits, newLead, score:moves + pits + 5*newLead};
  });
  const peak = activity.reduce((best,row) => row.score > best.score ? row : best);
  const gains = Math.max(...event.drivers.map(d => d.laps.length && Number.isInteger(d.finish)
    ? d.laps[0][0] - d.finish : 0));
  return {activity, peak, gains, leads:activity.filter(a => a.newLead).length};
}
const stats = races.map(analyse);
function describe(a) {
  return "L" + a.n + " · " + a.moves + " changed position · " + a.pits + " pit visits" +
    (a.newLead ? " · New leader" : "") + " · Score " + a.score;
}
function drawHeat() {
  const {activity, peak} = stats[race.round-1];
  $("peak").dataset.lap = peak.n;
  $("peak").textContent = "Busiest lap · L" + peak.n + " ↗";
  $("heat").innerHTML = activity.map(a => {
    const intensity = a.score/Math.max(1,peak.score);
    return `<button style="--h:${6+24*intensity}px;--alpha:${.24+.76*intensity}"
      aria-label="${describe(a)}" title="${describe(a)}" data-lap="${a.n}" tabindex="-1"></button>`;
  }).join("");
}
function readHeat() {
  $("heat").querySelector(".now")?.classList.remove("now");
  $("heat").children[lap-1].classList.add("now");
  $("reading").textContent = describe(stats[race.round-1].activity[lap-1]);
}
$("heat").onclick = $("peak").onclick = e => {
  if (e.target.dataset.lap) { pause(); go(+e.target.dataset.lap); }
};

const outline = r => `<svg aria-hidden="true" viewBox="0 0 300 140"><path d="${r.track}"/></svg>`;
const short = r => r.title.replace("Grand Prix","GP");
const stories = [
  [12,34,"HUL","From P11 to the podium","Hülkenberg climbs into the top three.","#b8ff49"],
  [10,47,"LEC","Eight changes of leader","Leclerc takes his turn at the front.","#ff6862"],
  [15,64,"NOR","The last lap for Norris","He’s second with eight laps left.","#ffab42"]
];
$("stories").innerHTML = stories.map(([round,n,code,title,caption,color]) => {
  const r = races[round-1];
  return `<button style="--accent:${color}" data-story="${round}">
    <small>${short(r)} &nbsp; / &nbsp; LAP ${n}</small>
    ${outline(r)}<strong>${title}</strong><span>${caption}</span><i>↗</i></button>`;
}).join("");
function calendar() {
  const key = $("order").value;
  const score = r => key === "round" ? -r.round : key === "activity" ? stats[r.round-1].peak.score : stats[r.round-1][key];
  $("calendar").innerHTML = [...races].sort((a,b) => score(b)-score(a)).map(r => {
    const {leads,peak,gains} = stats[r.round-1];
    const label = key === "gains" ? "+" + gains + " places from lap 1 to result" :
      key === "activity" ? "Lap " + peak.n + " · Score " + peak.score :
      leads + " lead change" + (leads === 1 ? "" : "s") + " · " + r.total + " laps";
    return `<button data-round="${r.round}">${outline(r)}<small>R${pad(r.round)} / ${r.location}</small>
      <strong>${short(r)}</strong><span>${label}</span></button>`;
  }).join("");
}
function view(home) {
  pause();
  $("viewer").hidden = home;
  $("discover").hidden = !home;
  document.querySelector(".picker").hidden = home;
  $("home").setAttribute("aria-pressed",home);
  $("resume").setAttribute("aria-pressed",!home);
  if (!home) chart();
  window.scrollTo(0,0);
}
function watch(round,n,code) {
  view(false);
  changeRace(round,n);
  if (code) choose("A",code);
}
$("watch").onclick = () => watch(1,46);
$("order").onchange = calendar;
$("calendar").onclick = e => {
  const round = +e.target.closest("button")?.dataset.round;
  if (round) watch(round,$("order").value === "activity" ? stats[round-1].peak.n : 1);
};
$("stories").onclick = e => {
  const story = stories.find(s => s[0] === +e.target.closest("button")?.dataset.story);
  if (story) watch(...story);
};
$("shuffle").onclick = () => {
  const i = Math.floor(Math.random()*races.length);
  watch(i+1,stats[i].peak.n);
};
$("home").onclick = () => view(true);
$("resume").onclick = () => view(false);
calendar();
changeRace(1,46);
view(true);
