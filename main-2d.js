const canvas = document.querySelector('#scene');
const ctx = canvas.getContext('2d');

const startScreen = document.querySelector('#start-screen');
const startButton = document.querySelector('#start-button');
const choiceScreen = document.querySelector('#choice-screen');
const stitchScreen = document.querySelector('#stitch-screen');
const stitchTitle = document.querySelector('#stitch-title');
const stitchSource = document.querySelector('#stitch-source');
const endingScreen = document.querySelector('#ending-screen');
const restartButton = document.querySelector('#restart-button');
const resumeButton = document.querySelector('#resume-button');
const loadingError = document.querySelector('#loading-error');
const loadingErrorText = document.querySelector('#loading-error-text');
const rendererBadge = document.querySelector('#renderer-badge');
const hudTop = document.querySelector('#hud-top');
const memoryHud = document.querySelector('#memory-hud');
const objective = document.querySelector('#objective');
const objectiveText = document.querySelector('#objective-text');
const crosshair = document.querySelector('#crosshair');
const listenHud = document.querySelector('#listen-hud');
const interaction = document.querySelector('#interaction');
const interactionTitle = document.querySelector('#interaction-title');
const interactionSubtitle = document.querySelector('#interaction-subtitle');
const caption = document.querySelector('#caption');
const captionSpeaker = document.querySelector('#caption-speaker');
const captionText = document.querySelector('#caption-text');
const endingKicker = document.querySelector('#ending-kicker');
const endingTitle = document.querySelector('#ending-title');
const endingCopy = document.querySelector('#ending-copy');
const finalLine = document.querySelector('#final-line');

const VIEW_W = 320;
const VIEW_H = 180;
const WORLD_SCALE = 5.5;
const PLAYER_RADIUS = 0.38;

startButton.disabled = true;
startButton.textContent = '大聖堂を読み込む…';

const palette = {
  sky: '#0b121b',
  fog: '#111b26',
  stone: '#313a46',
  stoneDark: '#1d252f',
  stonePale: '#7c8792',
  snow: '#dfeaf0',
  snowDeep: '#cbd8df',
  path: '#252d37',
  brass: '#8a7144',
  brassBright: '#d6b778',
  glassBlue: '#6e9db8',
  glassRed: '#744c55',
  candle: '#f0c985',
  memory: '#b9d9e9',
  wood: '#40352f',
  woodDark: '#352d29',
  player: '#c9dfeb',
  playerCloak: '#4a5a6a',
  playerHood: '#3a4856',
  ceramic: '#9ba6aa',
  rain: '#8aa9bb',
  void: null,
};

const COLUMN_POSITIONS = [];
for (let i = 0; i < 9; i += 1) {
  const z = 3.5 - i * 5.1;
  COLUMN_POSITIONS.push({ x: -7, z, r: 0.95 }, { x: 7, z, r: 0.95 });
}

const WALL_RECTS = [
  { x: -13.4, z: -17.5, w: 1.1, h: 50 },
  { x: 13.4, z: -17.5, w: 1.1, h: 50 },
  { x: 0, z: -41.5, w: 28, h: 1.2 },
  { x: -11, z: -8, w: 4.2, h: 3.2 },
  { x: 11, z: -14, w: 7.5, h: 7.5 },
];

const state = {
  ready: false,
  started: false,
  stitching: false,
  choosing: false,
  ended: false,
  memories: 0,
  nearest: null,
  keys: new Set(),
  facing: -Math.PI / 2,
  player: { x: 0, z: 9.4 },
  elapsed: 0,
  endingType: null,
  listening: false,
  listenLevel: 0,
  listenTarget: null,
  listenWind: { x: 0, z: 0 },
  snowTargetOpacity: 0.72,
  snowTargetSpeed: 1,
  fogDensity: 0.35,
  warmGlow: 0.22,
  endingTint: null,
  walkFrame: 0,
  isMoving: false,
  screenShake: 0,
  rainMode: false,
  showMinimap: true,
};

const memories = [
  {
    id: 'bell',
    title: '名のない鐘',
    shortTitle: '誰かを待つ鐘',
    prompt: '鐘の内側に残る名を聴く',
    position: { x: -11, z: -8 },
    speaker: '鐘楼守の残響',
    text: '「顔は思い出せない。それでも、この音を待っていた人がいた。」',
    frequency: 146.83,
    anchors: {
      name: { label: '名', title: 'アデル・ロア', text: '鐘の銘から最後の一字だけが残っている。' },
      bond: { label: '縁', title: '伴侶へ鳴らした鐘', text: '夕暮れごとに、帰り道へ音を置いていた。' },
      deed: { label: '行い', title: '吹雪の日の合図', text: '誰が待つか分からなくても、鐘は街道へ届いた。' },
    },
  },
  {
    id: 'table',
    title: '空席の誕生日',
    shortTitle: '四つの食器',
    prompt: '冷めない二つの杯に触れる',
    position: { x: 11, z: -14 },
    speaker: '食卓の残響',
    text: '「名前が消えても、毎年ここには四人分の温かさがあった。」',
    frequency: 174.61,
    anchors: {
      name: { label: '名', title: 'ニオとルネ', text: '誕生日皿の裏に、二つの名の頭文字が残る。' },
      bond: { label: '縁', title: '老夫婦の空席', text: '誰の席か忘れても、椅子だけは毎年温められた。' },
      deed: { label: '行い', title: '分けられた甘いパン', text: '余った祝いのパンは、街の子どもへ渡っていた。' },
    },
  },
  {
    id: 'choir',
    title: '四人目の合唱',
    shortTitle: '空白の第四声',
    prompt: '誰も立たない場所で呼吸する',
    position: { x: 0, z: -28.5 },
    speaker: '少年聖歌隊の残響',
    text: '「ぼくの名を残さなくてもいい。この旋律を、次の誰かへ。」',
    frequency: 220.0,
    anchors: {
      name: { label: '名', title: '第四声 イヴァン', text: '名簿の四行目だけが、薄い鉛筆跡で残っている。' },
      bond: { label: '縁', title: '空けられた立ち位置', text: '三人は誰のためか分からないまま、一歩分を空けて歌った。' },
      deed: { label: '行い', title: '渡された高い旋律', text: '声変わりの前に覚えた節が、次の子の呼吸へ移った。' },
    },
  },
];

const endingTexts = {
  preserve: {
    kicker: 'THE ETERNAL CATHEDRAL',
    title: '永遠の聖堂',
    copy: '三つの名は大聖堂へ刻まれ、二度と失われなくなった。\nその代わり、忘れ雪は降り続ける。未来のための余白は、まだ生まれない。',
    line: '忘れないことは、いつも救いなのだろうか。',
  },
  inherit: {
    kicker: 'THE OPEN VERSE',
    title: '雨のレクイエム',
    copy: '名は少しずつ薄れ、鐘の鳴らし方、杯を温める手つき、第四声の旋律だけが生者へ渡った。\n雪は雨へ変わる。誰も元には戻らない。それでも、町は次の朝を迎える。',
    line: '喪失は終わりではない。受け渡されたものが、歩みを続ける。',
  },
  release: {
    kicker: 'THE WHITE MORNING',
    title: '白い朝',
    copy: '三つの残響は、誰にも所有されない静けさへ帰った。\n大聖堂から声が消えたあと、人々は理由を知らないまま、互いの雪を払い始める。',
    line: '忘れたあとにも、優しさだけが残ることがある。',
  },
};

class RequiemAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.reverb = null;
    this.droneGain = null;
    this.listenGain = null;
    this.listenPanner = null;
    this.listenOscillators = [];
    this.voices = [];
  }

  async start() {
    if (this.context) {
      if (this.context.state === 'suspended') await this.context.resume();
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);

    this.reverb = this.context.createConvolver();
    this.reverb.buffer = this.#createImpulse(2.8, 2.1);
    const reverbGain = this.context.createGain();
    reverbGain.gain.value = 0.28;
    this.reverb.connect(reverbGain).connect(this.master);

    this.droneGain = this.context.createGain();
    this.droneGain.gain.value = 0.0001;
    this.droneGain.connect(this.master);
    this.droneGain.connect(this.reverb);

    for (const [frequency, detune] of [[73.42, -4], [110, 3]]) {
      const oscillator = this.context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = detune;
      oscillator.connect(this.droneGain);
      oscillator.start();
    }

    const now = this.context.currentTime;
    this.droneGain.gain.exponentialRampToValueAtTime(0.024, now + 3.5);
    this.#createListeningVoice();
  }

  #createImpulse(duration, decay) {
    const rate = this.context.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.context.createBuffer(2, length, rate);
    for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i += 1) {
        const envelope = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * envelope;
      }
    }
    return impulse;
  }

  #createListeningVoice() {
    this.listenGain = this.context.createGain();
    this.listenGain.gain.value = 0.0001;
    this.listenPanner = this.context.createStereoPanner?.() || null;

    if (this.listenPanner) {
      this.listenGain.connect(this.listenPanner);
      this.listenPanner.connect(this.master);
      this.listenPanner.connect(this.reverb);
    } else {
      this.listenGain.connect(this.master);
      this.listenGain.connect(this.reverb);
    }

    for (const partial of [1, 1.503]) {
      const oscillator = this.context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = 146.83 * partial;
      oscillator.connect(this.listenGain);
      oscillator.start();
      this.listenOscillators.push({ oscillator, partial });
    }
  }

  updateListening(target, strength = 0, pan = 0) {
    if (!this.context || !this.listenGain) return;
    const now = this.context.currentTime;
    const volume = target ? Math.max(0.0001, 0.028 * strength) : 0.0001;
    this.listenGain.gain.setTargetAtTime(volume, now, 0.08);
    if (this.listenPanner) this.listenPanner.pan.setTargetAtTime(pan, now, 0.08);
    const baseFrequency = target?.frequency || 110;
    this.listenOscillators.forEach(({ oscillator, partial }) => {
      oscillator.frequency.setTargetAtTime(baseFrequency * partial, now, 0.16);
    });
  }

  bell(frequency = 146.83, strength = 1) {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    const partials = [1, 2.01, 2.72, 4.1];
    const levels = [0.1, 0.04, 0.025, 0.012];
    partials.forEach((partial, index) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = index === 0 ? 'sine' : 'triangle';
      oscillator.frequency.value = frequency * partial;
      oscillator.detune.value = (Math.random() - 0.5) * 5;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(levels[index] * strength, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6 + index * 0.6);
      oscillator.connect(gain);
      gain.connect(this.master);
      gain.connect(this.reverb);
      oscillator.start(now);
      oscillator.stop(now + 5.8);
    });
  }

  addVoice(frequency) {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.018, now + 2.5);
    gain.connect(this.master);
    gain.connect(this.reverb);
    for (const offset of [-7, 7]) {
      const oscillator = this.context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = offset;
      oscillator.connect(gain);
      oscillator.start();
      this.voices.push({ oscillator, gain });
    }
  }

  ending(type) {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    const sequence = type === 'inherit'
      ? [146.83, 174.61, 220, 293.66]
      : type === 'preserve'
        ? [146.83, 138.59, 130.81, 123.47]
        : [220, 174.61, 146.83, 110];
    sequence.forEach((frequency, index) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      const start = now + index * 0.72;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.05, start + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 4.2);
      oscillator.connect(gain);
      gain.connect(this.master);
      gain.connect(this.reverb);
      oscillator.start(start);
      oscillator.stop(start + 4.5);
    });
  }
}

const audio = new RequiemAudio();
const interactables = [];
const snowflakes = [];
const raindrops = [];
const candleFlames = [];
const floatingMotes = [];
const echoPulses = [];
let captionTimer;
let lastFrame = 0;
let altarEntry = null;
let staticLayer = null;
let staticLayerDirty = true;

function parseSprite(rows, colorMap, anchorX, anchorY) {
  const pixels = [];
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const color = colorMap[char];
      if (color) pixels.push([x - anchorX, y - anchorY, color]);
    });
  });
  return pixels;
}

const SPRITE_COLORS = {
  K: palette.playerCloak,
  H: palette.playerHood,
  F: palette.player,
  B: palette.brassBright,
  W: palette.wood,
  D: palette.woodDark,
  G: palette.brass,
  g: palette.brassBright,
  S: palette.stonePale,
  s: palette.stone,
  C: palette.ceramic,
  c: palette.candle,
  l: '#fff2cc',
  M: palette.memory,
  A: palette.glassBlue,
  R: palette.glassRed,
};

const playerSprites = {
  down: parseSprite([
    '..KKK..',
    '.KKHKK.',
    '..FFF..',
    '.KKKKK.',
    '.K.K.K.',
    '..K.K..',
  ], SPRITE_COLORS, 3, 3),
  up: parseSprite([
    '..KKK..',
    '.KKHKK.',
    '..FFF..',
    '.KKKKK.',
    '..K.K..',
    '.K...K.',
  ], SPRITE_COLORS, 3, 3),
  side: parseSprite([
    '..KK...',
    '.KKHK..',
    '..FFF..',
    '.KKKK..',
    '.KKK...',
    '..K.K..',
  ], SPRITE_COLORS, 3, 3),
};

const bellSprite = parseSprite([
  '...WW...',
  '..WWWW..',
  '.WGGGGW.',
  '.WGGGGW.',
  '.WGGGGW.',
  '..WGGW..',
  '...gg...',
  '..WWWW..',
], SPRITE_COLORS, 4, 4);

const angelSprite = parseSprite([
  '..S..',
  '.SSS.',
  'SSSSS',
  'SSSSS',
  '.SSS.',
  '..B..',
], SPRITE_COLORS, 2, 3);

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function worldToScreen(x, z, camX, camZ) {
  return {
    x: (x - camX) * WORLD_SCALE + VIEW_W / 2,
    y: (z - camZ) * WORLD_SCALE + VIEW_H / 2,
  };
}

function wouldCollide(x, z, radius = PLAYER_RADIUS) {
  for (const column of COLUMN_POSITIONS) {
    if (Math.hypot(x - column.x, z - column.z) < column.r + radius) return true;
  }
  for (const wall of WALL_RECTS) {
    const halfW = wall.w / 2 + radius;
    const halfH = wall.h / 2 + radius;
    if (Math.abs(x - wall.x) < halfW && Math.abs(z - wall.z) < halfH) return true;
  }
  return false;
}

function movePlayer(dx, dz) {
  const nextX = clamp(state.player.x + dx, -17.8, 17.8);
  const nextZ = clamp(state.player.z + dz, -39.7, 10.8);
  if (!wouldCollide(nextX, state.player.z)) state.player.x = nextX;
  if (!wouldCollide(state.player.x, nextZ)) state.player.z = nextZ;
}

function facingToSprite() {
  const angle = ((state.facing % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (angle > Math.PI * 0.75 && angle < Math.PI * 1.25) return { sprite: playerSprites.up, flip: false };
  if (angle >= Math.PI * 1.25 || angle <= Math.PI * 0.25) return { sprite: playerSprites.side, flip: angle <= Math.PI * 0.25 || angle >= Math.PI * 1.75 };
  if (angle > Math.PI * 0.25 && angle < Math.PI * 0.75) return { sprite: playerSprites.down, flip: false };
  return { sprite: playerSprites.side, flip: true };
}

function showPanel(panel) {
  panel.classList.remove('hidden');
  requestAnimationFrame(() => panel.classList.add('active'));
}

function hidePanel(panel, delay = 900) {
  panel.classList.remove('active');
  window.setTimeout(() => panel.classList.add('hidden'), delay);
}

function showHud() {
  hudTop.classList.remove('hidden');
  memoryHud.classList.remove('hidden');
  objective.classList.remove('hidden');
  crosshair.classList.remove('hidden');
  listenHud.classList.remove('hidden');
}

function hideHud() {
  hudTop.classList.add('hidden');
  memoryHud.classList.add('hidden');
  objective.classList.add('hidden');
  crosshair.classList.add('hidden');
  listenHud.classList.add('hidden');
  interaction.classList.add('hidden');
  stopListening();
}

function showCaption(speaker, text, duration = 5600) {
  window.clearTimeout(captionTimer);
  captionSpeaker.textContent = speaker;
  captionText.textContent = text;
  caption.classList.remove('hidden');
  captionTimer = window.setTimeout(() => caption.classList.add('hidden'), duration);
}

function createSnow() {
  for (let i = 0; i < 160; i += 1) {
    snowflakes.push({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      speed: 0.35 + Math.random() * 0.9,
      drift: Math.random() * Math.PI * 2,
      size: Math.random() < 0.7 ? 1 : 2,
      opacity: 0.35 + Math.random() * 0.45,
    });
  }
}

function createRain() {
  for (let i = 0; i < 120; i += 1) {
    raindrops.push({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      speed: 2.4 + Math.random() * 2.2,
      len: 2 + Math.floor(Math.random() * 3),
      opacity: 0.25 + Math.random() * 0.35,
    });
  }
}

function createMotes() {
  for (let i = 0; i < 28; i += 1) {
    floatingMotes.push({
      x: (Math.random() - 0.5) * 28,
      z: -2 - Math.random() * 34,
      phase: Math.random() * Math.PI * 2,
      speed: 0.25 + Math.random() * 0.4,
    });
  }
}

function createMemoryMarker(memory) {
  const entry = {
    type: 'memory',
    memory,
    position: { ...memory.position },
    collected: false,
    pulse: Math.random() * Math.PI * 2,
  };
  interactables.push(entry);
  return entry;
}

function createAltarMarker() {
  altarEntry = {
    type: 'altar',
    title: '未完の祭壇',
    prompt: '三つの残響へ終止を与える',
    position: { x: 0, z: -35.7 },
    active: false,
    pulse: 0,
  };
  interactables.push(altarEntry);
  return altarEntry;
}

function buildWorld() {
  createSnow();
  createRain();
  createMotes();
  memories.forEach(createMemoryMarker);
  createAltarMarker();

  candleFlames.push(
    { x: -3.4, z: -37.1, phase: 0 },
    { x: 3.4, z: -37.1, phase: 1.2 },
    { x: -1.2, z: -37.3, phase: 2.1 },
    { x: 1.2, z: -37.3, phase: 0.7 },
    { x: 10.7, z: -14.1, phase: 0.4 },
    { x: 11.4, z: -13.9, phase: 1.8 },
    { x: -10.8, z: -7.5, phase: 0.9 },
  );
}

function setupCanvas() {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  ctx.imageSmoothingEnabled = false;
  staticLayer = document.createElement('canvas');
  staticLayer.width = VIEW_W;
  staticLayer.height = VIEW_H;
  staticLayerDirty = true;
}

function drawRect(x, y, w, h, color) {
  if (!color) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPixel(x, y, color) {
  if (!color) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function drawSprite(pixels, screenX, screenY, flipX = false, alpha = 1) {
  ctx.globalAlpha = alpha;
  pixels.forEach(([dx, dy, color]) => {
    drawPixel(screenX + (flipX ? -dx : dx), screenY + dy, color);
  });
  ctx.globalAlpha = 1;
}

function drawGlow(screenX, screenY, radius, color, alpha) {
  for (let r = radius; r >= 1; r -= 1) {
    ctx.globalAlpha = alpha * (1 - r / (radius + 1)) * 0.35;
    drawRect(screenX - r, screenY - r, r * 2 + 1, r * 2 + 1, color);
  }
  ctx.globalAlpha = 1;
}

function rebuildStaticLayer() {
  if (!staticLayer) return;
  const sctx = staticLayer.getContext('2d');
  sctx.imageSmoothingEnabled = false;
  sctx.clearRect(0, 0, VIEW_W, VIEW_H);

  const bg = state.endingTint || palette.fog;
  sctx.fillStyle = bg;
  sctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const camX = 0;
  const camZ = -14;

  for (let z = -42; z <= 12; z += 2.2) {
    for (let x = -22; x <= 22; x += 2.2) {
      const sx = worldToScreen(x, z, camX, camZ);
      if (sx.x < -10 || sx.x > VIEW_W + 10 || sx.y < -10 || sx.y > VIEW_H + 10) continue;
      const noise = (Math.abs(Math.floor(x * 7 + z * 13)) % 5) / 5;
      sctx.fillStyle = noise > 0.45 ? palette.snowDeep : palette.snow;
      sctx.fillRect(Math.round(sx.x - 1), Math.round(sx.y - 1), 3, 3);
    }
  }

  const drawStaticRect = (x1, z1, x2, z2, color) => {
    const p0 = worldToScreen(x1, z1, camX, camZ);
    const p1 = worldToScreen(x2, z2, camX, camZ);
    sctx.fillStyle = color;
    sctx.fillRect(Math.round(p0.x), Math.round(p0.y), Math.round(p1.x - p0.x), Math.round(p1.y - p0.y));
  };

  drawStaticRect(-3.25, -39, 3.25, 10, palette.path);

  for (let i = 0; i < 12; i += 1) {
    const z = 8 - i * 4.25;
    drawStaticRect(-2.8, z - 1.85, 2.8, z + 1.85, i % 2 ? palette.stoneDark : palette.path);
  }

  for (const side of [-13.4, 13.4]) {
    drawStaticRect(side - 0.55, -42, side + 0.55, 8, palette.stoneDark);
    const w0 = worldToScreen(side - 0.55, -42, camX, camZ);
    const w1 = worldToScreen(side + 0.55, -42, camX, camZ);
    sctx.fillStyle = palette.snow;
    sctx.fillRect(Math.round(w0.x), Math.round(w0.y - 2), Math.round(w1.x - w0.x), 2);
  }

  drawStaticRect(-14, -42, 14, -36, palette.stoneDark);

  for (let i = 0; i < 4; i += 1) {
    const z = -37.6 - i * 0.35;
    drawStaticRect(-6.5 + i * 0.55, z, 6.5 - i * 0.55, z + 0.32, palette.stoneDark);
  }

  drawStaticRect(-2.4, -37.8, 2.4, -36.4, palette.stone);

  staticLayerDirty = false;
}

function drawCathedralBase(camX, camZ) {
  if (staticLayerDirty) rebuildStaticLayer();

  const offsetX = (camX - 0) * WORLD_SCALE;
  const offsetY = (camZ - (-14)) * WORLD_SCALE;
  ctx.drawImage(staticLayer, Math.round(-offsetX), Math.round(-offsetY));

  for (let i = 0; i < 9; i += 1) {
    const z = 3.5 - i * 5.1;
    for (const x of [-7, 7]) {
      const c = worldToScreen(x, z, camX, camZ);
      drawRect(c.x - 2, c.y - 5, 4, 10, palette.stone);
      drawRect(c.x - 3, c.y - 6, 6, 2, palette.stonePale);
      drawRect(c.x - 3, c.y + 4, 6, 2, palette.stoneDark);
    }
    const archZ = z - 2.6;
    const left = worldToScreen(-3.5, archZ, camX, camZ);
    const right = worldToScreen(3.5, archZ, camX, camZ);
    const peak = worldToScreen(0, archZ - 5.2, camX, camZ);
    ctx.strokeStyle = palette.stone;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(peak.x, peak.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
  }

  for (const [x, color] of [[-10.2, palette.glassBlue], [-5.1, palette.glassBlue], [5.1, palette.glassRed], [10.2, palette.glassRed]]) {
    const w0 = worldToScreen(x - 1.15, -41, camX, camZ);
    const w1 = worldToScreen(x + 1.15, -34, camX, camZ);
    ctx.globalAlpha = 0.45 + state.warmGlow * 0.25;
    drawRect(w0.x, w0.y, w1.x - w0.x, w1.y - w0.y, color);
    ctx.globalAlpha = 1;
  }

  const rose = worldToScreen(0, -41.2, camX, camZ);
  ctx.globalAlpha = 0.55 + state.warmGlow * 0.4;
  for (let ring = 0; ring < 4; ring += 1) {
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2 + ring * 0.35 + state.elapsed * 0.05;
      const radius = 3 + ring * 2.5;
      const color = [palette.glassBlue, palette.glassRed, palette.brassBright, palette.glassBlue][(i + ring) % 4];
      drawPixel(rose.x + Math.cos(angle) * radius, rose.y + Math.sin(angle) * radius * 0.45, color);
    }
  }
  ctx.globalAlpha = 1;
}

function drawBellScene(camX, camZ) {
  const base = worldToScreen(-11, -8, camX, camZ);
  drawSprite(bellSprite, Math.round(base.x), Math.round(base.y), false);
  drawRect(base.x - 6, base.y + 2, 12, 2, palette.woodDark);
}

function drawTableScene(camX, camZ) {
  const center = worldToScreen(11, -14, camX, camZ);
  drawRect(center.x - 6, center.y - 1, 12, 2, palette.wood);
  drawRect(center.x - 1, center.y, 2, 5, palette.woodDark);
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = 11 + Math.cos(angle) * 3.2;
    const pz = -14 + Math.sin(angle) * 3.2;
    const p = worldToScreen(px, pz, camX, camZ);
    drawRect(p.x - 2, p.y - 1, 4, 2, palette.ceramic);
    drawPixel(p.x, p.y - 2, palette.candle);
    const chair = worldToScreen(11 + Math.cos(angle) * 5.8, -14 + Math.sin(angle) * 5.8, camX, camZ);
    drawRect(chair.x - 2, chair.y, 4, 2, palette.wood);
    drawRect(chair.x - 2, chair.y - 3, 4, 1, palette.woodDark);
  }
}

function drawChoirScene(camX, camZ) {
  for (const x of [-5.2, 5.2]) {
    for (let i = 0; i < 4; i += 1) {
      const z = -22 - i * 2.2;
      const p = worldToScreen(x, z, camX, camZ);
      drawRect(p.x - 5, p.y, 10, 2, palette.wood);
      drawRect(p.x - 5, p.y - 3, 10, 1, palette.woodDark);
    }
  }
  for (let i = 0; i < 4; i += 1) {
    const p = worldToScreen((i - 1.5) * 1.15, -28.5, camX, camZ);
    ctx.globalAlpha = i === 3 ? 0.75 : 0.28;
    drawRect(p.x - 2, p.y - 2, 4, 4, palette.memory);
    if (i === 3) drawPixel(p.x, p.y - 3, palette.brassBright);
    ctx.globalAlpha = 1;
  }
}

function drawAngel(camX, camZ) {
  const p = worldToScreen(0, -36.4, camX, camZ);
  drawSprite(angelSprite, Math.round(p.x), Math.round(p.y), false);
}

function drawCandles(camX, camZ) {
  candleFlames.forEach((candle) => {
    const p = worldToScreen(candle.x, candle.z, camX, camZ);
    const flicker = Math.sin(state.elapsed * (7.5 + candle.phase) + candle.phase) * 0.5 + 0.5;
    drawGlow(p.x, p.y - 2, 4 + flicker * 2, palette.candle, 0.5 + state.warmGlow);
    drawRect(p.x - 1, p.y - 2, 2, 3, palette.candle);
    drawPixel(p.x, p.y - 3, '#fff2cc');
  });
}

function drawMotes(camX, camZ) {
  floatingMotes.forEach((mote) => {
    const y = mote.z + Math.sin(state.elapsed * mote.speed + mote.phase) * 0.15;
    const p = worldToScreen(mote.x, y, camX, camZ);
    ctx.globalAlpha = 0.35;
    drawPixel(p.x, p.y, palette.memory);
    ctx.globalAlpha = 1;
  });
}

function drawInteractable(item, index, camX, camZ) {
  const available = item.type === 'memory' ? !item.collected : item.active;
  const pulse = 1 + Math.sin(state.elapsed * 2.2 + (item.pulse || index)) * 0.1;
  const p = worldToScreen(item.position.x, item.position.z, camX, camZ);
  const color = item.collected ? palette.brassBright : palette.memory;

  if (available) {
    const ringR = Math.round(5 * pulse);
    ctx.globalAlpha = 0.15 + Math.sin(state.elapsed * 3 + index) * 0.08;
    drawGlow(p.x, p.y, ringR, color, 0.8);
    ctx.globalAlpha = 1;
  }

  ctx.globalAlpha = available ? 0.85 : 0.2;
  const size = Math.round(2 * pulse);
  drawPixel(p.x, p.y - size - 1, color);
  drawPixel(p.x - size, p.y, color);
  drawPixel(p.x + size, p.y, color);
  drawPixel(p.x, p.y + size + 1, color);
  drawPixel(p.x, p.y, item.collected ? palette.brass : palette.memory);
  ctx.globalAlpha = 1;

  if (item.type === 'memory' && !item.collected) {
    drawPixel(p.x, p.y - 1, '#eef8fc');
  }
}

function drawPlayer(camX, camZ) {
  const p = worldToScreen(state.player.x, state.player.z, camX, camZ);
  const walkBob = state.isMoving ? Math.sin(state.walkFrame * Math.PI * 0.5) : 0;
  const px = Math.round(p.x);
  const py = Math.round(p.y + walkBob);
  const { sprite, flip } = facingToSprite();
  drawSprite(sprite, px, py, flip);

  if (state.isMoving) {
    const fx = Math.cos(state.facing);
    const fz = Math.sin(state.facing);
    drawPixel(px + Math.round(fx * 4), py + Math.round(fz * 4), palette.snowDeep);
  }
}

function drawListenGuide(camX, camZ) {
  if (state.listenLevel < 0.08 || !state.listenTarget) return;

  const from = worldToScreen(state.player.x, state.player.z, camX, camZ);
  const to = worldToScreen(state.listenTarget.position.x, state.listenTarget.position.z, camX, camZ);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 8) return;

  const steps = Math.min(14, Math.floor(dist / 10));
  ctx.globalAlpha = state.listenLevel * 0.35;
  for (let i = 1; i <= steps; i += 1) {
    const t = i / (steps + 1);
    const wave = Math.sin(state.elapsed * 6 + i) * 1.5;
    drawPixel(from.x + dx * t + wave, from.y + dy * t, palette.brassBright);
  }
  ctx.globalAlpha = 1;

  echoPulses.forEach((pulse) => {
    const pp = worldToScreen(pulse.x, pulse.z, camX, camZ);
    const r = pulse.r * WORLD_SCALE;
    ctx.globalAlpha = pulse.alpha * state.listenLevel;
    drawRect(pp.x - r, pp.y - r, r * 2, r * 2, null);
    ctx.strokeStyle = palette.memory;
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(pp.x - r), Math.round(pp.y - r), Math.round(r * 2), Math.round(r * 2));
    ctx.globalAlpha = 1;
  });
}

function drawMinimap() {
  const mapW = 52;
  const mapH = 34;
  const mx = VIEW_W - mapW - 6;
  const my = 6;
  const worldMinX = -18;
  const worldMaxX = 18;
  const worldMinZ = -42;
  const worldMaxZ = 10;

  drawRect(mx, my, mapW, mapH, 'rgba(5,9,14,0.72)');
  ctx.strokeStyle = 'rgba(228,236,246,0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + 0.5, my + 0.5, mapW - 1, mapH - 1);

  const toMap = (wx, wz) => ({
    x: mx + 3 + ((wx - worldMinX) / (worldMaxX - worldMinX)) * (mapW - 6),
    y: my + 3 + ((wz - worldMinZ) / (worldMaxZ - worldMinZ)) * (mapH - 6),
  });

  drawRect(mx + 22, my + 4, 8, mapH - 8, 'rgba(37,45,55,0.55)');

  interactables.forEach((item) => {
    const p = toMap(item.position.x, item.position.z);
    const available = item.type === 'memory' ? !item.collected : item.active;
    const color = item.collected ? palette.brassBright : available ? palette.memory : 'rgba(126,146,160,0.35)';
    drawRect(p.x, p.y, 2, 2, color);
  });

  const player = toMap(state.player.x, state.player.z);
  drawPixel(player.x, player.y, palette.brassBright);
  drawPixel(player.x + 1, player.y, palette.brassBright);
  drawPixel(player.x, player.y + 1, palette.brassBright);
}

function drawWeatherOverlay() {
  if (state.rainMode) {
    raindrops.forEach((drop) => {
      drop.y += drop.speed;
      drop.x += 0.35;
      if (drop.y > VIEW_H + 4) {
        drop.y = -drop.len;
        drop.x = Math.random() * VIEW_W;
      }
      ctx.globalAlpha = drop.opacity;
      drawRect(drop.x, drop.y, 1, drop.len, palette.rain);
    });
    ctx.globalAlpha = 1;
    return;
  }

  const opacity = state.snowTargetOpacity;
  snowflakes.forEach((flake, index) => {
    flake.y += flake.speed * state.snowTargetSpeed * 0.9;
    flake.x += Math.sin(state.elapsed * 0.34 + flake.drift + index) * 0.08 + state.listenWind.x * 18;
    flake.y += state.listenWind.z * 8;

    if (state.snowTargetSpeed >= 0 && flake.y > VIEW_H + 2) {
      flake.y = -2;
      flake.x = Math.random() * VIEW_W;
    } else if (state.snowTargetSpeed < 0 && flake.y < -2) {
      flake.y = VIEW_H + 2;
    }

    ctx.globalAlpha = flake.opacity * opacity;
    drawRect(flake.x, flake.y, flake.size, flake.size, palette.snow);
  });
  ctx.globalAlpha = 1;
}

function drawFog() {
  if (state.fogDensity <= 0.05) return;
  ctx.fillStyle = `rgba(17, 27, 38, ${state.fogDensity * 0.55})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function render() {
  const shakeX = state.screenShake ? (Math.random() - 0.5) * state.screenShake : 0;
  const shakeY = state.screenShake ? (Math.random() - 0.5) * state.screenShake : 0;
  const camX = state.player.x;
  const camZ = state.player.z;

  ctx.save();
  ctx.translate(Math.round(shakeX), Math.round(shakeY));

  drawCathedralBase(camX, camZ);

  const drawables = [
    { z: -36.4, draw: () => drawAngel(camX, camZ) },
    { z: -8, draw: () => drawBellScene(camX, camZ) },
    { z: -14, draw: () => drawTableScene(camX, camZ) },
    { z: -24, draw: () => drawChoirScene(camX, camZ) },
    ...interactables.map((item, index) => ({
      z: item.position.z,
      draw: () => drawInteractable(item, index, camX, camZ),
    })),
    { z: state.player.z, draw: () => drawPlayer(camX, camZ) },
    { z: 999, draw: () => drawCandles(camX, camZ) },
    { z: 1000, draw: () => drawMotes(camX, camZ) },
  ];

  drawables.sort((a, b) => a.z - b.z);
  drawables.forEach(({ draw }) => draw());

  drawListenGuide(camX, camZ);
  drawWeatherOverlay();
  drawFog();

  if (state.started && !state.choosing && !state.stitching && !state.ended && state.showMinimap) {
    drawMinimap();
  }

  ctx.restore();

  if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - 0.35);
}

function updateMemoryHud(memory, anchor) {
  const slot = document.querySelector(`.memory-slot[data-slot="${state.memories - 1}"]`);
  if (!slot) return;
  slot.classList.add('filled');
  slot.dataset.anchor = anchor?.key || '';
  slot.querySelector('span').textContent = anchor?.label || slot.querySelector('span').textContent;
  slot.querySelector('b').textContent = anchor ? `${anchor.title}` : memory.shortTitle;
}

function activateAltar() {
  if (!altarEntry) return;
  altarEntry.active = true;
  objectiveText.textContent = '祭壇へ進み、三つの残響に終止を与える';
  window.setTimeout(() => {
    showCaption('大聖堂', '三つの声が揃った。ここで残すものを、あなたが決める。', 4800);
    audio.bell(110, 0.9);
  }, 1700);
}

function collectMemory(entry, anchor) {
  if (entry.collected || state.ended) return;
  entry.collected = true;
  entry.chosenAnchor = anchor;
  state.memories += 1;
  state.screenShake = 3;
  updateMemoryHud(entry.memory, anchor);
  audio.bell(entry.memory.frequency, 0.9);
  audio.addVoice(entry.memory.frequency);
  showCaption(anchor ? `${entry.memory.title} — ${anchor.label}` : entry.memory.speaker, anchor?.caption || entry.memory.text);

  const remaining = memories.length - state.memories;
  objectiveText.textContent = remaining > 0
    ? `残る残響を見つける — あと${remaining}つ`
    : '三つの残響が揃った';

  if (state.memories === memories.length) activateAltar();
}

function openStitch(entry) {
  if (state.stitching || state.choosing || state.ended || entry.collected) return;
  state.stitching = true;
  document.exitPointerLock?.();
  stopListening();
  interaction.classList.add('hidden');
  caption.classList.add('hidden');
  resumeButton.classList.add('hidden');
  stitchTitle.textContent = entry.memory.title;
  stitchSource.textContent = '名・縁・行いのどれを、この残響の最後の記憶として無名譜へ載せるか。';

  document.querySelectorAll('#stitch-grid [data-anchor]').forEach((button) => {
    const key = button.dataset.anchor;
    const fragment = entry.memory.anchors[key];
    button.dataset.memoryId = entry.memory.id;
    button.querySelector('span').textContent = fragment.label;
    button.querySelector('b').textContent = fragment.title;
    button.querySelector('small').textContent = fragment.text;
  });

  showPanel(stitchScreen);
  audio.bell(entry.memory.frequency * 0.5, 0.6);
  window.setTimeout(() => document.querySelector('#stitch-grid [data-anchor]')?.focus(), 180);
}

function chooseAnchor(button) {
  if (!state.stitching || state.ended) return;
  const entry = interactables.find((item) => item.type === 'memory' && item.memory.id === button.dataset.memoryId);
  if (!entry || entry.collected) return;

  const key = button.dataset.anchor;
  const fragment = entry.memory.anchors[key];
  const anchor = {
    key,
    label: fragment.label,
    title: fragment.title,
    caption: `「${fragment.text}」`,
  };

  state.stitching = false;
  hidePanel(stitchScreen, 520);
  showHud();
  collectMemory(entry, anchor);
  window.setTimeout(requestPointerLock, 120);
}

function openChoice() {
  if (state.choosing || state.ended) return;
  state.choosing = true;
  document.exitPointerLock?.();
  hideHud();
  caption.classList.add('hidden');
  resumeButton.classList.add('hidden');
  showPanel(choiceScreen);
  audio.bell(98, 1.1);
}

function chooseEnding(type) {
  if (!endingTexts[type] || state.ended) return;
  state.ended = true;
  state.choosing = false;
  state.endingType = type;
  document.body.classList.add(`ending-${type}`);
  hidePanel(choiceScreen, 700);
  audio.ending(type);
  staticLayerDirty = true;

  if (type === 'inherit') {
    state.snowTargetOpacity = 0.12;
    state.snowTargetSpeed = 0.18;
    state.fogDensity = 0.12;
    state.warmGlow = 0.85;
    state.endingTint = '#1a2430';
    state.rainMode = true;
  } else if (type === 'preserve') {
    state.snowTargetOpacity = 0.98;
    state.snowTargetSpeed = 1.75;
    state.fogDensity = 0.52;
    state.warmGlow = 0.08;
    state.endingTint = '#0a1018';
    state.rainMode = false;
  } else {
    state.snowTargetOpacity = 0.02;
    state.snowTargetSpeed = -0.34;
    state.fogDensity = 0.08;
    state.warmGlow = 0.35;
    state.endingTint = '#cbd7de';
    state.rainMode = false;
  }

  const text = endingTexts[type];
  window.setTimeout(() => {
    endingKicker.textContent = text.kicker;
    endingTitle.textContent = text.title;
    endingCopy.textContent = text.copy;
    finalLine.textContent = text.line;
    showPanel(endingScreen);
  }, 2100);
}

function updateNearestInteractable() {
  if (!state.started || state.stitching || state.choosing || state.ended || document.pointerLockElement !== canvas) {
    state.nearest = null;
    interaction.classList.add('hidden');
    return;
  }

  let nearest = null;
  let nearestDistance = Infinity;
  for (const item of interactables) {
    const available = item.type === 'memory' ? !item.collected : item.active;
    if (!available) continue;
    const dx = state.player.x - item.position.x;
    const dz = state.player.z - item.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 3.25 && distance < nearestDistance) {
      nearest = item;
      nearestDistance = distance;
    }
  }

  state.nearest = nearest;
  if (!nearest) {
    interaction.classList.add('hidden');
    return;
  }

  interactionTitle.textContent = nearest.type === 'memory' ? nearest.memory.title : nearest.title;
  interactionSubtitle.textContent = nearest.type === 'memory' ? nearest.memory.prompt : nearest.prompt;
  interaction.classList.remove('hidden');
}

function interact() {
  if (!state.nearest) return;
  if (state.nearest.type === 'memory') openStitch(state.nearest);
  else if (state.nearest.type === 'altar') openChoice();
}

function getListeningTarget() {
  const available = interactables.filter((item) => {
    if (item.type === 'memory') return !item.collected;
    return item.active;
  });
  if (available.length === 0) return null;

  return available.reduce((closest, item) => {
    const closestDistance = Math.hypot(state.player.x - closest.position.x, state.player.z - closest.position.z);
    const itemDistance = Math.hypot(state.player.x - item.position.x, state.player.z - item.position.z);
    return itemDistance < closestDistance ? item : closest;
  }, available[0]);
}

function stopListening() {
  state.listening = false;
  state.listenLevel = 0;
  state.listenTarget = null;
  state.listenWind = { x: 0, z: 0 };
  document.body.classList.remove('listening');
  listenHud.classList.remove('active');
  audio.updateListening(null);
}

function updateListening(delta) {
  const canListen = state.started && !state.stitching && !state.choosing && !state.ended && document.pointerLockElement === canvas;
  const active = canListen && state.keys.has('KeyQ');
  state.listening = active;
  state.listenLevel = lerp(state.listenLevel, active ? 1 : 0, Math.min(1, delta * 4.6));

  if (state.listenLevel < 0.015) {
    stopListening();
    return;
  }

  const target = getListeningTarget();
  state.listenTarget = target;
  document.body.classList.add('listening');
  listenHud.classList.add('active');

  if (!target) {
    state.listenWind = { x: 0, z: 0 };
    listenHud.style.setProperty('--listen-pan', '0');
    listenHud.style.setProperty('--listen-power', `${state.listenLevel * 0.18}`);
    audio.updateListening(null);
    return;
  }

  if (Math.random() < delta * 2.5) {
    echoPulses.push({
      x: target.position.x,
      z: target.position.z,
      r: 0.4,
      alpha: 0.5,
    });
  }
  for (let i = echoPulses.length - 1; i >= 0; i -= 1) {
    echoPulses[i].r += delta * 2.8;
    echoPulses[i].alpha -= delta * 0.55;
    if (echoPulses[i].alpha <= 0) echoPulses.splice(i, 1);
  }

  const dx = target.position.x - state.player.x;
  const dz = target.position.z - state.player.z;
  const distance = Math.hypot(dx, dz);
  const rightX = Math.cos(state.facing + Math.PI / 2);
  const rightZ = Math.sin(state.facing + Math.PI / 2);
  const forwardX = Math.cos(state.facing);
  const forwardZ = Math.sin(state.facing);
  const side = dx * rightX + dz * rightZ;
  const forward = dx * forwardX + dz * forwardZ;
  const pan = clamp(side / Math.max(distance, 0.001), -1, 1);
  const forwardFactor = clamp((forward / Math.max(distance, 0.001) + 1) * 0.5, 0.22, 1);
  const distanceFactor = clamp(1 - distance / 38, 0.18, 1);
  const strength = state.listenLevel * distanceFactor * forwardFactor;

  const len = Math.max(distance, 0.001);
  state.listenWind = { x: (dx / len) * 0.58 * state.listenLevel * distanceFactor, z: (dz / len) * 0.58 * state.listenLevel * distanceFactor };
  listenHud.style.setProperty('--listen-pan', pan.toFixed(3));
  listenHud.style.setProperty('--listen-power', strength.toFixed(3));
  audio.updateListening(target.memory || target, strength, pan);
}

function updatePlayer(delta) {
  if (document.pointerLockElement !== canvas || state.stitching || state.choosing || state.ended) {
    state.isMoving = false;
    return;
  }

  const forward = Number(state.keys.has('KeyW')) - Number(state.keys.has('KeyS'));
  const strafe = Number(state.keys.has('KeyD')) - Number(state.keys.has('KeyA'));
  if (forward === 0 && strafe === 0) {
    state.isMoving = false;
    return;
  }

  state.isMoving = true;
  state.walkFrame = (state.walkFrame + delta * 9) % 4;

  const length = Math.hypot(forward, strafe) || 1;
  const speed = state.keys.has('ShiftLeft') ? 6.7 : 4.45;
  const normalizedForward = forward / length;
  const normalizedStrafe = strafe / length;
  const sin = Math.sin(state.facing);
  const cos = Math.cos(state.facing);

  movePlayer(
    (normalizedStrafe * cos + normalizedForward * -sin) * speed * delta,
    (normalizedStrafe * -sin + normalizedForward * -cos) * speed * delta,
  );
}

function animate(now) {
  if (!state.ready) return;
  const delta = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  state.elapsed += delta;

  updateListening(delta);
  updatePlayer(delta);
  updateNearestInteractable();
  render();

  requestAnimationFrame(animate);
}

function requestPointerLock() {
  if (!state.started || state.choosing || state.ended) return;
  canvas.requestPointerLock?.();
}

function handlePointerLockChange() {
  const locked = document.pointerLockElement === canvas;
  if (!state.started || state.choosing || state.ended) {
    resumeButton.classList.add('hidden');
    return;
  }
  resumeButton.classList.toggle('hidden', locked);
  crosshair.classList.toggle('hidden', !locked);
  if (!locked) interaction.classList.add('hidden');
}

startButton.addEventListener('click', () => {
  if (!state.ready) return;
  audio.start().catch((error) => console.warn('Audio could not start.', error));
  state.started = true;
  hidePanel(startScreen);
  showHud();
  objectiveText.textContent = '大聖堂に残る三つの残響を見つける';
  requestPointerLock();
  window.setTimeout(() => {
    showCaption('弔唱師の記録', '忘れ雪は、誰にも呼ばれなくなった記憶から降る。三つの残響を見つけ、祭壇へ運べ。', 5600);
    audio.bell(110, 0.6);
  }, 900);
});

resumeButton.addEventListener('click', requestPointerLock);
canvas.addEventListener('click', () => {
  if (state.started && !state.choosing && !state.ended && document.pointerLockElement !== canvas) requestPointerLock();
});

document.addEventListener('pointerlockchange', handlePointerLockChange);
document.addEventListener('mousemove', (event) => {
  if (document.pointerLockElement !== canvas || state.choosing || state.ended) return;
  state.facing += event.movementX * 0.004;
});

document.addEventListener('keydown', (event) => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'KeyQ'].includes(event.code)) {
    state.keys.add(event.code);
    if (event.code === 'KeyQ') event.preventDefault();
  }
  if (event.code === 'KeyE' && !event.repeat) interact();
  if (event.code === 'KeyM' && !event.repeat) state.showMinimap = !state.showMinimap;
});

document.addEventListener('keyup', (event) => {
  state.keys.delete(event.code);
  if (event.code === 'KeyQ') stopListening();
});

window.addEventListener('blur', () => {
  state.keys.clear();
  stopListening();
});

window.addEventListener('resize', () => {
  setupCanvas();
});

document.querySelectorAll('[data-ending]').forEach((button) => {
  button.addEventListener('click', () => chooseEnding(button.dataset.ending));
});
document.querySelectorAll('#stitch-grid [data-anchor]').forEach((button) => {
  button.addEventListener('click', () => chooseAnchor(button));
});

restartButton.addEventListener('click', () => window.location.reload());

function boot() {
  try {
    setupCanvas();
    buildWorld();
    rebuildStaticLayer();
    rendererBadge.textContent = '2D PIXEL / CANVAS';
    rendererBadge.style.color = '#b9d9e9';
    state.ready = true;
    startButton.disabled = false;
    startButton.textContent = '祈りを始める';
    lastFrame = performance.now();
    requestAnimationFrame(animate);
    setupCaptureMode();
  } catch (error) {
    console.error(error);
    startScreen.classList.add('hidden');
    loadingErrorText.textContent = `${error.message || error}。Canvas 2Dが利用できるブラウザで開いてください。`;
    showPanel(loadingError);
  }
}

function setupCaptureMode() {
  if (new URLSearchParams(window.location.search).get('capture') !== '1') return;

  state.started = true;
  state.player.x = 0;
  state.player.z = -7.5;
  state.facing = -Math.PI / 2;
  state.elapsed = 12.4;
  hidePanel(startScreen);
  showHud();
  objectiveText.textContent = '大聖堂に残る三つの残響を見つける';
  crosshair.classList.remove('hidden');
  render();
  window.__REQUIEM_2D_CAPTURE_READY__ = true;
}

boot();
