// config.js — Kestrel Cup: canvas, pitch geometry, timing and tuning constants.
// Every other module reads the pitch from here so the markings, the physics and
// the AI all agree on where the lines are.

// Canvas (logical pixels; the page scales it to fit the window).
export const VIEW_W = 1080;
export const VIEW_H = 720;
export const HUD_H = 64;

// Pitch rectangle (the grass inside the white lines).
export const PITCH = { x: 70, y: 118, w: 940, h: 550 };
export const PITCH_R = PITCH.x + PITCH.w; // right touchline
export const PITCH_B = PITCH.y + PITCH.h; // bottom touchline
export const CENTER_X = PITCH.x + PITCH.w / 2;
export const CENTER_Y = PITCH.y + PITCH.h / 2;

// Goal mouth: centred on each goal line, GOAL_W wide, drawn GOAL_DEPTH outside.
export const GOAL_W = 120;
export const GOAL_DEPTH = 22;
export const GOAL_TOP = CENTER_Y - GOAL_W / 2;
export const GOAL_BOT = CENTER_Y + GOAL_W / 2;

// Marked areas.
export const BOX_DEPTH = 140; // penalty box depth
export const BOX_H = 320; // penalty box height
export const SIX_DEPTH = 55; // six-yard box depth
export const SIX_H = 180; // six-yard box height
export const PEN_SPOT = 95; // penalty spot distance from the goal line
export const CENTER_CIRCLE_R = 72;
export const CORNER_R = 12;

// Players and ball.
export const PLAYER_R = 11;
export const BALL_R = 7;
export const BASE_SPEED = 168; // px per second at pace 5, full stamina
export const SPRINT_MULT = 1.42;
export const CARRIER_MULT = 0.92; // dribbling is a touch slower than running free

// Ball physics.
export const BALL_FRICTION = 1.15; // exponential decay per second on the ground
export const BALL_FRICTION_AIR = 0.35; // a lifted ball keeps its pace longer
export const PASS_SPEED = 430;
export const THROUGH_SPEED = 470;
export const SHOT_MIN_SPEED = 480;
export const SHOT_MAX_SPEED = 880;

// Match timing (real seconds of play).
export const MATCH_SECONDS = 120; // quick match and cup ties
export const GOLDEN_SECONDS = 180; // golden goal cap before the match is drawn
export const COUNTDOWN_SECONDS = 3;
export const CELEBRATE_SECONDS = 2.4;

// Display names for the human club, used across screens.
export const HUMAN_CLUB = 'kestrel';

// Kit colours per club id (shirt, trim, shorts tone for the ring).
export const KITS = {
  kestrel: { shirt: '#f2b01e', trim: '#1c1c22', name: 'KESTREL UNITED' },
  ember: { shirt: '#d8402e', trim: '#ffffff', name: 'EMBER ATHLETIC' },
  northgate: { shirt: '#2e6fd8', trim: '#ffffff', name: 'NORTHGATE ROVERS' },
  crownfield: { shirt: '#2fae5f', trim: '#f7f7f7', name: 'CROWNFIELD FC' },
};
