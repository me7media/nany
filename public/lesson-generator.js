// Запит до ШІ на свіжий урок і перевірка відповіді. Спільний для сервера й браузера.
import { LESSON_GROUPS } from './lessons.js';

export const LESSON_MODEL = 'gpt-4.1';

const ALL = LESSON_GROUPS.flatMap(group => group.lessons);

const clean = (value, limit) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, limit);

// lessonId: тема з програми; topic: будь-яка інша тема, яку назвали.
export function lessonMessages({ lessonId, topic, theme, avoid })
{
    const base = ALL.find(lesson => lesson.id === lessonId);
    const wanted = clean(topic, 80);
    const about = clean(theme, 40);
    const seen = (Array.isArray(avoid) ? avoid : []).slice(-30).map(item => clean(item, 80));

    const system = `Ти — вчителька англійської для дитини 5–8 років. Склади матеріал уроку.
Поверни лише JSON: {"title": "назва англійською", "name": "назва українською", "explain": "правило українською, 1–2 короткі речення", "formula": "коротка формула", "examples": [["English sentence.", "вимова", "переклад українською"]]}.
Рівно 5 прикладів. Кожне речення: правильна проста англійська, 3–8 слів, різні дієслова та предмети, без імен реальних людей.
Вимова: лише українськими літерами, без латинських і грецьких.
Перед відповіддю перевір граматику обох мов: узгодження роду й числа в перекладі.
Зміст тільки дитячий і добрий: без насильства, страхів, дорослих тем і роботи.`;

    const task = base
        ? `Тема з програми: ${base.title} (${base.name}). Правило: ${base.explain} Формула: ${base.formula}.
Приклади-основа (покажуть стиль, але НЕ повторюй їх): ${base.examples.map(example => example[0]).join(' | ')}`
        : `Тема уроку, яку назвала дитина: «${wanted}». Якщо це не підходить дитині, візьми близьку добру тему.`;

    return [
        { role: 'system', content: system },
        {
            role: 'user',
            content: [
                task,
                about ? `Усі приклади на тему: ${about}.` : 'Приклади на різні цікаві теми.',
                seen.length ? `Ці речення вже були, придумай інші: ${seen.join(' | ')}` : ''
            ].filter(Boolean).join('\n')
        }
    ];
}

// Кидає помилку, якщо ШІ повернув щось непридатне для уроку.
export function parseLesson(content)
{
    const data = JSON.parse(content);
    const examples = (Array.isArray(data.examples) ? data.examples : [])
        .filter(item => Array.isArray(item) && item.length === 3)
        .map(([english, pronunciation, translation]) => [
            clean(english, 100).replace(/[’‘]/g, "'"),
            clean(pronunciation, 140).replace(/^\[|\]$/g, ''),
            clean(translation, 140)
        ])
        .filter(([english, pronunciation, translation]) =>
            /^[A-Za-z0-9 ,.!?'-]+$/.test(english) && /[а-яіїєґ]/i.test(pronunciation) && /[а-яіїєґ]/i.test(translation));

    const unique = [...new Map(examples.map(example => [example[0].toLowerCase(), example])).values()];
    if (unique.length < 3) throw new Error('замало придатних прикладів');

    return {
        title: clean(data.title, 60),
        name: clean(data.name, 60),
        explain: clean(data.explain, 300),
        formula: clean(data.formula, 120),
        examples: unique.slice(0, 5)
    };
}
