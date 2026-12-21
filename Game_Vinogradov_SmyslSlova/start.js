"use strict";

const startForm = document.querySelector("#start-form");
const playerInput = document.querySelector("#player-name");
const paletteInput = document.querySelector("#palette");

playerInput.value = GameStorage.getPreference("player", "");
paletteInput.value = applyPalette(GameStorage.getPreference("palette", "forest"));
paletteInput.addEventListener("change", () => {
    applyPalette(paletteInput.value);
    GameStorage.setPreference("palette", paletteInput.value);
});

function startGame(level, demo) {
    const name = playerInput.value.trim() || (demo ? "Проверка" : "");
    if (!name) {
        playerInput.setCustomValidity("Введите имя игрока");
        playerInput.reportValidity();
        return;
    }
    GameStorage.setPreference("player", name);
    GameStorage.setPreference("palette", paletteInput.value);
    const params = new URLSearchParams({
        name, palette: paletteInput.value, level: String(level), demo: demo ? "1" : "0", id: createRunId()
    });
    location.href = "game.html?" + params;
}

playerInput.addEventListener("input", () => playerInput.setCustomValidity(""));
startForm.addEventListener("submit", event => {
    event.preventDefault();
    startGame(1, false);
});
document.querySelectorAll(".test-level").forEach(button => button.addEventListener("click", () => startGame(Number(button.dataset.level), true)));
