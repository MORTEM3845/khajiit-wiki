"use strict";

class WordGame {
    constructor(params) {
        this.name = (params.get("name") || "Игрок").trim().slice(0, 24) || "Игрок";
        this.palette = applyPalette(params.get("palette"));
        this.demo = params.get("demo") === "1";
        const requestedLevel = Number(params.get("level"));
        this.level = this.demo && [1, 2, 3].includes(requestedLevel) ? requestedLevel : 1;
        this.id = params.get("id") || createRunId();
        this.total = 0;
        this.completed = 0;
        this.totalCorrect = 0;
        this.totalAnswered = 0;
        this.field = document.querySelector("#field");
        this.question = document.querySelector("#question");
        this.instruction = document.querySelector("#instruction");
        this.feedback = document.querySelector("#feedback");
        this.summary = document.querySelector("#summary");
        this.endButton = document.querySelector("#end-level");
        this.totalDisplay = document.querySelector("#score");
        this.correctDisplay = document.querySelector("#correct");
        this.roundDisplay = document.querySelector("#round");
        this.timeDisplay = document.querySelector("#time");
        this.bar = document.querySelector("#time-bar");
        this.endButton.addEventListener("click", () => this.finishLevel("Уровень завершён игроком."));
        document.addEventListener("keydown", event => this.handleKey(event));
        this.startLevel();
    }

    startLevel() {
        this.settings = levelSettings[this.level - 1];
        this.questions = shuffle(this.settings.questions).slice(0, 4);
        this.index = 0;
        this.correct = 0;
        this.levelScore = 0;
        this.deadline = Date.now() + this.settings.time * 1000;
        this.active = true;
        this.locked = false;
        this.path = null;
        this.group = null;
        this.endButton.disabled = false;
        this.summary.hidden = true;
        document.querySelector(".play-area").hidden = false;
        document.querySelector("#level-number").textContent = "Уровень " + this.level + " из 3" + (this.demo ? " · демонстрация" : "");
        document.querySelector("#level-name").textContent = this.settings.title;
        document.querySelector("#player-label").textContent = this.name + " · +" + this.settings.reward + " / −" + this.settings.penalty + " баллов за раунд";
        this.field.style.setProperty("--speed", this.settings.animation);
        this.renderQuestion();
        this.tick();
        this.timer = setInterval(() => this.tick(), 200);
    }

    tick() {
        if (!this.active) return;
        const left = Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000));
        this.timeDisplay.textContent = left + " с";
        this.bar.style.width = Math.min(100, left / this.settings.time * 100) + "%";
        this.bar.classList.toggle("warning", left <= 15);
        if (left === 0) this.finishLevel("Время уровня истекло.");
    }

    updateStats() {
        this.totalDisplay.textContent = this.total;
        this.correctDisplay.textContent = this.correct + " / 4";
        this.roundDisplay.textContent = Math.min(this.index + 1, 4) + " / 4";
    }

    showFeedback(text, error = false) {
        this.feedback.textContent = text;
        this.feedback.classList.toggle("error", error);
    }

    renderQuestion() {
        this.locked = false;
        this.path = null;
        this.group = null;
        this.field.replaceChildren();
        this.showFeedback("");
        this.updateStats();
        const question = this.questions[this.index];
        if (this.level === 1) this.renderPairs(question);
        if (this.level === 2) this.renderPath(question);
        if (this.level === 3) this.renderGroups(question);
    }

    answer(correct, explanation) {
        if (!this.active || this.locked) return;
        this.locked = true;
        const change = correct ? this.settings.reward : -this.settings.penalty;
        this.total += change;
        this.levelScore += change;
        this.totalAnswered++;
        if (correct) {
            this.correct++;
            this.totalCorrect++;
        }
        this.showFeedback((correct ? "+" + change + " баллов. " : "−" + this.settings.penalty + " баллов. ") + explanation, !correct);
        this.index++;
        this.updateStats();
        this.transition = setTimeout(() => {
            if (!this.active) return;
            if (this.index === 4) this.finishLevel("Все задания уровня выполнены.");
            else this.renderQuestion();
        }, Math.max(380, 750 - this.level * 100));
    }

    renderPairs(question) {
        this.question.textContent = question.question;
        this.instruction.textContent = "Дважды нажмите на нужное слово. С клавиатуры — Tab и Enter.";
        const options = makeElement("div", "word-options");
        for (const word of shuffle([question.answer, ...question.choices])) {
            const button = makeElement("button", "word-option", word);
            button.type = "button";
            let lastTap = 0;
            const submit = () => {
                if (!this.active || this.locked) return;
                const correct = word === question.answer;
                button.classList.add(correct ? "good" : "bad");
                options.querySelectorAll("button").forEach(option => option.disabled = true);
                this.answer(correct, correct ? "Верная смысловая связь!" : "Правильный ответ: " + question.answer + ".");
            };
            button.addEventListener("click", () => {
                options.querySelectorAll(".selected").forEach(option => option.classList.remove("selected"));
                button.classList.add("selected");
            });
            button.addEventListener("dblclick", submit);
            button.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    submit();
                }
            });
            button.addEventListener("pointerup", event => {
                if (event.pointerType === "touch") {
                    if (Date.now() - lastTap < 450) submit();
                    lastTap = Date.now();
                }
            });
            options.append(button);
        }
        this.field.append(options);
    }

    renderPath(family) {
        this.question.textContent = "Помогите детёнышу («" + family.child + "») найти взрослое животное.";
        this.instruction.textContent = "Используйте стрелки на клавиатуре или кнопки. Обходите препятствия.";
        const other = shuffle(animalFamilies.filter(item => item !== family)).slice(0, 2);
        const destinations = shuffle([family, ...other]);
        const targetRow = destinations.indexOf(family);
        const obstacleRows = [0, 1, 2].filter(row => row !== targetRow);
        // Последняя клетка перед правильной целью всегда остаётся доступной.
        const blocked = new Set([1 + Math.floor(Math.random() * 3) * 5, 3 + shuffle(obstacleRows)[0] * 5]);
        const layout = makeElement("div", "path-layout");
        const grid = makeElement("div", "path-grid");
        const cells = [];
        for (let row = 0; row < 3; row++) {
            for (let column = 0; column < 5; column++) {
                const cell = makeElement("div", "path-cell");
                const index = row * 5 + column;
                if (blocked.has(index)) cell.classList.add("wall");
                if (column === 4) {
                    cell.classList.add("goal");
                    cell.append(makeElement("span", "animal-icon", destinations[row].adultIcon), makeElement("span", "", destinations[row].adult));
                }
                cells.push(cell);
                grid.append(cell);
            }
        }
        const start = Math.floor(Math.random() * 3) * 5;
        const mover = makeElement("span", "mover", family.childIcon);
        mover.setAttribute("aria-label", family.child);
        cells[start].append(mover);
        cells[start].classList.add("path");
        this.path = { family, destinations, blocked, cells, position: start, mover };
        const arrows = makeElement("div", "arrows");
        for (const [direction, key, symbol] of [["up","ArrowUp","↑"],["left","ArrowLeft","←"],["down","ArrowDown","↓"],["right","ArrowRight","→"]]) {
            const button = makeElement("button", direction, symbol);
            button.type = "button";
            button.setAttribute("aria-label", { up:"Вверх", left:"Влево", down:"Вниз", right:"Вправо" }[direction]);
            button.addEventListener("click", () => this.movePath(key));
            arrows.append(button);
        }
        layout.append(grid, arrows);
        this.field.append(layout);
    }

    handleKey(event) {
        if (this.active && this.path !== null && event.key.startsWith("Arrow")) {
            event.preventDefault();
            this.movePath(event.key);
        }
    }

    movePath(key) {
        const path = this.path;
        if (!path || !this.active || this.locked) return;
        const row = Math.floor(path.position / 5);
        const column = path.position % 5;
        const shift = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[key];
        if (!shift) return;
        const nextRow = row + shift[0], nextColumn = column + shift[1];
        if (nextRow < 0 || nextRow > 2 || nextColumn < 0 || nextColumn > 4) return;
        const next = nextRow * 5 + nextColumn;
        if (path.blocked.has(next)) {
            this.showFeedback("На пути препятствие. Попробуйте обойти его.", true);
            return;
        }
        path.position = next;
        path.cells[next].classList.add("path");
        path.cells[next].append(path.mover);
        this.showFeedback("");
        if (nextColumn === 4) {
            const correct = path.destinations[nextRow] === path.family;
            this.answer(correct, correct ? "Детёныш нашёл родителя!" : "Нужное животное: " + path.family.adult + ".");
        }
    }

    renderGroups(question) {
        this.question.textContent = question.question;
        this.instruction.textContent = "Перетащите каждую карточку в нужную группу или выберите её и нажмите на группу.";
        const categories = shuffle(question.categories);
        const items = shuffle(categories.flatMap(category =>
            shuffle(category.animals).slice(0, 2).map(([name, icon]) => ({ name, icon, category: category.name }))));
        const cards = makeElement("div", "animal-cards");
        const baskets = makeElement("div", "baskets");
        this.group = { total: items.length, placed: 0, errors: 0, selected: null };
        for (const category of categories) {
            const basket = makeElement("button", "basket");
            basket.type = "button";
            basket.dataset.category = category.name;
            basket.append(makeElement("strong", "", category.name), makeElement("span", "basket-items"));
            basket.addEventListener("click", () => {
                if (this.group?.selected) this.placeAnimal(this.group.selected, basket);
            });
            baskets.append(basket);
        }
        items.forEach(item => {
            const card = makeElement("button", "animal-card");
            card.type = "button";
            card.append(makeElement("span", "", item.icon), document.createTextNode(item.name));
            item.element = card;
            let drag = null;
            card.addEventListener("pointerdown", event => {
                if (event.button !== 0 || !this.active || this.locked || item.placed) return;
                this.selectAnimal(item);
                drag = { x: event.clientX, y: event.clientY, moved: false };
                card.setPointerCapture(event.pointerId);
            });
            card.addEventListener("pointermove", event => {
                if (!drag) return;
                const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
                if (Math.hypot(dx, dy) > 4) drag.moved = true;
                if (drag.moved) {
                    card.classList.add("dragging");
                    card.style.transform = "translate(" + dx + "px," + dy + "px)";
                }
            });
            card.addEventListener("pointerup", event => {
                if (!drag) return;
                const moved = drag.moved;
                drag = null;
                card.classList.remove("dragging");
                card.style.transform = "";
                if (moved) {
                    const target = Array.from(baskets.children).find(basket => {
                        const box = basket.getBoundingClientRect();
                        return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
                    });
                    if (target) this.placeAnimal(item, target);
                }
            });
            card.addEventListener("pointercancel", () => {
                drag = null;
                card.classList.remove("dragging");
                card.style.transform = "";
            });
            card.addEventListener("click", () => this.selectAnimal(item));
            cards.append(card);
        });
        this.field.append(cards, baskets);
    }

    selectAnimal(item) {
        if (!this.active || this.locked || item.placed) return;
        this.group.selected?.element.classList.remove("selected");
        this.group.selected = item;
        item.element.classList.add("selected");
    }

    placeAnimal(item, basket) {
        if (!this.active || this.locked || item.placed) return;
        if (item.category !== basket.dataset.category) {
            this.group.errors++;
            this.total -= 3;
            this.levelScore -= 3;
            this.updateStats();
            this.showFeedback("−3 балла. " + item.name + " относится к другой группе.", true);
            return;
        }
        item.placed = true;
        item.element.classList.add("placed");
        item.element.disabled = true;
        this.group.selected = null;
        this.group.placed++;
        basket.querySelector(".basket-items").append(makeElement("span", "", item.icon + " " + item.name));
        this.showFeedback("Верно! Помещено " + this.group.placed + " из " + this.group.total + ".");
        if (this.group.placed === this.group.total) {
            this.answer(this.group.errors === 0, this.group.errors === 0 ? "Все животные распределены правильно!" : "Группы собраны, но в раунде были ошибки.");
        }
    }

    finishLevel(reason) {
        if (!this.active) return;
        this.active = false;
        this.locked = true;
        clearInterval(this.timer);
        clearTimeout(this.transition);
        this.endButton.disabled = true;
        const passed = this.correct >= 3 && this.levelScore > 0;
        if (passed && !this.demo) this.completed++;
        this.summary.hidden = false;
        document.querySelector(".play-area").hidden = true;
        document.querySelector("#summary-title").textContent = passed ? "Уровень пройден!" : "Уровень не пройден";
        document.querySelector("#summary-text").textContent = reason + " Верно: " + this.correct + " из 4. Баллы за уровень: " + this.levelScore + ".";
        const controls = document.querySelector("#summary-controls");
        controls.replaceChildren();
        const makeButton = (text, action, primary = true) => {
            const button = makeElement("button", primary ? "button" : "secondary-button", text);
            button.type = "button";
            button.addEventListener("click", action);
            controls.append(button);
        };
        if (this.demo) {
            makeButton("Повторить уровень", () => {
                this.total = 0;
                this.totalCorrect = 0;
                this.totalAnswered = 0;
                this.startLevel();
            });
            makeButton("Вернуться к выбору", () => location.href = "index.html", false);
        } else if (passed && this.level < 3) {
            makeButton("Следующий уровень →", () => { this.level++; this.startLevel(); });
            makeButton("Завершить игру", () => this.finishGame(), false);
        } else {
            this.saveResult();
            makeButton("Посмотреть рейтинг →", () => this.finishGame());
        }
        this.summary.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    saveResult() {
        if (this.savedResult) return this.savedResult;
        const record = {
            id: this.id, name: this.name, score: this.total, completed: this.completed,
            correct: this.totalCorrect, answered: this.totalAnswered, date: new Date().toISOString(),
            result: this.completed === 3 ? "Победа" : "Завершена"
        };
        GameStorage.save(record);
        this.savedResult = record;
        return this.savedResult;
    }

    finishGame() {
        const record = this.saveResult();
        const params = new URLSearchParams({ ...record, palette: this.palette });
        location.href = "rating.html?" + params;
    }
}

const game = new WordGame(new URLSearchParams(location.search));
