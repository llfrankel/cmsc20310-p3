# Plant scene: water feedback redesign (short design)

**Intent.** Users glance at the screen while washing. Each water phase (wetting, rinsing)
must read the same way in three stages, too little → good → too much. "Good" persists
(answers "can I turn it off now?"), and "too much" is unmistakably bad and escalates.

**Approach (picked).** One gauge for both phases: a visible water line on the soil in the pot,
with a dashed "just right" mark on the pot. Rainbow = good; storm + overflow = too much.
Considered: cumulative drowning driven by wasteMs for the whole wash (rejected: the rinse would
start out looking bad; the puddle already records cumulative waste). Considered: separate cues
per phase (rejected: the two phases must read the same).

| Stage | Wetting | Rinsing | Visual |
|---|---|---|---|
| Too little | WETTING t < MIN_WET | RINSING with bubbles left (t < GOOD_RINSE) | water below mark, slight droop, no rainbow |
| Good | WETTING t ≥ MIN_WET | RINSING t ≥ GOOD_RINSE (last bubble popped) | water at mark, big persistent rainbow, plant upright, one shake |
| Too much | LONG_WET, NO_SOAP, SHORT_LATHER | LONG_RINSE | rainbow gone, stormy sky, water overflows rim into puddle and rises over the plant; all escalate with time in the waste state |

**Bubbles.** At bloom (LATHER_DONE) ~8 soap bubbles sit on the plant. During RINSING they pop
one by one across GOOD_RINSE; the rainbow appears as the last one pops.

**Water off.** Rainbow and water line fade out; overflow drains (per-episode, not cumulative).
The puddle stays as the whole-wash waste record (unchanged, driven by health).

**Constraints.** Scene reads snapshot() only; machine.js unchanged. Big shapes and motion over
small detail. Keep existing decisions (sun arc, shakes, bloom pop, fixed pink flower, small lean).

**Left to the builder.** Exact escalation curve (time to full flood), colors, bubble placement.
