// players.js — moving the twenty-two: velocity, facing, soft body separation
// so players never overlap, and the tackle — the one moment possession changes
// hands without a kick. Tackles are a gamble: win it and the ball spills free,
// miss and you are on the floor while play runs past you.

import { BASE_SPEED, PLAYER_R, PITCH, PITCH_R, PITCH_B } from './config.js';
import { speedFactor } from './stamina.js';

export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
export function angTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

// A player's top speed right now: pace rating, stamina, and whether he sprints.
export function speedOf(p, sprint = false) {
  const base = BASE_SPEED * (0.72 + p.pace * 0.056) * speedFactor(p);
  return sprint ? base * 1.42 : base;
}

// Run in a direction at a speed for this frame.
export function runDir(p, dx, dy, speed, dt) {
  const len = Math.hypot(dx, dy);
  if (len < 0.001) { p.vx = 0; p.vy = 0; return; }
  p.vx = (dx / len) * speed;
  p.vy = (dy / len) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.face = Math.atan2(dy, dx);
}

// Move toward a point, easing off as he arrives so players settle, not jitter.
export function moveToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 3) { p.vx = 0; p.vy = 0; return true; }
  const s = speed * Math.min(1, d / 26);
  runDir(p, tx - p.x, ty - p.y, s, dt);
  return false;
}

export function integrate(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
}

export function clampToPitch(p) {
  p.x = Math.max(PITCH.x + 6, Math.min(PITCH_R - 6, p.x));
  p.y = Math.max(PITCH.y + 6, Math.min(PITCH_B - 6, p.y));
}

// Soft separation across both teams: overlapping players push each other out.
export function separate(players, dt) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = ((min - d) / 2) * Math.min(1, dt * 10);
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
      }
    }
  }
}

// A tackle on the carrier. Returns 'won' | 'missed' | null (out of range).
// Winning spills the ball loose a step ahead of the tackler; the victim is
// stunned briefly. Missing leaves the tackler stunned instead.
export function tackleAttempt(match, tackler, carrier) {
  if (!carrier || tackler.stun > 0) return null;
  if (dist(tackler.x, tackler.y, carrier.x, carrier.y) > PLAYER_R * 2 + 9) return null;
  const ball = match.ball;
  const freshLegs = tackler.stamina / 100;
  const chance = 0.46 + freshLegs * 0.22 - carrier.pace * 0.012;
  if (Math.random() < chance) {
    ball.owner = null;
    carrier.hasBall = false;
    carrier.stun = 0.8;
    const a = angTo(tackler.x, tackler.y, carrier.x, carrier.y);
    ball.x = carrier.x + Math.cos(a) * 16;
    ball.y = carrier.y + Math.sin(a) * 16;
    ball.vx = Math.cos(a) * 60; ball.vy = Math.sin(a) * 60;
    ball.passTo = null; ball.shotBy = null;
    match.events.push({ type: 'tackle', team: tackler.club, player: tackler });
    return 'won';
  }
  tackler.stun = 0.55;
  return 'missed';
}

// The closest player of a team to a point (optionally skipping the keeper).
export function nearestOf(players, x, y, skipKeeper = false) {
  let best = null, bd = Infinity;
  for (const p of players) {
    if (skipKeeper && p.isKeeper) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
