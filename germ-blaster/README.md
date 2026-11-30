# Germ Blaster (game version)

Same faucet + soap flow as `../kids-guide` (follows `../diagram.md`), but the 20-second scrub is a battle:
zombie germs walk toward your hands and **scrubbing fires soap bubbles** that pop them. Each scrub step is a
new wave; step 6 is the boss, King Grime, who falls exactly when the 20 seconds end. Kids can't lose:
zombies stop at the soap shield. Turning the water on mid-scrub freezes everything (timer paused).

Open `index.html` in Chrome. Keys: **hold Space** = water, **tap ↑** = soap, `0` = debug, `m` = mute.
Shared code (hands, Sudsy, faucet, sounds, state machine) is loaded from `../kids-guide/`.
Tuning knobs at the top of `sketch.js`: `SPAWN_EVERY`, `FIRE_EVERY`, `FIRE_RANGE`, `SHIELD_R`.
