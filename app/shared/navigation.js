
function createHomeButton() {
    const button = document.createElement("button");
    const visual = document.createElement("span");

    button.type = "button";
    button.tabIndex = -1;
    button.setAttribute("aria-label", "Home");
    button.className = "home-button";

    visual.textContent = "HOME";
    visual.className = "home-button-visual";

    const style = document.createElement("style");

    style.textContent = `
        .home-button {
            position: fixed;
            top: 0;
            right: 10px;
            width: 150px;
            height: 60px;
            z-index: 1001;
            padding: 10px;
            margin: 0;
            border: none;
            background: transparent;
            box-sizing: border-box;
            cursor: pointer;
            touch-action: manipulation;
            user-select: none;
            -webkit-tap-highlight-color: transparent;
        }

        .home-button-visual {
            width: 130px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-sizing: border-box;
            background: #3c3c3c;
            color: white;
            border: 1px solid #999999;
            border-radius: 6px;
            font: 16px monospace;
            pointer-events: none;
        }

        .home-button:active .home-button-visual {
            background: #777777;
            border-color: white;
        }
    `;

    document.head.appendChild(style);

    button.appendChild(visual);
    document.body.appendChild(button);

    button.addEventListener("click", function() {
        location.href = "../menu.html";
    });
}

window.addEventListener(
    "DOMContentLoaded",
    createHomeButton
);
