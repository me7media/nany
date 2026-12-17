import { createVoice, isPremium } from './voice.js';
import { teacherPrompt } from './teacher-prompt.js';

export function initChat({
    mouthSelector,
    getCharacter = () => 'princess',
    getLesson = () => ''
}) {
    const logEl = document.getElementById('log');
    const inputEl = document.getElementById('input');
    const sendBtn = document.getElementById('send');
    const badgeEl = document.getElementById('badge');
    const voiceOnEl = document.getElementById('voiceOn');
    const btnListen = document.getElementById('btnListen');

    let state = 'ready';
    let chatHistory = [];

    // UI для налаштувань (для GH Pages)
    const toggleSettings = document.getElementById('toggleSettings');
    const settingsContainer = document.getElementById('settingsContainer');
    const apiKeyInput = document.getElementById('apiKeyInput');
    const premiumVoiceOn = document.getElementById('premiumVoiceOn');

    if (toggleSettings) {
        toggleSettings.onclick = () => {
            const isHidden = settingsContainer.style.display === 'none';
            settingsContainer.style.display = isHidden ? 'block' : 'none';
        };
    }

    if (apiKeyInput) {
        apiKeyInput.value = localStorage.getItem('__nanny_openai_key') || '';
        apiKeyInput.onchange = () => {
            localStorage.setItem('__nanny_openai_key', apiKeyInput.value);
        };
    }

    if (premiumVoiceOn) {
        premiumVoiceOn.checked = localStorage.getItem('__nanny_premium_voice') === 'true';
        premiumVoiceOn.onchange = () => {
            localStorage.setItem('__nanny_premium_voice', premiumVoiceOn.checked);
            voice.speak(premiumVoiceOn.checked ? 'Тепер я говорю якісним голосом.' : 'Тепер я говорю звичайним голосом.', getCharacter());
        };
    }

    const getMouthSelector = () => {
        if (typeof mouthSelector === 'function') return mouthSelector();
        return mouthSelector || '#mouthGroup';
    };

    function getCharacterRoot() {
        return document.querySelector('#character svg');
    }

    function mouthOn() {
        const svg = getCharacterRoot();
        if (!svg) return;

        svg.classList.add('speaking');
    }

    function mouthOff() {
        const svg = getCharacterRoot();
        if (!svg) return;

        svg.classList.remove('speaking');
    }


    function setState(s) {
        state = s;
        badgeEl.className = 'badge';

        if (s === 'loading') {
            badgeEl.textContent = 'Я думаю… 🤔';
            badgeEl.classList.add('loading');
        }
        else if (s === 'listening') {
            badgeEl.textContent = 'Я слухаю… 🎧';
            badgeEl.classList.add('listening');
        }
        else if (s === 'speaking') {
            badgeEl.textContent = 'Я говорю… 💬';
            badgeEl.classList.add('speaking');
        }
        else {
            badgeEl.textContent = 'Я готова 😊';
        }
    }

    function addMessage(text, who) {
        const d = document.createElement('div');
        d.className = 'msg ' + who;
        d.textContent = text;
        logEl.appendChild(d);
        logEl.scrollTop = logEl.scrollHeight;
    }

    const voice = createVoice({
        onState: s => {
            setState(s);
            if (s === 'speaking') mouthOn();
            else mouthOff();
        },
        onProblem: message => {
            addMessage(message, 'ai');
            badgeEl.title = message;
            badgeEl.textContent = 'Голос: помилка ⚠️';
        }
    });

    // Фрази уроку звучать навіть якщо «Озвучувати» вимкнено.
    const say = text => text ? voice.speak(text, 'teacher') : voice.stop();

    async function send(text, mode = 'chat') {
        const clean = (text || '').trim();
        if (!clean) return;

        voice.stop();
        addMessage(clean, 'me');
        chatHistory.push({ role: 'user', content: clean });

        if (mode === 'chat' && getCharacter() === 'teacher') mode = 'english';

        setState('loading');

        const localKey = localStorage.getItem('__nanny_openai_key');
        let data;

        if (localKey && (window.location.hostname.includes('github.io') || !r_check_backend())) {
            // Прямий запит до OpenAI (для GH Pages або якщо немає бекенду)
            const payload = {
                model: mode === 'english' ? 'gpt-4.1' : 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: 'Ти — добра, жива мульт-няня для дитини 5–8 років. Говори українською мовою. НЕ використовуй жодних емодзі або смайликів у відповідях.' },
                    ...(mode === 'english' ? [{ role: 'system', content: teacherPrompt(getLesson()) }] : []),
                    ...chatHistory.slice(-10)
                ]
            };

            const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });
            const openAiData = await openAiRes.json();
            data = {
                text: openAiData.choices?.[0]?.message?.content || 'Ой, щось пішло не так...',
                audio: null
            };
        } else {
            // Стандартний запит до власного бекенду
            const r = await fetch('/api/nanny', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    history: chatHistory.slice(-10),
                    mode,
                    character: getCharacter(),
                    lesson: getLesson(),
                    premium: isPremium()
                })
            });
            data = await r.json();
        }

        function r_check_backend() {
            // Проста евристика чи ми на локалхості/власному сервері
            return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        }
        addMessage(data.text, 'ai');

        chatHistory.push({ role: 'assistant', content: data.text });

        if (voiceOnEl.checked) voice.speak(data.text, getCharacter(), data.audio);
    }

    sendBtn.onclick = () => {
        send(inputEl.value);
        inputEl.value = '';
    };

    document.getElementById('btnStory').onclick = () => send('Розкажи казку 🙂', 'story');
    document.getElementById('btnGame').onclick = () => send('Давай пограємо!', 'game');
    document.getElementById('btnCalm').onclick = () => send('Я хвилююсь', 'calm');

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
        const rec = new SR();
        rec.lang = 'uk-UA';

        btnListen.onclick = () => { voice.stop(); rec.start(); };
        rec.onstart = () => setState('listening');
        rec.onresult = e => send(e.results[0][0].transcript);
        rec.onend = () => setState('ready');
    }

    addMessage('Привіт! Я тут 💜', 'ai');

    return { say };
}
