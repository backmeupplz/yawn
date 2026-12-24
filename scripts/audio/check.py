# /// script
# requires-python = ">=3.12,<3.14"
# dependencies = ["mlx-whisper", "librosa", "soundfile"]
# ///
"""Listens to finished sessions with Whisper: does the recording say what the script says, and does the voice stay the same?

  uv run scripts/audio/check.py [id ...]      after build.mjs, on a Mac with Apple silicon; exits with 1 if a line needs a look
  uv run scripts/audio/check.py --all-lines   prints every line, not only the odd ones
"""
import difflib, json, re, subprocess, sys
from pathlib import Path
import librosa, mlx_whisper, numpy as np

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "scripts/audio/.cache"
SR = 16000
SAME = {"grey": "gray", "harbour": "harbor", "centre": "center", "practise": "practice", "kerb": "curb", "colour": "color",
        "neighbour": "neighbor", "draught": "draft", "cafes": "cafés", "ok": "okay", "soul": "sole"}
NUMBERS = dict(zip("1 2 3 4 5 6 7 8 9 10 34".split(), "one two three four five six seven eight nine ten thirtyfour".split()))


def words(text):
    text = text.lower().replace("’", "'").replace("thirty-four", "thirtyfour").replace("alright", "all right").replace("-", " ")
    found = re.findall(r"[a-zé0-9]+", text.replace("'", ""))  # "key's" and "keys" sound the same
    return [SAME.get(NUMBERS.get(w, w), NUMBERS.get(w, w)) for w in found if w]


def hear(audio, prompt=None):
    audio = np.concatenate([np.zeros(SR // 2), audio, np.zeros(SR // 2)]).astype(np.float32)
    return mlx_whisper.transcribe(audio, path_or_hf_repo="mlx-community/whisper-large-v3-turbo", language="en", temperature=0.0,
                                  condition_on_previous_text=False, initial_prompt=prompt)["text"].strip()


def main():
    every = "--all-lines" in sys.argv
    names = [a for a in sys.argv[1:] if not a.startswith("--")] or sorted(p.stem for p in CACHE.glob("*.json"))
    odd = 0
    for name in names:
        info = json.loads((CACHE / f"{name}.json").read_text())
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", ROOT / "media" / info["file"], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        audio = np.frombuffer(raw, np.float32)
        rows = []
        for part in info["parts"]:
            clip = audio[int((part["start"] - 0.15) * SR):int((part["end"] + 0.15) * SR)]
            heard, meant = words(hear(clip)), words(part["text"])
            if "".join(heard) != "".join(meant):  # a second opinion, told the vocabulary but not the sentence
                again = words(hear(clip, "Glossary: " + ", ".join(sorted(set(meant)))))
                if difflib.SequenceMatcher(None, again, meant).ratio() > difflib.SequenceMatcher(None, heard, meant).ratio():
                    heard = again
            wrong = [] if "".join(heard) == "".join(meant) else [
                f"{' '.join(meant[a:b]) or '-'} > {' '.join(heard[c:d]) or '-'}"
                for op, a, b, c, d in difflib.SequenceMatcher(None, meant, heard).get_opcodes() if op != "equal"]
            f0, voiced, _ = librosa.pyin(clip, fmin=55, fmax=400, sr=SR, frame_length=1024)
            level = librosa.feature.rms(y=clip, frame_length=640, hop_length=160)[0]
            level = 20 * np.log10(level + 1e-6)
            rows.append(dict(part, wrong=wrong, wpm=len(part["text"].split()) / (part["end"] - part["start"]) * 60, letters=len(part["text"]) / (part["end"] - part["start"]),
                             f0=float(np.nanmedian(f0)) if voiced.any() else np.nan, level=float(10 * np.log10(np.mean(10 ** (level[level > level.max() - 25] / 10))))))
        f0 = np.nanmedian([r["f0"] for r in rows]); level = np.median([r["level"] for r in rows]); pace = np.median([r["letters"] for r in rows])
        bad = 0
        for r in rows:
            notes = list(r["wrong"])
            long = len(r["text"]) > 40
            off = 12 * np.log2(r["f0"] / f0)  # the tracker is often an octave out, the voice never is
            if min(abs(off), abs(abs(off) - 12)) > (5.5 if long else 7): notes.append(f"pitch {r['f0']:.0f} Hz")
            if abs(r["level"] - level) > (3 if long else 5): notes.append(f"level {r['level'] - level:+.1f} dB")
            if long and not 0.72 < r["letters"] / pace < 1.35: notes.append(f"pace x{r['letters'] / pace:.2f}")
            bad += bool(notes)
            if notes or every:
                print(f"  {r['start']:7.1f} s {r['wpm']:4.0f} wpm {r['f0']:4.0f} Hz {r['level'] - level:+5.1f} dB | {r['text'][:60]} | {'; '.join(notes)}", flush=True)
        odd += bad
        total = sum(len(r["text"].split()) for r in rows) / sum(r["end"] - r["start"] for r in rows) * 60
        print(f"{name}: {len(rows)} lines, {bad} to look at, {total:.0f} words a minute, {f0:.0f} Hz", flush=True)
    sys.exit(bool(odd))


main()
