# soccer-game-entry

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yusufzmmz/soccer-game-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yusufzmmz/soccer-game-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Kestrel Cup**: a complete eleven-a-side soccer game that runs in a desktop browser from static files, no network request. **44 named players** across four fictional clubs — Kestrel United (yours, gold), Ember Athletic, Northgate Rovers and the holders Crownfield FC — each rated for pace, passing and shooting, all in a 4-4-2. You move one player and the team shapes around you: pass on the ground or thread it through, press and tackle, hold to charge a shot that rises, and watch stamina drain decide the last ten minutes — a tired striker's shot slows and skews, a tired press arrives late. The scoreboard carries the score, a real 90:00 match clock, possession and both teams' legs, and the crowd shimmers all match and erupts when the ball crosses the line. Every sound — whistle, kicks, the post's clang, the roar — is synthesised WebAudio; there are no audio files.

**4 modes.** A two-minute **Quick Match** against Northgate Rovers. The **Kestrel Cup**: three knockout ties — Ember Athletic, Northgate Rovers, then Crownfield FC, whose players are a tier stronger. A **Penalty Shootout**: five kicks each, aim with the mouse and read the keeper, then dive with A/D when they shoot. **Golden Goal**: sudden death against Crownfield with stamina burning twice as fast — the first goal wins it. **10 challenges** track how you play across every mode: FIRST STRIKE, BRACE YOURSELF, HAT-TRICK HERO, THE LONG RANGER (score from outside the penalty box), PASSING CLINIC (25 completed passes), PRESSING MACHINE (8 tackles and interceptions), CLEAN SHEET, COMEBACK KINGS (win after trailing by two), IRON LEGS (finish with the team's stamina averaging 55% or more) and CUP CHAMPION. Kick-offs, throw-ins, corners and goal kicks all restart properly; a match always ends, with a full-time screen of shots, passes, tackles, saves, possession and your scorers.

## Controls

- **Move:** WASD or arrow keys · **Shift** sprint (burns stamina)
- **Aim:** mouse · **X** or click ground pass · **C** through ball · **Z** hold and release to shoot — and to tackle when defending
- **Q** switch player · **P** pause · **M** sound · **Enter** start / confirm · **V** challenges board

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and press Enter to play.

## Layout

`game/` is plain static files — open `game/index.html` from any static server. The source is split one job per file under `game/src/`: `config.js` (pitch geometry, tuning, club kits), `squads.js` (the four clubs, the 44 named players, the formation), `input.js` (keyboard and mouse), `ball.js` (ball physics, lift and dribbling), `players.js` (movement, separation, tackling), `passing.js` (choosing and playing a pass), `shooting.js` (the charged shot), `goalkeeper.js` (positioning, saves, distribution), `cpu.js` (the opposing team's brain), `stamina.js` (legs: drain, recovery, what tired players lose), `match.js` (the match itself: clock, goals, restarts, full time), `modes.js` (the four modes and the cup bracket), `challenges.js` (the ten challenges), `crowd.js` (the crowd and its eruptions), `pitch.js` (the marked pitch and goals), `render.js` (the match view and the scoreboard), `shootout.js` (the penalty shootout), `screens.js` (title, challenges board, full time), `audio.js` (every sound, synthesised), `shots.js` (the screenshot scenes) and `main.js` (bootstrap and the screen loop). `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bnx8bqjv&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
