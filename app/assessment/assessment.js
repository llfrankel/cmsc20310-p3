
// ================================
// SCORING CONFIGURATION
// ================================

const SCORE_WET = 15;
const SCORE_SOAP = 20;
const SCORE_SCRUB = 30;
const SCORE_RINSE = 25;
const SCORE_CONSERVATION = 10;

const WASTE_LIMIT = 10000;


// ================================
// ASSESSMENT STATE
// ================================

// START, IN_PROGRESS, or RESULTS
let assessmentStage = "START";

let assessmentStart = 0;
let assessmentLastUpdate = 0;
let assessmentDuration = 0;


// ================================
// RECORDED PERFORMANCE
// ================================

let observedWetTime = 0;
let observedWetWaterTime = 0;

let observedScrubTime = 0;

let observedRinseTime = 0;
let observedRinseWaterTime = 0;

let observedTotalWaterTime = 0;
let observedWastedWaterTime = 0;
let observedNoHandsTime = 0;


// ================================
// BEHAVIOR TRACKING
// ================================

let observedSoapApplied = false;
let observedSoapCount = 0;

let soapBeforeWetting = false;
let soapWithWaterOn = false;

let rinseStarted = false;
let earlyRinse = false;

let waterLeftRunning = false;
let excessiveWetting = false;
let excessiveRinsing = false;

let soapAppliedAt = 0;


// Previous sensor values.
let assessmentPrevW = false;
let assessmentPrevP = false;
let assessmentPrevH = false;


// ================================
// SETUP
// ================================

function setup() {
    noCanvas();

    // Keep compatibility with the
    // shared machine's timing functions.
    stateStart = millis();
    lastUpdate = millis();

    document
        .getElementById("start-button")
        .addEventListener("click", startAssessment);

    document
        .getElementById("done-button")
        .addEventListener("click", finishAssessment);

    document
        .getElementById("reset-button")
        .addEventListener("click", resetAssessment);

    document
        .getElementById("retry-button")
        .addEventListener("click", resetAssessment);

    showScreen("START");
}


// ================================
// MAIN UPDATE LOOP
// ================================

function draw() {

    // Continue monitoring the sensors
    // even before the assessment starts.
    updateSensors();

    if (assessmentStage !== "IN_PROGRESS") {
        return;
    }

    recordPerformance();
}


// ================================
// SCREEN NAVIGATION
// ================================

function showScreen(screen) {

    assessmentStage = screen;

    document
        .getElementById("start-screen")
        .hidden = screen !== "START";

    document
        .getElementById("progress-screen")
        .hidden = screen !== "IN_PROGRESS";

    document
        .getElementById("results-screen")
        .hidden = screen !== "RESULTS";
}


// ================================
// CLEAR PREVIOUS PERFORMANCE
// ================================

function clearPerformance() {

    assessmentStart = 0;
    assessmentLastUpdate = 0;
    assessmentDuration = 0;

    observedWetTime = 0;
    observedWetWaterTime = 0;

    observedScrubTime = 0;

    observedRinseTime = 0;
    observedRinseWaterTime = 0;

    observedTotalWaterTime = 0;
    observedWastedWaterTime = 0;
    observedNoHandsTime = 0;

    observedSoapApplied = false;
    observedSoapCount = 0;

    soapBeforeWetting = false;
    soapWithWaterOn = false;

    rinseStarted = false;
    earlyRinse = false;

    waterLeftRunning = false;
    excessiveWetting = false;
    excessiveRinsing = false;

    soapAppliedAt = 0;

    assessmentPrevW = W;
    assessmentPrevP = P;
    assessmentPrevH = H;
}


// ================================
// START ASSESSMENT
// ================================

function startAssessment() {

    if (assessmentStage !== "START") {
        return;
    }

    updateSensors();
    clearPerformance();

    assessmentStart = millis();
    assessmentLastUpdate = millis();

    // Start recording without displaying
    // any timers or performance feedback.

    showScreen("IN_PROGRESS");
}


// ================================
// RECORD HANDWASHING PERFORMANCE
// ================================

function recordPerformance() {

    let now = millis();

    let dt = Math.max(
        0,
        now - assessmentLastUpdate
    );

    assessmentLastUpdate = now;

    assessmentDuration =
        now - assessmentStart;


    // Record the previous interval
    // before processing new input edges.

    recordElapsedTime(dt);


    // Detect a new soap press.

    let soapPressed =
        P && !assessmentPrevP;

    if (soapPressed) {

        observedSoapCount++;

        // Use the first soap application
        // to determine the handwashing sequence.

        if (!observedSoapApplied) {

            observedSoapApplied = true;

            soapAppliedAt = now;

            soapBeforeWetting =
                observedWetTime < MIN_WET_TIME;

            soapWithWaterOn = W;
        }
    }


    // Rinsing begins when the user places
    // their hands under running water
    // after applying soap.

    if (
        observedSoapApplied &&
        !rinseStarted &&
        W &&
        H
    ) {

        rinseStarted = true;

        if (observedScrubTime < LATHER_TIME) {
            earlyRinse = true;
        }
    }


    // Save the current sensor values.

    assessmentPrevW = W;
    assessmentPrevP = P;
    assessmentPrevH = H;
}


// ================================
// TRACK ELAPSED TIME
// ================================

function recordElapsedTime(dt) {

    // Water usage.

    if (assessmentPrevW) {

        observedTotalWaterTime += dt;

        if (!assessmentPrevH) {
            observedNoHandsTime += dt;
        }


        // WETTING:
        // Water used before applying soap.

        if (!observedSoapApplied) {

            let previousTime =
                observedWetWaterTime;

            observedWetWaterTime += dt;

            if (assessmentPrevH) {
                observedWetTime += dt;
            }

            if (observedWetWaterTime > MAX_WET_TIME) {
                excessiveWetting = true;
            }

            if (!assessmentPrevH) {

                observedWastedWaterTime += dt;

            } else {

                let remainingAllowedTime =
                    Math.max(
                        0,
                        MAX_WET_TIME - previousTime
                    );

                observedWastedWaterTime +=
                    Math.max(
                        0,
                        dt - remainingAllowedTime
                    );
            }
        }


        // RINSING:
        // Water used after rinsing has begun.

        else if (rinseStarted) {

            let previousTime =
                observedRinseWaterTime;

            observedRinseWaterTime += dt;

            if (assessmentPrevH) {
                observedRinseTime += dt;
            }

            if (
                observedRinseWaterTime >
                MAX_RINSE_TIME
            ) {
                excessiveRinsing = true;
            }

            if (!assessmentPrevH) {

                observedWastedWaterTime += dt;

            } else {

                let remainingAllowedTime =
                    Math.max(
                        0,
                        MAX_RINSE_TIME - previousTime
                    );

                observedWastedWaterTime +=
                    Math.max(
                        0,
                        dt - remainingAllowedTime
                    );
            }
        }


        // Water running after soap but
        // before rinsing begins.

        else {

            observedWastedWaterTime += dt;
        }
    }


    // SCRUBBING:
    // Estimate available scrubbing time
    // after soap and before the first rinse.
    //
    // Only count time with the faucet off.
    // Actual hand movement cannot be measured.

    if (
        observedSoapApplied &&
        !rinseStarted &&
        !assessmentPrevW
    ) {

        observedScrubTime += dt;
    }
}


// ================================
// HELPER FUNCTIONS
// ================================

function clamp01(value) {

    return Math.max(
        0,
        Math.min(1, value)
    );
}


function formatSeconds(ms) {

    return (ms / 1000).toFixed(1);
}


function setText(id, value) {

    document.getElementById(id)
        .textContent = value;
}


// ================================
// CALCULATE HANDWASHING SCORE
// ================================

function calculateAssessmentScore() {

    // Wetting: maximum 15 points.

    let wetScore =
        SCORE_WET *
        clamp01(
            observedWetTime / MIN_WET_TIME
        );


    // Soap: maximum 20 points.
    //
    // 10 points for using soap.
    // 5 points for adequate wetting first.
    // 5 points for turning the faucet off.

    let soapScore = 0;

    if (observedSoapApplied) {

        soapScore = 10;

        if (!soapBeforeWetting) {
            soapScore += 5;
        }

        if (!soapWithWaterOn) {
            soapScore += 5;
        }
    }


    // Scrubbing: maximum 30 points.

    let scrubScore =
        SCORE_SCRUB *
        clamp01(
            observedScrubTime / LATHER_TIME
        );


    // Rinsing: maximum 25 points.

    let rinseScore =
        SCORE_RINSE *
        clamp01(
            observedRinseTime / MIN_RINSE_TIME
        );


    // Water conservation: maximum 10 points.
    //
    // Lose one point per second of
    // unnecessary water usage.

    let conservationScore = 0;

    if (observedTotalWaterTime > 0) {

        conservationScore =
            SCORE_CONSERVATION *
            clamp01(
                1 -
                observedWastedWaterTime /
                WASTE_LIMIT
            );
    }


    // Construct the score breakdown.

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

function generateAssessmentFeedback() {

    let feedback = [];


    // WETTING

    if (observedWetTime < MIN_WET_TIME) {

        feedback.push(
            "Wet all surfaces of your hands " +
            "before applying soap. Detected wetting: " +
            formatSeconds(observedWetTime) +
            " seconds."
        );
    }


    // SOAP

    if (!observedSoapApplied) {

        feedback.push(
            "Remember to apply soap. " +
            "Water alone is not sufficient for " +
            "effective handwashing."
        );

    } else {

        if (soapBeforeWetting) {

            feedback.push(
                "Wet your hands before applying soap."
            );
        }

        if (soapWithWaterOn) {

            feedback.push(
                "Turn off the faucet before " +
                "applying soap and scrubbing."
            );
        }
    }


    // SCRUBBING

    if (observedScrubTime < LATHER_TIME) {

        feedback.push(
            "Scrub for at least 20 seconds. " +
            "Your estimated scrubbing interval was " +
            formatSeconds(observedScrubTime) +
            " seconds."
        );
    }

    if (earlyRinse) {

        feedback.push(
            "Avoid beginning your rinse before " +
            "completing the 20-second scrub."
        );
    }


    // RINSING

    if (!rinseStarted) {

        feedback.push(
            "Remember to rinse your hands " +
            "after scrubbing with soap."
        );

    } else if (
        observedRinseTime < MIN_RINSE_TIME
    ) {

        feedback.push(
            "Rinse thoroughly to remove all soap. " +
            "Detected rinsing: " +
            formatSeconds(observedRinseTime) +
            " seconds."
        );
    }


    // EXCESSIVE WATER USAGE

    if (excessiveWetting) {

        feedback.push(
            "Avoid leaving the faucet running " +
            "longer than necessary during wetting."
        );
    }

    if (excessiveRinsing) {

        feedback.push(
            "Turn off the faucet once all soap " +
            "has been rinsed away."
        );
    }

    if (observedNoHandsTime >= 2000) {

        feedback.push(
            "The faucet ran for " +
            formatSeconds(observedNoHandsTime) +
            " seconds without detected hands underneath."
        );
    }

    if (observedWastedWaterTime >= 1000) {

        let wastedLiters =
            observedWastedWaterTime /
            1000 *
            FLOW_RATE_LPS;

        feedback.push(
            "Reduce unnecessary water use. " +
            "Estimated simulated waste: " +
            wastedLiters.toFixed(2) +
            " liters."
        );
    }

    if (waterLeftRunning) {

        feedback.push(
            "Remember to turn off the faucet " +
            "when you finish washing your hands."
        );
    }


    // POSITIVE FEEDBACK

    if (feedback.length === 0) {

        feedback.push(
            "Great job! You achieved all measured " +
            "handwashing targets."
        );
    }


    // UNMEASURED CDC GUIDELINES

    feedback.push(
        "Remember to scrub your palms, backs of hands, " +
        "between your fingers, and under your nails."
    );

    feedback.push(
        "Finish by drying your hands with " +
        "a clean towel or hand dryer."
    );


    return feedback;
}


// ================================
// FINISH ASSESSMENT
// ================================

function finishAssessment() {

    if (assessmentStage !== "IN_PROGRESS") {
        return;
    }

    // Capture the final interval.

    updateSensors();
    recordPerformance();

    waterLeftRunning = W;

    let result = calculateAssessmentScore();

    displayScore(result);
    displayFeedback();
    displayWaterStatistics();

    showScreen("RESULTS");

    document
        .getElementById("feedback-list")
        .scrollTop = 0;
}


// ================================
// DISPLAY SCORE
// ================================

function displayScore(result) {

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

    document
        .getElementById("score-number")
        .style.color = color;

    document
        .getElementById("score-rating")
        .style.color = color;


    const breakdown =
        document.getElementById("score-breakdown");

    breakdown.replaceChildren();


    for (
        let i = 0;
        i < result.categories.length;
        i++
    ) {

        let category = result.categories[i];

        const row =
            document.createElement("div");

        row.className = "score-row";


        const label =
            document.createElement("div");

        label.className = "score-row-label";


        const name =
            document.createElement("span");

        name.textContent = category.name;


        const points =
            document.createElement("span");

        points.textContent =
            category.score +
            " / " +
            category.max;


        label.appendChild(name);
        label.appendChild(points);


        const track =
            document.createElement("div");

        track.className = "score-track";


        const fill =
            document.createElement("div");

        fill.className = "score-fill";

        fill.style.width =
            (
                category.score /
                category.max *
                100
            ) + "%";

        fill.style.background =
            category.score === category.max
            ? "#62cf94"
            : "#e6c365";


        track.appendChild(fill);

        row.appendChild(label);
        row.appendChild(track);

        breakdown.appendChild(row);
    }
}


// ================================
// DISPLAY FEEDBACK
// ================================

function displayFeedback() {

    let feedback =
        generateAssessmentFeedback();

    const list =
        document.getElementById("feedback-list");

    list.replaceChildren();

    for (let i = 0; i < feedback.length; i++) {

        const item =
            document.createElement("p");

        item.className = "feedback-item";

        item.textContent =
            "• " + feedback[i];

        list.appendChild(item);
    }
}


// ================================
// DISPLAY WATER STATISTICS
// ================================

function displayWaterStatistics() {

    let used =
        observedTotalWaterTime /
        1000 *
        FLOW_RATE_LPS;

    let wasted =
        observedWastedWaterTime /
        1000 *
        FLOW_RATE_LPS;

    setText(
        "water-used",
        "Simulated water used: " +
        used.toFixed(2) +
        " L"
    );

    setText(
        "water-wasted",
        "Simulated water wasted: " +
        wasted.toFixed(2) +
        " L"
    );
}


// ================================
// RESET ASSESSMENT
// ================================

function resetAssessment() {

    clearPerformance();

    resetHandDetection();

    // Discard the attempt and return
    // to the START screen.

    showScreen("START");
}


// ================================
// KEYBOARD RESET
// ================================

document.addEventListener(
    "keydown",
    function(event) {

        if (
            event.code === RESET_KEY &&
            !event.repeat
        ) {

            resetAssessment();
        }
    }
);
