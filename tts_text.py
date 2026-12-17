"""Підготовка тексту вчительки: що читати українською, а що англійською."""
import re

# Англійський шматок: латинські слова разом із пробілами та знаками між ними.
ENGLISH = re.compile(r"[A-Za-z]+(?:[\s'’,.!?:;\-]+[A-Za-z]+)*[.!?]?")

NUMBERS = ["нуль", "один", "два", "три", "чотири", "п’ять", "шість", "сім", "вісім",
           "дев’ять", "десять", "одинадцять", "дванадцять", "тринадцять", "чотирнадцять"]


def split_by_language(text):
    """[('uk' | 'en', фраза)]; транскрипцію в [дужках] не читаємо."""
    text = re.sub(r"\[[^\]]*\]", " ", text)
    text = re.sub(r"\d+", lambda m: NUMBERS[int(m[0])] if int(m[0]) < len(NUMBERS) else m[0], text)
    parts = []
    for line in text.split("\n"):
        position = 0
        for match in ENGLISH.finditer(line):
            parts.append(("uk", line[position:match.start()]))
            parts.append(("en", match[0]))
            position = match.end()
        parts.append(("uk", line[position:]))
    # Шматки без літер (самі розділові знаки) моделі не озвучують.
    merged = []
    for lang, part in parts:
        if not re.search(r"[^\W\d_]", part):
            continue
        part = part.strip(" \t«»\"():;,-—/+")
        if merged and merged[-1][0] == lang == "uk":
            # Сусідні рядки читаємо разом: довгу фразу модель вимовляє чіткіше.
            before = merged[-1][1]
            merged[-1] = (lang, before + ("" if before[-1] in ".!?" else ".") + " " + part)
        else:
            merged.append((lang, part))
    return merged


def prepare_ukrainian(phrase, after_english=False):
    """Українська модель знає лише малі літери й перекручує короткі окремі фрази."""
    text = phrase.lower().replace("’", "'").replace("ʼ", "'").strip()
    if not text.endswith((".", "!", "?")):
        text += "."
    if len(text.split()) > 3 or "україн" in text:
        return text
    carrier = "а українською це буде" if after_english else "послухай уважно:"
    return f"{carrier} {text}"


def soften(phrase):
    """Двокрапки, тире й дужки модель читає як різкі зупинки: лишаємо м'які коми."""
    text = re.sub(r"\s*[:;—–]\s*|\s+-\s+", ", ", phrase)
    text = re.sub(r"[«»\"()]", "", text)
    text = re.sub(r"\s*,(?:\s*,)+", ",", text)
    return re.sub(r"\s+", " ", text).strip(" ,")


def sentences(phrase):
    """Ділимо на речення самі, щоб паузи між ними були короткі й однакові."""
    return [part for part in re.split(r"(?<=[.!?…])\s+", phrase.strip()) if re.search(r"[^\W\d_]", part)]
