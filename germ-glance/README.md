# Germ Blaster: glance version (v3)

Built from team feedback: people already know *how* to wash, so this version gives **no instructions**
and focuses on **duration** and **water use**, readable without looking closely at the screen.

- **Sound carries the 20 s**: soap starts a song that adds a layer every 4 s and resolves at 20 s.
  Water on mid-scrub = record scratch, music stops, everything freezes.
- **Whole screen = progress**: starts grimy green, gets cleaner as you scrub; thin full-width bar at the bottom.
- **Implied next action**: the faucet or soap you should touch glows; the wrong one flashes red with a bonk.
- **Countdown timer** (top right): 20 tick marks + ring; pause bars when frozen, green check when done.
- **Fishbowl water tank** (top left): a pipe runs from the fish's bowl to the faucet, so running water
  visibly drains the bowl. The fish gets worried while water runs and flops on the sand if it runs dry;
  the bowl refills slowly between washes. End screen: germs blasted + up to 3 water drops.

Keys: hold Space = water, tap ↑ = soap, `0` debug, `m` mute. Shared code loads from `../kids-guide/`.
Timings/thresholds in `config.js`; game tuning at the top of `sketch.js`; song in `music.js`; fishbowl/timer/sink in `hud.js`.
