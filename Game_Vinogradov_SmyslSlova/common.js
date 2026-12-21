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

    static setPreference(name, value) {
        try { localStorage.setItem("lexicon-" + name, value); } catch { /* игра работает без хранилища */ }
    }

    static getPreference(name, fallback) {
        try { return localStorage.getItem("lexicon-" + name) || fallback; } catch { return fallback; }
    }
}

function applyPalette(value) {
    const palette = ["forest", "sand", "sea"].includes(value) ? value : "forest";
    document.body.dataset.palette = palette;
    return palette;
}

function shuffle(items) {
    const result = items.slice();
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
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}
