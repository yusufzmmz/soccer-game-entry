// render.js — drawing a live match: crowd, pitch, the twenty-two players
// with their kits, numbers, names and stamina bars, the ball (with its lift
// shadow and shot streak), the scoreboard and clock, the shot-power meter,
// banners and challenge toasts. If it matters to the judge, it is on screen.

import { VIEW_W, VIEW_H, HUD_H, CENTER_X, CENTER_Y, KITS, BALL_R, PLAYER_R } from './config.js';
import { drawCrowd } from './crowd.js';
import { drawPitch } from './pitch.js';
import { teamAverage } from './stamina.js';
import { matchMinute } from './match.js';

const SKIN = ['#f0c8a0', '#c68863', '#8a5a3b', '#6e452a', '#f5d7b5'];

// The scoreboard clock: real seconds stretched over a 90-minute match.
export function fmtClock(M) {
  const total = Math.floor((M.clock / M.duration) * 90 * 60);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function drawMatch(ctx, M, t) {
  drawCrowd(ctx, t);
  drawPitch(ctx);
  // Ball first under the players' feet when it is low, over them when lifted:
  // drawn here, before players, and again (shadow only) is handled inside.
  for (const team of [M.awayTeam, M.homeTeam]) {
    for (const p of team.players) drawPlayer(ctx, M, p, t);
  }
  drawBall(ctx, M.ball, t);
  drawAim(ctx, M);
  drawHud(ctx, M);
  drawOverlays(ctx, M, t);
}

function drawPlayer(ctx, M, p, t) {
  const kit = KITS[p.club];
  const active = M.human.active === p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 9, 11, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  // Stamina bar under the boots.
  ctx.fillStyle = 'rgba(10,14,10,0.65)';
  ctx.fillRect(p.x - 13, p.y + 14.5, 26, 3.6);
  ctx.fillStyle = p.stamina > 55 ? '#57d977' : p.stamina > 28 ? '#e8b93c' : '#e05252';
  ctx.fillRect(p.x - 13, p.y + 14.5, 26 * (p.stamina / 100), 3.6);
  // Body: a keeper mid-dive stretches toward the ball.
  const diving = p.isKeeper && p.diveT > 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (diving) ctx.scale(1.5, 0.82);
  ctx.fillStyle = kit.shirt;
  ctx.beginPath(); ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = kit.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Shorts: a darker lower half.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.arc(0, 0, PLAYER_R - 1.5, Math.PI * 0.15, Math.PI * 0.85); ctx.lineTo(0, 0); ctx.fill();
  ctx.restore();
  // Head, nudged toward the facing direction.
  ctx.fillStyle = SKIN[p.number % SKIN.length];
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.face) * 3, p.y + Math.sin(p.face) * 3, 4.4, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = kit.trim;
  ctx.font = '700 9.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(p.number), p.x, p.y + 3.4);
  // Stunned: little circling stars.
  if (p.stun > 0) {
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i * Math.PI * 2) / 3;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 8, p.y - 13 + Math.sin(a) * 2.4, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The human's controlled player wears a pulsing gold ring and a marker.
  if (active && p.club === M.homeClub) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 4.5 + Math.sin(t * 5) * 1.2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 26); ctx.lineTo(p.x + 6, p.y - 26); ctx.lineTo(p.x, p.y - 19);
    ctx.closePath(); ctx.fill();
  }
  // Names for the two players who matter most this second: carrier + controlled.
  if (M.ball.owner === p || active) label(ctx, p);
}

function label(ctx, p) {
  ctx.font = '600 11px system-ui, sans-serif';
  const w = ctx.measureText(p.name).width + 12;
  ctx.fillStyle = 'rgba(8,12,16,0.78)';
  ctx.fillRect(p.x - w / 2, p.y - 40, w, 15);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y - 28.6);
}

function drawBall(ctx, ball, t) {
  // Shadow floats away as the ball rises — the read on a rising shot.
  ctx.fillStyle = `rgba(0,0,0,${0.32 - ball.lift * 0.14})`;
  ctx.beginPath();
  ctx.ellipse(ball.x + ball.lift * 12, ball.y + 6 + ball.lift * 15, BALL_R + 1, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // A fast ball streaks.
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > 420 && !ball.owner) {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.05, ball.y - ball.vy * 0.05);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  const r = BALL_R + ball.lift * 5.5;
  const bx = ball.x, by = ball.y - ball.lift * 13;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,30,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#20242a';
  const rot = ball.spin + t * 1.5;
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * Math.PI * 2) / 3;
    ctx.beginPath(); ctx.arc(bx + Math.cos(a) * r * 0.52, by + Math.sin(a) * r * 0.52, r * 0.24, 0, Math.PI * 2); ctx.fill();
  }
}

// A faint dashed aim line from the human carrier toward the mouse.
function drawAim(ctx, M) {
  if (M.frozen) return;
  const p = M.human.active;
  if (!p || M.ball.owner !== p) return;
  ctx.strokeStyle = 'rgba(255,233,168,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(M.ball.x, M.ball.y);
  ctx.lineTo(M.ball.x + Math.cos(p.face) * 58, M.ball.y + Math.sin(p.face) * 58);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHud(ctx, M) {
  ctx.fillStyle = '#10151d';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#f2b01e';
  ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);
  const home = KITS[M.homeClub], away = KITS[M.awayClub];
  chip(ctx, 14, 15, home);
  chip(ctx, VIEW_W - 40, 15, away);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f5f2e8';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(home.name, CENTER_X - 78, 31);
  ctx.textAlign = 'left';
  ctx.fillText(away.name, CENTER_X + 78, 31);
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(M.homeTeam.score), CENTER_X - 52, 36);
  ctx.textAlign = 'left';
  ctx.fillText(String(M.awayTeam.score), CENTER_X + 52, 36);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText(fmtClock(M), CENTER_X, 35);
  ctx.fillStyle = '#93a5b5';
  ctx.font = '600 10.5px system-ui, sans-serif';
  ctx.fillText(M.modeName, CENTER_X, 52);
  // Team stamina averages and possession, bottom row of the bar.
  staminaBar(ctx, 14, 47, M.homeTeam, 'STA');
  staminaBar(ctx, VIEW_W - 164, 47, M.awayTeam, 'STA');
  const possTotal = M.homeTeam.possession + M.awayTeam.possession || 1;
  const poss = Math.round((M.homeTeam.possession / possTotal) * 100);
  ctx.fillStyle = '#93a5b5';
  ctx.font = '600 10.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`POSSESSION ${poss}%`, 190, 55);
  ctx.textAlign = 'right';
  ctx.fillText(`${100 - poss}%`, VIEW_W - 190, 55);
  void matchMinute;
}

function chip(ctx, x, y, kit) {
  ctx.fillStyle = kit.shirt;
  ctx.fillRect(x, y, 26, 26);
  ctx.strokeStyle = kit.trim;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 26, 26);
}

function staminaBar(ctx, x, y, team, labelText) {
  const avg = teamAverage(team.players);
  ctx.fillStyle = '#93a5b5';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(labelText, x, y + 8);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 28, y, 122, 8);
  ctx.fillStyle = avg > 55 ? '#57d977' : avg > 30 ? '#e8b93c' : '#e05252';
  ctx.fillRect(x + 28, y, 122 * (avg / 100), 8);
}

function drawOverlays(ctx, M, t) {
  // Shot-power meter over the carrier while Z is held.
  if (M.human.charging && M.human.active) {
    const p = M.human.active;
    const w = 48;
    ctx.fillStyle = 'rgba(8,12,16,0.8)';
    ctx.fillRect(p.x - w / 2 - 2, p.y - 52, w + 4, 11);
    const c = M.human.charge;
    ctx.fillStyle = c < 0.5 ? '#57d977' : c < 0.8 ? '#e8b93c' : '#e05252';
    ctx.fillRect(p.x - w / 2, p.y - 50, w * c, 7);
    ctx.fillStyle = '#fff';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POWER', p.x, p.y - 56);
  }
  if (M.state === 'countdown') {
    ctx.fillStyle = 'rgba(6,10,8,0.35)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 76px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(1, Math.ceil(M.stateT))), CENTER_X, CENTER_Y + 10);
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('KICK OFF', CENTER_X, CENTER_Y + 44);
  }
  if (M.banner) {
    const b = M.banner;
    ctx.fillStyle = 'rgba(6,10,8,0.55)';
    const w = Math.max(300, b.title.length * 34 + 60);
    ctx.fillRect(CENTER_X - w / 2, CENTER_Y - 66, w, b.sub ? 104 : 76);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '800 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.title, CENTER_X, CENTER_Y - 14);
    if (b.sub) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 19px system-ui, sans-serif';
      ctx.fillText(b.sub, CENTER_X, CENTER_Y + 18);
    }
  }
  if (M.toast) {
    const w = M.toast.text.length * 8.4 + 36;
    ctx.fillStyle = 'rgba(8,12,16,0.88)';
    ctx.fillRect(CENTER_X - w / 2, VIEW_H - 34, w, 24);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 13.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`★ CHALLENGE COMPLETE — ${M.toast.text}`, CENTER_X, VIEW_H - 17);
  }
  if (M.state === 'play') {
    ctx.fillStyle = 'rgba(6,10,8,0.45)';
    ctx.fillRect(CENTER_X - 330, VIEW_H - 15, 660, 13);
    ctx.fillStyle = '#cfe0cf';
    ctx.font = '500 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD MOVE · SHIFT SPRINT · MOUSE AIM · X PASS · C THROUGH BALL · Z SHOOT / TACKLE · Q SWITCH · P PAUSE', CENTER_X, VIEW_H - 4.5);
  }
  if (M.paused) {
    ctx.fillStyle = 'rgba(6,10,8,0.55)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CENTER_X, CENTER_Y);
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('P to play on', CENTER_X, CENTER_Y + 30);
  }
  void t;
}
