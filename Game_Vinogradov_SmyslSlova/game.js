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
        this.field = byId("field");
        this.question = byId("question");
        this.instruction = byId("instruction");
        byId("end-level").onclick = () => this.finishLevel("Уровень завершён игроком.");
        document.addEventListener("keydown", event => this.handleKey(event));
        this.startLevel();
    }

    startLevel() {
        // Берём четыре разных случайных задания текущего уровня.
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
        byId("end-level").disabled = false;
        byId("summary").hidden = true;
        document.querySelector(".play-area").hidden = false;
        byId("level-number").textContent = "Уровень " + this.level + " из 3" + (this.demo ? " · демонстрация" : "");
        byId("level-name").textContent = this.settings.title;
        byId("player-label").textContent = this.name + " · +" + this.settings.reward + " / −" + this.settings.penalty + " баллов за раунд";
        this.field.style.setProperty("--speed", this.settings.animation);
        this.renderQuestion();
        this.tick();
        this.timer = setInterval(() => this.tick(), 200);
    }

    tick() {
        if (!this.active) return;
        const left = Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000));
        byId("time").textContent = left + " с";
        byId("time-bar").style.width = left / this.settings.time * 100 + "%";
        byId("time-bar").classList.toggle("warning", left <= 15);
        if (left === 0) this.finishLevel("Время уровня истекло.");
    }

    updateStats() {
        byId("score").textContent = this.total;
        byId("correct").textContent = this.correct + " / 4";
        byId("round").textContent = Math.min(this.index + 1, 4) + " / 4";
    }

    showFeedback(text, error = false) {
        byId("feedback").textContent = text;
        byId("feedback").classList.toggle("error", error);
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
        else if (this.level === 2) this.renderPath(question);
        else this.renderGroups(question);
    }

    answer(correct, explanation) {
        // Не принимаем второй ответ, пока не появился следующий раунд.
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

    // Уровень 1: создать кнопки и проверить двойное нажатие.
    renderPairs(question) {
        this.question.textContent = question.question;
        this.instruction.textContent = "Дважды нажмите на нужное слово. С клавиатуры — Tab и Enter.";
        const options = makeElement("div", "word-options");
        for (const word of shuffle([question.answer, ...question.choices])) {
            const button = makeElement("button", "word-option", word);
            button.type = "button";
            const submit = () => {
                if (!this.active || this.locked) return;
                const correct = word === question.answer;
                button.classList.add(correct ? "good" : "bad");
                options.querySelectorAll("button").forEach(option => option.disabled = true);
                this.answer(correct, correct ? "Верная смысловая связь!" : "Правильный ответ: " + question.answer + ".");
            };
            button.ondblclick = submit;
            button.onkeydown = event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    submit();
                }
            };
            options.append(button);
        }
        this.field.append(options);
    }

    // Уровень 2: создать поле и три возможных цели.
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
        // Нумеруем клетки от 0 до 14. Последняя клетка каждой строки — цель.
        for (let index = 0; index < 15; index++) {
            const cell = makeElement("div", "path-cell");
            if (blocked.has(index)) cell.classList.add("wall");
            if (index % 5 === 4) {
                const adult = destinations[Math.floor(index / 5)];
                cell.classList.add("goal");
                cell.append(makeElement("span", "animal-icon", adult.adultIcon));
                cell.append(makeElement("span", "", adult.adult));
            }
            cells.push(cell);
            grid.append(cell);
        }
        const start = Math.floor(Math.random() * 3) * 5;
        const mover = makeElement("span", "mover", family.childIcon);
        mover.setAttribute("aria-label", family.child);
        cells[start].append(mover);
        cells[start].classList.add("path");
        this.path = { family, destinations, blocked, cells, position: start, mover };
        const arrows = makeElement("div", "arrows");
        for (const [direction, key, symbol, label] of [
            ["up", "ArrowUp", "↑", "Вверх"],
            ["left", "ArrowLeft", "←", "Влево"],
            ["down", "ArrowDown", "↓", "Вниз"],
            ["right", "ArrowRight", "→", "Вправо"]
        ]) {
            const button = makeElement("button", direction, symbol);
            button.type = "button";
            button.setAttribute("aria-label", label);
            button.onclick = () => this.movePath(key);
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

    // Переместить персонажа на соседнюю клетку.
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

    // Уровень 3: создать карточки и две области для переноса.
    renderGroups(question) {
        this.question.textContent = question.question;
        this.instruction.textContent = "Перетащите каждую карточку в нужную группу или выберите её и нажмите на группу.";
        const categories = shuffle(question.categories);
        const items = [];
        for (const category of categories) {
            for (const [name, icon] of shuffle(category.animals).slice(0, 2)) {
                items.push({ name, icon, category: category.name });
            }
        }
        const cards = makeElement("div", "animal-cards");
        const baskets = makeElement("div", "baskets");
        this.group = { total: items.length, placed: 0, errors: 0, selected: null };
        for (const category of categories) {
            const basket = makeElement("button", "basket");
            basket.type = "button";
            basket.dataset.category = category.name;
            basket.append(makeElement("strong", "", category.name), makeElement("span", "basket-items"));
            const placeSelected = () => {
                if (this.group.selected) this.placeAnimal(this.group.selected, basket);
            };
            // dragover разрешает перенос карточки в эту область.
            basket.ondragover = event => event.preventDefault();
            basket.ondrop = event => {
                event.preventDefault();
                placeSelected();
            };
            basket.onclick = placeSelected;
            baskets.append(basket);
        }
        for (const item of shuffle(items)) {
            const card = makeElement("button", "animal-card");
            card.type = "button";
            card.append(makeElement("span", "", item.icon), document.createTextNode(item.name));
            item.element = card;
            card.draggable = true;
            card.ondragstart = event => {
                this.selectAnimal(item);
                event.dataTransfer.setData("text/plain", item.name);
            };
            // Запасной способ для сенсорного экрана: выбрать карточку и группу.
            card.onclick = () => this.selectAnimal(item);
            cards.append(card);
        }
        this.field.append(cards, baskets);
    }

    selectAnimal(item) {
        if (!this.active || this.locked || item.placed) return;
        if (this.group.selected) this.group.selected.element.classList.remove("selected");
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
        byId("end-level").disabled = true;
        const passed = this.correct >= 3 && this.levelScore > 0;
        if (passed && !this.demo) this.completed++;
        byId("summary").hidden = false;
        document.querySelector(".play-area").hidden = true;
        byId("summary-title").textContent = passed ? "Уровень пройден!" : "Уровень не пройден";
        byId("summary-text").textContent = reason + " Верно: " + this.correct + " из 4. Баллы за уровень: " + this.levelScore + ".";
        const controls = byId("summary-controls");
        controls.replaceChildren();
        const makeButton = (text, action) => {
            const button = makeElement("button", "", text);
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
            makeButton("Вернуться к выбору", () => location.href = "index.html");
        } else if (passed && this.level < 3) {
            makeButton("Следующий уровень →", () => { this.level++; this.startLevel(); });
            makeButton("Завершить игру", () => this.finishGame());
        } else {
            this.saveResult();
            makeButton("Посмотреть рейтинг →", () => this.finishGame());
        }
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
