import { LESSON_GROUPS } from './lessons.js';
import { lessonMessages, parseLesson, LESSON_MODEL } from './lesson-generator.js';

const DONE_KEY = '__nanny_lessons_done';
const SEEN_KEY = '__nanny_seen_phrases';
const THEMES = ['тварини', 'динозаври', 'космос', 'казки', 'їжа', 'спорт', 'природа', 'іграшки', 'машинки', 'школа'];
const ALL = LESSON_GROUPS.flatMap(group => group.lessons);
const PRAISE = ['Молодець, у тебе все вийшло!', 'Чудово, це правильна відповідь!', 'Правильно, ти добре стараєшся!', 'Супер, так тримати і далі!'];

function make(tag, className, parent, text)
{
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    parent.appendChild(node);
    return node;
}

function button(parent, label, onClick, className = '')
{
    const node = make('button', className, parent, label);
    node.type = 'button';
    node.onclick = onClick;
    return node;
}

function shuffle(list)
{
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--)
    {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

export const words = text => text.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);

// Яка частка слів зразка прозвучала у відповіді дитини.
export function similarity(expected, heard)
{
    const pool = words(heard);
    const target = words(expected);
    const found = target.filter(word =>
    {
        const at = pool.indexOf(word);
        if (at >= 0) pool.splice(at, 1);
        return at >= 0;
    });
    return found.length / target.length;
}

function readDone()
{
    try { return JSON.parse(localStorage.getItem(DONE_KEY)) || {}; }
    catch { return {}; }
}

function readSeen()
{
    try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; }
    catch { return []; }
}

// Свіжий матеріал від ШІ: через свій сервер або, на GitHub Pages, з ключем із налаштувань.
async function generateLesson(request)
{
    if (['localhost', '127.0.0.1'].includes(window.location.hostname))
    {
        const response = await fetch('/api/lesson', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request)
        });
        if (!response.ok) throw new Error(`помилка ${response.status}`);
        return response.json();
    }

    const key = localStorage.getItem('__nanny_openai_key');
    if (!key) throw new Error('немає ключа OpenAI');
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: LESSON_MODEL, temperature: 1, response_format: { type: 'json_object' }, messages: lessonMessages(request) })
    });
    if (!response.ok) throw new Error(`помилка ${response.status}`);
    return parseLesson((await response.json()).choices[0].message.content);
}

// Урок: пояснення → повторення прикладів → завдання → зірки.
export function buildSteps(lesson)
{
    const phrases = lesson.examples;
    const others = ALL.filter(l => l.id !== lesson.id).flatMap(l => l.examples);
    const choices = phrases.slice(0, 2).map(phrase =>
    {
        const wrong = shuffle([...phrases.filter(p => p !== phrase), ...shuffle(others)]).slice(0, 2);
        return { type: 'choose', phrase, options: shuffle([phrase, ...wrong]) };
    });
    const build = [...phrases]
        .sort((a, b) => words(a[0]).length - words(b[0]).length)
        .slice(0, 2)
        .map(phrase => ({ type: 'build', phrase }));

    return [
        { type: 'intro' },
        ...phrases.map(phrase => ({ type: 'repeat', phrase })),
        ...choices,
        ...build
    ];
}

export function initEnglish({ root, speak, onLesson })
{
    const select = make('select', 'select', root);
    select.setAttribute('aria-label', 'Тема уроку');
    for (const group of LESSON_GROUPS)
    {
        const optgroup = make('optgroup', '', select);
        optgroup.label = group.title;
        for (const lesson of group.lessons) make('option', '', optgroup).value = lesson.id;
    }
    const theme = make('select', 'select', root);
    theme.setAttribute('aria-label', 'Про що приклади');
    make('option', '', theme, 'Приклади про все цікаве').value = '';
    for (const name of THEMES) make('option', '', theme, `Приклади про: ${name}`).value = name;

    const custom = make('form', 'customTopic', root);
    const topicInput = make('input', '', custom);
    topicInput.placeholder = 'Інша тема: кольори, числа, привітання…';
    topicInput.maxLength = 80;
    make('button', '', custom, 'Новий урок');
    custom.onsubmit = event =>
    {
        event.preventDefault();
        const topic = topicInput.value.trim();
        if (!topic) return;
        stopListening();
        speak('');
        lesson = { id: '', topic, title: topic, name: topic, explain: '', formula: '', examples: [] };
        onLesson(lesson);
        start();
    };

    const body = make('div', 'lessonBody', root);

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    let lesson, active, steps, index, score, total, note, recognizer = null;
    let request = 0; // відкидає уроки, які вже не чекають

    function labelOptions()
    {
        const done = readDone();
        for (const option of select.options)
        {
            const item = ALL.find(l => l.id === option.value);
            option.textContent = `${ALL.indexOf(item) + 1}. ${done[item.id] ? '✅ ' : ''}${item.title}: ${item.name}`;
        }
    }

    function stopListening()
    {
        if (recognizer)
        {
            recognizer.onresult = recognizer.onerror = null;
            recognizer.abort();
            recognizer = null;
        }
    }

    function exampleCard(parent, [english, pronunciation, translation])
    {
        const card = make('div', 'example', parent);
        const text = make('div', '', card);
        make('div', 'en', text, english).lang = 'en';
        make('div', 'pron', text, `[${pronunciation}]`);
        make('div', '', text, translation);
        button(card, '🔊 Слухати', () => speak(english));
    }

    // Сторінка теми до початку уроку.
    function overview(id)
    {
        stopListening();
        request += 1;
        lesson = ALL.find(l => l.id === id);
        select.value = id;
        onLesson(lesson);
        body.replaceChildren();
        make('h2', '', body, lesson.title);
        button(body, '▶ Почати урок', start, 'primary');
        make('p', '', body, lesson.explain);
        make('p', 'formula', body, lesson.formula);
        make('p', 'stepCount', body, 'Основні приклади. В уроці вчителька придумає нові.');
        lesson.examples.forEach(example => exampleCard(body, example));
    }

    async function start()
    {
        stopListening();
        const mine = ++request;
        body.replaceChildren();
        const waiting = make('p', 'task', body, 'Вчителька готує новий урок… ✨');
        waiting.setAttribute('role', 'status');
        note = '';

        try
        {
            const fresh = await generateLesson({
                lessonId: lesson.id,
                topic: lesson.topic,
                theme: theme.value,
                avoid: readSeen()
            });
            if (mine !== request) return;
            // Правило з програми головне: ШІ лише додає приклади. Для своєї теми все від ШІ.
            active = lesson.topic ? { ...lesson, ...fresh, id: '' } : { ...lesson, examples: fresh.examples };
            localStorage.setItem(SEEN_KEY, JSON.stringify([...readSeen(), ...fresh.examples.map(x => x[0])].slice(-60)));
        }
        catch (error)
        {
            if (mine !== request) return;
            console.error(error);
            if (lesson.topic)
            {
                waiting.textContent = `Не вдалося скласти урок (${error.message}). Спробуй ще раз.`;
                return;
            }
            active = lesson;
            note = 'Нові приклади зараз недоступні, тому беремо основні.';
        }

        steps = buildSteps(active);
        index = 0;
        score = 0;
        total = steps.filter(s => s.type === 'choose' || s.type === 'build').length;
        render();
    }

    function next()
    {
        index += 1;
        render();
    }

    function frame(title, say)
    {
        body.replaceChildren();
        const bar = make('progress', '', body);
        bar.max = steps.length;
        bar.value = index;
        make('p', 'stepCount', body, `${active.title} · крок ${Math.min(index + 1, steps.length)} з ${steps.length}`);
        make('h2', '', body, title);
        button(body, '🔊 Ще раз', () => speak(say));
        speak(say);
    }

    function render()
    {
        stopListening();
        if (index >= steps.length) return finish();
        const step = steps[index];
        const [english, , translation] = step.phrase || [];

        if (step.type === 'intro')
        {
            frame('Слухай правило', `Починаємо урок. ${active.name}.\n${active.title}\n${active.explain}`);
            make('p', '', body, active.explain);
            make('p', 'formula', body, active.formula);
            if (note) make('p', 'stepCount', body, note);
            button(body, 'Зрозуміло, далі →', next, 'primary');
        }
        else if (step.type === 'repeat')
        {
            frame('Послухай і повтори', `Спершу скажемо це українською.\n${translation}\nПослухай, як це сказати англійською.\n${english}\nТепер повтори це речення за мною.`);
            exampleCard(body, step.phrase);
            const feedback = make('p', 'feedback', body);
            feedback.setAttribute('role', 'status');
            if (SR) button(body, '🎤 Повторити вголос', () => listen(english, feedback), 'primary');
            button(body, SR ? 'Далі →' : 'Я повторив, далі →', next);
        }
        else if (step.type === 'choose')
        {
            frame('Вибери правильне речення', `Подумай і скажи, як це буде англійською.\n${translation}`);
            make('p', 'task', body, `Як сказати: «${translation}»`);
            const feedback = make('p', 'feedback', body);
            feedback.setAttribute('role', 'status');
            let firstTry = true;
            for (const option of step.options)
            {
                const node = button(body, option[0], () =>
                {
                    if (option === step.phrase) return solved(feedback, english, firstTry);
                    firstTry = false;
                    node.disabled = true;
                    feedback.textContent = `Ні, це означає «${option[2]}». Спробуй ще.`;
                    speak(feedback.textContent);
                }, 'option');
            }
        }
        else
        {
            frame('Склади речення зі слів', `Тепер склади це речення зі слів.\n${translation}`);
            make('p', 'task', body, `«${translation}»`);
            const answer = make('div', 'answer', body);
            const bank = make('div', 'bank', body);
            const feedback = make('p', 'feedback', body);
            feedback.setAttribute('role', 'status');
            const target = english.replace(/[.!?]$/, '').split(' ');
            let firstTry = true;
            let placed = 0;
            for (const word of shuffle(target))
            {
                const chip = button(bank, word, () =>
                {
                    if (word !== target[placed])
                    {
                        firstTry = false;
                        feedback.textContent = 'Це слово стоїть пізніше. Подумай!';
                        return;
                    }
                    placed += 1;
                    chip.disabled = true;
                    make('span', '', answer, word + ' ');
                    feedback.textContent = '';
                    if (placed === target.length) solved(feedback, english, firstTry);
                });
                chip.lang = 'en';
            }
        }
    }

    function solved(feedback, english, firstTry)
    {
        if (firstTry) score += 1;
        const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
        feedback.textContent = `${praise} ${english}`;
        body.querySelectorAll('button.option').forEach(node => { node.disabled = true; });
        speak(`${praise}\n${english}`);
        button(body, 'Далі →', next, 'primary').focus();
    }

    function listen(expected, feedback)
    {
        stopListening();
        speak('');
        recognizer = new SR();
        recognizer.lang = 'en-US';
        recognizer.onresult = event =>
        {
            const heard = event.results[0][0].transcript;
            const good = similarity(expected, heard) >= 0.7;
            feedback.textContent = good
                ? `Молодець! Я почула: ${heard}`
                : `Я почула: «${heard}». Послухай і спробуй ще раз.`;
            speak(good ? 'Молодець, ти сказав це дуже добре!' : `Нічого, давай спробуємо ще раз.\n${expected}`);
        };
        recognizer.onerror = () =>
        {
            feedback.textContent = 'Не чую тебе. Дозволь мікрофон і спробуй ще.';
        };
        feedback.textContent = 'Слухаю… 🎧';
        recognizer.start();
    }

    function finish()
    {
        const stars = score === total ? 3 : score >= total / 2 ? 2 : 1;
        if (lesson.id) localStorage.setItem(DONE_KEY, JSON.stringify({ ...readDone(), [lesson.id]: stars }));
        labelOptions();
        const following = lesson.id ? ALL[ALL.indexOf(lesson) + 1] : null;
        frame('Урок пройдено!', `Урок пройдено! Правильно з першого разу: ${score} з ${total}.`);
        make('p', 'stars', body, '⭐'.repeat(stars));
        make('p', '', body, `Правильно з першого разу: ${score} з ${total}`);
        if (following) button(body, `Наступний урок: ${following.title} →`, () => { overview(following.id); start(); }, 'primary');
        button(body, 'Ще раз із новими прикладами', start);
    }

    labelOptions();
    select.onchange = () => { speak(''); overview(select.value); };
    overview(ALL.find(l => !readDone()[l.id])?.id || ALL[0].id);

    return { stop: stopListening };
}
