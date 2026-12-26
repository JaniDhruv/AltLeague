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
  $("garage").hidden = true;
  $("paddock").setAttribute("aria-pressed",false);
  $("multiverse").hidden = true;
  $("studio").setAttribute("aria-pressed",false);
  $("profiles").hidden = true;
  $("drivers").setAttribute("aria-pressed",false);
  $("viewer").hidden = home;
  $("discover").hidden = !home;
  document.querySelector(".picker").hidden = home;
  $("home").setAttribute("aria-pressed",home);
  $("resume").setAttribute("aria-pressed",!home);
  if (!home) chart();
  window.scrollTo(0,0);
}
function watch(round,n,code) {
  following = false;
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
let following = false;
calendar();
changeRace(1,46);
view(true);

function teammate(r,d) {
  return r.drivers.find(other => other.team === d.team && other !== d);
}
function movement(gain) {
  return gain === 0 ? "No net change" : Math.abs(gain) + (Math.abs(gain) === 1 ? " place " : " places ") +
    (gain > 0 ? "gained" : "lost");
}

function perspective() {
  const d = selected("A");
  $("follow").textContent = (following ? "Following " : "Follow ") + d.code;
  $("follow").setAttribute("aria-pressed",following);
  $("pov").hidden = !following;
  if (!following) return;
  const seen = d.laps.slice(0,lap);
  const fastest = seen.reduce((best,row,i) => row[1] < seen[best][1] ? i : best,0);
  const visits = seen.flatMap((row,i) => row[2] ? [i+1] : []);
  const pos = sample(d)?.[0];
  const mate = teammate(race,d);
  $("pov").style.setProperty("--accent",colors[d.team]);
  $("pov").innerHTML = `<strong>${d.code} · ${pos ? "P"+pos : "No time"}</strong>
    <span>${pos ? movement(seen[0][0]-pos)+" since lap 1" : seen.length ? "Last time on lap "+seen.length : "No completed lap"}</span>
    <span>${mate.code} · ${sample(mate) ? "P"+position(mate) : "—"}</span>
    <div>Best so far ${seen.length ? '<button data-lap="'+(fastest+1)+'">'+clock(seen[fastest][1])+" · L"+(fastest+1)+"</button>" : "—"}</div>
    <div>Pit visits ${visits.map(n => '<button data-lap="'+n+'">L'+n+"</button>").join(" ") || "—"}</div>`;
}
$("pov").onclick = e => {
  if (e.target.dataset.lap) { pause(); go(+e.target.dataset.lap); }
};
$("follow").onclick = () => { following = !following; perspective(); };
function theatre(active) {
  $("viewer").classList.toggle("stage",active);
  $("theatre").textContent = active ? "× Exit theatre" : "⛶  Theatre";
  document.body.classList.toggle("immersive",active);
}
$("theatre").onclick = async () => {
  const active = !$("viewer").classList.contains("stage");
  theatre(active);
  if (active && document.fullscreenEnabled) {
    try { await $("viewer").requestFullscreen(); } catch { /* In-window theatre stays available. */ }
  } else if (!active && document.fullscreenElement) await document.exitFullscreen();
};
document.addEventListener("fullscreenchange",() => theatre(Boolean(document.fullscreenElement)));
document.addEventListener("keydown",e => {
  if (e.key === "Escape" && !document.fullscreenElement) theatre(false);
});

const names = new Map(races.flatMap(r => r.drivers.map(d => [d.code,d.name])));
for (const [code,name] of [...names].sort()) $("person").add(new Option(name,code));
function driverSeason() {
  const code = $("person").value;
  const entries = races.map(r => ({r,d:r.drivers.find(d => d.code === code)})).filter(item => item.d);
  const sum = f => entries.reduce((n,{d}) => n+f(d),0);
  const gains = entries.filter(({d}) => d.laps.length && Number.isInteger(d.finish))
    .map(({r,d}) => ({r,gain:d.laps[0][0]-d.finish})).sort((a,b) => b.gain-a.gain);
  const duel = entries.filter(({r,d}) => Number.isInteger(d.finish) && Number.isInteger(teammate(r,d).finish));
  const wins = duel.filter(({r,d}) => d.finish < teammate(r,d).finish).length;
  const last = entries.at(-1).d;
  $("recap").style.setProperty("--accent",colors[last.team]);
  $("recap").innerHTML = `<div class="kicker">2025 / #${last.number} / ${code}</div>
    <h1>${last.name}</h1>
    <div class="totals">${[
      [sum(d => d.points),"GP points"],[sum(d => +(d.finish === 1)),"Wins"],
      [sum(d => +(d.finish <= 3)),"Podiums"],[sum(d => d.laps.filter(row => row[0] === 1).length),"Laps led"]
    ].map(([num,label]) => `<div><b>${num}</b>${label}</div>`).join("")}</div>
    <p>Ahead of teammate in ${wins} of ${duel.length} races where both had a finishing position.</p>
    ${gains[0]?.gain > 0 ? `<button class="ghost" data-round="${gains[0].r.round}">Best recovery · ${short(gains[0].r)} · +${gains[0].gain} from lap 1 ↗</button>` : ""}`;
  $("rounds").innerHTML = entries.map(({r,d}) =>
    `<button data-round="${r.round}" style="--accent:${colors[d.team]}">
      <small>R${pad(r.round)} · ${team(d)}</small><b>${short(r)}</b>
      <strong>${finish(d)}</strong> ${d.points} pts
      <span style="width:${d.points*4}%"></span></button>`).join("");
}
$("person").onchange = driverSeason;
$("drivers").onclick = () => {
  view(true);
  $("home").setAttribute("aria-pressed",false);
  $("drivers").setAttribute("aria-pressed",true);
  $("discover").hidden = true;
  $("profiles").hidden = false;
  $("person").value = selected("A").code;
  peopleTab("solo");
  driverSeason();
};
function followEntry(round,code,n=1) {
  watch(round,n,code);
  following = true;
  choose("B",teammate(race,selected("A")).code);
}
$("rounds").onclick = $("recap").onclick = e => {
  const round = +e.target.closest("button")?.dataset.round;
  if (round) followEntry(round,$("person").value);
};
