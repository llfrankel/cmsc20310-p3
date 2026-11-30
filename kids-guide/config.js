// ---- Everything you might want to tweak lives here ----

const CONFIG = {
  // Makey Makey sends key presses. Holding a circuit closed = key held down.
  // Change these to match how the board is wired.
  WATER_KEYS: [' ', 'w', 'W'],          // faucet circuit (space on the front of the board)
  SOAP_KEYS:  ['ArrowUp', 'p', 'P'],    // soap pump circuit

  // Timings (ms) – these match diagram.md
  MIN_WET_MS:    2000,   // water must run at least this long to count as "wet"
  LONG_WET_MS:   10000,  // still wetting after this -> remind to turn water off
  LATHER_MS:     20000,  // the 20 second scrub
  LONG_RINSE_MS: 15000,  // still rinsing after this -> remind to turn water off
  DONE_MS:       5000,   // celebration screen, then back to idle

  VOICE: true,           // spoken prompts (press M to mute everything)
  SHOW_KEY_HINTS: true,  // keyboard help bar at the bottom (set false for the real Makey Makey demo)
};

// The 6 scrub steps shown during the 20 seconds (WHO hand-washing steps, kid wording).
const STEPS = [
  { title: 'Palm to palm',     tip: 'Rub round and round, like rolling a snowball!', say: 'Rub your palms together!',        anim: 'palms' },
  { title: 'Backs of hands',   tip: 'One hand on top, then switch!',                 say: 'Now scrub the backs of your hands!', anim: 'backs' },
  { title: 'Between fingers',  tip: 'Lace your fingers like a zipper!',              say: 'Lace your fingers together!',      anim: 'between' },
  { title: 'Knuckles',         tip: 'Hook your fingers and wiggle side to side.',    say: 'Scrub your knuckles!',             anim: 'knuckles' },
  { title: 'Thumbs',           tip: 'Grab a thumb and twist. Then the other one!',   say: 'Twist each thumb!',                anim: 'thumbs' },
  { title: 'Fingertips',       tip: 'Tickle your palm with your fingertips!',        say: 'Fingertips in your palm!',         anim: 'tips' },
];

// Text for the simple "Sudsy talks to you" screens.
// mood: happy | oops | cheer     icon: faucet | soap | stars
const SCENES = {
  IDLE:        { title: 'Ready to wash?',      sub: 'Turn on the water to start!',                      say: 'Hi! Turn on the water to wash your hands!',  mood: 'happy', icon: 'faucet' },
  NO_WATER:    { title: 'Water first!',        sub: 'Turn on the water to get your hands wet.',         say: 'Oops! Get your hands wet first.',            mood: 'oops',  icon: 'faucet', warn: true },
  SHORT_WET:   { title: 'A little more water!',sub: 'Turn the water back on. Get your hands all wet.',  say: 'A little more water!',                       mood: 'oops',  icon: 'faucet', warn: true },
  READY_SOAP:  { title: 'Soap time!',          sub: 'Press the soap pump.',                             say: 'Now get some soap!',                         mood: 'happy', icon: 'soap' },
  NO_SOAP:     { title: 'Soap first!',         sub: 'Turn off the water, then press the soap.',         say: 'Wait! Soap first, then water.',              mood: 'oops',  icon: 'soap',   warn: true },
  LATHER_DONE: { title: 'Germs gone!',         sub: 'Turn on the water to rinse off the bubbles.',      say: 'You beat the germs! Now rinse.',             mood: 'cheer', icon: 'faucet' },
  DONE:        { title: 'Squeaky clean!',      sub: 'Great job washing your hands!',                    say: 'Great job! Your hands are squeaky clean!',   mood: 'cheer', icon: 'stars' },
};
