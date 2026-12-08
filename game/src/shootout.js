// shootout.js — the penalty shootout, its own little drama. Five kicks each
// (then sudden death), alternating. Kicking: aim the target ring with the
// mouse and click to strike — the keeper reads the shot's third of the goal
// almost half the time, so the corners are worth the risk of missing.
// Keeping: the taker runs up for half a second; dive left, stay, or dive
// right with A / S / D or by clicking a third of the goal.

import { VIEW_W, VIEW_H, KITS } from './config.js';
import { mouse, wasPressed } from './input.js';
import { kickSound, cheerSound, groanSound, whistle } from './audio.js';

const GOAL = { x: 250, y: 140, w: 580, h: 270 };
const SPOT = { x: 540, y: 545 };

export function createShootout(awayClub) {
  return {
    awayClub, kicks: [], // {side:'you'|'cpu', scored}
    turn: 'you', phase: 'aim', phaseT: 0,
    aim: { x: 640, y: 240 }, diveZone: null, cpuTarget: null,
    ballAnim: null, msg: 'Your kick. Aim with the mouse, click to strike.',
    done: null, keeperX: 540, keeperDive: 0, takerRun: 0,
  };
}

function scoreOf(S, side) { return S.kicks.filter((k) => k.side === side && k.scored).length; }
function takenOf(S, side) { return S.kicks.filter((k) => k.side === side).length; }

function decided(S) {
  const you = scoreOf(S, 'you'), cpu = scoreOf(S, 'cpu');
  const youLeft = Math.max(0, 5 - takenOf(S, 'you'));
  const cpuLeft = Math.max(0, 5 - takenOf(S, 'cpu'));
  if (takenOf(S, 'you') >= 5 && takenOf(S, 'cpu') >= 5) {
    if (you !== cpu && takenOf(S, 'you') === takenOf(S, 'cpu')) return you > cpu ? 'you' : 'cpu';
    return null; // level after five each: sudden death pairs
  }
  if (you > cpu + cpuLeft) return 'you';
  if (cpu > you + youLeft) return 'cpu';
  return null;
}

function zoneOf(x) { // which third of the goal a point sits in
  const t = (x - GOAL.x) / GOAL.w;
  return t < 0.36 ? -1 : t > 0.64 ? 1 : 0;
}

export function updateShootout(S, dt) {
  S.phaseT += dt;
  if (S.done) return;
  if (S.phase === 'aim') {
    if (S.turn === 'you') {
      S.aim.x = Math.max(GOAL.x - 46, Math.min(GOAL.x + GOAL.w + 46, mouse.x));
      S.aim.y = Math.max(GOAL.y - 30, Math.min(GOAL.y + GOAL.h + 60, mouse.y));
      if (mouse.clicked) strikeHumanKick(S);
    } else {
      // CPU taker runs up; the human keeper picks a dive before he strikes.
      S.takerRun = Math.min(1, S.phaseT / 0.55);
      if (wasPressed('a')) S.diveZone = -1;
      if (wasPressed('s')) S.diveZone = 0;
      if (wasPressed('d')) S.diveZone = 1;
      if (mouse.clicked) S.diveZone = zoneOf(mouse.x);
      if (S.phaseT >= 0.55) strikeCpuKick(S);
    }
  } else if (S.phase === 'flight') {
    const a = S.ballAnim;
    a.t += dt / 0.38;
    if (a.t >= 1 && S.phaseT > 0.75) {
      S.phase = 'rest'; S.phaseT = 0;
      const win = decided(S);
      if (win) { S.done = win; whistle(2); if (win === 'you') cheerSound(); }
    }
  } else if (S.phase === 'rest') {
    if (S.phaseT > 1.15) {
      S.phase = 'aim'; S.phaseT = 0; S.ballAnim = null; S.diveZone = null;
      S.turn = S.turn === 'you' ? 'cpu' : 'you';
      S.keeperDive = 0;
      S.msg = S.turn === 'you' ? 'Your kick. Aim with the mouse, click to strike.'
        : 'Their kick. A dive left · S stay · D dive right — or click a third of the goal.';
    }
  }
}

function strikeHumanKick(S) {
  const onTarget = S.aim.x > GOAL.x && S.aim.x < GOAL.x + GOAL.w && S.aim.y > GOAL.y && S.aim.y < GOAL.y + GOAL.h;
  const zone = zoneOf(S.aim.x);
  const kz = Math.random() < 0.46 ? zone : [-1, 0, 1].filter((z) => z !== zone)[Math.floor(Math.random() * 2)];
  const scored = onTarget && kz !== zone;
  S.ballAnim = { x: S.aim.x, y: S.aim.y, t: 0, scored, savedBy: onTarget && !scored };
  S.keeperDive = kz;
  S.kicks.push({ side: 'you', scored });
  S.msg = scored ? 'GOAL! Bottom corner, no chance.' : onTarget ? 'SAVED! The keeper read it.' : 'WIDE! It flies past the post.';
  if (scored) cheerSound(); else groanSound();
  kickSound(0.8);
  S.phase = 'flight'; S.phaseT = 0;
}

function strikeCpuKick(S) {
  const zones = [-1, 0, 1];
  const zone = zones[Math.floor(Math.random() * 3)];
  const tx = GOAL.x + GOAL.w * (zone === -1 ? 0.18 : zone === 1 ? 0.82 : 0.5) + (Math.random() * 30 - 15);
  const ty = GOAL.y + 40 + Math.random() * (GOAL.h - 90);
  const dive = S.diveZone === null ? 0 : S.diveZone;
  const scored = dive !== zone;
  S.ballAnim = { x: tx, y: ty, t: 0, scored, savedBy: !scored };
  S.keeperDive = dive;
  S.kicks.push({ side: 'cpu', scored });
  S.msg = scored ? 'It beats you. Picked his corner early.' : 'SAVED! You read it all the way.';
  if (scored) groanSound(); else cheerSound();
  kickSound(0.8);
  S.phase = 'flight'; S.phaseT = 0;
}

// --- drawing -----------------------------------------------------------------

export function drawShootout(ctx, S, t) {
  ctx.fillStyle = '#12351d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Penalty-area grass with stripes, seen from behind the taker.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#2e8f3e' : '#35a047';
    ctx.fillRect(0, 90 + i * 63, VIEW_W, 63);
  }
  ctx.fillStyle = '#0d2416';
  ctx.fillRect(0, 0, VIEW_W, 90);
  ctx.fillStyle = '#f5f2e8';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PENALTY SHOOTOUT', VIEW_W / 2, 42);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3cf';
  ctx.fillText(`Kestrel United vs ${KITS[S.awayClub].name} — five kicks each`, VIEW_W / 2, 68);

  drawGoalScene(ctx, S, t);
  drawPips(ctx, S);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(S.done ? (S.done === 'you' ? `YOU WIN THE SHOOTOUT ${scoreOf(S, 'you')}–${scoreOf(S, 'cpu')}` : `BEATEN ${scoreOf(S, 'you')}–${scoreOf(S, 'cpu')} IN THE SHOOTOUT`) : S.msg, VIEW_W / 2, 668);
  if (S.done) {
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Press Enter to return to the menu', VIEW_W / 2, 696);
  } else {
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillStyle = '#bcd6bc';
    ctx.fillText(S.turn === 'you' ? 'Corners score more often — and miss more often.' : 'Commit early: a late dive saves nothing.', VIEW_W / 2, 694);
  }
}

function drawGoalScene(ctx, S, t) {
  // Net and frame.
  ctx.fillStyle = 'rgba(240,244,248,0.20)';
  ctx.fillRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);
  ctx.strokeStyle = 'rgba(230,236,242,0.5)';
  ctx.lineWidth = 1;
  for (let x = GOAL.x + 36; x < GOAL.x + GOAL.w; x += 36) { ctx.beginPath(); ctx.moveTo(x, GOAL.y); ctx.lineTo(x, GOAL.y + GOAL.h); ctx.stroke(); }
  for (let y = GOAL.y + 30; y < GOAL.y + GOAL.h; y += 30) { ctx.beginPath(); ctx.moveTo(GOAL.x, y); ctx.lineTo(GOAL.x + GOAL.w, y); ctx.stroke(); }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);

  // Keeper: stands centre, dives toward keeperDive during a flight.
  const dive = S.phase === 'flight' || S.phase === 'rest' ? S.keeperDive : 0;
  const kx = 540 + dive * 150 * (S.phase === 'aim' ? 0 : 1);
  const ky = GOAL.y + GOAL.h - 26 + (dive !== 0 && S.phase !== 'aim' ? -26 : 0);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(540, GOAL.y + GOAL.h - 4, 60, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = S.turn === 'you' ? '#2e6fd8' : '#f2b01e'; // the keeper wears the other club's kit
  ctx.beginPath(); ctx.ellipse(kx, ky, dive !== 0 && S.phase !== 'aim' ? 40 : 22, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(kx, ky - 26, 10, 0, Math.PI * 2); ctx.fill();

  // Taker and ball.
  const run = S.turn === 'cpu' ? S.takerRun : 0;
  const takerY = SPOT.y + 62 - run * 26;
  ctx.fillStyle = S.turn === 'you' ? '#f2b01e' : '#2e6fd8';
  ctx.beginPath(); ctx.arc(SPOT.x, takerY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(SPOT.x, takerY - 20, 8, 0, Math.PI * 2); ctx.fill();

  let bx = SPOT.x, by = SPOT.y, br = 13;
  if (S.ballAnim) {
    const a = S.ballAnim;
    const k = Math.min(1, a.t);
    bx = SPOT.x + (a.x - SPOT.x) * k;
    by = SPOT.y + (a.y - SPOT.y) * k;
    br = 13 + k * 9;
    if (a.savedBy && k > 0.8) { bx += (kx - bx) * 0.3; by += 26; }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(bx, by + br * 0.8, br * 0.9, br * 0.32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20242a';
  ctx.beginPath(); ctx.arc(bx - br * 0.3, by - br * 0.2, br * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bx + br * 0.34, by + br * 0.3, br * 0.18, 0, Math.PI * 2); ctx.fill();

  // Aim ring on your kick.
  if (S.phase === 'aim' && S.turn === 'you' && !S.done) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(S.aim.x, S.aim.y, 15 + Math.sin(t * 6) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(S.aim.x, S.aim.y, 3, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPips(ctx, S) {
  const draw = (side, x0, label, colour) => {
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillStyle = colour;
    ctx.textAlign = 'left';
    ctx.fillText(label, x0, 636);
    for (let i = 0; i < 5; i++) {
      const kick = S.kicks.filter((k) => k.side === side)[i];
      ctx.beginPath();
      ctx.arc(x0 + 62 + i * 26, 630, 8, 0, Math.PI * 2);
      if (!kick) { ctx.strokeStyle = '#9db89d'; ctx.lineWidth = 2; ctx.stroke(); }
      else { ctx.fillStyle = kick.scored ? '#57d977' : '#e05252'; ctx.fill(); }
    }
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(String(scoreOf(S, side)), x0 + 205, 638);
  };
  draw('you', 250, 'YOU', '#f2b01e');
  draw('cpu', 620, 'CPU', '#7fb2f0');
}
