// shooting.js — the strike. Holding Z (or the mouse) charges a power meter;
// releasing fires toward the aim. Power buys pace and lift — a driven shot
// stays low, a full-blooded one rises toward the top corner and is harder to
// place. Tired legs and a sprinting shooter spray the ball; a composed
// finisher with a high shot rating threads it.

import { SHOT_MIN_SPEED, SHOT_MAX_SPEED, GOAL_TOP, GOAL_BOT } from './config.js';
import { strikeBall } from './ball.js';
import { strikeFactor } from './stamina.js';
import { kickSound } from './audio.js';

// Fire from the shooter's feet toward (aimX, aimY). Power is 0..1 from the
// charge meter. Returns the shot record the keeper and the stats read.
export function executeShot(match, shooter, aimX, aimY, power) {
  const ball = match.ball;
  const team = match.teams[shooter.club];
  // Error shrinks with the shooter's rating and grows with fatigue and pace.
  const composure = shooter.shot / 10;
  const err = (1 - composure) * 0.10 + (1 - shooter.stamina / 100) * 0.06 + power * 0.045;
  const spread = (Math.random() * 2 - 1) * err;
  let a = Math.atan2(aimY - ball.y, aimX - ball.x) + spread;
  const speed = (SHOT_MIN_SPEED + (SHOT_MAX_SPEED - SHOT_MIN_SPEED) * power) * strikeFactor(shooter);
  // Lift: gentle below half power, climbing steeply after — the rising shot.
  const liftV = power < 0.5 ? power * 0.5 : 0.25 + (power - 0.5) * 2.6;
  strikeBall(ball, Math.cos(a) * speed, Math.sin(a) * speed, liftV);
  ball.shotBy = shooter;
  ball.shotFrom = { x: ball.x, y: ball.y };
  ball.shotTeam = shooter.club;
  ball.shotPower = power;
  ball.passTo = null;
  shooter.hasBall = false;
  team.stats.shots++;
  // On target if the line of the shot crosses the goal mouth plane in range.
  const goalX = team.dir > 0 ? 1010 : 70;
  const t = (goalX - ball.x) / (Math.cos(a) * speed || 1);
  if (t > 0) {
    const yAtGoal = ball.y + Math.sin(a) * speed * t;
    if (yAtGoal > GOAL_TOP - 14 && yAtGoal < GOAL_BOT + 14) team.stats.onTarget++;
  }
  kickSound(0.4 + power * 0.6);
  match.events.push({ type: 'shot', team: shooter.club, player: shooter, power });
  return { power, speed };
}

// The aim point for a shooter: the far corner of the goal he attacks, blended
// toward the near post the closer he gets (used by the CPU; the human aims
// with the mouse).
export function cpuAimPoint(match, shooter) {
  const team = match.teams[shooter.club];
  const goalX = team.dir > 0 ? 1010 : 70;
  const farY = shooter.y < (GOAL_TOP + GOAL_BOT) / 2 ? GOAL_BOT - 16 : GOAL_TOP + 16;
  const d = Math.abs(goalX - shooter.x);
  const y = d > 300 ? (GOAL_TOP + GOAL_BOT) / 2 + (farY - (GOAL_TOP + GOAL_BOT) / 2) * 0.5 : farY;
  return { x: goalX, y };
}
