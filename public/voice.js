// Увесь звук застосунку: якісний голос OpenAI або голос браузера.

const VOICES = {
    princess: 'shimmer',
    bunny: 'coral',
    robot: 'onyx',
    dino: 'fable',
    teacher: 'nova'
};

export const PREMIUM_MODEL = 'gpt-4o-mini-tts';
const INSTRUCTIONS = 'Ти говориш із дитиною: тепло, повільно й чітко. Українські фрази вимовляй як носій української, англійські — як носій англійської.';

const onOwnServer = () => ['localhost', '127.0.0.1'].includes(window.location.hostname);
const browserKey = () => localStorage.getItem('__nanny_openai_key');

export const isPremium = () => localStorage.getItem('__nanny_premium_voice') === 'true';

// Ділить текст на українські й англійські шматки, транскрипцію [..] не читає.
export function splitByLanguage(text)
{
    const parts = [];
    for (const line of text.replace(/\[[^\]]*\]/g, ' ').split('\n'))
    {
        if (!/\p{L}/u.test(line)) continue;
        const lang = /[\u0400-\u04FF]/.test(line) ? 'uk-UA' : 'en-US';
        const last = parts[parts.length - 1];
        if (last && last.lang === lang) last.text += ' ' + line.trim();
        else parts.push({ lang, text: line.trim() });
    }
    return parts;
}

export function createVoice({ onState, onProblem })
{
    let audio = null;
    let turn = 0; // відкидає відповіді, що прийшли після stop()
    const cache = new Map();

    function stop()
    {
        turn += 1;
        if (audio) audio.pause();
        audio = null;
        window.speechSynthesis?.cancel();
        onState('ready');
    }

    function speakInBrowser(text)
    {
        if (!window.speechSynthesis) return;
        const parts = splitByLanguage(text);
        parts.forEach((part, index) =>
        {
            const u = new SpeechSynthesisUtterance(part.text);
            u.lang = part.lang;
            u.rate = 0.75;
            u.onstart = () => onState('speaking');
            if (index === parts.length - 1) u.onend = () => onState('ready');
            speechSynthesis.speak(u);
        });
    }

    async function requestSpeech(text, character)
    {
        const voice = VOICES[character] || 'alloy';
        if (onOwnServer())
        {
            return fetch('/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, voice })
            });
        }

        if (!browserKey()) throw new Error('вставте ключ OpenAI в налаштуваннях');

        return fetch('https://api.openai.com/v1/audio/speech', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${browserKey()}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ model: PREMIUM_MODEL, voice, input: text, instructions: INSTRUCTIONS })
        });
    }

    // Локальний TTS (наші моделі). null, якщо сервера немає або він не відповів.
    async function localSpeech(text, character)
    {
        if (!onOwnServer()) return null;
        try
        {
            const response = await fetch('/api/local-tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: text.slice(0, 1500), character })
            });
            return response.ok ? (await response.json()).url : null;
        }
        catch
        {
            return null;
        }
    }

    function play(url)
    {
        audio = new Audio(url);
        audio.onplay = () => onState('speaking');
        audio.onended = audio.onerror = () => onState('ready');
        return audio.play();
    }

    // localUrl — готовий запис локального TTS; якісний голос має перевагу над ним.
    async function speak(text, character, localUrl = null)
    {
        stop();
        const mine = turn;
        const spoken = text.replace(/\[[^\]]*\]/g, ' ').trim();

        try
        {
            if (!isPremium())
            {
                if (!localUrl) onState('loading');
                const url = localUrl || await localSpeech(text, character);
                if (mine !== turn) return;
                if (url) await play(url);
                else { onState('ready'); speakInBrowser(text); }
                return;
            }

            const cacheKey = `${character}|${spoken}`;
            if (!cache.has(cacheKey))
            {
                onState('loading');
                const response = await requestSpeech(spoken.slice(0, 1500), character);
                if (!response.ok) throw new Error(`помилка ${response.status}`);
                cache.set(cacheKey, URL.createObjectURL(await response.blob()));
            }
            if (mine === turn) await play(cache.get(cacheKey));
        }
        catch (e)
        {
            console.error(e);
            if (mine !== turn) return;
            onState('ready');
            if (isPremium()) onProblem(`Якісний голос не працює (${e.message}). Говорю звичайним.`);
            speakInBrowser(text);
        }
    }

    return { speak, stop };
}
