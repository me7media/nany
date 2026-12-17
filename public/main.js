import { initChat } from './index.js';

import { Princess } from './characters/princess.js';
import { Bunny } from './characters/bunny.js';
import { Robot } from './characters/robot.js';
import { Dino } from './characters/dino.js';
import { Teacher } from './characters/teacher.js';
import { initEnglish } from './english.js';

const characters = {
    princess: Princess,
    bunny: Bunny,
    robot: Robot,
    dino: Dino,
    teacher: Teacher
};

const characterRoot = document.getElementById('character');
const characterSelect = document.getElementById('characterSelect');

// 🔹 поточний персонаж (єдине джерело істини)
let currentCharacter = 'princess';

function renderCharacter(name)
{
    const factory = characters[name] || characters.princess;
    const character = factory();

    characterRoot.innerHTML = character.svg;

    // mouthSelector для анімації рота
    window.__MOUTH_SELECTOR__ = character.mouthSelector;

    // зберігаємо id персонажа для чату / сервера
    currentCharacter = name;
}

// початковий рендер
renderCharacter(characterSelect.value);

// 🔹 ІНІЦІАЛІЗУЄМО ЧАТ
let currentLesson = null;

const chat = initChat({
    getLesson: () => currentLesson?.id || '',

    mouthSelector: () => window.__MOUTH_SELECTOR__ || '#mouthGroup',

    // 🔥 ОСЬ ЧОГО НЕ ВИСТАЧАЛО
    getCharacter: () => currentCharacter
});

// 🔹 УРОКИ АНГЛІЙСЬКОЇ
const lessonsPanel = document.getElementById('lessons');
const chatPanel = document.querySelector('.panel.chat');
const btnEnglish = document.getElementById('btnEnglish');

const english = initEnglish({
    root: lessonsPanel,
    speak: chat.say,
    onLesson: lesson => { currentLesson = lesson; }
});

function showLessons(open)
{
    lessonsPanel.hidden = !open;
    chatPanel.hidden = open;
    btnEnglish.setAttribute('aria-pressed', String(open));
    btnEnglish.textContent = open ? 'До чату' : 'Англійська';
    if (!open)
    {
        english.stop();
        chat.say('');
    }
}

function useTeacher()
{
    characterSelect.value = 'teacher';
    renderCharacter('teacher');
}

btnEnglish.addEventListener('click', () =>
{
    const open = lessonsPanel.hidden;
    showLessons(open);
    // У чаті після уроку лишається вчителька: вона веде ту саму тему.
    if (open) useTeacher();
});

// Перемикач персонажів: вчителька одразу відкриває уроки.
characterSelect.addEventListener('change', () =>
{
    renderCharacter(characterSelect.value);
    showLessons(characterSelect.value === 'teacher');
});
