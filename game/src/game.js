// Pure game state for Twin Harbors: no DOM, no canvas, fully testable.
// The renderer and the page wiring read this state; every rule lives here.

import { SCENES, differencePoint } from "./scenes.js";

export const WRONG_TIME_PENALTY = 5;
export const HINTS_PER_SCENE = 3;
export const HINT_SCORE_COST = 150;

export function createGame() {
  return {
    sceneIndex: 0,
    phase: "menu", // menu | playing | paused | scene-clear | time-up | campaign-clear
    found: new Set(),
    mistakes: 0,
    streak: 0,
    bestStreak: 0,
    score: 0,
    sceneScore: 0,
    hintsLeft: HINTS_PER_SCENE,
    hintsUsed: 0,
    timeLeft: SCENES[0].time,
    elapsed: 0,
    wrongMarks: [], // {x, y, panel, at}
    hintMark: null, // {x, y, r, at}
    lastFind: null, // {id, label, points, at}
    cleared: new Set(),
    stars: {},
  };
}

export function sceneOf(game) {
  return SCENES[game.sceneIndex];
}

export function remaining(game) {
  return sceneOf(game).differences.length - game.found.size;
}

export function startScene(game, index, keepScore = true) {
  game.sceneIndex = Math.max(0, Math.min(SCENES.length - 1, index));
  game.phase = "playing";
  game.found = new Set();
  game.mistakes = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.hintsLeft = HINTS_PER_SCENE;
  game.hintsUsed = 0;
  game.timeLeft = sceneOf(game).time;
  game.elapsed = 0;
  game.wrongMarks = [];
  game.hintMark = null;
  game.lastFind = null;
  game.sceneScore = 0;
  if (!keepScore) game.score = 0;
  return game;
}

export function tick(game, dtSeconds) {
  if (game.phase !== "playing") return game;
  game.elapsed += dtSeconds;
  game.timeLeft -= dtSeconds;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.phase = "time-up";
  }
  return game;
}

export function pauseGame(game) {
  if (game.phase === "playing") game.phase = "paused";
  return game;
}

export function resumeGame(game) {
  if (game.phase === "paused") game.phase = "playing";
  return game;
}

// A click at stage coordinates (x, y) on either panel. Returns a result
// describing what happened so the page can toast, ring and chime.
export function guess(game, x, y, panel = "A", now = 0) {
  if (game.phase !== "playing") return { kind: "ignored" };
  const scene = sceneOf(game);
  let nearest = null;
  for (const d of scene.differences) {
    if (game.found.has(d.id)) continue;
    const p = differencePoint(scene, d);
    const dist = Math.hypot(x - p.x, y - p.y);
    if (dist <= p.r && (!nearest || dist < nearest.dist)) nearest = { d, p, dist };
  }
  if (!nearest) {
    game.mistakes += 1;
    game.streak = 0;
    game.timeLeft = Math.max(0, game.timeLeft - WRONG_TIME_PENALTY);
    game.wrongMarks.push({ x, y, panel, at: now });
    if (game.wrongMarks.length > 6) game.wrongMarks.shift();
    if (game.timeLeft <= 0) game.phase = "time-up";
    return { kind: "wrong", mistakes: game.mistakes, penalty: WRONG_TIME_PENALTY };
  }
  const { d, p } = nearest;
  game.found.add(d.id);
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  const speedBonus = Math.round(Math.max(0, game.timeLeft) * 0.4);
  const points = 100 + speedBonus + (game.streak - 1) * 25;
  game.score += points;
  game.sceneScore += points;
  game.lastFind = { id: d.id, label: d.label, points, x: p.x, y: p.y, at: now };
  if (game.hintMark && Math.hypot(game.hintMark.x - p.x, game.hintMark.y - p.y) < 1) {
    game.hintMark = null;
  }
  const done = remaining(game) === 0;
  if (done) finishScene(game);
  return { kind: "found", id: d.id, label: d.label, points, x: p.x, y: p.y, done, left: remaining(game) };
}

export function finishScene(game) {
  const scene = sceneOf(game);
  const timeBonus = Math.round(game.timeLeft) * 5;
  game.score += timeBonus;
  game.sceneScore += timeBonus;
  game.cleared.add(game.sceneIndex);
  const clean = game.mistakes === 0 && game.hintsUsed === 0;
  const tidy = game.mistakes <= 3 && game.hintsUsed <= 1;
  game.stars[game.sceneIndex] = clean ? 3 : tidy ? 2 : 1;
  game.phase = game.sceneIndex === SCENES.length - 1 ? "campaign-clear" : "scene-clear";
  return { timeBonus, scene: scene.name };
}

// Spend a hint: ring one unfound difference (the one nearest the middle
// of the stage, so hints feel fair rather than random) for a few seconds.
export function useHint(game, now = 0) {
  if (game.phase !== "playing" || game.hintsLeft <= 0) return { kind: "none" };
  const scene = sceneOf(game);
  const unfound = scene.differences.filter((d) => !game.found.has(d.id));
  if (!unfound.length) return { kind: "none" };
  const target = unfound
    .map((d) => ({ d, p: differencePoint(scene, d) }))
    .sort((a, b) => Math.hypot(a.p.x - 400, a.p.y - 280) - Math.hypot(b.p.x - 400, b.p.y - 280))[0];
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - HINT_SCORE_COST);
  game.sceneScore = Math.max(0, game.sceneScore - HINT_SCORE_COST);
  game.hintMark = { x: target.p.x, y: target.p.y, r: Math.max(64, target.p.r + 26), at: now, id: target.d.id };
  return { kind: "hint", ...game.hintMark, left: game.hintsLeft };
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function campaignStars(game) {
  return Object.values(game.stars).reduce((sum, n) => sum + n, 0);
}
