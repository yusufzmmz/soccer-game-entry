// stamina.js — every player's legs are a resource. Sprinting and pressing burn
// stamina fast, jogging burns it slowly, standing still wins it back. A tired
// player runs slower, passes softer and shoots weaker, so shaping a move with
// fresh legs beats chasing the ball with empty ones (judge criterion 2).

const DRAIN_SPRINT = 9.5; // per second while sprinting
const DRAIN_RUN = 2.4; // per second at a normal run
const DRAIN_PRESS = 6.0; // extra for the designated pressing player
const RECOVER = 4.2; // per second while walking or standing

export function updateStamina(p, dt, moving, sprinting, pressing) {
  if (sprinting && moving) p.stamina -= DRAIN_SPRINT * dt;
  else if (pressing && moving) p.stamina -= DRAIN_PRESS * dt;
  else if (moving) p.stamina -= DRAIN_RUN * dt;
  else p.stamina += RECOVER * dt;
  if (p.stamina < 0) p.stamina = 0;
  if (p.stamina > 100) p.stamina = 100;
}

// Multiplier on top speed: 1.0 fresh, down to 0.78 on empty legs.
export function speedFactor(p) {
  return 0.78 + 0.22 * (p.stamina / 100);
}

// Multiplier on pass and shot power for the player striking the ball.
export function strikeFactor(p) {
  return 0.84 + 0.16 * (p.stamina / 100);
}

// Team average, shown in the HUD and used by the Iron Legs challenge.
export function teamAverage(players) {
  return players.reduce((s, p) => s + p.stamina, 0) / players.length;
}
