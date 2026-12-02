[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/kyndexx/best-racing-game-20261202/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/kyndexx/best-racing-game-20261202/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Lantern Delta Rally

A top-down night sprint on the Trident Canal. Three lantern harbors, a bridge finish, and a field of four skiffs. Clear three laps.

## Play

```bash
node serve.ts
```

Open http://localhost:8080

- Click, Enter, or Space on the title to start
- WASD or the arrow keys to drive. Space drifts. R restarts
- Mouse: steer toward the pointer, hold the left button to accelerate, right button to brake
- Leave the causeway too long and the canal sinks you

## Hand in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Stills of the running race are `?shot=start`, `?shot=play`, `?shot=finish`, and `?shot=settle` (see `shots.json`).

Entry for the make.fun bounty [Make the best racing game](https://make.fun/bounty/best-racing-game-20261202-2000).
