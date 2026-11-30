// Germ Blaster: glance version. No instructions; sound + screen colour carry the 20 seconds.

const CONFIG = {
  WATER_KEYS: [' ', 'w', 'W'],          // faucet circuit (hold = water running)
  SOAP_KEYS:  ['ArrowUp', 'p', 'P'],    // soap pump circuit

  // Timings (ms): match diagram.md
  MIN_WET_MS:    2000,
  LONG_WET_MS:   10000,
  LATHER_MS:     20000,
  LONG_RINSE_MS: 15000,
  DONE_MS:       6000,

  // Water use: drops (stars) earned for total water-on time in one wash
  WATER_TANK_MS: 18000,                 // tank is empty after this much running water
  DROP_THRESHOLDS_MS: [9000, 13000, 18000],  // used <= 9s: 3 drops, <= 13s: 2, <= 18s: 1

  VOICE: false,           // this version speaks no instructions
  SHOW_KEY_HINTS: true,   // keyboard help bar (set false for the Makey Makey demo)
};
