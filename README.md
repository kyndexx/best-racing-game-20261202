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
