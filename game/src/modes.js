// modes.js — the four ways to play Kestrel Cup. One match engine serves them
// all; a mode is a fixture (who, how long, what a win means) plus, for the
// cup, a bracket that remembers how far the Kestrels have climbed.

import { MATCH_SECONDS, GOLDEN_SECONDS } from './config.js';

export const MODES = [
  {
    id: 'quick', name: 'QUICK MATCH', blurb: 'One match against Northgate Rovers. Two minutes, winner takes the bragging rights.',
    opponent: 'northgate', seconds: MATCH_SECONDS,
  },
  {
    id: 'cup', name: 'KESTREL CUP', blurb: 'Three knockout ties: Ember Athletic, Northgate Rovers, then the holders Crownfield FC.',
    opponent: 'ember', seconds: MATCH_SECONDS,
  },
  {
    id: 'shootout', name: 'PENALTY SHOOTOUT', blurb: 'Five kicks each from the spot. Aim with the mouse; read the keeper, or be read.',
    opponent: 'northgate', seconds: 0,
  },
  {
    id: 'golden', name: 'GOLDEN GOAL', blurb: 'Sudden death against Crownfield FC. The first goal wins it — legs burn twice as fast.',
    opponent: 'crownfield', seconds: GOLDEN_SECONDS,
  },
];

export const CUP_ROUNDS = [
  { name: 'QUARTER-FINAL', opponent: 'ember' },
  { name: 'SEMI-FINAL', opponent: 'northgate' },
  { name: 'THE FINAL', opponent: 'crownfield' },
];

// The cup run: which round we are in, and whether the trophy is ours.
export const cup = { round: 0, won: false, active: false };

export function startCup() { cup.round = 0; cup.won = false; cup.active = true; }

export function cupFixture() {
  const r = CUP_ROUNDS[Math.min(cup.round, CUP_ROUNDS.length - 1)];
  return { opponent: r.opponent, roundName: r.name };
}

// After a cup match: returns 'next' | 'won' | 'out'.
export function advanceCup(wonMatch) {
  if (!wonMatch) { cup.active = false; return 'out'; }
  if (cup.round >= CUP_ROUNDS.length - 1) { cup.won = true; cup.active = false; return 'won'; }
  cup.round++;
  return 'next';
}
