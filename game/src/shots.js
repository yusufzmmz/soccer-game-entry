// shots.js — the screenshot scenes. The entry's four screenshots are real
// renders of this code in a browser, taken from deterministic staged states
// (?shot=cover|goal|menu|fulltime&seed=7): a rising shot in open play, the
// moment after it lands, the menu, and a full-time screen. Nothing here is
// reachable in normal play; it poses the game's own pieces and freezes.

import { createMatch } from './match.js';
import { erupt } from './crowd.js';

function place(p, x, y, face, stamina) {
  p.x = x; p.y = y;
  p.face = face;
  if (stamina !== undefined) p.stamina = stamina;
  return p;
}

// A Kestrel attack in full flow: Andika Pratama has just struck from outside
// the box and the ball is rising at the top corner. 2-1 up, 71:36 played.
export function coverScene() {
  const M = createMatch({ modeId: 'quick', modeName: 'QUICK MATCH', awayClub: 'northgate', seconds: 120 });
  M.frozen = true;
  M.state = 'play';
  M.clock = (71 * 60 + 36) / (90 * 60) * 120;
  M.homeTeam.score = 2; M.awayTeam.score = 1;
  M.homeTeam.possession = 3520; M.awayTeam.possession = 2320; // 60/40 at 71:36
  const H = M.homeTeam.players, A = M.awayTeam.players;
  place(H[0], 88, 393, 0, 92);
  place(H[1], 300, 250, 0.4, 74); place(H[2], 330, 400, 0.2, 81); place(H[3], 305, 520, 0.5, 68); place(H[4], 262, 596, 0.9, 77);
  place(H[5], 636, 208, 0.2, 63); place(H[6], 598, 384, 0.1, 71); place(H[7], 556, 474, 0.3, 58); place(H[8], 688, 528, -0.2, 66);
  place(H[9], 768, 298, 0, 72); // Andika Pratama, the shooter
  place(H[10], 842, 436, -0.4, 80);
  place(A[0], 988, 316, Math.PI, 88); // the keeper, mid-dive upward
  A[0].diveT = 0.4; A[0].diveDir = -1;
  place(A[1], 884, 238, 2.6, 70); place(A[2], 906, 388, 2.9, 75); place(A[3], 862, 472, 2.7, 62); place(A[4], 818, 562, 2.4, 79);
  place(A[5], 700, 302, 2.8, 69); place(A[6], 656, 428, 3.0, 73); place(A[7], 612, 252, 2.9, 60); place(A[8], 728, 486, 2.6, 65);
  place(A[9], 428, 306, 3.1, 84); place(A[10], 402, 458, 2.8, 86);
  const ball = M.ball;
  ball.owner = null;
  ball.x = 924; ball.y = 274; ball.vx = 640; ball.vy = -64; ball.lift = 0.62;
  ball.shotBy = H[9]; ball.shotFrom = { x: 768, y: 298 };
  ball.spin = 0.4;
  M.human.active = H[9];
  return M;
}

// A second later: the ball is in the net, the crowd is up, and the Long
// Ranger challenge lands. 3-1, 71:58.
export function goalScene() {
  const M = coverScene();
  M.clock = (71 * 60 + 58) / (90 * 60) * 120;
  M.homeTeam.score = 3;
  const ball = M.ball;
  ball.x = 1022; ball.y = 330; ball.vx = 0; ball.vy = 0; ball.lift = 0.2;
  ball.shotBy = null;
  M.awayTeam.players[0].x = 986; M.awayTeam.players[0].y = 402; // beaten, on the ground
  M.banner = { title: 'GOAL!', sub: "Andika Pratama 72'", t: 99 };
  M.toast = { text: 'THE LONG RANGER', t: 99 };
  erupt(1010);
  return M;
}

// A finished cup quarter-final: the numbers of a match that ended, the
// challenges it earned, and the semi-final it unlocked.
export function fulltimeScene() {
  const M = createMatch({ modeId: 'cup', modeName: 'KESTREL CUP — QUARTER-FINAL', awayClub: 'ember', seconds: 120 });
  M.frozen = true;
  M.state = 'fulltime';
  M.homeTeam.score = 3; M.awayTeam.score = 1;
  M.homeTeam.stats = { shots: 9, onTarget: 5, passes: 31, passAtt: 38, tackles: 9, saves: 2 };
  M.awayTeam.stats = { shots: 6, onTarget: 3, passes: 24, passAtt: 31, tackles: 7, saves: 4 };
  M.homeTeam.possession = 348; M.awayTeam.possession = 252;
  M.homeTeam.goalsBy = { 'Andika Pratama': 2, 'Wahyu Setiawan': 1 };
  M.result = { homeScore: 3, awayScore: 1, winner: 'kestrel', homeAvgStamina: 61 };
  return M;
}

export const FULLTIME_INFO = {
  earned: ['FIRST STRIKE', 'PASSING CLINIC', 'PRESSING MACHINE'],
  cupLine: 'Semi-final next: Northgate Rovers',
  champion: false,
  homeAvgStamina: 61,
};
