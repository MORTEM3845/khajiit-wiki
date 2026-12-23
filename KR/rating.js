"use strict";

const params = new URLSearchParams(location.search);
applyPalette(params.get("palette"));
const recordId = params.get("id");
const records = GameStorage.load();
let stored = true;

if (recordId && params.has("score")) {
    const current = {
        id: recordId,
        name: (params.get("name") || "Игрок").slice(0, 24),
        difficulty: params.has("difficulty") ? normalizeDifficulty(params.get("difficulty")) : "",
        score: Number(params.get("score")) || 0,
        completed: Math.min(3, Math.max(0, Number(params.get("completed")) || 0)),
        correct: Number(params.get("correct")) || 0,
        answered: Number(params.get("answered")) || 0,
        result: params.get("result") === "Победа" ? "Победа" : "Завершена",
        date: params.get("date") || new Date().toISOString()
    };
    stored = GameStorage.save(current);
    if (!records.some(record => record.id === recordId)) records.push(current);
    byId("result").hidden = false;
    byId("result-title").textContent = current.result === "Победа" ? "Поздравляем, " + current.name + "!" : "Игра завершена, " + current.name;
    byId("result-description").textContent = "Пройдено уровней: " + current.completed + " из 3. Верных ответов: " + current.correct + " из " + current.answered + ".";
    byId("result-score").textContent = current.score + " б.";
}

records.sort((a, b) => b.score - a.score || b.completed - a.completed || a.date.localeCompare(b.date));
let note = "Пока нет результатов. Начните первую игру.";
if (records.length) note = "Результаты сохраняются в этом браузере.";
if (!stored) note = "Хранилище браузера недоступно. Текущий результат показан отдельно.";
byId("rating-note").textContent = note;

for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const row = document.createElement("tr");
    if (record.id === recordId) row.classList.add("current");
    const date = new Date(record.date);
    const difficulty = Object.hasOwn(difficultyLabels, record.difficulty) ? difficultyLabels[record.difficulty] : "—";
    const fields = [i + 1, record.name, difficulty, record.score, record.completed + " / 3", record.result, Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("ru-RU")];
    for (const value of fields) row.append(makeElement("td", "", String(value)));
    byId("rating-body").append(row);
}

byId("clear-rating").disabled = records.length === 0;
byId("clear-rating").onclick = function() {
    if (!confirm("Очистить все результаты рейтинга?")) return;
    if (GameStorage.clear()) {
        location.replace("rating.html?palette=" + document.body.dataset.palette);
    } else {
        byId("rating-note").textContent = "Не удалось очистить рейтинг.";
    }
};
