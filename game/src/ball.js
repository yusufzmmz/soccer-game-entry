// ball.js — the ball: position, velocity, and `lift` (0 on the grass, up to 1
// at the top of a chipped shot's arc). Lift is what makes a shot rise on
// screen: render.js draws the ball bigger and floats its shadow away as lift
// grows. A carrier dribbles the ball just ahead of his boots.

import { BALL_FRICTION, BALL_FRICTION_AIR, BALL_R, PITCH, PITCH_R, PITCH_B } from './config.js';

export function makeBall() {
  return { x: 0, y: 0, vx: 0, vy: 0, lift: 0, liftV: 0, owner: null, lastTouch: null, spin: 0 };
}

export function placeBall(ball, x, y) {
  ball.x = x; ball.y = y;
  ball.vx = 0; ball.vy = 0; ball.lift = 0; ball.liftV = 0; ball.owner = null;
}

// Strike the ball from its current spot. liftV > 0 lofts it.
export function strikeBall(ball, vx, vy, liftV = 0) {
  ball.vx = vx; ball.vy = vy;
  ball.liftV = liftV;
  ball.owner = null;
  ball.spin = Math.atan2(vy, vx);
}

// Give the ball to a carrier: it sits a step ahead of him, moving with him.
export function dribble(ball, carrier, dt) {
  const tx = carrier.x + Math.cos(carrier.face) * (BALL_R + 12);
  const ty = carrier.y + Math.sin(carrier.face) * (BALL_R + 12);
  const k = Math.min(1, dt * 18);
  ball.x += (tx - ball.x) * k;
  ball.y += (ty - ball.y) * k;
  ball.vx = carrier.vx; ball.vy = carrier.vy;
  ball.lift = 0; ball.liftV = 0;
}

export function updateBall(ball, dt) {
  if (ball.owner) return; // the carrier's feet move it (see dribble)
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const f = ball.lift > 0.04 ? BALL_FRICTION_AIR : BALL_FRICTION;
  const decay = Math.exp(-f * dt);
  ball.vx *= decay; ball.vy *= decay;
  if (ball.lift > 0 || ball.liftV > 0) {
    ball.lift += ball.liftV * dt;
    ball.liftV -= 2.6 * dt; // gravity on the arc
    if (ball.lift <= 0) { ball.lift = 0; ball.liftV = 0; }
  }
  if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }
}

export function ballSpeed(ball) { return Math.hypot(ball.vx, ball.vy); }

export function ballOut(ball) {
  // Which boundary the ball crossed, if any: 'left' | 'right' | 'top' | 'bottom'.
  if (ball.x < PITCH.x - BALL_R) return 'left';
  if (ball.x > PITCH_R + BALL_R) return 'right';
  if (ball.y < PITCH.y - BALL_R) return 'top';
  if (ball.y > PITCH_B + BALL_R) return 'bottom';
  return null;
}

export function clampBallIn(ball) {
  ball.x = Math.max(PITCH.x - 30, Math.min(PITCH_R + 30, ball.x));
  ball.y = Math.max(PITCH.y - 30, Math.min(PITCH_B + 30, ball.y));
}
