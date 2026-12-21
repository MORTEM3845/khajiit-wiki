"use strict";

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
    // Меняем каждый элемент со случайным элементом перед ним.
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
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
