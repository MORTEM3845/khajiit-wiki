"use strict";

const params = new URLSearchParams(location.search);
applyPalette(params.get("palette") || GameStorage.getPreference("palette", "forest"));
const recordId = params.get("id");
let current = null;
let stored = true;

if (recordId && params.has("score")) {
    current = {
        id: recordId,
        name: (params.get("name") || "Игрок").slice(0, 24),
        score: Number(params.get("score")) || 0,
        completed: Math.min(3, Math.max(0, Number(params.get("completed")) || 0)),
        correct: Number(params.get("correct")) || 0,
        answered: Number(params.get("answered")) || 0,
        result: params.get("result") === "Победа" ? "Победа" : "Завершена",
        date: params.get("date") || new Date().toISOString()
    };
    stored = GameStorage.save(current);
    document.querySelector("#result").hidden = false;
    document.querySelector("#result-title").textContent = current.result === "Победа" ? "Поздравляем, " + current.name + "!" : "Игра завершена, " + current.name;
    document.querySelector("#result-description").textContent = "Пройдено уровней: " + current.completed + " из 3. Верных ответов: " + current.correct + " из " + current.answered + ".";
    document.querySelector("#result-score").textContent = current.score + " б.";
}

const records = GameStorage.load();
if (current && !records.some(item => item.id === current.id)) records.push(current);
records.sort((a, b) => b.score - a.score || b.completed - a.completed || a.date.localeCompare(b.date));
const body = document.querySelector("#rating-body");
const note = document.querySelector("#rating-note");
note.textContent = !stored ? "Хранилище браузера недоступно. Текущий результат показан отдельно." :
    records.length ? "Результаты сохраняются в этом браузере." : "Пока нет результатов. Начните первую игру.";

records.forEach((record, index) => {
    const row = document.createElement("tr");
    if (record.id === recordId) row.classList.add("current");
    const date = new Date(record.date);
    const fields = [index + 1, record.name, record.score, record.completed + " / 3", record.result, Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("ru-RU")];
    fields.forEach(value => row.append(makeElement("td", "", String(value))));
    body.append(row);
});
