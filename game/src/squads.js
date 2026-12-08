// squads.js — the four fictional clubs of Kestrel Cup: 44 named players in a
// 4-4-2, each with a role and pace / passing / shooting ratings (1-10).
// Home positions are fractions of the pitch (0..1) for a team attacking right;
// match.js mirrors them for a team attacking left.

// Formation slots: [role, x, y] with x measured from the club's own goal.
const FORMATION = [
  ['GK', 0.045, 0.50],
  ['LB', 0.20, 0.16], ['CB', 0.16, 0.40], ['CB', 0.16, 0.62], ['RB', 0.20, 0.84],
  ['LM', 0.42, 0.14], ['CM', 0.38, 0.40], ['CM', 0.38, 0.62], ['RM', 0.42, 0.86],
  ['ST', 0.62, 0.38], ['ST', 0.66, 0.62],
];

// Each squad lists its eleven in formation order: [name, pace, pass, shot].
const SQUADS = {
  kestrel: [
    ['Bimo Prasetyo', 5, 6, 2], ['Raka Wibowo', 7, 6, 3], ['Dimas Saputra', 5, 5, 3],
    ['Yoga Firmansyah', 6, 5, 2], ['Eko Nugroho', 7, 6, 3], ['Rizky Ramadhan', 8, 8, 5],
    ['Fajar Hidayat', 6, 8, 5], ['Gilang Permana', 7, 7, 6], ['Wahyu Setiawan', 8, 7, 5],
    ['Andika Pratama', 9, 7, 9], ['Bagas Kurniawan', 8, 6, 8],
  ],
  ember: [
    ['Tomas Hale', 5, 6, 2], ['Marcus Reed', 6, 5, 3], ['Jonah Fields', 5, 5, 3],
    ['Peter Lindqvist', 6, 5, 2], ['Samuel Adeyemi', 7, 6, 3], ['Carlos Mendez', 7, 7, 5],
    ['Henrik Voss', 6, 7, 5], ['Liam Doyle', 7, 6, 5], ['Andre Boateng', 8, 6, 5],
    ['Viktor Petrov', 8, 6, 9], ['Danny Kowalczyk', 8, 6, 8],
  ],
  northgate: [
    ['Oliver Grant', 5, 6, 2], ['Ben Achebe', 7, 6, 3], ['Chris Donnelly', 5, 5, 3],
    ['Mats Johansson', 6, 5, 2], ['Ryan O’Neill', 7, 6, 3], ['Felix Wagner', 7, 7, 5],
    ['George Mensah', 7, 7, 5], ['Ivan Horvat', 6, 7, 6], ['Jack Pemberton', 8, 7, 5],
    ['Lucas Meyer', 9, 7, 9], ['Nathan Brooks', 8, 6, 8],
  ],
  crownfield: [
    ['Hugo Almeida', 6, 7, 2], ['Rafael Duarte', 7, 6, 4], ['Stefan Kovac', 6, 6, 3],
    ['David Mwangi', 6, 6, 3], ['Erik Janssen', 7, 6, 3], ['Pablo Herrera', 8, 8, 6],
    ['Kwame Asante', 7, 8, 6], ['Leon Fischer', 8, 7, 6], ['Marco Bellini', 8, 8, 6],
    ['Gabriel Santos', 9, 8, 10], ['Aleksandar Iliev', 9, 7, 9],
  ],
};

// Difficulty per club: speed of thought and body for the CPU brain.
export const CLUB_TIER = { kestrel: 1.0, ember: 0.86, northgate: 1.0, crownfield: 1.16 };

export const CLUB_BLURB = {
  kestrel: 'Your club. Young, quick, and built to press.',
  ember: 'Quarter-final guests. Organised, patient, hard to break down.',
  northgate: 'Semi-final regulars. Evenly matched with the Kestrels.',
  crownfield: 'The holders. Fastest attack in the cup and a wall behind it.',
};

// Build the eleven player records for a club attacking in `dir` (+1 right, -1 left).
export function buildSquad(clubId, dir) {
  return SQUADS[clubId].map(([name, pace, pass, shot], i) => {
    const [role, fx, fy] = FORMATION[i];
    return {
      club: clubId, name, role, number: i + 1,
      pace, pass, shot,
      homeFx: dir > 0 ? fx : 1 - fx, homeFy: fy,
      x: 0, y: 0, vx: 0, vy: 0, face: dir > 0 ? 0 : Math.PI,
      stamina: 100, stun: 0, isKeeper: role === 'GK',
      hasBall: false, diveT: 0, diveDir: 0,
    };
  });
}

export function squadNames(clubId) {
  return SQUADS[clubId].map((s) => s[0]);
}

export function allPlayerCount() {
  return Object.values(SQUADS).reduce((n, s) => n + s.length, 0);
}
