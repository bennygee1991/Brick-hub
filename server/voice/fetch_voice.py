"""Build step: downloads the Kokoro model and Emma's voice, checks them, and packs the voice."""
import hashlib
import os
import sys
import urllib.request

import numpy as np

BASE = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/'
FILES = {
    'model.onnx': ('onnx/model.onnx', '8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb'),
    'bf_emma.bin': ('voices/bf_emma.bin', '669fe0647f9dd04fcab92f1439a40eeb4c8b4ab1f82e4996fe3d918ce4a63b73'),
}
out = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(out, exist_ok=True)
for name, (path, sha) in FILES.items():
    dest = os.path.join(out, name)
    urllib.request.urlretrieve(BASE + path, dest)
    h = hashlib.sha256(open(dest, 'rb').read()).hexdigest()
    if h != sha:
        sys.exit(f'{name}: checksum {h} does not match {sha}')
    print(name, 'ok', os.path.getsize(dest))
emma = np.fromfile(os.path.join(out, 'bf_emma.bin'), dtype=np.float32).reshape(-1, 1, 256)
np.savez(os.path.join(out, 'voices.npz'), bf_emma=emma)
os.remove(os.path.join(out, 'bf_emma.bin'))
print('voices.npz ok')
