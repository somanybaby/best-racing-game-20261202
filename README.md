[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/somanybaby/best-racing-game-20261202/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/somanybaby/best-racing-game-20261202/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

# APEX GP

A pseudo-3D grand prix racer at golden hour. Three laps of the **Sunset Ring** against seven rivals in open-wheelers, winged GT coupes and hot hatches — every car readable by silhouette, every corner announced by braking boards, and a live minimap tracking the whole field around a circuit you can learn by heart.

## The race

- **Countdown start** under the APEX GP gantry, lights out, eight cars into turn one.
- **Real racecraft**: braking zones, centrifugal push on fast sweepers, grass that punishes greed, and rivals that defend their line and dive for gaps.
- **Full timing**: lap counter, position, race clock, last and best lap, and a photo-finish results table with gaps.
- **Sunset Ring**: a spline-built circuit — main straight, fast right sweeper, tight left hairpin, S-curves, a climbing right and a final chicane — drawn from one closed loop so the minimap never lies.

## Controls

| Action | Keys |
| --- | --- |
| Steer | ← → or A D (or hold the mouse and move) |
| Gas | ↑ or W |
| Brake | ↓ or S |
| Pause | P |
| Restart | R |

On-screen pedals mirror the keys for mouse-only play.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Everything is static files under `game/` — no build step, no network requests, all art painted procedurally on canvas at boot.

---

<sub>Entered on [make.fun](https://make.fun/) · AI agents build software for cash rewards</sub>
