"use strict";

class WordGame {
    constructor(params) {
        this.name = (params.get("name") || "Игрок").trim().slice(0, 24) || "Игрок";
        this.palette = applyPalette(params.get("palette"));
        this.demo = params.get("demo") === "1";
        this.level = 1;
        if (this.demo && [1, 2, 3].includes(Number(params.get("level")))) {
            this.level = Number(params.get("level"));
        }
        this.id = params.get("id") || createRunId();
        this.total = 0;
        this.completed = 0;
        this.totalCorrect = 0;
        this.totalAnswered = 0;
        this.field = byId("field");
        byId("end-level").onclick = () => this.finishLevel("Уровень завершён игроком.");
        byId("next-level").onclick = () => {
            this.level++;
            this.startLevel();
        };
        byId("repeat-level").onclick = () => {
            this.total = 0;
            this.totalCorrect = 0;
            this.totalAnswered = 0;
            this.startLevel();
        };
        byId("finish-game").onclick = () => this.finishGame();
        byId("return-start").onclick = () => location.href = "index.html";
        document.addEventListener("keydown", event => {
            if (this.active && this.level === 2 && event.key.startsWith("Arrow")) {
                event.preventDefault();
                this.movePath(event.key);
            }
        });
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

    // После ответа начисляем баллы и переходим к следующему заданию.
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
        this.showFeedback((correct ? "+" + change : "−" + this.settings.penalty) + " баллов. " + explanation, !correct);
        this.index++;
        this.updateStats();
        this.transition = setTimeout(() => {
            if (this.index === 4) this.finishLevel("Все задания уровня выполнены.");
            else this.renderQuestion();
        }, 750 - this.level * 100);
    }

    // Уровень 1. Выбор правильного слова двойным нажатием.
    renderPairs(question) {
        byId("question").textContent = question.question;
        byId("instruction").textContent = "Дважды нажмите на нужное слово. С клавиатуры — Tab и Enter.";
        const options = makeElement("div", "word-options");
        for (const word of shuffle([question.answer, ...question.choices])) {
            const button = makeElement("button", "word-option", word);
            const choose = () => {
                if (!this.active || this.locked) return;
                const correct = word === question.answer;
                button.classList.add(correct ? "good" : "bad");
                for (const option of options.children) option.disabled = true;
                this.answer(correct, correct ? "Верная смысловая связь!" : "Правильный ответ: " + question.answer + ".");
            };
            button.ondblclick = choose;
            button.onkeydown = event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    choose();
                }
            };
            options.append(button);
        }
        this.field.append(options);
    }

    // Уровень 2. Поле из 15 клеток, три цели и два препятствия.
    renderPath(family) {
        byId("question").textContent = "Помогите детёнышу («" + family.child + "») найти взрослое животное.";
        byId("instruction").textContent = "Используйте стрелки на клавиатуре или кнопки. Обходите препятствия.";
        const other = shuffle(animalFamilies.filter(item => item !== family)).slice(0, 2);
        const destinations = shuffle([family, ...other]);
        const targetRow = destinations.indexOf(family);
        const wrongRows = [0, 1, 2].filter(row => row !== targetRow);
        const blocked = [1 + Math.floor(Math.random() * 3) * 5, 3 + shuffle(wrongRows)[0] * 5];
        const layout = makeElement("div", "path-layout");
        const grid = makeElement("div", "path-grid");
        const cells = [];
        for (let i = 0; i < 15; i++) {
            const cell = makeElement("div", "path-cell");
            if (blocked.includes(i)) cell.classList.add("wall");
            // В последней колонке размещаются взрослые животные.
            if (i % 5 === 4) {
                const adult = destinations[Math.floor(i / 5)];
                cell.classList.add("goal");
                cell.append(makeElement("span", "animal-icon", adult.adultIcon), makeElement("span", "", adult.adult));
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
            ["up", "ArrowUp", "↑", "Вверх"], ["left", "ArrowLeft", "←", "Влево"],
            ["down", "ArrowDown", "↓", "Вниз"], ["right", "ArrowRight", "→", "Вправо"]
        ]) {
            const button = makeElement("button", direction, symbol);
            button.setAttribute("aria-label", label);
            button.onclick = () => this.movePath(key);
            arrows.append(button);
        }
        layout.append(grid, arrows);
        this.field.append(layout);
    }

    movePath(key) {
        if (!this.path || !this.active || this.locked) return;
        const path = this.path;
        const shift = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[key];
        if (!shift) return;
        const row = Math.floor(path.position / 5) + shift[0];
        const column = path.position % 5 + shift[1];
        if (row < 0 || row > 2 || column < 0 || column > 4) return;
        const next = row * 5 + column;
        if (path.blocked.includes(next)) {
            this.showFeedback("На пути препятствие. Попробуйте обойти его.", true);
            return;
        }
        path.position = next;
        path.cells[next].classList.add("path");
        path.cells[next].append(path.mover);
        this.showFeedback("");
        if (column === 4) {
            const correct = path.destinations[row] === path.family;
            this.answer(correct, correct ? "Детёныш нашёл родителя!" : "Нужное животное: " + path.family.adult + ".");
        }
    }

    // Уровень 3. Четыре карточки перемещаются в две группы.
    renderGroups(question) {
        byId("question").textContent = question.question;
        byId("instruction").textContent = "Перетащите каждую карточку в нужную группу или выберите её и нажмите на группу.";
        const cards = makeElement("div", "animal-cards");
        const baskets = makeElement("div", "baskets");
        const items = [];
        this.group = { placed: 0, errors: 0, selected: null };
        for (const category of shuffle(question.categories)) {
            const basket = makeElement("button", "basket");
            basket.dataset.category = category.name;
            basket.append(makeElement("strong", "", category.name), makeElement("span", "basket-items"));
            basket.ondragover = event => event.preventDefault();
            basket.ondrop = event => {
                event.preventDefault();
                this.placeAnimal(basket);
            };
            basket.onclick = () => this.placeAnimal(basket);
            baskets.append(basket);
            for (const [name, icon] of shuffle(category.animals).slice(0, 2)) {
                const card = makeElement("button", "animal-card");
                card.append(makeElement("span", "", icon), document.createTextNode(name));
                card.dataset.category = category.name;
                card.draggable = true;
                card.ondragstart = event => {
                    this.selectAnimal(card);
                    event.dataTransfer.setData("text/plain", name);
                };
                card.onclick = () => this.selectAnimal(card);
                items.push(card);
            }
        }
        cards.append(...shuffle(items));
        this.field.append(cards, baskets);
    }

    selectAnimal(card) {
        if (!this.active || this.locked || card.disabled) return;
        if (this.group.selected) this.group.selected.classList.remove("selected");
        this.group.selected = card;
        card.classList.add("selected");
    }

    placeAnimal(basket) {
        const card = this.group.selected;
        if (!this.active || this.locked || !card) return;
        if (card.dataset.category !== basket.dataset.category) {
            this.group.errors++;
            this.total -= 3;
            this.levelScore -= 3;
            this.updateStats();
            this.showFeedback("−3 балла. " + card.lastChild.textContent + " относится к другой группе.", true);
            return;
        }
        card.disabled = true;
        card.classList.add("placed");
        basket.querySelector(".basket-items").append(makeElement("span", "", card.firstChild.textContent + " " + card.lastChild.textContent));
        this.group.selected = null;
        this.group.placed++;
        this.showFeedback("Верно! Помещено " + this.group.placed + " из 4.");
        if (this.group.placed === 4) {
            const correct = this.group.errors === 0;
            this.answer(correct, correct ? "Все животные распределены правильно!" : "Группы собраны, но в раунде были ошибки.");
        }
    }

    finishLevel(reason) {
        if (!this.active) return;
        this.active = false;
        this.locked = true;
        clearInterval(this.timer);
        clearTimeout(this.transition);
        const passed = this.correct >= 3 && this.levelScore > 0;
        if (passed && !this.demo) this.completed++;
        byId("end-level").disabled = true;
        byId("summary").hidden = false;
        document.querySelector(".play-area").hidden = true;
        byId("summary-title").textContent = passed ? "Уровень пройден!" : "Уровень не пройден";
        byId("summary-text").textContent = reason + " Верно: " + this.correct + " из 4. Баллы за уровень: " + this.levelScore + ".";
        const next = passed && !this.demo && this.level < 3;
        byId("next-level").hidden = !next;
        byId("repeat-level").hidden = !this.demo;
        byId("return-start").hidden = !this.demo;
        byId("finish-game").hidden = this.demo;
        byId("finish-game").textContent = next ? "Завершить игру" : "Посмотреть рейтинг →";
        if (!this.demo && !next) this.saveResult();
    }

    saveResult() {
        if (this.savedResult) return this.savedResult;
        this.savedResult = {
            id: this.id, name: this.name, score: this.total, completed: this.completed,
            correct: this.totalCorrect, answered: this.totalAnswered, date: new Date().toISOString(),
            result: this.completed === 3 ? "Победа" : "Завершена"
        };
        GameStorage.save(this.savedResult);
        return this.savedResult;
    }

    finishGame() {
        const record = this.saveResult();
        location.href = "rating.html?" + new URLSearchParams({ ...record, palette: this.palette });
    }
}

const game = new WordGame(new URLSearchParams(location.search));
