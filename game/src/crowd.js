// crowd.js — the stands. Four banks of spectators ring the pitch, each a
// pre-seeded dot with its own colour and bounce phase. Most of the time they
// sway gently; when the ball crosses the line they erupt — dots leap, arms of
// colour ripple outward from the goal, and confetti falls over the pitch.
// The crowd is drawn under everything else and costs no per-frame allocation.

import { VIEW_W, VIEW_H, HUD_H, PITCH, PITCH_R, PITCH_B } from './config.js';

const COLOURS = ['#e8e3d5', '#c94f42', '#3e6fb0', '#e0a83c', '#7fae5f', '#8a6fc9', '#d97b29', '#4db0a6'];
let dots = [];
let confetti = [];
let eruption = 0; // seconds of celebration left
let eruptionX = 0;

function seedRand(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

export function buildCrowd() {
  const rnd = seedRand(20261208);
  dots = [];
  const band = (x0, y0, x1, y1) => {
    for (let x = x0; x < x1; x += 11) {
      for (let y = y0; y < y1; y += 11) {
        dots.push({
          x: x + rnd() * 5, y: y + rnd() * 5,
          c: COLOURS[Math.floor(rnd() * COLOURS.length)],
          ph: rnd() * Math.PI * 2, sp: 0.6 + rnd() * 0.9,
        });
      }
    }
  };
  band(6, HUD_H + 4, VIEW_W - 6, PITCH.y - 8); // north stand
  band(6, PITCH_B + 8, VIEW_W - 6, VIEW_H - 6); // south stand
  band(6, PITCH.y, PITCH.x - 8, PITCH_B); // west stand
  band(PITCH_R + 8, PITCH.y, VIEW_W - 6, PITCH_B); // east stand
  confetti = [];
  eruption = 0;
}

// The ball crossed the line at goalX: the stands go up.
export function erupt(goalX) {
  eruption = 2.6;
  eruptionX = goalX;
  const rnd = seedRand(Date.now() % 100000);
  confetti = [];
  for (let i = 0; i < 130; i++) {
    confetti.push({
      x: goalX + (rnd() - 0.5) * 320, y: PITCH.y + rnd() * 60,
      vx: (rnd() - 0.5) * 40, vy: 30 + rnd() * 60,
      c: COLOURS[Math.floor(rnd() * COLOURS.length)], rot: rnd() * Math.PI,
    });
  }
}

export function updateCrowd(dt) {
  if (eruption > 0) eruption -= dt;
  for (const f of confetti) {
    f.x += f.vx * dt; f.y += f.vy * dt; f.rot += dt * 3;
    if (f.y > PITCH_B) f.vy = 0, f.y = PITCH_B;
  }
}

export function drawCrowd(ctx, t) {
  ctx.fillStyle = '#101418';
  ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
  const wild = eruption > 0;
  for (const d of dots) {
    const nearGoal = wild && Math.abs(d.x - eruptionX) < 300;
    const amp = nearGoal ? 5.2 : 1.4;
    const y = d.y + Math.sin(t * (nearGoal ? 9 : 2.2) * d.sp + d.ph) * amp;
    ctx.fillStyle = d.c;
    ctx.fillRect(d.x, y, 4.6, 4.6);
  }
  for (const f of confetti) {
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    ctx.fillStyle = f.c;
    ctx.fillRect(-3, -2, 6, 4);
    ctx.restore();
  }
}
