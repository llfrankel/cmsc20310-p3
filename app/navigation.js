
function createHomeButton() {
    const button = document.createElement("button");
    const visual = document.createElement("span");

    button.type = "button";
    button.tabIndex = -1;
    button.setAttribute("aria-label", "Home");

    Object.assign(button.style, {
        position: "fixed",
        top: "0px",
        right: "10px",
        width: "150px",
        height: "60px",
        background: "transparent",
        border: "none",
        padding: "0",
        margin: "0",
        outline: "none",
        zIndex: "1001",
        cursor: "pointer",
        touchAction: "manipulation",
        webkitTapHighlightColor: "transparent"
    });

    visual.textContent = "HOME";

    Object.assign(visual.style, {
        position: "absolute",
        top: "10px",
        left: "10px",
        width: "130px",
        height: "40px",
        backgroundColor: "#3c3c3c",
        color: "#ffffff",
        border: "1px solid #999999",
        borderRadius: "6px",
        fontFamily: "monospace",
        fontSize: "16px",
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none"
    });

    button.appendChild(visual);
    document.body.appendChild(button);

    button.addEventListener("pointerdown", function() {
        visual.style.backgroundColor = "#777777";
        visual.style.borderColor = "#ffffff";
    });

    function restoreColor() {
        visual.style.backgroundColor = "#3c3c3c";
        visual.style.borderColor = "#999999";
    }

    button.addEventListener("pointerup", restoreColor);
    button.addEventListener("pointerleave", restoreColor);
    button.addEventListener("pointercancel", restoreColor);

    button.addEventListener("click", function() {
        location.href = "menu.html";
    });
}

window.addEventListener("DOMContentLoaded", createHomeButton);
