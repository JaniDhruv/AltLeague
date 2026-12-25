// Each question uses three nearby drivers with both observations available.
// Sample both changes of order and holds so always picking the front car isn't optimal.
function makeBattle(event) {
  const holds = [], changes = [];
  for (let n=5; n<=event.total-5; n++) {
    const group = event.drivers.filter(d => d.laps[n+4])
      .sort((a,b) => a.laps[n-1][0]-b.laps[n-1][0]);
    for (let i=0; i+2<group.length; i++) {
      const cars = group.slice(i,i+3);
      if (cars[2].laps[n-1][0] - cars[0].laps[n-1][0] !== 2) continue;
      const order = [...cars].sort((a,b) => a.laps[n+4][0]-b.laps[n+4][0]);
      const pool = cars[0] === order[0] ? holds : changes;
      pool.push({event, cars, order, n});
    }
  }
  const choices = changes.length && (!holds.length || Math.random() < .6) ? changes : holds;
  return choices[Math.floor(Math.random()*choices.length)];
}
let game;
function startGame() {
  const rounds = [...races];
  const questions = Array.from({length:5}, () => {
    const [event] = rounds.splice(Math.floor(Math.random()*rounds.length),1);
    return makeBattle(event);
  });
  game = {questions, index:0, score:0, streak:0};
  ask();
}
function scoreboard() {
  $("score").textContent = "Score " + game.score + " / 5  ·  Streak " + game.streak;
}
function ask() {
  const {event, cars, n} = game.questions[game.index];
  game.answered = false;
  $("quiz").dataset.round = event.round;
  $("quiz").dataset.start = n;
  $("question").textContent = "CHALLENGE / " + (game.index+1) + " OF 5";
  scoreboard();
  $("atRace").textContent = short(event) + " · Lap " + n;
  $("prompt").textContent = "Which of these three drivers ranks highest on lap " + (n+5) + "? Here are their last five positions and current lap times.";
  $("picks").innerHTML = cars.map(d => {
    const trace = d.laps.slice(n-5,n).map(([p]) => "P"+p).join(" → ");
    return `<button data-pick="${d.code}" style="--accent:${colors[d.team]}">
      <strong>${d.code} · ${d.name}</strong><span>${clock(d.laps[n-1][1])}</span>
      <small>${trace}</small></button>`;
  }).join("");
  $("reveal").textContent = "";
  $("replayAnswer").hidden = $("another").hidden = true;
  $("quiz").scrollTop = 0;
}
function answer(pick) {
  if (game.answered) return;
  game.answered = true;
  const {order,n} = game.questions[game.index];
  const right = order[0].code === pick;
  game.score += Number(right);
  game.streak = right ? game.streak+1 : 0;
  scoreboard();
  for (const button of $("picks").children) {
    button.disabled = true;
    button.classList.toggle("correct",button.dataset.pick === order[0].code);
    button.classList.toggle("wrong",!right && button.dataset.pick === pick);
  }
  const last = game.index === 4;
  const finish = game.score === 5 ? "Perfect five!" : "Final score " + game.score + " / 5";
  $("reveal").textContent = (right ? "Correct!" : "You picked " + pick + ".") + " Lap " + (n+5) +
    " · " + order.map(d => d.code + " P" + d.laps[n+4][0]).join(" · ") + (last ? "\n" + finish : "");
  $("another").textContent = last ? "Play again" : "Next race →";
  $("replayAnswer").hidden = $("another").hidden = false;
  $("another").focus();
}
$("playQuiz").onclick = $("challenge").onclick = () => {
  pause();
  if (!game) startGame();
  $("quiz").showModal();
};
$("picks").onclick = e => {
  const pick = e.target.closest("button")?.dataset.pick;
  if (pick) answer(pick);
};
$("another").onclick = () => {
  if (game.index === 4) startGame();
  else { game.index++; ask(); }
  $("picks").firstElementChild.focus();
};
$("replayAnswer").onclick = () => {
  const {event,n,order} = game.questions[game.index];
  $("quiz").close();
  watch(event.round,n+5,order[0].code);
  choose("B",order[1].code);
};
