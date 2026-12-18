# Learn & Play family server: the built app, a small API (no outside packages),
# and the reading voice (Kokoro "Emma", made here, never online).
# Build from the repository root:  docker build -f server/Dockerfile -t learn-and-play .
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# The reading voice: Kokoro (Apache-2.0) with the British voice "bf_emma".
# The model is downloaded once here and checked against its fingerprint; the
# running server never goes online for it.
FROM python:3.12-slim-bookworm AS voice
RUN python -m venv /opt/voice \
 && /opt/voice/bin/pip install --no-cache-dir kokoro-onnx==0.6.1 onnxruntime==1.32.0 soundfile==0.14.0 espeakng-loader==0.2.4
COPY server/voice/fetch_voice.py /tmp/fetch_voice.py
RUN /opt/voice/bin/python /tmp/fetch_voice.py /opt/voice/model

FROM python:3.12-slim-bookworm
# Node for the server itself (the same Node 22 as the build)
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=voice /opt/voice /opt/voice
WORKDIR /app
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0 DATA_DIR=/data STATIC_DIR=/app/dist NODE_NO_WARNINGS=1 \
    VOICE_DIR=/opt/voice/model VOICE_PYTHON=/opt/voice/bin/python
COPY --from=build /app/dist ./dist
COPY server/server.ts ./server/server.ts
COPY server/voice/kokoro_worker.py ./server/voice/kokoro_worker.py
# Everything the server imports from the app (shared rules: family merge, Comet and Turbo economies)
COPY --from=build /app/src ./src
VOLUME /data
EXPOSE 8080
# No curl or wget in this image, so Node checks the server answers
HEALTHCHECK --interval=5s --timeout=3s --start-period=2s --retries=10 \
  CMD node -e "fetch('http://127.0.0.1:8080/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/server.ts"]
