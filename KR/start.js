"use strict";

const playerInput = byId("player-name");
const paletteInput = byId("palette");
paletteInput.onchange = () => applyPalette(paletteInput.value);

function startGame(level, demo) {
    let name = playerInput.value.trim();
    if (!name && demo) name = "Проверка";
    if (!name) {
        alert("Введите имя игрока");
        playerInput.focus();
        return;
    }
    const params = new URLSearchParams({
        name, palette: paletteInput.value, level: String(level), demo: demo ? "1" : "0", id: createRunId()
    });
    location.href = "game.html?" + params;
}

byId("start-form").onsubmit = event => {
    event.preventDefault();
    startGame(1, false);
};
for (const button of document.querySelectorAll(".test-level")) {
    button.onclick = () => startGame(Number(button.dataset.level), true);
}
