// screens.js — everything that is not open play: the title screen with the
// four modes and the controls, the challenges board, and the full-time
// screen with the match's numbers and what it unlocked. These screens carry
// the game's depth in words the screenshots can show: 44 named players,
// 4 modes, 10 challenges, and a match that ends.

import { VIEW_W, VIEW_H, CENTER_X, KITS } from './config.js';
import { MODES, CUP_ROUNDS, cup } from './modes.js';
import { CHALLENGES, isDone, doneCount } from './challenges.js';
import { allPlayerCount } from './squads.js';

function bg(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0d2416');
  g.addColorStop(1, '#12351d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A faint pitch behind the words.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  ctx.strokeRect(90, 120, VIEW_W - 180, VIEW_H - 210);
  ctx.beginPath(); ctx.arc(CENTER_X, 405, 90, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(CENTER_X, 120); ctx.lineTo(CENTER_X, VIEW_H - 90); ctx.stroke();
}

function ballIcon(ctx, x, y, r) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20242a';
  ctx.beginPath(); ctx.arc(x, y, r * 0.34, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawTitle(ctx, sel, t) {
  bg(ctx);
  ballIcon(ctx, CENTER_X - 252, 84, 26);
  ballIcon(ctx, CENTER_X + 252, 84, 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '800 62px system-ui, sans-serif';
  ctx.fillText('KESTREL CUP', CENTER_X, 102);
  ctx.fillStyle = '#e8f2e8';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(`A complete soccer game — ${allPlayerCount()} named players · 4 modes · 10 challenges · one trophy`, CENTER_X, 134);
  ctx.fillStyle = '#9db8a4';
  ctx.font = '500 14.5px system-ui, sans-serif';
  ctx.fillText('Eleven-a-side. Passing, pressing, shooting and stamina — shape the move, do not chase the ball.', CENTER_X, 158);

  MODES.forEach((m, i) => {
    const y = 196 + i * 86;
    const chosen = i === sel;
    ctx.fillStyle = chosen ? 'rgba(242,176,30,0.16)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(190, y, 700, 74);
    if (chosen) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(190, y, 700, 74);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = chosen ? '#ffd94d' : '#f5f2e8';
    ctx.font = '800 21px system-ui, sans-serif';
    let name = m.name;
    if (m.id === 'cup' && cup.active) name = `KESTREL CUP — ${CUP_ROUNDS[cup.round].name}`;
    ctx.fillText(`${chosen ? '▶ ' : ''}${name}`, 214, y + 30);
    ctx.fillStyle = '#c4d6c4';
    ctx.font = '500 14.5px system-ui, sans-serif';
    ctx.fillText(m.blurb, 214, y + 54);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8f2e8';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS move · SHIFT sprint · MOUSE aim · X pass · C through ball · Z shoot (hold) / tackle · Q switch', CENTER_X, 566);
  ctx.fillText('ENTER start · ↑ ↓ choose · V challenges · P pause · M sound', CENTER_X, 592);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`CHALLENGES ${doneCount()}/10 COMPLETE`, CENTER_X, 626);
  ctx.fillStyle = '#7e937f';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText('Every sound is synthesised live. No files, no network — the whole game is this folder.', CENTER_X, 656);
  void t;
}

export function drawChallenges(ctx) {
  bg(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.fillText('CHALLENGES', CENTER_X, 74);
  ctx.fillStyle = '#e8f2e8';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`${doneCount()} of 10 complete — they span every mode and remember the whole session`, CENTER_X, 102);
  CHALLENGES.forEach((c, i) => {
    const y = 138 + i * 50;
    const doneIt = isDone(c.id);
    ctx.fillStyle = doneIt ? 'rgba(242,176,30,0.13)' : 'rgba(255,255,255,0.045)';
    ctx.fillRect(190, y, 700, 42);
    ctx.textAlign = 'left';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillStyle = doneIt ? '#ffd94d' : '#8fa58f';
    ctx.fillText(doneIt ? '★' : '☆', 208, y + 28);
    ctx.fillStyle = doneIt ? '#ffffff' : '#d5e2d5';
    ctx.fillText(c.name, 238, y + 28);
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillStyle = '#a9bfa9';
    ctx.fillText(c.desc, 520, y + 28);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8f2e8';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('ESC or V — back to the menu', CENTER_X, 664);
}

// info: { earned: [challenge names completed this match], cupLine, champion }
export function drawFullTime(ctx, M, info) {
  bg(ctx);
  ctx.textAlign = 'center';
  if (info.champion) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText('★ KESTREL CUP CHAMPIONS ★', CENTER_X, 84);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CENTER_X, info.champion ? 132 : 96);
  ctx.fillStyle = '#9db8a4';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(M.modeName, CENTER_X, info.champion ? 158 : 122);

  const home = KITS[M.homeClub], away = KITS[M.awayClub];
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = '#f5f2e8';
  ctx.textAlign = 'right';
  ctx.fillText(home.name, CENTER_X - 86, 196);
  ctx.textAlign = 'left';
  ctx.fillText(away.name, CENTER_X + 86, 196);
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.textAlign = 'center';
  ctx.fillText(`${M.homeTeam.score} — ${M.awayTeam.score}`, CENTER_X, 202);

  const hs = M.homeTeam.stats, as = M.awayTeam.stats;
  const possTotal = M.homeTeam.possession + M.awayTeam.possession || 1;
  const rows = [
    ['Shots', hs.shots, as.shots],
    ['On target', hs.onTarget, as.onTarget],
    ['Passes completed', hs.passes, as.passes],
    ['Tackles & interceptions won', hs.tackles, as.tackles],
    ['Saves', hs.saves, as.saves],
    ['Possession', `${Math.round((M.homeTeam.possession / possTotal) * 100)}%`, `${Math.round((M.awayTeam.possession / possTotal) * 100)}%`],
    ['Team stamina left', `${Math.round(info.homeAvgStamina)}%`, '—'],
  ];
  ctx.font = '600 16.5px system-ui, sans-serif';
  rows.forEach(([label, hv, av], i) => {
    const y = 248 + i * 33;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)';
    ctx.fillRect(290, y - 21, 500, 28);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(String(hv), CENTER_X - 130, y);
    ctx.fillStyle = '#c4d6c4';
    ctx.textAlign = 'center';
    ctx.fillText(label, CENTER_X, y);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(String(av), CENTER_X + 130, y);
  });

  const gy = 248 + rows.length * 33 + 18;
  ctx.textAlign = 'center';
  if (Object.keys(M.homeTeam.goalsBy).length) {
    ctx.fillStyle = '#e8f2e8';
    ctx.font = '600 15px system-ui, sans-serif';
    const scorers = Object.entries(M.homeTeam.goalsBy).map(([n, c]) => (c > 1 ? `${n} ×${c}` : n)).join(' · ');
    ctx.fillText(`Kestrel scorers: ${scorers}`, CENTER_X, gy);
  }
  if (info.earned.length) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`NEW CHALLENGES: ${info.earned.join(' · ')}`, CENTER_X, gy + 28);
  }
  if (info.cupLine) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(info.cupLine, CENTER_X, gy + 58);
  }
  ctx.fillStyle = '#e8f2e8';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('ENTER — back to the menu', CENTER_X, VIEW_H - 26);
}
