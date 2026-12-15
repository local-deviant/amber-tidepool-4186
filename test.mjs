// Logic tests for Twin Harbors: node test.mjs
import assert from "node:assert/strict";
import { SCENES, twinElement, differencePoint, STAGE } from "./game/src/scenes.js";
import {
  createGame, startScene, guess, useHint, tick, pauseGame, resumeGame,
  remaining, formatClock, campaignStars, WRONG_TIME_PENALTY,
} from "./game/src/game.js";

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log(`ok ${passed} - ${name}`); };

check("six scenes, 7..12 differences, rising difficulty", () => {
  assert.equal(SCENES.length, 6);
  const counts = SCENES.map((s) => s.differences.length);
  assert.deepEqual(counts, [7, 8, 9, 10, 11, 12]);
});

check("every difference targets a real element inside the stage", () => {
  for (const scene of SCENES) {
    const ids = new Set(scene.elements.map((e) => e.id));
    assert.equal(ids.size, scene.elements.length, `${scene.name} duplicate element ids`);
    for (const d of scene.differences) {
      assert.ok(ids.has(d.id), `${scene.name}: ${d.id} missing`);
      const p = differencePoint(scene, d);
      assert.ok(p.x > 30 && p.x < STAGE.w - 30 && p.y > 24 && p.y < STAGE.h - 20,
        `${scene.name}: ${d.id} too close to edge (${p.x},${p.y})`);
      assert.ok(d.label.length > 8, `${scene.name}: ${d.id} needs a label`);
    }
  }
});

check("differences are spread out (no overlapping click targets)", () => {
  for (const scene of SCENES) {
    const pts = scene.differences.map((d) => differencePoint(scene, d));
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        assert.ok(dist > 78, `${scene.name}: diffs ${i}/${j} only ${Math.round(dist)}px apart`);
      }
    }
  }
});

check("twin mutations actually change the element", () => {
  for (const scene of SCENES) {
    for (const d of scene.differences) {
      const el = scene.elements.find((e) => e.id === d.id);
      const twin = twinElement(scene, el);
      if (d.type === "remove") assert.equal(twin, null);
      else assert.notDeepEqual(
        { c: twin.color, s: twin.s, v: twin.variant, f: !!twin.flipped },
        { c: el.color, s: el.s, v: el.variant, f: false },
        `${scene.name}: ${d.id} mutation is a no-op`);
    }
    for (const el of scene.elements) {
      if (!scene.differences.some((d) => d.id === el.id)) {
        assert.equal(twinElement(scene, el), el);
      }
    }
  }
});

check("clicking each difference centre finds it, scene clears", () => {
  for (let i = 0; i < SCENES.length; i++) {
    const game = startScene(createGame(), i, false);
    for (const d of SCENES[i].differences) {
      const p = differencePoint(SCENES[i], d);
      const r = guess(game, p.x, p.y, "B", 1000);
      assert.equal(r.kind, "found", `${SCENES[i].name}: ${d.id}`);
      assert.equal(r.label, d.label);
    }
    assert.equal(remaining(game), 0);
    assert.ok(["scene-clear", "campaign-clear"].includes(game.phase));
    assert.ok(game.score > 0 && game.stars[i] >= 1);
  }
});

check("click near edge of radius counts, far click is a mistake", () => {
  const game = startScene(createGame(), 0, false);
  const d = SCENES[0].differences[0];
  const p = differencePoint(SCENES[0], d);
  assert.equal(guess(game, p.x + p.r - 2, p.y, "A", 0).kind, "found");
  const before = game.timeLeft;
  const wrong = guess(game, 400, 540, "A", 0);
  assert.equal(wrong.kind, "wrong");
  assert.equal(game.mistakes, 1);
  assert.equal(game.timeLeft, before - WRONG_TIME_PENALTY);
  assert.equal(game.streak, 0);
});

check("re-clicking a found difference does not double-count", () => {
  const game = startScene(createGame(), 0, false);
  const p = differencePoint(SCENES[0], SCENES[0].differences[0]);
  guess(game, p.x, p.y, "A", 0);
  const score = game.score;
  const again = guess(game, p.x, p.y, "A", 0);
  assert.notEqual(again.kind, "found");
  assert.equal(game.found.size, 1);
  assert.equal(game.score, score);
});

check("hints ring an unfound difference and run out", () => {
  const game = startScene(createGame(), 2, false);
  game.score = 1000;
  for (let i = 0; i < 3; i++) {
    const h = useHint(game, 5000);
    assert.equal(h.kind, "hint");
    assert.ok(!game.found.has(h.id));
    const d = SCENES[2].differences.find((x) => x.id === h.id);
    const p = differencePoint(SCENES[2], d);
    assert.equal(h.x, p.x); assert.equal(h.y, p.y);
    guess(game, p.x, p.y, "A", 6000);
  }
  assert.equal(useHint(game, 7000).kind, "none");
  assert.equal(game.hintsLeft, 0);
});

check("timer runs down to time-up; pause freezes it", () => {
  const game = startScene(createGame(), 0, false);
  tick(game, 10);
  assert.equal(game.timeLeft, SCENES[0].time - 10);
  pauseGame(game);
  tick(game, 10);
  assert.equal(game.timeLeft, SCENES[0].time - 10);
  assert.equal(guess(game, 100, 100, "A", 0).kind, "ignored");
  resumeGame(game);
  tick(game, 1000);
  assert.equal(game.phase, "time-up");
  assert.equal(game.timeLeft, 0);
});

check("wrong clicks can end the scene by time", () => {
  const game = startScene(createGame(), 0, false);
  game.timeLeft = 4;
  guess(game, 400, 545, "B", 0);
  assert.equal(game.phase, "time-up");
});

check("streaks raise points; stars reward clean play", () => {
  const clean = startScene(createGame(), 0, false);
  let lastPoints = 0;
  for (const d of SCENES[0].differences) {
    const p = differencePoint(SCENES[0], d);
    lastPoints = guess(clean, p.x, p.y, "A", 0).points;
  }
  assert.ok(lastPoints > 200, `streak points ${lastPoints}`);
  assert.equal(clean.stars[0], 3);
  const messy = startScene(createGame(), 0, false);
  for (let i = 0; i < 5; i++) guess(messy, 400, 545, "A", 0);
  for (const d of SCENES[0].differences) {
    const p = differencePoint(SCENES[0], d);
    guess(messy, p.x, p.y, "A", 0);
  }
  assert.equal(messy.stars[0], 1);
});

check("campaign: clearing all six ends campaign with stars", () => {
  const game = createGame();
  for (let i = 0; i < SCENES.length; i++) {
    startScene(game, i, i > 0);
    for (const d of SCENES[i].differences) {
      const p = differencePoint(SCENES[i], d);
      guess(game, p.x, p.y, i % 2 ? "B" : "A", 0);
    }
  }
  assert.equal(game.phase, "campaign-clear");
  assert.equal(campaignStars(game), 18);
  assert.equal(game.cleared.size, 6);
});

check("clock formatting", () => {
  assert.equal(formatClock(150), "2:30");
  assert.equal(formatClock(61), "1:01");
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(-5), "0:00");
});

console.log(`\n${passed}/${passed} logic tests passed`);
