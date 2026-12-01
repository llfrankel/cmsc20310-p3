// Unguided assessment. Shared sensors, independent observation logic.
const el = id => document.getElementById(id);
const clamp = x => Math.max(0, Math.min(1, x));
const sec = ms => (ms / 1000).toFixed(1);
const WASTE_LIMIT = 10000;
let screen = 'start', trial, lastSample, previous, tips = [], page = 0;
const TIPS_PER_PAGE = 2;

function readSensors() {
    updateSensors();
    return { water: W, soap: P, hands: H };
}
function showScreen(name) {
    screen = name;
    for (const id of ['start', 'progress', 'results', 'feedback']) {
        el(id).hidden = id !== name;
    }
}
function setup() {
    noCanvas();
    stateStart = lastUpdate = millis();
    el('start-button').onclick = startAssessment;
    el('done-button').onclick = finishAssessment;
    for (const id of ['reset-button', 'retry-button', 'feedback-retry']) {
        el(id).onclick = resetAssessment;
    }
    el('feedback-button').onclick = () => { page = 0; renderTips(); showScreen('feedback'); };
    el('score-button').onclick = () => showScreen('results');
    el('prev-button').onclick = () => { if (page > 0) { page--; renderTips(); } };
    el('next-button').onclick = () => { if (page + 1 < pageCount()) { page++; renderTips(); } };
    showScreen('start');
}
function draw() {
    const input = readSensors();
    if (screen === 'progress') record(input, performance.now());
}
function startAssessment() {
    if (screen !== 'start') return;
    // Preserve faucet state and current contact synchronization.
    previous = readSensors();
    trial = { wet: 0, wetWater: 0, scrub: 0, rinse: 0, rinseWater: 0,
        totalWater: 0, waste: 0, noHands: 0, soap: false, soapEarly: false,
        soapWater: false, rinsing: false, earlyRinse: false, leftOn: false };
    lastSample = performance.now();
    showScreen('progress');
}
function record(input, now) {
    const dt = Math.max(0, now - lastSample);
    lastSample = now;
    const a = trial;
    // Attribute the elapsed interval to the previous input and phase.
    if (previous.water) {
        a.totalWater += dt;
        if (!previous.hands) a.noHands += dt;
        let allowed = 0;
        if (!a.soap) {
            allowed = Math.max(0, MAX_WET_TIME - a.wetWater);
            a.wetWater += dt;
            if (previous.hands) a.wet += dt;
        } else if (a.rinsing) {
            allowed = Math.max(0, MAX_RINSE_TIME - a.rinseWater);
            a.rinseWater += dt;
            if (previous.hands) a.rinse += dt;
        }
        a.waste += previous.hands ? Math.max(0, dt - allowed) : dt;
    } else if (a.soap && !a.rinsing) {
        a.scrub += dt;
    }
    if (input.soap && !previous.soap && !a.soap) {
        a.soap = true;
        a.soapEarly = a.wet < MIN_WET_TIME;
        a.soapWater = input.water;
    }
    // As before, first detected water-and-hands interval after soap is inferred rinse.
    if (a.soap && !a.rinsing && input.water && input.hands) {
        a.rinsing = true;
        a.earlyRinse = a.scrub < LATHER_TIME;
    }
    previous = input;
}
function calculateScore(a) {
    const rows = [
        ['Wetting', 15 * clamp(a.wet / MIN_WET_TIME), 15],
        ['Soap', a.soap ? 10 + (a.soapEarly ? 0 : 5) + (a.soapWater ? 0 : 5) : 0, 20],
        ['Scrubbing', 30 * clamp(a.scrub / LATHER_TIME), 30],
        ['Rinsing', 25 * clamp(a.rinse / MIN_RINSE_TIME), 25],
        ['Water conservation', a.totalWater > 0 ? 10 * clamp(1 - a.waste / WASTE_LIMIT) : 0, 10]
    ];
    return rows.map(([name, points, max]) => ({name, points: Math.round(points), max}));
}
function makeTips(a) {
    const out = [];
    const add = (title, detail) => out.push({title, detail});
    if (a.wet < MIN_WET_TIME) add('Wet your hands first', `Detected wetting: ${sec(a.wet)} s. Wet your hands before applying soap.`);
    if (!a.soap) add('Use soap', 'No soap press was detected. Apply soap after wetting your hands.');
    else if (a.soapWater) add('Turn off the faucet', 'Water was running when soap was detected. Turn it off before lathering to save water.');
    if (a.soap && a.scrub < LATHER_TIME) add('Allow more time for scrubbing', `Estimated scrubbing interval: ${sec(a.scrub)} s. Scrub for at least 20 seconds before rinsing.`);
    if (a.soap && a.rinse < MIN_RINSE_TIME) add('Rinse thoroughly', `Detected rinsing: ${sec(a.rinse)} s. Rinse under running water until soap is removed.`);
    if (a.waste >= 1) {
        let detail = `Estimated waste: ${(a.waste / 1000 * FLOW_RATE_LPS).toFixed(2)} L. `;
        if (a.noHands >= 1000) detail += `Water ran ${sec(a.noHands)} s without detected hands. `;
        detail += 'Turn off the faucet when water is not needed.';
        add('Reduce water waste', detail);
    }
    if (a.leftOn) add('Turn off the faucet when finished', 'The faucet was still on when you ended the assessment.');
    if (!a.soap && a.totalWater === 0) add('Complete a washing attempt', 'No faucet use or soap press was recorded. Try again with the prototype.');
    if (!out.length) out.push({title: 'All measured targets met', detail: 'No improvements were identified from the recorded sensor data.', good: true});
    return out;
}
function finishAssessment() {
    if (screen !== 'progress') return;
    const input = readSensors();
    record(input, performance.now());
    trial.leftOn = input.water;
    const rows = calculateScore(trial);
    const score = rows.reduce((sum, row) => sum + row.points, 0);
    el('score-number').textContent = score;
    const rating = score >= 90 ? ['Excellent', '#62cf94'] : score >= 75 ? ['Good', '#a8d675'] : score >= 60 ? ['Needs improvement', '#e6c365'] : ['Keep practicing', '#ff8c8c'];
    el('score-rating').textContent = rating[0];
    el('score-rating').style.color = el('score-number').style.color = rating[1];
    const breakdown = el('breakdown');
    breakdown.replaceChildren();
    for (const row of rows) {
        const item = document.createElement('div');
        const label = document.createElement('div'); label.className = 'row-label';
        const name = document.createElement('span'); name.textContent = row.name;
        const points = document.createElement('span'); points.textContent = `${row.points} / ${row.max}`;
        label.append(name, points);
        const track = document.createElement('div'); track.className = 'track';
        const bar = document.createElement('div'); bar.className = 'fill';
        bar.style.width = `${row.points / row.max * 100}%`;
        bar.style.background = row.points === row.max ? '#62cf94' : '#e6c365';
        track.append(bar); item.append(label, track); breakdown.append(item);
    }
    el('water-used').textContent = `Water used: ${(trial.totalWater / 1000 * FLOW_RATE_LPS).toFixed(2)} L`;
    el('water-wasted').textContent = `Water wasted: ${(trial.waste / 1000 * FLOW_RATE_LPS).toFixed(2)} L`;
    tips = makeTips(trial); page = 0;
    showScreen('results');
}
function pageCount() { return Math.max(1, Math.ceil(tips.length / TIPS_PER_PAGE)); }
function renderTips() {
    const cards = el('feedback-cards'); cards.replaceChildren();
    for (const tip of tips.slice(page * TIPS_PER_PAGE, (page + 1) * TIPS_PER_PAGE)) {
        const card = document.createElement('article'); card.className = tip.good ? 'tip good' : 'tip';
        const title = document.createElement('h2'); title.textContent = tip.title;
        const detail = document.createElement('p'); detail.textContent = tip.detail;
        card.append(title, detail); cards.append(card);
    }
    el('page-number').textContent = `Page ${page + 1} of ${pageCount()}`;
    el('prev-button').disabled = page === 0;
    el('next-button').disabled = page + 1 >= pageCount();
}
function resetAssessment() {
    trial = null; tips = []; page = 0;
    resetHandDetection();
    showScreen('start');
}
document.addEventListener('keydown', event => {
    if (event.code === RESET_KEY && !event.repeat) resetAssessment();
});
