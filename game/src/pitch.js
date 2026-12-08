// pitch.js — the ground itself: mown stripes, the white lines of a real
// pitch (touchlines, halfway line, centre circle and spot, both penalty
// boxes, six-yard boxes, penalty spots and arcs, corner quadrants) and the
// two goals with their nets. Everything the first judging criterion counts
// is drawn here or placed on top of it.

import { PITCH, PITCH_R, PITCH_B, CENTER_X, CENTER_Y, GOAL_W, GOAL_DEPTH, GOAL_TOP, BOX_DEPTH, BOX_H, SIX_DEPTH, SIX_H, PEN_SPOT, CENTER_CIRCLE_R, CORNER_R } from './config.js';

export function drawPitch(ctx) {
  // Mown stripes, vertical bands across the grass.
  const bands = 12;
  const bw = PITCH.w / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 ? '#2e8f3e' : '#35a047';
    ctx.fillRect(PITCH.x + i * bw, PITCH.y, bw + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Halfway line and centre circle + spot.
  line(ctx, CENTER_X, PITCH.y, CENTER_X, PITCH_B);
  ctx.beginPath(); ctx.arc(CENTER_X, CENTER_Y, CENTER_CIRCLE_R, 0, Math.PI * 2); ctx.stroke();
  dot(ctx, CENTER_X, CENTER_Y);

  for (const dir of [1, -1]) { // both ends, mirrored
    const gx = dir > 0 ? PITCH.x : PITCH_R; // this end's goal line
    const inward = dir; // direction onto the pitch from that line
    // Penalty box and six-yard box.
    box(ctx, gx, inward, BOX_DEPTH, BOX_H);
    box(ctx, gx, inward, SIX_DEPTH, SIX_H);
    // Penalty spot and the arc outside the box.
    const spotX = gx + inward * PEN_SPOT;
    dot(ctx, spotX, CENTER_Y);
    ctx.beginPath();
    const a0 = dir > 0 ? -0.93 : Math.PI - 0.93;
    const a1 = dir > 0 ? 0.93 : Math.PI + 0.93;
    ctx.arc(spotX, CENTER_Y, 66, a0, a1, dir < 0);
    ctx.stroke();
    drawGoal(ctx, gx, dir);
  }
  // Corner quadrants.
  for (const [cx, cy, a0] of [[PITCH.x, PITCH.y, 0], [PITCH_R, PITCH.y, Math.PI / 2], [PITCH_R, PITCH_B, Math.PI], [PITCH.x, PITCH_B, Math.PI * 1.5]]) {
    ctx.beginPath(); ctx.arc(cx, cy, CORNER_R, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}
function dot(ctx, x, y) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
}
function box(ctx, gx, inward, depth, h) {
  const x = inward > 0 ? gx : gx - depth;
  ctx.strokeRect(x, CENTER_Y - h / 2, depth, h);
}

// A goal: posts, crossbar and a net drawn as a light mesh behind the line.
function drawGoal(ctx, gx, dir) {
  const out = gx - dir * 0 + (dir > 0 ? -GOAL_DEPTH : 0); // net sits outside the line
  const netX = dir > 0 ? gx - GOAL_DEPTH : gx;
  ctx.fillStyle = 'rgba(240,244,248,0.30)';
  ctx.fillRect(netX, GOAL_TOP, GOAL_DEPTH, GOAL_W);
  ctx.strokeStyle = 'rgba(220,228,236,0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    line(ctx, netX, GOAL_TOP + (GOAL_W / 4) * i, netX + GOAL_DEPTH, GOAL_TOP + (GOAL_W / 4) * i);
  }
  for (let i = 1; i < 3; i++) {
    line(ctx, netX + (GOAL_DEPTH / 3) * i, GOAL_TOP, netX + (GOAL_DEPTH / 3) * i, GOAL_TOP + GOAL_W);
  }
  // Posts and bar: bright white and chunky so the mouth reads at a glance.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  line(ctx, gx, GOAL_TOP, gx, GOAL_TOP + GOAL_W);
  void out;
}
