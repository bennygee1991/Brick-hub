/** One Tinkerbot as a sticker, drawn from the game's own models (used by scripts/bolt-pictures.mjs, not by the app). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { JOBS, jobHat } from '../src/games/platformer/jobs';
import { ALL_LEVELS } from '../src/games/platformer/levels';
import { robot, toolModel } from '../src/games/platformer/models';

export const BOT_IDS = ALL_LEVELS.flatMap((l) => l.tinkerbots.map((b) => b.id));
let r: THREE.WebGLRenderer | null = null;

export function sticker(id: string): string {
  const b = ALL_LEVELS.flatMap((l) => l.tinkerbots).find((x) => x.id === id)!, N = 512;
  if (!r) { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(N, N); r.toneMapping = THREE.NeutralToneMapping; }
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const sun = new THREE.DirectionalLight('#FFFFFF', 1.8); sun.position.set(2, 4, 5); scene.add(sun);
  const bot = robot(b.colour, 1);
  bot.group.rotation.y = 0.32;
  bot.head.add(jobHat(JOBS[id].hat, JOBS[id].hatColour));
  const tool = toolModel(b.tool); tool.position.set(0, -0.3, 0.08); bot.arms[1].add(tool);
  bot.arms[1].rotation.set(-1.2, 0, 0.35); bot.arms[0].rotation.z = -2.2;
  scene.add(bot.group);
  const box = new THREE.Box3().setFromObject(bot.group), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), k = Math.max(s.x, s.y) * 0.56;
  const cam = new THREE.OrthographicCamera(-k, k, k, -k, 0.1, 20);
  cam.position.set(c.x, c.y + 1.2, c.z + 8); cam.lookAt(c);
  r.render(scene, cam);
  const out = document.createElement('canvas'), M = 224; out.width = out.height = M;
  const x = out.getContext('2d')!, pad = 12, white = document.createElement('canvas');
  white.width = white.height = M;
  const w = white.getContext('2d')!;
  w.drawImage(r.domElement, pad, pad, M - pad * 2, M - pad * 2);
  w.globalCompositeOperation = 'source-in'; w.fillStyle = '#FFFFFF'; w.fillRect(0, 0, M, M);
  // A white edge all round, with a soft shadow, like a real sticker
  x.shadowColor = 'rgba(35, 50, 74, .35)'; x.shadowBlur = 3; x.shadowOffsetY = 1.5;
  const edge = document.createElement('canvas'); edge.width = edge.height = M;
  const e = edge.getContext('2d')!;
  for (let i = 0; i < 40; i++) e.drawImage(white, Math.cos((i / 40) * Math.PI * 2) * 7, Math.sin((i / 40) * Math.PI * 2) * 7);
  x.drawImage(edge, 0, 0); x.shadowColor = 'transparent';
  x.drawImage(r.domElement, pad, pad, M - pad * 2, M - pad * 2);
  return out.toDataURL('image/webp', 0.86).split(',')[1];
}
