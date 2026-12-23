"use strict";

const playerInput = byId("player-name");
const difficultyInput = byId("difficulty");
difficultyInput.value = normalizeDifficulty(new URLSearchParams(location.search).get("difficulty"));

function updateRules() {
    const [pairs, rhythm, groups] = difficultySettings[difficultyInput.value];
    byId("pair-rules").textContent = "Вариантов ответа — " + pairs.options + ", цель — " + pairs.target + " баллов за " + pairs.time + " с";
    const seconds = rhythm.windows.map(ms => (ms / 1000).toLocaleString("ru-RU"));
    byId("rhythm-rules").textContent = rhythm.lengths[0] + "–" + rhythm.lengths[3] + " стрелок в раунде, от " + seconds[0] + " до " + seconds[3] + " с на нажатие, цель — " + rhythm.target + " баллов за " + rhythm.time + " с";
    byId("group-rules").textContent = groups.cardsPerGroup * 2 + " карточек в раунде, цель — " + groups.target + " баллов за " + groups.time + " с";
}

difficultyInput.onchange = updateRules;
updateRules();

function startGame(level, demo) {
    let name = playerInput.value.trim();
    if (!name && demo) name = "Проверка";
    if (!name) {
        alert("Введите имя игрока");
        playerInput.focus();
        return;
    }
    const params = new URLSearchParams({
        name, difficulty: difficultyInput.value, level: String(level), demo: demo ? "1" : "0", id: createRunId()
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
