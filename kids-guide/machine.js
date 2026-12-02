// State machine that follows diagram.md exactly.
// W = water (faucet circuit), P = soap pump. "0→1" = key pressed, "1→0" = key released.

class WashMachine {
  constructor(cfg, onEnter) {
    this.cfg = cfg;
    this.onEnter = onEnter || (() => {});
    this.state = 'IDLE';
    this.enteredAt = performance.now();
    this.lather = 0;      // ms of scrubbing so far (pauses in SHORT_LATHER)
    this.water = false;
    this.soap = false;
  }

  timeIn() { return performance.now() - this.enteredAt; }

  go(next) {
    const prev = this.state;
    this.state = next;
    this.enteredAt = performance.now();
    this.onEnter(next, prev);
  }

  setWater(on) {
    if (on === this.water) return;
    this.water = on;
    this.event(on ? 'W_ON' : 'W_OFF');
  }

  setSoap(on) {
    if (on === this.soap) return;
    this.soap = on;
    if (on) this.event('P_ON');
  }

  event(e) {
    const t = this.timeIn();
    switch (this.state) {
      case 'IDLE':
        if (e === 'W_ON') this.go('WETTING');
        else if (e === 'P_ON') this.go('NO_WATER');
        break;
      case 'NO_WATER':
        if (e === 'W_ON') this.go('WETTING');
        break;
      case 'WETTING':
        if (e === 'W_OFF') this.go(t >= this.cfg.MIN_WET_MS ? 'READY_SOAP' : 'SHORT_WET');
        break;
      case 'SHORT_WET':
        if (e === 'W_ON') this.go('WETTING');
        break;
      case 'LONG_WET':
        if (e === 'W_OFF') this.go('READY_SOAP');
        break;
      case 'READY_SOAP':
        if (e === 'P_ON') { this.lather = 0; this.go('LATHERING'); }
        else if (e === 'W_ON') this.go('NO_SOAP');
        break;
      case 'NO_SOAP':
        if (e === 'W_OFF') this.go('READY_SOAP');
        break;
      case 'LATHERING':
        if (e === 'P_ON') { this.lather = 0; this.go('LATHERING'); }   // more soap = restart timer
        else if (e === 'W_ON') this.go('SHORT_LATHER');                // pause timer
        break;
      case 'SHORT_LATHER':
        if (e === 'W_OFF') this.go('LATHERING');                       // resume timer
        break;
      case 'LATHER_DONE':
        if (e === 'P_ON') { this.lather = 0; this.go('LATHERING'); }
        else if (e === 'W_ON') this.go('RINSING');
        break;
      case 'RINSING':
      case 'LONG_RINSE':
        if (e === 'W_OFF') this.go('DONE');
        break;
      case 'DONE':
        if (e === 'W_ON') this.go('WETTING');
        break;
    }
  }

  // Call every frame with elapsed ms.
  update(dt) {
    const t = this.timeIn();
    switch (this.state) {
      case 'LATHERING':
        this.lather += dt;
        if (this.lather >= this.cfg.LATHER_MS) { this.lather = this.cfg.LATHER_MS; this.go('LATHER_DONE'); }
        break;
      case 'WETTING':
        if (t >= this.cfg.LONG_WET_MS) this.go('LONG_WET');
        break;
      case 'RINSING':
        if (t >= this.cfg.LONG_RINSE_MS) this.go('LONG_RINSE');
        break;
      case 'DONE':
        if (t >= this.cfg.DONE_MS) this.go('IDLE');
        break;
    }
  }
}
