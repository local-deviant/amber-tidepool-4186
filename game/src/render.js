// Canvas renderer for Twin Harbors. Both panels draw the same scene from
// the same element list; the twin applies each difference mutation. All
// art is procedural shapes — no images, no fonts, no network.

import { STAGE, twinElement, differencePoint } from "./scenes.js";

const INK = "rgba(23,50,74,0.55)";

function seeded(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h ^= h >>> 13;
    return ((h >>> 0) % 10000) / 10000;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function rect(ctx, x, y, w, h, fill, r = 0) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, w = 3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.stroke();
}
function outline(ctx, w = 3) {
  ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.stroke();
}
function gradient(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

// ---- backdrops -----------------------------------------------------------

function backdropHarbor(ctx, t) {
  ctx.fillStyle = gradient(ctx, 0, 560, [[0, "#ffe3b3"], [0.42, "#bfe6f2"], [0.62, "#7fc8dc"], [1, "#2e7fa8"]]);
  ctx.fillRect(0, 0, 800, 560);
  ctx.fillStyle = "rgba(90,130,160,0.35)";
  tri(ctx, -20, 330, 180, 210, 380, 330, ctx.fillStyle);
  tri(ctx, 300, 330, 520, 190, 740, 330, "rgba(80,120,155,0.3)");
  ctx.fillStyle = "#8a6d4b";
  ctx.fillRect(0, 492, 800, 68);
  ctx.strokeStyle = "rgba(70,48,28,0.5)"; ctx.lineWidth = 3;
  for (let x = 40; x < 800; x += 80) { ctx.beginPath(); ctx.moveTo(x, 492); ctx.lineTo(x - 14, 560); ctx.stroke(); }
  line(ctx, 0, 492, 800, 492, "rgba(70,48,28,0.65)", 5);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  const rnd = seeded("harbor-waves");
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 780 + 10, y = 348 + rnd() * 132, w = 16 + rnd() * 26;
    const bob = Math.sin(t / 900 + i) * 2;
    ctx.beginPath(); ctx.arc(x, y + bob, w / 2, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }
}

function backdropMarket(ctx) {
  ctx.fillStyle = gradient(ctx, 0, 560, [[0, "#cdeffd"], [0.55, "#fdf0d5"], [1, "#e8d8ae"]]);
  ctx.fillRect(0, 0, 800, 560);
  ctx.fillStyle = "rgba(190,160,110,0.4)";
  for (let i = 0; i < 7; i++) ctx.fillRect(i * 124 - 20, 250 + (i % 3) * 18, 92, 190);
  ctx.fillStyle = "#d9c08d";
  ctx.fillRect(0, 452, 800, 108);
  ctx.strokeStyle = "rgba(150,120,70,0.45)"; ctx.lineWidth = 3;
  for (let y = 478; y < 560; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(800, y); ctx.stroke(); }
  const rnd = seeded("market-stones");
  ctx.fillStyle = "rgba(150,120,70,0.35)";
  for (let i = 0; i < 40; i++) ellipse(ctx, rnd() * 800, 460 + rnd() * 92, 9 + rnd() * 14, 4 + rnd() * 4, ctx.fillStyle);
}

function backdropGarden(ctx, t) {
  ctx.fillStyle = gradient(ctx, 0, 560, [[0, "#c9dcef"], [0.5, "#dcefe0"], [1, "#8fce8f"]]);
  ctx.fillRect(0, 0, 800, 560);
  ctx.fillStyle = "rgba(70,140,90,0.35)";
  ellipse(ctx, 90, 430, 260, 120, ctx.fillStyle);
  ellipse(ctx, 720, 440, 280, 130, "rgba(60,130,85,0.3)");
  ctx.fillStyle = "#6fbf73";
  ctx.fillRect(0, 470, 800, 90);
  ctx.fillStyle = "#e8dcc0";
  ctx.beginPath(); ctx.moveTo(330, 560); ctx.lineTo(386, 452); ctx.lineTo(430, 452); ctx.lineTo(500, 560); ctx.closePath(); ctx.fill();
  const rnd = seeded("garden-flowers");
  const petals = ["#f15bb5", "#ffd166", "#ffffff", "#ef6461", "#9b5de5"];
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 800, y = 438 + rnd() * 112;
    circle(ctx, x, y, 3.4, petals[i % petals.length]);
    circle(ctx, x, y, 1.4, "#fff7d6");
  }
  ctx.strokeStyle = "rgba(90,130,180,0.4)"; ctx.lineWidth = 2; ctx.lineCap = "round";
  const rain = seeded("garden-rain");
  for (let i = 0; i < 60; i++) {
    const x = (rain() * 820 + (t / 14) % 40) % 820 - 10;
    const y = (rain() * 560 + (t / 6) % 560) % 560;
    line(ctx, x, y, x - 5, y + 15, "rgba(90,130,180,0.4)", 2);
  }
}

function backdropNight(ctx, t) {
  ctx.fillStyle = gradient(ctx, 0, 560, [[0, "#101b3c"], [0.6, "#24365e"], [1, "#31456e"]]);
  ctx.fillRect(0, 0, 800, 560);
  const rnd = seeded("night-stars");
  for (let i = 0; i < 130; i++) {
    const x = rnd() * 800, y = rnd() * 360, r = 0.8 + rnd() * 1.9;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t / 1100 + i * 1.7));
    circle(ctx, x, y, r, `rgba(255,246,200,${tw.toFixed(2)})`);
  }
  ctx.fillStyle = "#1d2f4a";
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(0, 452);
  ctx.quadraticCurveTo(400, 372, 800, 452); ctx.lineTo(800, 560); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#16263d";
  ctx.fillRect(0, 506, 800, 54);
  const grass = seeded("night-grass");
  ctx.strokeStyle = "rgba(120,190,150,0.5)"; ctx.lineWidth = 2;
  for (let i = 0; i < 50; i++) {
    const x = grass() * 800, y = 486 + grass() * 66;
    line(ctx, x, y, x + 3, y - 9, "rgba(120,190,150,0.5)", 2);
  }
}

function backdropSnow(ctx, t) {
  ctx.fillStyle = gradient(ctx, 0, 560, [[0, "#2c4470"], [0.55, "#7d9cc4"], [1, "#dfeaf6"]]);
  ctx.fillRect(0, 0, 800, 560);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  tri(ctx, -30, 400, 200, 240, 430, 400, ctx.fillStyle);
  tri(ctx, 380, 400, 610, 220, 840, 400, "rgba(255,255,255,0.45)");
  ctx.fillStyle = "#f4f8fc";
  ctx.fillRect(0, 446, 800, 114);
  ellipse(ctx, 160, 470, 240, 34, "#e6eff8");
  ellipse(ctx, 660, 486, 260, 36, "#e6eff8");
  const rnd = seeded("snow-fall");
  for (let i = 0; i < 90; i++) {
    const x = (rnd() * 800 + Math.sin(t / 1600 + i) * 12 + 800) % 800;
    const y = (rnd() * 560 + (t / 22 + i * 37) % 560) % 560;
    circle(ctx, x, y, 1.6 + (i % 3), "rgba(255,255,255,0.85)");
  }
}

function backdropReef(ctx, t) {
  ctx.fillStyle = gradient(ctx, 0, 560, [[0, "#3fa7c4"], [0.55, "#1d7fa8"], [1, "#0d5578"]]);
  ctx.fillRect(0, 0, 800, 560);
  ctx.fillStyle = "rgba(255,255,220,0.13)";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(90 + i * 160, 0); ctx.lineTo(150 + i * 160, 0);
    ctx.lineTo(230 + i * 160, 560); ctx.lineTo(120 + i * 160, 560);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#e8d8a8";
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(0, 506);
  ctx.quadraticCurveTo(400, 470, 800, 512); ctx.lineTo(800, 560); ctx.closePath(); ctx.fill();
  const rnd = seeded("reef-bubbles");
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 800;
    const y = 560 - ((rnd() * 560 + t / 26 + i * 53) % 560);
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(230,250,255,0.65)"; ctx.lineWidth = 1.6; ctx.stroke();
  }
}

const BACKDROPS = {
  harbor: backdropHarbor, market: backdropMarket, garden: backdropGarden,
  night: backdropNight, snow: backdropSnow, reef: backdropReef,
};

// ---- element painters (drawn around 0,0; s=1 is roughly 90px wide) ----

const PAINTERS = {
  sun(ctx, e) {
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(ctx, Math.cos(a) * 34, Math.sin(a) * 34, Math.cos(a) * 46, Math.sin(a) * 46, "#f59e0b", 5);
    }
    circle(ctx, 0, 0, 30, e.color); outline(ctx);
    circle(ctx, -10, -4, 3.4, "#7c4a03"); circle(ctx, 10, -4, 3.4, "#7c4a03");
    ctx.beginPath(); ctx.arc(0, 4, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = "#7c4a03"; ctx.lineWidth = 3.4; ctx.stroke();
  },
  moon(ctx, e) {
    circle(ctx, 0, 0, 32, e.color); outline(ctx);
    if (e.variant === 1) circle(ctx, 20, -8, 27, "rgba(36,54,94,0.92)");
    circle(ctx, -12, 8, 6, "rgba(190,170,130,0.55)");
    circle(ctx, 6, 16, 4.4, "rgba(190,170,130,0.5)");
    circle(ctx, -4, -16, 5, "rgba(190,170,130,0.45)");
  },
  cloud(ctx, e) {
    ctx.fillStyle = e.color;
    ellipse(ctx, 0, 6, 46, 20, e.color);
    circle(ctx, -24, -2, 20, e.color); circle(ctx, 4, -12, 25, e.color); circle(ctx, 28, -2, 18, e.color);
    ctx.beginPath(); ctx.ellipse(0, 6, 46, 20, 0, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.strokeStyle = "rgba(23,50,74,0.28)"; ctx.lineWidth = 3; ctx.stroke();
  },
  bird(ctx, e) {
    ellipse(ctx, 0, 0, 24, 13, e.color); outline(ctx, 2.6);
    circle(ctx, 20, -9, 10, e.color); outline(ctx, 2.6);
    tri(ctx, 28, -11, 42, -6, 28, -2, "#f59e0b");
    circle(ctx, 22, -11, 2.6, "#17324a");
    ctx.beginPath(); ctx.ellipse(-4, -4, 15, 8, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(23,50,74,0.18)"; ctx.fill();
    tri(ctx, -22, -2, -40, -12, -36, 4, e.color);
  },
  kite(ctx, e) {
    tri(ctx, 0, -38, 26, 0, 0, 38, e.color); tri(ctx, 0, -38, -26, 0, 0, 38, "#ffd166");
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(26, 0); ctx.lineTo(0, 38); ctx.lineTo(-26, 0); ctx.closePath(); outline(ctx);
    line(ctx, 0, -38, 0, 38, INK, 2); line(ctx, -26, 0, 26, 0, INK, 2);
    ctx.beginPath(); ctx.moveTo(0, 38); ctx.quadraticCurveTo(16, 62, -6, 84);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    tri(ctx, 8, 56, 22, 62, 6, 68, "#2a9d8f"); tri(ctx, -2, 74, 12, 80, -4, 86, "#ef6461");
  },
  flag(ctx, e) {
    line(ctx, -14, -34, -14, 38, "#6d4c33", 5);
    ctx.beginPath(); ctx.moveTo(-14, -34);
    ctx.quadraticCurveTo(10, -42, 34, -30); ctx.quadraticCurveTo(10, -20, -14, -14);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    circle(ctx, 4, -27, 5, "#ffffff");
  },
  lighthouse(ctx, e) {
    tri(ctx, -30, 96, 30, 96, 18, -52, "#ffffff");
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-30, 96); ctx.lineTo(30, 96); ctx.lineTo(18, -52); ctx.lineTo(-18, -52); ctx.closePath(); ctx.clip();
    ctx.fillStyle = e.color;
    ctx.fillRect(-32, 52, 64, 26); ctx.fillRect(-32, -2, 64, 26); ctx.fillRect(-32, -56, 64, 24);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(-30, 96); ctx.lineTo(30, 96); ctx.lineTo(18, -52); ctx.lineTo(-18, -52); ctx.closePath(); outline(ctx);
    rect(ctx, -20, -78, 40, 28, "#ffd166", 4); outline(ctx);
    circle(ctx, 0, -64, 9, "#fff3b0");
    tri(ctx, -26, -78, 26, -78, 0, -104, "#17324a");
    rect(ctx, -9, 58, 18, 38, "#17324a", 8);
    rect(ctx, -7, 8, 14, 18, "#17324a", 6);
  },
  hut(ctx, e) {
    rect(ctx, -44, -6, 88, 62, e.color, 4); outline(ctx);
    tri(ctx, -54, -6, 54, -6, 0, -52, "#8a4b2a"); outline(ctx);
    rect(ctx, -12, 16, 24, 40, "#6d4c33", 3);
    rect(ctx, -36, 8, 18, 18, "#fff3b0", 2); rect(ctx, 20, 8, 18, 18, "#fff3b0", 2);
    line(ctx, -27, 8, -27, 26, INK, 2); line(ctx, 29, 8, 29, 26, INK, 2);
    rect(ctx, 26, -46, 12, 24, "#9c6644", 2);
  },
  house(ctx, e) {
    rect(ctx, -46, -14, 92, 78, e.color, 4); outline(ctx);
    tri(ctx, -56, -14, 56, -14, 0, -62, "#6d4c33"); outline(ctx);
    if (e.variant === 1) { rect(ctx, -38, -58, 76, 10, "#ffffff", 5); }
    rect(ctx, -11, 22, 22, 42, "#5a3d26", 8);
    circle(ctx, 5, 44, 2.6, "#ffd166");
    const lit = e.variant === 1 ? "#31456e" : "#fff3b0";
    rect(ctx, -38, 2, 20, 20, lit, 2); outline(ctx, 2.4);
    rect(ctx, 19, 2, 20, 20, "#fff3b0", 2); outline(ctx, 2.4);
    line(ctx, -28, 2, -28, 22, INK, 2); line(ctx, 29, 2, 29, 22, INK, 2);
    rect(ctx, 28, -52, 13, 26, "#8a6d4b", 2);
  },
  palm(ctx, e) {
    ctx.beginPath(); ctx.moveTo(0, 70); ctx.quadraticCurveTo(10, 10, 4, -34);
    ctx.strokeStyle = "#8a6d4b"; ctx.lineWidth = 11; ctx.lineCap = "round"; ctx.stroke();
    ctx.strokeStyle = e.color; ctx.lineWidth = 7;
    for (const a of [-2.7, -2.0, -1.2, -0.4, 0.25]) {
      ctx.beginPath(); ctx.moveTo(4, -34);
      ctx.quadraticCurveTo(4 + Math.cos(a) * 42, -34 + Math.sin(a) * 42 - 12, 4 + Math.cos(a) * 66, -34 + Math.sin(a) * 66 + 16);
      ctx.stroke();
    }
    circle(ctx, -4, -26, 8, "#6d4c33"); circle(ctx, 12, -24, 7, "#8a6d4b");
  },
  lamp(ctx, e) {
    line(ctx, 0, 62, 0, -34, "#31456e", 6);
    line(ctx, 0, -34, 20, -34, "#31456e", 5);
    circle(ctx, 24, -24, 15, e.color); outline(ctx, 2.6);
    circle(ctx, 24, -24, 24, "rgba(255,209,102,0.22)");
    rect(ctx, -12, 58, 24, 8, "#31456e", 3);
  },
  sailboat(ctx, e) {
    line(ctx, 0, 26, 0, -66, "#6d4c33", 5);
    tri(ctx, 4, -62, 4, 18, 44, 18, e.color); outline(ctx, 2.6);
    tri(ctx, -4, -52, -4, 18, -34, 18, "#ffd9a8"); outline(ctx, 2.6);
    if (e.variant === 1) { ctx.save(); ctx.beginPath(); ctx.moveTo(4, -62); ctx.lineTo(4, 18); ctx.lineTo(44, 18); ctx.closePath(); ctx.clip(); ctx.fillStyle = "#ef6461"; ctx.fillRect(0, -24, 48, 15); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(-48, 26); ctx.lineTo(52, 26); ctx.lineTo(36, 48); ctx.lineTo(-32, 48); ctx.closePath();
    ctx.fillStyle = "#8a4b2a"; ctx.fill(); outline(ctx);
    tri(ctx, 0, -66, 20, -58, 0, -50, "#ef6461");
  },
  boat(ctx, e) {
    ctx.beginPath(); ctx.moveTo(-54, -6); ctx.lineTo(54, -6); ctx.lineTo(38, 30); ctx.lineTo(-36, 30); ctx.closePath();
    ctx.fillStyle = e.color; ctx.fill(); outline(ctx);
    rect(ctx, -54, -16, 108, 12, "#f4ead5", 4); outline(ctx, 2.4);
    rect(ctx, -16, -44, 36, 30, "#ffffff", 4); outline(ctx, 2.6);
    rect(ctx, -8, -38, 12, 12, "#90c2e7", 2); rect(ctx, 8, -38, 9, 12, "#90c2e7", 2);
    line(ctx, 30, -14, 30, -52, "#6d4c33", 4);
    tri(ctx, 30, -52, 50, -44, 30, -36, "#ffd166");
    circle(ctx, -30, 8, 6, "#ffffff"); circle(ctx, 0, 12, 6, "#ffffff"); circle(ctx, 28, 8, 6, "#ffffff");
  },
  buoy(ctx, e) {
    tri(ctx, -22, 26, 22, 26, 0, -34, e.color); outline(ctx);
    rect(ctx, -15, -6, 30, 13, "#ffffff", 3);
    circle(ctx, 0, -42, 9, "#ffd166"); outline(ctx, 2.6);
    ellipse(ctx, 0, 32, 30, 7, "rgba(255,255,255,0.5)");
  },
  fish(ctx, e) {
    ctx.beginPath(); ctx.ellipse(0, 0, 34, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    tri(ctx, -30, 0, -52, -18, -52, 18, e.color); outline(ctx, 2.6);
    tri(ctx, -4, -14, 10, -30, 16, -12, e.color);
    circle(ctx, 18, -4, 3.6, "#17324a");
    ctx.beginPath(); ctx.arc(8, 0, 12, -0.9, 0.9); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    circle(ctx, -12, 2, 3, "rgba(255,255,255,0.65)"); circle(ctx, -20, -5, 2.4, "rgba(255,255,255,0.65)");
  },
  barrel(ctx, e) {
    rect(ctx, -24, -34, 48, 68, e.color, 12); outline(ctx);
    line(ctx, -25, -14, 25, -14, "#5a3d26", 5); line(ctx, -25, 14, 25, 14, "#5a3d26", 5);
    line(ctx, -8, -33, -8, 33, "rgba(90,61,38,0.6)", 3); line(ctx, 9, -33, 9, 33, "rgba(90,61,38,0.6)", 3);
  },
  crate(ctx, e) {
    rect(ctx, -32, -30, 64, 60, e.color, 4); outline(ctx);
    line(ctx, -32, -30, 32, 30, "rgba(90,61,38,0.7)", 4);
    line(ctx, 32, -30, -32, 30, "rgba(90,61,38,0.7)", 4);
    rect(ctx, -32, -30, 64, 60, null, 4); outline(ctx);
  },
  rope(ctx, e) {
    for (const r of [30, 21, 12]) {
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.strokeStyle = e.color; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = "rgba(90,61,38,0.45)"; ctx.lineWidth = 1.8; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(28, 8); ctx.quadraticCurveTo(52, 20, 62, 2);
    ctx.strokeStyle = e.color; ctx.lineWidth = 7; ctx.stroke();
  },
  starfish(ctx, e) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 34 : 15;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    circle(ctx, 0, 0, 4, "#fff3b0");
    for (const [x, y] of [[0, -18], [16, 6], [-16, 6], [9, 16], [-9, 16]]) circle(ctx, x, y, 2.6, "rgba(255,255,255,0.8)");
  },
  star(ctx, e) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 30 : 13;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    circle(ctx, 0, 0, 15, "rgba(255,230,109,0.35)");
  },
  shell(ctx, e) {
    ctx.beginPath(); ctx.arc(0, 14, 32, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    ctx.strokeStyle = "rgba(180,90,120,0.65)"; ctx.lineWidth = 3;
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) line(ctx, 0, 14, Math.sin(a) * 30, 14 - Math.cos(a) * 30, "rgba(180,90,120,0.65)", 3);
    rect(ctx, -34, 12, 68, 9, "#f2a7bb", 4);
  },
  crab(ctx, e) {
    ellipse(ctx, 0, 4, 26, 17, e.color); outline(ctx, 2.6);
    circle(ctx, -34, -14, 13, e.color); outline(ctx, 2.6);
    circle(ctx, 34, -14, 13, e.color); outline(ctx, 2.6);
    tri(ctx, -34, -24, -22, -34, -28, -14, "#fdf6e7");
    tri(ctx, 34, -24, 22, -34, 28, -14, "#fdf6e7");
    line(ctx, -10, -10, -12, -24, INK, 3); line(ctx, 10, -10, 12, -24, INK, 3);
    circle(ctx, -12, -26, 4.6, "#ffffff"); circle(ctx, 12, -26, 4.6, "#ffffff");
    circle(ctx, -12, -26, 2.2, "#17324a"); circle(ctx, 12, -26, 2.2, "#17324a");
    ctx.strokeStyle = e.color; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(s * 22, 8 + i * 6);
      ctx.quadraticCurveTo(s * 40, 12 + i * 7, s * 44, 24 + i * 5); ctx.stroke();
    }
  },
  bunting(ctx, e) {
    const cols = e.variant === 1
      ? ["#2a9d8f", "#ffffff", "#4361ee", "#ffffff", "#2a9d8f", "#ffffff", "#4361ee"]
      : [e.color, "#ffd166", "#2a9d8f", "#ffffff", "#9b5de5", "#ffd166", e.color];
    ctx.beginPath(); ctx.moveTo(-150, -26); ctx.quadraticCurveTo(0, 26, 150, -26);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const x = -126 + i * 42;
      const y = -16 + Math.sin((i / 6) * Math.PI) * 26;
      tri(ctx, x - 16, y, x + 16, y, x, y + 34, cols[i]); outline(ctx, 2);
    }
  },
  clock(ctx, e) {
    rect(ctx, -8, 34, 16, 44, "#6d4c33", 3);
    circle(ctx, 0, 0, 42, e.color); outline(ctx, 4);
    circle(ctx, 0, 0, 34, "#ffffff");
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(ctx, Math.cos(a) * 28, Math.sin(a) * 28, Math.cos(a) * 32, Math.sin(a) * 32, "#17324a", 2.6);
    }
    const hourA = e.variant === 1 ? -0.4 : -2.2;
    const minA = e.variant === 1 ? 2.6 : 0.5;
    line(ctx, 0, 0, Math.cos(hourA) * 18, Math.sin(hourA) * 18, "#17324a", 5);
    line(ctx, 0, 0, Math.cos(minA) * 27, Math.sin(minA) * 27, "#e63946", 3.6);
    circle(ctx, 0, 0, 4, "#17324a");
    tri(ctx, -30, -38, 30, -38, 0, -62, "#8a4b2a");
  },
  tree(ctx, e) {
    rect(ctx, -8, 18, 16, 52, "#6d4c33", 4);
    if (e.variant === 1) {
      tri(ctx, -44, 34, 44, 34, 0, -34, e.color);
      tri(ctx, -36, -8, 36, -8, 0, -66, e.color);
      tri(ctx, -27, -44, 27, -44, 0, -96, e.color);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ellipse(ctx, 0, -88, 15, 7, ctx.fillStyle);
      ellipse(ctx, -20, -30, 17, 6, ctx.fillStyle);
      ellipse(ctx, 22, 6, 18, 6, ctx.fillStyle);
      for (const [x, y, c] of [[-16, -52, "#ef6461"], [14, -36, "#ffd166"], [-8, -8, "#ffd166"], [18, 16, "#ef6461"], [-22, 20, "#aee3f5"]]) circle(ctx, x, y, 5, c);
    } else {
      circle(ctx, 0, -34, 44, e.color);
      circle(ctx, -36, -6, 30, e.color); circle(ctx, 36, -6, 30, e.color);
      circle(ctx, -16, -48, 26, "rgba(255,255,255,0.16)");
      for (const [x, y] of [[-26, -22], [18, -40], [30, -2], [-8, -8], [8, -64]]) circle(ctx, x, y, 5.4, "#ef6461");
    }
  },
  stall(ctx, e) {
    rect(ctx, -56, 6, 112, 52, "#a9744f", 4); outline(ctx);
    line(ctx, -56, 24, 56, 24, "rgba(90,61,38,0.6)", 3);
    line(ctx, -50, 6, -50, -34, "#6d4c33", 6); line(ctx, 50, 6, 50, -34, "#6d4c33", 6);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? e.color : "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-62 + i * 21, -34); ctx.lineTo(-41 + i * 21, -34);
      ctx.lineTo(-36 + i * 21, -58); ctx.lineTo(-57 + i * 21, -58);
      ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(-62, -34); ctx.lineTo(64, -34); ctx.lineTo(58, -58); ctx.lineTo(-56, -58); ctx.closePath(); outline(ctx, 2.6);
    const goods = e.variant === 1
      ? ["#9b5de5", "#4361ee", "#9b5de5", "#4361ee", "#9b5de5"]
      : ["#ef6461", "#ffd166", "#57cc5e", "#f4845f", "#ef6461"];
    goods.forEach((c, i) => { circle(ctx, -40 + i * 20, -2, 9.5, c); circle(ctx, -40 + i * 20, -2, 9.5, null); });
    rect(ctx, -62, 52, 124, 9, "#6d4c33", 4);
  },
  bicycle(ctx, e) {
    ctx.strokeStyle = "#31456e"; ctx.lineWidth = 4.4;
    circle(ctx, -36, 22, 21, null); ctx.stroke();
    circle(ctx, 38, 22, 21, null); ctx.stroke();
    ctx.strokeStyle = e.color; ctx.lineWidth = 5; ctx.lineCap = "round";
    line(ctx, -36, 22, -6, -14, e.color, 5); line(ctx, -6, -14, 30, -12, e.color, 5);
    line(ctx, 30, -12, 38, 22, e.color, 5); line(ctx, -36, 22, 2, 20, e.color, 5);
    line(ctx, 2, 20, -6, -14, e.color, 5); line(ctx, 2, 20, 30, -12, e.color, 5);
    line(ctx, -16, -22, 2, -22, "#31456e", 6);
    line(ctx, 30, -12, 36, -26, "#31456e", 4.4);
    line(ctx, 28, -28, 44, -24, "#31456e", 4.4);
    circle(ctx, 2, 20, 7, "#31456e");
    rect(ctx, 34, -18, 26, 18, "#bc8a5f", 3);
  },
  cat(ctx, e) {
    ellipse(ctx, 0, 14, 30, 19, e.color); outline(ctx, 2.6);
    circle(ctx, 24, -8, 17, e.color); outline(ctx, 2.6);
    tri(ctx, 12, -20, 16, -36, 24, -22, e.color);
    tri(ctx, 28, -22, 38, -34, 40, -16, e.color);
    circle(ctx, 28, -10, 2.8, "#17324a");
    tri(ctx, 38, -4, 44, -1, 38, 2, "#f2a7bb");
    ctx.beginPath(); ctx.moveTo(-28, 10); ctx.quadraticCurveTo(-52, 2, -48, -26);
    ctx.strokeStyle = e.color; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.stroke();
    rect(ctx, -20, 26, 11, 14, e.color, 5); rect(ctx, 12, 26, 11, 14, e.color, 5);
    ctx.strokeStyle = "rgba(23,50,74,0.35)"; ctx.lineWidth = 3;
    for (const x of [-14, -2, 10]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 3, 16); ctx.stroke(); }
  },
  flowerpot(ctx, e) {
    tri(ctx, -24, 2, 24, 2, 17, 40, e.color); outline(ctx, 2.6);
    rect(ctx, -28, -8, 56, 13, e.color, 4); outline(ctx, 2.4);
    ctx.strokeStyle = "#2f7d4f"; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (const x of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(x, -22, x * 1.3, -34); ctx.stroke(); }
    for (const [x, y, c] of [[-22, -38, "#f15bb5"], [0, -46, "#ef6461"], [22, -38, "#ffd166"]]) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        circle(ctx, x + Math.cos(a) * 8, y + Math.sin(a) * 8, 6.4, c);
      }
      circle(ctx, x, y, 4.6, "#fff3b0");
    }
  },
  sign(ctx, e) {
    rect(ctx, -5, -6, 10, 58, "#6d4c33", 3);
    rect(ctx, -42, -40, 84, 38, e.color, 6); outline(ctx);
    line(ctx, -28, -26, 24, -26, "#fdf6e7", 5);
    line(ctx, -28, -14, 12, -14, "#fdf6e7", 5);
    tri(ctx, 42, -30, 58, -21, 42, -12, e.color);
  },
  lantern(ctx, e) {
    line(ctx, 0, -52, 0, -30, INK, 3);
    ellipse(ctx, 0, 0, 27, 34, e.color); outline(ctx, 2.6);
    ctx.strokeStyle = "rgba(160,90,20,0.55)"; ctx.lineWidth = 2.6;
    for (const x of [-16, 0, 16]) { ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(x) + 4, 34, 0, 0, Math.PI * 2); ctx.stroke(); }
    rect(ctx, -13, -38, 26, 9, "#8a4b2a", 3);
    rect(ctx, -13, 30, 26, 9, "#8a4b2a", 3);
    line(ctx, 0, 39, 0, 54, "#e63946", 4);
    circle(ctx, 0, 0, 38, "rgba(255,209,102,0.16)");
  },
  balloon(ctx, e) {
    ellipse(ctx, 0, -16, 27, 34, e.color); outline(ctx, 2.6);
    ellipse(ctx, -10, -30, 8, 14, "rgba(255,255,255,0.45)", -0.4);
    tri(ctx, -6, 18, 6, 18, 0, 28, e.color);
    ctx.beginPath(); ctx.moveTo(0, 28); ctx.quadraticCurveTo(14, 46, -4, 66);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  },
  rainbow(ctx, e) {
    const bands = e.variant === 1
      ? ["#ef6461", "#ffd166", "#57cc5e", "#4361ee"]
      : ["#ef6461", "#f4845f", "#ffd166", "#57cc5e", "#4cc9f0", "#9b5de5"];
    bands.forEach((c, i) => {
      ctx.beginPath(); ctx.arc(0, 60, 150 - i * 15, Math.PI, 0);
      ctx.strokeStyle = c; ctx.lineWidth = 15; ctx.stroke();
    });
    ellipse(ctx, -148, 62, 40, 20, "#ffffff");
    ellipse(ctx, 148, 62, 40, 20, "#ffffff");
  },
  fountain(ctx, e) {
    ellipse(ctx, 0, 44, 74, 20, "#7fb8d8"); outline(ctx, 2.6);
    ellipse(ctx, 0, 40, 62, 14, "#bfe6f2");
    rect(ctx, -10, -6, 20, 48, "#9db8cc", 4); outline(ctx, 2.4);
    ellipse(ctx, 0, -8, 36, 11, "#7fb8d8"); outline(ctx, 2.4);
    circle(ctx, 0, -34, 10, "#9db8cc"); outline(ctx, 2.4);
    ctx.strokeStyle = "rgba(90,170,220,0.85)"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
    const jets = e.variant === 1 ? [-64, -30, 30, 64] : [-52, -18, 18, 52];
    for (const dx of jets) {
      ctx.beginPath(); ctx.moveTo(0, -40);
      ctx.quadraticCurveTo(dx * 0.6, -66, dx, 34); ctx.stroke();
    }
    if (e.variant !== 1) { ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, -74); ctx.stroke(); }
    for (const dx of jets) circle(ctx, dx, 36, 3.4, "#dff6ff");
  },
  bench(ctx, e) {
    rect(ctx, -52, -26, 104, 11, e.color, 5);
    rect(ctx, -52, -8, 104, 11, e.color, 5);
    rect(ctx, -56, 14, 112, 12, e.color, 5); outline(ctx, 2.2);
    line(ctx, -44, 26, -44, 48, "#31456e", 6); line(ctx, 44, 26, 44, 48, "#31456e", 6);
    line(ctx, -44, -26, -44, 14, "#31456e", 5); line(ctx, 44, -26, 44, 14, "#31456e", 5);
  },
  umbrella(ctx, e) {
    ctx.beginPath(); ctx.arc(0, 6, 58, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.quadraticCurveTo(20, -20, 20, 6); ctx.lineTo(-20, 6);
    ctx.quadraticCurveTo(-20, -20, 0, -52); ctx.fill();
    line(ctx, 0, -52, 0, -64, INK, 4);
    line(ctx, 0, 6, 0, 58, "#6d4c33", 5);
    ctx.beginPath(); ctx.arc(9, 58, 9, Math.PI, 0, true);
    ctx.strokeStyle = "#6d4c33"; ctx.lineWidth = 5; ctx.stroke();
  },
  mushroom(ctx, e) {
    rect(ctx, -13, -2, 26, 40, "#fdf6e7", 9); outline(ctx, 2.4);
    ctx.beginPath(); ctx.arc(0, 0, 42, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    for (const [x, y, r] of [[-22, -18, 7], [4, -30, 8], [24, -14, 6], [-4, -12, 5]]) circle(ctx, x, y, r, "#ffffff");
    ellipse(ctx, 0, 42, 34, 7, "rgba(47,125,79,0.4)");
  },
  frog(ctx, e) {
    ellipse(ctx, 0, 12, 32, 22, e.color); outline(ctx, 2.6);
    circle(ctx, -16, -12, 11, e.color); outline(ctx, 2.4);
    circle(ctx, 16, -12, 11, e.color); outline(ctx, 2.4);
    circle(ctx, -16, -13, 5.6, "#ffffff"); circle(ctx, 16, -13, 5.6, "#ffffff");
    circle(ctx, -15, -13, 2.8, "#17324a"); circle(ctx, 17, -13, 2.8, "#17324a");
    ctx.beginPath(); ctx.arc(0, 8, 17, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = "#1e5c2e"; ctx.lineWidth = 3.4; ctx.stroke();
    circle(ctx, -24, 8, 5, "rgba(242,167,187,0.8)"); circle(ctx, 24, 8, 5, "rgba(242,167,187,0.8)");
    ellipse(ctx, -34, 30, 15, 7, e.color); ellipse(ctx, 34, 30, 15, 7, e.color);
  },
  butterfly(ctx, e) {
    ellipse(ctx, -20, -12, 21, 14, e.color, -0.6); outline(ctx, 2.2);
    ellipse(ctx, 20, -12, 21, 14, e.color, 0.6); outline(ctx, 2.2);
    ellipse(ctx, -17, 13, 16, 11, e.color, 0.5);
    ellipse(ctx, 17, 13, 16, 11, e.color, -0.5);
    circle(ctx, -22, -14, 5, "#ffffff"); circle(ctx, 22, -14, 5, "#ffffff");
    ellipse(ctx, 0, 0, 6, 24, "#31456e");
    circle(ctx, 0, -26, 7, "#31456e");
    ctx.strokeStyle = "#31456e"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-3, -30); ctx.quadraticCurveTo(-16, -46, -24, -44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, -30); ctx.quadraticCurveTo(16, -46, 24, -44); ctx.stroke();
  },
  owl(ctx, e) {
    ellipse(ctx, 0, 6, 28, 36, e.color); outline(ctx, 2.6);
    tri(ctx, -24, -24, -12, -44, -4, -26, e.color);
    tri(ctx, 24, -24, 12, -44, 4, -26, e.color);
    circle(ctx, -12, -12, 11, "#ffffff"); circle(ctx, 12, -12, 11, "#ffffff");
    const look = 3; // mirroring the twin owl flips its gaze
    circle(ctx, -12 + look, -12, 5, "#17324a"); circle(ctx, 12 + look, -12, 5, "#17324a");
    tri(ctx, -5, -2, 5, -2, 0, 6, "#f59e0b");
    ellipse(ctx, 0, 22, 17, 19, "rgba(255,246,220,0.85)");
    ctx.strokeStyle = "rgba(90,61,38,0.6)"; ctx.lineWidth = 2.6;
    for (const y of [14, 24, 34]) { ctx.beginPath(); ctx.arc(0, y - 6, 11, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
    line(ctx, -26, 46, 26, 46, "#6d4c33", 6);
  },
  tulips(ctx, e) {
    ctx.strokeStyle = "#2f7d4f"; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (const x of [-30, -10, 12, 32]) {
      ctx.beginPath(); ctx.moveTo(x, 40); ctx.quadraticCurveTo(x + 4, 8, x, -16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, 22); ctx.quadraticCurveTo(x - 16, 14, x - 18, -2);
      ctx.strokeStyle = "#57a773"; ctx.stroke(); ctx.strokeStyle = "#2f7d4f";
    }
    for (const x of [-30, -10, 12, 32]) {
      ctx.beginPath();
      ctx.moveTo(x - 10, -34); ctx.quadraticCurveTo(x - 10, -12, x, -8);
      ctx.quadraticCurveTo(x + 10, -12, x + 10, -34);
      ctx.lineTo(x + 4, -26); ctx.lineTo(x, -36); ctx.lineTo(x - 4, -26);
      ctx.closePath(); ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.2);
    }
  },
  snail(ctx, e) {
    ellipse(ctx, 4, 18, 38, 13, "#f7d9b0"); outline(ctx, 2.4);
    circle(ctx, 38, 4, 13, "#f7d9b0"); outline(ctx, 2.4);
    line(ctx, 34, -6, 28, -24, INK, 3); line(ctx, 44, -6, 46, -26, INK, 3);
    circle(ctx, 28, -26, 4.4, "#17324a"); circle(ctx, 46, -28, 4.4, "#17324a");
    circle(ctx, -12, -8, 30, e.color); outline(ctx, 2.6);
    ctx.beginPath(); ctx.arc(-12, -8, 20, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(140,70,40,0.65)"; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(-12, -8, 10, 0, Math.PI * 2); ctx.stroke();
    circle(ctx, 40, 2, 2.6, "#17324a");
  },
  planet(ctx, e) {
    circle(ctx, 0, 0, 34, e.color); outline(ctx, 2.6);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "rgba(200,120,40,0.5)";
    ctx.fillRect(-36, -18, 72, 11); ctx.fillRect(-36, 4, 72, 9); ctx.fillRect(-36, 20, 72, 8);
    ctx.restore();
    ctx.save(); ctx.rotate(e.variant === 1 ? -0.55 : -0.22);
    ctx.beginPath(); ctx.ellipse(0, 4, 58, 15, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "#f7cad9"; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 4, 58, 15, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.strokeStyle = "rgba(23,50,74,0.35)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  },
  comet(ctx, e) {
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(16, 8);
      ctx.quadraticCurveTo(-30 - i * 8, -6 - i * 9, -78 - i * 10, -30 - i * 12);
      ctx.strokeStyle = `rgba(174,227,245,${0.75 - i * 0.16})`;
      ctx.lineWidth = 7 - i; ctx.lineCap = "round"; ctx.stroke();
    }
    circle(ctx, 22, 12, 17, "#eaf7ff"); outline(ctx, 2.4);
    circle(ctx, 16, 6, 5, "rgba(140,190,220,0.7)");
  },
  dome(ctx, e) {
    rect(ctx, -78, 6, 156, 66, "#8fa8c4", 5); outline(ctx);
    ctx.beginPath(); ctx.arc(0, 8, 72, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.color; ctx.fill(); outline(ctx);
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 8, 72, Math.PI, 0); ctx.closePath(); ctx.clip();
    ctx.fillStyle = "#31456e";
    if (e.variant === 1) ctx.fillRect(18, -70, 30, 80); else ctx.fillRect(-48, -70, 30, 80);
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, 8, 72, Math.PI, 0); outline(ctx);
    rect(ctx, -14, 30, 28, 42, "#31456e", 10);
    circle(ctx, 8, 52, 3, "#ffd166");
    rect(ctx, -62, 28, 22, 22, "#fff3b0", 3); rect(ctx, 42, 28, 22, 22, "#fff3b0", 3);
    line(ctx, -51, 28, -51, 50, INK, 2.4); line(ctx, 53, 28, 53, 50, INK, 2.4);
  },
  telescope(ctx, e) {
    ctx.save(); ctx.rotate(-0.62);
    rect(ctx, -52, -13, 104, 26, e.color, 12); outline(ctx, 2.6);
    rect(ctx, 38, -16, 20, 32, "#31456e", 6);
    rect(ctx, -64, -8, 14, 16, "#31456e", 4);
    rect(ctx, -18, -16, 12, 32, "rgba(255,255,255,0.5)", 4);
    ctx.restore();
    line(ctx, 0, 6, -30, 58, "#6d4c33", 6);
    line(ctx, 0, 6, 30, 58, "#6d4c33", 6);
    line(ctx, 0, 6, 0, 58, "#8a6d4b", 5);
    circle(ctx, 0, 4, 8, "#31456e");
  },
  rocket(ctx, e) {
    ctx.beginPath();
    ctx.moveTo(0, -58); ctx.quadraticCurveTo(24, -26, 22, 22);
    ctx.lineTo(-22, 22); ctx.quadraticCurveTo(-24, -26, 0, -58);
    ctx.closePath(); ctx.fillStyle = "#f4f6fb"; ctx.fill(); outline(ctx, 2.6);
    tri(ctx, 0, -58, 15, -34, -15, -34, e.color);
    circle(ctx, 0, -8, 11, "#90c2e7"); outline(ctx, 2.6);
    tri(ctx, -22, 6, -42, 38, -20, 30, e.color);
    tri(ctx, 22, 6, 42, 38, 20, 30, e.color);
    tri(ctx, -11, 24, 11, 24, 0, 58, "#f59e0b");
    tri(ctx, -6, 24, 6, 24, 0, 44, "#ffd166");
  },
  ferris(ctx, e) {
    line(ctx, 0, 0, -52, 104, "#31456e", 7);
    line(ctx, 0, 0, 52, 104, "#31456e", 7);
    ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.strokeStyle = e.color; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(239,100,97,0.55)"; ctx.lineWidth = 3.4; ctx.stroke();
    const cabins = ["#ffd166", "#2a9d8f", "#4361ee", "#f15bb5", "#57cc5e", "#f4845f", "#9b5de5", "#4cc9f0"];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 82, y = Math.sin(a) * 82;
      line(ctx, 0, 0, x, y, "rgba(49,69,110,0.6)", 3);
      const c = e.variant === 1 && i === 2 ? "#17324a" : cabins[i];
      rect(ctx, x - 13, y - 2, 26, 22, c, 6); outline(ctx, 2.2);
      tri(ctx, x - 15, y - 2, x + 15, y - 2, x, y - 15, c);
    }
    circle(ctx, 0, 0, 11, "#ffd166"); outline(ctx, 2.6);
  },
  snowman(ctx, e) {
    circle(ctx, 0, 34, 34, "#ffffff"); outline(ctx, 2.6);
    circle(ctx, 0, -16, 25, "#ffffff"); outline(ctx, 2.6);
    circle(ctx, -8, -22, 3.2, "#17324a"); circle(ctx, 8, -22, 3.2, "#17324a");
    tri(ctx, 0, -16, 26, -11, 0, -8, "#f4845f");
    ctx.beginPath(); ctx.arc(0, -10, 11, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = "#17324a"; ctx.lineWidth = 2.6; ctx.stroke();
    rect(ctx, -26, -2, 52, 12, "#e63946", 6);
    if (e.variant !== 1) { rect(ctx, 12, 8, 13, 30, "#e63946", 5); line(ctx, 12, 20, 25, 20, "#ffd166", 4); }
    circle(ctx, 0, 26, 3.6, "#17324a"); circle(ctx, 0, 42, 3.6, "#17324a");
    ctx.strokeStyle = "#6d4c33"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-28, 22); ctx.lineTo(-56, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, 22); ctx.lineTo(54, 2); ctx.stroke();
    rect(ctx, -18, -52, 36, 8, "#31456e", 3);
    rect(ctx, -13, -76, 26, 26, "#31456e", 3);
    rect(ctx, -13, -58, 26, 7, "#e63946", 2);
  },
  gift(ctx, e) {
    rect(ctx, -28, -16, 56, 48, e.color, 4); outline(ctx, 2.6);
    rect(ctx, -33, -30, 66, 16, e.color, 4); outline(ctx, 2.6);
    rect(ctx, -6, -30, 12, 62, "#ffd166", 2);
    ellipse(ctx, -13, -40, 13, 8, "#ffd166", -0.5);
    ellipse(ctx, 13, -40, 13, 8, "#ffd166", 0.5);
    circle(ctx, 0, -38, 6, "#f59e0b");
  },
  sled(ctx, e) {
    ctx.strokeStyle = "#8a6d4b"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-52, 30); ctx.lineTo(38, 30);
    ctx.quadraticCurveTo(58, 28, 56, 6); ctx.stroke();
    rect(ctx, -46, 8, 92, 11, e.color, 5); outline(ctx, 2.2);
    rect(ctx, -46, -6, 70, 10, e.color, 5);
    line(ctx, -36, 19, -36, 30, "#6d4c33", 5);
    line(ctx, 28, 19, 28, 30, "#6d4c33", 5);
    rect(ctx, -30, -30, 34, 24, "#2a9d8f", 5);
    line(ctx, -13, -30, -13, -6, "#ffd166", 5);
  },
  turtle(ctx, e) {
    ellipse(ctx, -6, 2, 46, 30, e.color); outline(ctx, 2.6);
    ctx.beginPath(); ctx.ellipse(-6, -2, 36, 23, 0, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = "#2f7d4f"; ctx.fill(); outline(ctx, 2.4);
    ctx.strokeStyle = "rgba(220,255,220,0.75)"; ctx.lineWidth = 3;
    const spots = e.variant === 1 ? [[-26, -14], [2, -20], [16, -8]] : [[-24, -10], [-2, -18], [18, -12], [0, -4]];
    for (const [x, y] of spots) { ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke(); }
    circle(ctx, 48, -4, 15, e.color); outline(ctx, 2.4);
    circle(ctx, 52, -8, 3, "#17324a");
    ctx.beginPath(); ctx.arc(50, 2, 7, 0.1 * Math.PI, 0.7 * Math.PI);
    ctx.strokeStyle = "#1e5c2e"; ctx.lineWidth = 2.6; ctx.stroke();
    ellipse(ctx, -34, 30, 16, 8, e.color, 0.5);
    ellipse(ctx, 28, 30, 16, 8, e.color, -0.5);
    ellipse(ctx, -44, -16, 14, 7, e.color, -0.6);
  },
  jellyfish(ctx, e) {
    ctx.beginPath(); ctx.arc(0, 0, 34, Math.PI, 0);
    ctx.quadraticCurveTo(20, 14, 0, 10); ctx.quadraticCurveTo(-20, 14, -34, 0);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.4);
    circle(ctx, -12, -16, 6, "rgba(255,255,255,0.55)");
    circle(ctx, 12, -22, 4.4, "rgba(255,255,255,0.5)");
    ctx.strokeStyle = e.color; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (const x of [-24, -8, 8, 24]) {
      ctx.beginPath(); ctx.moveTo(x, 10);
      ctx.quadraticCurveTo(x - 9, 32, x + 4, 52);
      ctx.quadraticCurveTo(x + 12, 66, x, 80); ctx.stroke();
    }
    circle(ctx, -9, -6, 3, "#7a4a6d"); circle(ctx, 9, -6, 3, "#7a4a6d");
  },
  octopus(ctx, e) {
    ctx.beginPath(); ctx.arc(0, -6, 38, Math.PI, 0);
    ctx.quadraticCurveTo(38, 26, 24, 30); ctx.lineTo(-24, 30);
    ctx.quadraticCurveTo(-38, 26, -38, -6);
    ctx.closePath(); ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    ctx.strokeStyle = e.color; ctx.lineWidth = 11; ctx.lineCap = "round";
    for (const x of [-30, -10, 10, 30]) {
      ctx.beginPath(); ctx.moveTo(x, 28);
      ctx.quadraticCurveTo(x + (x < 0 ? -12 : 12), 50, x, 64); ctx.stroke();
    }
    circle(ctx, -14, -10, 9, "#ffffff"); circle(ctx, 14, -10, 9, "#ffffff");
    circle(ctx, -13, -9, 4.4, "#17324a"); circle(ctx, 15, -9, 4.4, "#17324a");
    ctx.beginPath(); ctx.arc(0, 6, 10, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = "#4a2a6d"; ctx.lineWidth = 3.2; ctx.stroke();
    circle(ctx, -26, 4, 6, "rgba(242,167,187,0.85)"); circle(ctx, 26, 4, 6, "rgba(242,167,187,0.85)");
    for (const [x, y] of [[-18, -32], [8, -40], [22, -24]]) circle(ctx, x, y, 4.4, "rgba(255,255,255,0.5)");
    if (e.variant === 1) {
      ctx.save(); ctx.translate(46, 34); ctx.rotate(0.25);
      rect(ctx, -20, -13, 40, 26, "#fdf6e7", 3); outline(ctx, 2.2);
      tri(ctx, -20, -13, 20, -13, 0, 4, "#f2e3c2");
      circle(ctx, 0, 2, 5, "#e63946");
      ctx.restore();
    }
  },
  coral(ctx, e) {
    ctx.strokeStyle = e.color; ctx.lineCap = "round";
    const branch = (x, y, len, ang, w, depth) => {
      if (depth === 0 || len < 8) { circle(ctx, x, y, w * 0.75, e.color); return; }
      const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
      line(ctx, x, y, nx, ny, e.color, w);
      branch(nx, ny, len * 0.72, ang - 0.5, w * 0.72, depth - 1);
      branch(nx, ny, len * 0.72, ang + 0.42, w * 0.72, depth - 1);
    };
    branch(0, 48, 44, -Math.PI / 2, 15, 4);
    branch(-26, 48, 30, -Math.PI / 2 - 0.4, 11, 3);
    branch(27, 48, 32, -Math.PI / 2 + 0.38, 11, 3);
    ellipse(ctx, 0, 52, 44, 9, "rgba(200,170,110,0.8)");
  },
  seaweed(ctx, e) {
    ctx.lineCap = "round";
    for (const [x, h, w] of [[-22, 84, 11], [0, 108, 13], [22, 76, 10]]) {
      ctx.beginPath(); ctx.moveTo(x, 52);
      ctx.bezierCurveTo(x - 18, 52 - h * 0.35, x + 18, 52 - h * 0.65, x - 4, 52 - h);
      ctx.strokeStyle = e.color; ctx.lineWidth = w; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, 52);
      ctx.bezierCurveTo(x - 18, 52 - h * 0.35, x + 18, 52 - h * 0.65, x - 4, 52 - h);
      ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 3; ctx.stroke();
    }
    circle(ctx, -12, -6, 4, "rgba(230,250,255,0.8)");
    circle(ctx, 16, -34, 3.2, "rgba(230,250,255,0.8)");
  },
  treasure(ctx, e) {
    rect(ctx, -46, -2, 92, 44, "#8a4b2a", 5); outline(ctx);
    if (e.variant === 1) {
      ctx.save(); ctx.translate(-46, -2); ctx.rotate(-0.85);
      rect(ctx, 0, -34, 92, 34, "#a05a33", 14); outline(ctx, 2.4);
      ctx.restore();
      for (const [x, y] of [[-28, -14], [-6, -22], [18, -16], [34, -8], [4, -8]]) circle(ctx, x, y, 10, "#ffd166");
      circle(ctx, -16, -26, 6, "#ef6461"); circle(ctx, 24, -26, 6, "#4cc9f0");
    } else {
      ctx.beginPath(); ctx.arc(0, -2, 46, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = "#a05a33"; ctx.fill(); outline(ctx);
      rect(ctx, -8, -46, 16, 88, "#c9a227", 3);
    }
    rect(ctx, -46, 12, 92, 9, "#c9a227", 3);
    rect(ctx, -11, -8, 22, 26, "#ffd166", 5); outline(ctx, 2.4);
    circle(ctx, 0, 2, 4.4, "#7c4a03");
    line(ctx, 0, 2, 0, 11, "#7c4a03", 4);
  },
  anchor(ctx, e) {
    ctx.strokeStyle = e.color; ctx.lineCap = "round";
    circle(ctx, 0, -40, 13, null); ctx.lineWidth = 7; ctx.stroke();
    line(ctx, 0, -27, 0, 42, e.color, 9);
    line(ctx, -28, -14, 28, -14, e.color, 8);
    ctx.beginPath(); ctx.arc(0, 2, 44, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = 9; ctx.stroke();
    tri(ctx, -46, 16, -30, 34, -52, 38, e.color);
    tri(ctx, 46, 16, 30, 34, 52, 38, e.color);
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.quadraticCurveTo(34, -44, 40, -18);
    ctx.strokeStyle = "#d9ae6a"; ctx.lineWidth = 4.4; ctx.stroke();
  },
  seahorse(ctx, e) {
    ctx.strokeStyle = e.color; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(14, -38);
    ctx.quadraticCurveTo(-22, -30, -18, 4);
    ctx.quadraticCurveTo(-15, 34, 12, 40);
    ctx.quadraticCurveTo(36, 44, 32, 24);
    ctx.strokeStyle = e.color; ctx.lineWidth = 21; ctx.stroke();
    tri(ctx, 12, -44, 40, -34, 14, -26, e.color);
    circle(ctx, 16, -38, 4, "#17324a");
    tri(ctx, -16, -18, -40, -6, -18, 4, "#f4845f");
    ctx.strokeStyle = "rgba(160,100,20,0.6)"; ctx.lineWidth = 3.4;
    for (const y of [-16, 0, 16]) { ctx.beginPath(); ctx.arc(-8, y, 13, -0.7, 0.9); ctx.stroke(); }
    circle(ctx, 34, -50, 3.6, "rgba(230,250,255,0.9)");
    circle(ctx, 44, -62, 2.8, "rgba(230,250,255,0.9)");
  },
  mailbox(ctx, e) {
    rect(ctx, -6, 14, 12, 44, "#6d4c33", 3);
    ctx.beginPath();
    ctx.moveTo(-38, 16); ctx.lineTo(-38, -14);
    ctx.arc(0, -14, 38, Math.PI, 0);
    ctx.lineTo(38, 16); ctx.closePath();
    ctx.fillStyle = e.color; ctx.fill(); outline(ctx, 2.6);
    rect(ctx, -38, 8, 76, 10, "rgba(0,0,0,0.18)", 3);
    circle(ctx, 24, -8, 6, "#ffd166");
    line(ctx, 38, -20, 38, -46, "#31456e", 5);
    rect(ctx, 38, -50, 22, 14, "#ffd166", 3);
    ctx.save(); ctx.translate(-14, -34); ctx.rotate(-0.18);
    rect(ctx, -19, -12, 38, 24, "#fdf6e7", 3); outline(ctx, 2.2);
    tri(ctx, -19, -12, 19, -12, 0, 3, "#f2e3c2");
    ctx.restore();
  },
  bubbles(ctx, e) {
    for (const [x, y, r] of [[-16, 22, 13], [12, 8, 17], [-4, -22, 11], [24, -30, 8], [-26, -8, 8]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(223,246,255,0.35)"; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.4; ctx.stroke();
      circle(ctx, x - r * 0.35, y - r * 0.35, r * 0.22, "rgba(255,255,255,0.95)");
    }
  },
};

// ---- whole-panel drawing -------------------------------------------------

function drawElement(ctx, element) {
  const painter = PAINTERS[element.kind];
  if (!painter) return;
  ctx.save();
  ctx.translate(element.x, element.y);
  ctx.scale(element.flipped ? -element.s : element.s, element.s);
  painter(ctx, element);
  ctx.restore();
}

function foundRing(ctx, x, y, r, t, fresh) {
  const pulse = fresh ? 1 + Math.sin(t / 160) * 0.07 : 1;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = "#ef6461"; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, (r - 7) * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 3; ctx.stroke();
  const bx = x + r * 0.72, by = y - r * 0.72;
  circle(ctx, bx, by, 15, "#2f9e44");
  ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 7, by + 0.5); ctx.lineTo(bx - 2, by + 6); ctx.lineTo(bx + 8, by - 6);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
  ctx.restore();
}

function hintRing(ctx, mark, t) {
  const age = Math.max(0, t - mark.at);
  const shrink = Math.max(0.55, 1 - age / 5200);
  const r = mark.r * shrink;
  ctx.save();
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -t / 40;
  ctx.beginPath(); ctx.arc(mark.x, mark.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#f2b544"; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(mark.x, mark.y, r + 9, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

function wrongMark(ctx, mark, t) {
  const age = t - mark.at;
  const alpha = Math.max(0, 1 - age / 1600);
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "#e63946"; ctx.lineWidth = 7; ctx.lineCap = "round";
  const s = 17 + Math.min(8, age / 60);
  line(ctx, mark.x - s, mark.y - s, mark.x + s, mark.y + s, "#e63946", 7);
  line(ctx, mark.x + s, mark.y - s, mark.x - s, mark.y + s, "#e63946", 7);
  ctx.beginPath(); ctx.arc(mark.x, mark.y, s + 13, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(230,57,70,0.55)"; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.restore();
}

function crosshair(ctx, point) {
  ctx.save();
  ctx.strokeStyle = "#17324a"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(point.x, point.y, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(point.x, point.y, 25, 0, Math.PI * 2); ctx.stroke();
  line(ctx, point.x - 32, point.y, point.x - 12, point.y, "#17324a", 3.4);
  line(ctx, point.x + 12, point.y, point.x + 32, point.y, "#17324a", 3.4);
  line(ctx, point.x, point.y - 32, point.x, point.y - 12, "#17324a", 3.4);
  line(ctx, point.x, point.y + 12, point.x, point.y + 32, "#17324a", 3.4);
  ctx.restore();
}

// state: { found:Set, hintMark, wrongMarks, lastFind, reveal, crosshair }
export function drawPanel(ctx, scene, side, state, t = 0) {
  ctx.clearRect(0, 0, STAGE.w, STAGE.h);
  BACKDROPS[scene.theme](ctx, t);
  const ordered = [...scene.elements].sort((a, b) => a.y - b.y);
  for (const element of ordered) {
    const shown = side === "B" ? twinElement(scene, element) : element;
    if (shown) drawElement(ctx, shown);
  }
  if (state.reveal) {
    for (const d of scene.differences) {
      if (state.found.has(d.id)) continue;
      const p = differencePoint(scene, d);
      ctx.save();
      ctx.setLineDash([9, 8]);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.strokeStyle = "#0e7c86"; ctx.lineWidth = 5; ctx.stroke();
      ctx.restore();
    }
  }
  for (const d of scene.differences) {
    if (!state.found.has(d.id)) continue;
    const p = differencePoint(scene, d);
    const fresh = state.lastFind && state.lastFind.id === d.id && t - state.lastFind.at < 1800;
    foundRing(ctx, p.x, p.y, Math.max(34, p.r - 6), t, fresh);
  }
  if (state.hintMark && t - state.hintMark.at < 6000) hintRing(ctx, state.hintMark, t);
  for (const mark of state.wrongMarks || []) {
    if (mark.panel === side) wrongMark(ctx, mark, t);
  }
  if (state.crosshair && state.crosshair.panel === side) crosshair(ctx, state.crosshair);
  if (state.dimmed) {
    ctx.fillStyle = "rgba(18,38,56,0.45)";
    ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  }
}
