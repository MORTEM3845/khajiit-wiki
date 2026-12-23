"use strict";

// Общие функции в трёх страницах игры.
class GameStorage {
    static key = "lexicon-word-game-records";

    static load() {
        try {
            const records = JSON.parse(localStorage.getItem(GameStorage.key) || "[]");
            return Array.isArray(records) ? records : [];
        } catch {
            return [];
        }
    }

    static save(record) {
        try {
            const records = GameStorage.load();
            if (!records.some(item => item.id === record.id)) {
                records.push(record);
                localStorage.setItem(GameStorage.key, JSON.stringify(records));
            }
            return true;
        } catch {
            return false;
        }
    }
}

function byId(id) {
    return document.getElementById(id);
}

function applyPalette(value) {
    const palette = ["forest", "sand", "sea"].includes(value) ? value : "forest";
    document.body.dataset.palette = palette;
    return palette;
}

function shuffle(items) {
    const result = items.slice();
    // Переставляем элементы случайным образом.
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = result[i];
        result[i] = result[j];
        result[j] = temp;
    }
    return result;
}

function makeElement(tag, className = "", text = "") {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function createRunId() {
    return Date.now() + "-" + Math.random();
}
