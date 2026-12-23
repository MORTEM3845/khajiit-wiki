"use strict";

const pairQuestions = [
    { question: "Как называют детёныша лошади?", answer: "Жеребёнок", choices: ["Телёнок", "Щенок", "Козлёнок"] },
    { question: "Как называют детёныша коровы?", answer: "Телёнок", choices: ["Ягнёнок", "Жеребёнок", "Котёнок"] },
    { question: "Как называют детёныша собаки?", answer: "Щенок", choices: ["Лисёнок", "Котёнок", "Поросёнок"] },
    { question: "Как называют детёныша овцы?", answer: "Ягнёнок", choices: ["Телёнок", "Жеребёнок", "Оленёнок"] },
    { question: "Кто составляет пару со словом «барон»?", answer: "Баронесса", choices: ["Императрица", "Графиня", "Княгиня"] },
    { question: "Кто составляет пару со словом «король»?", answer: "Королева", choices: ["Принцесса", "Герцогиня", "Баронесса"] },
    { question: "Кто составляет пару со словом «петух»?", answer: "Курица", choices: ["Утка", "Гусыня", "Индюшка"] },
    { question: "Как называют детёныша лисы?", answer: "Лисёнок", choices: ["Волчонок", "Медвежонок", "Оленёнок"] },
    { question: "Продолжите ряд: кот, кошка, …", answer: "Котёнок", choices: ["Щенок", "Зайчонок", "Теленок"] },
    { question: "Продолжите ряд: селезень, утка, …", answer: "Утёнок", choices: ["Гусёнок", "Цыплёнок", "Индюшонок"] },
    { question: "Продолжите ряд: баран, овца, …", answer: "Ягнёнок", choices: ["Козлёнок", "Телёнок", "Поросёнок"] },
    { question: "Найдите пару: медведь — …", answer: "Медведица", choices: ["Волчица", "Лисица", "Олениха"] }
];

const animalFamilies = [
    { child: "Щенок", adult: "Собака" },
    { child: "Котёнок", adult: "Кошка" },
    { child: "Жеребёнок", adult: "Лошадь" },
    { child: "Телёнок", adult: "Корова" },
    { child: "Утёнок", adult: "Утка" },
    { child: "Ягнёнок", adult: "Овца" },
    { child: "Козлёнок", adult: "Коза" },
    { child: "Лисёнок", adult: "Лиса" },
    { child: "Медвежонок", adult: "Медведь" }
];

const groups = [
    { question: "Разделите животных на домашних и диких.", categories: [
        { name: "Домашние", animals: [["Корова","🐄"],["Кошка","🐈"],["Собака","🐕"],["Коза","🐐"]] },
        { name: "Дикие", animals: [["Лиса","🦊"],["Волк","🐺"],["Медведь","🐻"],["Олень","🦌"]] }
    ] },
    { question: "Разделите животных на птиц и млекопитающих.", categories: [
        { name: "Птицы", animals: [["Утка","🦆"],["Сова","🦉"],["Орёл","🦅"],["Лебедь","🦢"]] },
        { name: "Млекопитающие", animals: [["Лошадь","🐎"],["Кошка","🐈"],["Заяц","🐇"],["Слон","🐘"]] }
    ] },
    { question: "Разделите животных по основному типу питания.", categories: [
        { name: "Хищники", animals: [["Волк","🐺"],["Лев","🦁"],["Тигр","🐅"],["Акула","🦈"]] },
        { name: "Травоядные", animals: [["Корова","🐄"],["Лошадь","🐎"],["Слон","🐘"],["Жираф","🦒"]] }
    ] },
    { question: "Разделите животных по преимущественной среде обитания.", categories: [
        { name: "Водные", animals: [["Дельфин","🐬"],["Кит","🐋"],["Акула","🦈"],["Осьминог","🐙"]] },
        { name: "Наземные", animals: [["Слон","🐘"],["Зебра","🦓"],["Лев","🦁"],["Лошадь","🐎"]] }
    ] },
    { question: "Разделите птиц на домашних и диких.", categories: [
        { name: "Домашние", animals: [["Петух","🐓"],["Курица","🐔"],["Индейка","🦃"],["Гусь","🪿"]] },
        { name: "Дикие", animals: [["Орёл","🦅"],["Сова","🦉"],["Фламинго","🦩"],["Ворона","🐦‍⬛"]] }
    ] },
    { question: "Разделите животных на насекомых и рыб.", categories: [
        { name: "Насекомые", animals: [["Бабочка","🦋"],["Пчела","🐝"],["Божья коровка","🐞"],["Кузнечик","🦗"]] },
        { name: "Рыбы", animals: [["Акула","🦈"],["Окунь","🐟"],["Рыба-клоун","🐠"],["Рыба-фугу","🐡"]] }
    ] }
];

const levelSettings = [
    { title: "Смысловая пара", reward: 10, penalty: 4, animation: ".5s", questions: pairQuestions },
    { title: "Ритм слов", reward: 5, penalty: 3, animation: ".35s", questions: animalFamilies },
    { title: "Собери группу", reward: 30, penalty: 10, animation: ".22s", questions: groups }
];

const difficultySettings = {
    easy: [
        { time: 100, target: 20, options: 3 },
        { time: 85, target: 40, lengths: [3, 4, 4, 5], windows: [1700, 1550, 1400, 1250], gap: 450 },
        { time: 75, target: 70, cardsPerGroup: 2 }
    ],
    normal: [
        { time: 90, target: 25, options: 4 },
        { time: 75, target: 65, lengths: [4, 5, 5, 6], windows: [1250, 1100, 950, 800], gap: 350 },
        { time: 65, target: 75, cardsPerGroup: 3 }
    ],
    hard: [
        { time: 80, target: 35, options: 5 },
        { time: 65, target: 90, lengths: [5, 6, 6, 7], windows: [950, 800, 675, 550], gap: 250 },
        { time: 55, target: 100, cardsPerGroup: 4 }
    ]
};

const arrowKeys = [
    { key: "ArrowUp", symbol: "↑", direction: "up", label: "Вверх" },
    { key: "ArrowLeft", symbol: "←", direction: "left", label: "Влево" },
    { key: "ArrowDown", symbol: "↓", direction: "down", label: "Вниз" },
    { key: "ArrowRight", symbol: "→", direction: "right", label: "Вправо" }
];
