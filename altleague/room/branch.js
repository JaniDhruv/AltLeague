function turningPoint() {
  const options = cases.filter(c => c.round === race.round);
  $("turn").hidden = !options.length;
  if (!options.length) {
    delete $("turn").dataset.case;
    return;
  }
  const current = options.find(c => c.laps === lap);
  const pick = current || options.find(c => c.code === selected("A").code) ||
    options.find(c => c.laps > lap) || options.at(-1);
  $("turn").dataset.case = cases.indexOf(pick);
  $("turn").textContent = "What if? · " + pick.name + " · L" + pick.laps;
  $("turn").classList.toggle("ready", Boolean(current));
  if (timer && current) pause();
}
const activeCase = () => cases[+$("case").value];
function openBranch(index) {
  pause();
  $("case").value = index;
  populateCase();
  // Fullscreen only displays descendants of the fullscreen element.
  $("viewer").classList.contains("stage") ? $("viewer").append($("branch")) : document.body.append($("branch"));
  $("branch").showModal();
}
function resetImpact() {
  $("accept").checked = false;
  $("rewrite").disabled = true;
  $("impact").hidden = true;
  $("consequence").replaceChildren();
}
function populateCase() {
  const c = activeCase();
  $("actual").textContent = c.name + " completed " + c.laps + " laps. Official result " +
    (c.position === "NC" ? "NC" : "P"+c.position) + ". " + c.note;
  $("report").href = c.url;
  $("atLap").textContent = "Replay lap " + c.laps + " ↗";
  $("place").replaceChildren(...c.outcomes.map((_,i) => new Option("P"+(i+1),i+1)));
  resetImpact();
}
function showImpact(mode) {
  if (!$("accept").checked) return;
  const c = activeCase(), target = +$("place").value;
  const result = c.outcomes[target-1];
  if (!result) return;
  const drivers = races[c.round-1].drivers;
  const display = id => drivers.find(d => d.id === id)?.name ??
    races.flatMap(r => r.drivers).find(d => d.id === id)?.name;
  const rank = value => typeof value === "number" ? "P"+value : value;
  const standings = mode !== "race";
  const picked = mode === "teams" ? c.team : c.driver;
  const renderRow = row => {
    const label = mode === "teams" ? team({team:row.id}) : display(row.id);
    const cell = when => {
      const place = standings ? rank(row[when+"Rank"]) + (row[when+"Tied"] ? " (tie)" : "") : rank(row[when]);
      return place + " · " + row[when+"Points"];
    };
    return `<div class="impactRow${row.id === picked ? " picked" : ""}"><strong>${label}</strong>
      <span>${cell("before")} → ${cell("after")}</span>
      <b class="${row.delta >= 0 ? "up" : "down"}">${row.delta > 0 ? "+" : ""}${row.delta}</b></div>`;
  };
  $("impact").hidden = false;
  for (const button of $("impact").querySelectorAll("button")) {
    button.setAttribute("aria-pressed",button.dataset.impact === mode);
  }
  const rows = [...result[mode]].sort((a,b) => Number(b.id === picked)-Number(a.id === picked));
  $("consequence").innerHTML = `<p>Assuming ${c.code} finishes P${target} · ${standings ? "Season" : "Race"} position and points<br>
    Historical → Alternate</p>` + rows.map(renderRow).join("");
}
cases.forEach((c,i) => $("case").add(new Option(c.event.replace("Grand Prix","GP") + " · " + c.name,i)));
$("case").onchange = populateCase;
$("place").onchange = resetImpact;
$("accept").onchange = () => {
  if (!$("accept").checked) resetImpact();
  else $("rewrite").disabled = false;
};
$("turn").onclick = () => openBranch(+$("turn").dataset.case);
$("alternate").onclick = () => openBranch($("viewer").hidden ? 0 : +$("turn").dataset.case || 0);
$("atLap").onclick = () => {
  const c = activeCase();
  $("branch").close();
  watch(c.round,c.laps,c.code);
};
$("rewrite").onclick = () => showImpact("drivers");
$("impact").onclick = e => { if (e.target.dataset.impact) showImpact(e.target.dataset.impact); };
