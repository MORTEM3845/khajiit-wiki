"use strict";

const board = document.getElementById("board");
const rotateButton = document.getElementById("rotate");
const resetButton = document.getElementById("reset");
const count = document.getElementById("count");
const selection = document.getElementById("selection");
const message = document.getElementById("message");

const boardWidth = 760;
const boardHeight = 360;

const pieces = [
    { name: "Дымоход", type: "chimney", w: 30, h: 72, startX: 345, startY: 170, startAngle: 90, targetX: 635, targetY: 83, layer: 1 },
    { name: "Стена", type: "wall", w: 168, h: 122, startX: 268, startY: 105, startAngle: 180, targetX: 575, targetY: 211, layer: 2 },
    { name: "Крыша", type: "roof", w: 196, h: 98, startX: 86, startY: 145, startAngle: 90, targetX: 575, targetY: 113, layer: 3 },
    { name: "Дверь", type: "door", w: 42, h: 68, startX: 90, startY: 300, startAngle: 270, targetX: 575, targetY: 238, layer: 4 },
    { name: "Левое окно", type: "window", w: 38, h: 38, startX: 205, startY: 265, startAngle: 90, targetX: 526, targetY: 195, layer: 5 },
    { name: "Правое окно", type: "window", w: 38, h: 38, startX: 289, startY: 299, startAngle: 270, targetX: 624, targetY: 195, layer: 6 }
];

let selected = null;
let drag = null;
let placed = 0;

function draw(element, piece, x, y, angle) {
    element.style.width = piece.w / boardWidth * 100 + "%";
    element.style.height = piece.h / boardHeight * 100 + "%";
    element.style.left = x / boardWidth * 100 + "%";
    element.style.top = y / boardHeight * 100 + "%";
    element.style.transform = "translate(-50%, -50%) rotate(" + angle + "deg)";
}

function drawPiece(piece) {
    draw(piece.element, piece, piece.x, piece.y, piece.angle);
}

function selectPiece(piece) {
    if (selected !== null) {
        selected.element.classList.remove("selected");
    }
    selected = piece;

    if (selected === null) {
        rotateButton.disabled = true;
        selection.textContent = "Выберите деталь";
    } else {
        rotateButton.disabled = false;
        selection.textContent = "Выбрано: " + piece.name;
        piece.element.classList.add("selected");
    }
}

function showCount() {
    count.textContent = "Собрано " + placed + " из " + pieces.length + " деталей";

    if (placed === pieces.length) {
        board.classList.add("assembled");
        message.textContent = "Отлично! Домик собран правильно.";
    }
}

function checkPlacement(piece) {
    const distance = Math.hypot(piece.x - piece.targetX, piece.y - piece.targetY);
    if (distance > 23 || piece.angle !== 0) {
        return;
    }

    piece.x = piece.targetX;
    piece.y = piece.targetY;
    drawPiece(piece);

    piece.element.disabled = true;
    piece.element.classList.add("fixed");
    piece.element.style.zIndex = piece.layer;
    selectPiece(null);
    placed++;
    showCount();
}

function point(event) {
    const rect = board.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) / rect.width * boardWidth,
        y: (event.clientY - rect.top) / rect.height * boardHeight
    };
}

function startDrag(piece, position, touchId) {
    if (piece.element.disabled || drag !== null) {
        return;
    }

    selectPiece(piece);
    const mouse = point(position);

    drag = {
        piece: piece,
        touchId: touchId,
        dx: mouse.x - piece.x,
        dy: mouse.y - piece.y
    };

    piece.element.classList.add("dragging");
    piece.element.style.zIndex = 20;
}

function moveDrag(position) {
    if (drag === null) {
        return;
    }

    const piece = drag.piece;
    const mouse = point(position);
    let halfWidth = piece.w / 2;
    let halfHeight = piece.h / 2;

    if (piece.angle === 90 || piece.angle === 270) {
        halfWidth = piece.h / 2;
        halfHeight = piece.w / 2;
    }

    piece.x = Math.max(halfWidth, Math.min(boardWidth - halfWidth, mouse.x - drag.dx));
    piece.y = Math.max(halfHeight, Math.min(boardHeight - halfHeight, mouse.y - drag.dy));
    drawPiece(piece);
}

function endDrag() {
    if (drag === null) {
        return;
    }

    const piece = drag.piece;
    drag = null;
    piece.element.classList.remove("dragging");
    piece.element.style.zIndex = 10 + piece.layer;
    checkPlacement(piece);
}

function activeTouch(event) {
    if (drag === null || drag.touchId === null) {
        return null;
    }

    for (const touch of event.changedTouches) {
        if (touch.identifier === drag.touchId) {
            return touch;
        }
    }
    return null;
}

function rotatePiece() {
    if (selected === null || drag !== null) {
        return;
    }

    selected.angle = (selected.angle + 90) % 360;
    drawPiece(selected);
    checkPlacement(selected);
}

function resetPuzzle() {
    drag = null;
    selectPiece(null);
    placed = 0;
    message.textContent = "";
    board.classList.remove("assembled");

    for (const piece of pieces) {
        piece.x = piece.startX;
        piece.y = piece.startY;
        piece.angle = piece.startAngle;
        piece.element.disabled = false;
        piece.element.className = "piece " + piece.type;
        piece.element.style.zIndex = 10 + piece.layer;
        drawPiece(piece);
    }

    showCount();
}

for (const piece of pieces) {
    const target = document.createElement("div");
    target.className = "target " + piece.type;
    target.style.zIndex = piece.layer;
    draw(target, piece, piece.targetX, piece.targetY, 0);
    board.append(target);

    const element = document.createElement("button");
    element.type = "button";
    element.setAttribute("aria-label", piece.name);
    piece.element = element;

    element.onmousedown = function(event) {
        if (event.button === 0) {
            event.preventDefault();
            startDrag(piece, event, null);
        }
    };
    element.addEventListener("touchstart", function(event) {
        event.preventDefault();
        const touch = event.changedTouches[0];
        startDrag(piece, touch, touch.identifier);
    }, { passive: false });
    element.onfocus = function() {
        selectPiece(piece);
    };
    board.append(element);
}

document.onmousemove = function(event) {
    if (drag !== null && drag.touchId === null) {
        moveDrag(event);
    }
};
document.onmouseup = function(event) {
    if (event.button === 0 && drag !== null && drag.touchId === null) {
        endDrag();
    }
};

document.addEventListener("touchmove", function(event) {
    const touch = activeTouch(event);
    if (touch !== null) {
        event.preventDefault();
        moveDrag(touch);
    }
}, { passive: false });

function finishTouch(event) {
    if (activeTouch(event) !== null) {
        endDrag();
    }
}

document.addEventListener("touchend", finishTouch);
document.addEventListener("touchcancel", finishTouch);
rotateButton.onclick = rotatePiece;
resetButton.onclick = resetPuzzle;
resetPuzzle();
