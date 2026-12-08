// goalkeeper.js — the last line. A keeper holds a spot a step off his line,
// shaded toward the ball; when a shot comes he reads its line, dives at the
// crossing point, and either parries it wide or watches it in. After a catch
// he holds the ball a beat, then launches it to the far winger to start again.

import { GOAL_TOP, GOAL_BOT, CENTER_Y, PITCH } from './config.js';
import { strikeBall } from './ball.js';
import { dist, moveToward } from './players.js';
import { kickSound, groanSound } from './audio.js';

export function keeperHomeX(team) {
  return team.dir > 0 ? PITCH.x + 16 : PITCH.x + PITCH.w - 16;
}

// Per-frame keeper brain. `foes` is the attacking team when the ball is live.
export function updateKeeper(match, keeper, team, dt) {
  const ball = match.ball;
  if (keeper.diveT > 0) keeper.diveT -= dt;
  if (ball.owner === keeper) { // caught it: hold, then distribute
    keeper.holdT = (keeper.holdT || 0) + dt;
    keeper.face = team.dir > 0 ? 0 : Math.PI;
    if (keeper.holdT > 0.9) {
      keeper.holdT = 0;
      distribute(match, keeper, team);
    }
    return;
  }
  keeper.holdT = 0;
  const homeX = keeperHomeX(team);
  // Shade toward the ball, staying inside the mouth's span plus a margin.
  const shade = CENTER_Y + (ball.y - CENTER_Y) * 0.62;
  const ty = Math.max(GOAL_TOP - 12, Math.min(GOAL_BOT + 12, shade));
  const speed = 150 * team.tier + 60;

  // A shot at his goal: dive at where the ball crosses the line.
  const incoming = ball.shotBy && ball.shotTeam !== team.club &&
    ((team.dir > 0 && ball.vx < -60) || (team.dir < 0 && ball.vx > 60));
  if (incoming) {
    const t = (homeX - ball.x) / ball.vx;
    if (t > 0 && t < 0.85) {
      const yAtLine = ball.y + ball.vy * t;
      keeper.diveDir = Math.sign(yAtLine - keeper.y) || 1;
      keeper.diveT = Math.max(keeper.diveT, t);
      moveToward(keeper, homeX, yAtLine, 340 * team.tier + 120, dt);
      return;
    }
  }
  // Ball close and loose: come and claim it.
  if (!ball.owner && dist(keeper.x, keeper.y, ball.x, ball.y) < 90 &&
      Math.hypot(ball.vx, ball.vy) < 130) {
    moveToward(keeper, ball.x, ball.y, speed, dt);
    return;
  }
  moveToward(keeper, homeX, ty, speed, dt);
  keeper.face = team.dir > 0 ? 0 : Math.PI;
}

// If the keeper's body reaches a shot, it is a save: the ball is parried away
// from goal and the shooter is denied. Called by match.js on contact.
export function keeperSave(match, keeper, team) {
  const ball = match.ball;
  const away = keeper.y < ball.y ? -1 : 1;
  ball.vx = -ball.vx * 0.28 + team.dir * -60;
  ball.vy = away * (170 + Math.random() * 90);
  ball.lift = Math.max(ball.lift, 0.25);
  ball.liftV = 0.7;
  ball.shotBy = null; ball.passTo = null;
  team.stats.saves++;
  match.events.push({ type: 'save', team: team.club, player: keeper });
  groanSound();
}

// Launch the ball upfield to the far-side winger after a catch.
function distribute(match, keeper, team) {
  const ball = match.ball;
  const mates = team.players.filter((p) => !p.isKeeper);
  let target = mates[0], best = -1;
  for (const m of mates) {
    const score = Math.abs(m.y - keeper.y) + Math.abs(m.x - keeper.x) * 0.4;
    if (score > best) { best = score; target = m; }
  }
  const a = Math.atan2(target.y - ball.y, target.x - ball.x);
  strikeBall(ball, Math.cos(a) * 520, Math.sin(a) * 520, 1.15);
  ball.passTo = target; ball.passTeam = team.club; ball.shotBy = null;
  keeper.hasBall = false;
  kickSound(0.5);
}
