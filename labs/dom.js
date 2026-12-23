"use strict";

const latin = [
    "Consuetudo est altera natura",
    "Nota bene",
    "Nulla calamitas sola",
    "Per aspera ad astra"
];
const russian = [
    "Привычка - вторая натура",
    "Заметьте хорошо!",
    "Беда не приходит одна",
    "Через тернии к звёздам"
];

const remaining = [0, 1, 2, 3];
const container = document.getElementById("rand");

function createPhrase() {
    if (remaining.length === 0) {
        alert("Фразы закончились");
        return;
    }

    const position = Math.floor(Math.random() * remaining.length);
    const phraseIndex = remaining[position];
    remaining.splice(position, 1);

    const number = container.children.length;
    const row = document.createElement("p");
    row.id = "phrase" + number;
    if (number % 2 === 0) {
        row.className = "class2";
    } else {
        row.className = "class1";
    }

    const label = document.createElement("u");
    label.textContent = "n=" + number;

    const original = document.createElement("i");
    original.textContent = '"' + latin[phraseIndex] + '"';

    const translation = document.createElement("span");
    translation.textContent = '"' + russian[phraseIndex] + '"';

    row.append(label, original, translation);
    container.append(row);
}

function recolor() {
    document.documentElement.style.setProperty("--color-even", "#c20a78");
    document.documentElement.style.setProperty("--weight-even", "bold");
}

document.getElementById("create").onclick = createPhrase;
document.getElementById("recolor").onclick = recolor;
