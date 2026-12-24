const board = document.getElementById("board");
const rotateButton = document.getElementById("rotate");
const resetButton = document.getElementById("reset");
const message = document.getElementById("message");

const boardWidth = 760;
const boardHeight = 360;

const pieces = [
    { name: "Стена", type: "wall", w: 166, h: 116, startX: 250, startY: 112, startAngle: 180, targetX: 570, targetY: 219, layer: 1 },
    { name: "Купол", type: "roof", w: 200, h: 96, startX: 106, startY: 150, startAngle: 90, targetX: 570, targetY: 117, layer: 2 },
    { name: "Полумесяц", type: "moon", w: 38, h: 38, startX: 215, startY: 310, startAngle: 180, targetX: 570, targetY: 50, layer: 3 },
    { name: "Арочная дверь", type: "door", w: 46, h: 76, startX: 88, startY: 306, startAngle: 270, targetX: 570, targetY: 237, layer: 4 },
    { name: "Левое окно", type: "window", w: 32, h: 42, startX: 190, startY: 227, startAngle: 90, targetX: 520, targetY: 211, layer: 5 },
    { name: "Правое окно", type: "window", w: 32, h: 42, startX: 271, startY: 227, startAngle: 270, targetX: 620, targetY: 211, layer: 6 },
    { name: "Ступени", type: "steps", w: 184, h: 16, startX: 350, startY: 253, startAngle: 90, targetX: 570, targetY: 282, layer: 7 }
];

let selected = null;
let drag = null;
let placed = 0;
let successTimer = null;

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

    rotateButton.disabled = selected === null;
    if (selected !== null) {
        piece.element.classList.add("selected");
    }
}

function showSuccess() {
    const text = "Отлично! Домик каджита собран правильно";
    let marks = 3;
    message.textContent = text + "!!!";

    successTimer = setInterval(function() {
        marks--;
        if (marks === 0) {
            message.textContent = "";
            clearInterval(successTimer);
            successTimer = null;
        } else {
            message.textContent = text + "!".repeat(marks);
        }
    }, 700);
}

function checkPlacement(piece) {
    const dx = Math.abs(piece.x - piece.targetX);
    const dy = Math.abs(piece.y - piece.targetY);
    if (dx > 23 || dy > 23 || piece.angle !== 0) {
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

    if (placed === pieces.length) {
        showSuccess();
    }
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
    clearInterval(successTimer);
    successTimer = null;
    message.textContent = "";

    for (const piece of pieces) {
        piece.x = piece.startX;
        piece.y = piece.startY;
        piece.angle = piece.startAngle;
        piece.element.disabled = false;
        piece.element.className = "piece " + piece.type;
        piece.element.style.zIndex = 10 + piece.layer;
        drawPiece(piece);
    }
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
document.addEventListener("keydown", function(event) {
    if (event.code === "KeyR" && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
        rotatePiece();
    }
});
rotateButton.onclick = rotatePiece;
resetButton.onclick = resetPuzzle;
resetPuzzle();
