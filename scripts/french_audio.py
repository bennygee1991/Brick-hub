"""
Records French lines with Piper's "siwis" voice. Run by scripts/french-audio.mjs.

  python scripts/french_audio.py <jobs.json> <model.onnx> [<faster-whisper model folder>]

jobs.json: [{"text": "une pomme", "out": "/path/ab12.mp3"}, ...]

With a listening model, each line is recorded a few times and the take it hears
best is kept (compared by sound, so "sept" and "cet" count as the same). Lines
still not heard well are listed at the end for a person to check by ear.
"""
import difflib
import io
import json
import re
import subprocess
import sys
import wave

import numpy as np

try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:
    from piper import PiperVoice, SynthesisConfig

RATE = 22050
jobs = json.load(open(sys.argv[1]))
voice = PiperVoice.load(sys.argv[2])
ears = None
if len(sys.argv) > 3:
    from faster_whisper import WhisperModel
    from piper.phonemize_espeak import EspeakPhonemizer
    ears = WhisperModel(sys.argv[3], device='cpu', compute_type='int8')
    sounds = EspeakPhonemizer()

# (slowness, how much the voice varies, how much its timing varies)
TAKES = [(1.18, 0.5, 0.4), (1.3, 0.35, 0.3), (1.1, 0.667, 0.6), (1.35, 0.667, 0.8), (1.25, 0.2, 0.2), (1.18, 0.8, 0.5)]


def make(text, take):
    slow, vary, timing = take
    t = text if text[-1] in '!?.' else text + '.'
    b = io.BytesIO()
    with wave.open(b, 'wb') as w:
        voice.synthesize_wav(t, w, syn_config=SynthesisConfig(length_scale=slow, noise_scale=vary, noise_w_scale=timing))
    b.seek(0)
    with wave.open(b) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    # Trim the quiet at each end, leaving a breath; loudest part at -3 dB
    loud = np.abs(x) > 0.012
    if loud.any():
        a, z = np.argmax(loud), len(x) - np.argmax(loud[::-1])
        x = x[max(0, a - int(RATE * 0.03)):z + int(RATE * 0.1)]
    x = x * (0.708 / max(1e-4, np.abs(x).max()))
    n = int(RATE * 0.008)
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    return x


def ipa(t):
    p = ''.join(''.join(s) for s in sounds.phonemize('fr', t))
    return re.sub(r'[^\w]', '', p.replace('ˈ', '').replace('ˌ', '').replace('ː', ''))


def heard(x, text):
    pad = np.zeros(int(16000 * 0.4), np.float32)
    y = np.interp(np.arange(0, len(x), RATE / 16000), np.arange(len(x)), x).astype(np.float32)
    seg, _ = ears.transcribe(np.concatenate([pad, y, pad]), language='fr', beam_size=1, without_timestamps=True)
    said = ' '.join(s.text for s in seg).strip()
    return (difflib.SequenceMatcher(None, ipa(text), ipa(said)).ratio() if said else 0), said


unsure = []
for k, job in enumerate(jobs):
    best = (-1, None, '')
    for take in (TAKES if ears else TAKES[:1]):
        x = make(job['text'], take)
        q, said = heard(x, job['text']) if ears else (1, '')
        if q > best[0]:
            best = (q, x, said)
        if q >= 0.95:
            break
    pcm = (best[1] * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', job['out']], input=pcm, check=True)
    if best[0] < 0.75:
        unsure.append((round(best[0], 2), job['text'], best[2]))
    if k % 25 == 24:
        print(k + 1, 'of', len(jobs), flush=True)
print(json.dumps({'made': len(jobs), 'unsure': unsure}, ensure_ascii=False))
