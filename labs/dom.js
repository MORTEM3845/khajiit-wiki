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

const remaining = latin.map((phrase, index) => index);
const container = document.getElementById("rand");
let number = 0;

document.getElementById("create").addEventListener("click", () => {
    if (remaining.length === 0) {
        alert("Фразы закончились");
        return;
    }

    // Удаляем использованный индекс, чтобы пары не повторялись.
    const position = Math.floor(Math.random() * remaining.length);
    const phraseIndex = remaining.splice(position, 1)[0];
    const row = document.createElement("p");
    row.id = "phrase" + number;
    row.className = (number + 1) % 2 === 0 ? "class1" : "class2";

    const label = document.createElement("u");
    label.textContent = "n=" + number;
    const original = document.createElement("i");
    original.textContent = '"' + latin[phraseIndex] + '"';
    const translation = document.createElement("span");
    translation.className = "translation";
    translation.textContent = '"' + russian[phraseIndex] + '"';

    row.append(label, original, translation);
    container.append(row);
    number++;
});

document.getElementById("recolor").addEventListener("click", () => {
    container.querySelectorAll("p:nth-child(even)").forEach(row => row.classList.add("bold-row"));
});
