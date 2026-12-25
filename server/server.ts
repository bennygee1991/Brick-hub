/**
 * The family's home server: one small Node program, no outside packages.
 *
 * - Serves the built app (dist/): the launcher at /, Homework Hub at /homework/,
 *   Brick Town at /bricktown/.
 * - Keeps the family's data in two SQLite files (data/hh.db and data/bt.db):
 *   settings, train tickets, homework progress and Brick Town players.
 * - Keeps each player's Turbo Town wallet (data/bt.db) and is the only thing
 *   that changes it: race winnings are worked out here from checked results.
 * - Keeps each player's Comet Couriers wallet (credits and reputation) the
 *   same way: cargo pay is worked out here from checked deliveries.
 * - Reads aloud in one natural voice (Kokoro "Emma"), made here by a small
 *   helper program (server/voice/kokoro_worker.py) and kept in data/voice/.
 *   The tablets use their own voice whenever this one isn't there.
 * - Lets the family's tablets see each other while they play (api/together):
 *   a small hand-written WebSocket that passes on where each child is and
 *   game moments such as "ready to race". Only names, animals, colours,
 *   positions and short ids travel; there is no chat of any kind.
 * - Never contacts anything outside the house. A strict Content Security
 *   Policy stops the tablets from contacting anything else either.
 *
 * Run:  node server/server.ts   (Node 22.18 or newer)
 * Env:  PORT (8080), HOST (0.0.0.0), DATA_DIR (./data), STATIC_DIR (./dist),
 *       VOICE_DIR (where the Kokoro model is; no voice if it isn't there), VOICE_PYTHON (python3)
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { spawn, type ChildProcess } from 'node:child_process';
import type { Duplex } from 'node:stream';
import { createInterface } from 'node:readline';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { gzipSync } from 'node:zlib';
import { mergeById, mergePlayers, mergeProgress, mergeTickets, newer, type PlayerLike, type ProgressLike, type TicketLike } from '../src/family/merge.ts';
import { MOST_OPS as CJ_MOST_OPS, applyOp as cjApply, isSentOp as cjSentOp, mendWallet as cjMend } from '../src/games/clickety-junction/economy/rules.ts';
import { STORY_OPS as COMET_STORY_OPS, applyStoryOp as cometStoryOp, COMPANY_OPS as COMET_COMPANY_OPS, applyCompanyOp as cometCompanyOp, type CompanyOp as CometCompanyOp, SHIP_OPS as COMET_SHIP_OPS, applyShipOp as cometShipOp, mendWallet as cometMend, type ShipOp as CometShipOp, checkDelivery as cometCheckDelivery, checkStart as cometCheckStart, contractById as cometContract, dayKey as cometDay, isCometWallet, newCometWallet, payDelivery as cometPay, payEscort as cometEscort, rollDay as cometRollDay, type CometWallet } from '../src/games/comet/economy/rules.ts';
import { CAR_PRICES, OPS, CUP_POINTS, FIELD, TRACK_FACTS, applyOp, checkPlace, checkRace, cupById, isWallet, newWallet, payCup, payRace, upToDate, type LayoutId, type Op, type RaceMode, type RaceResult, type Wallet } from '../src/games/turbo/economy/rules.ts';

interface WordListLike { id: string; child: string; kind: string; name: string; words: string[]; updatedAt: string; deleted?: boolean }
/** A word list as the dashboard sends it: plain words, nothing else. */
export const validList = (l: any): l is WordListLike => !!l && typeof l.id === 'string' && l.id.length <= 60 && typeof l.child === 'string'
  && (l.kind === 'tricky' || l.kind === 'spelling') && typeof l.name === 'string' && l.name.length <= 80 && typeof l.updatedAt === 'string'
  && Array.isArray(l.words) && l.words.length <= 200 && l.words.every((w: unknown) => typeof w === 'string' && w.length <= 40);
/** Recording keys: "child:word". */
const AUDIO_KEY = /^[\w-]{1,20}:[\p{L}' -]{1,40}$/u;
const MAX_AUDIO = 400 * 1024;
/** Brick Town player ids. */
const TURBO_PLAYER = /^[\w-]{1,60}$/;
/** Colouring pictures (Bible Quest): ids, child keys and page ids are plain words. */
const ART_ID = /^[\w-]{1,60}$/;
const MAX_ART = 4 * 1024 * 1024;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];

interface FamilyDocLike { updatedAt: string; pin: string | null; children: { key: string; displayName: string; animal: string; colour: string; yearGroup: string; pid: string }[]; settings: Record<string, { ticketMinutes?: number }> }

export const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  // blob: is the page reading its own memory (the pictures inside a Blender model). It reaches no other address.
  "connect-src 'self' blob:",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

/** The same rules, plus WebSockets back to this very server (older iPads don't count ws: as 'self'). */
export function cspFor(host: string | undefined): string {
  if (!host || !/^[\w.:[\]-]{1,255}$/.test(host)) return CSP;
  return CSP.replace("connect-src 'self'", `connect-src 'self' ws://${host} wss://${host}`);
}

// ---------------------------------------------------------------- playing together (WebSocket, by hand)
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_FRAME = 4096;
const MAX_PEERS = 16;
/** One frame to a tablet (text, close, ping or pong). */
export function wsFrame(opcode: number, payload: Buffer = Buffer.alloc(0)): Buffer {
  const n = payload.length;
  const head = n < 126 ? Buffer.from([0x80 | opcode, n]) : Buffer.from([0x80 | opcode, 126, n >> 8, n & 255]);
  return Buffer.concat([head, payload]);
}
/** Reads whole frames from what has arrived; returns the frames and what is left over (or null if it's not allowed). */
export function wsRead(buf: Buffer): { frames: { op: number; data: Buffer }[]; rest: Buffer } | null {
  const frames: { op: number; data: Buffer }[] = [];
  let i = 0;
  while (buf.length - i >= 2) {
    const b0 = buf[i], b1 = buf[i + 1];
    const fin = (b0 & 0x80) !== 0, op = b0 & 0x0f, masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f, at = i + 2;
    if (!fin || !masked || len === 127) return null; // no pieces, always masked, never huge
    if (len === 126) { if (buf.length - at < 2) break; len = buf.readUInt16BE(at); at += 2; }
    if (len > MAX_FRAME) return null;
    if (buf.length - at < 4 + len) break;
    const mask = buf.subarray(at, at + 4); at += 4;
    const data = Buffer.alloc(len);
    for (let k = 0; k < len; k++) data[k] = buf[at + k] ^ mask[k & 3];
    frames.push({ op, data });
    i = at + len;
  }
  return { frames, rest: buf.subarray(i) };
}
const PEER_ID = /^[\w-]{1,60}$/;
const PLACE = /^[a-z0-9:_-]{1,40}$/;
const SHORT = /^[\w:.-]{0,40}$/;
const num = (v: unknown, lim = 1e5) => { const n = Number(v); return Number.isFinite(n) ? Math.max(-lim, Math.min(lim, Math.round(n * 100) / 100)) : 0; };
/** Game moments carry numbers and short ids only (no spaces, so never words to each other). */
export function cleanEventData(d: unknown): Record<string, number | string | boolean> | null {
  if (d === undefined || d === null) return {};
  if (typeof d !== 'object' || Array.isArray(d)) return null;
  const out: Record<string, number | string | boolean> = {};
  const keys = Object.keys(d);
  if (keys.length > 12) return null;
  for (const k of keys) {
    const v = (d as Record<string, unknown>)[k];
    if (!SHORT.test(k) || !k) return null;
    if (typeof v === 'number') out[k] = num(v, 1e9);
    else if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string' && SHORT.test(v)) out[k] = v;
    else return null;
  }
  return out;
}
interface TogetherPeer { sid: string; sock: Duplex; buf: Buffer; id: string | null; name: string; animal: string; colour: string; look: string; place: string | null; heard: number; lastPos: number }

/** Worth zipping: text, scripts, data and 3D models (pictures and sounds are already squeezed). */
const ZIPPABLE = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.glb', '.gltf', '.wasm', '.txt', '.tmj']);
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.tmj': 'application/json',
};

export interface ServerOptions {
  port?: number; host?: string; dataDir?: string; staticDir?: string; quiet?: boolean;
  /** For tests: the time now, in ms. */ clock?: () => number;
  /** The reading voice's helper program (default: Kokoro, if VOICE_DIR holds its model). null: no voice. */
  voiceCommand?: string[] | null;
}

/** Spoken lines: plain text, not too long. */
const MAX_SPOKEN = 300;
export const voiceKey = (text: string, speed: number) => createHash('sha256').update(`emma|${speed.toFixed(2)}|${text}`).digest('hex').slice(0, 32);
export const cleanSpoken = (t: unknown) => typeof t === 'string' ? t.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim() : '';
export const voiceSpeed = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.min(1.3, Math.max(0.6, n)) * 20) / 20 : 0.9; };

/**
 * Keeps the voice helper running and hands it one line at a time. If it stops,
 * it is started again (a few times); while it's away the tablets use their own voice.
 */
class VoiceWorker {
  ready = false;
  private proc: ChildProcess | null = null;
  private next = 1;
  private waiting = new Map<number, { ok: (r: { ok: boolean; error?: string }) => void; timer: NodeJS.Timeout }>();
  private restarts: number[] = [];
  private closed = false;
  private cmd: string[];
  private env: Record<string, string>;
  private quiet: boolean;
  constructor(cmd: string[], env: Record<string, string>, quiet: boolean) { this.cmd = cmd; this.env = env; this.quiet = quiet; this.start(); }
  private start() {
    if (this.closed) return;
    const p = spawn(this.cmd[0], this.cmd.slice(1), { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, ...this.env } });
    this.proc = p;
    p.on('error', (e) => { if (!this.quiet) console.error('Voice helper could not start:', e.message); });
    p.stderr!.on('data', () => { /* model warnings: not needed */ });
    createInterface({ input: p.stdout! }).on('line', (line) => {
      let m: any; try { m = JSON.parse(line); } catch { return; }
      if (m.ready) { this.ready = true; if (!this.quiet) console.log('Reading voice ready (Kokoro Emma)'); return; }
      const w = this.waiting.get(m.id);
      if (w) { clearTimeout(w.timer); this.waiting.delete(m.id); w.ok({ ok: !!m.ok, error: m.error }); }
    });
    p.on('exit', () => {
      this.ready = false;
      this.proc = null;
      for (const w of this.waiting.values()) { clearTimeout(w.timer); w.ok({ ok: false, error: 'Voice stopped' }); }
      this.waiting.clear();
      const t = Date.now();
      this.restarts = this.restarts.filter((x) => t - x < 10 * 60_000);
      if (this.closed || this.restarts.length >= 5) return;
      this.restarts.push(t);
      setTimeout(() => this.start(), 2000).unref();
    });
  }
  /** Makes one line into a sound file. */
  make(text: string, speed: number, out: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.ready || !this.proc?.stdin) return Promise.resolve({ ok: false, error: 'Voice not ready' });
    if (this.waiting.size >= 40) return Promise.resolve({ ok: false, error: 'Voice busy' });
    const id = this.next++;
    return new Promise((ok) => {
      const timer = setTimeout(() => { this.waiting.delete(id); ok({ ok: false, error: 'Voice too slow' }); }, 30_000);
      this.waiting.set(id, { ok, timer });
      this.proc!.stdin!.write(JSON.stringify({ id, text, speed, out }) + '\n');
    });
  }
  close() { this.closed = true; this.proc?.kill(); }
}

export function startServer(o: ServerOptions = {}) {
  const dataDir = resolve(o.dataDir ?? process.env.DATA_DIR ?? 'data');
  const staticDir = resolve(o.staticDir ?? process.env.STATIC_DIR ?? 'dist');
  mkdirSync(dataDir, { recursive: true });

  // ---------------------------------------------------------------- reading voice
  const voiceDir = join(dataDir, 'voice');
  mkdirSync(voiceDir, { recursive: true });
  const kokoroDir = resolve(process.env.VOICE_DIR ?? join(import.meta.dirname, 'voice'));
  const voiceCmd = o.voiceCommand !== undefined ? o.voiceCommand
    : existsSync(join(kokoroDir, 'model.onnx')) ? [process.env.VOICE_PYTHON ?? 'python3', join(import.meta.dirname, 'voice', 'kokoro_worker.py')] : null;
  const voice = voiceCmd ? new VoiceWorker(voiceCmd, { VOICE_DIR: kokoroDir }, !!o.quiet) : null;
  /** Lines being made now, so two tablets asking at once share one. */
  const making = new Map<string, Promise<{ ok: boolean; error?: string }>>();
  let made = 0;
  /** Keeps the saved lines to a few thousand (oldest go first). */
  function tidyVoice() {
    const files = readdirSync(voiceDir).filter((f) => f.endsWith('.wav'));
    if (files.length <= 5000) return;
    const old = files.map((f) => ({ f, t: statSync(join(voiceDir, f)).mtimeMs })).sort((a, b) => a.t - b.t).slice(0, files.length - 4000);
    for (const { f } of old) try { unlinkSync(join(voiceDir, f)); } catch { /* gone */ }
  }
  async function spoken(res: ServerResponse, url: URL) {
    const text = cleanSpoken(url.searchParams.get('text'));
    if (!text || text.length > MAX_SPOKEN) return send(res, 400, JSON.stringify({ error: 'Bad line' }), 'application/json');
    const speed = voiceSpeed(url.searchParams.get('speed'));
    const key = voiceKey(text, speed);
    const file = join(voiceDir, `${key}.wav`);
    if (!existsSync(file)) {
      if (!voice?.ready) return send(res, 503, JSON.stringify({ error: 'No voice' }), 'application/json', { 'cache-control': 'no-store' });
      let job = making.get(key);
      if (!job) { job = voice.make(text, speed, file).finally(() => making.delete(key)); making.set(key, job); }
      const r = await job;
      if (!r.ok || !existsSync(file)) return send(res, 503, JSON.stringify({ error: r.error ?? 'No voice' }), 'application/json', { 'cache-control': 'no-store' });
      if (++made % 200 === 0) tidyVoice();
    }
    res.writeHead(200, { 'content-type': 'audio/wav', 'cache-control': 'public, max-age=31536000, immutable' });
    res.end(readFileSync(file));
  }

  // ---------------------------------------------------------------- storage
  const hh = new DatabaseSync(join(dataDir, 'hh.db'));
  const bt = new DatabaseSync(join(dataDir, 'bt.db'));
  for (const db of [hh, bt]) db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;');
  hh.exec(`CREATE TABLE IF NOT EXISTS docs (kind TEXT NOT NULL, key TEXT NOT NULL, json TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY (kind, key));
           CREATE TABLE IF NOT EXISTS audio (key TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, updated TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS art (id TEXT PRIMARY KEY, child TEXT NOT NULL, page TEXT NOT NULL, updated TEXT NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, data BLOB)`);
  bt.exec(`CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, json TEXT NOT NULL, updated TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS deleted (id TEXT PRIMARY KEY, at TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS turbo (player TEXT PRIMARY KEY, json TEXT NOT NULL, updated TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS turbo_races (token TEXT PRIMARY KEY, player TEXT NOT NULL, track TEXT NOT NULL, layout TEXT NOT NULL, car TEXT NOT NULL, started INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0);
           CREATE TABLE IF NOT EXISTS turbo_cups (token TEXT PRIMARY KEY, player TEXT NOT NULL, cup TEXT NOT NULL, round INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 0, started INTEGER NOT NULL);
           CREATE TABLE IF NOT EXISTS clickety (player TEXT PRIMARY KEY, json TEXT NOT NULL, updated TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS clickety_ops (nonce TEXT NOT NULL, player TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (player, nonce));
           CREATE TABLE IF NOT EXISTS comet (player TEXT PRIMARY KEY, json TEXT NOT NULL, updated TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS comet_runs (token TEXT PRIMARY KEY, player TEXT NOT NULL, contract TEXT NOT NULL, day TEXT NOT NULL, started INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0);
           CREATE TABLE IF NOT EXISTS comet_escorts (token TEXT NOT NULL, player TEXT NOT NULL, PRIMARY KEY (token, player))`);
  // Race modes and cups arrived after the first wallets: add their columns to older files
  for (const col of ["mode TEXT NOT NULL DEFAULT 'trial'", 'cup TEXT']) {
    try { bt.exec(`ALTER TABLE turbo_races ADD COLUMN ${col}`); } catch { /* already there */ }
  }

  const getDocs = <T>(kind: string): Map<string, T> => {
    const rows = hh.prepare('SELECT key, json FROM docs WHERE kind = ?').all(kind) as { key: string; json: string }[];
    return new Map(rows.map((r) => [r.key, JSON.parse(r.json) as T]));
  };
  const putDoc = hh.prepare('INSERT INTO docs (kind, key, json, updated) VALUES (?, ?, ?, ?) ON CONFLICT(kind, key) DO UPDATE SET json = excluded.json, updated = excluded.updated');
  const now = () => new Date().toISOString();
  const tx = (db: DatabaseSync, fn: () => void) => { db.exec('BEGIN'); try { fn(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } };

  const family = () => getDocs<FamilyDocLike>('family').get('family') ?? null;
  const tickets = () => [...getDocs<TicketLike>('ticket').values()];
  const left = (t: TicketLike) => (t.endedAt ? 0 : Math.max(0, t.minutes * 60 - t.usedSeconds));
  const saveTicket = (t: TicketLike) => putDoc.run('ticket', t.id, JSON.stringify(t), now());

  // ---------------------------------------------------------------- Homework Hub API
  function hhSync(body: any) {
    const reply: Record<string, unknown> = {};
    tx(hh, () => {
      if (body.family && Array.isArray(body.family.children) && typeof body.family.updatedAt === 'string') {
        const merged = newer(family() ?? undefined, body.family as FamilyDocLike)!;
        putDoc.run('family', 'family', JSON.stringify(merged), now());
      }
      if (Array.isArray(body.tickets)) {
        const have = tickets();
        for (const t of mergeTickets(have, body.tickets.filter(validTicket))) saveTicket(t);
      }
      if (body.progress && typeof body.progress === 'object') {
        const have = getDocs<ProgressLike>('progress');
        for (const [k, p] of Object.entries(body.progress as Record<string, ProgressLike>)) {
          if (!p || typeof p.updatedAt !== 'string') continue;
          putDoc.run('progress', k, JSON.stringify(mergeProgress(have.get(k), p)), now());
        }
      }
      if (Array.isArray(body.lists)) {
        const have = [...getDocs<WordListLike>('wordlist').values()];
        for (const l of mergeById(have, body.lists.filter(validList))) putDoc.run('wordlist', l.id, JSON.stringify(l), now());
      }
      if (Array.isArray(body.deletedPlayers)) for (const id of body.deletedPlayers) if (typeof id === 'string') markDeleted(id);
    });
    reply.lists = [...getDocs<WordListLike>('wordlist').values()];
    reply.audioKeys = (hh.prepare('SELECT key FROM audio').all() as { key: string }[]).map((r) => r.key);
    reply.family = family();
    reply.tickets = tickets();
    reply.progress = Object.fromEntries(getDocs<ProgressLike>('progress'));
    reply.deletedPlayers = deletedIds();
    return reply;
  }
  const validTicket = (t: any): t is TicketLike => t && typeof t.id === 'string' && typeof t.child === 'string' && typeof t.minutes === 'number' && typeof t.usedSeconds === 'number' && typeof t.earnedAt === 'string' && typeof t.updatedAt === 'string';

  const activeFor = (childKey: string) => {
    const t = tickets().filter((x) => x.child === childKey && left(x) > 0).sort((a, b) => (a.earnedAt < b.earnedAt ? -1 : 1))[0];
    if (!t) return null;
    return { id: t.id, minutes: t.minutes, secondsLeft: left(t), startedAt: t.startedAt, expiresAt: null };
  };

  // ---------------------------------------------------------------- Brick Town API
  const markDeleted = (id: string) => {
    bt.prepare('INSERT OR IGNORE INTO deleted (id, at) VALUES (?, ?)').run(id, now());
    bt.prepare('DELETE FROM players WHERE id = ?').run(id);
  };
  const deletedIds = () => (bt.prepare('SELECT id FROM deleted').all() as { id: string }[]).map((r) => r.id);
  const players = () => (bt.prepare('SELECT json FROM players').all() as { json: string }[]).map((r) => JSON.parse(r.json) as PlayerLike);
  function btSync(body: any) {
    tx(bt, () => {
      if (Array.isArray(body.deleted)) for (const id of body.deleted) if (typeof id === 'string') markDeleted(id);
      if (Array.isArray(body.players)) {
        const incoming = body.players.filter((p: any) => p && typeof p.id === 'string' && typeof p.name === 'string');
        const merged = mergePlayers(players(), incoming, deletedIds());
        const put = bt.prepare('INSERT INTO players (id, json, updated) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json, updated = excluded.updated');
        for (const p of merged) put.run(p.id, JSON.stringify(p), now());
      }
    });
    return { players: players(), deleted: deletedIds() };
  }

  // ---------------------------------------------------------------- Turbo Town wallet
  const wallet = (player: string): Wallet => {
    const row = bt.prepare('SELECT json FROM turbo WHERE player = ?').get(player) as { json: string } | undefined;
    const w = row ? JSON.parse(row.json) : null;
    return upToDate(isWallet(w) ? w : newWallet());
  };
  const putWallet = (player: string, w: Wallet) => bt.prepare('INSERT INTO turbo (player, json, updated) VALUES (?, ?, ?) ON CONFLICT(player) DO UPDATE SET json = excluded.json, updated = excluded.updated').run(player, JSON.stringify(w), now());
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  /** One call for everything: read the wallet, shop, upgrade, paint, and start or finish a race. */
  function turbo(body: any, clock = (o.clock ?? Date.now)()): [number, unknown] {
    const player = body?.player;
    if (typeof player !== 'string' || !TURBO_PLAYER.test(player)) return [400, { error: 'Bad player' }];
    let out: [number, unknown] = [500, { error: 'Server error' }];
    tx(bt, () => {
      const w = wallet(player);
      const op = body.op;
      if (op === 'get') { out = [200, { wallet: w }]; return; }
      if (op === 'cupStart') {
        const cup = cupById(String(body.cup ?? ''));
        if (!cup) { out = [400, { error: 'Unknown cup' }]; return; }
        if (!w.starter) { out = [400, { error: 'Choose a starter car first' }]; return; }
        // One cup at a time: starting again throws away an unfinished one
        bt.prepare('DELETE FROM turbo_cups WHERE player = ? OR started < ?').run(player, clock - 24 * 60 * 60 * 1000);
        const token = `cup-${randomUUID()}`;
        bt.prepare('INSERT INTO turbo_cups (token, player, cup, started) VALUES (?, ?, ?, ?)').run(token, player, cup.id, clock);
        out = [200, { cupToken: token, cup: { id: cup.id, round: 0, points: 0 }, wallet: w }];
        return;
      }
      if (op === 'raceStart') {
        const { track, layout, car } = body;
        const mode: RaceMode = body.mode === 'race' || body.mode === 'cup' ? body.mode : 'trial';
        if (typeof track !== 'string' || !TRACK_FACTS[track] || !['short', 'standard', 'long'].includes(layout)) { out = [400, { error: 'Unknown track' }]; return; }
        if (typeof car !== 'string' || !w.cars[car]) { out = [400, { error: 'You do not own this car' }]; return; }
        let cupToken: string | null = null;
        if (mode === 'cup') {
          const c = bt.prepare('SELECT * FROM turbo_cups WHERE token = ?').get(String(body.cupToken ?? '')) as { token: string; player: string; cup: string; round: number } | undefined;
          const def = c && cupById(c.cup);
          if (!c || !def || c.player !== player) { out = [400, { error: 'No such cup' }]; return; }
          if (def.tracks[c.round] !== track || layout !== 'standard') { out = [400, { error: 'Not this cup\'s next race' }]; return; }
          cupToken = c.token;
        }
        // Old unfinished races for this player are dropped
        bt.prepare('DELETE FROM turbo_races WHERE player = ? OR started < ?').run(player, clock - 2 * 60 * 60 * 1000);
        const token = `race-${randomUUID()}`;
        bt.prepare('INSERT INTO turbo_races (token, player, track, layout, car, started, mode, cup) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(token, player, track, layout, car, clock, mode, cupToken);
        out = [200, { token, wallet: w }];
        return;
      }
      if (op === 'raceEnd') {
        const race = bt.prepare('SELECT * FROM turbo_races WHERE token = ?').get(String(body.token ?? '')) as { token: string; player: string; track: string; layout: LayoutId; car: string; started: number; used: number; mode: RaceMode; cup: string | null } | undefined;
        if (!race || race.player !== player) { out = [400, { error: 'No such race' }]; return; }
        if (race.used) { out = [400, { error: 'Already paid' }]; return; }
        const r: RaceResult = { track: race.track, layout: race.layout, time: Number(body.time), lapTimes: body.lapTimes, car: race.car, tune: w.cars[race.car]?.tune, challenge: body.challenge === true, little: body.little === true };
        if (race.mode !== 'trial') { r.place = body.place; r.of = FIELD; }
        const bad = checkRace(r, clock - race.started) ?? checkPlace(race.mode, body.place);
        bt.prepare('UPDATE turbo_races SET used = 1 WHERE token = ?').run(race.token);
        if (bad) { out = [400, { error: bad }]; return; }
        const paid = payRace(w, r, today());
        let wl = paid.wallet;
        let cupReply: unknown = undefined;
        if (race.cup) {
          const c = bt.prepare('SELECT * FROM turbo_cups WHERE token = ?').get(race.cup) as { token: string; cup: string; round: number; points: number } | undefined;
          const def = c && cupById(c.cup);
          if (c && def) {
            const points = c.points + CUP_POINTS[(r.place ?? FIELD) - 1], round = c.round + 1;
            if (round >= def.tracks.length) {
              const cp = payCup(wl, def, points, today());
              wl = cp.wallet;
              bt.prepare('DELETE FROM turbo_cups WHERE token = ?').run(c.token);
              cupReply = { id: def.id, round, points, done: true, trophy: cp.trophy, bonus: cp.bonus };
            } else {
              bt.prepare('UPDATE turbo_cups SET round = ?, points = ? WHERE token = ?').run(round, points, c.token);
              cupReply = { id: def.id, round, points, done: false };
            }
          }
        }
        putWallet(player, wl);
        out = [200, { wallet: wl, coins: paid.coins, medal: paid.medal, newBest: paid.newBest, limited: paid.limited, stars: paid.stars, newStars: paid.newStars, cup: cupReply }];
        return;
      }
      if (!OPS.includes(op) || typeof body.car !== 'string' || !(body.car in CAR_PRICES)) { out = [400, { error: 'Unknown action' }]; return; }
      const res = applyOp(w, { op, car: body.car, part: body.part, c1: body.c1, c2: body.c2, helmet: body.helmet, time: body.time, beat: body.beat, chase: body.chase } as Op);
      if ('error' in res) { out = [400, { error: res.error, wallet: w }]; return; }
      putWallet(player, res.wallet);
      out = [200, { wallet: res.wallet }];
    });
    return out;
  }

  // ---------------------------------------------------------------- Comet Couriers wallet
  const cometWallet = (player: string): CometWallet => {
    const row = bt.prepare('SELECT json FROM comet WHERE player = ?').get(player) as { json: string } | undefined;
    const w = row ? JSON.parse(row.json) : null;
    return cometMend(isCometWallet(w) ? w : newCometWallet());
  };
  const putCometWallet = (player: string, w: CometWallet) => bt.prepare('INSERT INTO comet (player, json, updated) VALUES (?, ?, ?) ON CONFLICT(player) DO UPDATE SET json = excluded.json, updated = excluded.updated').run(player, JSON.stringify(w), now());
  /** Read the wallet, start a cargo contract (loaded) and end it (delivered): the server works out the pay. */
  function comet(body: any, clock = (o.clock ?? Date.now)()): [number, unknown] {
    const player = body?.player;
    if (typeof player !== 'string' || !TURBO_PLAYER.test(player)) return [400, { error: 'Bad player' }];
    let out: [number, unknown] = [500, { error: 'Server error' }];
    const day = cometDay(new Date(clock));
    tx(bt, () => {
      const w = cometRollDay(cometWallet(player), day);
      if (body.op === 'get') { out = [200, { wallet: w }]; return; }
      if (body.op === 'start') {
        const id = String(body.contract ?? '');
        const bad = cometCheckStart(w, id, day);
        if (bad) { out = [400, { error: bad, wallet: w }]; return; }
        // One contract at a time; old ones are dropped
        // (Finished ones stay a while, so a family member who flew alongside can still be paid)
        // (One that was never finished may still be waiting on somebody's tablet to be sent in, so it gets a week)
        bt.prepare('DELETE FROM comet_runs WHERE (player = ? AND used = 0) OR (used = 1 AND started < ?) OR started < ?').run(player, clock - 6 * 60 * 60 * 1000, clock - 7 * 24 * 60 * 60 * 1000);
        bt.prepare('DELETE FROM comet_escorts WHERE token NOT IN (SELECT token FROM comet_runs)').run();
        const token = `run-${randomUUID()}`;
        bt.prepare('INSERT INTO comet_runs (token, player, contract, day, started) VALUES (?, ?, ?, ?, ?)').run(token, player, id, day, clock);
        out = [200, { token, wallet: w }];
        return;
      }
      if (body.op === 'end') {
        const run = bt.prepare('SELECT * FROM comet_runs WHERE token = ?').get(String(body.token ?? '')) as { token: string; player: string; contract: string; day: string; started: number; used: number } | undefined;
        if (!run || run.player !== player) { out = [400, { error: 'No such delivery', wallet: w }]; return; }
        if (run.used) { out = [400, { error: 'Already paid', wallet: w }]; return; }
        bt.prepare('UPDATE comet_runs SET used = 1 WHERE token = ?').run(run.token);
        const c = cometContract(run.contract, run.day);
        if (!c) { out = [400, { error: 'No such contract', wallet: w }]; return; }
        const r = { secs: Number(body.secs), condition: Number(body.condition), hops: Number(body.hops) };
        const bad = cometCheckDelivery(c, r, clock - run.started) ?? (w.done.includes(c.id) ? 'Already delivered today' : null);
        if (bad) { out = [400, { error: bad, wallet: w }]; return; }
        const paid = cometPay(w, c, r, day);
        putCometWallet(player, paid.wallet);
        out = [200, { wallet: paid.wallet, credits: paid.credits, rep: paid.rep, grade: paid.grade, stars: paid.stars, onTime: paid.onTime, limited: paid.limited }];
        return;
      }
      // Playing together: flew alongside a family member's delivery, which the server has already paid
      if (body.op === 'escort') {
        const run = bt.prepare('SELECT * FROM comet_runs WHERE token = ?').get(String(body.token ?? '')) as { token: string; player: string; contract: string; day: string; started: number; used: number } | undefined;
        if (!run) { out = [400, { error: 'No such delivery', wallet: w }]; return; }
        if (run.player === player) { out = [400, { error: 'That was your own delivery', wallet: w }]; return; }
        if (!run.used) { out = [400, { error: 'Not delivered yet', wallet: w }]; return; }
        if (clock - run.started > 2 * 60 * 60 * 1000) { out = [400, { error: 'Too long ago', wallet: w }]; return; }
        if (bt.prepare('SELECT 1 FROM comet_escorts WHERE token = ? AND player = ?').get(run.token, player)) { out = [400, { error: 'Already paid', wallet: w }]; return; }
        const c = cometContract(run.contract, run.day);
        if (!c) { out = [400, { error: 'No such contract', wallet: w }]; return; }
        bt.prepare('INSERT INTO comet_escorts (token, player) VALUES (?, ?)').run(run.token, player);
        const paid = cometEscort(w, c, day);
        putCometWallet(player, paid.wallet);
        out = [200, { wallet: paid.wallet, credits: paid.credits, rep: paid.rep, limited: paid.limited }];
        return;
      }
      // Gran's story jobs: reputation once each
      if (COMET_STORY_OPS.includes(body.op)) {
        const res = cometStoryOp(w, { op: 'story', job: String(body.job ?? '') });
        if ('error' in res) { out = [400, { error: res.error, wallet: w }]; return; }
        putCometWallet(player, res.wallet);
        out = [200, { wallet: res.wallet }];
        return;
      }
      if (COMET_SHIP_OPS.includes(body.op)) {
        const res = cometShipOp(w, { op: body.op, ship: body.ship, slot: body.slot, stars: body.stars, levels: body.levels } as CometShipOp);
        if ('error' in res) { out = [400, { error: res.error, wallet: w }]; return; }
        putCometWallet(player, res.wallet);
        out = [200, { wallet: res.wallet }];
        return;
      }
      // The company: HQ upgrades, hiring pilots, sending them on trips and collecting their pay (the server's clock)
      if (COMET_COMPANY_OPS.includes(body.op)) {
        const res = cometCompanyOp(w, { op: body.op, part: body.part, pilot: body.pilot, ship: body.ship, to: body.to } as CometCompanyOp, clock, day);
        if ('error' in res) { out = [400, { error: res.error, wallet: w }]; return; }
        putCometWallet(player, res.wallet);
        out = [200, { wallet: res.wallet, paid: res.paid, limited: res.limited }];
        return;
      }
      out = [400, { error: 'Unknown action', wallet: w }];
    });
    // The server's clock, so pilots' trip timers count down right on every tablet
    if (out[1] && typeof out[1] === 'object') (out[1] as Record<string, unknown>).now = clock;
    return out;
  }

  // ---------------------------------------------------------------- Clickety Junction's Copper tin
  /** The changes a tablet has made, each counted once and checked by the game's own rules. The first call starts the tin from the child's save. */
  function clickety(body: any, clock = (o.clock ?? Date.now)()): [number, unknown] {
    const player = body?.player;
    if (typeof player !== 'string' || !TURBO_PLAYER.test(player)) return [400, { error: 'Bad player' }];
    const ops = Array.isArray(body.ops) ? body.ops.slice(0, CJ_MOST_OPS).filter(cjSentOp) : [];
    let out: [number, unknown] = [500, { error: 'Server error' }];
    tx(bt, () => {
      const row = bt.prepare('SELECT json FROM clickety WHERE player = ?').get(player) as { json: string } | undefined;
      let w = cjMend(row ? JSON.parse(row.json) : body.base);
      const refused: { nonce: string; error: string }[] = [];
      for (const { nonce, o: op } of ops) {
        if (bt.prepare('SELECT 1 FROM clickety_ops WHERE player = ? AND nonce = ?').get(player, nonce)) continue;
        bt.prepare('INSERT INTO clickety_ops (nonce, player, at) VALUES (?, ?, ?)').run(nonce, player, clock);
        const r = cjApply(w, op);
        if (r.ok) w = r.wallet; else refused.push({ nonce, error: r.error });
      }
      if (!row || ops.length) bt.prepare('INSERT INTO clickety (player, json, updated) VALUES (?, ?, ?) ON CONFLICT(player) DO UPDATE SET json = excluded.json, updated = excluded.updated').run(player, JSON.stringify(w), now());
      out = [200, { wallet: w, refused }];
    });
    return out;
  }

  // ---------------------------------------------------------------- routes
  async function route(req: IncomingMessage, url: URL): Promise<[number, unknown]> {
    const p = url.pathname.replace(/^.*?\/api\//, '/');
    const m = req.method ?? 'GET';
    const body = m === 'POST' ? await readJson(req) : null;
    if (m === 'GET' && (p === '/hh/ping' || p === '/bt/ping')) return [200, { ok: true, app: 'learn-and-play' }];
    if (m === 'POST' && p === '/hh/sync') return [200, hhSync(body ?? {})];
    if (m === 'POST' && p === '/bt/sync') return [200, btSync(body ?? {})];
    if (m === 'POST' && p === '/turbo') return turbo(body ?? {});
    if (m === 'POST' && p === '/comet') return comet(body ?? {});
    if (m === 'POST' && p === '/clickety') return clickety(body ?? {});
    if (m === 'GET' && p === '/hh/family/children') {
      return [200, (family()?.children ?? []).map((c) => ({ key: c.key, displayName: c.displayName, avatar: { animal: c.animal, colour: c.colour }, yearGroup: c.yearGroup, pid: c.pid }))];
    }
    if (m === 'GET' && (p === '/hh/tickets/active' || p === '/bt/tickets/active')) return [200, activeFor(url.searchParams.get('child') ?? '')];
    let t = p.match(/^\/hh\/tickets\/([\w-]+)\/(start|end)$/);
    if (m === 'POST' && t) {
      const ticket = tickets().find((x) => x.id === t![1]);
      if (!ticket) return [404, { error: 'No such ticket' }];
      if (t[2] === 'start') ticket.startedAt ??= now();
      else ticket.endedAt ??= now();
      ticket.updatedAt = now();
      saveTicket(ticket);
      return [200, activeFor(ticket.child)];
    }
    if (m === 'POST' && p === '/hh/audio') {
      const { key, mime, data } = (body ?? {}) as { key?: string; mime?: string; data?: string };
      if (typeof key !== 'string' || !AUDIO_KEY.test(key)) return [400, { error: 'Bad key' }];
      if (data === null || data === '') { hh.prepare('DELETE FROM audio WHERE key = ?').run(key); return [200, { ok: true }]; }
      if (typeof mime !== 'string' || !/^audio\/[\w.+-]+(;.*)?$/.test(mime) || typeof data !== 'string') return [400, { error: 'Bad recording' }];
      const bytes = Buffer.from(data, 'base64');
      if (!bytes.length || bytes.length > MAX_AUDIO) return [400, { error: 'Recording too long' }];
      hh.prepare('INSERT INTO audio (key, mime, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated = excluded.updated').run(key, mime.split(';')[0], bytes, now());
      return [200, { ok: true }];
    }
    if (m === 'GET' && p === '/hh/art') {
      const child = url.searchParams.get('child') ?? '';
      const rows = hh.prepare('SELECT id, page, updated, deleted FROM art WHERE child = ?').all(child) as { id: string; page: string; updated: string; deleted: number }[];
      return [200, rows.map((r) => ({ id: r.id, page: r.page, updated: r.updated, deleted: !!r.deleted }))];
    }
    if (m === 'POST' && p === '/hh/art') {
      const { id, child, page, updated, data } = (body ?? {}) as { id?: string; child?: string; page?: string; updated?: string; data?: string | null };
      if (![id, child, page].every((v) => typeof v === 'string' && ART_ID.test(v)) || typeof updated !== 'string' || updated.length > 40) return [400, { error: 'Bad picture' }];
      const have = hh.prepare('SELECT updated FROM art WHERE id = ?').get(id!) as { updated: string } | undefined;
      if (have && have.updated >= updated) return [200, { ok: true, kept: 'newer' }];
      if (data === null || data === undefined || data === '') {
        hh.prepare('INSERT INTO art (id, child, page, updated, deleted, data) VALUES (?, ?, ?, ?, 1, NULL) ON CONFLICT(id) DO UPDATE SET updated = excluded.updated, deleted = 1, data = NULL').run(id!, child!, page!, updated);
        return [200, { ok: true }];
      }
      if (typeof data !== 'string') return [400, { error: 'Bad picture' }];
      const bytes = Buffer.from(data, 'base64');
      if (!bytes.length || bytes.length > MAX_ART || !PNG_MAGIC.every((b, i) => bytes[i] === b)) return [400, { error: 'Bad picture' }];
      hh.prepare('INSERT INTO art (id, child, page, updated, deleted, data) VALUES (?, ?, ?, ?, 0, ?) ON CONFLICT(id) DO UPDATE SET page = excluded.page, updated = excluded.updated, deleted = 0, data = excluded.data').run(id!, child!, page!, updated, bytes);
      return [200, { ok: true }];
    }
    if (m === 'POST' && p === '/hh/tickets/grant') {
      const f = family();
      const { child, minutes, pin } = (body ?? {}) as { child?: string; minutes?: number; pin?: string };
      if (!f || !f.children.some((c) => c.key === child)) return [400, { error: 'Unknown child' }];
      if (f.pin && f.pin !== pin) return [403, { error: 'Grown-ups PIN needed' }];
      const mins = Math.max(5, Math.min(240, Math.round(Number(minutes) || 30)));
      const ticket: TicketLike & { reason: string } = { id: `ticket-${Math.random().toString(36).slice(2, 10)}`, child: child!, minutes: mins, reason: 'grant', earnedAt: now(), usedSeconds: 0, startedAt: null, endedAt: null, updatedAt: now() };
      saveTicket(ticket);
      return [200, ticket];
    }
    return [404, { error: 'Not found' }];
  }

  // ---------------------------------------------------------------- static files
  /** Zipped copies of text, script and model files, made once per file version. */
  const zipped = new Map<string, { tag: string; gz: Buffer }>();
  function serveFile(req: IncomingMessage, res: ServerResponse, url: URL) {
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = normalize(join(staticDir, rel));
    if (!file.startsWith(staticDir + sep) && file !== staticDir) return send(res, 403, 'Forbidden', 'text/plain');
    let target = file;
    try {
      if (statSync(target).isDirectory()) { res.writeHead(301, { location: `${url.pathname}/${url.search}` }); return res.end(); }
    } catch {
      return send(res, 404, 'Not found', 'text/plain');
    }
    const ext = extname(target);
    const st = statSync(target);
    const tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const headers: Record<string, string> = { 'content-type': TYPES[ext] ?? 'application/octet-stream', etag: tag };
    if (rel.includes('/assets/') && /-[\w-]{8,}\.\w+$/.test(rel)) headers['cache-control'] = 'public, max-age=31536000, immutable';
    else headers['cache-control'] = 'no-cache';
    // Unchanged since last time: the tablet keeps its copy (models and pages are not sent again)
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, headers); return res.end(); }
    const zip = ZIPPABLE.has(ext) && st.size > 1024 && st.size < 16e6 && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
    if (zip) {
      let z = zipped.get(target);
      if (!z || z.tag !== tag) { z = { tag, gz: gzipSync(readFileSync(target), { level: 6 }) }; zipped.set(target, z); }
      headers['content-encoding'] = 'gzip';
      headers.vary = 'accept-encoding';
      res.writeHead(200, headers);
      return res.end(req.method === 'HEAD' ? undefined : z.gz);
    }
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : readFileSync(target));
  }

  const server = createServer(async (req, res) => {
    res.setHeader('content-security-policy', cspFor(req.headers.host));
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'no-referrer');
    // The microphone is for the grown-ups' word recorder only (recordings stay on this server)
    res.setHeader('permissions-policy', 'camera=(), microphone=(self), geolocation=(), payment=()');
    try {
      const url = new URL(req.url ?? '/', 'http://home.local');
      // A word recording comes back as sound, not JSON
      const rec = url.pathname.match(/\/api\/hh\/audio\/(.+)$/);
      if (rec && req.method === 'GET') {
        const row = hh.prepare('SELECT mime, data FROM audio WHERE key = ?').get(decodeURIComponent(rec[1])) as { mime: string; data: Uint8Array } | undefined;
        if (!row) return send(res, 404, 'Not found', 'text/plain');
        res.writeHead(200, { 'content-type': row.mime, 'cache-control': 'no-cache' });
        return res.end(Buffer.from(row.data));
      }
      // The reading voice: is it there, and a spoken line as sound
      if (/\/api\/voice\/status$/.test(url.pathname) && req.method === 'GET') return send(res, 200, JSON.stringify({ ready: !!voice?.ready, voice: 'Emma' }), 'application/json', { 'cache-control': 'no-store' });
      if (/\/api\/voice$/.test(url.pathname) && req.method === 'GET') return await spoken(res, url);
      // A saved colouring picture comes back as a PNG
      const art = url.pathname.match(/\/api\/hh\/art\/([\w-]{1,60})$/);
      if (art && req.method === 'GET') {
        const row = hh.prepare('SELECT data FROM art WHERE id = ? AND deleted = 0').get(art[1]) as { data: Uint8Array } | undefined;
        if (!row?.data) return send(res, 404, 'Not found', 'text/plain');
        res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' });
        return res.end(Buffer.from(row.data));
      }
      if (url.pathname.includes('/api/')) {
        const [code, data] = await route(req, url);
        return send(res, code, JSON.stringify(data), 'application/json', { 'cache-control': 'no-store' });
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', 'text/plain');
      serveFile(req, res, url);
    } catch (e) {
      const bad = e instanceof BadRequest;
      if (!bad && !o.quiet) console.error(e);
      send(res, bad ? 400 : 500, JSON.stringify({ error: bad ? e.message : 'Server error' }), 'application/json');
    }
  });

  // ---------------------------------------------------------------- playing together
  const peers = new Map<string, TogetherPeer>();
  const roster = () => [...peers.values()].filter((p) => p.id).map((p) => ({ sid: p.sid, id: p.id, name: p.name, animal: p.animal, colour: p.colour, look: p.look, place: p.place }));
  const sendTo = (p: TogetherPeer, msg: unknown) => { if (!p.sock.destroyed) p.sock.write(wsFrame(1, Buffer.from(JSON.stringify(msg)))); };
  /** Family races: who has crossed the line in each race place, in order (the server counts the places, so no tablet's clock decides). */
  const finishes = new Map<string, string[]>();
  const tellRoster = () => {
    const list = roster();
    for (const p of peers.values()) sendTo(p, { t: 'roster', you: p.sid, list });
    for (const at of finishes.keys()) if (!list.some((p) => p.place === at)) finishes.delete(at);
  };
  const drop = (p: TogetherPeer) => { if (!peers.delete(p.sid)) return; try { p.sock.end(wsFrame(8)); } catch { /* gone */ } p.sock.destroy(); tellRoster(); };
  function heard(p: TogetherPeer, raw: Buffer) {
    let m: any; try { m = JSON.parse(raw.toString('utf8')); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      if (typeof m.id !== 'string' || !PEER_ID.test(m.id)) return;
      p.id = m.id;
      p.name = typeof m.name === 'string' ? m.name.replace(/[^\p{L}\p{N} '-]/gu, '').slice(0, 20).trim() || 'Player' : 'Player';
      p.animal = typeof m.animal === 'string' && /^[a-z]{1,12}$/.test(m.animal) ? m.animal : 'cat';
      p.colour = typeof m.colour === 'string' && /^#[0-9a-fA-F]{6}$/.test(m.colour) ? m.colour : '#4FC3F7';
      // The character's look: a short code of picked parts only (see core/look packLook)
      p.look = typeof m.look === 'string' && /^[a-z0-9:;.]{0,200}$/i.test(m.look) ? m.look : '';
      tellRoster();
    } else if (m.t === 'place') {
      const place = m.place === null ? null : typeof m.place === 'string' && PLACE.test(m.place) ? m.place : undefined;
      if (place === undefined || place === p.place) return;
      p.place = place;
      tellRoster();
    } else if (m.t === 'pos') {
      const t = Date.now();
      if (!p.id || !p.place || t - p.lastPos < 40) return;
      p.lastPos = t;
      const pos: Record<string, unknown> = { t: 'pos', sid: p.sid, x: num(m.x), y: num(m.y), z: num(m.z), h: num(m.h, 100), s: num(m.s, 1000) };
      // How far round a race track (metres), for the places on the screen
      if (typeof m.p === 'number') pos.p = num(m.p, 100_000);
      for (const q of peers.values()) if (q !== p && q.place === p.place) sendTo(q, pos);
    } else if (m.t === 'ev') {
      if (!p.id || !p.place || typeof m.k !== 'string' || !/^[a-z-]{1,20}$/.test(m.k)) return;
      const d = cleanEventData(m.d);
      if (!d) return;
      const ev = { t: 'ev', from: p.sid, k: m.k, d };
      // A family race: "go" starts a fresh finishing order; "fin" gets its place from the server, and the finisher hears it too
      if (m.k === 'go' && p.place.startsWith('turbo:race:')) finishes.set(p.place, []);
      if (m.k === 'fin' && p.place.startsWith('turbo:race:')) {
        // A computer driver run by this tablet finishes as "<tablet>#<number>"
        const who = typeof d.bot === 'number' && d.bot >= 0 && d.bot < 8 ? `${p.sid}#${d.bot}` : p.sid;
        const order = finishes.get(p.place) ?? [];
        if (!order.includes(who) && order.length < 16) order.push(who);
        finishes.set(p.place, order);
        d.place = order.indexOf(who) + 1;
        for (const q of peers.values()) if (q.place === p.place) sendTo(q, ev);
        return;
      }
      for (const q of peers.values()) if (q !== p && q.place === p.place && (!m.to || q.sid === m.to)) sendTo(q, ev);
    }
  }
  server.on('upgrade', (req: IncomingMessage, sock: Duplex) => {
    const url = new URL(req.url ?? '/', 'http://home.local');
    const key = req.headers['sec-websocket-key'];
    const origin = req.headers.origin;
    const sameHouse = !origin || (() => { try { return new URL(origin).host === req.headers.host; } catch { return false; } })();
    if (!/\/api\/together$/.test(url.pathname) || typeof key !== 'string' || req.headers['sec-websocket-version'] !== '13' || !sameHouse || peers.size >= MAX_PEERS) {
      sock.end('HTTP/1.1 400 Bad Request\r\nconnection: close\r\n\r\n');
      return;
    }
    const accept = createHash('sha1').update(key + WS_GUID).digest('base64');
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nupgrade: websocket\r\nconnection: Upgrade\r\nsec-websocket-accept: ${accept}\r\n\r\n`);
    const p: TogetherPeer = { sid: randomUUID().slice(0, 8), sock, buf: Buffer.alloc(0), id: null, name: 'Player', animal: 'cat', colour: '#4FC3F7', look: '', place: null, heard: Date.now(), lastPos: 0 };
    peers.set(p.sid, p);
    sock.on('data', (chunk: Buffer) => {
      p.heard = Date.now();
      const got = wsRead(Buffer.concat([p.buf, chunk]));
      if (!got || got.rest.length > MAX_FRAME + 16) return drop(p);
      p.buf = Buffer.from(got.rest);
      for (const f of got.frames) {
        if (f.op === 1) heard(p, f.data);
        else if (f.op === 8) return drop(p);
        else if (f.op === 9) sock.write(wsFrame(10, f.data));
        else if (f.op !== 10) return drop(p);
      }
    });
    sock.on('close', () => drop(p));
    sock.on('error', () => drop(p));
    sendTo(p, { t: 'roster', you: p.sid, list: roster() });
  });
  // Keep the line open, and let go of tablets that have gone quiet
  const beat = setInterval(() => {
    const t = Date.now();
    for (const p of [...peers.values()]) { if (t - p.heard > 60_000) drop(p); else if (!p.sock.destroyed) p.sock.write(wsFrame(9)); }
  }, 20_000);
  beat.unref();

  const port = o.port ?? Number(process.env.PORT ?? 8080);
  const host = o.host ?? process.env.HOST ?? '0.0.0.0';
  const ready = new Promise<number>((ok) => server.listen(port, host, () => {
    const a = server.address();
    const actual = typeof a === 'object' && a ? a.port : port;
    if (!o.quiet) console.log(`Learn & Play family server on http://${host}:${actual} (data in ${dataDir})`);
    ok(actual);
  }));
  return {
    server,
    ready,
    close: () => new Promise<void>((ok) => { voice?.close(); clearInterval(beat); for (const p of [...peers.values()]) drop(p); server.close(() => { hh.close(); bt.close(); ok(); }); }),
  };
}

class BadRequest extends Error {}

function send(res: ServerResponse, code: number, body: string, type: string, extra: Record<string, string> = {}) {
  res.writeHead(code, { 'content-type': type, ...extra });
  res.end(body);
}

const MAX_BODY = 8 * 1024 * 1024;
function readJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((ok, fail) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) { fail(new BadRequest('Too big')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return ok(null);
      try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { fail(new BadRequest('Bad JSON')); }
    });
    req.on('error', fail);
  });
}

// Started directly (not imported by a test)
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('server.ts')) {
  const s = startServer();
  const stop = () => { void s.close().then(() => process.exit(0)); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
