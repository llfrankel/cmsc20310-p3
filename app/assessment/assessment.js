
// ================================
// ASSESSMENT CONFIGURATION
// ================================

const SCORE_WET = 15;
const SCORE_SOAP = 20;
const SCORE_SCRUB = 30;
const SCORE_RINSE = 25;
const SCORE_CONSERVATION = 10;

// Ten seconds of wasted water loses
// all conservation points.
const WASTE_LIMIT = 10000;


// ================================
// ASSESSMENT VARIABLES
// ================================

let assessmentFinished = false;

let bestWetTime = 0;
let bestRinseTime = 0;

let soapApplied = false;
let incorrectSoapCount = 0;

let wetRetries = 0;
let rinseRetries = 0;

let scrubInterruptions = 0;
let longWetOccurred = false;
let longRinseOccurred = false;

let previousAssessmentState = "IDLE";
let previousAssessmentSoap = false;


// ================================
// P5 SETUP
// ================================

function setup() {
    noCanvas();

    stateStart = millis();
    lastUpdate = millis();

    document
        .getElementById("finish-button")
        .addEventListener("click", finishAssessment);

    document
        .getElementById("reset-button")
        .addEventListener("click", resetAssessment);

    document
        .getElementById("retry-button")
        .addEventListener("click", resetAssessment);

    resetAssessment();
}


// ================================
// MAIN UPDATE LOOP
// ================================

function draw() {
    updateSensors();

    if (assessmentFinished) {
        return;
    }

    // Save the old state and soap edge.
    let oldState = state;

    let soapPressed =
        P && !previousAssessmentSoap;

    // Track the best attempt before the
    // state machine can reset phase timers.
    bestWetTime = Math.max(
        bestWetTime,
        wetTime
    );

    bestRinseTime = Math.max(
        bestRinseTime,
        rinseTime
    );

    updateMachine();

    trackAssessment(
        oldState,
        soapPressed
    );

    updateLiveDisplay();
}


// ================================
// TRACK PERFORMANCE
// ================================

function trackAssessment(oldState, soapPressed) {
    bestWetTime = Math.max(
        bestWetTime,
        wetTime
    );

    bestRinseTime = Math.max(
        bestRinseTime,
        rinseTime
    );

    // Soap accepted at the correct stage.
    if (
        oldState === "READY_SOAP" &&
        state === "LATHERING"
    ) {
        soapApplied = true;
    }

    // Soap pressed before the correct stage.
    if (
        soapPressed &&
        !soapApplied &&
        !(
            oldState === "READY_SOAP" &&
            state === "LATHERING"
        )
    ) {
        incorrectSoapCount++;
    }

    // Track state transitions.
    if (state !== previousAssessmentState) {

        if (state === "SHORT_WET") {
            wetRetries++;
        }

        if (
            previousAssessmentState === "RINSING" &&
            state === "LATHER_DONE"
        ) {
            rinseRetries++;
        }

        if (
            previousAssessmentState === "LONG_RINSE" &&
            state === "LATHER_DONE"
        ) {
            rinseRetries++;
        }

        if (state === "SHORT_LATHER") {
            scrubInterruptions++;
        }

        if (state === "LONG_WET") {
            longWetOccurred = true;
        }

        if (state === "LONG_RINSE") {
            longRinseOccurred = true;
        }
    }

    previousAssessmentState = state;
    previousAssessmentSoap = P;
}


// ================================
// DISPLAY HELPERS
// ================================

function element(id) {
    return document.getElementById(id);
}

function setText(id, text) {
    element(id).textContent = text;
}

function clamp01(value) {
    return Math.max(
        0,
        Math.min(1, value)
    );
}

function formatSeconds(ms) {
    return (ms / 1000).toFixed(1);
}

function setProgress(value) {
    element("progress-fill").style.width =
        (clamp01(value) * 100) + "%";
}

function showTimer(elapsed, target) {
    setText(
        "timer",
        formatSeconds(elapsed) +
        " / " +
        target / 1000
    );

    setText("timer-unit", "seconds");

    setProgress(elapsed / target);
}

function hideTimer(message) {
    setText("timer", message);
    setText("timer-unit", "");
    setProgress(0);
}


// ================================
// STEP INDICATORS
// ================================

function updateSteps() {
    const steps = [
        "wet",
        "soap",
        "scrub",
        "rinse",
        "dry"
    ];

    const completed = [
        bestWetTime >= MIN_WET_TIME,
        soapApplied,
        latherElapsed >= LATHER_TIME,
        bestRinseTime >= MIN_RINSE_TIME,
        false
    ];

    let currentStep = 0;

    if (completed[0]) currentStep = 1;
    if (completed[1]) currentStep = 2;
    if (completed[2]) currentStep = 3;
    if (state === "DONE") currentStep = 4;

    for (let i = 0; i < steps.length; i++) {
        let step = element("step-" + steps[i]);

        step.classList.remove(
            "complete",
            "current"
        );

        if (completed[i]) {
            step.classList.add("complete");
        } else if (i === currentStep) {
            step.classList.add("current");
        }
    }
}


// ================================
// LIVE INSTRUCTIONS
// ================================

function updateLiveDisplay() {
    let title = "";
    let detail = "";
    let warning = "";

    element("timer").style.fontSize = "72px";

    switch (state) {

        case "IDLE":

            title = "Wet your hands";

            detail =
                "Turn on the faucet and wet " +
                "all surfaces of your hands.";

            showTimer(0, MIN_WET_TIME);

            break;


        case "NO_WATER":

            title = "Wet your hands first";

            detail =
                "Use water before applying soap.";

            showTimer(0, MIN_WET_TIME);

            break;


        case "WETTING":

            if (wetTime >= MIN_WET_TIME) {

                title = "Turn off the water";

                detail =
                    "Your hands have reached " +
                    "the wetting target. Apply soap next.";

            } else {

                title = "Wet your hands";

                detail =
                    "Keep your hands under the water.";
            }

            showTimer(
                wetTime,
                MIN_WET_TIME
            );

            break;


        case "SHORT_WET":

            title = "Wet your hands again";

            detail =
                "Make sure your hands are " +
                "adequately wet before applying soap.";

            showTimer(
                wetTime,
                MIN_WET_TIME
            );

            break;


        case "LONG_WET":

            title = "Turn off the faucet";

            detail =
                "Avoid leaving water running " +
                "longer than necessary.";

            showTimer(
                wetTime,
                MIN_WET_TIME
            );

            warning =
                "Excessive wetting time.";

            break;


        case "READY_SOAP":

            title = "Apply soap";

            detail =
                "Use enough soap to cover " +
                "all surfaces of your hands.";

            hideTimer("SOAP");

            break;


        case "NO_SOAP":

            title = "Turn off the faucet";

            detail =
                "Apply soap before beginning " +
                "the scrubbing stage.";

            hideTimer("SOAP");

            warning =
                "Water is running unnecessarily.";

            break;


        case "LATHERING":

            title = "Scrub your hands";

            detail =
                "Clean your palms, backs of hands, " +
                "between your fingers and under your nails.";

            showTimer(
                latherElapsed,
                LATHER_TIME
            );

            break;


        case "SHORT_LATHER":

            title = "Scrubbing paused";

            detail =
                "Turn off the water and continue " +
                "scrubbing for the full 20 seconds.";

            showTimer(
                latherElapsed,
                LATHER_TIME
            );

            warning =
                "Keep the faucet off while scrubbing.";

            break;


        case "LATHER_DONE":

            title = "Rinse your hands";

            detail =
                "Turn on the faucet and " +
                "rinse away all of the soap.";

            showTimer(
                0,
                MIN_RINSE_TIME
            );

            break;


        case "RINSING":

            if (rinseTime >= MIN_RINSE_TIME) {

                title = "Finish rinsing";

                detail =
                    "Once all soap is removed, " +
                    "turn off the faucet.";

            } else {

                title = "Rinse your hands";

                detail =
                    "Rinse thoroughly under running water.";
            }

            showTimer(
                rinseTime,
                MIN_RINSE_TIME
            );

            break;


        case "LONG_RINSE":

            title = "Finish rinsing";

            detail =
                "Turn off the faucet when " +
                "your hands are free of soap.";

            showTimer(
                rinseTime,
                MIN_RINSE_TIME
            );

            warning =
                "Avoid unnecessary water use.";

            break;


        case "DONE":

            title = "Dry your hands";

            detail =
                "Use a clean towel or hand dryer. " +
                "Then press FINISH & SCORE.";

            hideTimer("DRY");
            setProgress(1);

            break;
    }

    if (noHandsWarning) {
        warning =
            "Water is running without hands underneath.";
    }

    if (showSoapWarning()) {
        warning =
            "Soap should be applied after wetting.";
    }

    setText("instruction-title", title);
    setText("instruction-detail", detail);
    setText("warning", warning);

    setText(
        "water-stat",
        "Water used: " +
        waterUsed().toFixed(2) +
        " L"
    );

    updateSteps();
}


// ================================
// SCORING
// ================================

function calculateScore() {

    let wetScore =
        SCORE_WET *
        clamp01(
            bestWetTime / MIN_WET_TIME
        );

    let soapScore =
        soapApplied
        ? SCORE_SOAP
        : 0;

    let scrubScore =
        soapApplied
        ? SCORE_SCRUB *
          clamp01(
              latherElapsed / LATHER_TIME
          )
        : 0;

    let rinseScore =
        SCORE_RINSE *
        clamp01(
            bestRinseTime / MIN_RINSE_TIME
        );

    let conservationScore =
        totalWaterTime > 0
        ? SCORE_CONSERVATION *
          clamp01(
              1 - wastedWaterTime / WASTE_LIMIT
          )
        : 0;

    const categories = [
        {
            name: "Wetting",
            score: Math.round(wetScore),
            max: SCORE_WET
        },
        {
            name: "Soap",
            score: Math.round(soapScore),
            max: SCORE_SOAP
        },
        {
            name: "Scrubbing",
            score: Math.round(scrubScore),
            max: SCORE_SCRUB
        },
        {
            name: "Rinsing",
            score: Math.round(rinseScore),
            max: SCORE_RINSE
        },
        {
            name: "Water conservation",
            score: Math.round(conservationScore),
            max: SCORE_CONSERVATION
        }
    ];

    let total = 0;

    for (let i = 0; i < categories.length; i++) {
        total += categories[i].score;
    }

    return {
        total: total,
        categories: categories
    };
}


// ================================
// PERSONALIZED FEEDBACK
// ================================

function generateFeedback() {
    let feedback = [];

    if (bestWetTime < MIN_WET_TIME) {

        feedback.push(
            "Wet all surfaces of your hands " +
            "before applying soap."
        );

    } else if (wetRetries > 0) {

        feedback.push(
            "Wet your hands adequately " +
            "before turning off the faucet."
        );
    }

    if (!soapApplied) {

        feedback.push(
            "Apply soap after wetting " +
            "your hands."
        );

    } else if (incorrectSoapCount > 0) {

        feedback.push(
            "Apply soap only after " +
            "wetting your hands."
        );
    }

    if (soapApplied && latherElapsed < LATHER_TIME) {

        let remaining = Math.ceil(
            (LATHER_TIME - latherElapsed) / 1000
        );

        feedback.push(
            "Scrub for " +
            remaining +
            " more seconds to reach 20 seconds."
        );

    } else if (!soapApplied) {

        feedback.push(
            "After applying soap, scrub " +
            "for at least 20 seconds."
        );
    }

    if (scrubInterruptions > 0) {

        feedback.push(
            "Keep the faucet off throughout scrubbing."
        );
    }

    if (bestRinseTime < MIN_RINSE_TIME) {

        feedback.push(
            "Rinse thoroughly after scrubbing " +
            "to remove all soap."
        );

    } else if (rinseRetries > 0) {

        feedback.push(
            "Avoid stopping your rinse too early."
        );
    }

    if (longWetOccurred) {

        feedback.push(
            "Avoid unnecessary water use " +
            "during wetting."
        );
    }

    if (longRinseOccurred) {

        feedback.push(
            "Turn off the water once " +
            "rinsing is complete."
        );
    }

    if (wastedWaterTime >= 1000) {

        feedback.push(
            "Reduce wasted water by turning " +
            "off the faucet when it is not needed."
        );
    }

    if (W) {

        feedback.push(
            "Remember to turn off the faucet " +
            "when finished."
        );
    }

    if (feedback.length === 0) {

        feedback.push(
            "Great job! You met all measured targets."
        );
    }

    // Always remind the user about steps
    // that the prototype cannot verify.
    feedback.push(
        "Dry your hands with a clean towel " +
        "or hand dryer."
    );

    return feedback;
}


// ================================
// FINISH AND DISPLAY RESULTS
// ================================

function finishAssessment() {

    if (assessmentFinished) {
        return;
    }

    // Capture final sensor and timing data.
    updateSensors();

    let oldState = state;
    let soapPressed =
        P && !previousAssessmentSoap;

    updateMachine();

    trackAssessment(
        oldState,
        soapPressed
    );

    assessmentFinished = true;

    let result = calculateScore();

    let score = result.total;

    setText("score-number", score);

    let rating;
    let color;

    if (score >= 90) {

        rating = "Excellent";
        color = "#62cf94";

    } else if (score >= 75) {

        rating = "Good";
        color = "#a8d675";

    } else if (score >= 60) {

        rating = "Needs improvement";
        color = "#e6c365";

    } else {

        rating = "Keep practicing";
        color = "#ff8c8c";
    }

    setText("score-rating", rating);

    element("score-number").style.color = color;
    element("score-rating").style.color = color;

    // Draw each scoring category.
    let breakdown = element("score-breakdown");

    breakdown.replaceChildren();

    for (
        let i = 0;
        i < result.categories.length;
        i++
    ) {

        let category = result.categories[i];

        let row = document.createElement("div");
        row.className = "score-row";

        let label = document.createElement("div");
        label.className = "score-row-label";

        let name = document.createElement("span");
        name.textContent = category.name;

        let points = document.createElement("span");

        points.textContent =
            category.score +
            " / " +
            category.max;

        label.appendChild(name);
        label.appendChild(points);

        let track = document.createElement("div");
        track.className = "score-track";

        let fill = document.createElement("div");
        fill.className = "score-fill";

        fill.style.width =
            (category.score / category.max * 100) +
            "%";

        fill.style.background =
            category.score === category.max
            ? "#62cf94"
            : "#e6c365";

        track.appendChild(fill);

        row.appendChild(label);
        row.appendChild(track);

        breakdown.appendChild(row);
    }

    // Generate improvement suggestions.
    let feedback = generateFeedback();

    let list = element("feedback-list");

    list.replaceChildren();

    for (let i = 0; i < feedback.length; i++) {

        let item = document.createElement("p");

        item.className = "feedback-item";

        item.textContent =
            "• " + feedback[i];

        list.appendChild(item);
    }

    setText(
        "result-water-used",
        "Simulated water used: " +
        waterUsed().toFixed(2) +
        " L"
    );

    setText(
        "result-water-wasted",
        "Simulated water wasted: " +
        waterWasted().toFixed(2) +
        " L"
    );

    element("live-screen").hidden = true;
    element("results-screen").hidden = false;

    element("feedback-list").scrollTop = 0;
}


// ================================
// RESET
// ================================

function resetAssessment() {

    updateSensors();
    resetMachine();

    assessmentFinished = false;

    bestWetTime = 0;
    bestRinseTime = 0;

    soapApplied = false;
    incorrectSoapCount = 0;

    wetRetries = 0;
    rinseRetries = 0;

    scrubInterruptions = 0;

    longWetOccurred = false;
    longRinseOccurred = false;

    previousAssessmentState = state;
    previousAssessmentSoap = P;

    element("results-screen").hidden = true;
    element("live-screen").hidden = false;

    updateLiveDisplay();
}


// ================================
// KEYBOARD RESET
// ================================

document.addEventListener(
    "keydown",
    function(event) {

        if (event.repeat) {
            return;
        }

        if (event.code === RESET_KEY) {
            resetAssessment();
        }
    }
);
