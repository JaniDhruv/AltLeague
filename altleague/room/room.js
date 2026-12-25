"use strict";
const $ = id => document.getElementById(id);
const {races, cases, sessions, land, mapLicense, mapRef, cars, people} = JSON.parse($("archive").textContent);
const colors = {
  mclaren: "#ff912d", "red-bull": "#639aff", mercedes: "#40dfbf",
  ferrari: "#ff475d", williams: "#53baff", "aston-martin": "#25bb94",
  "kick-sauber": "#76e151", "racing-bulls": "#a3a4ff", alpine: "#fd92ca", haas: "#d1d3db"
};
const pad = n => String(n).padStart(2, "0");
const clock = ms => Math.floor(ms/60000) + ":" + pad(Math.floor(ms/1000)%60) + "." + String(ms%1000).padStart(3,"0");
let race, lap, momentList, timer, rate = 1, resultMode = false, field = false;
const selected = side => race.drivers.find(d => d.code === $("driver" + side).value);
const sample = d => d.laps[lap-1];
const leader = n => race.drivers.find(d => d.laps[n-1]?.[0] === 1);
const position = d => sample(d)?.[0] ?? Infinity;
const finish = d => Number.isInteger(d.finish) ? "P" + d.finish : d.finish;
const sign = n => n > 0 ? "▲ " + n : n < 0 ? "▼ " + (-n) : "–";
const team = d => d.team === "mclaren" ? "McLaren" : d.team.replaceAll("-", " ").replace(/\b\w/g, c => c.toUpperCase());

function changeRace(round, start = 1) {
  pause();
  const keep = race && following && selected("A").code;
  race = races[round-1];
  resultMode = false;
  $("race").value = round;
  $("round").textContent = "ROUND " + pad(round);
  $("back").disabled = round === 1;
  $("forward").disabled = round === races.length;
  $("title").textContent = race.title;
  $("circuit").textContent = race.circuit;
  $("date").textContent = new Date(race.date).toLocaleDateString("en-GB",
    {day:"numeric", month:"long", year:"numeric", timeZone:"UTC"});
  $("track").setAttribute("d", race.track);
  $("official").href = race.official;
  $("lap").max = race.total;
  $("total").textContent = " / " + race.total;
  const starters = race.drivers.filter(d => d.laps.length).sort((a,b) => a.laps[0][0] - b.laps[0][0]);
  for (const side of ["A","B"]) {
    const select = $("driver" + side);
    select.replaceChildren(...race.drivers.map(d => new Option(d.name, d.code)));
    select.value = starters[side === "A" ? 0 : 1].code;
  }
  if (keep && race.drivers.some(d => d.code === keep)) {
    $("driverA").value = keep;
    $("driverB").value = teammate(race,selected("A")).code;
  } else following = false;
  saveSelection();
  $("filter").selectedIndex = 0;
  momentList = moments();
  showMoments();
  drawHeat();
  go(start);
}

function moments() {
  const items = [];
  for (let n=1; n<=race.total; n++) {
    const first = leader(n);
    if (n === 1 || first !== leader(n-1)) {
      items.push({n, kind:n === 1 ? "Start" : "Lead change",
        text:first.name + (n === 1 ? " leads after lap one" : " takes the lead")});
    }
    const stops = race.drivers.filter(d => d.laps[n-1]?.[2]);
    if (stops.length) items.push({n, kind:"Pit visit" + (stops.length > 1 ? "s" : ""),
      text:stops.map(d => d.code + " " + d.laps[n-1][2] + "s").join("  ·  ")});
  }
  return items;
}

function showMoments() {
  const filter = $("filter").selectedIndex;
  const items = momentList.filter(m => !filter || (filter === 1 ? m.kind === "Lead change" : m.kind.startsWith("Pit")));
  $("moments").innerHTML = items.map(m => `<button data-lap="${m.n}"><b>L${pad(m.n)}</b><strong>${m.kind}</strong><span>${m.text}</span></button>`).join("")
    || "<p>No recorded changes in this category.</p>";
}

function comparisons() {
  const a = selected("A"), b = selected("B");
  for (const [side, d] of [["A",a],["B",b]]) {
    const row = sample(d);
    const box = $("stats" + side);
    box.parentElement.style.setProperty("--team", colors[d.team]);
    box.innerHTML = `<span>${team(d)}</span><strong>${row ? "P" + row[0] : "—"}</strong>
      <b>${row ? clock(row[1]) : "No time"}</b>`;
  }
  const diff = sample(a)?.[1] - sample(b)?.[1];
  $("difference").textContent = !Number.isFinite(diff) ? "No paired times on this lap" : diff === 0 ? "Identical lap times" :
    (diff < 0 ? a.code : b.code) + " was " + (Math.abs(diff)/1000).toFixed(3) + "s faster on lap " + lap;
}

function tower() {
  const animate = timer && !resultMode && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const previous = animate && new Map(Array.from($("rows").rows, (tr,i) => [tr.querySelector("button").dataset.code,i]));
  const list = [...race.drivers];
  if (!resultMode) list.sort((a,b) => position(a) - position(b));
  const visits = list.filter(d => sample(d)?.[2]).length;
  const changed = lap > 1 && list[0] !== leader(lap-1);
  $("lapStory").innerHTML = resultMode ? "Official classification · " + race.total + " laps" :
    `<b>${list[0].code}</b> ${changed ? "takes the lead" : "leads"} · ${visits} pit visit${visits === 1 ? "" : "s"} on lap ${lap}`;
  $("timing").setAttribute("aria-pressed", !resultMode);
  $("result").setAttribute("aria-pressed", resultMode);
  $("columns").innerHTML = "<tr><th>Pos</th><th>Driver</th>" +
    (resultMode ? "<th>Laps</th><th>Pts</th>" : '<th>Lap ' + lap + '</th><th title="Position change since previous lap">Δ Pos</th>') + "</tr>";
  const focus = document.activeElement.dataset.code;
  $("rows").innerHTML = list.map(d => {
    const row = sample(d);
    const delta = row && lap > 1 ? d.laps[lap-2][0] - row[0] : 0;
    const active = d === selected("A") || d === selected("B");
    const result = d.finish === "WITHDRAWN" ? "WD" : d.finish;
    return `<tr style="--team:${colors[d.team]}" class="${active ? "active" : ""}">
      <td>${resultMode ? result : row?.[0] ?? "—"}</td>
      <td><button data-code="${d.code}" title="Compare ${d.name} · ${team(d)}">${d.code}</button>${!resultMode && row?.[2] ? "<small>PIT</small>" : ""}</td>
      <td>${resultMode ? d.completed ?? "—" : row ? clock(row[1]) : "—"}</td>
      <td class="${resultMode ? "" : delta > 0 ? "up" : delta < 0 ? "down" : "same"}">${resultMode ? d.points : sign(delta)}</td></tr>`;
  }).join("");
  if (animate) Array.from($("rows").rows).forEach((tr,i) => {
    const offset = previous.get(tr.querySelector("button").dataset.code) - i;
    if (offset) tr.animate([{transform:"translateY(" + offset*100 + "%)"},{transform:"none"}],
      {duration:Math.min(420,800/rate),easing:"ease-out"});
  });
  if (focus) $("rows").querySelector('[data-code="' + focus + '"]').focus({preventScroll:true});
  $("note").textContent = resultMode ?
    "Final classification after rulings. NC = unclassified, WD = withdrawn, DNS = did not start, DSQ = disqualified." :
    "Recorded on each driver’s own lap. A dash means no time recorded. Select a driver to compare.";
}

function chart() {
  const width = $("chart").clientWidth, height = $("chart").clientHeight;
  const x = n => 30 + (width-52)*(n-1)/(race.total-1);
  const y = pos => 37 + (height-64)*(pos-1)/19;
  const cursor = x(lap);
  const focus = [selected("A"),selected("B")];
  let svg = `<defs><clipPath id="past"><rect width="${cursor}" height="${height}"/></clipPath></defs>`;
  for (const p of [1,5,10,15,20]) {
    svg += `<text x="0" y="${y(p)+4}">P${p}</text><path class="grid" d="M30 ${y(p)}H${x(race.total)}"/>`;
  }
  const step = width < 500 ? 20 : 10;
  for (let n=1; n<=race.total; n = n === 1 ? step : n + step) {
    if (race.total - n > step/4) svg += `<text x="${x(n)}" y="${height-3}" text-anchor="middle">${n}</text>`;
  }
  svg += `<text x="${x(race.total)}" y="${height-3}" text-anchor="middle">${race.total}</text>`;
  const drivers = race.drivers.filter(d => d.laps.length)
    .sort((a,b) => Number(focus.includes(a))-Number(focus.includes(b)));
  for (const d of drivers) {
    const bright = focus.includes(d) || field;
    const path = d.laps.map(([p], i) => x(i+1).toFixed(1) + "," + y(p).toFixed(1)).join(" ");
    const dashed = d === focus[1] && d.team === focus[0].team;
    svg += `<g stroke="${colors[d.team]}" opacity="${bright ? 1 : .33}" stroke-width="${focus.includes(d) ? 3 : 1.4}">
      <defs><path id="line${d.code}" d="M${path}" stroke-dasharray="${dashed ? "6 4" : "none"}"/></defs><use href="#line${d.code}" opacity=".35"/>
      <use href="#line${d.code}" clip-path="url(#past)"/></g>`;
    if (bright) d.laps.forEach(([pos,,pit],i) => {
      if (pit && i < lap) svg += `<circle cx="${x(i+1)}" cy="${y(pos)}" r="4" fill="#11131a" stroke="${colors[d.team]}" stroke-width="2"/>`;
    });
  }
  svg += `<path stroke="var(--lime)" stroke-dasharray="4 3" d="M${cursor} 23V${height-20}"/>
    <rect x="${cursor-22}" width="44" height="21" rx="4" fill="var(--lime)"/>
    <text x="${cursor}" y="14.5" class="tag" text-anchor="middle">L${pad(lap)}</text>`;
  for (const d of drivers) {
    if (sample(d) && (field || focus.includes(d))) {
      svg += `<circle cx="${cursor}" cy="${y(position(d))}" r="${focus.includes(d) ? 5 : 3}" fill="${colors[d.team]}" stroke="#101416" stroke-width="2"/>`;
    }
  }
  $("chart").innerHTML = svg;
}

function go(n) {
  lap = Math.max(1, Math.min(race.total, n));
  readHeat();
  if (lap === race.total) pause();
  $("previous").disabled = lap === 1;
  $("next").disabled = lap === race.total;
  $("current").textContent = pad(lap);
  $("lap").value = lap;
  $("lap").style.setProperty("--progress", (lap-1)/(race.total-1)*100 + "%");
  const log = $("moments");
  for (const item of log.children) item.classList.toggle("here", Number(item.dataset.lap) === lap);
  const current = log.querySelector(".here");
  if (current) log.scrollTop += current.getBoundingClientRect().top - log.getBoundingClientRect().top - 12;
  else if (lap === 1) log.scrollTop = 0;
  comparisons();
  perspective();
  turningPoint();
  chart();
  tower();
}

function pause() {
  clearInterval(timer);
  timer = null;
  $("play").setAttribute("aria-label", "Play");
}
function play() {
  if (lap === race.total) go(1);
  $("play").setAttribute("aria-label", "Pause");
  timer = setInterval(() => go(lap+1), 1000/rate);
}
function choose(side, code) {
  const other = side === "A" ? "B" : "A";
  if (selected(other).code === code) $("driver" + other).value = $("driver" + side).dataset.previous;
  $("driver" + side).value = code;
  saveSelection();
  go(lap);
}
function saveSelection() {
  for (const side of ["A","B"]) $("driver" + side).dataset.previous = selected(side).code;
}
function evidence() {
  pause();
  $("official").hidden = $("viewer").hidden;
  if ($("viewer").hidden) {
    const driver = $("profiles").hidden || $("soloPage").hidden ? null : $("person").value;
    $("selected").textContent = driver ? names.get(driver) + " · Grand Prix results" : "2025 · All 24 Grands Prix";
    $("proof").innerHTML = "<details><summary>Official results by round</summary>" +
      races.map(r => {
        const d = r.drivers.find(entry => entry.code === driver);
        if (driver && !d) return "";
        return `<p><a target="_blank" rel="noopener noreferrer" href="${r.official}">${short(r)}</a>
          ${d ? finish(d) + " · " + d.points + " pts" : ""}</p>`;
      }).join("") + "</details>";
    $("sources").showModal();
    return;
  }
  $("selected").textContent = race.title + " · Lap " + lap + " · raceId " + race.raceId;
  $("proof").innerHTML = [selected("A"), selected("B")].map(d => {
    const row = sample(d);
    return `<article><b>${d.name} · #${d.number} · ${team(d)}</b>
      <br>driverId ${d.sourceId} · Final result ${finish(d)}<br>
      lap_times.csv · ${row ? "P" + row[0] + " · " + row[1] + " ms" : "No observation"}
      ${row?.[2] ? "<br>pit_stops.csv · " + row[2] + "s" : ""}</article>`;
  }).join("");
  $("sources").showModal();
}

$("license").textContent = mapLicense;
$("mapSource").href = "https://github.com/bacinger/f1-circuits/tree/" + mapRef;
document.querySelectorAll("dialog a").forEach(a => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
document.querySelector(".speed").innerHTML = Array.from({length:52}, (_,i) =>
  `<path d="M0 ${340-i*3} C460 ${340-i*4} 630 ${-100+i*7} 890 ${110+i*3} S1180 ${60-i*4} 1320 ${10-i*4}"/>`).join("");
for (const r of races) $("race").add(new Option(pad(r.round) + "  ·  " + r.title.replace("Grand Prix","GP"), r.round));
$("race").onchange = () => changeRace(+$("race").value);
$("back").onclick = () => changeRace(race.round-1);
$("forward").onclick = () => changeRace(race.round+1);
$("lap").oninput = () => { pause(); go(+$("lap").value); };
$("previous").onclick = () => { pause(); go(lap-1); };
$("next").onclick = () => { pause(); go(lap+1); };
$("play").onclick = () => timer ? pause() : play();
$("speed").onclick = () => {
  rate = rate === 4 ? 1 : rate*2;
  $("speed").textContent = rate + "×";
  if (timer) { pause(); play(); }
};
$("field").onclick = () => {
  field = !field;
  $("field").setAttribute("aria-pressed", field);
  chart();
};
$("timing").onclick = () => { resultMode = false; tower(); };
$("result").onclick = () => { resultMode = true; tower(); };
$("rows").onclick = event => {
  const button = event.target.closest("button");
  if (button) choose("A", button.dataset.code);
};
for (const side of ["A","B"]) $("driver" + side).onchange = e => choose(side, e.target.value);
$("filter").onchange = () => { showMoments(); go(lap); };
$("moments").onclick = e => {
  const button = e.target.closest("button");
  if (button) { pause(); go(+button.dataset.lap); }
};
function chartLap(e) {
  const rect = $("chart").getBoundingClientRect();
  const n = 1 + Math.round((e.clientX - rect.left - 30) * (race.total-1) / (rect.width-52));
  return Math.max(1, Math.min(race.total, n));
}
$("chart").onclick = e => { pause(); go(chartLap(e)); };
$("chart").onpointerleave = () => { $("preview").hidden = true; };
$("chart").onpointermove = e => {
  if (e.pointerType === "touch") return;
  const n = chartLap(e);
  const preview = $("preview");
  const rect = $("chart").getBoundingClientRect();
  preview.hidden = false;
  preview.innerHTML = "<b>Lap " + n + " · " + leader(n).code + " leads</b>" +
    [selected("A"), selected("B")].map(d => {
      const row = d.laps[n-1];
      return `<br><b style="color:${colors[d.team]}">${d.code}</b> ` +
        (row ? "P" + row[0] + " · " + clock(row[1]) + (row[2] ? " PIT" : "") : "—");
    }).join("");
  const x = e.clientX-rect.left, y = e.clientY-rect.top;
  preview.style.left = Math.max(0, x+preview.offsetWidth+14 > rect.width ? x-preview.offsetWidth-14 : x+14) + "px";
  preview.style.top = Math.max(0, Math.min(y, rect.height-preview.offsetHeight)) + "px";
};
$("evidence").onclick = evidence;
new ResizeObserver(chart).observe($("chart"));
