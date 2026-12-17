'use strict';

const path = require('path');
const express = require('express');
const fetch = (...args) =>
    import('node-fetch').then(({ default: fetch }) => fetch(...args));

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/nanny', async (req, res) =>
{
    try
    {
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey)
        {
            return res.status(500).json({ error: 'Missing OPENAI_API_KEY' });
        }

        const history   = Array.isArray(req.body?.history) ? req.body.history : [];
        const mode      = req.body?.mode || 'chat';
        const character = req.body?.character || 'princess';
        const lessonId  = String(req.body?.lesson || '');

        if (history.length === 0)
        {
            return res.json({
                text: 'Привіт! Я тут 💜',
                audio: null
            });
        }

        /* 🔵 БАЗОВІ ІНСТРУКЦІЇ */
        const systemPrompt = `
Ти — добра, жива мульт-няня для дитини 5–8 років.
Говори українською мовою.
НЕ повторюйся.
Памʼятай, що дитина вже чула твої попередні відповіді.
Старайся відповідати по суті питання.
Будь теплою, але не шаблонною.
НЕ використовуй жодних емодзі або смайликів у відповідях.
`.trim();

        const modePrompt = {
            chat: 'Веди природну розмову.',
            story: 'Розкажи коротку добру казку.',
            game: 'Запропонуй просту інтерактивну гру.',
            calm: 'Допоможи заспокоїтись.',
        }[mode] || 'Будь лагідною.';

        // Вчителька знає всю програму уроків (той самий файл, що й у браузері).
        const instructions = mode === 'english'
            ? (await import('./public/teacher-prompt.js')).teacherPrompt(lessonId)
            : modePrompt;

        /* 🔵 ПРАВИЛЬНИЙ PAYLOAD З ІСТОРІЄЮ */
        const payload = {
            // Для навчання потрібна точніша граматика обох мов.
            model: mode === 'english' ? 'gpt-4.1' : 'gpt-4.1-mini',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'system', content: instructions },
                ...history
            ]
        };

        const r = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await r.json();
        const answer =
            data.choices?.[0]?.message?.content?.trim() ||
            'Я тут, сонечко 🙂';

        /* 🔊 TTS (не ламаємо, але без фанатизму) */
        let audio = null;

        try
        {
            // Якісний голос клієнт бере з /api/tts, локальний тоді не потрібен.
            if (req.body?.premium) throw new Error('skip local tts');

            const ttsRes = await fetch('http://localhost:5001/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: answer, character })
            });

            if (ttsRes.ok)
            {
                const ttsData = await ttsRes.json();
                audio = ttsData.url || null;
            }
        }
        catch (e)
        {
            // fallback на браузер
        }

        return res.json({ text: answer, audio });
    }
    catch (e)
    {
        console.error(e);
        return res.status(500).json({
            text: 'Ой, я трохи розгубилась 🙈 Спробуй ще раз.',
            audio: null
        });
    }
});

/* 🎓 Свіжий урок від ШІ */
app.post('/api/lesson', async (req, res) =>
{
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(500).end();

    try
    {
        const { lessonMessages, parseLesson, LESSON_MODEL } = await import('./public/lesson-generator.js');
        const r = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: LESSON_MODEL,
                temperature: 1,
                response_format: { type: 'json_object' },
                messages: lessonMessages(req.body || {})
            })
        });
        if (!r.ok) return res.status(502).end();
        const data = await r.json();
        return res.json(parseLesson(data.choices[0].message.content));
    }
    catch (e)
    {
        console.error('lesson', e.message);
        return res.status(502).end();
    }
});

/* 🔊 Локальний голос для фраз уроків */
app.post('/api/local-tts', async (req, res) =>
{
    const text = String(req.body?.text || '').trim().slice(0, 1500);
    const character = String(req.body?.character || 'princess');
    if (!text) return res.status(400).end();

    try
    {
        const r = await fetch('http://localhost:5001/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, character })
        });
        const data = r.ok ? await r.json() : {};
        return data.url ? res.json({ url: data.url }) : res.status(502).end();
    }
    catch (e)
    {
        return res.status(502).end();
    }
});

/* 🔊 Якісний голос: ключ лишається на сервері */
app.post('/api/tts', async (req, res) =>
{
    const apiKey = process.env.OPENAI_API_KEY;
    const text = String(req.body?.text || '').trim().slice(0, 1500);
    const voices = ['shimmer', 'coral', 'onyx', 'fable', 'nova', 'alloy'];
    const voice = voices.includes(req.body?.voice) ? req.body.voice : 'alloy';
    if (!apiKey || !text) return res.status(apiKey ? 400 : 500).end();

    try
    {
        const r = await fetch('https://api.openai.com/v1/audio/speech', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'gpt-4o-mini-tts',
                voice,
                input: text,
                instructions: 'Ти говориш із дитиною: тепло, повільно й чітко. Українські фрази вимовляй як носій української, англійські — як носій англійської.'
            })
        });
        if (!r.ok)
        {
            console.error('TTS', r.status);
            return res.status(502).end();
        }
        res.type('audio/mpeg').send(Buffer.from(await r.arrayBuffer()));
    }
    catch (e)
    {
        console.error(e);
        res.status(502).end();
    }
});

const PORT = 3000;
app.listen(PORT, () =>
{
    console.log(`✅ Nanny running: http://localhost:${PORT}`);
});
