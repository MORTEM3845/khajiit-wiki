const board = document.getElementById("board");
const rotateButton = document.getElementById("rotate");
const resetButton = document.getElementById("reset");
const count = document.getElementById("count");
const selection = document.getElementById("selection");
const message = document.getElementById("message");

const boardWidth = 760;
const boardHeight = 360;

// Для каждой детали задаём размер, начальное положение и место в домике.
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

// Переводим координаты в проценты, чтобы поле помещалось на узком экране.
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
    // Деталь закрепляется рядом с нужной точкой только при угле 0°.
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

// Координаты мыши или касания внутри уменьшенного поля.
function point(event) {
    const rect = board.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) / rect.width * boardWidth,
        y: (event.clientY - rect.top) / rect.height * boardHeight
    };
}

function startDrag(event, piece) {
    if (event.button !== 0 || piece.element.disabled || drag !== null) {
        return;
    }

    event.preventDefault();
    selectPiece(piece);
    const mouse = point(event);

    // Запоминаем расстояние от указателя до центра детали.
    drag = {
        piece: piece,
        pointerId: event.pointerId,
        dx: mouse.x - piece.x,
        dy: mouse.y - piece.y
    };

    piece.element.setPointerCapture(event.pointerId);
    piece.element.classList.add("dragging");
    piece.element.style.zIndex = 20;
}

function moveDrag(event) {
    if (drag === null || event.pointerId !== drag.pointerId) {
        return;
    }

    const piece = drag.piece;
    const mouse = point(event);
    let halfWidth = piece.w / 2;
    let halfHeight = piece.h / 2;

    // При повороте на 90° ширина и высота меняются местами.
    if (piece.angle === 90 || piece.angle === 270) {
        halfWidth = piece.h / 2;
        halfHeight = piece.w / 2;
    }

    // Не даём детали выйти за границы поля.
    piece.x = Math.max(halfWidth, Math.min(boardWidth - halfWidth, mouse.x - drag.dx));
    piece.y = Math.max(halfHeight, Math.min(boardHeight - halfHeight, mouse.y - drag.dy));
    drawPiece(piece);
}

function endDrag(event) {
    if (drag === null || event.pointerId !== drag.pointerId) {
        return;
    }

    const piece = drag.piece;
    drag = null;
    piece.element.classList.remove("dragging");
    piece.element.style.zIndex = 10 + piece.layer;
    checkPlacement(piece);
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

// Создаём контуры домика и кнопки-детали один раз.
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

    element.onpointerdown = function(event) {
        startDrag(event, piece);
    };
    element.onfocus = function() {
        selectPiece(piece);
    };
    board.append(element);
}

// Pointer-события работают и с мышью, и с сенсорным экраном.
board.onpointermove = moveDrag;
board.onpointerup = endDrag;
board.onpointercancel = endDrag;
rotateButton.onclick = rotatePiece;
resetButton.onclick = resetPuzzle;
resetPuzzle();
