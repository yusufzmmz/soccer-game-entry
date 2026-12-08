// match.js — one match, end to end: countdown, open play, goals and the
// celebrations after them, throw-ins, corners and goal kicks, the clock, and
// full time with a result. It owns the match state every other module reads:
// both teams, the ball, the human's controlled player and his shot charge,
// the banner and the event stream the challenges listen to.

import { PITCH, PITCH_R, PITCH_B, CENTER_X, CENTER_Y, GOAL_TOP, GOAL_BOT, BOX_DEPTH, PLAYER_R, BALL_R, COUNTDOWN_SECONDS, CELEBRATE_SECONDS, HUMAN_CLUB } from './config.js';
import { buildSquad, CLUB_TIER } from './squads.js';
import { makeBall, placeBall, dribble, updateBall, ballOut, ballSpeed } from './ball.js';
import { moveVector, sprintHeld, shootHeld, wasPressed, mouse } from './input.js';
import { runDir, speedOf, tackleAttempt, nearestOf, separate, dist } from './players.js';
import { choosePassTarget, executePass } from './passing.js';
import { executeShot } from './shooting.js';
import { updateKeeper, keeperSave, keeperHomeX } from './goalkeeper.js';
import { updateCpuTeam, updateOffBall, homePoint } from './cpu.js';
import { updateStamina, teamAverage } from './stamina.js';
import { erupt } from './crowd.js';
import { whistle, cheerSound, clangSound } from './audio.js';

function makeTeam(club, dir) {
  return {
    club, dir, players: buildSquad(club, dir), score: 0, tier: CLUB_TIER[club] || 1,
    stats: { shots: 0, onTarget: 0, passes: 0, passAtt: 0, tackles: 0, saves: 0 },
    goalsBy: {}, wasDownByTwo: false, possession: 0,
  };
}

export function createMatch({ modeId, modeName, awayClub, seconds, golden = false }) {
  const home = makeTeam(HUMAN_CLUB, 1);
  const away = makeTeam(awayClub, -1);
  const M = {
    modeId, modeName, golden,
    homeClub: HUMAN_CLUB, awayClub,
    teams: { [HUMAN_CLUB]: home, [awayClub]: away },
    homeTeam: home, awayTeam: away,
    ball: makeBall(),
    state: 'countdown', stateT: COUNTDOWN_SECONDS,
    clock: 0, duration: seconds,
    human: { active: null, charge: 0, charging: false, wasHeld: false, switchCd: 0 },
    events: [], banner: null, restart: null, paused: false,
    result: null, lastGoal: null, staminaDrainMult: golden ? 2 : 1,
  };
  resetPositions(M, HUMAN_CLUB);
  M.human.active = home.players[8];
  return M;
}

// Everyone back to their home spot; the kickoff team gets the ball at centre.
export function resetPositions(M, kickoffClub) {
  for (const team of [M.homeTeam, M.awayTeam]) {
    for (const p of team.players) {
      const h = homePoint(p);
      p.x = h.x; p.y = h.y;
      p.vx = 0; p.vy = 0; p.stun = 0; p.hasBall = false;
      p.face = team.dir > 0 ? 0 : Math.PI;
    }
  }
  placeBall(M.ball, CENTER_X, CENTER_Y);
  const taker = M.teams[kickoffClub].players[9];
  taker.x = CENTER_X - M.teams[kickoffClub].dir * 14;
  taker.y = CENTER_Y;
  M.ball.owner = taker;
  taker.hasBall = true;
  M.ball.lastTouch = kickoffClub;
}

export function matchMinute(M) {
  return Math.min(90, Math.floor((M.clock / M.duration) * 90) + 1);
}

export function updateMatch(M, dt) {
  if (M.paused) return;
  for (const team of [M.homeTeam, M.awayTeam]) {
    for (const p of team.players) if (p.stun > 0) p.stun -= dt;
  }
  if (M.banner) { M.banner.t -= dt; if (M.banner.t <= 0) M.banner = null; }

  if (M.state === 'countdown') {
    M.stateT -= dt;
    updateKeeper(M, M.homeTeam.players[0], M.homeTeam, dt);
    updateKeeper(M, M.awayTeam.players[0], M.awayTeam, dt);
    if (M.ball.owner) dribble(M.ball, M.ball.owner, dt);
    if (M.stateT <= 0) { M.state = 'play'; whistle(1); }
    return;
  }
  if (M.state === 'celebrate') {
    M.stateT -= dt;
    driftToShape(M, dt);
    if (M.stateT <= 0) {
      if (M.golden && M.lastGoal) return fullTime(M);
      resetPositions(M, M.lastGoal ? otherClub(M, M.lastGoal.team) : M.homeClub);
      M.state = 'countdown'; M.stateT = 1.4;
    }
    return;
  }
  if (M.state === 'restart') {
    M.stateT -= dt;
    driftToShape(M, dt);
    if (M.stateT <= 0) {
      const r = M.restart;
      M.restart = null;
      M.state = 'play';
      if (r && r.owner) { M.ball.owner = r.owner; r.owner.hasBall = true; placeBallAt(M, r.owner); }
    }
    return;
  }
  if (M.state !== 'play') return;

  M.clock += dt;
  if (M.clock >= M.duration) {
    if (!M.golden || M.homeTeam.score !== M.awayTeam.score) return fullTime(M);
    if (M.clock >= M.duration + 30) return fullTime(M); // golden cap +30s, then drawn
  }

  updateHuman(M, dt);
  updateCpuTeam(M, M.awayTeam, dt);
  updateOffBall(M, M.homeTeam, dt, false);
  updateKeeper(M, M.homeTeam.players[0], M.homeTeam, dt);

  const ball = M.ball;
  if (ball.owner) {
    ball.owner.hasBall = true;
    dribble(ball, ball.owner, dt);
    M.teams[ball.owner.club].possession += dt;
  } else {
    updateBall(ball, dt);
    resolveFreeBall(M);
  }
  separate([...M.homeTeam.players, ...M.awayTeam.players], dt);
  for (const team of [M.homeTeam, M.awayTeam]) {
    for (const p of team.players) {
      const moving = Math.hypot(p.vx, p.vy) > 24;
      const sprinting = Math.hypot(p.vx, p.vy) > speedOf(p) * 1.12;
      updateStamina(p, dt * M.staminaDrainMult, moving, sprinting, !!p.pressing);
    }
  }
  checkShotAndGoal(M);
  const out = ballOut(ball);
  if (out && M.state === 'play') handleOut(M, out);
}

function otherClub(M, club) { return club === M.homeClub ? M.awayClub : M.homeClub; }

function placeBallAt(M, p) {
  M.ball.x = p.x + Math.cos(p.face) * 18;
  M.ball.y = p.y + Math.sin(p.face) * 18;
  M.ball.vx = 0; M.ball.vy = 0; M.ball.lift = 0;
}

// During celebrations and restarts everyone ambles back toward their shape.
function driftToShape(M, dt) {
  updateOffBall(M, M.homeTeam, dt, false);
  updateOffBall(M, M.awayTeam, dt, false);
  updateKeeper(M, M.homeTeam.players[0], M.homeTeam, dt);
  updateKeeper(M, M.awayTeam.players[0], M.awayTeam, dt);
  separate([...M.homeTeam.players, ...M.awayTeam.players], dt);
}

// --- the human ------------------------------------------------------------

function updateHuman(M, dt) {
  const home = M.homeTeam;
  const ball = M.ball;
  const H = M.human;
  H.switchCd -= dt;
  // The controlled player is the carrier, else the nearest man to the ball.
  if (ball.owner && ball.owner.club === M.homeClub && !ball.owner.isKeeper) H.active = ball.owner;
  else if (!H.active || H.active.isKeeper || H.switchCd <= 0) {
    const n = nearestOf(home.players, ball.x, ball.y, true);
    if (n && n !== H.active && (!ball.owner || ball.owner.club !== M.homeClub)) {
      H.active = n; H.switchCd = 0.4;
    }
  }
  if (wasPressed('q')) { // manual switch: next-nearest outfield player
    const sorted = [...home.players].filter((p) => !p.isKeeper && p !== H.active)
      .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    if (sorted[0]) { H.active = sorted[0]; H.switchCd = 0.4; }
  }
  const p = H.active;
  if (!p || p.stun > 0) { H.charging = false; H.charge = 0; return; }
  const mv = moveVector();
  const sprint = sprintHeld();
  const carrying = ball.owner === p;
  if (mv.x !== 0 || mv.y !== 0) {
    runDir(p, mv.x, mv.y, speedOf(p, sprint) * (carrying ? 0.92 : 1), dt);
  } else { p.vx = 0; p.vy = 0; }
  if (carrying) {
    // Face the mouse aim when standing or jogging; face the run when sprinting.
    if (!sprint) p.face = Math.atan2(mouse.y - p.y, mouse.x - p.x);
    doHumanActions(M, p, dt);
  } else {
    H.charging = false; H.charge = 0;
    if (wasPressed('z') && ball.owner && ball.owner.club === M.awayClub) {
      tackleAttempt(M, p, ball.owner);
    }
  }
  H.wasHeld = shootHeld();
}

function doHumanActions(M, p, dt) {
  const H = M.human;
  const ball = M.ball;
  const foes = M.awayTeam.players;
  if (wasPressed('x') || mouse.clicked) {
    const t = choosePassTarget(M, p, mouse.x - p.x, mouse.y - p.y, false, foes);
    if (executePass(M, p, t, false)) return;
  }
  if (wasPressed('c')) {
    const t = choosePassTarget(M, p, mouse.x - p.x, mouse.y - p.y, true, foes);
    if (executePass(M, p, t, true)) return;
  }
  if (shootHeld()) {
    H.charging = true;
    H.charge = Math.min(1, H.charge + dt / 0.8);
  } else if (H.wasHeld && H.charging) {
    executeShot(M, p, mouse.x, mouse.y, Math.max(0.18, H.charge));
    H.charging = false; H.charge = 0;
  }
  void ball;
}

// --- free balls, saves, goals ----------------------------------------------

function resolveFreeBall(M) {
  const ball = M.ball;
  const speed = ballSpeed(ball);
  // A pass arriving: the named receiver collects it; an opponent may cut it out.
  if (ball.passTo) {
    const target = ball.passTo;
    if (dist(ball.x, ball.y, target.x, target.y) < PLAYER_R + 11 && speed < 620) {
      giveBall(M, target);
      if (ball.passTeam === target.club) {
        M.teams[target.club].stats.passes++;
        M.events.push({ type: 'pass', team: target.club, player: target });
      }
      ball.passTo = null;
      return;
    }
    for (const team of [M.homeTeam, M.awayTeam]) {
      if (team.club === ball.passTeam) continue;
      const n = nearestOf(team.players, ball.x, ball.y, true);
      if (n && dist(ball.x, ball.y, n.x, n.y) < PLAYER_R + 5 && speed < 520) {
        giveBall(M, n);
        team.stats.tackles++; // an interception is a win-back
        M.events.push({ type: 'tackle', team: team.club, player: n, interception: true });
        ball.passTo = null;
        return;
      }
    }
    if (speed < 26) ball.passTo = null; // the pass died in the grass
  }
  if (ball.shotBy) return; // shots are settled in checkShotAndGoal
  // Loose ball: anyone close picks it up if it is rolling slowly enough.
  if (speed < 300) {
    for (const team of [M.homeTeam, M.awayTeam]) {
      const n = nearestOf(team.players, ball.x, ball.y, false);
      if (n && dist(ball.x, ball.y, n.x, n.y) < PLAYER_R + 6) { giveBall(M, n); return; }
    }
  }
}

function giveBall(M, p) {
  M.ball.owner = p;
  p.hasBall = true;
  M.ball.lastTouch = p.club;
  M.ball.shotBy = null;
}

function checkShotAndGoal(M) {
  const ball = M.ball;
  if (ball.owner) return;
  // Keeper contact with a live shot.
  if (ball.shotBy) {
    const defTeam = ball.shotTeam === M.homeClub ? M.awayTeam : M.homeTeam;
    const keeper = defTeam.players[0];
    const reach = PLAYER_R + BALL_R + 8 - ball.lift * 7;
    if (dist(ball.x, ball.y, keeper.x, keeper.y) < reach) {
      keeperSave(M, keeper, defTeam);
      return;
    }
    // Off the post: a shot crossing the line plane just outside the mouth.
    for (const gx of [PITCH.x, PITCH_R]) {
      if (Math.abs(ball.x - gx) < 7 && ballSpeed(ball) > 200) {
        const nearPost = Math.min(Math.abs(ball.y - GOAL_TOP), Math.abs(ball.y - GOAL_BOT));
        if (nearPost < 7 && (ball.y < GOAL_TOP - 2 || ball.y > GOAL_BOT + 2)) {
          ball.vx = -ball.vx * 0.45;
          ball.x = gx + (gx === PITCH.x ? 9 : -9);
          clangSound();
          M.events.push({ type: 'post', team: ball.shotTeam });
          ball.shotBy = null;
          return;
        }
      }
    }
    if (ballSpeed(ball) < 170) ball.shotBy = null; // the shot ran out of legs
  }
  // Goal: across a line, inside the mouth. The goal belongs to the team
  // attacking that net — an own goal still counts for them, as it should.
  if ((ball.x < PITCH.x - 2 || ball.x > PITCH_R + 2) && ball.y > GOAL_TOP && ball.y < GOAL_BOT) {
    const goalTeam = ball.x > PITCH_R ? M.homeTeam : M.awayTeam;
    const shooter = ball.shotBy;
    const scorer = shooter && shooter.club === goalTeam.club ? shooter : null;
    scoreGoal(M, goalTeam, scorer);
  }
}

function scoreGoal(M, team, scorer) {
  const ball = M.ball;
  team.score++;
  if (scorer) team.goalsBy[scorer.name] = (team.goalsBy[scorer.name] || 0) + 1;
  const from = ball.shotFrom || { x: ball.x, y: ball.y };
  const attackedRight = team.dir > 0;
  const outsideBox = attackedRight ? from.x < PITCH_R - BOX_DEPTH : from.x > PITCH.x + BOX_DEPTH;
  M.lastGoal = { team: team.club, scorer, minute: matchMinute(M) };
  M.events.push({ type: 'goal', team: team.club, player: scorer, fromOutsideBox: outsideBox });
  M.banner = {
    title: 'GOAL!',
    sub: scorer ? `${scorer.name} ${M.lastGoal.minute}'` : 'Own goal',
    t: CELEBRATE_SECONDS,
  };
  // Track the human side ever trailing by two (Comeback Kings).
  if (M.awayTeam.score - M.homeTeam.score >= 2) M.homeTeam.wasDownByTwo = true;
  erupt(ball.x < CENTER_X ? PITCH.x : PITCH_R);
  cheerSound();
  ball.owner = null;
  M.state = 'celebrate';
  M.stateT = CELEBRATE_SECONDS;
  void ball;
}

// --- restarts ----------------------------------------------------------------

function handleOut(M, side) {
  const ball = M.ball;
  const lastTouch = ball.lastTouch || M.homeClub;
  ball.shotBy = null; ball.passTo = null;
  if (side === 'top' || side === 'bottom') {
    const y = side === 'top' ? PITCH.y + 4 : PITCH_B - 4;
    const x = Math.max(PITCH.x + 20, Math.min(PITCH_R - 20, ball.x));
    const team = M.teams[otherClub(M, lastTouch)];
    placeBallSilent(ball, x, y);
    const owner = nearestOf(team.players, x, y, true);
    if (owner) { owner.x = x; owner.y = y; }
    M.restart = { owner };
    M.state = 'restart'; M.stateT = 0.55;
    M.banner = { title: 'THROW-IN', sub: '', t: 0.55 };
    return;
  }
  // Behind a goal line: corner if the defenders touched it last, else a goal kick.
  const leftGoal = side === 'left';
  const defending = leftGoal ? M.homeTeam : M.awayTeam; // home defends the left goal
  const attacking = leftGoal ? M.awayTeam : M.homeTeam;
  if (lastTouch === defending.club) {
    const cx = leftGoal ? PITCH.x + 5 : PITCH_R - 5;
    const cy = ball.y < CENTER_Y ? PITCH.y + 5 : PITCH_B - 5;
    placeBallSilent(ball, cx, cy);
    const owner = nearestOf(attacking.players, cx, cy, true);
    if (owner) { owner.x = cx; owner.y = cy; }
    M.restart = { owner };
    M.state = 'restart'; M.stateT = 0.7;
    M.banner = { title: 'CORNER', sub: '', t: 0.7 };
  } else {
    const keeper = defending.players[0];
    placeBallSilent(ball, keeperHomeX(defending), CENTER_Y);
    keeper.x = keeperHomeX(defending); keeper.y = CENTER_Y;
    M.restart = { owner: keeper };
    M.state = 'restart'; M.stateT = 0.7;
    M.banner = { title: 'GOAL KICK', sub: '', t: 0.7 };
  }
}

function placeBallSilent(ball, x, y) {
  ball.x = x; ball.y = y; ball.vx = 0; ball.vy = 0; ball.lift = 0; ball.liftV = 0; ball.owner = null;
}

function fullTime(M) {
  M.state = 'fulltime';
  whistle(3);
  const h = M.homeTeam.score, a = M.awayTeam.score;
  M.result = {
    homeScore: h, awayScore: a,
    winner: h === a ? null : (h > a ? M.homeClub : M.awayClub),
    homeAvgStamina: teamAverage(M.homeTeam.players),
  };
  M.events.push({ type: 'fulltime' });
}
