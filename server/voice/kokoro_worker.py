"""
The home server's reading voice: Kokoro (Apache-2.0), British voice "bf_emma".

Runs next to the Node server, which starts it and talks to it over stdin and
stdout, one JSON line each way. Nothing here uses the network: the model and
the voice are baked into the image.

  in:  {"id": 1, "text": "What is 7 times 8?", "speed": 0.92, "out": "/data/voice/ab12.wav"}
  out: {"id": 1, "ok": true, "secs": 1.7}      (or {"id": 1, "ok": false, "error": "..."})

The first line out is {"ready": true} once the model has loaded.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.environ.get('VOICE_DIR', os.path.dirname(os.path.abspath(__file__)))
VOICE = os.environ.get('VOICE_NAME', 'bf_emma')


def say(line):
    sys.stdout.write(json.dumps(line) + '\n')
    sys.stdout.flush()


def main():
    kokoro = Kokoro(os.path.join(HERE, 'model.onnx'), os.path.join(HERE, 'voices.npz'))
    kokoro.create('Ready.', voice=VOICE, lang='en-gb')  # warm up
    say({'ready': True})
    for raw in sys.stdin:
        try:
            job = json.loads(raw)
        except ValueError:
            continue
        jid = job.get('id')
        try:
            text = str(job['text'])[:400]
            speed = min(1.3, max(0.6, float(job.get('speed', 0.92))))
            audio, rate = kokoro.create(text, voice=VOICE, speed=speed, lang='en-gb')
            # A short breath of quiet at the end, so the last word isn't clipped
            audio = np.concatenate([audio, np.zeros(int(rate * 0.12), dtype=audio.dtype)])
            tmp = job['out'] + '.part'
            sf.write(tmp, audio, rate, subtype='PCM_16', format='WAV')
            os.replace(tmp, job['out'])
            say({'id': jid, 'ok': True, 'secs': round(len(audio) / rate, 2)})
        except Exception as e:  # one bad line must not stop the voice
            say({'id': jid, 'ok': False, 'error': str(e)[:200]})


if __name__ == '__main__':
    main()
