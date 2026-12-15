// Page wiring for Twin Harbors: HUD, input, overlays and the render loop.
// Rules live in game.js, art in render.js, scenes in scenes.js.

import { SCENES, STAGE } from "./scenes.js";
import {
  createGame, startScene, guess, useHint, tick, pauseGame, resumeGame,
  remaining, sceneOf, formatClock, campaignStars,
} from "./game.js";
import { drawPanel } from "./render.js";
import {
  setSoundEnabled, soundEnabled, playFound, playWrong, playHint,
  playClear, playTimeUp, playClick,
} from "./audio.js";

const $ = (id) => document.getElementById(id);
const canvasA = $("panelA");
const canvasB = $("panelB");
const ctxA = canvasA.getContext("2d");
const ctxB = canvasB.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const game = createGame();
let crosshair = { x: STAGE.w / 2, y: STAGE.h / 2, panel: "A", visible: false };
let rafId = 0;
let lastFrame = performance.now();
let announcedLowTime = false;

function loadBest() {
  try { return Number(localStorage.getItem("twin-harbors-best") || 0); } catch { return 0; }
}
function saveBest(score) {
  try {
    if (score > loadBest()) localStorage.setItem("twin-harbors-best", String(score));
  } catch { /* private mode: best score simply is not kept */ }
}

function toast(message, kind = "") {
  const el = $("toast");
  el.textContent = message;
  el.className = `toast ${kind}`;
  $("liveRegion").textContent = message;
}

function refreshHud() {
  const scene = sceneOf(game);
  $("levelName").textContent = `${game.sceneIndex + 1} · ${scene.name}`;
  $("remainCount").textContent = String(remaining(game));
  $("remainTotal").textContent = ` / ${scene.differences.length}`;
  $("scoreVal").textContent = game.score.toLocaleString("en-US");
  $("streakVal").textContent = game.streak > 1 ? `Streak ×${game.streak} — keep going!` : "Streak ×1";
  $("timerVal").textContent = formatClock(game.timeLeft);
  const frac = Math.max(0, Math.min(1, game.timeLeft / scene.time));
  const bar = $("timerBar");
  bar.style.width = `${frac * 100}%`;
  bar.classList.toggle("low", game.timeLeft <= 30);
  $("mistakeVal").textContent = String(game.mistakes);
  $("hintCount").textContent = String(game.hintsLeft);
  $("hintBtn").disabled = game.hintsLeft <= 0 || game.phase !== "playing";
  $("pauseBtn").textContent = game.phase === "paused" ? "Resume" : "Pause";
  const best = loadBest();
  $("bestVal").textContent = best > 0 ? `Best campaign: ${best.toLocaleString("en-US")}` : "";

  const pips = $("foundPips");
  pips.replaceChildren(...scene.differences.map((d) => {
    const pip = document.createElement("i");
    if (game.found.has(d.id)) pip.className = "on";
    return pip;
  }));

  const dots = $("levelDots");
  dots.replaceChildren(...SCENES.map((s, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = game.cleared.has(i) ? "✓" : String(i + 1);
    btn.title = s.name;
    btn.setAttribute("aria-label", `Scene ${i + 1}: ${s.name}`);
    if (i === game.sceneIndex) btn.className = "current";
    else if (game.cleared.has(i)) btn.className = "done";
    btn.addEventListener("click", () => { playClick(); beginScene(i, true); });
    return btn;
  }));
}

function panelState(panel) {
  return {
    found: game.found,
    hintMark: game.hintMark,
    wrongMarks: game.wrongMarks,
    lastFind: game.lastFind,
    reveal: game.phase === "time-up",
    crosshair: crosshair.visible ? crosshair : null,
    dimmed: game.phase === "paused",
  };
}

function draw(now) {
  const scene = sceneOf(game);
  drawPanel(ctxA, scene, "A", panelState("A"), now);
  drawPanel(ctxB, scene, "B", panelState("B"), now);
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.phase === "playing" && !shot) {
    const wasPlaying = game.phase;
    tick(game, dt);
    if (game.timeLeft <= 30 && game.timeLeft > 0 && !announcedLowTime) {
      announcedLowTime = true;
      toast("Thirty seconds of tide left!", "bad");
    }
    if (wasPlaying === "playing" && game.phase === "time-up") onTimeUp();
    refreshHud();
  }
  draw(now);
  rafId = requestAnimationFrame(frame);
}

function beginScene(index, keepScore) {
  startScene(game, index, keepScore);
  announcedLowTime = false;
  hideOverlay();
  const scene = sceneOf(game);
  toast(`${scene.name}: find ${scene.differences.length} differences. ${scene.blurb}`);
  refreshHud();
  draw(performance.now());
}

function showOverlay({ kicker, title, bodyHtml, stars = 0, primary, secondary = null, onPrimary, onSecondary = null }) {
  $("overlayKicker").textContent = kicker;
  $("overlayTitle").textContent = title;
  $("overlayBody").innerHTML = bodyHtml;
  $("overlayStars").textContent = stars ? "★".repeat(stars) + "☆".repeat(3 - stars) : "";
  const p = $("overlayPrimary");
  p.textContent = primary;
  p.onclick = () => { playClick(); onPrimary(); };
  const s = $("overlaySecondary");
  if (secondary) {
    s.textContent = secondary;
    s.classList.remove("hidden");
    s.onclick = () => { playClick(); if (onSecondary) onSecondary(); };
  } else {
    s.classList.add("hidden");
    s.onclick = null;
  }
  $("overlay").classList.remove("hidden");
  p.focus();
}

function hideOverlay() {
  $("overlay").classList.add("hidden");
}

function diffListHtml() {
  const items = sceneOf(game).differences
    .map((d) => `<li>${game.found.has(d.id) ? "✓" : "○"} ${d.label}</li>`)
    .join("");
  return `<ul class="diff-list">${items}</ul>`;
}

function onSceneClear() {
  playClear();
  saveBest(game.score);
  const stars = game.stars[game.sceneIndex] || 1;
  const next = game.sceneIndex + 1;
  showOverlay({
    kicker: `Scene ${game.sceneIndex + 1} of ${SCENES.length} clear`,
    title: `${sceneOf(game).name} — every difference found!`,
    bodyHtml: `<p>Scene score <strong>${game.sceneScore.toLocaleString("en-US")}</strong> · ` +
      `${formatClock(game.timeLeft)} of tide to spare · ${game.mistakes} mistake${game.mistakes === 1 ? "" : "s"} · ` +
      `best streak ×${Math.max(1, game.bestStreak)}</p>${diffListHtml()}`,
    stars,
    primary: `Next: ${SCENES[next].name}`,
    secondary: "Replay scene",
    onPrimary: () => beginScene(next, true),
    onSecondary: () => beginScene(game.sceneIndex, true),
  });
}

function onCampaignClear() {
  playClear();
  saveBest(game.score);
  const stars = game.stars[game.sceneIndex] || 1;
  showOverlay({
    kicker: "Campaign clear",
    title: "All six harbors, every difference!",
    bodyHtml: `<p>Final score <strong>${game.score.toLocaleString("en-US")}</strong> · ` +
      `${campaignStars(game)} of ${SCENES.length * 3} stars. The twins can keep no secrets from you.</p>${diffListHtml()}`,
    stars,
    primary: "Play again from Dawn Harbor",
    secondary: "Replay final scene",
    onPrimary: () => beginScene(0, false),
    onSecondary: () => beginScene(game.sceneIndex, true),
  });
}

function onTimeUp() {
  playTimeUp();
  refreshHud();
  draw(performance.now());
  showOverlay({
    kicker: "The tide clock ran out",
    title: `${remaining(game)} difference${remaining(game) === 1 ? "" : "s"} still hiding`,
    bodyHtml: `<p>The dashed teal rings show what was left. Score so far ` +
      `<strong>${game.score.toLocaleString("en-US")}</strong>.</p>${diffListHtml()}`,
    primary: "Try this scene again",
    secondary: "Back to scene 1",
    onPrimary: () => beginScene(game.sceneIndex, true),
    onSecondary: () => beginScene(0, false),
  });
}

function handleGuess(x, y, panel) {
  if (game.phase === "paused") { toast("Paused — press P or Resume to keep hunting."); return; }
  const result = guess(game, x, y, panel, performance.now());
  if (result.kind === "found") {
    playFound(game.streak);
    toast(`Found it! ${result.label}. +${result.points} · ${result.left} to go.`, "good");
    refreshHud();
    draw(performance.now());
    if (result.done) {
      if (game.phase === "campaign-clear") onCampaignClear();
      else onSceneClear();
    }
  } else if (result.kind === "wrong") {
    playWrong();
    toast(`Not there — the tide takes ${result.penalty} seconds.`, "bad");
    const frameEl = (panel === "A" ? canvasA : canvasB).closest(".panel-frame");
    frameEl.classList.remove("shake");
    void frameEl.offsetWidth;
    frameEl.classList.add("shake");
    refreshHud();
    draw(performance.now());
    if (game.phase === "time-up") onTimeUp();
  }
}

function stagePoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE.w,
    y: ((event.clientY - rect.top) / rect.height) * STAGE.h,
  };
}

for (const [canvas, panel] of [[canvasA, "A"], [canvasB, "B"]]) {
  canvas.addEventListener("pointerdown", (event) => {
    const p = stagePoint(event, canvas);
    crosshair = { ...p, panel, visible: false };
    handleGuess(p.x, p.y, panel);
  });
  canvas.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 36 : 14;
    let used = true;
    if (event.key === "ArrowLeft") crosshair.x -= step;
    else if (event.key === "ArrowRight") crosshair.x += step;
    else if (event.key === "ArrowUp") crosshair.y -= step;
    else if (event.key === "ArrowDown") crosshair.y += step;
    else if (event.key === "Enter" || event.key === " ") {
      handleGuess(crosshair.x, crosshair.y, panel);
    } else used = false;
    if (used) {
      event.preventDefault();
      crosshair.panel = panel;
      crosshair.visible = true;
      crosshair.x = Math.max(0, Math.min(STAGE.w, crosshair.x));
      crosshair.y = Math.max(0, Math.min(STAGE.h, crosshair.y));
      draw(performance.now());
    }
  });
  canvas.addEventListener("focus", () => { crosshair.panel = panel; crosshair.visible = true; });
  canvas.addEventListener("blur", () => { crosshair.visible = false; });
}

function doHint() {
  const result = useHint(game, performance.now());
  if (result.kind === "hint") {
    playHint();
    toast(`Hint: watch the golden ring. ${result.left} hint${result.left === 1 ? "" : "s"} left.`);
  } else if (game.phase === "playing") {
    toast("No hints left in this scene — trust your eyes.", "bad");
  }
  refreshHud();
  draw(performance.now());
}

function togglePause() {
  if (game.phase === "playing") { pauseGame(game); toast("Paused. The tide waits for no one — except now."); }
  else if (game.phase === "paused") { resumeGame(game); toast("Back to the hunt!"); }
  refreshHud();
  draw(performance.now());
}

$("hintBtn").addEventListener("click", doHint);
$("pauseBtn").addEventListener("click", togglePause);
$("restartBtn").addEventListener("click", () => { playClick(); beginScene(game.sceneIndex, true); });
$("soundBtn").addEventListener("click", (event) => {
  setSoundEnabled(!soundEnabled());
  event.currentTarget.textContent = soundEnabled() ? "Sound on" : "Sound off";
  event.currentTarget.setAttribute("aria-pressed", String(soundEnabled()));
  if (soundEnabled()) playClick();
});
$("helpBtn").addEventListener("click", () => {
  const wasPlaying = game.phase === "playing";
  if (wasPlaying) pauseGame(game);
  showOverlay({
    kicker: "How to play",
    title: "Two pictures, a few lies",
    bodyHtml: `<ul>
      <li>The <strong>Twin</strong> picture differs from the <strong>Original</strong> in a handful of places.</li>
      <li>Click a difference in <strong>either</strong> panel to ring it in both.</li>
      <li>Wrong clicks cost 5 seconds of tide clock. Hints ring one hiding place.</li>
      <li>Six scenes, 7 to 12 differences each. Clear them all for the campaign.</li>
      <li>Keyboard: arrows move the crosshair, Enter marks, H hints, P pauses.</li>
    </ul>`,
    primary: wasPlaying ? "Back to the hunt" : "Start scene 1",
    onPrimary: () => {
      hideOverlay();
      if (wasPlaying) { resumeGame(game); refreshHud(); }
      else beginScene(game.sceneIndex, true);
    },
  });
  refreshHud();
});

document.addEventListener("keydown", (event) => {
  if (event.target.closest("button") && (event.key === "Enter" || event.key === " ")) return;
  const key = event.key.toLowerCase();
  if (key === "h") doHint();
  else if (key === "p") togglePause();
  else if (key === "r" && game.phase !== "menu") beginScene(game.sceneIndex, true);
});

// Screenshot staging (?shot=...): deterministic, mid-hunt states that show
// the game as it really plays — rings on found differences, several still
// hiding, the counter reading what remains.
function stageShot() {
  const seed = Number(params.get("seed") || 1);
  if (shot === "menu") {
    startScene(game, 0, false);
    game.phase = "menu";
    game.timeLeft = sceneOf(game).time;
    refreshHud();
    draw(4200);
    return;
  }
  const sceneParam = Number(params.get("scene"));
  const sceneIndex = Number.isInteger(sceneParam) && sceneParam >= 1 && sceneParam <= SCENES.length
    ? sceneParam - 1
    : shot === "night" ? 3 : shot === "reef" ? 5 : shot === "snow" ? 4 : 0;
  startScene(game, sceneIndex, false);
  const scene = sceneOf(game);
  const preFound = shot === "reef" ? 5 : shot === "night" ? 4 : 3;
  game.score = 0;
  for (let i = 0; i < preFound; i++) {
    const d = scene.differences[(i * 2 + seed) % scene.differences.length];
    if (!game.found.has(d.id)) {
      game.found.add(d.id);
      game.score += 240 + i * 55;
      game.lastFind = { id: d.id, label: d.label, points: 0, at: 4000 };
    }
  }
  game.streak = preFound;
  game.bestStreak = preFound;
  game.mistakes = 1;
  game.timeLeft = Math.round(scene.time * 0.62);
  if (shot === "play") {
    const target = scene.differences.find((d) => !game.found.has(d.id));
    const el = scene.elements.find((e) => e.id === target.id);
    game.hintMark = { x: el.x, y: el.y, r: Math.max(64, target.r + 26), at: 2600, id: target.id };
    game.hintsLeft = 2;
    game.hintsUsed = 1;
    toast(`Found it! ${game.lastFind.label}. ${remaining(game)} to go.`, "good");
  } else {
    toast(`${scene.name}: find ${scene.differences.length} differences. ${remaining(game)} still hiding.`);
  }
  refreshHud();
  draw(4200);
}

if (shot) {
  stageShot();
} else {
  startScene(game, 0, false);
  game.phase = "menu";
  refreshHud();
  draw(performance.now());
  showOverlay({
    kicker: "A spot-the-difference voyage",
    title: "Twin Harbors",
    bodyHtml: `<p>Six twin scenes — a dawn harbor, a market, a rainy garden, an observatory, ` +
      `a snowy fair and a reef post office. Each twin hides <strong>7 to 12 differences</strong>. ` +
      `Click them in either picture before the tide clock runs out.</p>`,
    primary: "Start: Dawn Harbor",
    onPrimary: () => beginScene(0, false),
  });
  rafId = requestAnimationFrame(frame);
}

// Exposed for automated play-testing; harmless in normal play.
window.__twinHarbors = { game, guess: handleGuess, beginScene, SCENES };
