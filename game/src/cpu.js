// cpu.js — the opposing brain, and the off-ball shape for both teams. A team
// holds its 4-4-2 shape shifted toward the ball; the nearest man presses the
// carrier, the next stands goal-side, and in possession two runners push
// beyond the ball. The CPU carrier dribbles at the goal, passes when pressed
// and shoots in range — better clubs (a higher tier) think faster, pass
// cleaner and finish harder.

import { CENTER_X, CENTER_Y, PITCH } from './config.js';
import { dist, moveToward, runDir, speedOf, tackleAttempt, nearestOf } from './players.js';
import { choosePassTarget, executePass } from './passing.js';
import { executeShot, cpuAimPoint } from './shooting.js';
import { updateKeeper } from './goalkeeper.js';

export function homePoint(p) {
  return { x: PITCH.x + p.homeFx * PITCH.w, y: PITCH.y + p.homeFy * PITCH.h };
}

// Where a player should be when he has nothing better to do: his home spot,
// dragged toward the ball so the whole team leans into the game.
export function formationTarget(match, p) {
  const home = homePoint(p);
  return {
    x: home.x + (match.ball.x - CENTER_X) * 0.20,
    y: home.y + (match.ball.y - CENTER_Y) * 0.16,
  };
}

// Off-ball movement for one team. `press` lets the nearest man hunt the
// carrier (the CPU always presses; the human's teammates hold shape and let
// the controlled player do the hunting).
export function updateOffBall(match, team, dt, press) {
  const ball = match.ball;
  const carrier = ball.owner;
  const weHave = carrier && carrier.club === team.club;
  const theyHave = carrier && carrier.club !== team.club;
  let presser = null, container = null;
  if (theyHave) {
    const sorted = [...team.players].filter((p) => !p.isKeeper)
      .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
    presser = sorted[0]; container = sorted[1];
  }
  for (const p of team.players) {
    if (p.isKeeper || p === carrier || p.stun > 0) continue;
    p.pressing = false;
    let target, speed = speedOf(p) * 0.82;
    if (!carrier && !ball.passTo) { // loose ball: nearest man goes, rest hold
      if (p === nearestOf(team.players, ball.x, ball.y, true)) {
        target = { x: ball.x, y: ball.y }; speed = speedOf(p, true);
      } else target = formationTarget(match, p);
    } else if (theyHave && p === presser && press) {
      target = { x: carrier.x, y: carrier.y };
      speed = speedOf(p, p.stamina > 25);
      p.pressing = true;
    } else if (theyHave && p === container) {
      const goalX = team.dir > 0 ? PITCH.x : PITCH.x + PITCH.w;
      target = { x: (carrier.x + goalX) / 2, y: (carrier.y + CENTER_Y) / 2 };
      speed = speedOf(p) * 0.9;
    } else if (weHave && (p.role === 'ST' || p.role === 'LM' || p.role === 'RM')) {
      // Attacking runners: push beyond the ball toward the far goal.
      const t = formationTarget(match, p);
      target = { x: t.x + team.dir * 60, y: t.y };
      speed = speedOf(p) * 0.88;
    } else {
      target = formationTarget(match, p);
    }
    moveToward(p, target.x, target.y, speed, dt);
    if (!carrier || carrier.club !== team.club) {
      // Idle players watch the ball.
      if (Math.hypot(p.vx, p.vy) < 12) p.face = Math.atan2(ball.y - p.y, ball.x - p.x);
    }
  }
}

// The CPU carrier: dribble, pass under pressure, shoot in range.
function updateCpuCarrier(match, team, dt) {
  const ball = match.ball;
  const carrier = ball.owner;
  const foes = match.teams[team.club === match.homeClub ? match.awayClub : match.homeClub];
  const goalX = team.dir > 0 ? PITCH.x + PITCH.w : PITCH.x;
  carrier.think = (carrier.think || 0) - dt;
  const nearestFoe = nearestOf(foes.players, carrier.x, carrier.y, true);
  const foeDist = nearestFoe ? dist(carrier.x, carrier.y, nearestFoe.x, nearestFoe.y) : 999;
  const goalDist = Math.abs(goalX - carrier.x);

  if (carrier.think <= 0) {
    carrier.think = 0.34 - team.tier * 0.08 + Math.random() * 0.1;
    const inRange = goalDist < 275 && Math.abs(carrier.y - CENTER_Y) < 215;
    if (inRange && Math.random() < 0.42 + team.tier * 0.2) {
      const aim = cpuAimPoint(match, carrier);
      const power = Math.min(0.92, 0.5 + (275 - goalDist) / 320 + Math.random() * 0.12);
      executeShot(match, carrier, aim.x, aim.y, power);
      return;
    }
    if (foeDist < 56 || Math.random() < 0.3) {
      const through = Math.random() < 0.38;
      const target = choosePassTarget(match, carrier, team.dir, (Math.random() - 0.5) * 0.6, through, foes.players);
      if (target) { executePass(match, carrier, target, through); return; }
    }
  }
  // Dribble at the goal, bending away from the nearest defender.
  let dx = goalX - carrier.x;
  let dy = (CENTER_Y + (carrier.number % 2 ? 30 : -30)) - carrier.y;
  if (nearestFoe && foeDist < 95) {
    dx += (carrier.x - nearestFoe.x) * (95 - foeDist) * 0.03 * 60 / 60;
    dy += (carrier.y - nearestFoe.y) * (95 - foeDist) * 0.045;
  }
  const sprint = goalDist > 200 && carrier.stamina > 30;
  runDir(carrier, dx, dy, speedOf(carrier, sprint) * 0.92, dt);
  carrier.pressing = false;
}

// The whole CPU team for one frame, plus its tackles on the human carrier.
export function updateCpuTeam(match, team, dt) {
  const ball = match.ball;
  for (const p of team.players) {
    if (p.isKeeper) updateKeeper(match, p, team, dt);
  }
  if (ball.owner && ball.owner.club === team.club && !ball.owner.isKeeper) {
    updateCpuCarrier(match, team, dt);
  }
  updateOffBall(match, team, dt, true);
  // Tackle the human carrier when a defender is close and his cooldown is up.
  // A won tackle frees the ball, so the carrier is re-read every step.
  if (ball.owner && ball.owner.club === match.homeClub) {
    for (const p of team.players) {
      if (p.isKeeper || !ball.owner) continue;
      p.tackleCd = (p.tackleCd || 0) - dt;
      if (p.tackleCd <= 0 && dist(p.x, p.y, ball.owner.x, ball.owner.y) < 34) {
        if (tackleAttempt(match, p, ball.owner)) p.tackleCd = 1.1;
      }
    }
  }
}
