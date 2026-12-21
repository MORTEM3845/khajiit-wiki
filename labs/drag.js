"use strict";

const board = document.getElementById("board");
const rotateButton = document.getElementById("rotate");
const resetButton = document.getElementById("reset");
const count = document.getElementById("count");
const selection = document.getElementById("selection");
const message = document.getElementById("message");

const width = 760;
const height = 360;
// Размер, начальная позиция, угол, правильная позиция и слой каждой детали.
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

// Проценты позволяют сохранить расположение при изменении размера поля.
function draw(element, piece, x, y, angle) {
    element.style.width = piece.w / width * 100 + "%";
    element.style.height = piece.h / height * 100 + "%";
    element.style.left = x / width * 100 + "%";
    element.style.top = y / height * 100 + "%";
    element.style.transform = "translate(-50%, -50%) rotate(" + angle + "deg)";
}

function drawPiece(piece) {
    draw(piece.element, piece, piece.x, piece.y, piece.angle);
}

function selectPiece(piece) {
    if (selected) selected.element.classList.remove("selected");
    selected = piece;
    rotateButton.disabled = !piece;
    selection.textContent = piece ? "Выбрано: " + piece.name : "Выберите деталь";
    if (piece) piece.element.classList.add("selected");
}

function updateCount() {
    const placed = pieces.filter(piece => piece.fixed).length;
    count.textContent = "Собрано " + placed + " из " + pieces.length + " деталей";
    if (placed === pieces.length) {
        board.classList.add("assembled");
        message.textContent = "Отлично! Домик собран правильно.";
    }
}

function checkPlacement(piece) {
    // Деталь закрепляется только рядом с правильной точкой и при угле 0°.
    const distance = Math.hypot(piece.x - piece.targetX, piece.y - piece.targetY);
    if (distance > 23 || piece.angle !== 0) return;

    piece.x = piece.targetX;
    piece.y = piece.targetY;
    piece.fixed = true;
    piece.element.disabled = true;
    piece.element.classList.add("fixed");
    piece.element.style.zIndex = piece.layer;
    drawPiece(piece);
    selectPiece(null);
    updateCount();
}

function point(event) {
    const rect = board.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) / rect.width * width,
        y: (event.clientY - rect.top) / rect.height * height
    };
}

function startDrag(event, piece) {
    if (event.button !== 0 || piece.fixed) return;
    event.preventDefault();
    selectPiece(piece);
    const mouse = point(event);
    drag = { piece, dx: mouse.x - piece.x, dy: mouse.y - piece.y };
    piece.element.setPointerCapture(event.pointerId);
    piece.element.classList.add("dragging");
    piece.element.style.zIndex = 20;
}

function moveDrag(event) {
    if (!drag) return;
    const piece = drag.piece;
    const mouse = point(event);
    const turned = piece.angle % 180 !== 0;
    const halfW = (turned ? piece.h : piece.w) / 2;
    const halfH = (turned ? piece.w : piece.h) / 2;
    piece.x = Math.max(halfW, Math.min(width - halfW, mouse.x - drag.dx));
    piece.y = Math.max(halfH, Math.min(height - halfH, mouse.y - drag.dy));
    drawPiece(piece);
}

function endDrag() {
    if (!drag) return;
    const piece = drag.piece;
    drag = null;
    piece.element.classList.remove("dragging");
    piece.element.style.zIndex = 10 + piece.layer;
    checkPlacement(piece);
}

function resetPuzzle() {
    drag = null;
    selectPiece(null);
    board.classList.remove("assembled");
    board.querySelectorAll(".piece, .target").forEach(element => element.remove());
    message.textContent = "";
    pieces = [];

    for (const definition of definitions) {
        const target = document.createElement("div");
        target.className = "target " + definition.type;
        target.style.zIndex = definition.layer;
        draw(target, definition, definition.targetX, definition.targetY, 0);
        board.append(target);

        const element = document.createElement("button");
        element.type = "button";
        element.className = "piece " + definition.type;
        element.setAttribute("aria-label", definition.name);
        element.style.zIndex = 10 + definition.layer;

        const piece = { ...definition, element, fixed: false };
        pieces.push(piece);
        drawPiece(piece);
        element.onpointerdown = event => startDrag(event, piece);
        element.onpointermove = moveDrag;
        element.onpointerup = endDrag;
        element.onpointercancel = endDrag;
        element.onfocus = () => selectPiece(piece);
        board.append(element);
    }
    updateCount();
}

rotateButton.onclick = () => {
    if (!selected) return;
    selected.angle = (selected.angle + 90) % 360;
    drawPiece(selected);
    checkPlacement(selected);
};

resetButton.onclick = resetPuzzle;
resetPuzzle();
