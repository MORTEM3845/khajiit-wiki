"use strict";

var WordGame = function(params) {
    this.name = (params.get("name") || "Игрок").trim().slice(0, 24) || "Игрок";
    this.palette = applyPalette(params.get("palette"));
    this.difficulty = normalizeDifficulty(params.get("difficulty"));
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
    byId("return-start").onclick = () => location.href = "index.html?" + new URLSearchParams({ difficulty: this.difficulty });
    document.addEventListener("keydown", event => {
        if (this.active && this.level === 2 && arrowKeys.some(arrow => arrow.key === event.key)) {
            event.preventDefault();
            if (!event.repeat) this.pressArrow(event.key);
        }
    });
    this.startLevel();
};

WordGame.prototype.startLevel = function() {
    this.settings = { ...levelSettings[this.level - 1], ...difficultySettings[this.difficulty][this.level - 1] };
    this.questions = shuffle(this.settings.questions).slice(0, 4);
    this.index = 0;
    this.correct = 0;
    this.levelScore = 0;
    this.correctTarget = this.settings.lengths ? this.settings.lengths.reduce((sum, length) => sum + length, 0) : 4;
    this.deadline = Date.now() + this.settings.time * 1000;
    this.active = true;
    this.field.closest("main").classList.toggle("rhythm-mode", this.level === 2);
    byId("end-level").disabled = false;
    byId("summary").hidden = true;
    document.querySelector(".play-area").hidden = false;
    byId("level-number").textContent = "Уровень " + this.level + " из 3" + (this.demo ? " · демонстрация" : "");
    byId("level-name").textContent = this.settings.title;
    byId("player-label").textContent = this.name + " · " + difficultyLabels[this.difficulty] + " сложность · +" + this.settings.reward + " / −" + this.settings.penalty + " баллов за " + (this.level === 2 ? "стрелку" : "раунд");
    byId("correct-label").textContent = this.level === 2 ? "Попадания:" : "Верно:";
    this.field.style.setProperty("--speed", this.settings.animation);
    this.renderQuestion();
    this.tick();
    this.timer = setInterval(() => this.tick(), this.level === 2 ? 40 : 200);
};

WordGame.prototype.tick = function() {
    const now = Date.now();
    const left = Math.max(0, Math.ceil((this.deadline - now) / 1000));
    byId("time").textContent = left + " с";
    byId("time-bar").style.width = left / this.settings.time * 100 + "%";
    byId("time-bar").classList.toggle("warning", left <= 15);
    if (left === 0) this.finishLevel("Время уровня истекло.");
    else if (this.level === 2) this.tickRhythm(now);
};

WordGame.prototype.updateStats = function() {
    byId("score").textContent = this.total;
    byId("level-score").textContent = this.levelScore + " / " + this.settings.target;
    byId("correct").textContent = this.correct + " / " + this.correctTarget;
    byId("round").textContent = Math.min(this.index + 1, 4) + " / 4";
};

WordGame.prototype.showFeedback = function(text, error = false) {
    byId("feedback").textContent = text;
    byId("feedback").classList.toggle("error", error);
};

WordGame.prototype.renderQuestion = function() {
    this.locked = false;
    this.rhythm = null;
    this.group = null;
    this.field.replaceChildren();
    this.showFeedback("");
    this.updateStats();
    const question = this.questions[this.index];
    if (this.level === 1) this.renderPairs(question);
    else if (this.level === 2) this.renderRhythm(question);
    else this.renderGroups(question);
};

WordGame.prototype.answer = function(correct, explanation) {
    if (!this.active || this.locked) return;
    this.recordAnswer(correct, explanation);
    this.advanceRound();
};

WordGame.prototype.recordAnswer = function(correct, explanation) {
    const change = correct ? this.settings.reward : -this.settings.penalty;
    this.total += change;
    this.levelScore += change;
    this.totalAnswered++;
    if (correct) {
        this.correct++;
        this.totalCorrect++;
    }
    this.showFeedback((correct ? "+" + change : "−" + this.settings.penalty) + " баллов. " + explanation, !correct);
    this.updateStats();
};

WordGame.prototype.advanceRound = function() {
    this.locked = true;
    this.index++;
    this.updateStats();
    this.transition = setTimeout(() => {
        if (this.index === 4) this.finishLevel("Все задания уровня выполнены.");
        else this.renderQuestion();
    }, 750 - this.level * 100);
};

WordGame.prototype.renderPairs = function(question) {
    byId("question").textContent = question.question;
    byId("instruction").textContent = "Для ответа, дважды нажмите ЛКМ, или Enter.";
    const options = makeElement("div", "word-options");
    const choices = shuffle(question.choices).slice(0, this.settings.options - 1);
    if (choices.length < this.settings.options - 1) {
        const extra = pairQuestions.map(item => item.answer).filter(word => word !== question.answer && !question.choices.includes(word));
        choices.push(shuffle(extra)[0]);
    }
    for (const word of shuffle([question.answer, ...choices])) {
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
};

WordGame.prototype.renderRhythm = function(family) {
    byId("question").textContent = family.child + " — " + family.adult;
    byId("instruction").textContent = "Нажимайте стрелки по порядку на клавиатуре или кнопками, пока они зелёные. Раннее, неверное нажатие или пропуск — штраф.";
    const layout = makeElement("div", "rhythm-layout");
    const stage = makeElement("div", "rhythm-stage");
    const sequence = makeElement("div", "rhythm-sequence");
    const notes = Array.from({ length: this.settings.lengths[this.index] }, () => arrowKeys[Math.floor(Math.random() * arrowKeys.length)]);
    const cells = notes.map(arrow => {
        const cell = makeElement("div", "rhythm-note", arrow.symbol);
        cell.setAttribute("aria-label", arrow.label);
        return cell;
    });
    sequence.append(...cells);
    const status = makeElement("p", "rhythm-status", "Приготовьтесь!");
    const track = makeElement("div", "rhythm-track");
    const bar = makeElement("div", "rhythm-bar");
    track.append(bar);
    const arrows = makeElement("div", "arrows");
    for (const arrow of arrowKeys) {
        const button = makeElement("button", arrow.direction, arrow.symbol);
        button.setAttribute("aria-label", arrow.label);
        button.onclick = () => this.pressArrow(arrow.key);
        arrows.append(button);
    }
    stage.append(sequence, status, track);
    layout.append(stage, arrows);
    this.field.append(layout);
    const preparation = this.index === 0 ? 3000 : 1600;
    this.rhythm = {
        notes, cells, status, bar, position: 0, resolved: false,
        startsAt: Date.now() + preparation, preparation, window: this.settings.windows[this.index]
    };
    this.tickRhythm(Date.now());
};

WordGame.prototype.tickRhythm = function(now) {
    const rhythm = this.rhythm;
    if (!rhythm || !this.active || this.locked) return;
    while (now >= rhythm.startsAt + rhythm.window) {
        if (!rhythm.resolved) this.scoreArrow(false, "Стрелка пропущена.");
        rhythm.position++;
        if (rhythm.position === rhythm.notes.length) {
            rhythm.status.textContent = "Последовательность завершена.";
            rhythm.bar.style.width = "0%";
            this.advanceRound();
            return;
        }
        rhythm.startsAt += rhythm.window + this.settings.gap;
        rhythm.preparation = this.settings.gap;
        rhythm.resolved = false;
    }
    const ready = now >= rhythm.startsAt;
    const cell = rhythm.cells[rhythm.position];
    cell.classList.toggle("waiting", !rhythm.resolved && !ready);
    cell.classList.toggle("ready", !rhythm.resolved && ready);
    rhythm.bar.classList.toggle("waiting", !ready);
    const fraction = ready ? (rhythm.startsAt + rhythm.window - now) / rhythm.window : (rhythm.startsAt - now) / rhythm.preparation;
    rhythm.bar.style.width = Math.min(1, Math.max(0, fraction)) * 100 + "%";
    if (rhythm.resolved) {
        rhythm.status.textContent = "Ждите следующую стрелку.";
    } else {
        rhythm.status.textContent = ready ? "Нажимайте " + rhythm.notes[rhythm.position].symbol : "Приготовьтесь!";
    }
};

WordGame.prototype.pressArrow = function(key) {
    if (!this.active || this.locked || !this.rhythm) return;
    const now = Date.now();
    if (now >= this.deadline) {
        this.finishLevel("Время уровня истекло.");
        return;
    }
    this.tickRhythm(now);
    const rhythm = this.rhythm;
    if (this.locked || rhythm.resolved) return;
    if (now < rhythm.startsAt) this.scoreArrow(false, "Слишком рано!");
    else if (key !== rhythm.notes[rhythm.position].key) this.scoreArrow(false, "Неверная стрелка.");
    else this.scoreArrow(true, "Точное попадание!");
    this.tickRhythm(now);
};

WordGame.prototype.scoreArrow = function(correct, explanation) {
    const rhythm = this.rhythm;
    rhythm.resolved = true;
    const cell = rhythm.cells[rhythm.position];
    cell.classList.remove("waiting", "ready");
    cell.classList.add(correct ? "hit" : "miss");
    this.recordAnswer(correct, explanation);
};

WordGame.prototype.renderGroups = function(question) {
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
        for (const [name, icon] of shuffle(category.animals).slice(0, this.settings.cardsPerGroup)) {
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
    this.group.total = items.length;
    cards.append(...shuffle(items));
    this.field.append(cards, baskets);
};

WordGame.prototype.selectAnimal = function(card) {
    if (!this.active || this.locked || card.disabled) return;
    if (this.group.selected) this.group.selected.classList.remove("selected");
    this.group.selected = card;
    card.classList.add("selected");
};

WordGame.prototype.placeAnimal = function(basket) {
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
    this.showFeedback("Верно! Помещено " + this.group.placed + " из " + this.group.total + ".");
    if (this.group.placed === this.group.total) {
        const correct = this.group.errors === 0;
        this.answer(correct, correct ? "Все животные распределены правильно!" : "Группы собраны, но в раунде были ошибки.");
    }
};

WordGame.prototype.finishLevel = function(reason) {
    if (!this.active) return;
    this.active = false;
    this.locked = true;
    clearInterval(this.timer);
    clearTimeout(this.transition);
    const passed = this.levelScore >= this.settings.target && (this.level === 2 || this.correct >= 3);
    if (passed && !this.demo) this.completed++;
    byId("end-level").disabled = true;
    byId("summary").hidden = false;
    document.querySelector(".play-area").hidden = true;
    byId("summary-title").textContent = passed ? "Уровень пройден!" : "Уровень не пройден";
    byId("summary-text").textContent = reason + " " + (this.level === 2 ? "Попаданий: " : "Верно: ") + this.correct + " из " + this.correctTarget + ". Баллы за уровень: " + this.levelScore + " из необходимых " + this.settings.target + ".";
    const next = passed && !this.demo && this.level < 3;
    byId("next-level").hidden = !next;
    byId("repeat-level").hidden = !this.demo;
    byId("return-start").hidden = !this.demo;
    byId("finish-game").hidden = this.demo;
    byId("finish-game").textContent = next ? "Завершить игру" : "Посмотреть рейтинг →";
    if (!this.demo && !next) this.saveResult();
};

WordGame.prototype.saveResult = function() {
    if (this.savedResult) return this.savedResult;
    this.savedResult = {
        id: this.id, name: this.name, difficulty: this.difficulty, score: this.total, completed: this.completed,
        correct: this.totalCorrect, answered: this.totalAnswered, date: new Date().toISOString(),
        result: this.completed === 3 ? "Победа" : "Завершена"
    };
    GameStorage.save(this.savedResult);
    return this.savedResult;
};

WordGame.prototype.finishGame = function() {
    const record = this.saveResult();
    location.href = "rating.html?" + new URLSearchParams({ ...record, palette: this.palette });
};
const game = new WordGame(new URLSearchParams(location.search));
