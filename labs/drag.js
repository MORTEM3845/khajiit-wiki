"use strict";

const board = document.querySelector("#board");
const count = document.querySelector("#count");
const rotateButton = document.querySelector("#rotate");
const resetButton = document.querySelector("#reset");
const selectionLabel = document.querySelector("#selection");
const message = document.querySelector("#message");

// Координаты и размеры заданы в условной системе 760 × 360.
const width = 760;
const height = 360;
const definitions = [
    { name: "Дымоход", type: "chimney", w: 30, h: 72, x: 345, y: 170, angle: 90, targetX: 635, targetY: 83, layer: 1 },
    { name: "Стена", type: "wall", w: 168, h: 122, x: 268, y: 105, angle: 180, targetX: 575, targetY: 211, layer: 2 },
    { name: "Крыша", type: "roof", w: 196, h: 98, x: 86, y: 145, angle: 90, targetX: 575, targetY: 113, layer: 3 },
    { name: "Дверь", type: "door", w: 42, h: 68, x: 90, y: 300, angle: 270, targetX: 575, targetY: 238, layer: 4 },
    { name: "Левое окно", type: "window", w: 38, h: 38, x: 205, y: 265, angle: 90, targetX: 526, targetY: 195, layer: 5 },
    { name: "Правое окно", type: "window", w: 38, h: 38, x: 289, y: 299, angle: 270, targetX: 624, targetY: 195, layer: 6 }
];

let pieces = [];
let selected = null;
let drag = null;

function setGeometry(element, definition, x, y, angle = 0) {
    element.style.setProperty("--width", definition.w / width * 100 + "%");
    element.style.setProperty("--height", definition.h / height * 100 + "%");
    element.style.setProperty("--x", x / width * 100 + "%");
    element.style.setProperty("--y", y / height * 100 + "%");
    element.style.setProperty("--angle", angle + "deg");
}

function renderPiece(piece) {
    setGeometry(piece.element, piece.definition, piece.x, piece.y, piece.angle);
}

function choosePiece(piece) {
    selected?.element.classList.remove("selected");
    selected = piece?.fixed ? null : piece;
    selected?.element.classList.add("selected");
    rotateButton.disabled = selected === null;
    selectionLabel.textContent = selected ? "Выбрано: " + selected.definition.name : "Выберите деталь";
}

function updateProgress() {
    const finished = pieces.filter(piece => piece.fixed).length;
    count.textContent = "Собрано " + finished + " из " + pieces.length + " деталей";
    if (finished === pieces.length) {
        board.classList.add("assembled");
        message.textContent = "Отлично! Домик собран правильно.";
    }
}

function checkPlacement(piece) {
    const targetX = piece.definition.targetX;
    const targetY = piece.definition.targetY;
    if (Math.hypot(piece.x - targetX, piece.y - targetY) <= 23 && piece.angle === 0) {
        piece.x = targetX;
        piece.y = targetY;
        piece.fixed = true;
        piece.element.classList.add("fixed");
        piece.element.style.zIndex = piece.definition.layer;
        piece.element.disabled = true;
        renderPiece(piece);
        choosePiece(null);
        updateProgress();
    }
}

function rotatePiece() {
    if (selected === null) return;
    selected.angle = (selected.angle + 90) % 360;
    renderPiece(selected);
    checkPlacement(selected);
}

function pointOnBoard(event) {
    const bounds = board.getBoundingClientRect();
    return {
        x: (event.clientX - bounds.left) / bounds.width * width,
        y: (event.clientY - bounds.top) / bounds.height * height
    };
}

function pointerDown(event, piece) {
    if (event.button !== 0 || piece.fixed) return;
    event.preventDefault();
    choosePiece(piece);
    const point = pointOnBoard(event);
    drag = { piece, dx: point.x - piece.x, dy: point.y - piece.y };
    piece.element.setPointerCapture(event.pointerId);
    piece.element.classList.add("dragging");
    piece.element.style.zIndex = 20;
}

function pointerMove(event) {
    if (drag === null) return;
    const point = pointOnBoard(event);
    const piece = drag.piece;
    const rotated = piece.angle % 180 !== 0;
    const halfW = (rotated ? piece.definition.h : piece.definition.w) / 2;
    const halfH = (rotated ? piece.definition.w : piece.definition.h) / 2;
    piece.x = Math.min(width - halfW, Math.max(halfW, point.x - drag.dx));
    piece.y = Math.min(height - halfH, Math.max(halfH, point.y - drag.dy));
    renderPiece(piece);
}

function pointerUp() {
    if (drag === null) return;
    const piece = drag.piece;
    drag = null;
    piece.element.classList.remove("dragging");
    piece.element.style.zIndex = 10 + piece.definition.layer;
    checkPlacement(piece);
}

function resetPuzzle() {
    drag = null;
    choosePiece(null);
    board.classList.remove("assembled");
    board.querySelectorAll(".piece, .target").forEach(element => element.remove());
    message.textContent = "";
    pieces = definitions.map((definition, index) => {
        const target = document.createElement("div");
        target.className = "target " + definition.type;
        setGeometry(target, definition, definition.targetX, definition.targetY);
        target.style.zIndex = definition.layer;
        board.append(target);

        const element = document.createElement("button");
        element.type = "button";
        element.className = "piece " + definition.type;
        element.setAttribute("aria-label", definition.name);
        element.style.zIndex = 10 + definition.layer;
        element.style.setProperty("--color", "#a9b69b");
        element.style.setProperty("--order", index);
        const piece = { definition, element, x: definition.x, y: definition.y, angle: definition.angle, fixed: false };
        renderPiece(piece);

        element.addEventListener("pointerdown", event => pointerDown(event, piece));
        element.addEventListener("pointermove", pointerMove);
        element.addEventListener("pointerup", pointerUp);
        element.addEventListener("pointercancel", pointerUp);
        element.addEventListener("focus", () => choosePiece(piece));
        element.addEventListener("contextmenu", event => {
            event.preventDefault();
            choosePiece(piece);
            rotatePiece();
        });
        board.append(element);
        return piece;
    });
    updateProgress();
}

rotateButton.addEventListener("click", rotatePiece);
resetButton.addEventListener("click", resetPuzzle);
document.addEventListener("keydown", event => {
    if (selected === null) return;
    if (event.code === "KeyR") {
        event.preventDefault();
        rotatePiece();
    }
    const shifts = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
    if (shifts[event.key]) {
        event.preventDefault();
        selected.x += shifts[event.key][0];
        selected.y += shifts[event.key][1];
        renderPiece(selected);
        checkPlacement(selected);
    }
});
resetPuzzle();
