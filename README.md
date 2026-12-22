# Senja Sprint GP — best-kart-racer-game-20261222-1600

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/mbahjito087-stack/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/mbahjito087-stack/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A sunset kart racer in a single canvas: eight karts on the grid at Mango Bay,
three laps of palm sweepers, harbour esses, a lantern hairpin and a lighthouse
climb — all under a big dusk sun. You start last. Hunt the pack down with
drifts, boost pads and whatever the item crates hand you, and cross the
checkered line first.

Everything is original and drawn in code: no image, font or sound assets, no
libraries, no network requests. The engine hum, countdown beeps, item jingles
and finish fanfare are synthesized with WebAudio.

## Run it

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080 in desktop Chrome
```

Or simply open `game/index.html` in a browser. To produce the make.fun
dossier the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

| Input | Action |
| --- | --- |
| W / ↑ | Accelerate (hold through the countdown for a launch boost) |
| S / ↓ | Brake, then reverse |
| A D / ← → | Steer |
| Shift (held while steering) | Drift — release to fire the mini-boost |
| Space / E | Use the item you are holding |
| P / Esc | Pause |
| R | Restart the race |
| M | Mute |
| Mouse | Start, pause, sound and race-again buttons |

## What's in the race

- **8 racers, 3 laps** — you plus seven named rivals (Kala, Bima, Sinta, Raka,
  Dewi, Galih, Nara), each with their own colours, skill and nerve. They follow
  racing lines, brake for curves, dodge peels, grab crates and use items on you.
- **Item crates** float in rows across the track. The roulette deals a
  **Rocket Boost**, a **Senja Star** (fast, glowing, spins rivals on contact),
  a **Bubble Shield** (blocks one hit), or a **Mango Peel** to drop behind you.
  Crates favour comeback tools when you are running at the back.
- **Drifting** charges a meter; release Shift at speed for a mini-boost, with
  tyre smoke and a DRIFT READY call-out at full charge.
- **Boost pads** glow on corner insides and the home straight — the brave
  racing line pays. Sand and grass beyond the rumble strips drag you down.
- **Full HUD**: lap counter with race/best/lap times, live position and
  standings, circuit minimap with every kart, item slot, and a speedometer
  with the drift meter.
- **Finish**: checkered line under the Senja Sprint GP arch, confetti, a
  three-kart podium and the full results table. First place is very winnable —
  and very losable if you eat a mango peel on the final lap.

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/config.js` — road geometry, racers, items, tuning
- `game/src/track.js` — the Mango Bay circuit: curves, hills, scenery, crates, pads
- `game/src/kartArt.js` — karts, crates, peels and item icons, drawn from shapes
- `game/src/scenery.js` — palms, lanterns, billboards, grandstand, start banner
- `game/src/render.js` — pseudo-3D road renderer, HUD, menu, podium
- `game/src/main.js` — race logic: driving, drifting, items, rival AI, laps
- `game/src/audio.js` — WebAudio engine and effects synth
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged
- `screenshots/` — four real renders of the game (`?shot=cover|race|item|finish`)

## License

MIT — see [LICENSE](LICENSE).

---

Built for the [make.fun](https://make.fun) kart racer bounty. New to make.fun?
Join with referral code **2behakk4**: https://make.fun/r/2behakk4
