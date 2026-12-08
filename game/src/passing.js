// passing.js — moving the ball between teammates. A ground pass goes to feet;
// a through ball goes into the space a runner is attacking. Targets are scored
// on aim alignment, openness (room from the nearest opponent), distance and,
// for through balls, how much grass lies beyond the receiver toward goal.
// Interceptions are real: an opponent who reaches a pass first owns it.

import { PASS_SPEED, THROUGH_SPEED } from './config.js';
import { strikeBall } from './ball.js';
import { strikeFactor } from './stamina.js';
import { dist, angTo } from './players.js';
import { kickSound } from './audio.js';

function openness(match, p, opponents) {
  let nearest = Infinity;
  for (const o of opponents) nearest = Math.min(nearest, dist(p.x, p.y, o.x, o.y));
  return nearest;
}

// Pick the best receiver for a pass aimed along (aimX, aimY) from the passer.
export function choosePassTarget(match, passer, aimX, aimY, through, opponents) {
  const team = match.teams[passer.club];
  const aim = Math.atan2(aimY, aimX);
  let best = null, bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === passer || mate.isKeeper) continue;
    const d = dist(passer.x, passer.y, mate.x, mate.y);
    if (d < 24 || d > 430) continue;
    let diff = Math.abs(((angTo(passer.x, passer.y, mate.x, mate.y) - aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    let score = (1 - diff / Math.PI) * 46; // alignment with the aim
    score += Math.min(30, openness(match, mate, opponents) * 0.32); // room to receive
    score -= d * 0.028; // prefer the pass that arrives quickly
    if (through) {
      // Reward a receiver beyond the ball line, running at the defence.
      const goalX = team.dir > 0 ? 1010 : 70;
      score += Math.max(0, (mate.x - passer.x) * team.dir) * 0.05;
      score += Math.max(0, 200 - Math.abs(goalX - mate.x)) * 0.02;
    }
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

// Strike a pass. Ground: to the receiver's feet with a touch of lead.
// Through: into space ahead of his run; he collects it at speed.
export function executePass(match, passer, target, through) {
  const ball = match.ball;
  if (!target) return false;
  let tx = target.x + target.vx * 0.22;
  let ty = target.y + target.vy * 0.22;
  if (through) {
    const team = match.teams[passer.club];
    tx = target.x + team.dir * 74 + target.vx * 0.3;
    ty = target.y + target.vy * 0.3;
  }
  const d = dist(ball.x, ball.y, tx, ty);
  const speed = (through ? THROUGH_SPEED : PASS_SPEED) * strikeFactor(passer) * (0.8 + d / 620);
  const a = Math.atan2(ty - ball.y, tx - ball.x);
  strikeBall(ball, Math.cos(a) * speed, Math.sin(a) * speed, 0);
  ball.passTo = target;
  ball.passFrom = passer;
  ball.passTeam = passer.club;
  ball.shotBy = null;
  passer.hasBall = false;
  match.teams[passer.club].stats.passAtt++;
  kickSound(0.35);
  return true;
}
