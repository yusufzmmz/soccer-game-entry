// main.js — bootstrap and the screen loop: title, challenges board, a match,
// the shootout, and full time. It also wires the match's event stream into
// the challenges, keeps the toast queue, and serves the deterministic
// screenshot scenes (?shot=...) the entry's screenshots are taken from.

import { VIEW_W, VIEW_H, KITS, MATCH_SECONDS, GOLDEN_SECONDS } from './config.js';
import { initInput, endFrameInput, wasPressed, mouse } from './input.js';
import { initAudio, toggleMute, clickSound, fanfareSound } from './audio.js';
import { buildCrowd, updateCrowd } from './crowd.js';
import { createMatch, updateMatch } from './match.js';
import { createShootout, updateShootout, drawShootout } from './shootout.js';
import { MODES, cup, startCup, cupFixture, advanceCup, CUP_ROUNDS } from './modes.js';
import { CHALLENGES, isDone, onMatchEvent, onFullTime, onCupWon, drainToasts } from './challenges.js';
import { drawMatch } from './render.js';
import { drawTitle, drawChallenges, drawFullTime } from './screens.js';
import { coverScene, goalScene, fulltimeScene, FULLTIME_INFO } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

initInput(canvas);
buildCrowd();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let screen = 'title';
let menuSel = 0;
let match = null;
let shootout = null;
let ftInfo = null;
let startDoneIds = new Set();
let toastQueue = [];
let audioWoken = false;

function wakeAudio() {
  if (!audioWoken) { audioWoken = true; initAudio(); }
}

function startMode(mode) {
  wakeAudio();
  clickSound();
  startDoneIds = new Set(CHALLENGES.filter((c) => isDone(c.id)).map((c) => c.id));
  toastQueue = [];
  if (mode.id === 'shootout') {
    shootout = createShootout(mode.opponent);
    screen = 'shootout';
    return;
  }
  if (mode.id === 'cup') {
    if (!cup.active) startCup();
    const f = cupFixture();
    match = createMatch({ modeId: 'cup', modeName: `KESTREL CUP — ${f.roundName}`, awayClub: f.opponent, seconds: MATCH_SECONDS });
  } else if (mode.id === 'golden') {
    match = createMatch({ modeId: 'golden', modeName: 'GOLDEN GOAL', awayClub: mode.opponent, seconds: GOLDEN_SECONDS, golden: true });
  } else {
    match = createMatch({ modeId: 'quick', modeName: 'QUICK MATCH', awayClub: mode.opponent, seconds: MATCH_SECONDS });
  }
  screen = 'match';
}

// Settle a finished match: full-time challenges, the cup bracket, the info
// the full-time screen shows.
function settleMatch(M) {
  onFullTime(M, M.result.homeAvgStamina);
  const earned = CHALLENGES.filter((c) => isDone(c.id) && !startDoneIds.has(c.id)).map((c) => c.name);
  let cupLine = '';
  let champion = false;
  if (M.modeId === 'cup') {
    const outcome = advanceCup(M.result.winner === M.homeClub);
    if (outcome === 'won') { champion = true; onCupWon(); fanfareSound(); }
    else if (outcome === 'next') {
      const r = CUP_ROUNDS[cup.round];
      cupLine = `${r.name} next: ${KITS[r.opponent].name}`;
    } else cupLine = 'Out of the cup — the run ends here.';
  }
  if (M.modeId === 'golden') {
    cupLine = M.result.winner === M.homeClub ? 'The golden goal is yours.' : M.result.winner ? 'Beaten to the golden goal.' : 'No golden goal — honours even.';
  }
  ftInfo = { earned, cupLine, champion, homeAvgStamina: M.result.homeAvgStamina };
}

function drainMatchEvents(M) {
  for (const ev of M.events) {
    onMatchEvent(M, ev);
    if (ev.type === 'fulltime' && !M.settled) { M.settled = true; settleMatch(M); }
  }
  M.events.length = 0;
  for (const c of drainToasts()) toastQueue.push(c.name);
  if (!M.toast && toastQueue.length) M.toast = { text: toastQueue.shift(), t: 2.8 };
  if (M.toast) { M.toast.t -= 1 / 60; if (M.toast.t <= 0) M.toast = null; }
}

function frame(now) {
  const t = now / 1000;
  const dt = Math.min(0.033, frame.last ? (now - frame.last) / 1000 : 0.016);
  frame.last = now;
  if (mouse.clicked) wakeAudio();
  if (wasPressed('m')) toggleMute();

  if (shot) return shotFrame(t);

  if (screen === 'title') {
    if (wasPressed('ArrowUp') || wasPressed('w')) { menuSel = (menuSel + MODES.length - 1) % MODES.length; clickSound(); }
    if (wasPressed('ArrowDown') || wasPressed('s')) { menuSel = (menuSel + 1) % MODES.length; clickSound(); }
    if (wasPressed('v')) screen = 'challenges';
    if (wasPressed('Enter')) startMode(MODES[menuSel]);
    drawTitle(ctx, menuSel, t);
  } else if (screen === 'challenges') {
    if (wasPressed('Escape') || wasPressed('v') || wasPressed('Enter')) screen = 'title';
    drawChallenges(ctx);
  } else if (screen === 'shootout') {
    updateShootout(shootout, dt);
    if (shootout.done && wasPressed('Enter')) screen = 'title';
    drawShootout(ctx, shootout, t);
  } else if (screen === 'match') {
    if (wasPressed('p') && match.state === 'play') match.paused = !match.paused;
    updateMatch(match, dt);
    updateCrowd(dt);
    drainMatchEvents(match);
    if (match.state === 'fulltime') {
      drawFullTime(ctx, match, ftInfo || { earned: [], cupLine: '', champion: false, homeAvgStamina: 0 });
      if (wasPressed('Enter')) screen = 'title';
    } else {
      drawMatch(ctx, match, t);
    }
  }
  endFrameInput();
  requestAnimationFrame(frame);
}

// The screenshot scenes: frozen renders of the game's own pieces.
let shotMatch = null;
function shotFrame(t) {
  if (shot === 'menu') {
    drawTitle(ctx, 1, t);
  } else if (shot === 'fulltime') {
    if (!shotMatch) shotMatch = fulltimeScene();
    drawFullTime(ctx, shotMatch, FULLTIME_INFO);
  } else {
    if (!shotMatch) shotMatch = shot === 'goal' ? goalScene() : coverScene();
    updateCrowd(0.016);
    drawMatch(ctx, shotMatch, t);
  }
  window.__shotReady = true;
  endFrameInput();
  requestAnimationFrame(frame);
}

// A small handle for automated playtests: the current screen and match.
window.__kestrel = { get screen() { return screen; }, get match() { return match; }, get shootout() { return shootout; }, get cup() { return cup; } };

requestAnimationFrame(frame);
