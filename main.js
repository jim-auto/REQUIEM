import * as THREE from './vendor/three.webgpu.js';

const canvas = document.querySelector('#scene');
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

startButton.disabled = true;
startButton.textContent = '大聖堂を読み込む…';

const state = {
  ready: false,
  started: false,
  stitching: false,
  choosing: false,
  ended: false,
  memories: 0,
  nearest: null,
  keys: new Set(),
  yaw: 0,
  pitch: -0.035,
  elapsed: 0,
  endingType: null,
  listening: false,
  listenLevel: 0,
  listenTarget: null,
  listenWind: new THREE.Vector3(),
  snowTargetOpacity: 0.72,
  snowTargetSpeed: 1,
};

const palette = {
  sky: 0x0b121b,
  fog: 0x111b26,
  stone: 0x313a46,
  stoneDark: 0x1d252f,
  stonePale: 0x7c8792,
  snow: 0xdfeaf0,
  path: 0x252d37,
  brass: 0x8a7144,
  brassBright: 0xd6b778,
  glassBlue: 0x6e9db8,
  glassRed: 0x744c55,
  candle: 0xf0c985,
  memory: 0xb9d9e9,
};

let renderer;
let scene;
let camera;
let player;
let pitchPivot;
let timer;
let snow;
let snowPositions;
let snowMaterial;
let roseWindow;
let warmWorldLight;
let coldWorldLight;
let altarLight;
let audio;
let captionTimer;
let currentBob = 0;

const interactables = [];
const candleFlames = [];
const floatingMotes = [];

const memories = [
  {
    id: 'bell',
    title: '名のない鐘',
    shortTitle: '誰かを待つ鐘',
    prompt: '鐘の内側に残る名を聴く',
    position: new THREE.Vector3(-11, 1.25, -8),
    speaker: '鐘楼守の残響',
    text: '「顔は思い出せない。それでも、この音を待っていた人がいた。」',
    frequency: 146.83,
    anchors: {
      name: {
        label: '名',
        title: 'アデル・ロア',
        text: '鐘の銘から最後の一字だけが残っている。',
      },
      bond: {
        label: '縁',
        title: '伴侶へ鳴らした鐘',
        text: '夕暮れごとに、帰り道へ音を置いていた。',
      },
      deed: {
        label: '行い',
        title: '吹雪の日の合図',
        text: '誰が待つか分からなくても、鐘は街道へ届いた。',
      },
    },
  },
  {
    id: 'table',
    title: '空席の誕生日',
    shortTitle: '四つの食器',
    prompt: '冷めない二つの杯に触れる',
    position: new THREE.Vector3(11, 1.05, -14),
    speaker: '食卓の残響',
    text: '「名前が消えても、毎年ここには四人分の温かさがあった。」',
    frequency: 174.61,
    anchors: {
      name: {
        label: '名',
        title: 'ニオとルネ',
        text: '誕生日皿の裏に、二つの名の頭文字が残る。',
      },
      bond: {
        label: '縁',
        title: '老夫婦の空席',
        text: '誰の席か忘れても、椅子だけは毎年温められた。',
      },
      deed: {
        label: '行い',
        title: '分けられた甘いパン',
        text: '余った祝いのパンは、街の子どもへ渡っていた。',
      },
    },
  },
  {
    id: 'choir',
    title: '四人目の合唱',
    shortTitle: '空白の第四声',
    prompt: '誰も立たない場所で呼吸する',
    position: new THREE.Vector3(0, 1.45, -28.5),
    speaker: '少年聖歌隊の残響',
    text: '「ぼくの名を残さなくてもいい。この旋律を、次の誰かへ。」',
    frequency: 220.0,
    anchors: {
      name: {
        label: '名',
        title: '第四声 イヴァン',
        text: '名簿の四行目だけが、薄い鉛筆跡で残っている。',
      },
      bond: {
        label: '縁',
        title: '空けられた立ち位置',
        text: '三人は誰のためか分からないまま、一歩分を空けて歌った。',
      },
      deed: {
        label: '行い',
        title: '渡された高い旋律',
        text: '声変わりの前に覚えた節が、次の子の呼吸へ移った。',
      },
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

    const destination = this.listenPanner || this.listenGain;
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

audio = new RequiemAudio();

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

function createStainedGlassTexture() {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 512;
  textureCanvas.height = 512;
  const context = textureCanvas.getContext('2d');
  const center = 256;

  context.fillStyle = '#101923';
  context.fillRect(0, 0, 512, 512);

  const segments = 16;
  const colors = ['#5f8da8', '#744a54', '#9f8358', '#3e657d'];
  for (let ring = 0; ring < 4; ring += 1) {
    const inner = ring * 56 + 20;
    const outer = inner + 48;
    for (let segment = 0; segment < segments; segment += 1) {
      const start = (segment / segments) * Math.PI * 2 + ring * 0.12;
      const end = ((segment + 1) / segments) * Math.PI * 2 + ring * 0.12;
      context.beginPath();
      context.arc(center, center, outer, start, end);
      context.arc(center, center, inner, end, start, true);
      context.closePath();
      context.fillStyle = colors[(segment + ring) % colors.length];
      context.globalAlpha = 0.58 + (segment % 3) * 0.08;
      context.fill();
      context.globalAlpha = 1;
      context.strokeStyle = '#101216';
      context.lineWidth = 8;
      context.stroke();
    }
  }

  context.beginPath();
  context.arc(center, center, 28, 0, Math.PI * 2);
  context.fillStyle = '#d8bd7c';
  context.fill();
  context.strokeStyle = '#17191d';
  context.lineWidth = 10;
  context.stroke();

  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createPointedArch(z, material) {
  const group = new THREE.Group();
  const length = Math.sqrt(7 * 7 + 5.2 * 5.2);
  const angle = Math.atan2(5.2, 7);
  const beamGeometry = new THREE.BoxGeometry(length, 0.46, 0.72);

  const left = new THREE.Mesh(beamGeometry, material);
  left.position.set(-3.5, 8.6, z);
  left.rotation.z = angle;

  const right = new THREE.Mesh(beamGeometry, material);
  right.position.set(3.5, 8.6, z);
  right.rotation.z = -angle;

  group.add(left, right);
  scene.add(group);
}

function createCandle(x, z, height = 0.55) {
  const group = new THREE.Group();
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.07, height, 8),
    new THREE.MeshStandardMaterial({ color: 0xd7d0bb, roughness: 0.9 })
  );
  wax.position.y = height / 2;

  const flameMaterial = new THREE.MeshBasicMaterial({ color: palette.candle });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), flameMaterial);
  flame.scale.set(0.8, 1.7, 0.8);
  flame.position.y = height + 0.11;
  flame.userData.baseY = flame.position.y;
  candleFlames.push(flame);

  group.add(wax, flame);
  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

function createBell() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2f28, roughness: 0.9 });
  const brass = new THREE.MeshStandardMaterial({
    color: palette.brass,
    roughness: 0.38,
    metalness: 0.75,
    emissive: 0x1b1308,
    emissiveIntensity: 0.25,
  });

  const posts = [-1.5, 1.5].map((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.5, 0.42), wood);
    post.position.set(x, 2.25, 0);
    return post;
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.45, 0.5), wood);
  beam.position.y = 4.25;

  const profile = [
    new THREE.Vector2(0.22, -1.35),
    new THREE.Vector2(0.82, -1.28),
    new THREE.Vector2(0.95, -1.08),
    new THREE.Vector2(0.72, -0.75),
    new THREE.Vector2(0.62, 0.15),
    new THREE.Vector2(0.38, 0.92),
    new THREE.Vector2(0.2, 1.08),
  ];
  const bell = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), brass);
  bell.position.y = 2.75;
  bell.scale.setScalar(0.82);

  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), brass);
  clapper.position.y = 1.55;

  group.add(...posts, beam, bell, clapper);
  group.position.set(-11, 0, -8);
  scene.add(group);
  return { group, bell, brass };
}

function createTableScene() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x40352f, roughness: 0.9 });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0x9ba6aa, roughness: 0.74 });
  const table = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 0.22, 20), wood);
  table.position.y = 1.15;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 1.15, 10), wood);
  stem.position.y = 0.575;
  group.add(table, stem);

  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.035, 18), ceramic);
    plate.position.set(Math.cos(angle) * 1.2, 1.29, Math.sin(angle) * 1.2);
    group.add(plate);

    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.75), wood);
    seat.position.y = 0.7;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.25, 0.12), wood);
    back.position.set(0, 1.15, -0.34);
    chair.add(seat, back);
    chair.position.set(Math.cos(angle) * 3.05, 0, Math.sin(angle) * 3.05);
    chair.rotation.y = -angle + Math.PI / 2;
    group.add(chair);
  }

  const candlePositions = [[-0.35, 0.15], [0.38, -0.1], [0.05, 0.45], [-0.12, -0.45]];
  candlePositions.forEach(([x, z], index) => {
    const candle = createCandle(11 + x, -14 + z, 0.36 + index * 0.05);
    candle.position.y = 1.28;
  });

  group.position.set(11, 0, -14);
  scene.add(group);

  const tableLight = new THREE.PointLight(palette.candle, 7.5, 9, 2);
  tableLight.position.set(11, 3.0, -14);
  scene.add(tableLight);
  return { group, tableLight };
}

function createAngel() {
  const group = new THREE.Group();
  const angelMaterial = new THREE.MeshStandardMaterial({
    color: 0x78828d,
    roughness: 0.95,
    metalness: 0.02,
    emissive: 0x0d1218,
    emissiveIntensity: 0.15,
    side: THREE.DoubleSide,
  });

  const robe = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.6, 10), angelMaterial);
  robe.position.y = 1.8;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 1.65, 10), angelMaterial);
  torso.position.y = 3.65;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.47, 16, 12), angelMaterial);
  head.position.y = 4.85;
  head.scale.y = 1.08;

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.8, 0.8, 1.45, 2.8, 2.4, 3.2);
  wingShape.bezierCurveTo(2.0, 1.9, 2.55, 1.05, 3.25, 0.25);
  wingShape.bezierCurveTo(2.0, 0.58, 1.45, -0.15, 0, 0);
  const wingGeometry = new THREE.ShapeGeometry(wingShape, 20);

  const leftWing = new THREE.Mesh(wingGeometry, angelMaterial);
  leftWing.position.set(-0.35, 3.65, 0.22);
  leftWing.rotation.z = 0.2;
  leftWing.scale.set(-1.15, 1.15, 1);

  const rightWing = new THREE.Mesh(wingGeometry, angelMaterial);
  rightWing.position.set(0.35, 3.65, 0.22);
  rightWing.rotation.z = -0.2;
  rightWing.scale.set(1.15, 1.15, 1);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.045, 8, 48),
    new THREE.MeshBasicMaterial({ color: palette.brassBright, transparent: true, opacity: 0.58 })
  );
  halo.position.set(0, 5.75, 0.02);

  group.add(robe, torso, head, leftWing, rightWing, halo);
  group.position.set(0, 0.4, -36.4);
  group.scale.setScalar(0.78);
  scene.add(group);
  return { group, halo, material: angelMaterial };
}

function createRoseWindow() {
  const group = new THREE.Group();
  const texture = createStainedGlassTexture();
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 64),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
  );
  const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x252d37, roughness: 0.92 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.28, 0.22, 8, 64), frameMaterial);

  group.add(glass, ring);
  for (let i = 0; i < 12; i += 1) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.1, 0.1), frameMaterial);
    bar.rotation.z = (i / 12) * Math.PI;
    bar.position.z = 0.05;
    group.add(bar);
  }
  group.position.set(0, 9.1, -41.35);
  scene.add(group);
  return { group, glass };
}

function createChoirStalls() {
  const wood = new THREE.MeshStandardMaterial({ color: 0x352d29, roughness: 0.95 });
  for (const x of [-5.2, 5.2]) {
    for (let i = 0; i < 4; i += 1) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.32, 1.1), wood);
      bench.position.set(x, 0.8 + i * 0.12, -22 - i * 2.2);
      bench.rotation.y = x < 0 ? -0.08 : 0.08;
      scene.add(bench);
      const back = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.45, 0.18), wood);
      back.position.set(x, 1.45 + i * 0.12, -22.48 - i * 2.2);
      back.rotation.y = bench.rotation.y;
      scene.add(back);
    }
  }

  const marksMaterial = new THREE.MeshBasicMaterial({ color: 0x8aa9bb, transparent: true, opacity: 0.2 });
  for (let i = 0; i < 4; i += 1) {
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20), marksMaterial.clone());
    mark.rotation.x = -Math.PI / 2;
    mark.position.set((i - 1.5) * 1.15, 0.025, -28.5);
    scene.add(mark);
    if (i === 3) mark.material.opacity = 0.5;
  }
}

function createCathedral() {
  const stone = new THREE.MeshStandardMaterial({ color: palette.stone, roughness: 0.94, metalness: 0.01 });
  const darkStone = new THREE.MeshStandardMaterial({ color: palette.stoneDark, roughness: 0.96 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xcbd8df, roughness: 1, metalness: 0 });
  const pathMat = new THREE.MeshStandardMaterial({ color: palette.path, roughness: 0.88, metalness: 0.03 });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), snowMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.04, -16);
  scene.add(ground);

  const aisle = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 59), pathMat);
  aisle.rotation.x = -Math.PI / 2;
  aisle.position.set(0, 0.005, -16.5);
  scene.add(aisle);

  for (let i = 0; i < 12; i += 1) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 3.7), i % 2 ? darkStone : pathMat);
    slab.position.set(0, 0.01, 8 - i * 4.25);
    scene.add(slab);
  }

  const columnGeometry = new THREE.CylinderGeometry(0.58, 0.82, 7.8, 8);
  const capitalGeometry = new THREE.CylinderGeometry(0.88, 0.66, 0.55, 8);
  const baseGeometry = new THREE.CylinderGeometry(0.95, 1.12, 0.5, 8);

  for (let i = 0; i < 9; i += 1) {
    const z = 3.5 - i * 5.1;
    for (const x of [-7, 7]) {
      const column = new THREE.Mesh(columnGeometry, stone);
      column.position.set(x, 4.15, z);
      const capital = new THREE.Mesh(capitalGeometry, stone);
      capital.position.set(x, 8.02, z);
      const base = new THREE.Mesh(baseGeometry, darkStone);
      base.position.set(x, 0.25, z);
      scene.add(column, capital, base);
    }
    createPointedArch(z, stone);
  }

  for (const x of [-13.4, 13.4]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.5, 53), darkStone);
    wall.position.set(x, 4.25, -17.5);
    scene.add(wall);
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 53.2), snowMat);
    snowCap.position.set(x, 8.58, -17.5);
    scene.add(snowCap);
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 15.5, 1.15), darkStone);
  backWall.position.set(0, 7.7, -42);
  scene.add(backWall);

  for (const x of [-10.2, -5.1, 5.1, 10.2]) {
    const windowGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 5.8),
      new THREE.MeshBasicMaterial({ color: x < 0 ? palette.glassBlue : palette.glassRed, transparent: true, opacity: 0.19, side: THREE.DoubleSide })
    );
    windowGlow.position.set(x, 5.2, -41.35);
    scene.add(windowGlow);
  }

  for (let i = 0; i < 4; i += 1) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(13 - i * 1.1, 0.32, 5.2 - i * 0.72), darkStone);
    step.position.set(0, 0.16 + i * 0.31, -37.6 - i * 0.08);
    scene.add(step);
  }

  const altar = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.35, 1.5), stone);
  altar.position.set(0, 1.9, -37.8);
  scene.add(altar);

  for (const [x, z, scale] of [[-18, -6, 1.8], [19, -23, 2.2], [-20, -33, 2.6], [18, 5, 1.5]]) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(2.7, 18, 10), snowMat);
    mound.scale.set(scale, 0.32 * scale, 0.9 * scale);
    mound.position.set(x, -0.45, z);
    scene.add(mound);
  }
}

function createSnow() {
  const count = 1900;
  const geometry = new THREE.BufferGeometry();
  snowPositions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const index = i * 3;
    snowPositions[index] = (Math.random() - 0.5) * 70;
    snowPositions[index + 1] = Math.random() * 24;
    snowPositions[index + 2] = -48 + Math.random() * 66;
    speeds[i] = 0.55 + Math.random() * 1.1;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  geometry.setAttribute('snowSpeed', new THREE.BufferAttribute(speeds, 1));
  snowMaterial = new THREE.PointsMaterial({
    color: palette.snow,
    size: 0.085,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    sizeAttenuation: true,
  });
  snow = new THREE.Points(geometry, snowMaterial);
  scene.add(snow);
}

function createMotes() {
  const material = new THREE.MeshBasicMaterial({ color: palette.memory, transparent: true, opacity: 0.35 });
  for (let i = 0; i < 38; i += 1) {
    const mote = new THREE.Mesh(new THREE.SphereGeometry(0.018 + Math.random() * 0.022, 6, 4), material.clone());
    mote.position.set((Math.random() - 0.5) * 24, 0.7 + Math.random() * 7.5, -2 - Math.random() * 38);
    mote.userData.originY = mote.position.y;
    mote.userData.phase = Math.random() * Math.PI * 2;
    mote.userData.speed = 0.25 + Math.random() * 0.4;
    scene.add(mote);
    floatingMotes.push(mote);
  }
}

function createMemoryMarker(memory) {
  const group = new THREE.Group();
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: palette.memory,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.025, 6, 38), ringMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.7;

  const shardMaterial = new THREE.MeshBasicMaterial({
    color: palette.memory,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), shardMaterial);
  shard.position.y = 0.08;
  shard.scale.y = 1.7;

  const light = new THREE.PointLight(palette.memory, 1.7, 5.5, 2.0);
  light.position.y = 0.2;

  group.add(ring, shard, light);
  group.position.copy(memory.position);
  scene.add(group);

  const entry = {
    type: 'memory',
    memory,
    position: memory.position,
    group,
    ring,
    shard,
    light,
    collected: false,
  };
  interactables.push(entry);
  return entry;
}

function createAltarMarker() {
  const material = new THREE.MeshBasicMaterial({
    color: palette.brassBright,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.035, 8, 48), material);
  ring.rotation.x = Math.PI / 2;
  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), material.clone());
  shard.position.y = 0.95;
  const group = new THREE.Group();
  group.add(ring, shard);
  group.position.set(0, 1.05, -36.2);
  scene.add(group);

  const entry = {
    type: 'altar',
    title: '未完の祭壇',
    prompt: '三つの残響へ終止を与える',
    position: new THREE.Vector3(0, 1.2, -35.7),
    group,
    ring,
    shard,
    active: false,
  };
  interactables.push(entry);
  return entry;
}

function buildScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.sky);
  scene.fog = new THREE.FogExp2(palette.fog, 0.0195);

  camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.08, 160);
  camera.position.set(0, 1.68, 0);

  player = new THREE.Object3D();
  pitchPivot = new THREE.Object3D();
  player.add(pitchPivot);
  pitchPivot.add(camera);
  player.position.set(0, 0, 9.4);
  player.rotation.y = 0;
  scene.add(player);

  coldWorldLight = new THREE.HemisphereLight(0xc9e1ef, 0x080b0f, 1.85);
  scene.add(coldWorldLight);

  const moon = new THREE.DirectionalLight(0xd5e6f0, 2.3);
  moon.position.set(-7, 18, 10);
  scene.add(moon);

  warmWorldLight = new THREE.PointLight(0xd1a969, 2.2, 24, 1.7);
  warmWorldLight.position.set(0, 6, -34);
  scene.add(warmWorldLight);

  altarLight = new THREE.PointLight(0x9ebfd2, 2.5, 11, 1.5);
  altarLight.position.set(0, 4.3, -34.5);
  scene.add(altarLight);

  createCathedral();
  createBell();
  createTableScene();
  createChoirStalls();
  createAngel();
  roseWindow = createRoseWindow();
  createSnow();
  createMotes();
  memories.forEach(createMemoryMarker);
  createAltarMarker();

  for (const [x, z, h] of [[-3.4, -37.1, .7], [3.4, -37.1, .65], [-1.2, -37.3, .52], [1.2, -37.3, .58]]) {
    createCandle(x, z, h);
  }

  timer = new THREE.Timer();
}

async function initializeRenderer() {
  const baseOptions = { canvas, antialias: true, alpha: false };
  try {
    renderer = new THREE.WebGPURenderer(baseOptions);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.55));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    await renderer.init();
  } catch (primaryError) {
    console.warn('WebGPU initialization failed; retrying with WebGL 2.', primaryError);
    try {
      renderer = new THREE.WebGPURenderer({ ...baseOptions, forceWebGL: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.9;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      await renderer.init();
    } catch (fallbackError) {
      throw new Error(`Renderer initialization failed: ${fallbackError?.message || fallbackError}`);
    }
  }

  const isWebGPU = renderer.backend?.isWebGPUBackend === true;
  rendererBadge.textContent = isWebGPU ? 'WEBGPU ACTIVE' : 'WEBGL 2 FALLBACK';
  rendererBadge.style.color = isWebGPU ? '#c9dfeb' : '#d9bd82';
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
  const altar = interactables.find((item) => item.type === 'altar');
  if (!altar) return;
  altar.active = true;
  altar.ring.material.opacity = 0.48;
  altar.shard.material.opacity = 0.72;
  altarLight.intensity = 5.2;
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
  entry.ring.material.opacity = 0.08;
  entry.shard.material.color.setHex(palette.brassBright);
  entry.shard.material.opacity = 0.85;
  entry.light.color.setHex(palette.brassBright);
  entry.light.intensity = 3.5;
  entry.group.userData.collectedAt = state.elapsed;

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

  if (type === 'inherit') {
    state.snowTargetOpacity = 0.12;
    state.snowTargetSpeed = 0.18;
    scene.fog.density = 0.0125;
    warmWorldLight.intensity = 8.5;
    coldWorldLight.intensity = 1.2;
    roseWindow.glass.material.opacity = 0.96;
    renderer.toneMappingExposure = 1.08;
  } else if (type === 'preserve') {
    state.snowTargetOpacity = 0.98;
    state.snowTargetSpeed = 1.75;
    scene.fog.density = 0.028;
    warmWorldLight.intensity = 1.15;
    coldWorldLight.intensity = 2.35;
    renderer.toneMappingExposure = 0.72;
  } else {
    state.snowTargetOpacity = 0.02;
    state.snowTargetSpeed = -0.34;
    scene.fog.color.setHex(0xdfe8ee);
    scene.background.setHex(0xcbd7de);
    scene.fog.density = 0.016;
    warmWorldLight.intensity = 3.0;
    coldWorldLight.intensity = 2.7;
    renderer.toneMappingExposure = 1.22;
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
    const dx = player.position.x - item.position.x;
    const dz = player.position.z - item.position.z;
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
    const closestDistance = player.position.distanceTo(closest.position);
    const itemDistance = player.position.distanceTo(item.position);
    return itemDistance < closestDistance ? item : closest;
  }, available[0]);
}

function stopListening() {
  state.listening = false;
  state.listenLevel = 0;
  state.listenTarget = null;
  state.listenWind.set(0, 0, 0);
  document.body.classList.remove('listening');
  listenHud.classList.remove('active');
  audio.updateListening(null);
}

function updateListening(delta) {
  const canListen = state.started && !state.stitching && !state.choosing && !state.ended && document.pointerLockElement === canvas;
  const active = canListen && state.keys.has('KeyQ');
  state.listening = active;
  state.listenLevel = THREE.MathUtils.lerp(state.listenLevel, active ? 1 : 0, Math.min(1, delta * 4.6));

  if (state.listenLevel < 0.015) {
    stopListening();
    return;
  }

  const target = getListeningTarget();
  state.listenTarget = target;
  document.body.classList.add('listening');
  listenHud.classList.add('active');

  if (!target) {
    state.listenWind.set(0, 0, 0);
    listenHud.style.setProperty('--listen-pan', '0');
    listenHud.style.setProperty('--listen-power', `${state.listenLevel * 0.18}`);
    audio.updateListening(null);
    return;
  }

  const dx = target.position.x - player.position.x;
  const dz = target.position.z - player.position.z;
  const distance = Math.hypot(dx, dz);
  const rightX = Math.cos(state.yaw);
  const rightZ = -Math.sin(state.yaw);
  const forwardX = -Math.sin(state.yaw);
  const forwardZ = -Math.cos(state.yaw);
  const side = dx * rightX + dz * rightZ;
  const forward = dx * forwardX + dz * forwardZ;
  const pan = THREE.MathUtils.clamp(side / Math.max(distance, 0.001), -1, 1);
  const forwardFactor = THREE.MathUtils.clamp((forward / Math.max(distance, 0.001) + 1) * 0.5, 0.22, 1);
  const distanceFactor = THREE.MathUtils.clamp(1 - distance / 38, 0.18, 1);
  const strength = state.listenLevel * distanceFactor * forwardFactor;

  state.listenWind.set(dx, 0, dz).normalize().multiplyScalar(0.58 * state.listenLevel * distanceFactor);
  listenHud.style.setProperty('--listen-pan', pan.toFixed(3));
  listenHud.style.setProperty('--listen-power', strength.toFixed(3));
  audio.updateListening(target.memory || target, strength, pan);
}

function updatePlayer(delta) {
  if (document.pointerLockElement !== canvas || state.stitching || state.choosing || state.ended) return;

  const forward = Number(state.keys.has('KeyW')) - Number(state.keys.has('KeyS'));
  const strafe = Number(state.keys.has('KeyD')) - Number(state.keys.has('KeyA'));
  if (forward === 0 && strafe === 0) {
    currentBob = THREE.MathUtils.lerp(currentBob, 0, Math.min(1, delta * 7));
    camera.position.y = 1.68 + currentBob;
    return;
  }

  const length = Math.hypot(forward, strafe) || 1;
  const speed = state.keys.has('ShiftLeft') ? 6.7 : 4.45;
  const normalizedForward = forward / length;
  const normalizedStrafe = strafe / length;
  const sin = Math.sin(state.yaw);
  const cos = Math.cos(state.yaw);

  player.position.x += (normalizedStrafe * cos + normalizedForward * -sin) * speed * delta;
  player.position.z += (normalizedStrafe * -sin + normalizedForward * -cos) * speed * delta;

  player.position.x = THREE.MathUtils.clamp(player.position.x, -17.8, 17.8);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -39.7, 10.8);

  currentBob = Math.sin(state.elapsed * 8.6) * 0.035;
  camera.position.y = 1.68 + currentBob;
}

function updateSnow(delta) {
  if (!snow) return;
  snowMaterial.opacity = THREE.MathUtils.lerp(
    snowMaterial.opacity,
    state.snowTargetOpacity,
    Math.min(1, delta * 0.55)
  );
  const speedAttribute = snow.geometry.getAttribute('snowSpeed');
  const positionAttribute = snow.geometry.getAttribute('position');

  for (let i = 0; i < speedAttribute.count; i += 1) {
    const index = i * 3;
    const fall = speedAttribute.array[i] * state.snowTargetSpeed * delta;
    snowPositions[index + 1] -= fall;
    snowPositions[index] += Math.sin(state.elapsed * 0.34 + i) * delta * 0.05 + state.listenWind.x * delta;
    snowPositions[index + 2] += state.listenWind.z * delta;

    if (state.snowTargetSpeed >= 0 && snowPositions[index + 1] < -0.25) {
      snowPositions[index + 1] = 18 + Math.random() * 7;
      snowPositions[index] = (Math.random() - 0.5) * 70;
      snowPositions[index + 2] = -48 + Math.random() * 66;
    } else if (state.snowTargetSpeed < 0 && snowPositions[index + 1] > 25) {
      snowPositions[index + 1] = Math.random() * 2;
    }
  }
  positionAttribute.needsUpdate = true;
}

function updateWorld(delta) {
  candleFlames.forEach((flame, index) => {
    const flicker = Math.sin(state.elapsed * (7.5 + index * 0.13) + index) * 0.035;
    flame.scale.y = 1.65 + flicker * 3;
    flame.position.y = flame.userData.baseY + flicker * 0.25;
  });

  floatingMotes.forEach((mote) => {
    mote.position.y = mote.userData.originY + Math.sin(state.elapsed * mote.userData.speed + mote.userData.phase) * 0.3;
    mote.rotation.y += delta * 0.4;
  });

  interactables.forEach((item, index) => {
    const available = item.type === 'memory' ? !item.collected : item.active;
    const pulse = 1 + Math.sin(state.elapsed * 2.2 + index) * 0.08;
    item.ring.rotation.z += delta * (item.type === 'altar' ? 0.22 : 0.36);
    item.ring.scale.setScalar(pulse);
    item.shard.rotation.y += delta * 0.7;
    item.shard.position.y = (item.type === 'altar' ? 0.95 : 0.08) + Math.sin(state.elapsed * 1.7 + index) * 0.12;
    if (available && item.type === 'memory') {
      item.light.intensity = 1.55 + Math.sin(state.elapsed * 2.4 + index) * 0.25;
    }
  });

  if (state.endingType === 'inherit') {
    warmWorldLight.position.y = 6 + Math.sin(state.elapsed * 0.5) * 0.35;
  }
}

function animate() {
  timer.update();
  const delta = Math.min(timer.getDelta(), 0.05);
  state.elapsed += delta;
  updateListening(delta);
  updatePlayer(delta);
  updateNearestInteractable();
  updateSnow(delta);
  updateWorld(delta);
  renderer.render(scene, camera);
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
  state.yaw -= event.movementX * 0.00175;
  state.pitch -= event.movementY * 0.00155;
  state.pitch = THREE.MathUtils.clamp(state.pitch, -1.23, 1.08);
  player.rotation.y = state.yaw;
  pitchPivot.rotation.x = state.pitch;
});

document.addEventListener('keydown', (event) => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'KeyQ'].includes(event.code)) {
    state.keys.add(event.code);
    if (event.code === 'KeyQ') event.preventDefault();
  }
  if (event.code === 'KeyE' && !event.repeat) interact();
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
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, renderer.backend?.isWebGPUBackend ? 1.55 : 1.4));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.querySelectorAll('[data-ending]').forEach((button) => {
  button.addEventListener('click', () => chooseEnding(button.dataset.ending));
});
document.querySelectorAll('#stitch-grid [data-anchor]').forEach((button) => {
  button.addEventListener('click', () => chooseAnchor(button));
});

restartButton.addEventListener('click', () => window.location.reload());

async function boot() {
  try {
    buildScene();
    await initializeRenderer();
    renderer.setAnimationLoop(animate);
    state.ready = true;
    startButton.disabled = false;
    startButton.textContent = '祈りを始める';
  } catch (error) {
    console.error(error);
    startScreen.classList.add('hidden');
    loadingErrorText.textContent = `${error.message || error}。WebGPUまたはWebGL 2を有効にし、HTTPSまたはlocalhostから開いてください。`;
    showPanel(loadingError);
  }
}

boot();
