"use strict";

const latin = [
    "Tandem evigilavisti",
    "Via tua te ad calidas arenas ducat",
    "Khajiit merces habet, si nummos habes",
    "Olim et ego pericula quaerebam, sicut tu. Tum sagitta genu meum vulneravit"
];
const russian = [
    "Наконец-то ты очнулся",
    "Пусть твоя дорога приведёт тебя к тёплым пескам",
    "У каджита есть товар, если у тебя есть монеты",
    "Я тоже когда-то искал приключений, как и ты. А потом мне прострелили колено"
];

const container = document.getElementById("rand");

function createPhrase() {
    if (latin.length === 0) {
        alert("Фразы закончились");
        return;
    }

    const index = Math.floor(Math.random() * latin.length);
    const number = container.children.length;
    const row = document.createElement("p");
    row.id = "phrase" + number;
    row.className = number % 2 === 0 ? "class2" : "class1";
    row.innerHTML = `<u>n=${number}</u><i>"${latin[index]}"</i><span>"${russian[index]}"</span>`;
    container.append(row);

    latin.splice(index, 1);
    russian.splice(index, 1);
}

function recolor() {
    for (let i = 1; i < container.children.length; i += 2) {
        container.children[i].style.fontWeight = "bold";
    }
}

document.getElementById("create").onclick = createPhrase;
document.getElementById("recolor").onclick = recolor;
