# Buffalo Creek Flood picture/sound timeline. DUR is the measured voice.wav
# duration; every beat is anchored to words.json / sentences.json.
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 64.817 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json) -- the reliable anchors
SENT = {0: 0.0, 1: 3.157, 2: 7.138, 3: 10.046, 4: 12.755, 5: 14.839, 6: 18.346, 7: 20.955, 8: 21.892, 9: 23.802, 10: 26.361, 11: 28.196, 12: 30.281, 13: 33.264, 14: 36.122, 15: 39.279, 16: 40.915, 17: 42.526, 18: 44.61, 19: 48.441, 20: 51.624, 21: 55.181, 22: 58.513, 23: 61.446, 24: 62.907}

# ---- anchors from the narration (words.json / sentences.json) ----
# Legacy names kept so music.py / sfx.py / mix.py need no structural changes.
HOOK_END = SENT[1]                       # February 1972 setting
SETTING_END = SENT[3]                    # Pittston three dams
HOOP = SENT[2]
SLIP = SENT[4]                           # stood on wet slurry
BURST = 20.955                           # cracks appeared
BURST_SENT = 21.892                      # water climbed
BLAST = SENT[10]                         # Dam Three fell
WALL = 36.122                            # black wave
GALLONS = SENT[12]                       # 132 million gallons
WAVE = SENT[13]                          # Saunders hit first
TEA = 18.346                             # rain raised the pond
WAKE = SENT[22]                          # memorial in Kistler
SNAP = 36.122                            # wave moment, then quiet
DIED2 = SENT[23]
LUCKILY = SENT[17]                       # act of God claim
UNLUCKY = SENT[18]                       # investigators
VAT = SENT[19]                           # sand-wall-on-jelly analogy
HOOPS = SENT[19]
STRAIN = 49.9                            # jelly wobbles
BALLOON = 51.624                         # afterward, inspections
POP = 55.181                             # stronger rules 1975
AFTER = SENT[21]                         # since stronger rules
CENTURY = SENT[22]
THEATRE = SENT[23]                       # the rain was real
STILL = SENT[22]
END = DUR

# music dropout: silent through the wave and the plainly stated
# loss (125 died), returning with the investigators. Respectful.
QUAKE = 36.122                           # black wave: music dead stop
DROPOUT_START = QUAKE
RETURN = SENT[18]                        # investigators found no act of God
CRASH = SNAP
BOWL_ANALOGY = SENT[19]
LAKE = SENT[22]                          # memorial callback

SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", SETTING_END, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
