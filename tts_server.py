from fastapi import FastAPI
from TTS.api import TTS
import uuid
import hashlib
import os
import threading
import librosa
import soundfile as sf
import numpy as np
from scipy.signal import butter, sosfiltfilt

from tts_text import prepare_ukrainian, sentences, soften, split_by_language

# =========================
# FastAPI
# =========================
app = FastAPI()

AUDIO_DIR = "public/audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

# =========================
# TTS модель
# =========================
tts = TTS(
    model_name="tts_models/uk/mai/vits",
    progress_bar=False,
    gpu=False
)

# =========================
# 👩‍🏫 Вчителька: українська + англійська
# =========================
EN_MODEL = "tts_models/en/vctk/vits"
EN_SPEAKER = os.environ.get("TEACHER_EN_SPEAKER", "p225")  # жіночий голос VCTK
_en_tts = None
_lock = threading.Lock()


# Звучання. Паузи в секундах; темп: більше число означає повільніше.
SENTENCE_PAUSE = 0.45       # між реченнями
SWITCH_PAUSE = 0.32         # при переході на іншу мову
TEACHER_TEMPO = 1.22
CHARACTER_TEMPO = 1.08
SOFTEN_FROM_HZ = 3200       # вище цієї частоти звук приглушується
SOFTEN_AMOUNT = 0.4         # скільки лишити від різких високих (1.0: без змін)


def soften_sound(y, rate):
    """Приглушує свист і дзенькіт, не роблячи голос глухим."""
    low = sosfiltfilt(butter(2, SOFTEN_FROM_HZ, btype="lowpass", fs=rate, output="sos"), y)
    return (low + SOFTEN_AMOUNT * (y - low)).astype(np.float32)


def synthesize(model, phrase, **options):
    """Одне речення без зайвої тиші, але з м'якими краями слів."""
    wave = np.asarray(model.tts(text=phrase, split_sentences=False, **options), dtype=np.float32)
    rate = model.synthesizer.output_sample_rate
    _, (start, end) = librosa.effects.trim(wave, top_db=50, frame_length=1024, hop_length=256)
    margin = int(rate * 0.07)  # не зрізаємо тихий початок і кінець звуків
    wave = wave[max(start - margin, 0):end + margin].copy()
    fade = min(int(rate * 0.04), len(wave) // 2)
    if fade:
        ramp = np.linspace(0.0, 1.0, fade, dtype=np.float32)
        wave[:fade] *= ramp
        wave[-fade:] *= ramp[::-1]
    return wave


def smooth_speech(parts, length_scale, teacher=False):
    """parts: [('uk' | 'en', фраза)] -> (семпли, частота)."""
    rate = tts.synthesizer.output_sample_rate
    chunks = []
    previous = None

    for lang, phrase in parts:
        model = _en_tts if lang == "en" else tts
        if lang == "uk":
            phrase = soften(phrase)
            if teacher:
                phrase = soften(prepare_ukrainian(phrase, after_english=previous == "en"))

        for sentence in sentences(phrase):
            if sentence[-1] not in ".!?…":
                sentence += "."
            config = model.synthesizer.tts_model
            normal = (config.length_scale, config.inference_noise_scale_dp)
            config.length_scale = length_scale
            config.inference_noise_scale_dp = 0.2  # рівніший ритм, без "затинань"
            try:
                wave = synthesize(model, sentence, **({"speaker": EN_SPEAKER} if lang == "en" else {}))
            except Exception as error:  # один незручний шматок не має глушити всю фразу
                print("TTS пропустив фрагмент:", repr(sentence), error)
                continue
            finally:
                config.length_scale, config.inference_noise_scale_dp = normal

            source_rate = model.synthesizer.output_sample_rate
            if source_rate != rate:
                wave = librosa.resample(wave, orig_sr=source_rate, target_sr=rate)
            if chunks:
                seconds = SWITCH_PAUSE if lang != previous else SENTENCE_PAUSE
                chunks.append(np.zeros(int(rate * seconds), dtype=np.float32))
            chunks.append(normalize_audio(wave, target_db=-1.5))
            previous = lang

    if not chunks:
        raise ValueError("Немає чого озвучити")
    speech = soften_sound(np.concatenate(chunks), rate)
    return normalize_audio(speech, target_db=-3.0), rate


def teacher_speech(text):
    """Без зсуву тону, щоб голос звучав чисто."""
    global _en_tts
    if _en_tts is None:
        _en_tts = TTS(model_name=EN_MODEL, progress_bar=False, gpu=False)
    return smooth_speech(split_by_language(text), length_scale=TEACHER_TEMPO, teacher=True)


# =========================
# Профілі голосів персонажів
# =========================
VOICE_PROFILES = {
    "princess": {
        "speed": 0.90,
        "pitch": +1,
        "volume_db": -0.8
    },
    "bunny": {
        "speed": 0.85,
        "pitch": +2,
        "volume_db": -0.5
    },
    "robot": {
        "speed": 1.00,
        "pitch": -1,
        "volume_db": -0.3
    }
}

# =========================
# 🔊 Нормалізація гучності
# =========================
def normalize_audio(y, target_db=-1.0):
    peak = np.max(np.abs(y))
    if peak == 0:
        return y

    target_peak = 10 ** (target_db / 20)
    gain = target_peak / peak
    return y * gain


# =========================
# 🎛 Post-processing
# =========================
def post_process(path, profile):
    y, sr = librosa.load(path, sr=None)

    # 🎵 Pitch shift
    if profile["pitch"] != 0:
        y = librosa.effects.pitch_shift(
            y,
            sr=sr,
            n_steps=profile["pitch"]
        )

    # 🔊 Нормалізація + підсилення
    y = normalize_audio(y, target_db=profile["volume_db"])

    sf.write(path, y, sr)


# =========================
# 🔊 API /tts
# =========================
@app.post("/tts")
def tts_endpoint(data: dict):
    text = (data.get("text") or "").strip()
    character = data.get("character", "princess")

    if not text:
        return { "error": "Empty text" }

    if character == "teacher":
        # Фрази уроків повторюються, тому готовий запис беремо з диска.
        settings = f"v5|{EN_SPEAKER}|{TEACHER_TEMPO}|{SENTENCE_PAUSE}|{SWITCH_PAUSE}|{SOFTEN_AMOUNT}"
        digest = hashlib.sha1(f"{settings}|{text}".encode("utf-8")).hexdigest()
        filename = f"tts_teacher_{digest}.wav"
        path = os.path.join(AUDIO_DIR, filename)
        with _lock:
            if not os.path.exists(path):
                y, sr = teacher_speech(text)
                sf.write(path, y, sr)
        return { "url": f"/audio/{filename}" }

    profile = VOICE_PROFILES.get(character, VOICE_PROFILES["princess"])

    filename = f"tts_{uuid.uuid4().hex}.wav"
    path = os.path.join(AUDIO_DIR, filename)

    # 🗣 Генерація голосу (великі літери модель пропускає)
    words = text.lower().replace("’", "'")
    parts = [("uk", line) for line in words.split("\n") if line.strip()]
    with _lock:
        y, sr = smooth_speech(parts, length_scale=CHARACTER_TEMPO)
    sf.write(path, y, sr)

    # 🎚 Обробка (pitch + гучність)
    post_process(path, profile)

    return {
        "url": f"/audio/{filename}"
    }
