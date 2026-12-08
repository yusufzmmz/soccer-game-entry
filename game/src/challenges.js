// challenges.js — ten named challenges that span every mode. They are the
// game's memory: scoring first, scoring from range, pressing the ball back,
// keeping legs fresh, lifting the cup. Each is checked against the match
// events and the full-time stats; completing one raises a toast in play and
// ticks it off on the challenges screen for the rest of the session.

export const CHALLENGES = [
  { id: 'first', name: 'FIRST STRIKE', desc: 'Score the opening goal of a match.' },
  { id: 'brace', name: 'BRACE YOURSELF', desc: 'Score 2 goals in one match.' },
  { id: 'hattrick', name: 'HAT-TRICK HERO', desc: 'Score 3 goals in one match.' },
  { id: 'ranger', name: 'THE LONG RANGER', desc: 'Score from outside the penalty box.' },
  { id: 'clinic', name: 'PASSING CLINIC', desc: 'Complete 25 passes in one match.' },
  { id: 'press', name: 'PRESSING MACHINE', desc: 'Win the ball back 8 times in one match.' },
  { id: 'sheet', name: 'CLEAN SHEET', desc: 'Win a match without conceding.' },
  { id: 'comeback', name: 'COMEBACK KINGS', desc: 'Win a match after trailing by 2 goals.' },
  { id: 'legs', name: 'IRON LEGS', desc: 'Finish a match with team stamina at 55% or better.' },
  { id: 'cup', name: 'CUP CHAMPION', desc: 'Lift the Kestrel Cup.' },
];

const done = new Set();
let toastQueue = [];

export function resetChallenges() { done.clear(); toastQueue = []; }
export function isDone(id) { return done.has(id); }
export function doneCount() { return done.size; }
export function drainToasts() { const t = toastQueue; toastQueue = []; return t; }

function complete(id) {
  if (done.has(id)) return;
  done.add(id);
  const c = CHALLENGES.find((x) => x.id === id);
  if (c) toastQueue.push(c);
}

// Live-event checks, called from match.js as events land. `M` is the match.
export function onMatchEvent(M, ev) {
  if (ev.team !== M.homeClub) return;
  const home = M.teams[M.homeClub];
  if (ev.type === 'goal') {
    if (home.score === 1 && M.teams[M.awayClub].score === 0) complete('first');
    const byScorer = ev.player ? (home.goalsBy[ev.player.name] || 0) : 0;
    if (byScorer >= 2) complete('brace');
    if (byScorer >= 3) complete('hattrick');
    if (ev.fromOutsideBox) complete('ranger');
  }
  if (ev.type === 'tackle') {
    if (home.stats.tackles >= 8) complete('press');
  }
  if (ev.type === 'pass') {
    if (home.stats.passes >= 25) complete('clinic');
  }
}

// Full-time checks: the ones only a finished match can settle.
export function onFullTime(M, homeAvgStamina) {
  const home = M.teams[M.homeClub];
  const away = M.teams[M.awayClub];
  if (home.score > away.score) {
    if (away.score === 0) complete('sheet');
    if (home.wasDownByTwo) complete('comeback');
    if (homeAvgStamina >= 55) complete('legs');
  }
}

export function onCupWon() { complete('cup'); }
