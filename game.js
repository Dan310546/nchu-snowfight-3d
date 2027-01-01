import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CAMPUS_DATA } from './campusData.js';
import { AudioEngine } from './audio.js';

// 忠明南路地下道（x ∈ [-95, 133], z ≈ 132~138）位在地底下，地面上實際是球場與溫室，只保留旁邊的地面小路與東西端引道！
CAMPUS_DATA.roads = CAMPUS_DATA.roads.filter(
  (r) => !(r.w >= 5.0 && r.pts.every(([x, z]) => x >= -96 && x <= 135 && z >= 130 && z <= 141))
);

// =========================================================================
// 1. 基本常數與 6 大真實中興大學校園分區
// =========================================================================
const WIN_SCORE = 30;
const MATCH_DURATION = 300; // 05:00
const CAMPUS_INNER_BOUNDS = { ...CAMPUS_DATA.bounds };
// 擴展後全區可移動範圍：北側／西側以綠川溪流與興大路為界、南側以舊旱溪／康橋水岸為界、東側以正義街→南門路58巷（x=340）為界！
const BOUNDS = { minX: -202.0, maxX: 342.0, minZ: -190.0, maxZ: 320.0 };

const ZONES = [
  {
    id: 'lake', name: '中興湖', desc: '真實湖形、湖心鵝島與霸王白鵝',
    spawn: { x: -14, z: 14, yaw: 1.35 },
    orbit: { cx: -48, cz: 26, r: 46, h: 34 },
    icon: '🦢', bg: '#1d8fb3'
  },
  {
    id: 'admin', name: '行政大樓', desc: '紅磚翼樓正門與椰林草坪',
    spawn: { x: -50.5, z: -37.5, yaw: 0 },
    orbit: { cx: -50, cz: -46, r: 52, h: 22 },
    icon: '🏛️', bg: '#c9624b'
  },
  {
    id: 'huisun', name: '惠蓀堂', desc: '西側 26 柱長廊正門階梯',
    spawn: { x: 16.0, z: -118.6, yaw: -Math.PI / 2 },
    orbit: { cx: 45, cz: -115, r: 56, h: 24 },
    icon: '🏟️', bg: '#386fc2'
  },
  {
    id: 'forest', name: '黑森林', desc: '北側松樹林游擊伏擊區',
    spawn: { x: -62, z: -110, yaw: -0.6 },
    orbit: { cx: -52, cz: -112, r: 44, h: 20 },
    icon: '🌲', bg: '#2f7253'
  },
  {
    id: 'library', name: '圖書館', desc: '北側玻璃帷幕正門廣場',
    spawn: { x: -49.8, z: 70.5, yaw: Math.PI },
    orbit: { cx: -50, cz: 90, r: 54, h: 26 },
    icon: '📚', bg: '#4b5c9e'
  },
  {
    id: 'sports', name: '籃球場', desc: '室外籃球場與運動園區入口',
    spawn: { x: -46, z: 146, yaw: Math.PI },
    orbit: { cx: -20, cz: 178, r: 88, h: 34 },
    icon: '🏀', bg: '#0f766e'
  },
  {
    id: 'gate', name: '校門口', desc: '興大路白色牌坊正門入口',
    spawn: { x: -7.6, z: -153.0, yaw: Math.PI },
    orbit: { cx: -7.6, cz: -145.5, r: 42, h: 22 },
    icon: '🚪', bg: '#2563eb'
  },
  {
    id: 'yuanting', name: '圓廳', desc: '學生活動中心南側正門廣場',
    spawn: { x: 101.0, z: -111.0, yaw: 0 },
    orbit: { cx: 101, cz: -126, r: 46, h: 24 },
    icon: '🍜', bg: '#d97706'
  },
  {
    id: 'science', name: '理學大樓', desc: '大學路理學大樓北側正門',
    spawn: { x: 132.8, z: 2.5, yaw: Math.PI },
    orbit: { cx: 133, cz: 23, r: 54, h: 32 },
    icon: '🔬', bg: '#7c3aed'
  },
  {
    id: 'east_ag', name: '國農中心', desc: '椰林路國農中心西側正門',
    spawn: { x: 152.5, z: -100.7, yaw: -Math.PI / 2 },
    orbit: { cx: 180, cz: -100, r: 54, h: 28 },
    icon: '🌾', bg: '#15803d'
  },
  {
    id: 'dorm_yunping', name: '雲平樓', desc: '西南角 45° 鐘塔主立面正門',
    spawn: { x: -160.5, z: 116.5, yaw: -Math.PI / 4 },
    orbit: { cx: -140, cz: 102, r: 52, h: 26 },
    icon: '🕰️', bg: '#b45309'
  },
  {
    id: 'kangqiao', name: '興大康橋', desc: '紅磚微拱人行橋北側橋頭',
    spawn: { x: -76.0, z: 266.0, yaw: Math.PI },
    orbit: { cx: -76, cz: 280, r: 46, h: 22 },
    icon: '🌉', bg: '#be123c'
  },
  {
    id: 'social_mgmt', name: '社管大樓', desc: '弘道路 U 型紅橘中庭正門',
    spawn: { x: -92.0, z: 28.6, yaw: Math.PI / 2 },
    orbit: { cx: -116, cz: 28, r: 52, h: 32 },
    icon: '🏢', bg: '#c2410c'
  },
  {
    id: 'humanities', name: '人文大樓', desc: '弘道路淡粉方塔東側正門',
    spawn: { x: -88.0, z: -119.9, yaw: Math.PI / 2 },
    orbit: { cx: -118, cz: -118, r: 52, h: 28 },
    icon: '📖', bg: '#be185d'
  },
  {
    id: 'chem_mat', name: '化材大樓', desc: '中興路化材高塔西側正門',
    spawn: { x: -6.5, z: -74.0, yaw: -Math.PI / 2 },
    orbit: { cx: 18, cz: -74, r: 52, h: 36 },
    icon: '⚗️', bg: '#0369a1'
  },
  {
    id: 'ag_env', name: '農環大樓', desc: '中興湖東側農環大樓正門',
    spawn: { x: -6.8, z: 22.1, yaw: -Math.PI / 2 },
    orbit: { cx: 18, cz: 22, r: 50, h: 28 },
    icon: '🌿', bg: '#15803d'
  },
  {
    id: 'pool', name: '游泳池', desc: '室內游泳池北側正門入口',
    spawn: { x: 68.9, z: 150.0, yaw: Math.PI },
    orbit: { cx: 69, cz: 184, r: 54, h: 24 },
    icon: '🏊', bg: '#0284c7'
  },
  {
    id: 'milktea', name: '中興奶茶', desc: '田徑場旁傳奇飲料亭窗口',
    spawn: { x: -65.5, z: 151.5, yaw: 1.05 },
    orbit: { cx: -72, cz: 150, r: 34, h: 18 },
    icon: '🧋', bg: '#d97706'
  },
  {
    id: 'greenhouse', name: '溫室區', desc: '農藝玻璃溫室群北側入口',
    spawn: { x: 42.0, z: 68.5, yaw: Math.PI },
    orbit: { cx: 36, cz: 98, r: 52, h: 24 },
    icon: '🌱', bg: '#16a34a'
  },
  {
    id: 'mart', name: '實習商店', desc: '東門食安大樓一樓 NCHU MART',
    spawn: { x: 225.2, z: -13.5, yaw: Math.PI / 2 },
    orbit: { cx: 214, cz: -18, r: 44, h: 22 },
    icon: '🏪', bg: '#f59e0b'
  },
  {
    id: 'integrated', name: '綜合大樓', desc: '大學路綜合教學大樓南側正門',
    spawn: { x: -146.0, z: -11.5, yaw: 0 },
    orbit: { cx: -146, cz: -33, r: 52, h: 34 },
    icon: '🏫', bg: '#0284c7'
  },
  {
    id: 'ee', name: '電機大樓', desc: '椰林路電機大樓東側正門',
    spawn: { x: 81.5, z: -73.3, yaw: Math.PI / 2 },
    orbit: { cx: 63, cz: -73, r: 48, h: 26 },
    icon: '⚡', bg: '#4f46e5'
  },
  {
    id: 'mech', name: '機械系館', desc: '機械系館正門與介壽號廣場',
    spawn: { x: 119.4, z: 65.5, yaw: Math.PI },
    orbit: { cx: 116, cz: 77, r: 48, h: 24 },
    icon: '⚙️', bg: '#334155'
  },
  {
    id: 'vet', name: '獸醫醫院', desc: '國光路獸醫教學醫院正門',
    spawn: { x: 221.2, z: 184.4, yaw: Math.PI / 2 },
    orbit: { cx: 205, cz: 184, r: 48, h: 24 },
    icon: '🐾', bg: '#0f766e'
  }
];
let selectedZoneIdx = 0;

// 四種難度設定（影響 AI 準度、射速、移動速度、傷害與中興湖霸王白鵝的暴走程度！）
const DIFFICULTIES = [
  {
    id: 'easy', name: '輕鬆', icon: '❄️', color: '#38bdf8',
    aiSpeed: 3.4, aiRange: 38, fireMin: 2.30, fireRand: 1.30, spread: 0.28,
    enemyDmg: 10, allyDmg: 20, playerDmgMult: 1.25,
    gooseAggro: 9.5, gooseSpeed: 3.8, goosePeck: 5
  },
  {
    id: 'normal', name: '普通', icon: '⛄', color: '#34d399',
    aiSpeed: 4.4, aiRange: 48, fireMin: 1.45, fireRand: 1.10, spread: 0.14,
    enemyDmg: 16, allyDmg: 16, playerDmgMult: 1.00,
    gooseAggro: 14.5, gooseSpeed: 4.8, goosePeck: 8
  },
  {
    id: 'hard', name: '困難', icon: '🔥', color: '#fb923c',
    aiSpeed: 5.3, aiRange: 56, fireMin: 0.88, fireRand: 0.65, spread: 0.075,
    enemyDmg: 22, allyDmg: 14, playerDmgMult: 0.90,
    gooseAggro: 18.5, gooseSpeed: 5.8, goosePeck: 11
  },
  {
    id: 'hell', name: '地獄', icon: '🦢', color: '#f43f5e',
    aiSpeed: 6.2, aiRange: 64, fireMin: 0.52, fireRand: 0.45, spread: 0.032,
    enemyDmg: 30, allyDmg: 12, playerDmgMult: 0.80,
    gooseAggro: 24.0, gooseSpeed: 6.8, goosePeck: 16
  }
];
let selectedDiffIdx = 1; // 預設：普通
const getDiff = () => DIFFICULTIES[selectedDiffIdx];

// 蘭亭拱橋幾何定義：連接 蘭亭小島 (-48.6, 27.9) 與東北湖岸 (-29.5, 13.5)
const BRIDGE_A = { x: -48.6, z: 27.9 };
const BRIDGE_B = { x: -29.5, z: 13.5 };
const BRIDGE_DX = BRIDGE_B.x - BRIDGE_A.x;
const BRIDGE_DZ = BRIDGE_B.z - BRIDGE_A.z;
const BRIDGE_LEN = Math.hypot(BRIDGE_DX, BRIDGE_DZ);
const BRIDGE_HALF_W = 2.4;

// =========================================================================
// 2. 冬日校園配樂 ＋ 12 種立體音效引擎
// =========================================================================
const sfx = new AudioEngine();

// =========================================================================
// 3. Renderer / Scene / Camera / Lighting
// =========================================================================
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#cfe8ff', 140, 440);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.18, 1200);
scene.add(camera);

// GLSL 蔚藍晴空漸層 + 蓬鬆立體積雲天空球（跟隨相機位置，絕不裁切！）
const skyGeo = new THREE.SphereGeometry(520, 48, 32);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    uTime: { value: 0 },
    uTopColor: { value: new THREE.Color('#246fd9') },
    uMidColor: { value: new THREE.Color('#5aa7f5') },
    uBotColor: { value: new THREE.Color('#b8e3ff') },
    uSunDir: { value: new THREE.Vector3(0.45, 0.65, 0.55).normalize() }
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uTopColor;
    uniform vec3 uMidColor;
    uniform vec3 uBotColor;
    uniform vec3 uSunDir;
    varying vec3 vWorldPos;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, amp = 0.52;
      for (int i = 0; i < 4; i++) { v += amp * noise(p); p *= 2.05; amp *= 0.5; }
      return v;
    }
    void main() {
      vec3 dir = normalize(vWorldPos);
      float h = clamp(dir.y, 0.0, 1.0);
      vec3 sky = mix(uBotColor, uMidColor, smoothstep(0.0, 0.35, h));
      sky = mix(sky, uTopColor, smoothstep(0.28, 0.92, h));
      float sunDot = max(dot(dir, uSunDir), 0.0);
      sky += vec3(1.0, 0.96, 0.85) * pow(sunDot, 18.0) * 0.28;
      sky += vec3(1.0, 0.98, 0.92) * pow(sunDot, 220.0) * 0.7;
      if (dir.y > 0.04) {
        vec2 uv = dir.xz / (dir.y + 0.16) * 1.45 + vec2(uTime * 0.004, uTime * 0.002);
        float cloud = smoothstep(0.49, 0.76, fbm(uv));
        float shade = smoothstep(0.45, 0.72, fbm(uv + vec2(0.18, 0.12)));
        vec3 cColor = mix(vec3(0.84, 0.91, 0.98), vec3(1.0, 1.0, 1.0), 1.0 - shade * 0.42);
        sky = mix(sky, cColor, cloud * smoothstep(0.04, 0.22, dir.y) * 0.9);
      }
      gl_FragColor = vec4(sky, 1.0);
    }
  `
});
const skyMesh = new THREE.Mesh(skyGeo, skyMat);
scene.add(skyMesh);

// 生成冬日晴空環境反射貼圖（PMREM），讓全校 45 棟建築玻璃窗、車輛擋風玻璃與金屬設施呈現真實藍天白雲倒影！
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), skyMat);
  envScene.add(envSky);
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(38, 24), new THREE.MeshBasicMaterial({ color: '#dcebf7' }));
  envGround.rotation.x = -Math.PI / 2; envGround.position.y = -2;
  envScene.add(envGround);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();
}

const hemiLight = new THREE.HemisphereLight('#bfe2ff', '#d6e4f0', 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff6e5', 2.05);
sunLight.position.set(70, 110, 75);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 15;
sunLight.shadow.camera.far = 320;
const SHADOW_RANGE = 95;
sunLight.shadow.camera.left = -SHADOW_RANGE;
sunLight.shadow.camera.right = SHADOW_RANGE;
sunLight.shadow.camera.top = SHADOW_RANGE;
sunLight.shadow.camera.bottom = -SHADOW_RANGE;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.04;
scene.add(sunLight);
scene.add(sunLight.target);

const fillLight = new THREE.DirectionalLight('#b7d9ff', 0.62);
fillLight.position.set(-70, 45, -60);
scene.add(fillLight);

// =========================================================================
// 4. 程序化 PBR 建築立面、雪地與招牌貼圖
// =========================================================================
function makeTexture(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  drawFn(g, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 紅磚＋白框窗立面（行政大樓、人文、萬年、森林、老系館）
const brickFacadeTex = makeTexture(512, (g, s) => {
  g.fillStyle = '#c8beb2';
  g.fillRect(0, 0, s, s);
  const bh = 16, bw = 42, mortar = 2;
  const palette = ['#b8574b', '#ab4c41', '#c26356', '#a4483e', '#b55c4f'];
  for (let r = 0; r * bh < s; r++) {
    const off = (r % 2) * (bw / 2);
    for (let col = -1; col * bw < s + bw; col++) {
      g.fillStyle = palette[(r * 7 + col * 3 + 99) % palette.length];
      g.fillRect(col * bw + off + mortar, r * bh + mortar, bw - mortar * 2, bh - mortar * 2);
    }
  }
  // 樓層白帶與深陷藍灰窗格（每 128px 一層樓）
  for (let f = 0; f < 4; f++) {
    const y0 = f * 128;
    g.fillStyle = '#f1ede6';
    g.fillRect(0, y0, s, 14);
    for (let wx = 20; wx < s; wx += 84) {
      g.fillStyle = '#f3f1ed';
      g.fillRect(wx, y0 + 28, 56, 70);
      const wg = g.createLinearGradient(wx, y0 + 32, wx + 52, y0 + 94);
      wg.addColorStop(0, '#629bc9');
      wg.addColorStop(0.5, '#2b4f70');
      wg.addColorStop(1, '#1d364d');
      g.fillStyle = wg;
      g.fillRect(wx + 5, y0 + 33, 46, 58);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(wx + 8, y0 + 36, 16, 52);
    }
  }
}, 0.08, 0.08, true);

// 米白混凝土現代教學樓立面（社管、綜合、農環、理學、電機、生科）
const creamFacadeTex = makeTexture(512, (g, s) => {
  g.fillStyle = '#e7dfd2';
  g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 16) {
    g.fillStyle = x % 64 === 0 ? 'rgba(130,118,104,0.25)' : 'rgba(155,142,126,0.12)';
    g.fillRect(x, 0, 2, s);
  }
  for (let f = 0; f < 4; f++) {
    const y0 = f * 128;
    g.fillStyle = '#f4f1ea';
    g.fillRect(0, y0, s, 16);
    g.fillStyle = 'rgba(100,90,80,0.22)';
    g.fillRect(0, y0 + 16, s, 4);
    // 連續帶狀窗
    for (let wx = 12; wx < s; wx += 64) {
      g.fillStyle = '#d8d2c7';
      g.fillRect(wx, y0 + 30, 52, 66);
      const wg = g.createLinearGradient(wx, y0 + 34, wx + 48, y0 + 92);
      wg.addColorStop(0, '#5a94c2');
      wg.addColorStop(0.55, '#2b4f70');
      wg.addColorStop(1, '#1a3248');
      g.fillStyle = wg;
      g.fillRect(wx + 4, y0 + 34, 44, 56);
    }
  }
}, 0.08, 0.08, true);

// 現代藍灰玻璃帷幕立面（圖書館、資科大樓）
const glassFacadeTex = makeTexture(512, (g, s) => {
  const grad = g.createLinearGradient(0, 0, s, s);
  grad.addColorStop(0, '#5d98c7');
  grad.addColorStop(0.5, '#2b557a');
  grad.addColorStop(1, '#1c3a54');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  // 鋁框格線
  g.fillStyle = '#dbe4ec';
  for (let y = 0; y < s; y += 64) g.fillRect(0, y, s, 6);
  for (let x = 0; x < s; x += 64) g.fillRect(x, 0, 4, s);
  // 斜向天空反光
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.beginPath();
  g.moveTo(0, s * 0.25); g.lineTo(s * 0.5, 0); g.lineTo(s * 0.8, 0); g.lineTo(0, s * 0.65);
  g.closePath(); g.fill();
}, 0.09, 0.09, true);

// 惠蓀堂垂直柱列立面
const hallFacadeTex = makeTexture(512, (g, s) => {
  g.fillStyle = '#ddd7cc';
  g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 32) {
    g.fillStyle = '#f5f2ec';
    g.fillRect(x, 0, 12, s);
    g.fillStyle = '#315270';
    g.fillRect(x + 12, 48, 20, s - 96);
  }
  g.fillStyle = '#f5f2ec';
  g.fillRect(0, 0, s, 44);
  g.fillRect(0, s - 44, s, 44);
}, 0.07, 0.06, true);

// 雪地校園地磚貼圖
const snowGroundTex = makeTexture(1024, (g, s) => {
  g.fillStyle = '#edf4fa';
  g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(170,196,220,0.16)';
  g.lineWidth = 2;
  for (let i = 0; i <= s; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke();
  }
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 24 + Math.random() * 68;
    const gr = g.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, Math.random() > 0.45 ? 'rgba(255,255,255,0.55)' : 'rgba(186,214,240,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
}, 18, 18, true);

const barkTex = makeTexture(256, (g, s) => {
  g.fillStyle = '#5c4230';
  g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 6) {
    g.fillStyle = Math.random() > 0.5 ? '#483224' : '#6e503a';
    g.fillRect(x, 0, 4, s);
  }
}, 1, 2, true);

// 全新「冬日冰晶毛玻璃膠囊＋類別亮點＋小箭頭」建築懸浮標籤產生器（依文字長度自動縮放寬度，不遮天際線！）
function makeBuildingTagSprite(text, accentHex = '#38bdf8', scaleMult = 1.0) {
  const c = document.createElement('canvas');
  const h = 112;
  const ctxTmp = c.getContext('2d');
  ctxTmp.font = '800 40px "Noto Sans TC", sans-serif';
  const textW = ctxTmp.measureText(text).width;
  const pillW = Math.min(620, Math.max(210, Math.ceil(textW + 108)));
  const w = pillW + 32;
  c.width = w; c.height = h;

  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);

  const px = 16, py = 12, ph = 72, r = ph / 2;
  // 1. 柔和外陰影＋深藍灰半透明毛玻璃膠囊主體
  g.save();
  g.shadowColor = 'rgba(15, 23, 42, 0.42)';
  g.shadowBlur = 14;
  g.shadowOffsetY = 5;
  const bgGrad = g.createLinearGradient(0, py, 0, py + ph);
  bgGrad.addColorStop(0, 'rgba(22, 33, 56, 0.80)');
  bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
  g.fillStyle = bgGrad;
  g.beginPath();
  g.roundRect(px, py, pillW, ph, r);
  g.fill();
  g.restore();

  // 2. 上半部細緻冰晶反光高光
  g.save();
  g.beginPath();
  g.roundRect(px + 2, py + 2, pillW - 4, ph * 0.46, [r, r, 10, 10]);
  const gloss = g.createLinearGradient(0, py, 0, py + ph * 0.46);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  gloss.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
  g.fillStyle = gloss;
  g.fill();
  g.restore();

  // 3. 精緻細白玻璃外框
  g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  g.lineWidth = 2.6;
  g.beginPath();
  g.roundRect(px + 1.5, py + 1.5, pillW - 3, ph - 3, r);
  g.stroke();

  // 4. 底部極簡指向小三角標記
  g.fillStyle = 'rgba(255, 255, 255, 0.86)';
  g.beginPath();
  g.moveTo(w / 2 - 9, py + ph + 1);
  g.lineTo(w / 2 + 9, py + ph + 1);
  g.lineTo(w / 2, py + ph + 13);
  g.closePath();
  g.fill();

  // 5. 左側類別色發光圓點
  const dotX = px + 36, dotY = py + ph / 2;
  g.save();
  g.shadowColor = accentHex;
  g.shadowBlur = 12;
  g.fillStyle = accentHex;
  g.beginPath();
  g.arc(dotX, dotY, 10, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.beginPath();
  g.arc(dotX - 3, dotY - 3, 3.2, 0, Math.PI * 2);
  g.fill();

  // 6. 清晰立體白字
  g.fillStyle = '#f8fafc';
  g.font = '800 40px "Noto Sans TC", sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0, 0, 0, 0.55)';
  g.shadowBlur = 4;
  g.fillText(text, px + 62, py + ph / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
  const worldH = 2.45 * scaleMult;
  const worldW = worldH * (w / h);
  sp.scale.set(worldW, worldH, 1);
  return sp;
}

function makeSignTexture(text, bg, fg, w = 512, h = 112, fontSize = 46) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(4, 4, w - 8, h - 8, 22);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = fg;
  g.font = `900 ${fontSize}px "Noto Sans TC", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const matBrick = new THREE.MeshStandardMaterial({ map: brickFacadeTex, roughness: 0.85, metalness: 0.04 });
const matCream = new THREE.MeshStandardMaterial({ map: creamFacadeTex, roughness: 0.82, metalness: 0.05 });
const matGlass = new THREE.MeshStandardMaterial({ map: glassFacadeTex, roughness: 0.2, metalness: 0.52 });
const matHall = new THREE.MeshStandardMaterial({ map: hallFacadeTex, roughness: 0.78, metalness: 0.06 });
const matRound = new THREE.MeshStandardMaterial({ color: '#e6c7a8', roughness: 0.75, metalness: 0.04 });
const matWhiteTrim = new THREE.MeshStandardMaterial({ color: '#f3f1ed', roughness: 0.72 });
const matSnow = new THREE.MeshStandardMaterial({ color: '#f4f9fd', roughness: 0.92, metalness: 0.02 });
const matSnowGround = new THREE.MeshStandardMaterial({ map: snowGroundTex, roughness: 0.92, metalness: 0.02 });
// 真實中興大學 2024 整修後柏油校道貼圖（深灰柏油＋雙黃線＋白邊線＋薄雪點綴）
const asphaltRoadTex = makeTexture(256, (g, s) => {
  g.fillStyle = '#3b424c';
  g.fillRect(0, 0, s, s);
  // 細微柏油顆粒與邊緣薄雪
  for (let i = 0; i < 900; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,20,28,0.12)';
    g.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }
  // 兩側薄雪與白邊線
  g.fillStyle = 'rgba(236,244,252,0.55)';
  g.fillRect(0, 0, 14, s);
  g.fillRect(s - 14, 0, 14, s);
  g.fillStyle = 'rgba(255,255,255,0.82)';
  g.fillRect(18, 0, 6, s);
  g.fillRect(s - 24, 0, 6, s);
  // 中央雙黃線
  g.fillStyle = '#facc15';
  g.fillRect(s / 2 - 6, 0, 4, s);
  g.fillRect(s / 2 + 2, 0, 4, s);
}, 1, 4, true);

// 校外四線道大馬路貼圖（深灰柏油＋中央雙黃實線＋左右白色虛線車道分隔線＋白實邊線＋台灣靠右行駛雙向白色箭頭！）
const fourLaneRoadTex = makeTexture(512, (g, s) => {
  g.fillStyle = '#313842';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(10,14,20,0.14)';
    g.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }
  // 兩側人行道邊緣薄雪＋白實邊線
  g.fillStyle = 'rgba(232,242,250,0.38)';
  g.fillRect(0, 0, 12, s);
  g.fillRect(s - 12, 0, 12, s);
  g.fillStyle = 'rgba(255,255,255,0.88)';
  g.fillRect(16, 0, 6, s);
  g.fillRect(s - 22, 0, 6, s);
  // 中央雙黃實線（分隔雙向各兩線道）
  g.fillStyle = '#facc15';
  g.fillRect(s / 2 - 7, 0, 5, s);
  g.fillRect(s / 2 + 2, 0, 5, s);
  // 左右各一道白色虛線（區分內外線道 → 標準台灣四線道！）
  g.fillStyle = 'rgba(255,255,255,0.86)';
  for (let y = 24; y < s; y += 128) {
    g.fillRect(s * 0.25 - 3, y, 6, 56);
    g.fillRect(s * 0.75 - 3, y, 6, 56);
  }
  // 台灣靠右行駛雙向車道直行箭頭（右半側朝 -Z / 北、左半側朝 +Z / 南；旋轉 90° 時亦自動符合靠右行駛！）
  const drawArrow = (cx, cy, dir) => {
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillRect(cx - 4, cy - 22, 8, 44);
    g.beginPath();
    if (dir < 0) { g.moveTo(cx, cy - 42); g.lineTo(cx - 16, cy - 16); g.lineTo(cx + 16, cy - 16); }
    else         { g.moveTo(cx, cy + 42); g.lineTo(cx - 16, cy + 16); g.lineTo(cx + 16, cy + 16); }
    g.closePath(); g.fill();
  };
  drawArrow(s * 0.625, s * 0.5, -1);
  drawArrow(s * 0.875, s * 0.5, -1);
  drawArrow(s * 0.375, s * 0.5, +1);
  drawArrow(s * 0.125, s * 0.5, +1);
}, 1, 1, true);

const matFourLane = new THREE.MeshStandardMaterial({ map: fourLaneRoadTex, roughness: 0.88 });
const matRoadMajor = new THREE.MeshStandardMaterial({ map: asphaltRoadTex, roughness: 0.88 });
const matRoad = new THREE.MeshStandardMaterial({ color: '#c8d4e0', roughness: 0.92 });
const matCourt = new THREE.MeshStandardMaterial({ color: '#8ab4c9', roughness: 0.88 });
const matBark = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95 });

// =========================================================================
// 5. 幾何碰撞與真實校園地形查詢
// =========================================================================
const polyColliders = []; // { pts, bb, maxY, name }
const boxColliders = [];  // { minX, maxX, minZ, maxZ, maxY }
const cylColliders = [];  // { x, z, r, maxY }
const supplyPoints = [];  // { x, z, r }

function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1];
    const xj = pts[j][0], zj = pts[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi + 1e-9) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function closestPointOnSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-8) return [ax, az, 0];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return [ax + t * dx, az + t * dz, t];
}

function getBridgeInfo(x, z) {
  // 依中興湖真實空拍影片：湖心島為獨立生態樹島（無聯外紅橋），此處回傳 false
  return { onBridge: false, t: 0, dist: Infinity };
}

function isInLakeWater(x, z) {
  if (getBridgeInfo(x, z).onBridge) return false;
  if (pointInPoly(x, z, CAMPUS_DATA.lake.outer) && !pointInPoly(x, z, CAMPUS_DATA.lake.island)) {
    return true;
  }
  for (const pond of CAMPUS_DATA.lake.ponds) {
    if (pointInPoly(x, z, pond.pts)) return true;
  }
  return false;
}

function getGroundHeight(x, z) {
  const bi = getBridgeInfo(x, z);
  if (bi.onBridge) {
    return Math.sin(bi.t * Math.PI) * 1.85 + 0.18;
  }
  // 興大康橋人行拱橋（中心 -76, 284, 轉角 0.36 rad, 長 26m, 寬 5.4m）可實際走過！
  const kx = x - (-76), kz = z - 284;
  const c = Math.cos(-0.36), s = Math.sin(-0.36);
  const lx = kx * c - kz * s;
  const lz = kx * s + kz * c;
  if (Math.abs(lx) <= 2.9 && Math.abs(lz) <= 13.0) {
    const t = (lz + 13.0) / 26.0;
    return Math.sin(t * Math.PI) * 1.65 + 0.22;
  }
  return 0;
}

function pushOutOfPolygon(pos, radius, pts) {
  const inside = pointInPoly(pos.x, pos.z, pts);
  let bestDistSq = Infinity;
  let bestCx = pos.x, bestCz = pos.z;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const [cx, cz] = closestPointOnSegment(pos.x, pos.z, a[0], a[1], b[0], b[1]);
    const dSq = (pos.x - cx) ** 2 + (pos.z - cz) ** 2;
    if (dSq < bestDistSq) { bestDistSq = dSq; bestCx = cx; bestCz = cz; }
  }
  const dist = Math.sqrt(bestDistSq);
  if (inside) {
    const dx = bestCx - pos.x, dz = bestCz - pos.z;
    const len = Math.max(0.0001, Math.hypot(dx, dz));
    pos.x = bestCx + (dx / len) * radius;
    pos.z = bestCz + (dz / len) * radius;
  } else if (dist < radius && dist > 0.0001) {
    const dx = pos.x - bestCx, dz = pos.z - bestCz;
    pos.x = bestCx + (dx / dist) * radius;
    pos.z = bestCz + (dz / dist) * radius;
  }
}

// 舊旱溪／康橋水岸北岸曲線（橫貫 SW 至 SE 正義街／南門路58巷，作為南側自然溪流界線！）
function getRiverNorthZ(x) {
  const pts = [
    [-210, 338], [-178, 330], [-145, 315], [-100, 290], [-69, 275], [-22, 263],
    [8, 247], [40, 247], [96, 232], [128, 235], [162, 242], [206, 246], [285, 246], [365, 246]
  ];
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) {
    if (x >= pts[i][0] && x <= pts[i + 1][0]) {
      const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
      return pts[i][1] + t * (pts[i + 1][1] - pts[i][1]);
    }
  }
  return 246;
}

function resolveHorizontalCollisions(pos, radius) {
  // 西側以西側興大路／綠川東岸 (-200.5) 為界；東側以正義街→南門路58巷 (340.0) 為界
  pos.x = Math.max(-200.5, Math.min(340.0, pos.x));
  // 北側以綠川南岸 (-189.0，大門口西側) 與興大路北緣 (-183.5，大門口東側至正義街) 為界
  const northLimit = pos.x < 10 ? -189.0 : -183.5;
  // 南側以舊旱溪／康橋水岸北岸為界（保留興大康橋 x∈[-81.5, -70.5] 可通行！）
  const southLimit = (pos.x >= -81.5 && pos.x <= -70.5) ? 298.0 : (getRiverNorthZ(pos.x) - 1.5);
  pos.z = Math.max(northLimit, Math.min(southLimit, pos.z));
  // 西北角興大路圓弧轉彎外緣界線（圓心 (-138, -120)、外側半徑 62.5m，沿真實弧形興大路！）
  if (pos.x < -138 && pos.z < -120) {
    const dxNW = pos.x - (-138), dzNW = pos.z - (-120);
    const dNW = Math.hypot(dxNW, dzNW);
    if (dNW > 62.5) {
      pos.x = -138 + (dxNW / dNW) * 62.5;
      pos.z = -120 + (dzNW / dNW) * 62.5;
    }
  }

  // 3 次迭代解算＋箱體內部最短軸推離，徹底防止角色在牆角、衝刺或滑鏟時穿牆！
  for (let iter = 0; iter < 3; iter++) {
    // 1. 79 棟真實建築多邊形碰撞
    for (const p of polyColliders) {
      if (pos.y >= p.maxY - 0.15) continue;
      const bb = p.bb;
      if (pos.x < bb[0] - radius || pos.x > bb[1] + radius || pos.z < bb[2] - radius || pos.z > bb[3] + radius) continue;
      pushOutOfPolygon(pos, radius, p.pts);
    }

    // 2. 圍牆、雪堡、分隔島灌木、腳踏車架與設施矩形掩體碰撞
    for (const c of boxColliders) {
      if (pos.y >= c.maxY - 0.15) continue;
      const nearX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const nearZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - nearX, dz = pos.z - nearZ;
      const d = Math.hypot(dx, dz);
      if (d < radius) {
        if (d > 0.0001) {
          pos.x = nearX + (dx / d) * radius;
          pos.z = nearZ + (dz / d) * radius;
        } else {
          // 角色中心已擠進矩形內部時，強制沿最短邊界推出，絕不穿牆！
          const dLeft = pos.x - c.minX, dRight = c.maxX - pos.x;
          const dTop  = pos.z - c.minZ, dBot   = c.maxZ - pos.z;
          const m = Math.min(dLeft, dRight, dTop, dBot);
          if (m === dLeft) pos.x = c.minX - radius;
          else if (m === dRight) pos.x = c.maxX + radius;
          else if (m === dTop) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }

    // 3. 樹木、機車、電動滑板車、汽車、雪人與白鵝雕塑圓柱碰撞
    for (const c of cylColliders) {
      if (pos.y >= c.maxY - 0.15) continue;
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const minD = radius + c.r;
      if (d < minD) {
        if (d > 0.0001) {
          pos.x = c.x + (dx / d) * minD;
          pos.z = c.z + (dz / d) * minD;
        } else {
          pos.x = c.x + minD;
        }
      }
    }

    // 4. 中興湖與臺灣池／海南池水面阻擋
    if (isInLakeWater(pos.x, pos.z)) {
      const outer = CAMPUS_DATA.lake.outer;
      const island = CAMPUS_DATA.lake.island;
      let bestD = Infinity, bx = pos.x, bz = pos.z;
      for (const poly of [outer, island, ...CAMPUS_DATA.lake.ponds.map(p => p.pts)]) {
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          const [cx, cz] = closestPointOnSegment(pos.x, pos.z, a[0], a[1], b[0], b[1]);
          const d = Math.hypot(pos.x - cx, pos.z - cz);
          if (d < bestD) { bestD = d; bx = cx; bz = cz; }
        }
      }
      const dx = bx - pos.x, dz = bz - pos.z;
      const len = Math.max(0.0001, Math.hypot(dx, dz));
      pos.x = bx + (dx / len) * (radius + 0.15);
      pos.z = bz + (dz / len) * (radius + 0.15);
    }
  }
}

function pointHitsBuilding(pos) {
  for (const p of polyColliders) {
    if (pos.y > p.maxY) continue;
    const bb = p.bb;
    if (pos.x < bb[0] || pos.x > bb[1] || pos.z < bb[2] || pos.z > bb[3]) continue;
    if (pointInPoly(pos.x, pos.z, p.pts)) return true;
  }
  for (const c of boxColliders) {
    if (pos.y <= c.maxY && pos.x >= c.minX && pos.x <= c.maxX && pos.z >= c.minZ && pos.z <= c.maxZ) return true;
  }
  // 雪球也會被樹幹、白鵝雕塑與掩體擋住，躲樹後真的能防禦！
  for (const c of cylColliders) {
    if (pos.y <= c.maxY && Math.hypot(pos.x - c.x, pos.z - c.z) <= c.r + 0.15) return true;
  }
  return false;
}

// 嚴格建築與樹冠零穿圖守門員：檢查所有 79 棟 OSM 校舍多邊形「內部＋邊界淨距」與所有高層／街區／地標建築碰撞箱（boxColliders maxY>=3.2），徹底杜絕樹幹或樹冠穿入任何建築牆面！
function isClearOfBuildingsOnly(x, z, margin = 4.2) {
  if (isInLakeWater(x, z)) return false;
  for (const p of polyColliders) {
    const bb = p.bb;
    if (x >= bb[0] - margin && x <= bb[1] + margin && z >= bb[2] - margin && z <= bb[3] + margin) {
      if (pointInPoly(x, z, p.pts)) return false;
      const pts = p.pts;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [cx, cz] = closestPointOnSegment(x, z, pts[j][0], pts[j][1], pts[i][0], pts[i][1]);
        if (Math.hypot(x - cx, z - cz) < margin) return false;
      }
    }
  }
  for (const b of boxColliders) {
    if (b.maxY < 3.2) continue; // 僅避開建築物與高牆（不誤擋矮花台／車架／圍籬）
    if (x >= b.minX - margin && x <= b.maxX + margin && z >= b.minZ - margin && z <= b.maxZ + margin) {
      return false;
    }
  }
  return true;
}

function isSpotClear(x, z, margin = 4.0) {
  if (x < CAMPUS_INNER_BOUNDS.minX + 6 || x > CAMPUS_INNER_BOUNDS.maxX - 6 || z < CAMPUS_INNER_BOUNDS.minZ + 6 || z > CAMPUS_INNER_BOUNDS.maxZ - 6) return false;
  return isClearOfBuildingsOnly(x, z, margin);
}

// =========================================================================
// 6. 建構真實國立中興大學（NCHU）3D 校園世界
// =========================================================================
const worldGroup = new THREE.Group();
scene.add(worldGroup);

// 大面積雪地基底（涵蓋完整 79 棟校舍、校外四線道、國光路東側女宿區與南側康橋水岸公園）
const groundW = BOUNDS.maxX - BOUNDS.minX + 440;
const groundD = BOUNDS.maxZ - BOUNDS.minZ + 420;
const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(groundW, groundD), matSnowGround);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.position.set((BOUNDS.minX + BOUNDS.maxX) / 2 + 50, 0, (BOUNDS.minZ + BOUNDS.maxZ) / 2 + 45);
groundMesh.receiveShadow = true;
worldGroup.add(groundMesh);

// 工具：把 (x, z) 多邊形轉成 THREE.Shape（搭配 mesh.rotation.x = -Math.PI/2 精準對齊世界座標）
function makeXZShape(pts) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], -pts[i][1]);
  s.closePath();
  return s;
}

// 6.1 建置 79 棟真實 OSM 校園建築（核心地標由對照官方實景與街景照片的 Blender 4.2 GLB 呈現）
const BLENDER_HERO_BUILDINGS = new Set([
  '惠蓀堂', '行政大樓', '國立中興大學圖書館', '學生活動中心', '社管大樓', '小禮堂',
  '化工暨材料大樓', '體育館', 'USB 游泳大學', '綜合大樓', '農環大樓', '雲平樓', '仁齋', '義齋', '禮齋',
  '人文大樓', '理學大樓', '生命科學大樓', '應用科技大樓', '電機大樓', '資訊科學大樓',
  '國農中心', '食品暨生物科技大樓', '作物科學大樓', '理工大樓', '中興大學獸醫教學醫院', '萬年樓',
  '化學系館', '動植物防檢疫大樓', '機械系館', '動物科系館', '生物產業機電大樓',
  '森林系館', '森林二館', '水保系館', '應經一館', '食品農業安全檢測大樓',
  '應經二館A館', '獸醫館', '創新育成中心', '生物科技研究所', '機械二館',
  '食品加工工廠', '水供實驗室', '動物疾病診斷中心',
  '水保二館', '智齋', '永豐商業銀行', '遺傳中心', '應經二館B館', '結構蛋白體中心',
  '精密所', '作物實習館', '混凝土中心', '機械工廠', '森林系V00教室 (階梯教室)', '男宿服務中心'
]);
const MAJOR_SIGN_NAMES = new Set([
  '惠蓀堂', '行政大樓', '國立中興大學圖書館', '社管大樓', '綜合大樓',
  '農環大樓', '理學大樓', '資訊科學大樓', '學生活動中心', '雲平樓',
  '萬年樓', '人文大樓', '電機大樓', '生命科學大樓', '森林系館',
  '機械系館', '化學系館', '作物科學大樓', '化工暨材料大樓', '應用科技大樓', '小禮堂',
  '體育館', 'USB 游泳大學',
  // 東側國光路沿線完整系館與醫院群
  '國農中心', '應經二館A館', '生物科技研究所', '食品暨生物科技大樓',
  '動植物防檢疫大樓', '食品農業安全檢測大樓', '食品加工工廠', '應經一館',
  '水供實驗室', '土木環工大樓', '生物產業機電大樓', '機械二館',
  '動物科系館', '獸醫館', '動物疾病診斷中心', '中興大學獸醫教學醫院'
]);

const gltfLoader = new GLTFLoader();
function loadBlenderModel(url, onLoad) {
  gltfLoader.load(url, (gltf) => {
    const root = gltf.scene;
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m || !m.isMeshStandardMaterial) continue;
          const n = (m.name || '').toLowerCase();
          if (n.includes('glass') || n.includes('win') || m.transparent || m.roughness < 0.32) {
            // 建築玻璃帷幕與窗面：強化冬日晴空環境倒影與真實清透光澤
            m.roughness = Math.min(m.roughness, 0.14);
            m.metalness = Math.max(m.metalness, 0.22);
            m.envMapIntensity = 1.65;
          } else {
            m.envMapIntensity = 0.72;
          }
        }
      }
    });
    onLoad(root);
  }, undefined, (err) => console.warn('GLB load failed:', url, err));
}

function buildCampusBuildings() {
  // 高精細程序化多層樓建築窗格 PBR 貼圖（同步生成 Diffuse + Roughness + Bump 三圖層：窗面高反光倒影、外牆啞光磚縫凹凸、窗台冷氣室外機與微亮室內燈光！）
  const sharedFacadeRoughTex = makeTexture(256, (g, s) => {
    g.fillStyle = '#dadada'; g.fillRect(0, 0, s, s); // 牆面啞光（高 roughness ~0.85）
    const wx = 26, wy = 43, ww = s - 52, wh = s - 89;
    g.fillStyle = '#202020'; g.fillRect(wx, wy, ww, wh); // 玻璃窗高光反射（低 roughness ~0.12）
    g.fillStyle = '#b0b0b0';
    g.fillRect(wx + ww / 2 - 2, wy, 4, wh);
    g.fillRect(wx, wy + wh * 0.26, ww, 3);
  }, 0.25, 0.3125, false);
  const sharedFacadeBumpTex = makeTexture(256, (g, s) => {
    g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#e8e8e8';
    g.fillRect(0, 0, s, 23); g.fillRect(0, s - 19, s, 19); // 突出樓層線板
    g.fillRect(0, 0, 17, s); g.fillRect(s - 17, 0, 17, s); // 突出結構柱
    const wx = 26, wy = 43, ww = s - 52, wh = s - 89;
    g.fillStyle = '#383838'; g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6); // 深陷窗框凹槽
    g.fillStyle = '#f5f5f5'; g.fillRect(wx - 5, wy + wh + 2, ww + 10, 7); // 突出窗台
  }, 0.25, 0.3125, false);

  function makeWindowFacadeMat(baseHex, trimHex, glassTop, glassBot, roughness = 0.88) {
    const tex = makeTexture(512, (g, s) => {
      // 外牆底色與細微二丁掛磁磚縫
      g.fillStyle = baseHex;
      g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(0,0,0,0.075)';
      g.lineWidth = 2;
      for (let y = 0; y < s; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
      for (let x = 0; x < s; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke(); }
      // 樓層水平混凝土遮陽線板（頂部與底部）
      g.fillStyle = trimHex;
      g.fillRect(0, 0, s, 46);
      g.fillRect(0, s - 38, s, 38);
      g.fillStyle = 'rgba(15,23,42,0.20)';
      g.fillRect(0, 46, s, 14); // 線板下立體陰影
      // 左右結構柱
      g.fillStyle = trimHex;
      g.fillRect(0, 0, 34, s);
      g.fillRect(s - 34, 0, 34, s);
      // 雙開大面積藍灰反光玻璃窗＋深陷內框陰影
      const wx = 52, wy = 86, ww = s - 104, wh = s - 178;
      g.fillStyle = '#141e2c';
      g.fillRect(wx - 7, wy - 7, ww + 14, wh + 14);
      const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
      gr.addColorStop(0, glassTop);
      gr.addColorStop(0.55, glassBot);
      gr.addColorStop(1, '#0d1e2e');
      g.fillStyle = gr;
      g.fillRect(wx, wy, ww, wh);
      // 室內百葉窗與微暖教室燈光層次
      g.fillStyle = 'rgba(254,243,199,0.14)';
      g.fillRect(wx + ww * 0.52, wy + wh * 0.28, ww * 0.44, wh * 0.68);
      // 玻璃天空斜反光
      g.fillStyle = 'rgba(255,255,255,0.20)';
      g.beginPath();
      g.moveTo(wx, wy + wh * 0.45); g.lineTo(wx + ww * 0.45, wy); g.lineTo(wx + ww * 0.65, wy); g.lineTo(wx, wy + wh * 0.72);
      g.closePath(); g.fill();
      // 白色鋁窗直橫框
      g.fillStyle = '#e2e8f0';
      g.fillRect(wx + ww / 2 - 4, wy, 8, wh);
      g.fillRect(wx + ww * 0.25 - 2, wy, 4, wh);
      g.fillRect(wx + ww * 0.75 - 2, wy, 4, wh);
      g.fillRect(wx, wy + wh * 0.26, ww, 5);
      // 窗台突出白條與右下角冷氣室外機細節
      g.fillStyle = '#f1f5f9';
      g.fillRect(wx - 10, wy + wh + 4, ww + 20, 14);
      g.fillStyle = '#cbd5e1';
      g.fillRect(wx + ww - 54, wy + wh - 46, 46, 40);
      g.fillStyle = '#475569';
      g.beginPath(); g.arc(wx + ww - 36, wy + wh - 26, 13, 0, Math.PI * 2); g.fill();
    }, 0.25, 0.3125, true);
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughnessMap: sharedFacadeRoughTex,
      bumpMap: sharedFacadeBumpTex,
      bumpScale: 0.14,
      roughness,
      metalness: 0.14,
      envMapIntensity: 1.15
    });
  }

  const matFacadeCream = makeWindowFacadeMat('#e6dfd3', '#f2eee7', '#4e84ad', '#234461', 0.80);
  const matFacadeBrick = makeWindowFacadeMat('#b86557', '#dcd5cb', '#497a9e', '#1f3d56', 0.84);
  const matFacadeGlass = makeWindowFacadeMat('#c8d4de', '#e2e8f0', '#38bdf8', '#164e63', 0.42);
  const matFacadeHall  = makeWindowFacadeMat('#d8cfc2', '#ece7df', '#5a8db4', '#264663', 0.78);

  const styleMatMap = {
    admin: matFacadeBrick,
    brick: matFacadeBrick,
    cream: matFacadeCream,
    glass: matFacadeGlass,
    hall: matFacadeHall,
    round: matFacadeCream
  };

  // 記錄 14 棟真實 OSM 溫室群位置（避免被當成一般混凝土高樓擠出，改用 Blender 透明玻璃溫室！）
  const osmGreenhouseSpots = [];

  for (const b of CAMPUS_DATA.buildings) {
    // 偵測真實溫室區內未命名的 OSM 建築（x ∈ [0, 73], z ∈ [74, 125]）
    const isOsmGreenhouse = !b.name && b.c[0] >= 0 && b.c[0] <= 73 && b.c[1] >= 74 && b.c[1] <= 125;
    if (isOsmGreenhouse) {
      const w = b.bb[1] - b.bb[0];
      const d = b.bb[3] - b.bb[2];
      osmGreenhouseSpots.push({
        x: (b.bb[0] + b.bb[1]) / 2,
        z: (b.bb[2] + b.bb[3]) / 2,
        sx: Math.max(0.65, w / 8.0),
        sz: Math.max(0.65, d / 14.0)
      });
      boxColliders.push({ minX: b.bb[0], maxX: b.bb[1], minZ: b.bb[2], maxZ: b.bb[3], maxY: 5.2 });
      continue;
    }

    // 註冊精確多邊形碰撞（所有真實校舍維持 OSM 碰撞邊界）
    polyColliders.push({ pts: b.pts, bb: b.bb, maxY: b.h + 1.5, name: b.name });

    if (!BLENDER_HERO_BUILDINGS.has(b.name)) {
      const shape = makeXZShape(b.pts);
      const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: b.h, bevelEnabled: false });
      let wallMat = styleMatMap[b.style] || matCream;
      // 依 106 級空拍實景校正「人文大樓」淡粉蜜桃色與「理學大樓」珊瑚粉外牆！
      if (b.name === '人文大樓') wallMat = new THREE.MeshStandardMaterial({ color: '#e3c5bf', roughness: 0.80 });
      else if (b.name === '理學大樓') wallMat = new THREE.MeshStandardMaterial({ color: '#d8958a', roughness: 0.78 });
      const bodyMesh = new THREE.Mesh(bodyGeo, [matSnow, wallMat]);
      bodyMesh.rotation.x = -Math.PI / 2;
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      worldGroup.add(bodyMesh);

      const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.2, bevelSegments: 1 });
      const roofMesh = new THREE.Mesh(roofGeo, matSnow);
      roofMesh.rotation.x = -Math.PI / 2;
      roofMesh.position.y = b.h;
      roofMesh.receiveShadow = true;
      worldGroup.add(roofMesh);

      // 為多層 OSM 校舍自動加上立體屋頂電梯機房＋不鏽鋼水塔（大幅提升天際線寫實度！）
      const bw = b.bb[1] - b.bb[0], bd = b.bb[3] - b.bb[2];
      if (b.h >= 7.5 && bw >= 10 && bd >= 8) {
        const phW = Math.min(5.2, bw * 0.24), phD = Math.min(4.2, bd * 0.24);
        const ph = new THREE.Mesh(new THREE.BoxGeometry(phW, 2.4, phD), matWhiteTrim);
        ph.position.set(b.c[0] - bw * 0.12, b.h + 1.5, b.c[1] - bd * 0.10);
        ph.castShadow = true; ph.receiveShadow = true; worldGroup.add(ph);
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.68, 1.85, 10),
          new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.24, metalness: 0.85, envMapIntensity: 1.4 })
        );
        tank.position.set(b.c[0] + bw * 0.12, b.h + 1.45, b.c[1] + bd * 0.10);
        tank.castShadow = true; worldGroup.add(tank);
      }
    }

    // 主要地標懸浮門牌標示（依 112 年官方校園平面配置圖校正名稱）
    if (b.name && MAJOR_SIGN_NAMES.has(b.name)) {
      const nameAlias = {
        '國立中興大學圖書館': '中興大學圖書館',
        '學生活動中心': '圓廳',
        '雲平樓': '雲平樓 · 學生活動中心',
        'USB 游泳大學': '室內游泳池',
        '應經二館A館': '生管所',
        '生物科技研究所': '生技所',
        '食品暨生物科技大樓': '食科大樓',
        '動植物防檢疫大樓': '防檢大樓',
        '食品農業安全檢測大樓': '食安大樓 · 實習商店',
        '食品加工工廠': '食品生技實習工廠',
        '水供實驗室': '水工實驗室',
        '生物產業機電大樓': '生機大樓',
        '中興大學獸醫教學醫院': '獸醫教學醫院'
      };
      const displayName = nameAlias[b.name] || b.name;
      // 依建築類型配色發光圓點：核心地標(暖橘)、生活美食(琥珀金)、體育休閒(翡翠綠)、一般系館(冰晶天藍)
      const isCore = ['行政大樓', '惠蓀堂', '國立中興大學圖書館', '雲平樓'].includes(b.name);
      const isSport = ['體育館', 'USB 游泳大學'].includes(b.name);
      const isLife = ['學生活動中心'].includes(b.name);
      const accent = isCore ? '#fb923c' : (isLife ? '#f59e0b' : (isSport ? '#34d399' : '#38bdf8'));
      const sprite = makeBuildingTagSprite(displayName, accent, isCore ? 1.12 : 0.96);
      const signY = b.name === '行政大樓' ? 21.5 : (b.name === '惠蓀堂' ? 21.0 : (b.name === '國立中興大學圖書館' ? 28.5 : (b.name === '社管大樓' ? 28.5 : (b.name === '學生活動中心' ? 16.5 : (b.name === '化工暨材料大樓' ? 39.5 : (b.name === '電機大樓' ? 38.0 : (b.name === '中興大學獸醫教學醫院' ? 37.5 : (b.name === '食品農業安全檢測大樓' ? 33.5 : (b.name === '體育館' ? 20.5 : (b.name === 'USB 游泳大學' ? 18.0 : (b.name === '雲平樓' ? 24.5 : b.h + 4.2)))))))))));
      sprite.position.set(b.c[0], signY, b.c[1]);
      worldGroup.add(sprite);
    }
  }

  // 載入對照官方圖庫實景建模的 Blender 4.2 核心地標（全部精準對齊 OBB 中心與尺寸！）
  loadBlenderModel('./models/huisun_hall.glb?v=hq2', (m) => {
    m.position.set(50.4, 0, -118.6);
    m.scale.set(1.12, 1.04, 1.12);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/admin_building.glb?v=aerial2', (m) => {
    m.position.set(-50.5, 0, -56.3);
    m.scale.setScalar(1.04);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/library.glb?v=aerial2', (m) => {
    m.position.set(-49.7, 0, 93.0);
    m.scale.set(1.32, 1.15, 1.22);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/yuanting.glb', (m) => {
    // 精準置中於 Road 152 (x=83.1) 與 Road 147 (x=123.6) 之間，完全不穿圖擋馬路！
    m.position.set(103.6, 0, -128.1);
    m.scale.setScalar(0.98);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/social_mgmt.glb?v=aerial2', (m) => {
    m.position.set(-117.9, 0, 28.6);
    m.scale.set(1.08, 1.02, 1.12);
    worldGroup.add(m);
  });
  // 社管大樓一樓東側靠北「萊爾富 Hi-Life（興大社管門市）」：經典粉紅／白／藍三色招牌＋明亮落地窗＋取暖補給點！
  (function buildSocialMgmtHiLife() {
    const g = new THREE.Group();
    g.position.set(-96.8, 0, 14.5);
    const matPink  = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.38 });
    const matWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 });
    const matBlue  = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.38 });
    const matGlass = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.16, metalness: 0.25, emissive: '#38bdf8', emissiveIntensity: 0.22 });
    // 1F 明亮超商玻璃門面（面朝東側中興湖方向 +X）
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.75, 9.2), matGlass);
    win.position.set(0.0, 1.42, 0); g.add(win);
    // 粉紅／白／藍三色橫向招牌帶
    [
      { y: 3.72, h: 0.28, mat: matPink  },
      { y: 3.46, h: 0.22, mat: matWhite },
      { y: 3.20, h: 0.28, mat: matBlue  }
    ].forEach(b => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, b.h, 9.8), b.mat);
      bar.position.set(0.08, b.y, 0); g.add(bar);
    });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 0.78),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('Hi-Life 萊爾富', '#f8fafc', '#e11d48', 512, 96, 48), roughness: 0.35 })
    );
    sign.rotation.y = Math.PI / 2;
    sign.position.set(0.28, 3.46, 0); g.add(sign);
    const tag = makeBuildingTagSprite('萊爾富 Hi-Life', '#f59e0b', 0.78);
    tag.position.set(1.2, 6.2, 0); g.add(tag);
    worldGroup.add(g);
  })();
  loadBlenderModel('./models/small_auditorium.glb', (m) => {
    m.position.set(134.3, 0, -130.4);
    m.scale.setScalar(0.88);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/chem_mat_building.glb', (m) => {
    m.position.set(17.0, 0, -74.1);
    m.scale.setScalar(1.02);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/teaching_complex.glb', (m) => {
    m.position.set(-146.0, 0, -33.0);
    m.scale.setScalar(1.04);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/ag_env_building.glb', (m) => {
    m.position.set(18.3, 0, 22.2);
    m.scale.set(1.08, 1.02, 1.08);
    worldGroup.add(m);
  });
  // Wave 1 新增 6 棟 Blender 4.2 核心系館建築（精準對齊 OSM 質心與高度！）
  loadBlenderModel('./models/humanities_building.glb', (m) => {
    m.position.set(-119.2, 0, -119.9);
    m.scale.set(1.06, 0.98, 1.04);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/science_building.glb', (m) => {
    m.position.set(132.8, 0, 23.0);
    m.scale.set(1.06, 1.0, 1.04);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/life_science.glb', (m) => {
    m.position.set(23.5, 0, -31.0);
    m.scale.set(1.04, 1.0, 1.04);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/applied_tech.glb', (m) => {
    m.position.set(62.2, 0, -36.1);
    m.scale.set(1.02, 1.0, 1.02);
    worldGroup.add(m);
  });
  // 電機大樓（工學院電機大樓）：真實 9 層樓高（31.5m）、正面朝東（+X），含雙塔樓、中央半圓弧凸出陽台、高空鋼構格子天棚＋圓形採光穹頂、一樓拱廊與東側玻璃門廳！
  loadBlenderModel('./models/electrical_eng.glb?v=9f_east', (m) => {
    m.position.set(62.8, 0, -73.3);
    m.scale.set(1.0, 1.0, 1.0);
    worldGroup.add(m);
  });
  const eeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.72),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('工學院電機大樓', '#c9beb2', '#facc15', 512, 72, 46), roughness: 0.42 })
  );
  eeSign.rotation.y = Math.PI / 2;
  eeSign.position.set(73.02, 6.48, -73.3);
  worldGroup.add(eeSign);
  loadBlenderModel('./models/info_science.glb', (m) => {
    m.position.set(105.5, 0, 11.5);
    m.scale.set(1.03, 1.0, 1.02);
    worldGroup.add(m);
  });
  // Wave 2 新增 6 棟東／南／西側大型 Blender 4.2 系館（累計 27 棟專屬 Blender 校園主建築！）
  loadBlenderModel('./models/intl_ag_center.glb', (m) => {
    m.position.set(180.9, 0, -100.7);
    m.scale.set(1.03, 1.0, 1.04);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/food_biotech.glb', (m) => {
    m.position.set(183.3, 0, -44.0);
    m.scale.set(1.03, 1.0, 1.02);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/crop_science.glb', (m) => {
    m.position.set(63.2, 0, 45.1);
    m.scale.set(1.03, 1.0, 1.03);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/sci_eng_building.glb', (m) => {
    m.position.set(115.8, 0, -85.5);
    m.scale.set(1.03, 1.0, 1.02);
    worldGroup.add(m);
  });
  // 全新「國立中興大學獸醫教學醫院」現代建築（正面朝東 +X 面向國光路：暖棕金圓弧 1-2F 基座＋3F 懸挑深灰圓弧露台白柱＋8F 白灰幾何主塔與頂樓白色大框架！）
  loadBlenderModel('./models/vet_hospital.glb?v=new_east', (m) => {
    m.position.set(204.6, 0, 184.4);
    m.scale.set(1.0, 1.0, 1.0);
    worldGroup.add(m);
  });
  const vhSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 0.78),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('國立中興大學獸醫教學醫院', '#646970', '#ffffff', 768, 72, 44), roughness: 0.42 })
  );
  vhSign.rotation.y = Math.PI / 2;
  vhSign.position.set(217.56, 7.92, 189.2);
  worldGroup.add(vhSign);
  loadBlenderModel('./models/wannian_building.glb', (m) => {
    m.position.set(-134.8, 0, -91.0);
    m.scale.set(1.02, 1.0, 1.02);
    worldGroup.add(m);
  });
  // Wave 3 & Wave 4 新增 15 棟系館精細 Blender 模型（全校累計 42 棟專屬 Blender 主建築！）
  [
    ['./models/chemistry_building.glb', 107.8, 42.5],
    ['./models/quarantine_building.glb', 214.2, -59.9],
    ['./models/mech_eng.glb', 119.4, 77.8],
    ['./models/animal_science.glb', 181.9, 164.9],
    ['./models/bio_mechatronics.glb', 191.9, 86.1],
    ['./models/forestry_1.glb', 113.4, -54.2],
    ['./models/forestry_2.glb', 116.4, -66.3],
    ['./models/soil_water.glb', 119.8, -34.3],
    ['./models/applied_econ_1.glb', 179.6, 3.0],
    ['./models/food_safety.glb?v=9f_mart', 214.0, -23.1],
    ['./models/applied_econ_2a.glb', 183.6, -82.1],
    ['./models/vet_hall.glb', 154.4, 193.6],
    ['./models/innovation_center.glb', 139.9, 107.6],
    ['./models/biotech_inst.glb', 182.7, -67.0],
    ['./models/mech_eng_2.glb', 176.2, 115.8],
    ['./models/food_factory.glb', 185.3, -17.9],
    ['./models/hydro_lab.glb', 208.9, 26.1],
    ['./models/animal_diag.glb', 176.1, 192.6],
    // Final 12 棟補完：全校 57/57 有名稱建築 100% 皆為專屬 Blender 4.2 精細模型！
    ['./models/soil_water_2.glb', 114.6, -20.6],
    ['./models/sinopac_bank.glb', 212.8, -96.9],
    ['./models/genetics_center.glb', 135.5, 48.8],
    ['./models/applied_econ_2b.glb', 209.8, -117.2],
    ['./models/proteomics_center.glb', 31.3, -50.5],
    ['./models/precision_inst.glb', 63.7, 5.3],
    ['./models/crop_practice.glb', 70.6, 149.7],
    ['./models/mech_workshop.glb', 98.3, 91.2],
    ['./models/forestry_v00.glb', 110.2, -82.2],
    ['./models/dorm_service.glb', -137.1, 150.4]
  ].forEach(([url, bx, bz]) => {
    loadBlenderModel(url, (m) => {
      m.position.set(bx, 0, bz);
      m.scale.set(1.02, 1.0, 1.02);
      worldGroup.add(m);
    });
  });

  // 機械二館東側「混凝土科技大樓（混凝土科技研究中心）」：正面朝北（-Z），巨型暖米灰清水混凝土深挑門框＋五層反光玻璃帷幕＋水平金屬遮陽＋東側半圓拱鏤空電梯塔！
  loadBlenderModel('./models/concrete_center.glb?v=tech_north', (m) => {
    m.position.set(196.0, 0, 114.2);
    m.scale.set(1.0, 1.0, 1.0);
    worldGroup.add(m);
  });
  boxColliders.push({ minX: 188.8, maxX: 203.2, minZ: 106.2, maxZ: 122.2, maxY: 23.2 });
  const ctVertSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 7.6),
    new THREE.MeshStandardMaterial({
      map: makeTexture(128, (g, s) => {
        g.fillStyle = '#cec2ae'; g.fillRect(0, 0, s, s);
        g.fillStyle = '#292524'; g.font = '900 11px "Noto Serif TC","Noto Sans TC",serif'; g.textAlign = 'center';
        ['混','凝','土','科','技','研','究','中','心'].forEach((ch, idx) => g.fillText(ch, s / 2, 16 + idx * 13));
      }, 1, 1, true),
      roughness: 0.72
    })
  );
  ctVertSign.rotation.y = -Math.PI / 2;
  ctVertSign.position.set(188.92, 13.8, 110.2);
  worldGroup.add(ctVertSign);
  const ctTag = makeBuildingTagSprite('混凝土科技大樓', '#38bdf8', 0.90);
  ctTag.position.set(196.0, 26.8, 114.2);
  worldGroup.add(ctTag);

  // 校內與西側興大美村路口 6 處 YouBike 2.0 微笑單車站（黃白車柱＋整排微笑單車，嚴格避開道路與建築！）
  loadBlenderModel('./models/youbike_station.glb', (ubTpl) => {
    [
      [-22, -147, 0],
      [88.5, -143.5, 0],
      [-22, 74, 0],
      [-158, 126, 0],
      [-182.2, -79.0, Math.PI / 2], // YouBike 興大美村路口（西門東北角廣場）
      [-182.2, -50.5, Math.PI / 2]  // YouBike 興大美村路口（西門東南角廣場）
    ].forEach(([ux, uz, urot]) => {
      const st = ubTpl.clone(true);
      st.position.set(ux, 0, uz);
      st.rotation.y = urot;
      worldGroup.add(st);
      const hx = Math.abs(Math.sin(urot)) > 0.5 ? 1.1 : 3.2;
      const hz = Math.abs(Math.sin(urot)) > 0.5 ? 3.2 : 1.1;
      boxColliders.push({ minX: ux - hx, maxX: ux + hx, minZ: uz - hz, maxZ: uz + hz, maxY: 2.0 });
    });
  });

  // 校內經典深綠色方向指標牌（6 處主要路口導覽，強化真實校園街景感！）
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.6 });
  function addCampusSignpost(sx, sz, line1, line2, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(sx, 0, sz); grp.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.3, 8), poleMat);
    pole.position.y = 1.65; pole.castShadow = true; grp.add(pole);
    [line1, line2].forEach((txt, idx) => {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.48, 0.08),
        new THREE.MeshStandardMaterial({ map: makeSignTexture(txt, '#14532d', '#f8fafc', 320, 72, 34), roughness: 0.5 })
      );
      board.position.set(idx === 0 ? 0.35 : -0.35, 2.95 - idx * 0.56, 0);
      board.castShadow = true; grp.add(board);
    });
    worldGroup.add(grp);
  }
  addCampusSignpost(-14.5, -15.5, '← 行政大樓 · 社管', '惠蓀堂 · 校門 ↑', 0.2);
  addCampusSignpost(-14.5, 56.5,  '← 圖書館 · 溜冰場', '中興湖 · 鵝島 ↑', -0.2);
  addCampusSignpost( 78.5, -15.5, '← 中興湖 · 化材館', '國農中心 · 東門 →', 0);
  addCampusSignpost(-80.5, -15.5, '← 綜合大樓 · 興大路', '行政大樓 · 惠蓀堂 →', 0.15);
  addCampusSignpost(-66.0, 146.5, '← 田徑場 · 男生宿舍', '籃球場 · 攀岩場 ↓', 0);
  addCampusSignpost( -2.0, -138.0,'← 黑森林 · 人文大樓', '惠蓀堂 · 圓廳 →', 0);
  // 雲平樓（學生活動中心）：真實 L 型 2 層樓雙翼（北翼南北向＋東翼東西向）＋ 中央高聳 45 度立面面向西南角路口！
  loadBlenderModel('./models/yunping_building.glb?v=lshape2f', (m) => {
    m.position.set(-131.3, 0, 95.5);
    m.rotation.y = 0;
    m.scale.setScalar(1.0);
    worldGroup.add(m);
  });

  // 西南側男生宿舍 5 棟（依官方校本部配置圖與 324 興大路街景實照：由北而南為 仁齋／義齋／禮齋／智齋／信齋，暖鵝黃外牆＋深褐直柱＋白色寬大屋簷＋屋頂雙不鏽鋼水塔！）
  const dormSpots = [
    // [cx, cz, sx, sz] — 精準對齊 OSM 仁／義／禮／智齋，並依官方配置圖補齊最南側較寬的「信齋」！
    [-165.2, 158.0, 1.00, 1.00], // 男宿-仁齋
    [-165.8, 182.4, 1.00, 1.00], // 男宿-義齋
    [-166.2, 205.0, 1.00, 1.00], // 男宿-禮齋
    [-166.4, 226.5, 1.00, 1.00], // 男宿-智齋
    [-159.5, 250.5, 1.38, 1.04]  // 男宿-信齋（較寬東延量體，直抵南側水岸綠帶！）
  ];
  loadBlenderModel('./models/student_dorm.glb?v=nchu_5dorms', (dTpl) => {
    dormSpots.forEach(([dx, dz, sx, sz]) => {
      const dm = dTpl.clone(true);
      dm.position.set(dx, 0, dz);
      dm.scale.set(sx, 1.0, sz);
      worldGroup.add(dm);
    });
    const spM = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeSignTexture('男生宿舍 · 仁義禮智信齋', '#334155', '#ffffff', 512, 96, 40), transparent: true
    }));
    spM.position.set(-164, 21.5, 204);
    spM.scale.set(13.5, 2.5, 1);
    worldGroup.add(spM);
    const spW = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeSignTexture('女生宿舍 · 誠樸勤華怡軒', '#9d174d', '#ffffff', 512, 96, 40), transparent: true
    }));
    spW.position.set(278, 18.5, -118);
    spW.scale.set(13.5, 2.5, 1);
    worldGroup.add(spW);
  });
  // 最南側「信齋」完整實體碰撞箱（仁／義／禮／智齋已有 OSM polyColliders）
  boxColliders.push({ minX: -183.5, maxX: -135.5, minZ: 245.5, maxZ: 255.5, maxY: 16.0 });

  // 男生宿舍最西南角落標誌性「高聳混凝土大水塔」（430 興大路實景：六柱斜傾四層框格塔架＋錐托圓筒水箱＋「國立中興大學」字樣＋外側金屬爬梯與平台，總高 24.5m！）
  (function buildMensDormWaterTower() {
    const wt = new THREE.Group();
    wt.position.set(-179.5, 0, 258.8);
    const matWtConc  = new THREE.MeshStandardMaterial({ color: '#dcd7c9', roughness: 0.84 });
    const matWtDark  = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65 });
    const matWtSteel = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.72 });

    // 1) 實心底部六角基座（高 2.6m，含深色檢修門）
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.55, 2.6, 6), matWtConc);
    base.position.y = 1.3; base.castShadow = true; base.receiveShadow = true; wt.add(base);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.25), matWtDark);
    door.position.set(-2.95, 0.9, 0.0); door.rotation.y = Math.PI / 2; wt.add(door);

    // 2) 六支向內斜傾混凝土主柱（y = 2.6..18.2，半徑由 3.15m 收斂至 2.05m）＋ 四層水平橫樑環框！
    const yBot = 2.6, yTop = 18.2, rBot = 3.15, rTop = 2.05;
    const legH = Math.hypot(yTop - yBot, rBot - rTop);
    const tilt = Math.atan2(rBot - rTop, yTop - yBot);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const rMid = (rBot + rTop) * 0.5;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.56, legH + 0.3, 0.56), matWtConc);
      leg.position.set(ca * rMid, (yBot + yTop) * 0.5, sa * rMid);
      leg.rotation.order = 'YXZ';
      leg.rotation.y = -ang;
      leg.rotation.z = tilt;
      leg.castShadow = true; leg.receiveShadow = true;
      wt.add(leg);
    }
    // 四層水平六角橫樑環框
    [5.8, 9.4, 13.0, 16.4].forEach((ry) => {
      const t = (ry - yBot) / (yTop - yBot);
      const rr = rBot + (rTop - rBot) * t;
      for (let i = 0; i < 6; i++) {
        const a1 = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const a2 = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
        const x1 = Math.cos(a1) * rr, z1 = Math.sin(a1) * rr;
        const x2 = Math.cos(a2) * rr, z2 = Math.sin(a2) * rr;
        const bLen = Math.hypot(x2 - x1, z2 - z1);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(bLen, 0.52, 0.44), matWtConc);
        beam.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
        beam.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
        beam.castShadow = true; wt.add(beam);
      }
    });

    // 3) 頂部錐形混凝土托座＋大型圓筒儲水箱（y = 18.0..23.8m）＋ 避雷針
    const corbel = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 2.15, 1.5, 18), matWtConc);
    corbel.position.y = 18.6; corbel.castShadow = true; wt.add(corbel);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 2.95, 4.4, 20), matWtConc);
    drum.position.y = 21.5; drum.castShadow = true; drum.receiveShadow = true; wt.add(drum);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 0.28, 20), matWtConc);
    lid.position.y = 23.8; wt.add(lid);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 2.2, 6), matWtSteel);
    rod.position.y = 24.9; wt.add(rod);

    // 水箱西側「國立中興大學」深藍字樣（面向興大路，還原 430 興大路街景！）
    const wtSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 0.95),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('國立中興大學', '#dcd7c9', '#1e293b', 384, 96, 48), roughness: 0.72 })
    );
    wtSign.rotation.y = -Math.PI / 2;
    wtSign.position.set(-2.98, 21.6, 0); wt.add(wtSign);

    // 4) 南側外側直立鋼製爬梯＋中段／高層檢修平台
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.55, 21.2, 0.14), matWtSteel);
    ladder.position.set(0.3, 13.2, 3.18); wt.add(ladder);
    [13.0, 18.4].forEach((py) => {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 1.25), matWtSteel);
      plat.position.set(0.3, py, 2.95); wt.add(plat);
    });

    worldGroup.add(wt);
    cylColliders.push({ x: -179.5, z: 258.8, r: 3.45, maxY: 25.0 });
  })();

  // 游泳池東北方球場邊「經典圓孔皇冠混凝土大水塔」（96.5, 136.5，依東望西街景實照：四面斜收鏤空圓孔塔身＋頂部外擴皇冠水箱與 8 支外斜尖柱！）＋ 水塔東側「正方形微架高機車停車場」（114.5, 136.5）！
  (function buildPoolNEWaterTowerAndLot() {
    // 1) 經典圓孔皇冠大水塔（四面真實透空圓孔梯形混凝土牆＋頂部外擴杯狀皇冠水箱）
    const pt = new THREE.Group();
    pt.position.set(96.5, 0, 136.5);
    const matWtFrame = new THREE.MeshStandardMaterial({ color: '#c8c3ae', roughness: 0.86 });
    const matWtTank  = new THREE.MeshStandardMaterial({ color: '#787e70', roughness: 0.84 });
    const matWtRib   = new THREE.MeshStandardMaterial({ color: '#bab5a0', roughness: 0.82 });
    const matShed    = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.78 });

    // 建立單面「斜收梯形＋4 層雙排共 8 個真實透空圓孔」的擠出幾何體（透出藍天白雲！）
    const hTower = 17.6, wBot = 5.6, wTop = 3.5;
    const faceShape = new THREE.Shape();
    faceShape.moveTo(-wBot / 2, 0);
    faceShape.lineTo( wBot / 2, 0);
    faceShape.lineTo( wTop / 2, hTower);
    faceShape.lineTo(-wTop / 2, hTower);
    faceShape.closePath();
    [
      { y:  4.5, dx: 1.12, r: 0.72 },
      { y:  8.3, dx: 0.96, r: 0.65 },
      { y: 11.9, dx: 0.80, r: 0.56 },
      { y: 15.1, dx: 0.64, r: 0.46 }
    ].forEach(({ y, dx, r }) => {
      [-dx, dx].forEach((hx) => {
        const hole = new THREE.Path();
        hole.absarc(hx, y, r, 0, Math.PI * 2, true);
        faceShape.holes.push(hole);
      });
    });
    const faceGeo = new THREE.ExtrudeGeometry(faceShape, { depth: 0.44, bevelEnabled: false, curveSegments: 14 });
    faceGeo.translate(0, 0, -0.22);

    const tiltAng = Math.atan2((wBot - wTop) * 0.5, hTower);
    for (let i = 0; i < 4; i++) {
      const sideGrp = new THREE.Group();
      sideGrp.rotation.y = i * (Math.PI / 2);
      const wall = new THREE.Mesh(faceGeo, matWtFrame);
      wall.position.set(0, 0, wBot / 2);
      wall.rotation.x = -tiltAng;
      wall.castShadow = true; wall.receiveShadow = true;
      sideGrp.add(wall);
      pt.add(sideGrp);
    }

    // 頂部外擴杯狀皇冠儲水箱（y = 17.4..22.2m，下窄上寬＋8 支外斜凸出皇冠柱尖！）
    const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 2.28, 4.6, 16), matWtTank);
    tankBody.position.y = 19.8; tankBody.castShadow = true; tankBody.receiveShadow = true; pt.add(tankBody);
    const tankRim = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.22, 0.36, 16), matWtRib);
    tankRim.position.y = 22.1; pt.add(tankRim);
    // 8 支標誌性外斜皇冠肋柱（高出頂緣約 0.9m，呈現街景經典皇冠剪影！）
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const ca = Math.cos(a), sa = Math.sin(a);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.6, 0.36), matWtRib);
      fin.position.set(ca * 2.86, 20.2, sa * 2.86);
      fin.rotation.order = 'YXZ';
      fin.rotation.y = -a;
      fin.rotation.z = -0.20;
      fin.castShadow = true; pt.add(fin);
    }

    // 水塔北側機電鐵皮小屋（還原街景右下角實景配電室）
    const shed = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.6, 3.8), matShed);
    shed.position.set(0.5, 1.3, -5.2); shed.castShadow = true; shed.receiveShadow = true; pt.add(shed);
    worldGroup.add(pt);
    cylColliders.push({ x: 96.5, z: 136.5, r: 3.4, maxY: 23.5 });

    // 2) 水塔東側地下道入口上方「正方形微架高機車停車場」（114.5, 136.5，20m × 20m！）
    const sqLotGrp = new THREE.Group();
    sqLotGrp.position.set(114.5, 0, 136.5);
    const matCurb = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.86 });
    const matPad  = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.88 });
    const curbBase = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.42, 20.6), matCurb);
    curbBase.position.y = 0.21; curbBase.receiveShadow = true; curbBase.castShadow = true; sqLotGrp.add(curbBase);
    const topAsph = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.08, 19.6), matPad);
    topAsph.position.y = 0.44; topAsph.receiveShadow = true; sqLotGrp.add(topAsph);
    // 西側與北側斜坡出入口
    const rampW = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 4.8), matCurb);
    rampW.position.set(-10.8, 0.14, 0); rampW.rotation.z = 0.18; sqLotGrp.add(rampW);
    worldGroup.add(sqLotGrp);
  })();

  // 動物試驗舍 ＋ 大動物試驗中心（室內游泳池東側、農藝實驗地南側）
  loadBlenderModel('./models/animal_barn.glb', (bTpl) => {
    const barn1 = bTpl.clone(true);
    barn1.position.set(116, 0, 202);
    worldGroup.add(barn1);
    const barn2 = bTpl.clone(true);
    barn2.position.set(92, 0, 174);
    barn2.rotation.y = Math.PI / 2;
    barn2.scale.setScalar(0.68);
    worldGroup.add(barn2);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeSignTexture('🐾 動物試驗舍', '#7c2d12', '#ffffff', 380, 96, 44), transparent: true
    }));
    sp.position.set(116, 11.5, 202);
    sp.scale.set(10.5, 2.6, 1);
    worldGroup.add(sp);
  });
  boxColliders.push({ minX: 103.5, maxX: 128.5, minZ: 195.5, maxZ: 208.5, maxY: 8.0 });
  boxColliders.push({ minX: 87.5, maxX: 96.5, minZ: 165.5, maxZ: 182.5, maxY: 6.5 });

  // 穎廬 & 警衛室（黑森林北側，興大路正門西側）
  const yinLu = new THREE.Mesh(new THREE.BoxGeometry(14, 7.5, 9), matCream);
  yinLu.position.set(-60, 3.75, -135); yinLu.castShadow = true; yinLu.receiveShadow = true;
  worldGroup.add(yinLu);
  const yinSnow = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.5, 9.4), matSnow);
  yinSnow.position.set(-60, 7.75, -135); worldGroup.add(yinSnow);
  boxColliders.push({ minX: -67.2, maxX: -52.8, minZ: -139.7, maxZ: -130.3, maxY: 8.0 });

  // 土木環工大樓（依真實座標 188.3, 36.7 補建，補齊東側應經一館與生機大樓之間！）
  const civilBldg = new THREE.Mesh(new THREE.BoxGeometry(28, 16, 18), matCream);
  civilBldg.position.set(188.3, 8.0, 36.7); civilBldg.castShadow = true; civilBldg.receiveShadow = true;
  worldGroup.add(civilBldg);
  const civilSnow = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.6, 18.5), matSnow);
  civilSnow.position.set(188.3, 16.3, 36.7); worldGroup.add(civilSnow);
  const civilSign = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeSignTexture('土木環工大樓', '#1e293b', '#ffffff', 420, 96, 44), transparent: true
  }));
  civilSign.position.set(188.3, 20.5, 36.7); civilSign.scale.set(12.5, 2.7, 1);
  worldGroup.add(civilSign);
  boxColliders.push({ minX: 174.1, maxX: 202.5, minZ: 27.5, maxZ: 45.9, maxY: 16.5 });

  // 棒壘球練習場（田徑場北側）& 高爾夫練習場（體育館南側）綠色防護網
  const cageMat = new THREE.MeshStandardMaterial({ color: '#166534', transparent: true, opacity: 0.32, side: THREE.DoubleSide });
  const batCage = new THREE.Mesh(new THREE.BoxGeometry(18, 4.5, 10), cageMat);
  batCage.position.set(-104, 2.25, 144); worldGroup.add(batCage);
  const golfCage = new THREE.Mesh(new THREE.BoxGeometry(18, 6.5, 12), cageMat);
  golfCage.position.set(32, 3.25, 212); worldGroup.add(golfCage);

  // 康橋人行步橋（依 2024 街景實景照 9 & 10 還原：紅磚微拱橋面＋米白弧形石造橋梁側拱＋黑色直柱扶手＋北側拼花磚廣場＋南岸住宅高樓！）
  const kangGrp = new THREE.Group();
  kangGrp.position.set(-76, 0, 284);
  kangGrp.rotation.y = 0.36;
  const matKangDeck  = new THREE.MeshStandardMaterial({ color: '#8f4742', roughness: 0.86 }); // 紅褐磚／柏油微拱橋面
  const matKangStone = new THREE.MeshStandardMaterial({ color: '#dfd9ce', roughness: 0.82 }); // 米白石造側拱
  const matKangRail  = new THREE.MeshStandardMaterial({ color: '#1b1f24', roughness: 0.48, metalness: 0.45 }); // 黑色金屬欄杆
  const kangSegs = 16, kangLen = 26;
  for (let i = 0; i < kangSegs; i++) {
    const t0 = i / kangSegs, t1 = (i + 1) / kangSegs, tm = (t0 + t1) / 2;
    const z0 = -kangLen / 2 + t0 * kangLen, z1 = -kangLen / 2 + t1 * kangLen;
    const y0 = Math.sin(t0 * Math.PI) * 1.65 + 0.20, y1 = Math.sin(t1 * Math.PI) * 1.65 + 0.20;
    const zm = (z0 + z1) / 2, ym = (y0 + y1) / 2;
    const segLen = Math.hypot(z1 - z0, y1 - y0) + 0.08;
    const slope = Math.atan2(y1 - y0, z1 - z0);
    // 紅褐弧形橋面
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.26, segLen), matKangDeck);
    deck.position.set(0, ym - 0.13, zm); deck.rotation.x = -slope;
    deck.receiveShadow = true; deck.castShadow = true; kangGrp.add(deck);
    // 兩側米白弧形石造橋梁側邊＋黑色直柱欄杆
    [-2.75, 2.75].forEach(rx => {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.78, segLen), matKangStone);
      girder.position.set(rx, ym - 0.06, zm); girder.rotation.x = -slope;
      girder.castShadow = true; kangGrp.add(girder);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, segLen), matKangRail);
      railTop.position.set(rx, ym + 0.96, zm); railTop.rotation.x = -slope; kangGrp.add(railTop);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.76, 0.11), matKangRail);
      post.position.set(rx, ym + 0.56, zm); kangGrp.add(post);
    });
  }
  // 橋頭兩側延伸石造護岸矮牆
  [-13.4, 13.4].forEach(ez => {
    [-4.8, 4.8].forEach(ex => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 0.5), matKangStone);
      wing.position.set(ex, 0.52, ez); wing.castShadow = true; kangGrp.add(wing);
    });
  });
  worldGroup.add(kangGrp);

  // 康橋北側拼花磚廣場＋連接田徑場南端的柏油步道＋水岸低矮綠籬（街景照 7, 8, 9, 10）
  const brickPlazaTex = makeTexture(256, (g, s) => {
    g.fillStyle = '#c8bfb2'; g.fillRect(0, 0, s, s);
    const cols = ['#b8a898', '#c6b4a4', '#a88378', '#cfc7bc'];
    for (let y = 0; y < s; y += 16) {
      for (let x = 0; x < s; x += 32) {
        g.fillStyle = cols[((x / 32 + y / 16) | 0) % cols.length];
        g.fillRect(x + 1, y + 1, 30, 14);
      }
    }
  }, 5, 4, true);
  const kangPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.09, 18),
    new THREE.MeshStandardMaterial({ map: brickPlazaTex, roughness: 0.90 })
  );
  kangPlaza.position.set(-76, 0.045, 263); kangPlaza.receiveShadow = true; worldGroup.add(kangPlaza);
  // 田徑場南端彎道連接至康橋廣場的柏油通路
  const kangConn = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.09, 54), matRoadMajor);
  kangConn.position.set(-73.5, 0.048, 236); kangConn.rotation.y = 0.08; kangConn.receiveShadow = true; worldGroup.add(kangConn);
  // 康橋北岸低矮修剪綠籬
  const matKangHedge = new THREE.MeshStandardMaterial({ color: '#2f5d34', roughness: 0.92 });
  [[-94, 275, 16, 0.32], [-56, 270, 18, 0.28]].forEach(([hx, hz, len, rot]) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(len, 0.85, 1.0), matKangHedge);
    h.position.set(hx, 0.425, hz); h.rotation.y = rot; h.castShadow = true; worldGroup.add(h);
  });

  // --- 西南側男宿大門、中興奶茶亭、高大透視鐵絲圍網與高台溜冰場（依 8 張實景街景照還原！） ---
  // 1. 橘色暖色調「國立中興大學男生宿舍」入口牆（位於男宿服務中心西側 (-150.5, 147)，完全避開道路！）
  const dormGateWall = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 3.6, 0.8),
    new THREE.MeshStandardMaterial({ color: '#e09a6c', roughness: 0.80 })
  );
  dormGateWall.position.set(-150.5, 1.8, 147.0); dormGateWall.castShadow = true;
  worldGroup.add(dormGateWall);
  const dormSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 1.1),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('國立中興大學男生宿舍', '#d98b5b', '#fff7ed', 512, 80, 40), roughness: 0.5 })
  );
  dormSign.rotation.y = Math.PI;
  dormSign.position.set(-150.5, 2.95, 146.55);
  worldGroup.add(dormSign);

  // 2. 傳奇地標「🧋 中興奶茶 Chung Hsing Milk Tea」（依街景照 1：霧黑質感外觀＋圓形綠白招牌＋深色遮雨棚＋門前橘色三角錐連桿！）
  const teaGrp = new THREE.Group();
  teaGrp.position.set(-72, 0, 148);
  const matTeaDark = new THREE.MeshStandardMaterial({ color: '#1e2328', roughness: 0.72 });
  const teaBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.9, 5.2), matTeaDark);
  teaBody.position.y = 1.95; teaBody.castShadow = true; teaBody.receiveShadow = true; teaGrp.add(teaBody);
  // 兩側水泥門框柱
  [-3.25, 3.25].forEach(cx => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.9, 5.35), matWhiteTrim);
    col.position.set(cx, 1.95, 0); teaGrp.add(col);
  });
  // 深色斜出遮雨棚＋屋頂積雪
  const teaAwning = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 2.4), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.6 }));
  teaAwning.position.set(0, 2.75, 3.4); teaAwning.rotation.x = 0.24; teaAwning.castShadow = true; teaGrp.add(teaAwning);
  const teaRoof = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.42, 6.0), new THREE.MeshStandardMaterial({ color: '#272c33', roughness: 0.65 }));
  teaRoof.position.y = 4.05; teaGrp.add(teaRoof);
  const teaSnow = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.25, 5.6), matSnow);
  teaSnow.position.y = 4.35; teaGrp.add(teaSnow);
  // 正面深黑看板＋圓形白綠標誌與 Chung Hsing Milk Tea 字樣
  const teaFascia = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.15),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('🟢 Chung Hsing Milk Tea 中興奶茶', '#181c20', '#e2f5e6', 512, 96, 30), roughness: 0.45 })
  );
  teaFascia.position.set(0, 3.35, 2.65); teaGrp.add(teaFascia);
  const teaWin = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.45, 0.18), new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 0.28, roughness: 0.3 }));
  teaWin.position.set(0, 1.65, 2.62); teaGrp.add(teaWin);
  // 門前排隊用橘色三角錐（街景照 1 實景細節）
  const matCone = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5 });
  [-1.8, 0.4, 2.6].forEach(cx => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 8), matCone);
    cone.position.set(cx, 0.34, 5.4); cone.castShadow = true; teaGrp.add(cone);
  });
  const teaSign = makeBuildingTagSprite('中興奶茶', '#f59e0b', 0.82);
  teaSign.position.set(0, 6.0, 0); teaGrp.add(teaSign);
  worldGroup.add(teaGrp);
  boxColliders.push({ minX: -75.6, maxX: -68.4, minZ: 145.2, maxZ: 151.0, maxY: 4.5 });

  // 2b. 男宿服務中心一樓「全家 FamilyMart」經典藍白綠招牌（實景興大男宿全家取暖補給點！）
  const fmGrp = new THREE.Group();
  fmGrp.position.set(-137.0, 0, 150.5);
  const fmStripe1 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 0.20), new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.4 }));
  fmStripe1.position.set(0, 3.65, -3.15); fmGrp.add(fmStripe1);
  const fmStripe2 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.24, 0.20), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
  fmStripe2.position.set(0, 3.39, -3.15); fmGrp.add(fmStripe2);
  const fmStripe3 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 0.20), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 }));
  fmStripe3.position.set(0, 3.13, -3.15); fmGrp.add(fmStripe3);
  const fmBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 0.78),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('FamilyMart 全家', '#f8fafc', '#0284c7', 512, 84, 42), roughness: 0.38 })
  );
  fmBoard.rotation.y = Math.PI;
  fmBoard.position.set(0, 3.40, -3.28); fmGrp.add(fmBoard);
  const fmTag = makeBuildingTagSprite('全家 FamilyMart', '#f59e0b', 0.80);
  fmTag.position.set(0, 7.6, 0); fmGrp.add(fmTag);
  worldGroup.add(fmGrp);

  // 3. 透視菱形鐵絲圍網（還原田徑場北側與籃球場四周 4.2m 高大運動圍網，看得到場內又超有實感！）
  const chainTex = makeTexture(128, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.strokeStyle = 'rgba(215, 226, 236, 0.72)';
    g.lineWidth = 3;
    for (let i = -s; i < s * 2; i += 22) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke();
      g.beginPath(); g.moveTo(i + s, 0); g.lineTo(i, s); g.stroke();
    }
  }, 16, 3, true);
  const matChainLink = new THREE.MeshStandardMaterial({
    map: chainTex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, roughness: 0.5
  });
  const matFencePole = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.45, metalness: 0.6 });

  function addSportsFence(x1, z1, x2, z2, height = 4.2) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const rotY = Math.atan2(x2 - x1, z2 - z1);
    // 低矮水泥底座 + 透視鐵絲網面 + 每 6m 鍍鋅鋼柱
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.45, len), matWhiteTrim);
    curb.position.set(cx, 0.225, cz); curb.rotation.y = rotY; worldGroup.add(curb);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, height - 0.45), matChainLink);
    mesh.position.set(cx, 0.45 + (height - 0.45) / 2, cz);
    mesh.rotation.y = rotY + Math.PI / 2;
    worldGroup.add(mesh);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), matFencePole);
    topBar.position.set(cx, height, cz); topBar.rotation.y = rotY; worldGroup.add(topBar);
    const nPosts = Math.max(2, Math.round(len / 6));
    for (let i = 0; i <= nPosts; i++) {
      const t = i / nPosts;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, height, 6), matFencePole);
      p.position.set(x1 + (x2 - x1) * t, height / 2, z1 + (z2 - z1) * t);
      worldGroup.add(p);
    }
  }
  // 田徑場北側沿路高大鐵絲圍網（退縮至 z=146.2 避開路緣並預留入口）
  addSportsFence(-132, 146.2, -108, 146.2, 4.2);
  addSportsFence(-98, 146.2, -77, 146.2, 4.2);
  // 南側籃球場外圍透視鐵絲圍網（精準貼合 C00 外框 x∈[-54.4,-9.9], z∈[148.0,187.9]，完全不穿球場並留寬闊出入口！）
  addSportsFence(-54.4, 148.0, -34.0, 148.0, 4.2);
  addSportsFence(-26.0, 148.0, -9.9, 148.0, 4.2);
  addSportsFence(-54.4, 148.0, -54.4, 187.9, 4.2);
  addSportsFence(-9.9, 148.0, -9.9, 165.0, 4.2);
  addSportsFence(-9.9, 172.0, -9.9, 187.9, 4.2);
  addSportsFence(-54.4, 187.9, -36.0, 187.9, 4.2);
  addSportsFence(-28.0, 187.9, -9.9, 187.9, 4.2);

  // 4. 高台水泥「中興大學溜冰場」（精準對齊 OSM C25 尺寸 17.8m×13.4m，位於 (-28.5, 131.3)，完全不撞西側籃球場 C26！）
  const rinkGrp = new THREE.Group();
  rinkGrp.position.set(-28.5, 0, 131.3);
  const rinkBase = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.85, 13.4), new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.85 }));
  rinkBase.position.y = 0.425; rinkBase.castShadow = true; rinkBase.receiveShadow = true; rinkGrp.add(rinkBase);
  const rinkTop = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.08, 12.8), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55 }));
  rinkTop.position.y = 0.88; rinkTop.receiveShadow = true; rinkGrp.add(rinkTop);
  // 銀色雙層圍欄管
  [1.25, 1.65].forEach(ry => {
    [-6.5, 6.5].forEach(rz => {
      const rLong = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.06, 0.06), matFencePole);
      rLong.position.set(0, ry, rz); rinkGrp.add(rLong);
    });
    [-8.7, 8.7].forEach(rx => {
      const rShort = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 13.0), matFencePole);
      rShort.position.set(rx, ry, 0); rinkGrp.add(rShort);
    });
  });
  worldGroup.add(rinkGrp);
  // 南側運動園區核心地標：田徑場、體育館、游泳池館、農藝溫室群
  loadBlenderModel('./models/athletic_track.glb?v=east2', (m) => {
    m.position.set(-105, 0, 184);
    m.scale.setScalar(1.02);
    worldGroup.add(m);
    const sp = makeBuildingTagSprite('中興大學田徑場', '#34d399', 1.05);
    sp.position.set(-105, 11.5, 184);
    worldGroup.add(sp);
  });
  // 田徑場東側看台碰撞（依實景照 2, 3, 6, 8 位於東側面對跑道！）
  boxColliders.push({ minX: -81.5, maxX: -71.5, minZ: 159, maxZ: 209, maxY: 7.4 });

  // 5. 傳奇地標「🧗 中興大學攀岩場」（精準貼合 OSM C04 輪廓 (-60.15, 215.2)，尺寸 4.4m×8.0m，完全不撞西側道路與東側排球場！）
  const climbGrp = new THREE.Group();
  climbGrp.position.set(-60.15, 0, 215.2);
  const matClimbStone = new THREE.MeshStandardMaterial({ color: '#9c968b', roughness: 0.90 });
  const matGreenCurb  = new THREE.MeshStandardMaterial({ color: '#1e4d2b', roughness: 0.85 });
  // 高聳 11.5m 混凝土攀岩塔主體＋上方經典懸挑倒角塊體
  const climbLower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.6, 3.6), matClimbStone);
  climbLower.position.set(0.3, 3.8, -0.6); climbLower.castShadow = true; climbLower.receiveShadow = true; climbGrp.add(climbLower);
  const climbUpper = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.9, 4.0), matClimbStone);
  climbUpper.position.set(-0.1, 9.55, -0.6); climbUpper.castShadow = true; climbGrp.add(climbUpper);
  const climbTopRail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 4.0), matChainLink);
  climbTopRail.position.set(-0.1, 11.95, -0.6); climbGrp.add(climbTopRail);
  const climbSnow = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 3.8), matSnow);
  climbSnow.position.set(-0.1, 11.6, -0.6); climbGrp.add(climbSnow);
  // 岩壁彩色岩點
  const holdCols = ['#ef4444', '#f59e0b', '#3b82f6', '#22c55e', '#eab308'];
  for (let i = 0; i < 20; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), new THREE.MeshStandardMaterial({ color: holdCols[i % holdCols.length], roughness: 0.6 }));
    h.position.set(i > 12 ? -1.92 : -1.02, 1.4 + (i * 0.48), ((i * 1.13) % 3.0) - 2.1);
    climbGrp.add(h);
  }
  // 圍欄內白色器材室（街景照 6）
  const climbShed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.1, 2.2), matWhiteTrim);
  climbShed.position.set(0.4, 1.05, 2.5); climbShed.castShadow = true; climbGrp.add(climbShed);
  // 深綠色水泥圍牆基座（精準 4.4m×8.0m）
  [[-2.2, 0, 0.28, 8.0], [2.2, 0, 0.28, 8.0], [0, -4.0, 4.5, 0.28], [0, 4.0, 4.5, 0.28]].forEach(([cx, cz, cw, cd]) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.65, cd), matGreenCurb);
    curb.position.set(cx, 0.325, cz); curb.castShadow = true; climbGrp.add(curb);
  });
  const climbSign = makeBuildingTagSprite('中興大學攀岩場', '#34d399', 0.92);
  climbSign.position.set(0, 14.0, 0); climbGrp.add(climbSign);
  worldGroup.add(climbGrp);
  // 攀岩場四周鐵絲網（精準貼合 C04: x∈[-62.35,-57.95], z∈[211.2,219.2]，0 撞車道、0 撞排球場！）
  addSportsFence(-62.35, 211.2, -62.35, 219.2, 4.0);
  addSportsFence(-62.35, 211.2, -57.95, 211.2, 4.0);
  addSportsFence(-57.95, 211.2, -57.95, 219.2, 4.0);
  addSportsFence(-62.35, 219.2, -57.95, 219.2, 4.0);
  boxColliders.push({ minX: -62.4, maxX: -57.9, minZ: 211.1, maxZ: 219.3, maxY: 12.0 });

  loadBlenderModel('./models/gymnasium.glb', (m) => {
    m.position.set(36.1, 0, 179.4);
    m.rotation.y = Math.PI / 2;
    m.scale.set(1.16, 1.06, 1.12);
    worldGroup.add(m);
  });
  loadBlenderModel('./models/swimming_pool.glb', (m) => {
    m.position.set(69.0, 0, 184.0);
    m.rotation.y = Math.PI / 2;
    m.scale.set(1.42, 1.08, 1.12);
    worldGroup.add(m);
  });

  // 溫室區：直接對齊 14 棟真實 OSM 溫室輪廓擺放 Blender 玻璃溫室（不再與混凝土塊重疊！）＋ 攀岩場南側路旁溫室（街景照 7）
  loadBlenderModel('./models/greenhouse.glb', (ghTpl) => {
    osmGreenhouseSpots.forEach(({ x, z, sx, sz }) => {
      const gh = ghTpl.clone(true);
      gh.position.set(x, 0, z);
      gh.scale.set(sx, 1.0, sz);
      worldGroup.add(gh);
    });
    const southRoadGh = ghTpl.clone(true);
    southRoadGh.position.set(-55, 0, 232);
    southRoadGh.scale.set(0.95, 0.9, 0.85);
    worldGroup.add(southRoadGh);
    const sp = makeBuildingTagSprite('溫室區', '#34d399', 0.92);
    sp.position.set(36, 9.2, 98);
    worldGroup.add(sp);
  });

  // 農藝系實驗地（依官方地圖：位於室內游泳池東側之實驗農田區塊）
  const farmSoilMat = new THREE.MeshStandardMaterial({ color: '#6b5340', roughness: 0.94 });
  const farmCropMat = new THREE.MeshStandardMaterial({ color: '#4d7c4a', roughness: 0.90 });
  for (let r = 0; r < 4; r++) {
    const plot = new THREE.Mesh(new THREE.BoxGeometry(28, 0.14, 5.5), farmSoilMat);
    plot.position.set(112, 0.07, 152 + r * 9.0);
    plot.receiveShadow = true;
    worldGroup.add(plot);
    const crop = new THREE.Mesh(new THREE.BoxGeometry(26, 0.32, 3.6), farmCropMat);
    crop.position.set(112, 0.24, 152 + r * 9.0);
    worldGroup.add(crop);
  }

  // 南側舊旱溪／康橋水岸（直接依據 OSM 真實蜿蜒河道多邊形建置，延伸至東側正義街／南門路58巷！）
  const riverNorthBank = [
    [-210, 338], [-178, 330], [-145, 315], [-122, 304], [-100, 290], [-83, 282], [-69, 275],
    [-47, 268], [-22, 263], [8, 247], [40, 247], [96, 232], [128, 235],
    [162, 242], [206, 246], [252, 245], [305, 246], [365, 246]
  ];
  const riverSouthBank = [
    [365, 257], [305, 257], [252, 256], [206, 256], [162, 250], [128, 243], [96, 241],
    [40, 256], [8, 261], [-22, 274], [-47, 280], [-69, 288], [-83, 295],
    [-100, 303], [-122, 312], [-145, 325], [-178, 342], [-210, 350]
  ];
  const riverPoly = [...riverNorthBank, ...riverSouthBank];
  const riverMat = new THREE.MeshStandardMaterial({ color: '#217e9e', roughness: 0.16, metalness: 0.30, transparent: true, opacity: 0.90 });
  const riverMesh = new THREE.Mesh(new THREE.ShapeGeometry(makeXZShape(riverPoly)), riverMat);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.position.y = 0.08;
  worldGroup.add(riverMesh);

  // 西北與北側綠川溪流（依 Google Maps 實景：南段過忠明南路後明顯向西繞過興大路西側民宅；北段過學府路橋後，於行人天橋處 x≈45 立刻北轉！）
  const greenRiverPoly = [
    [-234, 325], [-238, 255], [-236, 185], [-222, 146], [-212, 128], [-212, -135], [-202, -176], [-174, -206], [-116, -209], [-98, -200], [28, -200], [44, -216], [52, -268],
    [62, -268], [54, -210], [36, -190], [-98, -190], [-116, -199], [-168, -196], [-192, -170], [-202, -132], [-202, 128], [-212, 148], [-226, 188], [-228, 255], [-224, 325]
  ];
  const greenRiverMesh = new THREE.Mesh(new THREE.ShapeGeometry(makeXZShape(greenRiverPoly)), riverMat);
  greenRiverMesh.rotation.x = -Math.PI / 2;
  greenRiverMesh.position.y = 0.08;
  worldGroup.add(greenRiverMesh);

  // 北側綠川兩岸水泥護岸＋深色河濱欄杆（對齊學府路橋 x=-7.6，並於天橋北轉處 x=34 止步！）
  const matCanalBank = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });
  const matCanalRail = new THREE.MeshStandardMaterial({ color: '#272c35', roughness: 0.50, metalness: 0.55 });
  [[-98, -16.0], [0.8, 34.0]].forEach(([xA, xB]) => {
    const len = xB - xA, midX = (xA + xB) / 2;
    [-189.6, -200.4].forEach(bz => {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(len, 0.32, 0.75), matCanalBank);
      bank.position.set(midX, 0.16, bz); bank.receiveShadow = true; worldGroup.add(bank);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.08), matCanalRail);
      rail.position.set(midX, 1.02, bz); worldGroup.add(rail);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), matCanalRail);
      midRail.position.set(midX, 0.62, bz); worldGroup.add(midRail);
    });
  });
  // 西北角頂橋兩側綠川護岸與欄杆（x∈[-168, -132] 與 [-120, -115]，z=-198.6 / -209.4）
  [[-168, -132.0], [-120.0, -115.0]].forEach(([xA, xB]) => {
    const len = xB - xA, midX = (xA + xB) / 2;
    [-198.6, -209.4].forEach(bz => {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(len, 0.32, 0.75), matCanalBank);
      bank.position.set(midX, 0.16, bz); bank.receiveShadow = true; worldGroup.add(bank);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.08), matCanalRail);
      rail.position.set(midX, 1.02, bz); worldGroup.add(rail);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), matCanalRail);
      midRail.position.set(midX, 0.62, bz); worldGroup.add(midRail);
    });
  });

  // 大門口學府路跨綠川水泥橋雙側方柱欄杆（x = -15.4 與 x = 0.2，精準對齊學府路中心 x = -7.6！）
  const matBridgeConc = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.80 });
  [-15.4, 0.2].forEach(bx => {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 13.6), matBridgeConc);
    walk.position.set(bx, 0.11, -195.0); walk.receiveShadow = true; worldGroup.add(walk);
    [0.58, 0.96].forEach(ry => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 13.4), matBridgeConc);
      beam.position.set(bx + (bx < -7.6 ? -0.55 : 0.55), ry, -195.0); beam.castShadow = true; worldGroup.add(beam);
    });
    for (let pi = 0; pi <= 5; pi++) {
      const pz = -201.4 + pi * 2.56;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.12, 0.36), matBridgeConc);
      post.position.set(bx + (bx < -7.6 ? -0.55 : 0.55), 0.56, pz); post.castShadow = true; worldGroup.add(post);
    }
  });

  // 西北角「頂橋」跨綠川橋樑＋北延銜接永東街道路（位於興大路西北轉彎前 x = -126.0，北跨綠川直抵永東街！）
  (function buildDingqiaoBridge() {
    const bx = -126.0;
    const matBridgeRoad = new THREE.MeshStandardMaterial({ color: '#3b4252', roughness: 0.88 });
    const matYLine = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.72 });
    // 橋面與引道（自興大路北緣 z=-181.5 跨過綠川一路銜接永東街 z=-228）
    const deck = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.16, 48.0), matBridgeRoad);
    deck.position.set(bx, 0.085, -205.0); deck.receiveShadow = true; worldGroup.add(deck);
    // 中央雙黃線
    [-0.16, 0.16].forEach(ox => {
      const yl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 42.0), matYLine);
      yl.position.set(bx + ox, 0.175, -205.0); worldGroup.add(yl);
    });
    // 永東街橫向連接道路（z = -224.0）
    const ydRoad = new THREE.Mesh(new THREE.BoxGeometry(145.0, 0.10, 9.0), matBridgeRoad);
    ydRoad.position.set(-108.0, 0.055, -224.0); ydRoad.receiveShadow = true; worldGroup.add(ydRoad);
    // 頂橋雙側水泥人行道與橋樑護欄（z ∈ [-211.5, -197.5]）
    [-5.4, 5.4].forEach(ox => {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 14.5), matBridgeConc);
      walk.position.set(bx + ox, 0.13, -204.2); walk.receiveShadow = true; worldGroup.add(walk);
      const edgeX = bx + ox + (ox < 0 ? -0.45 : 0.45);
      [0.56, 0.96].forEach(ry => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 14.2), matBridgeConc);
        rail.position.set(edgeX, ry, -204.2); rail.castShadow = true; worldGroup.add(rail);
      });
      for (let pi = 0; pi <= 5; pi++) {
        const pz = -211.0 + pi * 2.72;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.12, 0.32), matBridgeConc);
        post.position.set(edgeX, 0.56, pz); post.castShadow = true; worldGroup.add(post);
      }
    });
  })();

  // 惠蓀堂東北側興大路「45° 斜跨玻璃景觀行人天橋」（全結構節點精準焊接整合：主橋＋南端大圓弧迴旋坡道＋東延緩坡＋西南階梯＋北側向東人行道樓梯＋西北復新公園 Z 字折疊下坡！）
  (function buildXingdaSkybridge() {
    const deckY = 5.2, deckW = 3.4;
    const matGirder   = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.65, metalness: 0.25 });
    const matDeck     = new THREE.MeshStandardMaterial({ color: '#7b8794', roughness: 0.84 });
    const matSteel    = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.38, metalness: 0.70 });
    const matGlassB   = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.44 });
    const matPier     = new THREE.MeshStandardMaterial({ color: '#a8b1bc', roughness: 0.82 });
    const matWoodSlat = new THREE.MeshStandardMaterial({ color: '#6b4e35', roughness: 0.82 });
    const sign50Tex   = makeSignTexture('5.0', '#ffffff', '#1e293b', 128, 128, 52);
    const matSign50   = new THREE.MeshStandardMaterial({ map: sign50Tex, roughness: 0.45 });
    const matSignR    = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.48 });

    // 共用整合建構器：斜坡段（起終點精準相接，無縫無斷裂！）
    const addRampSeg = (x1, y1, z1, x2, y2, z2, rw = 2.6) => {
      const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
      const hLen = Math.hypot(dx, dz), fullLen = Math.hypot(hLen, dy);
      const yaw = Math.atan2(dz, dx), pitch = Math.atan2(dy, hLen);
      const sg = new THREE.Group();
      sg.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
      sg.rotation.y = -yaw;
      const sl = new THREE.Mesh(new THREE.BoxGeometry(fullLen + 0.35, 0.40, rw), matGirder);
      sl.rotation.z = pitch; sl.castShadow = true; sl.receiveShadow = true; sg.add(sl);
      [-rw / 2 + 0.08, rw / 2 - 0.08].forEach(oz => {
        const rl = new THREE.Mesh(new THREE.BoxGeometry(fullLen + 0.25, 0.96, 0.08), matSteel);
        rl.position.set(0, 0.66, oz); rl.rotation.z = pitch; sg.add(rl);
      });
      worldGroup.add(sg);
    };

    // 共用整合建構器：實體樓梯段（含斜樑底板＋逐階踏步＋雙側金屬管扶手，絕不浮空！）
    const addStairFlight = (x1, y1, z1, x2, y2, z2, sw = 2.8, steps = 12) => {
      addRampSeg(x1, y1 - 0.16, z1, x2, y2 - 0.16, z2, sw);
      const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
      const yaw = Math.atan2(dz, dx);
      const stepLen = Math.hypot(dx, dz) / steps;
      for (let i = 0; i < steps; i++) {
        const f = (i + 0.5) / steps;
        const st = new THREE.Mesh(new THREE.BoxGeometry(stepLen + 0.12, 0.22, sw - 0.18), matDeck);
        st.position.set(x1 + dx * f, y1 + dy * f + 0.05, z1 + dz * f);
        st.rotation.y = -yaw; st.receiveShadow = true; worldGroup.add(st);
      }
    };

    // 共用節點圓盤平台＋支撐圓柱（確保每個轉折、分岔節點都實體密合！）
    const addHub = (hx, hy, hz, r = 2.5, withPier = true) => {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.46, 20), matDeck);
      hub.position.set(hx, hy, hz); hub.castShadow = true; hub.receiveShadow = true; worldGroup.add(hub);
      if (withPier && hy > 0.6) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.52, hy, 16), matPier);
        col.position.set(hx, hy * 0.5, hz); col.castShadow = true; worldGroup.add(col);
      }
    };

    // 1. 主橋體（東南起點 S=(67,-164) -> 北側人行道節點 M=(46,-185) -> 西北復新公園 N=(37,-194)，45° 斜跨全長 42.4m）
    const spanLen = 42.4;
    const bridgeGrp = new THREE.Group();
    bridgeGrp.position.set(52.0, 0, -179.0);
    bridgeGrp.rotation.y = Math.PI * 0.25;
    const girder = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.72, spanLen), matGirder);
    girder.position.y = deckY; girder.castShadow = true; girder.receiveShadow = true; bridgeGrp.add(girder);
    [-deckW / 2 + 0.08, deckW / 2 - 0.08].forEach(ox => {
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.98, spanLen - 0.6), matGlassB);
      glass.position.set(ox, deckY + 1.34, 0); bridgeGrp.add(glass);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, spanLen), matSteel);
      topRail.position.set(ox, deckY + 2.34, 0); bridgeGrp.add(topRail);
      for (let i = 0; i <= 20; i++) {
        const mz = -spanLen * 0.5 + 0.3 + (spanLen - 0.6) * (i / 20);
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.08, 0.10), matSteel);
        mullion.position.set(ox, deckY + 1.34, mz); bridgeGrp.add(mullion);
      }
      const sRim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 20), matSignR);
      sRim.rotation.z = Math.PI / 2;
      sRim.position.set(ox + (ox > 0 ? 0.10 : -0.10), deckY + 0.18, 6.5); bridgeGrp.add(sRim);
      const sFace = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.11, 20), matSign50);
      sFace.rotation.z = Math.PI / 2;
      sFace.position.set(ox + (ox > 0 ? 0.11 : -0.11), deckY + 0.18, 6.5); bridgeGrp.add(sFace);
    });
    worldGroup.add(bridgeGrp);

    // 三座主橋節點平台＋漸縮圓形水泥巨柱（還原最新街景照的圓弧形水泥大柱！）
    addHub(67.0, deckY, -164.0, 2.7, true); // S: 南側惠蓀堂橋頭樞紐
    addHub(46.0, deckY, -185.0, 2.5, true); // M: 北側興大路人行道橋墩樞紐
    addHub(37.0, deckY, -194.0, 2.5, true); // N: 西北側復新公園橋頭樞紐

    // 2. 南側樞紐 S=(67, 5.2, -164) 精準焊接三條路徑：
    // (2a) 西南側寬敞水泥階梯（S -> (55.5, 0.12, -161.2)）
    addStairFlight(67.0, deckY, -164.0, 55.5, 0.12, -161.2, 3.0, 14);
    // (2b) 大圓弧迴旋無障礙坡道（精準從 S=(67, 5.2, -164) 出發 -> 東頂點 E=(93, 2.6, -158) -> 折返落地 (68, 0.12, -154.2)）
    const loopNodes = [
      [67.0, 5.20, -164.0], [74.5, 4.75, -163.8], [82.0, 4.20, -162.8], [88.5, 3.45, -161.0],
      [93.0, 2.60, -158.0], [92.2, 2.05, -155.0], [86.5, 1.45, -153.4], [78.0, 0.80, -153.2],
      [68.0, 0.12, -154.2]
    ];
    for (let i = 0; i < loopNodes.length - 1; i++) {
      const a = loopNodes[i], b = loopNodes[i + 1];
      addRampSeg(a[0], a[1], a[2], b[0], b[1], b[2], 2.7);
      if (i > 0 && i % 2 === 0 && a[1] > 0.7) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, a[1], 12), matPier);
        col.position.set(a[0], a[1] * 0.5, a[2]); col.castShadow = true; worldGroup.add(col);
      }
    }
    // (2c) 東側延伸緩降無障礙坡道（精準從東頂點節點 E=(93, 2.6, -158) 向東延伸至草坪 (113.5, 0.12, -157.5)！）
    addHub(93.0, 2.60, -158.0, 2.1, true);
    addRampSeg(93.0, 2.60, -158.0, 113.5, 0.12, -157.5, 2.5);
    [100, 107].forEach((cx, ci) => {
      const ch = ci === 0 ? 1.75 : 0.92;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, ch, 10), matPier);
      col.position.set(cx, ch * 0.5, -157.7); col.castShadow = true; worldGroup.add(col);
    });

    // 3. 北側人行道向東樓梯（依最新街景照！自北側橋墩樞紐 M=(46, 5.2, -185) 轉折向東兩段式下至北側人行道 (60, 0.12, -185)！）
    addStairFlight(46.0, deckY, -185.0, 52.8, 2.65, -185.0, 2.5, 9);
    addHub(53.4, 2.65, -185.0, 1.8, true);
    addStairFlight(54.0, 2.65, -185.0, 60.5, 0.12, -185.0, 2.5, 9);

    // 4. 西北側復新公園「Z 字形折疊無障礙下坡」（精準自 N=(37, 5.2, -194) 出發，兩座木格柵折返平台與三段斜坡無縫銜接！）
    const addSwitchLanding = (lx, ly, lz, rotY) => {
      const ld = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.42, 4.2), matDeck);
      ld.position.set(lx, ly, lz); ld.rotation.y = rotY; ld.castShadow = true; worldGroup.add(ld);
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.4, Math.max(0.4, ly - 0.2), 4.0), matWoodSlat);
      base.position.set(lx, (ly - 0.2) * 0.5, lz); base.rotation.y = rotY; base.castShadow = true; worldGroup.add(base);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.0, 0.10), matSteel);
      rail.position.set(lx, ly + 0.68, lz); rail.rotation.y = rotY; worldGroup.add(rail);
    };
    addRampSeg(37.0, deckY, -194.0, 27.5, 3.4, -203.5, 2.4);
    addSwitchLanding(27.5, 3.4, -204.5, Math.PI * 0.25);
    addRampSeg(29.2, 3.4, -206.2, 38.2, 1.7, -197.2, 2.4);
    addSwitchLanding(38.2, 1.7, -196.2, Math.PI * 0.25);
    addRampSeg(36.5, 1.7, -194.5, 28.0, 0.12, -203.0, 2.4);
  })();

  // 沿河彎曲的康橋水岸拼花磚步道＋經典「橘紅立柱＋青藍雕花鐵板＋黑色扶手」水岸欄杆（還原實景影片 Sheet 3 經典河濱風貌！）
  const matRiverWalk   = new THREE.MeshStandardMaterial({ map: brickPlazaTex, roughness: 0.90 });
  const matRailOrange  = new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.62, metalness: 0.25 });
  const matRailTurq    = new THREE.MeshStandardMaterial({ color: '#38a3b8', roughness: 0.55, metalness: 0.20 });
  const matRailBlack   = new THREE.MeshStandardMaterial({ color: '#181c20', roughness: 0.45, metalness: 0.45 });
  for (let i = 0; i < riverNorthBank.length - 1; i++) {
    const [x1, z1] = riverNorthBank[i], [x2, z2] = riverNorthBank[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    const rotY = Math.atan2(x2 - x1, z2 - z1);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, len + 1.2), matRiverWalk);
    walk.position.set(mx, 0.06, mz - 4.2);
    walk.rotation.y = rotY;
    walk.receiveShadow = true;
    worldGroup.add(walk);
    // 避開康橋人行橋頭開口 (-76, 284)，其餘河岸全程設置橘紅＋青藍雕花水岸欄杆
    if (Math.hypot(mx - (-76), mz - 284) > 15) {
      const railGrp = new THREE.Group();
      railGrp.position.set(mx, 0, mz - 2.3);
      railGrp.rotation.y = rotY;
      // 青藍色雕花護欄面板
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, len), matRailTurq);
      panel.position.y = 0.52; railGrp.add(panel);
      // 黑色上方扶手
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, len), matRailBlack);
      topBar.position.y = 1.02; topBar.castShadow = true; railGrp.add(topBar);
      // 橘紅色金屬立柱（每 4.5m 一根）
      const nPosts = Math.max(2, Math.round(len / 4.5));
      for (let p = 0; p <= nPosts; p++) {
        const pz = -len / 2 + (len * p) / nPosts;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.04, 0.18), matRailOrange);
        post.position.set(0, 0.52, pz); post.castShadow = true; railGrp.add(post);
      }
      worldGroup.add(railGrp);
    }
  }

  // 校園東、西、南側圍牆（矮磚石牆基＋積雪壓頂＋深色金屬欄杆＋每 8m 牆柱，依官方地圖預留各側門開口）
  const matWallBase = new THREE.MeshStandardMaterial({ color: '#c4b8a6', roughness: 0.88 });
  const matPillar   = new THREE.MeshStandardMaterial({ color: '#e8e2d8', roughness: 0.80 });
  const matIron     = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.45 });

  function addWallRun(x1, z1, x2, z2, gaps = []) {
    const isHorizontal = Math.abs(z2 - z1) < 0.01;
    const start = isHorizontal ? Math.min(x1, x2) : Math.min(z1, z2);
    const end   = isHorizontal ? Math.max(x1, x2) : Math.max(z1, z2);
    const sortedGaps = [...gaps].sort((a, b) => a[0] - b[0]);

    const segments = [];
    let cur = start;
    for (const [gCenter, gWidth] of sortedGaps) {
      const gStart = gCenter - gWidth / 2;
      const gEnd   = gCenter + gWidth / 2;
      if (gStart > cur + 1) segments.push([cur, gStart]);
      cur = Math.max(cur, gEnd);
    }
    if (end > cur + 1) segments.push([cur, end]);

    for (const [a, b] of segments) {
      const len = b - a;
      const mid = (a + b) / 2;
      const cx = isHorizontal ? mid : x1;
      const cz = isHorizontal ? z1 : mid;
      const w = isHorizontal ? len : 0.48;
      const d = isHorizontal ? 0.48 : len;

      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), matWallBase);
      base.position.set(cx, 0.55, cz);
      base.castShadow = true; base.receiveShadow = true;
      worldGroup.add(base);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(isHorizontal ? len : 0.62, 0.16, isHorizontal ? 0.62 : len), matSnow);
      cap.position.set(cx, 1.18, cz);
      worldGroup.add(cap);

      for (const barY of [1.65, 2.25]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(isHorizontal ? len : 0.08, 0.08, isHorizontal ? 0.08 : len), matIron);
        bar.position.set(cx, barY, cz);
        worldGroup.add(bar);
      }

      const pillarsCount = Math.max(1, Math.round(len / 8));
      for (let i = 0; i <= pillarsCount; i++) {
        const pPos = a + (len * i) / pillarsCount;
        const px = isHorizontal ? pPos : x1;
        const pz = isHorizontal ? z1 : pPos;
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.45, 0.72), matPillar);
        pil.position.set(px, 1.225, pz);
        pil.castShadow = true; pil.receiveShadow = true;
        worldGroup.add(pil);
        const pilSnow = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.18, 0.80), matSnow);
        pilSnow.position.set(px, 2.52, pz);
        worldGroup.add(pilSnow);
      }

      boxColliders.push({ minX: cx - w / 2 - 0.15, maxX: cx + w / 2 + 0.15, minZ: cz - d / 2 - 0.15, maxZ: cz + d / 2 + 0.15, maxY: 2.5 });
    }
  }

  // 西側＆北側興大路：依街景照與衛星空照圖打造「興大綠園道林蔭人行道／自行車道」（灰磚步道＋雙側柔和綠籬矮灌木＋草皮樹帶＋公車候車亭＋西側一門意象牆）！
  const matHedge = new THREE.MeshStandardMaterial({ color: '#5b8259', roughness: 0.94 });
  const matVerge = new THREE.MeshStandardMaterial({ color: '#6b9464', roughness: 0.95 });
  const matWalk  = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.88 });
  const matDarkWall = new THREE.MeshStandardMaterial({ color: '#242930', roughness: 0.45 });

  // 西側興大路靠校側林蔭人行道／自行車道（x = -178，寬 2.8m 步道＋雙側草皮與矮灌木綠籬，預留西側一門 z=-65.5 與西側二門 z=68 開口！）
  [[-146, -74], [-58, 60], [76, 124]].forEach(([zA, zB]) => {
    const segLen = zB - zA, midZ = (zA + zB) / 2;
    const verge = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.06, segLen), matVerge);
    verge.position.set(-178, 0.03, midZ); verge.receiveShadow = true; worldGroup.add(verge);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.10, segLen), matWalk);
    sw.position.set(-178, 0.052, midZ); sw.receiveShadow = true; worldGroup.add(sw);
  });

  // 西側興大路林蔭步道雙側低矮修剪綠籬（柔和灰綠色，預留西側一門 z∈[-78,-48] 與摩斯漢堡／意象牆淨空！）
  [[-142, -79], [-47, 59], [77, 118]].forEach(([zA, zB]) => {
    const len = zB - zA, midZ = (zA + zB) / 2;
    [-175.8, -180.2].forEach(hx => {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.66, len), matHedge);
      hedge.position.set(hx, 0.34, midZ);
      hedge.castShadow = true; hedge.receiveShadow = true;
      worldGroup.add(hedge);
      const hSnow = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.09, len - 0.2), matSnow);
      hSnow.position.set(hx, 0.70, midZ);
      worldGroup.add(hSnow);
      boxColliders.push({ minX: hx - 0.5, maxX: hx + 0.5, minZ: zA, maxZ: zB, maxY: 0.85 });
    });
  });

  // 北側興大路靠校側林蔭人行道／自行車道（向南移至 z = -157.8，對齊正門口軸線 x=-7.6 預留 x∈[-21, 6]！）
  [[-138, -21], [6, 112], [156, 208]].forEach(([xA, xB]) => {
    const segLen = xB - xA, midX = (xA + xB) / 2;
    const verge = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.06, 7.6), matVerge);
    verge.position.set(midX, 0.03, -157.8); verge.receiveShadow = true; worldGroup.add(verge);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.10, 2.8), matWalk);
    sw.position.set(midX, 0.052, -157.8); sw.receiveShadow = true; worldGroup.add(sw);
    [-155.7, -159.9].forEach(hz => {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(segLen - 1.2, 0.62, 0.90), matHedge);
      hedge.position.set(midX, 0.32, hz);
      hedge.castShadow = true; hedge.receiveShadow = true;
      worldGroup.add(hedge);
      const hSnow = new THREE.Mesh(new THREE.BoxGeometry(segLen - 1.4, 0.09, 0.78), matSnow);
      hSnow.position.set(midX, 0.66, hz);
      worldGroup.add(hSnow);
      boxColliders.push({ minX: xA + 0.6, maxX: xB - 0.6, minZ: hz - 0.48, maxZ: hz + 0.48, maxY: 0.85 });
    });
  });

  // 西側一門（興大路 × 美村路二段 360° 實景校正，車道淨空 z∈[-74, -59]！）：
  // 1) 東北／東南寬敞淺灰花崗岩轉角廣場（YouBike 興大美村路口站坪＋摩斯漢堡與意象牆前廣場）
  const matWestPlaza = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.86 });
  [
    [-179.2, -79.5, 9.6, 13.5], // 東北角 YouBike 廣場
    [-178.5, -50.0, 11.0, 19.5] // 東南角摩斯漢堡＋國立中興大學意象牆＋YouBike 廣場
  ].forEach(([px, pz, pw, pd]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.12, pd), matWestPlaza);
    p.position.set(px, 0.06, pz); p.receiveShadow = true; worldGroup.add(p);
  });

  // 2) 南側緊鄰車道：白色現代「MOS BURGER 摩斯漢堡」獨立門店（z = -56.0, x = -172.8，緊鄰意象牆北側並排！）
  const mosGrp = new THREE.Group();
  mosGrp.position.set(-172.8, 0, -56.0);
  const mosBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.8, 6.4), matWhiteTrim);
  mosBody.position.y = 1.9; mosBody.castShadow = true; mosBody.receiveShadow = true; mosGrp.add(mosBody);
  const mosSnow = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.25, 6.7), matSnow);
  mosSnow.position.y = 3.92; mosGrp.add(mosSnow);
  const mosGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 5.4), matGlass);
  mosGlass.position.set(-2.92, 1.25, 0); mosGrp.add(mosGlass);
  const mosFascia = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 0.88),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('M  MOS BURGER', '#166534', '#f8fafc', 512, 80, 44), roughness: 0.38 })
  );
  mosFascia.rotation.y = -Math.PI / 2;
  mosFascia.position.set(-2.96, 3.05, 0); mosGrp.add(mosFascia);
  worldGroup.add(mosGrp);
  boxColliders.push({ minX: -175.8, maxX: -169.8, minZ: -59.3, maxZ: -52.7, maxY: 4.0 });
  const mosSign = makeBuildingTagSprite('摩斯漢堡', '#f59e0b', 0.82);
  mosSign.position.set(-172.8, 6.2, -56.0);
  worldGroup.add(mosSign);

  // 3) 緊鄰摩斯漢堡南側：深炭灰格柵立柱式「國立中興大學」西門意象牆（z = -47.6, x = -174.6，實景並排、前方矮綠籬＋機車！）
  const w1Grp = new THREE.Group();
  w1Grp.position.set(-174.6, 0, -47.6);
  const matCharcoal = new THREE.MeshStandardMaterial({ color: '#272c35', roughness: 0.65, metalness: 0.18 });
  const w1Back = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.5, 9.0), matCharcoal);
  w1Back.position.y = 1.75; w1Back.castShadow = true; w1Back.receiveShadow = true; w1Grp.add(w1Back);
  // 立體深灰直向建築格柵柱（還原街景現代石材立柱造型）
  [-4.1, -2.5, -0.9, 2.5, 4.1].forEach(pz => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 3.72, 0.42), matCharcoal);
    slat.position.set(-0.08, 1.86, pz); slat.castShadow = true; w1Grp.add(slat);
  });
  const w1Sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.25),
    new THREE.MeshStandardMaterial({ map: makeSignTexture('▼  國立中興大學', '#272c35', '#f8fafc', 512, 96, 46), roughness: 0.38 })
  );
  w1Sign.rotation.y = -Math.PI / 2;
  w1Sign.position.set(-0.68, 1.78, 0); w1Grp.add(w1Sign);
  // 意象牆前方柔和矮灌木花台
  const w1Shrub = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.82, 8.6), new THREE.MeshStandardMaterial({ color: '#5b8259', roughness: 0.90 }));
  w1Shrub.position.set(-1.55, 0.41, 0); w1Shrub.castShadow = true; w1Shrub.receiveShadow = true; w1Grp.add(w1Shrub);
  worldGroup.add(w1Grp);
  boxColliders.push({ minX: -176.2, maxX: -174.0, minZ: -52.2, maxZ: -43.0, maxY: 3.8 });

  // 興大路西側公車候車亭（x=-182.5, z=-22）
  const busGrp = new THREE.Group();
  busGrp.position.set(-182.5, 0, -22);
  const busRoof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 6.4), matWhiteTrim);
  busRoof.position.y = 2.65; busRoof.castShadow = true; busGrp.add(busRoof);
  const busGlass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 5.6), matGlass);
  busGlass.position.set(0.85, 1.35, 0); busGrp.add(busGlass);
  [-2.8, 2.8].forEach(bz => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.65, 8), matWhiteTrim);
    post.position.set(0.85, 1.32, bz); busGrp.add(post);
  });
  worldGroup.add(busGrp);

  // 東側圍牆（由歷史舊校門南側 z=-124 開始向南延伸至 z=224，讓 NCHU 招牌與舊校門之間完全開放無圍牆！）
  addWallRun(224, -124, 224, 224, [[-12, 14], [112, 14], [135, 18]]);
  // 南側圍牆（沿旱溪／康橋水岸北側延伸至東側圍牆，寬敞預留田徑場通往康橋水岸通道與體育館南側步門開口）
  addWallRun(-175, 224, 224, 224, [[-73, 24], [24, 12]]);
  // 校園生活微細節：玻璃木框布告欄＋紅藍綠資源回收桶組（設於主要廣場與湖畔旁，不擋車道！）
  const binColors = ['#2563eb', '#16a34a', '#475569'];
  const boardWood = new THREE.MeshStandardMaterial({ color: '#5c402c', roughness: 0.8 });
  const boardPaper = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
  [
    [-16, -90, 0], [-42, -22, 0.2], [-18, 12, -1.4], [-38, 66, 0], [88, -108, 0.3], [-70, 140, 0]
  ].forEach(([fx, fz, frot]) => {
    const grp = new THREE.Group();
    grp.position.set(fx, 0, fz); grp.rotation.y = frot;
    // 3 格分類資源回收桶
    binColors.forEach((col, bi) => {
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.82, 0.42), new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }));
      bin.position.set(-0.55 + bi * 0.52, 0.41, 0); bin.castShadow = true; grp.add(bin);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.44), matWhiteTrim);
      lid.position.set(-0.55 + bi * 0.52, 0.85, 0); grp.add(lid);
    });
    // 旁側雙柱玻璃校園布告欄
    [-0.9, 0.9].forEach(px => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), boardWood);
      post.position.set(2.1 + px, 1.1, 0); grp.add(post);
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 0.12), boardWood);
    frame.position.set(2.1, 1.55, 0); frame.castShadow = true; grp.add(frame);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.96, 0.14), boardPaper);
    paper.position.set(2.1, 1.55, 0); grp.add(paper);
    worldGroup.add(grp);
  });

  // 興大路正門口高精細白色棚架牌坊（精準對齊中興路雙黃線中心 x=-7.6, z=-152）：
  // 1) 移除牌坊正中央會擋到車道的舊警衛室（真實警衛室為西側白色長亭！）
  // 2) 牌樓頂端加上立體感「國立中興大學」中文金字與橫樑「NATIONAL CHUNG HSING UNIVERSITY」英文金字！
  loadBlenderModel('./models/main_gate.glb?v=hq2', (m) => {
    m.updateMatrixWorld(true);
    const tmpBox = new THREE.Box3(), tmpCenter = new THREE.Vector3();
    m.traverse((obj) => {
      if (!obj.isMesh) return;
      tmpBox.setFromObject(obj);
      tmpBox.getCenter(tmpCenter);
      // 隱藏位於中央車道上的舊警衛亭網格，讓正門車道完全暢通不擋車！
      if (tmpBox.max.y < 5.0 && Math.abs(tmpCenter.x) < 3.6) {
        obj.visible = false;
      }
    });
    // 繪製牌樓上方「國立中興大學」與橫樑英文「NATIONAL CHUNG HSING UNIVERSITY」高解析浮雕立體金字（南北雙向獨立正面朝外，徹底消除背面左右鏡像反字！）
    const makeGoldTextMat = (text, w, h, fontSpec, isZh = false) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.clearRect(0, 0, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = fontSpec;
      // 多層立體浮雕深金側厚陰影（打造真實 3D 鑄銅金字立體感！）
      for (let d = 8; d >= 1; d--) {
        g.fillStyle = d > 4 ? '#4a3208' : '#78510f';
        g.fillText(text, w / 2 + d * 0.9, h / 2 + d * 1.1);
      }
      // 柔和外框光暈＋亮金到暖金金屬漸層
      g.lineWidth = isZh ? 7 : 4;
      g.strokeStyle = '#6b470c';
      g.strokeText(text, w / 2, h / 2);
      const grd = g.createLinearGradient(0, h * 0.12, 0, h * 0.88);
      grd.addColorStop(0, '#fffbeb');
      grd.addColorStop(0.28, '#fde047');
      grd.addColorStop(0.62, '#d99b1e');
      grd.addColorStop(1, '#925e0e');
      g.fillStyle = grd;
      g.fillText(text, w / 2, h / 2);
      // 頂緣細緻高光描邊
      g.lineWidth = isZh ? 2.5 : 1.5;
      g.strokeStyle = 'rgba(255, 251, 235, 0.72)';
      g.strokeText(text, w / 2 - 1, h / 2 - 1);
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = maxAniso;
      return new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.08, roughness: 0.25, metalness: 0.72, side: THREE.FrontSide });
    };
    const matZhGold = makeGoldTextMat('國 立 中 興 大 學', 2048, 320, '900 200px "DFKai-SB", "BiauKai", "KaiTi", "Noto Serif TC", serif', true);
    const matEnGold = makeGoldTextMat('NATIONAL CHUNG HSING UNIVERSITY', 2048, 200, 'bold 84px "Times New Roman", Georgia, serif', false);
    // 牌樓頂端大金字（南北兩面各自正面朝外，絕不鏡像顛倒！）
    [-0.18, 0.18].forEach((oz) => {
      const zhMesh = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 2.2), matZhGold);
      zhMesh.position.set(0, 8.30, oz);
      if (oz < 0) zhMesh.rotation.y = Math.PI; // 北面正對校外興大路！
      m.add(zhMesh);
    });
    // 橫樑正面（朝北）與背面（朝南）「NATIONAL CHUNG HSING UNIVERSITY」金字
    [1.18, -1.18].forEach((oz) => {
      const enMesh = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 1.35), matEnGold);
      enMesh.position.set(0, 6.45, oz);
      if (oz < 0) enMesh.rotation.y = Math.PI;
      m.add(enMesh);
    });
    m.position.set(-7.6, 0, -145.5);
    m.scale.setScalar(1.05);
    worldGroup.add(m);
    const sp = makeBuildingTagSprite('國立中興大學 校門口', '#fb923c', 1.12);
    sp.position.set(-7.6, 13.4, -145.5);
    worldGroup.add(sp);
  });
  // 中興大學舊戰機展示台彩蛋（高精細 F-100 超級軍刀機，真實位置：123.5, 93.8）
  loadBlenderModel('./models/fighter_jet.glb?v=f100', (m) => {
    m.position.set(123.5, 0, 93.8);
    m.rotation.y = -0.6;
    m.scale.setScalar(1.1);
    worldGroup.add(m);
    const sp = makeBuildingTagSprite('F-100 超級軍刀機', '#34d399', 0.88);
    sp.position.set(123.5, 8.0, 93.8);
    worldGroup.add(sp);
  });
  // 機械系館西北角前廣場：PL-1 介壽號「中興一號」螺旋槳初級教練機（真實位置：91.8, 72.2）
  loadBlenderModel('./models/pl1_trainer.glb?v=1', (m) => {
    m.position.set(91.8, 0, 72.2);
    m.rotation.y = 0.7;
    m.scale.setScalar(1.0);
    worldGroup.add(m);
    const sp = makeBuildingTagSprite('PL-1 介壽號 · 中興一號', '#34d399', 0.85);
    sp.position.set(91.8, 5.2, 72.2);
    worldGroup.add(sp);
  });
  boxColliders.push({ minX: 88.2, maxX: 95.4, minZ: 68.4, maxZ: 76.0, maxY: 3.5 });
}

// 6.2 建置真實 111 條校內道路 ＋ 校外四線道大馬路（興大路、國光路、學府路、南門路）
function buildCampusRoads() {
  // 收集所有道路轉折點與端點，以 InstancedMesh 鋪設圓角柏油接頭，徹底消除轉彎缺口與方形突出銳角！
  const majorJoints = [];
  const minorJoints = [];
  CAMPUS_DATA.roads.forEach((road, rIdx) => {
    const pts = road.pts;
    const isMajor = road.w >= 3.5;
    // 每條道路加上極微小高度差（0~1.5cm），徹底消除十字路口共面 Z-fighting 閃爍穿圖！
    const microY = (rIdx % 7) * 0.0025;
    const yPos = (isMajor ? 0.045 : 0.036) + microY;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.4) continue;
      // 精準段長＋兩端圓角圓盤銜接，不再有突出的方塊尖角！
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(road.w, 0.08, len + 0.08),
        isMajor ? matRoadMajor : matRoad
      );
      seg.position.set((x1 + x2) / 2, yPos, (z1 + z2) / 2);
      seg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      seg.receiveShadow = true;
      worldGroup.add(seg);
    }
    // 每個道路頂點放一塊等寬圓角銜接盤
    const targetArr = isMajor ? majorJoints : minorJoints;
    for (let i = 0; i < pts.length; i++) {
      targetArr.push([pts[i][0], yPos, pts[i][1], road.w * 0.5]);
    }
  });

  // 高效能 GPU InstancedMesh 繪製全部道路圓角銜接盤（僅 2 個 Draw Call！）
  [[majorJoints, matRoadMajor], [minorJoints, matRoad]].forEach(([arr, mat]) => {
    if (!arr.length) return;
    const jGeo = new THREE.CylinderGeometry(1, 1, 0.08, 12);
    const im = new THREE.InstancedMesh(jGeo, mat, arr.length);
    const dummy = new THREE.Object3D();
    arr.forEach(([jx, jy, jz, r], idx) => {
      dummy.position.set(jx, jy, jz);
      dummy.scale.set(r, 1, r);
      dummy.updateMatrix();
      im.setMatrixAt(idx, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.receiveShadow = true;
    worldGroup.add(im);
  });

  // 校內 14 處主要雙向大道十字路口與大門銜接柏油鋪面（填平雙向車道交會處的中央空洞，並在核心路口加上台灣經典「黃色網狀線」！）
  const matYellowGrid = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.72 });
  function addIntersectionApron(ix, iz, w, d, withBoxGrid = false) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(w, 0.078, d), matRoadMajor);
    apron.position.set(ix, 0.056, iz);
    apron.receiveShadow = true;
    worldGroup.add(apron);
    if (withBoxGrid) {
      const gw = Math.min(w, d) * 0.62;
      // 黃色外框＋斜向交叉網狀線
      [[-gw / 2, 0, 0.16, gw], [gw / 2, 0, 0.16, gw], [0, -gw / 2, gw, 0.16], [0, gw / 2, gw, 0.16]].forEach(([ox, oz, sw, sd]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.015, sd), matYellowGrid);
        b.position.set(ix + ox, 0.102, iz + oz); worldGroup.add(b);
      });
      [-1, 1].forEach((dir) => {
        const diag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, gw * 1.38), matYellowGrid);
        diag.position.set(ix, 0.102, iz); diag.rotation.y = dir * (Math.PI / 4); worldGroup.add(diag);
      });
    }
  }
  // 4 處核心雙向分隔大道交會口（附黃色網狀線）
  addIntersectionApron(-7.9,  -8.6, 12.0, 11.0, true);  // 中興路 × 中軸東西大道（中興湖東北口）
  addIntersectionApron(-7.9,  64.0, 12.0, 11.5, true);  // 中興路 × 南側東西大道（圖書館東北口）
  addIntersectionApron(-88.2, -8.6, 11.5, 11.0, true);  // 西側南北大道 × 中軸東西大道（社管東北口）
  addIntersectionApron(-88.2, 64.0, 11.5, 11.5, true);  // 西側南北大道 × 南側東西大道（圖書館西北口）
  // 其餘 10 處主要 T 字／十字路口與校門外道銜接處
  addIntersectionApron(-7.9,  -88.8, 11.0, 10.5, false); // 正門大道 × 惠蓀堂前東西道
  addIntersectionApron(85.0,   -8.4, 10.5, 10.5, false); // 椰林路 × 中軸東西大道
  addIntersectionApron(85.0,   63.9, 10.5, 10.5, false); // 椰林路 × 南側東西大道
  addIntersectionApron(152.0,  -8.3, 10.5, 10.5, false); // 東側南北道 × 中軸東西大道
  addIntersectionApron(152.0,  63.6, 10.5, 10.5, false); // 東側南北道 × 南側東西大道
  addIntersectionApron(-7.6, -162.0, 13.0, 18.0, false); // 校門口 × 北側興大路四線道銜接
  addIntersectionApron(-184.0,-65.5, 16.0, 11.0, false); // 西側一門 × 西側興大路銜接
  addIntersectionApron(228.0,  -8.4, 14.0, 10.5, false); // 東側中軸門 × 國光路銜接
  addIntersectionApron(228.0, 135.0, 16.0, 15.0, false); // 忠明南路東出口 × 國光路銜接
  addIntersectionApron(-188.0,135.0, 16.0, 15.0, false); // 忠明南路西出口 × 西側興大路銜接

  // 校外四線道寬闊主幹道（嚴格對齊 OSM 真實道路座標！）
  const matAlleyAsphalt = new THREE.MeshStandardMaterial({ color: '#39414c', roughness: 0.90 });
  const addFourLane = (x, z, w, len, rotY = 0) => {
    const t = fourLaneRoadTex.clone();
    t.needsUpdate = true;
    t.repeat.set(1, Math.max(2, Math.round(len / 28)));
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.88 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, len), mat);
    m.position.set(x, 0.046, z);
    m.rotation.y = rotY;
    m.receiveShadow = true;
    worldGroup.add(m);
  };
  // 北側 興大路四線道（真實 z = -174，自西北圓弧端點 x=-138 向東延伸至正義街 x=368）
  addFourLane(115, -174, 16, 506, Math.PI / 2);
  // 西側 興大路：忠明南路 (z=135) 以北為四線道（寬 16m）；忠明南路以南大幅縮減為「單黃線雙車道」（寬 8.0m）！
  addFourLane(-192, 7.5, 16, 255, 0);
  (function buildSouthNarrowXingdaRd() {
    const matNarrowAsph = new THREE.MeshStandardMaterial({ color: '#3b4252', roughness: 0.88 });
    const matSingleYel  = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.70 });
    const matEdgeWhite  = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.74 });
    // 忠明南路以南 z ∈ [135, 315]，車道寬度大幅縮減至 8.0m（單黃線！）
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.09, 180), matNarrowAsph);
    deck.position.set(-192, 0.045, 225); deck.receiveShadow = true; worldGroup.add(deck);
    const centerYel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 174), matSingleYel);
    centerYel.position.set(-192, 0.096, 225); worldGroup.add(centerYel);
    [-3.72, 3.72].forEach(ox => {
      const wl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 174), matEdgeWhite);
      wl.position.set(-192 + ox, 0.096, 225); worldGroup.add(wl);
    });
  })();
  // 西北角 興大路「平滑圓弧形四線道大轉彎」（圓心 -138, -120，半徑 46m..62m，以連續同心圓環幾何打造零重疊柏油面、雙黃中線、雙白邊線與虛線車道！）
  (function buildNWCurvedXingdaRd() {
    const cx = -138.0, cz = -120.0;
    const matArcAsphalt = new THREE.MeshStandardMaterial({ color: '#3b4252', roughness: 0.88 });
    const matArcYellow  = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.70 });
    const matArcWhite   = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
    const addArcStrip = (rIn, rOut, y, mat, aStart = Math.PI * 0.5, aLen = Math.PI * 0.5, segs = 36) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, segs, 1, aStart, aLen), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(cx, y, cz);
      m.receiveShadow = true;
      worldGroup.add(m);
    };
    // 連續平滑柏油路面（內半徑 46.0m ～ 外半徑 62.0m，寬 16m 完美銜接北側與西側興大路！）
    addArcStrip(46.0, 62.0, 0.088, matArcAsphalt, Math.PI * 0.5 - 0.015, Math.PI * 0.5 + 0.03, 40);
    // 中央連續雙黃實線（半徑 53.78m 與 54.22m）
    addArcStrip(53.70, 53.90, 0.096, matArcYellow);
    addArcStrip(54.10, 54.30, 0.096, matArcYellow);
    // 內外側連續白色路緣線＋外側「紅線禁停標線」（西北角整段彎道禁止停車！）
    const matArcRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.72 });
    addArcStrip(46.50, 46.68, 0.096, matArcWhite);
    addArcStrip(61.32, 61.50, 0.096, matArcWhite);
    addArcStrip(46.16, 46.36, 0.097, matArcRed);
    addArcStrip(61.64, 61.84, 0.097, matArcRed);
    // 內外快慢車道白色虛線（半徑 50.2m 與 57.8m，12 段整齊等距弧形虛線！）
    const nDash = 12;
    for (let i = 0; i < nDash; i++) {
      const a0 = Math.PI * 0.5 + (i + 0.20) * (Math.PI * 0.5 / nDash);
      const aL = (Math.PI * 0.5 / nDash) * 0.52;
      addArcStrip(50.12, 50.28, 0.096, matArcWhite, a0, aL, 4);
      addArcStrip(57.72, 57.88, 0.096, matArcWhite, a0, aL, 4);
    }
  })();
  // 東側 國光路四線道（x = 238.5，與東側圍牆 x=224 之間留出寬 5.0m 寬敞人行道：靠牆行人通道、靠馬路停放機車！）
  addFourLane(238.5, 34, 18, 440, 0);
  // 實習商店 NCHU MART 一樓街角招牌（位於 9 樓食安大樓東南角一樓，正對國光路×大學路口！）
  const martTag = makeBuildingTagSprite('實習商店 NCHU MART', '#f59e0b', 0.80);
  martTag.position.set(221.2, 5.8, -11.5);
  worldGroup.add(martTag);
  // 國光路中央分隔島鐵欄杆＋雙臂高架路燈（x = 238.5，分段預留南門路、東門大學路與忠明南路十字路口！）
  const matMedCurbG = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 });
  const matIronRail = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.65 });
  const matLampPole = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.40, metalness: 0.55 });
  const matLampGlow = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  [[-162, -75], [-53, -18], [2, 124], [146, 224]].forEach(([zA, zB]) => {
    const segLen = zB - zA, midZ = (zA + zB) / 2;
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, segLen), matMedCurbG);
    curb.position.set(238.5, 0.12, midZ); curb.castShadow = true; curb.receiveShadow = true; worldGroup.add(curb);
    // 上、下兩道水平鐵欄杆橫桿
    [0.52, 1.04].forEach(ry => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, segLen), matIronRail);
      bar.position.set(238.5, ry, midZ); bar.castShadow = true; worldGroup.add(bar);
    });
    // 等距垂直鐵欄杆立柱（每 1.8m 一根）
    const nPosts = Math.max(2, Math.floor(segLen / 1.8));
    for (let pi = 0; pi <= nPosts; pi++) {
      const pz = zA + (segLen * pi) / nPosts;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.92, 0.07), matIronRail);
      post.position.set(238.5, 0.64, pz); worldGroup.add(post);
    }
    // 中央雙臂高架路燈（每 34m 一盞，還原國光路街景）
    for (let lz = zA + 14; lz <= zB - 12; lz += 34) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.2, 8), matLampPole);
      pole.position.set(238.5, 4.1, lz); pole.castShadow = true; worldGroup.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.09, 0.09), matLampPole);
      arm.position.set(238.5, 8.0, lz); worldGroup.add(arm);
      [-1.65, 1.65].forEach(ox => {
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.22), matLampGlow);
        bulb.position.set(238.5 + ox, 7.88, lz); worldGroup.add(bulb);
      });
    }
    boxColliders.push({ minX: 238.1, maxX: 238.9, minZ: zA, maxZ: zB, maxY: 1.15 });
  });
  // 東側圍牆外人行道（x = 226.8, 寬 5.0m，略高於路面 0.13m 形成實體路緣，靠牆行人通道、靠馬路停放機車！）
  const matEastWalk = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.88 });
  [[-152, -139], [-125, -19], [-5, 105], [119, 126], [144, 224]].forEach(([zA, zB]) => {
    const segLen = zB - zA;
    const ew = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.13, segLen), matEastWalk);
    ew.position.set(226.8, 0.068, (zA + zB) / 2);
    ew.receiveShadow = true;
    worldGroup.add(ew);
  });
  // 北側 學府路四線道（精準對齊校門口與中興路雙黃線軸線 x = -7.6！）
  addFourLane(-7.6, -214, 15, 84, 0);
  // 東側 南門路四線道（真實 z = -64，Block 1 女宿區與 Block 2 興大二村之間，貫通正義街／59巷路口並向東延伸至 x=420！）
  addFourLane(332, -64, 14, 176, Math.PI / 2);
  // 東側界線：正義街 → 南門路59巷 → 忠明南路1240巷（x = 340.0，北起興大路、南至旱溪北岸祥興路！）
  addFourLane(340.0, 32, 10, 428, 0);
  // 西南側興大路西側巷道（350巷／396巷／積善公園；移除原誤置於男宿信齋基地內的民宅斜巷！）
  const swRoads = [
    { x: -206, z: 186, w: 26, d: 5.0, rot:  0.00 }, // 興大路350巷
    { x: -216, z: 238, w: 5.0, d: 86, rot:  0.00 }, // 興大路396巷（南北段）
    { x: -206, z: 294, w: 28, d: 5.0, rot:  0.40 }  // 興大路396巷斜段（通往積善公園）
  ];
  window.__swRoads = swRoads;
  swRoads.forEach((sr) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sr.w, 0.08, sr.d), matAlleyAsphalt);
    m.position.set(sr.x, 0.042, sr.z); m.rotation.y = sr.rot; m.receiveShadow = true; worldGroup.add(m);
  });
  // 積善公園草坪（Jishan Park，位於西南角興大路西側 z=298..328）
  const jishanLawn = new THREE.Mesh(new THREE.BoxGeometry(28, 0.06, 32), new THREE.MeshStandardMaterial({ color: '#5c8a58', roughness: 0.94 }));
  jishanLawn.position.set(-208, 0.03, 314); jishanLawn.receiveShadow = true; worldGroup.add(jishanLawn);
  const jishanTag = makeBuildingTagSprite('積善公園', '#34d399', 0.82);
  jishanTag.position.set(-208, 8.5, 314); worldGroup.add(jishanTag);

  const swDistrictSpecs = [
    // 興大路南段西側（男宿對面）民宅與商街：東移至 x=-202.0（東牆 -197.0 緊貼縮減後的單黃線興大路西緣 -196.0！），後方由綠川向西繞開！
    { x: -202.0, z: 170, w: 10, d: 22, h: 12, rot: 0,    col: '#e1d5c5' },
    { x: -202.0, z: 208, w: 10, d: 34, h: 12, rot: 0,    col: '#d9d0c6' },
    { x: -202.0, z: 248, w: 10, d: 32, h: 11, rot: 0,    col: '#e2d2be' },
    { x: -202.0, z: 277, w: 10, d: 14, h: 10, rot: 0,    col: '#c95c48', templeRoof: true, label: '順鳳宮', tagCol: '#f59e0b' }
  ];
  window.__swDistrictSpecs = swDistrictSpecs;
  // 升級校外街區建築高精細 PBR 貼圖（256px 磁磚外牆＋深陷反光玻璃窗＋陽台陰影＋冷氣室外機＋微暖室內燈＋專屬 Roughness/Bump 圖層！）
  const districtRoughTex = makeTexture(256, (g, s) => {
    g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, s, s);
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = '#222222';
        g.fillRect(14 + col * 60, 22 + r * 64, 34, 28);
      }
    }
  }, 1, 1, false);
  const districtBumpTex = makeTexture(256, (g, s) => {
    g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#ededed';
    for (let y = 0; y < s; y += 64) g.fillRect(0, y, s, 10);
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = '#363636';
        g.fillRect(12 + col * 60, 20 + r * 64, 38, 32);
      }
    }
  }, 1, 1, false);
  const makeDistrictMat = (colHex) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = colHex; g.fillRect(0, 0, 256, 256);
    // 細緻磁磚線條與樓層女兒牆陰影
    g.strokeStyle = 'rgba(0,0,0,0.06)'; g.lineWidth = 1;
    for (let y = 0; y < 256; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    for (let y = 0; y < 256; y += 64) {
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(0, y, 256, 8);
      g.fillStyle = 'rgba(15,23,42,0.18)'; g.fillRect(0, y + 8, 256, 4);
    }
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const wx = 14 + col * 60, wy = 22 + r * 64;
        g.fillStyle = '#182433'; g.fillRect(wx - 2, wy - 2, 38, 32);
        const gr = g.createLinearGradient(wx, wy, wx + 34, wy + 28);
        gr.addColorStop(0, '#4f82ad'); gr.addColorStop(1, '#1b354d');
        g.fillStyle = gr; g.fillRect(wx, wy, 34, 28);
        if ((r * 3 + col * 5) % 7 === 0) {
          g.fillStyle = 'rgba(254,240,138,0.26)'; g.fillRect(wx + 2, wy + 2, 30, 24);
        }
        g.fillStyle = '#e2e8f0'; g.fillRect(wx + 16, wy, 2, 28); // 窗框中柱
        // 冷氣室外機
        if ((r + col) % 2 === 0) {
          g.fillStyle = '#cbd5e1'; g.fillRect(wx + 37, wy + 14, 12, 11);
        }
      }
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map: tx,
      roughnessMap: districtRoughTex,
      bumpMap: districtBumpTex,
      bumpScale: 0.12,
      roughness: 0.88,
      metalness: 0.12,
      envMapIntensity: 1.05
    });
  };
  const districtMatCache = new Map();
  const getDistrictMat = (colHex) => {
    if (!districtMatCache.has(colHex)) districtMatCache.set(colHex, makeDistrictMat(colHex));
    return districtMatCache.get(colHex);
  };
  const matTempleRoof = new THREE.MeshStandardMaterial({ color: '#b4432c', roughness: 0.65 });
  swDistrictSpecs.forEach((sb) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sb.w, sb.h, sb.d), getDistrictMat(sb.col));
    m.position.set(sb.x, sb.h / 2, sb.z); m.rotation.y = sb.rot; m.castShadow = true; m.receiveShadow = true;
    worldGroup.add(m);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(sb.w + 0.4, sb.templeRoof ? 1.2 : 0.35, sb.d + 0.4), sb.templeRoof ? matTempleRoof : matSnow);
    roof.position.set(sb.x, sb.h + (sb.templeRoof ? 0.6 : 0.18), sb.z); roof.rotation.y = sb.rot; worldGroup.add(roof);
    const halfX = (Math.abs(sb.w * Math.cos(sb.rot)) + Math.abs(sb.d * Math.sin(sb.rot))) * 0.48;
    const halfZ = (Math.abs(sb.w * Math.sin(sb.rot)) + Math.abs(sb.d * Math.cos(sb.rot))) * 0.48;
    boxColliders.push({ minX: sb.x - halfX, maxX: sb.x + halfX, minZ: sb.z - halfZ, maxZ: sb.z + halfZ, maxY: sb.h });
    if (sb.label) {
      const tag = makeBuildingTagSprite(sb.label, sb.tagCol || '#f59e0b', 0.82);
      tag.position.set(sb.x, sb.h + 4.0, sb.z); worldGroup.add(tag);
    }
  });
  // 東擴區東西向主幹道：忠明南路東延段 (z=135) ＋ 河濱祥興路 (z=224，向東延伸串聯 14 棟 16 層新型河濱住宅大樓！)
  addFourLane(296, 135, 16, 104, Math.PI / 2);
  addFourLane(358, 224, 12, 224, Math.PI / 2);
  // 依 4 張高解析空照圖還原東擴區真實巷道網（嚴格避開建築與宿舍圍牆！）
  const eastAlleys = [
    // Block 1 女宿區內部南北車道（止於女宿南牆 z=-96 內側！）
    { x: 298, z: -128, w: 5.5, d: 60 },
    // Block 2 國光路365巷 (z=24) 與 國光路365巷31弄 (x=316)
    { x: 293, z: 24,   w: 90,  d: 6.0 },
    { x: 316, z: -10,  w: 5.0, d: 64 },
    // Block 3 四條真實橫向巷道（379巷、389巷／59巷88弄、395巷／59巷96弄）＋ 中央縱向連通巷
    { x: 293, z: 56,   w: 90,  d: 5.2 },
    { x: 293, z: 82,   w: 90,  d: 5.6 },
    { x: 293, z: 104,  w: 90,  d: 5.0 },
    { x: 288, z: 78,   w: 4.8, d: 100 },
    // Block 4 國光路447巷（橫段 z=168）＋ 中央社區通路
    { x: 293, z: 168,  w: 88,  d: 5.6 },
    { x: 284, z: 194,  w: 5.0, d: 48 }
  ];
  window.__eastAlleys = eastAlleys;
  eastAlleys.forEach((al) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(al.w, 0.08, al.d), matAlleyAsphalt);
    m.position.set(al.x, 0.042, al.z); m.receiveShadow = true; worldGroup.add(m);
  });

  // 依 4 張空照圖由北而南精準建置「最右側四大街區（Block 1～Block 4）」真實建築配置（全數嚴格避開馬路與宿舍圍牆！）
  const eastDistrictSpecs = [
    // === Block 1（最北：興大路 z=-174 ～ 南門路 z=-64）12樓誠軒（Blender 精細模型）、女生宿舍區、華軒、怡軒、學人宿舍、國光路郵局 ===
    { x: 274, z: -150, w: 30, d: 15, h: 36, col: '#dfd7ca', skipMesh: true, label: '誠軒', tagCol: '#38bdf8' }, // 興大路×國光路東南角 12 樓誠軒！
    { x: 274, z: -124, w: 34, d: 12, h: 16, col: '#e5ddd0', label: '女生宿舍區', tagCol: '#38bdf8' },   // 女生宿舍主棟
    { x: 318, z: -150, w: 24, d: 14, h: 16, col: '#ded5c8' },                                          // 誠／樸軒北棟
    { x: 318, z: -124, w: 24, d: 12, h: 16, col: '#e2d9cc', label: '華軒 · 怡軒', tagCol: '#38bdf8' },  // 華軒
    { x: 318, z: -105, w: 22, d: 11, h: 16, col: '#dcd3c6' },                                          // 怡軒（距女宿南牆 z=-96 留 3.5m！）
    { x: 316, z: -86,  w: 18, d: 11, h: 17, col: '#d4dce4', label: '學人宿舍', tagCol: '#38bdf8' },     // 學人宿舍（位於南牆外 z=-91.5..-80.5）
    { x: 260, z: -83,  w: 14, d: 14, h: 12, col: '#d8e2dc', label: '國光路郵局', tagCol: '#f59e0b' },   // 臺中國光路郵局（z=-90..-76，零碰牆零壓路！）
    { x: 288, z: -76.5,w: 36, d: 7.5,h: 10, col: '#e4d3be' },                                          // 南門路北側美食街屋（z=-80.25..-72.75，離南門路 -71 有 1.75m！）
    // （西北角 325.5, -77.5 改由專屬實景 3 層樓白牆紅棕框角間建築呈現！）

    // === Block 2（南門路 z=-64 ～ 國光路365巷 z=24）南門路商圈、興大二村（圍牆內 z∈[-42.5,-12.5]）、農產加工中心 ===
    { x: 282, z: -50.5,w: 52, d: 8.5,h: 10, col: '#e2d2be', label: '南門路商圈', tagCol: '#f59e0b' },   // 南門路南側商店街屋（z=-54.75..-46.25，離南門路 -57 有 2.25m！）
    { x: 266, z: -27,  w: 22, d: 16, h: 17, col: '#d8cfc4', label: '興大二村', tagCol: '#38bdf8' },     // 興大二村西棟（圍牆內！）
    { x: 296, z: -27,  w: 22, d: 16, h: 17, col: '#d4dce4' },                                          // 興大二村東棟（圍牆內！）
    { x: 278, z: -2,   w: 36, d: 13, h: 14, col: '#e4dcd0', label: '農產加工中心', tagCol: '#38bdf8' }, // 農產加工整合服務中心（z=-8.5..4.5）
    { x: 278, z: 13.5, w: 40, d: 10, h: 10, col: '#d9c5b2' },                                          // 國光路363／365巷街屋（z=8.5..18.5）
    { x: 327, z: -25,  w: 12, d: 22, h: 12, col: '#dfd5c6' },                                          // 南門路59巷西側連棟透天（北段，讓出西南角 6 層大樓位置！）
    { x: 327, z: 6,    w: 12, d: 24, h: 12, col: '#d6dce2' },                                          // 南門路59巷西側連棟透天（南段）

    // === Block 3（國光路365巷 z=24 ～ 忠明南路 z=135）國光長老教會、國光薑母鴨、4 條巷道密集透天街廓 ===
    { x: 268, z: 40,   w: 26, d: 20, h: 12, col: '#e3d5c5' },                                          // 早安美芝城街廓
    { x: 312, z: 40,   w: 34, d: 20, h: 13, col: '#d9d2c8' },                                          // 中興曉築街廓
    { x: 268, z: 69,   w: 26, d: 16, h: 12, col: '#dfd3c4' },                                          // 信義房屋／379–389巷西段
    { x: 304, z: 69,   w: 16, d: 18, h: 15, col: '#f1ede6', skipMesh: true, label: '國光長老教會', tagCol: '#fb923c' }, // 台灣基督長老教會國光教會（順時針轉 90 度！）
    { x: 324, z: 69,   w: 14, d: 16, h: 11, col: '#e2d0bc' },                                          // 虎姑婆烘焙坊
    { x: 268, z: 93,   w: 26, d: 14, h: 12, col: '#d8cfc6' },                                          // 389–395巷西段
    { x: 312, z: 93,   w: 34, d: 14, h: 12, col: '#e0d6ca' },                                          // 59巷88–96弄東段
    { x: 268, z: 116,  w: 26, d: 14, h: 11, col: '#d6c2ae', label: '國光薑母鴨', tagCol: '#f59e0b' },   // 國光路×忠明南路轉角商街
    { x: 312, z: 116,  w: 34, d: 14, h: 13, col: '#cfd7df' },                                          // 忠明南路北側透天排

    // === Block 4（最南：忠明南路 z=135 ～ 祥興路 z=224）國光路447巷、興大之櫻社區、允將康活、7-11 祥興門市 ===
    { x: 268, z: 154,  w: 26, d: 16, h: 13, col: '#e1d5c7' },                                          // 國光路447巷北側（必中中鑫）
    { x: 312, z: 154,  w: 34, d: 16, h: 14, col: '#d7dce2' },                                          // 忠明南路南側商街（JC桌遊）
    { x: 266, z: 184,  w: 24, d: 18, h: 13, col: '#ded3c5' }                                           // 國光路東側商街（漢唐／順駿；祥興路沿線改由 14 棟實景 16 層新型河濱住宅大樓呈現！）
  ];
  window.__eastDistrictSpecs = eastDistrictSpecs;
  const matGreenRoof = new THREE.MeshStandardMaterial({ color: '#5c8559', roughness: 0.92 });
  eastDistrictSpecs.forEach((eb) => {
    boxColliders.push({ minX: eb.x - eb.w / 2, maxX: eb.x + eb.w / 2, minZ: eb.z - eb.d / 2, maxZ: eb.z + eb.d / 2, maxY: eb.h });
    if (!eb.skipMesh) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(eb.w, eb.h, eb.d), getDistrictMat(eb.col));
      m.position.set(eb.x, eb.h / 2, eb.z); m.castShadow = true; m.receiveShadow = true;
      worldGroup.add(m);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(eb.w + 0.35, 0.35, eb.d + 0.35), eb.greenRoof ? matGreenRoof : matSnow);
      roof.position.set(eb.x, eb.h + 0.18, eb.z); worldGroup.add(roof);
    }
    if (eb.label) {
      const tag = makeBuildingTagSprite(eb.label, eb.tagCol || '#38bdf8', 0.85);
      tag.position.set(eb.x, eb.h + 4.0, eb.z);
      worldGroup.add(tag);
    }
  });

  // 載入興大路×國光路東南角「12 樓誠軒」Blender 精細波浪陽台高樓模型（位置 274, -150）
  loadBlenderModel('./models/chengxuan_12f.glb?v=1', (m) => {
    m.position.set(274.0, 0, -150.0);
    worldGroup.add(m);
  });

  // === 興大路 × 國光路大路口（238.5, -174.0）四角地標實景還原 ===
  (function buildXingdaGuoguangCorners() {
    // 1. 西南角（校園東北角 217.5, -142.5）：巨大白色立體「NCHU」字體地標＋二階深灰石材基座（緊鄰歷史舊校門北側、兩者間完全無圍牆，遠離興大路與國光路車道！）
    const nchuGrp = new THREE.Group();
    nchuGrp.position.set(217.5, 0, -142.5);
    nchuGrp.rotation.y = Math.PI * 0.75; // 正面 +Z 指向 (+0.707, -0.707) 東北方大路口 (238.5, -174)！
    const matPlinth = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 });
    const matPlaza  = new THREE.MeshStandardMaterial({ color: '#d8d2c7', roughness: 0.88 });
    const matWhiteL = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.12 });
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.10, 5.6), matPlaza);
    plaza.position.y = 0.05; plaza.receiveShadow = true; nchuGrp.add(plaza);
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.45, 4.2), matPlinth);
    step1.position.y = 0.28; step1.castShadow = true; step1.receiveShadow = true; nchuGrp.add(step1);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.45, 3.0), matPlinth);
    step2.position.y = 0.72; step2.castShadow = true; step2.receiveShadow = true; nchuGrp.add(step2);
    const addBar = (x, y, w, h, rotZ = 0) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.55), matWhiteL);
      b.position.set(x, 0.95 + y, 0); b.rotation.z = rotZ; b.castShadow = true; nchuGrp.add(b);
    };
    const LH = 3.2, LT = 0.48;
    // N (centered x = -4.2)
    addBar(-5.1, LH / 2, LT, LH); addBar(-3.3, LH / 2, LT, LH); addBar(-4.2, LH / 2, LT, 3.55, 0.52);
    // C (centered x = -1.4)
    addBar(-2.2, LH / 2, LT, LH); addBar(-1.3, LH - LT / 2, 1.9, LT); addBar(-1.3, LT / 2, 1.9, LT);
    // H (centered x = +1.4)
    addBar(0.5, LH / 2, LT, LH); addBar(2.3, LH / 2, LT, LH); addBar(1.4, LH / 2, 1.8, LT);
    // U (centered x = +4.2)
    addBar(3.3, LH / 2, LT, LH); addBar(5.1, LH / 2, LT, LH); addBar(4.2, LT / 2, 2.2, LT);
    worldGroup.add(nchuGrp);
    boxColliders.push({ minX: 213.0, maxX: 222.0, minZ: -147.0, maxZ: -138.0, maxY: 4.5 });

    // 2. 西北角（216, -198）：七樓暖杏色轉角華廈（一樓亮黃「永慶不動產」招牌＋二樓白色廣告橫幅！）
    const nwGrp = new THREE.Group();
    nwGrp.position.set(216.0, 0, -198.0);
    const nwBody = new THREE.Mesh(new THREE.BoxGeometry(20, 22.5, 16), getDistrictMat('#d7b6a4'));
    nwBody.position.y = 11.25; nwBody.castShadow = true; nwBody.receiveShadow = true; nwGrp.add(nwBody);
    const nwRoof = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.4, 16.4), matSnow);
    nwRoof.position.y = 22.7; nwGrp.add(nwRoof);
    // 一樓「永慶不動產」亮黃常態店面招牌
    const ycTex = makeSignTexture('永慶不動產', '#facc15', '#1e293b', 512, 112, 56);
    const ycMat = new THREE.MeshStandardMaterial({ map: ycTex, roughness: 0.45 });
    const ycS = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 1.8), ycMat);
    ycS.position.set(0, 3.6, 8.08); nwGrp.add(ycS);
    const ycE = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 1.8), ycMat);
    ycE.rotation.y = Math.PI / 2; ycE.position.set(10.08, 3.6, 0); nwGrp.add(ycE);
    worldGroup.add(nwGrp);
    const ycTag = makeBuildingTagSprite('永慶不動產 · 7F華廈', '#f59e0b', 0.80);
    ycTag.position.set(216.0, 26.2, -198.0); worldGroup.add(ycTag);

    // 3. 東北角（282, -206）：國光國小（現代白色三樓校舍群＋大片綠樹轉角校園）
    const esMat = getDistrictMat('#edf1f5');
    [
      [274, -208, 28, 11.5, 12],
      [304, -204, 20, 11.5, 18]
    ].forEach(([ex, ez, ew, eh, ed]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ew, eh, ed), esMat);
      m.position.set(ex, eh / 2, ez); m.castShadow = true; m.receiveShadow = true; worldGroup.add(m);
      const rf = new THREE.Mesh(new THREE.BoxGeometry(ew + 0.4, 0.35, ed + 0.4), matSnow);
      rf.position.set(ex, eh + 0.18, ez); worldGroup.add(rf);
    });
    const esTag = makeBuildingTagSprite('國光國小', '#34d399', 0.88);
    esTag.position.set(282.0, 16.0, -206.0); worldGroup.add(esTag);

    // 4. 興大路 × 國光路大路口四向「綠底白色斑馬線」（還原 4 張街景照路口標線！）
    const matGreenPad = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.82 });
    const matWhiteBar = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.78 });
    const addGreenXwalk = (cx, cz, w, rotY) => {
      const g = new THREE.Group(); g.position.set(cx, 0.098, cz); g.rotation.y = rotY;
      const bg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, 3.2), matGreenPad);
      g.add(bg);
      const n = Math.floor(w / 1.3);
      for (let i = 0; i < n; i++) {
        const ox = -w / 2 + 0.65 + (i * (w - 1.3)) / Math.max(1, n - 1);
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.026, 2.8), matWhiteBar);
        s.position.x = ox; g.add(s);
      }
      worldGroup.add(g);
    };
    addGreenXwalk(238.5, -163.5, 17.5, 0);              // 南側斑馬線
    addGreenXwalk(238.5, -184.5, 17.5, 0);              // 北側斑馬線
    addGreenXwalk(227.5, -174.0, 15.5, Math.PI / 2);    // 西側斑馬線
    addGreenXwalk(249.5, -174.0, 15.5, Math.PI / 2);    // 東側斑馬線

    // 5. 歷史舊校門（緊鄰 NCHU 招牌南側、國光路東側一門開口 x=224.0, z=-132.0）：四座深綠蛇紋石方柱＋入口白色網狀線！
    const mc = document.createElement('canvas');
    mc.width = 128; mc.height = 128;
    const mg = mc.getContext('2d');
    mg.fillStyle = '#2e443b'; mg.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      mg.fillStyle = i % 3 === 0 ? 'rgba(195,212,202,0.22)' : (i % 2 === 0 ? 'rgba(68,98,85,0.45)' : 'rgba(22,34,29,0.45)');
      mg.fillRect((i * 37) % 120, (i * 53) % 120, 10 + (i % 14), 6 + (i % 10));
    }
    const marbleTex = new THREE.CanvasTexture(mc);
    marbleTex.wrapS = marbleTex.wrapT = THREE.RepeatWrapping;
    marbleTex.colorSpace = THREE.SRGBColorSpace;
    const matMarble = new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.38, metalness: 0.12 });
    const matPlaque = new THREE.MeshStandardMaterial({ map: marbleTex, color: '#a8bfb4', roughness: 0.32, metalness: 0.18 });
    const matBollardY = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.50 });

    // 四座對稱深綠蛇紋石門柱（內側兩座高 4.2m 主柱含浮雕方碑，外側兩座高 3.1m 副柱，中央與兩側皆可自由通行！）
    [
      { z: -139.6, w: 1.05, h: 3.1, main: false },
      { z: -135.8, w: 1.48, h: 4.2, main: true  },
      { z: -128.2, w: 1.48, h: 4.2, main: true  },
      { z: -124.4, w: 1.05, h: 3.1, main: false }
    ].forEach((p) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.w), matMarble);
      col.position.set(224.0, p.h * 0.5, p.z); col.castShadow = true; col.receiveShadow = true; worldGroup.add(col);
      const snowCap = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.08, 0.10, p.w + 0.08), matSnow);
      snowCap.position.set(224.0, p.h + 0.05, p.z); worldGroup.add(snowCap);
      if (p.main) {
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.95), matPlaque);
        plaque.position.set(224.0 + p.w * 0.5 + 0.04, 2.35, p.z); worldGroup.add(plaque);
      }
      boxColliders.push({
        minX: 224.0 - p.w * 0.5, maxX: 224.0 + p.w * 0.5,
        minZ: p.z - p.w * 0.5,   maxZ: p.z + p.w * 0.5,
        maxY: p.h + 0.2
      });
    });
    // 門內低矮黃色阻車柱列
    for (let bz = -134.2; bz <= -129.8; bz += 1.1) {
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 8), matBollardY);
      bol.position.set(221.8, 0.36, bz); worldGroup.add(bol);
    }
    // 舊校門前白色交叉網狀線
    const gridGrp = new THREE.Group();
    gridGrp.position.set(227.2, 0.096, -132.0);
    const frameW = 4.6, frameD = 12.6;
    [[0, -frameD / 2, frameW, 0.16], [0, frameD / 2, frameW, 0.16], [-frameW / 2, 0, 0.16, frameD], [frameW / 2, 0, 0.16, frameD]].forEach(([ox, oz, bw, bd]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.02, bd), matWhiteBar);
      b.position.set(ox, 0, oz); gridGrp.add(b);
    });
    for (let di = -2; di <= 2; di++) {
      const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 6.2), matWhiteBar);
      d1.position.set(0, 0, di * 2.1); d1.rotation.y = Math.PI / 4; gridGrp.add(d1);
      const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 6.2), matWhiteBar);
      d2.position.set(0, 0, di * 2.1); d2.rotation.y = -Math.PI / 4; gridGrp.add(d2);
    }
    worldGroup.add(gridGrp);
    const oldGateTag = makeBuildingTagSprite('歷史舊校門', '#fb923c', 0.88);
    oldGateTag.position.set(224.0, 7.6, -132.0); worldGroup.add(oldGateTag);

    // 6. 興大路東北角段（所有分隔島、車道、路邊機車格、綠籬與自行車道完全平行對齊北側興大路 z=-174，絕不斜切車道！）
    const matMedGrassNE = new THREE.MeshStandardMaterial({ color: '#5c8562', roughness: 0.94 });
    const matMedCurbNE  = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 });

    // (6a) 中央大王椰子分隔島（正對北側興大路中心 z=-174.0，僅於仁德街路口以東 x∈[137, 216]！）
    const cMed = new THREE.Mesh(new THREE.BoxGeometry(79, 0.24, 2.0), matMedCurbNE);
    cMed.position.set(176.5, 0.12, -174.0); cMed.receiveShadow = true; worldGroup.add(cMed);
    const cMedG = new THREE.Mesh(new THREE.BoxGeometry(78.2, 0.28, 1.5), matMedGrassNE);
    cMedG.position.set(176.5, 0.15, -174.0); worldGroup.add(cMedG);
    boxColliders.push({ minX: 137, maxX: 216, minZ: -175.0, maxZ: -173.0, maxY: 0.5 });

    // (6b) 北側慢車道大喬木分隔島（z=-182.8, x∈[137, 216]，種滿 4–6 層樓高大喬木！）
    const nMed = new THREE.Mesh(new THREE.BoxGeometry(79, 0.24, 2.6), matMedCurbNE);
    nMed.position.set(176.5, 0.12, -182.8); nMed.receiveShadow = true; worldGroup.add(nMed);
    const nMedG = new THREE.Mesh(new THREE.BoxGeometry(78.2, 0.28, 2.1), matMedGrassNE);
    nMedG.position.set(176.5, 0.15, -182.8); worldGroup.add(nMedG);

    // (6c) 南側「台中積善公有機車停車場」：西半 (x∈[112, 156]) 內縮寬闊三排＋外側大王椰子分隔島 (z=-166.8)；東半 (x∈[156, 206]) 緊貼路緣單排停靠 (z=-164.8)！
    const lotPoly = [[112, -166.0], [206, -166.0], [206, -163.2], [156, -163.2], [156, -153.8], [112, -153.8]];
    const lotMesh = new THREE.Mesh(new THREE.ShapeGeometry(makeXZShape(lotPoly)), matAlleyAsphalt);
    lotMesh.rotation.x = -Math.PI / 2; lotMesh.position.y = 0.055; lotMesh.receiveShadow = true; worldGroup.add(lotMesh);
    // 百公尺無椰子樹路段的路邊防撞警示軟桿（每 6m 一根立於白色邊線 z=-166.0 旁）
    for (let bx = 160; bx <= 204; bx += 6) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.78, 8), matBollardY);
      post.position.set(bx, 0.39, -166.0); worldGroup.add(post);
    }
    // 外側停車場大王椰子分隔島（位於西側入口 x=118 以東至仁德街口附近 x∈[118, 128] 與 [137, 156]，完全平行於興大路 z=-166.8！）
    [[118, 128], [137, 156]].forEach(([xA, xB]) => {
      const len = xB - xA, midX = (xA + xB) / 2;
      const sDiv = new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, 1.6), matMedCurbNE);
      sDiv.position.set(midX, 0.12, -166.8); sDiv.receiveShadow = true; worldGroup.add(sDiv);
      const sDivG = new THREE.Mesh(new THREE.BoxGeometry(len - 0.8, 0.28, 1.2), matMedGrassNE);
      sDivG.position.set(midX, 0.15, -166.8); worldGroup.add(sDivG);
    });
    // 停車場西側主入口（x = 110..118，還原 168 Xingda Rd 街景照！）：寬敞出入口鋪面＋3 根圓形灰石防撞車阻＋草地邊直立藍底「P」牌！
    const entApron = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, 7.6), matAlleyAsphalt);
    entApron.position.set(114.0, 0.048, -162.8); entApron.receiveShadow = true; worldGroup.add(entApron);
    const matStoneBol = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.85 });
    [-164.8, -162.6, -160.4].forEach((bz) => {
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.78, 12), matStoneBol);
      bol.position.set(114.8, 0.39, bz); bol.castShadow = true; worldGroup.add(bol);
    });
    const pPoleW = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 8), matMedCurbNE);
    pPoleW.position.set(112.2, 1.25, -159.4); worldGroup.add(pPoleW);
    const pSignW = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.85, 0.62),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('P', '#1d4ed8', '#ffffff', 128, 160, 86), roughness: 0.45 })
    );
    pSignW.position.set(112.2, 2.35, -159.4); worldGroup.add(pSignW);
    // 仁德街口東側藍底「公有 P」標誌牌（x=139, z=-166.8）
    const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), matMedCurbNE);
    pPole.position.set(139.0, 1.3, -166.8); worldGroup.add(pPole);
    const pSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.88, 0.08),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('公有 P', '#1d4ed8', '#ffffff', 256, 144, 72), roughness: 0.45 })
    );
    pSign.position.set(139.0, 2.35, -166.8); worldGroup.add(pSign);

    // (6d) 仁德街 × 興大路交叉口白色斑馬線（南北向橫跨興大路 x=132.5 ＋ 東西向橫跨仁德街 z=-186.0）
    const addWhiteZebra = (cx, cz, w, rotY) => {
      const g = new THREE.Group(); g.position.set(cx, 0.098, cz); g.rotation.y = rotY;
      const n = Math.floor(w / 1.25);
      for (let i = 0; i < n; i++) {
        const ox = -w / 2 + 0.6 + (i * (w - 1.2)) / Math.max(1, n - 1);
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.024, 3.0), matWhiteBar);
        s.position.x = ox; g.add(s);
      }
      worldGroup.add(g);
    };
    addWhiteZebra(132.5, -174.0, 16.0, Math.PI / 2);
    addWhiteZebra(124.5, -186.0, 12.0, 0);

    // 7. 大門口（興大路 × 學府路路口 -7.6, -174）360° 環景街景精準對齊中興路雙黃線軸線！
    // (7a) 四向斑馬線：南／東／西三側為街景「綠底白色斑馬線」、北側（跨綠川橋前）為「白色斑馬線」
    addGreenXwalk(-7.6,  -163.5, 16.0, 0);              // 南側（大門口前）
    addGreenXwalk( 2.9,  -174.0, 15.5, Math.PI / 2);    // 東側（往天橋方向）
    addGreenXwalk(-18.1, -174.0, 15.5, Math.PI / 2);    // 西側（往人文大樓方向）
    addWhiteZebra(-7.6,  -184.5, 15.0, 0);              // 北側（往學府路跨河橋）

    // (7b) 學府路北端跨河後真實街景：左側先是 3 層樓「福隆宮」＋後方 12 樓「屈臣氏」大樓；右側為 12 樓「7-11／台中市召會」大樓！
    // (i) 3 層樓「福隆宮」（-26.5, -209，對齊學府路西側！）
    const flGrp = new THREE.Group();
    flGrp.position.set(-26.5, 0, -209.0);
    const matFlWall = new THREE.MeshStandardMaterial({ color: '#6b3a32', roughness: 0.78 });
    const matFlGold = new THREE.MeshStandardMaterial({ color: '#c89b3c', roughness: 0.45, metalness: 0.35 });
    const matFlRoof = new THREE.MeshStandardMaterial({ color: '#b4432c', roughness: 0.60 });
    const matFlGrn  = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });
    const matFlRed  = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const matFlSilv = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.32, metalness: 0.75 });
    const flBody = new THREE.Mesh(new THREE.BoxGeometry(15.0, 10.5, 11.0), matFlWall);
    flBody.position.y = 5.25; flBody.castShadow = true; flBody.receiveShadow = true; flGrp.add(flBody);
    // 2F 與 3F 陽台金色浮雕飾帶
    [4.2, 7.6].forEach(by => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.95, 0.55), matFlGold);
      band.position.set(0, by, 5.55); flGrp.add(band);
    });
    // 傳統飛簷翹脊屋頂＋「福隆宮」金字匾額
    const flRoof = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.35, 12.0), matFlRoof);
    flRoof.position.y = 11.15; flRoof.castShadow = true; flGrp.add(flRoof);
    const flRidge = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.55, 1.2), matFlGold);
    flRidge.position.set(0, 12.0, 2.2); flGrp.add(flRidge);
    const flPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.45),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('福隆宮', '#7f1d1d', '#fde047', 256, 80, 48), roughness: 0.45 })
    );
    flPlaque.position.set(0, 11.1, 6.08); flGrp.add(flPlaque);
    // 1F 入口整排紅燈籠＋右側綠色帆布遮雨棚＋東南角銀色金爐
    for (let lx = -6.0; lx <= 6.0; lx += 1.5) {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), matFlRed);
      lan.position.set(lx, 3.1, 5.85); flGrp.add(lan);
    }
    const awning = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 2.8), matFlGrn);
    awning.position.set(3.4, 2.45, 6.8); awning.rotation.x = 0.25; flGrp.add(awning);
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 4.2, 12), matFlSilv);
    burner.position.set(8.2, 2.1, 5.2); burner.castShadow = true; flGrp.add(burner);
    worldGroup.add(flGrp);
    const flTag = makeBuildingTagSprite('福隆宮', '#fb923c', 0.82);
    flTag.position.set(-26.5, 15.2, -209.0); worldGroup.add(flTag);

    // 共用 12 層樓高層建築立面建立器（真實繪製 12 排窗戶＋實體樓層線板＋頂樓機房女兒牆，一眼數出完整 12 層樓！）
    const makeExactFloorsMat = (colHex, floors) => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = colHex; g.fillRect(0, 0, 256, 512);
      const fh = 512 / floors;
      for (let f = 0; f < floors; f++) {
        const y0 = f * fh;
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.fillRect(0, y0, 256, Math.max(2, fh * 0.14));
        g.fillStyle = '#243e56';
        for (let col = 0; col < 5; col++) {
          g.fillRect(12 + col * 48, y0 + fh * 0.28, 30, fh * 0.52);
        }
      }
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.78 });
    };
    const matLedge12 = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.72 });
    const addFloorLedges = (grp, w, d, totalH, floors) => {
      const fh = totalH / floors;
      for (let f = 1; f <= floors; f++) {
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.26, d + 0.45), matLedge12);
        ledge.position.y = f * fh;
        grp.add(ledge);
      }
    };

    // (ii) 福隆宮後方：真實 12 層樓左側大樓（-26.5, -226, 總高 40.8m = 12 層 × 3.4m ＋ 頂樓機房，一樓「屈臣氏 Watsons」！）
    const nw12Grp = new THREE.Group();
    nw12Grp.position.set(-26.5, 0, -226.0);
    const H12 = 40.8; // 12 層樓 × 3.4m/層
    const nw12Body = new THREE.Mesh(new THREE.BoxGeometry(18, H12, 16), makeExactFloorsMat('#d4c2ae', 12));
    nw12Body.position.y = H12 * 0.5; nw12Body.castShadow = true; nw12Body.receiveShadow = true; nw12Grp.add(nw12Body);
    addFloorLedges(nw12Grp, 18, 16, H12, 12);
    const nw12Roof = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.45, 16.5), matSnow);
    nw12Roof.position.y = H12 + 0.22; nw12Grp.add(nw12Roof);
    const nw12Pent = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.6, 7.5), new THREE.MeshStandardMaterial({ color: '#cfc0ae', roughness: 0.80 }));
    nw12Pent.position.set(-2.5, H12 + 2.0, -1.5); nw12Pent.castShadow = true; nw12Grp.add(nw12Pent);
    const watMat = new THREE.MeshStandardMaterial({ map: makeSignTexture('屈臣氏 watsons', '#0d9488', '#ffffff', 512, 112, 50), roughness: 0.45 });
    const watE = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 2.0), watMat);
    watE.rotation.y = Math.PI / 2; watE.position.set(9.12, 3.2, 0); nw12Grp.add(watE);
    const watS = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 2.0), watMat);
    watS.position.set(0, 3.2, 8.12); nw12Grp.add(watS);
    worldGroup.add(nw12Grp);

    // (iii) 右側真實 12 層樓大樓（+12.5, -218, 總高 40.8m = 下 5 層紅磚＋上 7 層白色 ＋ 頂樓機房：一樓「7-ELEVEN」、二樓「台中市召會」！）
    const neGrp = new THREE.Group();
    neGrp.position.set(12.5, 0, -218.0);
    const neBotH = 17.0; // 1F–5F (5 層)
    const neTopH = 23.8; // 6F–12F (7 層) -> 合計 12 層 40.8m！
    const neBot = new THREE.Mesh(new THREE.BoxGeometry(17, neBotH, 16), makeExactFloorsMat('#c98f7b', 5));
    neBot.position.y = neBotH * 0.5; neBot.castShadow = true; neGrp.add(neBot);
    const neTop = new THREE.Mesh(new THREE.BoxGeometry(17, neTopH, 16), makeExactFloorsMat('#e8ecf0', 7));
    neTop.position.y = neBotH + neTopH * 0.5; neTop.castShadow = true; neGrp.add(neTop);
    addFloorLedges(neGrp, 17, 16, H12, 12);
    const neRoof = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.45, 16.5), matSnow);
    neRoof.position.y = H12 + 0.22; neGrp.add(neRoof);
    const nePent = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.8, 7.2), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.78 }));
    nePent.position.set(1.5, H12 + 2.1, -1.5); nePent.castShadow = true; neGrp.add(nePent);
    // 一樓 7-ELEVEN 經典橘綠紅招牌
    const sevMat = new THREE.MeshStandardMaterial({ map: makeSignTexture('7-ELEVEN', '#15803d', '#ffffff', 512, 112, 58), roughness: 0.45 });
    const sevStripe = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5 });
    const sevS = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 1.8), sevMat);
    sevS.position.set(0, 3.2, 8.12); neGrp.add(sevS);
    const sevTopS = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 0.32), sevStripe);
    sevTopS.position.set(0, 4.2, 8.13); neGrp.add(sevTopS);
    const sevW = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 1.8), sevMat);
    sevW.rotation.y = -Math.PI / 2; sevW.position.set(-8.62, 3.2, 0); neGrp.add(sevW);
    // 二樓「台中市召會」白底藍字招牌
    const chMat = new THREE.MeshStandardMaterial({ map: makeSignTexture('台中市召會', '#f8fafc', '#1e3a8a', 512, 112, 54), roughness: 0.48 });
    const chS = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 1.8), chMat);
    chS.position.set(0, 6.2, 8.12); neGrp.add(chS);
    const chW = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 1.8), chMat);
    chW.rotation.y = -Math.PI / 2; chW.position.set(-8.62, 6.2, 0); neGrp.add(chW);
    worldGroup.add(neGrp);

    // (7c) 大門口西側白色現代長型警衛室（南移至 z=-145.5 與校門牌樓切齊，完全不擋北側綠帶單車道 z=-157.8！）
    const pavGrp = new THREE.Group();
    pavGrp.position.set(-25.5, 0, -145.5);
    const pavBody = new THREE.Mesh(new THREE.BoxGeometry(12.5, 3.0, 4.2), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 }));
    pavBody.position.y = 1.5; pavBody.castShadow = true; pavBody.receiveShadow = true; pavGrp.add(pavBody);
    const pavGlass = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.9, 4.32), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.2, metalness: 0.45 }));
    pavGlass.position.y = 1.4; pavGrp.add(pavGlass);
    const pavRoof = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.35, 5.2), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 }));
    pavRoof.position.y = 3.15; pavRoof.castShadow = true; pavGrp.add(pavRoof);
    worldGroup.add(pavGrp);
    boxColliders.push({ minX: -31.9, maxX: -19.1, minZ: -147.8, maxZ: -143.2, maxY: 3.4 });

    // (7e) 大門口西側單車道南方的「機車專用柏油小巷」（x∈[-134, -32], z=-149.2, 寬 7.8m，銜接校門前廣場且完全避開單車道與警衛室！）
    const westMotoLane = new THREE.Mesh(new THREE.BoxGeometry(102, 0.08, 7.8), matAlleyAsphalt);
    westMotoLane.position.set(-83.0, 0.044, -149.2); westMotoLane.receiveShadow = true; worldGroup.add(westMotoLane);

    // (7d) 大門口路口兩組高架紅綠燈號誌懸臂桿（東南／西北對角，對齊中心 x = -7.6）
    const matSigPole = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.42, metalness: 0.55 });
    const matSigBox  = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 });
    const matSigGrn  = new THREE.MeshBasicMaterial({ color: '#22c55e' });
    const matSigRed  = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    [[-18.1, -183.0, 0], [2.9, -165.0, Math.PI]].forEach(([sx, sz, srot]) => {
      const sg = new THREE.Group(); sg.position.set(sx, 0, sz); sg.rotation.y = srot;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.4, 8), matSigPole);
      pole.position.y = 3.2; pole.castShadow = true; sg.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 0.14), matSigPole);
      arm.position.set(3.4, 6.1, 0); sg.add(arm);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.52, 0.34), matSigBox);
      box.position.set(4.5, 6.1, 0); sg.add(box);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), srot === 0 ? matSigRed : matSigGrn);
      lamp.position.set(4.5, 6.1, 0.18); sg.add(lamp);
      worldGroup.add(sg);
    });

    // 8. 西北角「頂橋路口（x=-126, z=-174）」三向斑馬線、紅綠燈號誌與橋邊「頂橋福德宮」！
    addWhiteZebra(-117.5, -174.0, 15.5, Math.PI / 2);   // 東側斑馬線
    addWhiteZebra(-134.5, -174.0, 15.5, Math.PI / 2);   // 西側斑馬線
    addWhiteZebra(-126.0, -183.6, 10.2, 0);             // 北側往頂橋斑馬線
    [[-134.8, -165.2, Math.PI], [-133.2, -182.6, 0]].forEach(([sx, sz, srot]) => {
      const sg = new THREE.Group(); sg.position.set(sx, 0, sz); sg.rotation.y = srot;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 6.2, 8), matSigPole);
      pole.position.y = 3.1; pole.castShadow = true; sg.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.13, 0.13), matSigPole);
      arm.position.set(3.1, 5.9, 0); sg.add(arm);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 0.32), matSigBox);
      box.position.set(4.2, 5.9, 0); sg.add(box);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), srot === 0 ? matSigRed : matSigGrn);
      lamp.position.set(4.2, 5.9, 0.17); sg.add(lamp);
      worldGroup.add(sg);
    });

    // 頂橋福德宮（實景還原：面向東側橋頭、深紅拱形鐵皮大屋頂、廟埕廣場、五面紅黃「頂福德宮橋」招牌＋LED跑馬燈＋紅燈籠＋東南角雙層飛簷金爐＆不鏽鋼高煙囪＋矮綠籬！）
    const dqGrp = new THREE.Group();
    dqGrp.position.set(-145.5, 0, -190.2);
    dqGrp.rotation.y = 0.08;
    const matDqRed   = new THREE.MeshStandardMaterial({ color: '#862620', roughness: 0.72, metalness: 0.18 });
    const matDqDark  = new THREE.MeshStandardMaterial({ color: '#5c1915', roughness: 0.78 });
    const matDqConc  = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88 });
    const matDqGold  = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.46, metalness: 0.32 });
    const matDqTile  = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.55 });
    const matDqSilv  = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.28, metalness: 0.82 });
    const matDqHedge = new THREE.MeshStandardMaterial({ color: '#5b8259', roughness: 0.90 });
    const matDqWarm  = new THREE.MeshBasicMaterial({ color: '#fef08a' });
    const matDqLant  = new THREE.MeshBasicMaterial({ color: '#ef4444' });

    // 廟埕水泥廣場（向東延伸至頂橋路緣）
    const dqPlaza = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.14, 12.2), matDqConc);
    dqPlaza.position.set(5.6, 0.07, 0); dqPlaza.receiveShadow = true; dqGrp.add(dqPlaza);

    // 廟身主體（深紅鐵皮三面牆＋正面開放拜亭＋內部溫暖神龕）
    const dqBack = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 11.4), matDqRed);
    dqBack.position.set(-2.6, 2.2, 0); dqBack.castShadow = true; dqBack.receiveShadow = true; dqGrp.add(dqBack);
    [-5.55, 5.55].forEach(sz => {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 0.32), matDqRed);
      sideW.position.set(2.7, 2.2, sz); sideW.castShadow = true; dqGrp.add(sideW);
    });
    const dqAltar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, 5.6), matDqWarm);
    dqAltar.position.set(1.08, 1.8, 0); dqGrp.add(dqAltar);
    [-4.2, -1.6, 1.6, 4.2].forEach(pz => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.3, 8), matDqDark);
      col.position.set(4.1, 2.15, pz); dqGrp.add(col);
    });

    // 深紅圓拱形鐵皮大屋頂（Barrel Vault 弧形屋面＋前後圓拱山牆）
    const archGeo = new THREE.CylinderGeometry(6.35, 6.35, 11.8, 22, 1, false, 0, Math.PI);
    archGeo.rotateZ(-Math.PI / 2);
    archGeo.scale(1.0, 0.36, 1.0);
    const dqRoof = new THREE.Mesh(archGeo, matDqRed);
    dqRoof.position.set(-1.3, 4.35, 0); dqRoof.castShadow = true; dqRoof.receiveShadow = true; dqGrp.add(dqRoof);
    [4.58, -7.18].forEach((gx, gi) => {
      const capGeo = new THREE.CircleGeometry(6.32, 22, 0, Math.PI);
      capGeo.scale(1.0, 0.36, 1.0);
      const cap = new THREE.Mesh(capGeo, matDqRed);
      cap.position.set(gx, 4.35, 0);
      cap.rotation.y = gi === 0 ? Math.PI / 2 : -Math.PI / 2;
      dqGrp.add(cap);
    });

    // 正面簷口五面方型大招牌（面向東側 +X，由南至北依實景排列：黃「橋」紅「宮」紅「德」紅「福」黃「頂」，右至左讀即「頂橋福德宮」！）
    [
      { ch: '橋', z:  4.0, bg: '#facc15', fg: '#b91c1c' },
      { ch: '宮', z:  2.0, bg: '#dc2626', fg: '#fde047' },
      { ch: '德', z:  0.0, bg: '#dc2626', fg: '#fde047' },
      { ch: '福', z: -2.0, bg: '#dc2626', fg: '#fde047' },
      { ch: '頂', z: -4.0, bg: '#facc15', fg: '#b91c1c' }
    ].forEach(p => {
      const sq = new THREE.Mesh(
        new THREE.PlaneGeometry(1.28, 1.28),
        new THREE.MeshStandardMaterial({ map: makeSignTexture(p.ch, p.bg, p.fg, 128, 128, 86), roughness: 0.42 })
      );
      sq.rotation.y = Math.PI / 2;
      sq.position.set(4.64, 4.15, p.z);
      dqGrp.add(sq);
    });

    // 招牌上方暗底 LED 跑馬燈橫匾＋下方整排小紅燈籠
    const ledSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.68),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('頂橋福德宮 · 敬祝平安順心', '#1e293b', '#f97316', 512, 64, 34), roughness: 0.45 })
    );
    ledSign.rotation.y = Math.PI / 2;
    ledSign.position.set(4.65, 5.22, 0);
    dqGrp.add(ledSign);
    for (let lz = -4.6; lz <= 4.6; lz += 0.92) {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 7), matDqLant);
      lan.position.set(4.52, 3.25, lz); dqGrp.add(lan);
    }

    // 廟埕中央青銅天公爐
    const censer = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.42, 0.95, 10), matDqDark);
    censer.position.set(6.5, 0.62, 0.6); censer.castShadow = true; dqGrp.add(censer);

    // 東南角傳統雙層飛簷金爐＋高聳銀色不鏽鋼排煙管（實景路口最顯眼地標！）
    const furnace = new THREE.Group();
    furnace.position.set(7.8, 0, 4.4);
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 2.4, 8), matDqRed);
    fBase.position.y = 1.2; fBase.castShadow = true; furnace.add(fBase);
    const fEave1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.65, 8), matDqTile);
    fEave1.position.y = 2.65; fEave1.castShadow = true; furnace.add(fEave1);
    const fMid = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.70, 0.95, 8), matDqGold);
    fMid.position.y = 3.25; furnace.add(fMid);
    const fEave2 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.60, 8), matDqTile);
    fEave2.position.y = 3.95; furnace.add(fEave2);
    const fPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 7.4, 10), matDqSilv);
    fPipe.position.set(0.85, 3.7, 0.35); fPipe.castShadow = true; furnace.add(fPipe);
    const fElbow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.28), matDqSilv);
    fElbow.position.set(0.45, 2.6, 0.18); furnace.add(fElbow);
    dqGrp.add(furnace);

    // 廟埕南側路緣矮綠籬
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.95, 0.75), matDqHedge);
    hedge.position.set(7.4, 0.48, 5.9); hedge.castShadow = true; hedge.receiveShadow = true; dqGrp.add(hedge);
    worldGroup.add(dqGrp);

    boxColliders.push({ minX: -151.8, maxX: -141.0, minZ: -196.4, maxZ: -184.2, maxY: 7.2 });
    boxColliders.push({ minX: -139.0, maxX: -136.2, minZ: -187.0, maxZ: -184.0, maxY: 5.5 });
    const dqTag = makeBuildingTagSprite('頂橋福德宮', '#fb923c', 0.82);
    dqTag.position.set(-145.5, 9.6, -190.2); worldGroup.add(dqTag);

    // 永東街對岸街角住宅（跨過頂橋北望實景背景）
    [
      [-138.0, -236.0, 15.0, 16.5, 11.0, '#e5e7eb'],
      [-113.0, -235.0, 16.0, 12.8, 11.0, '#e6d8c8']
    ].forEach(([bx, bz, bw, bh, bd, col]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), getDistrictMat(col));
      m.position.set(bx, bh / 2, bz); m.castShadow = true; m.receiveShadow = true; worldGroup.add(m);
      const rf = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.35, bd + 0.4), matSnow);
      rf.position.set(bx, bh + 0.18, bz); worldGroup.add(rf);
    });

    // 9. 西側校門（興大路 × 美村路二段路口 -192, -65.5）360° 實景：美村路跨綠川四線大橋、四向白斑馬線、紅綠燈與對岸四樓騎樓街屋！
    const matMcRoad = new THREE.MeshStandardMaterial({ color: '#3b4252', roughness: 0.88 });
    const matMcYel  = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.72 });
    const matMcRail = new THREE.MeshStandardMaterial({ color: '#272c35', roughness: 0.48, metalness: 0.58 });
    const matMcWalk = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.84 });
    // 美村路二段跨綠川四線大橋（自 x=-200 向西延伸至 x=-274，寬 16m）
    const mcBridge = new THREE.Mesh(new THREE.BoxGeometry(74.0, 0.16, 16.0), matMcRoad);
    mcBridge.position.set(-237.0, 0.085, -65.5); mcBridge.receiveShadow = true; worldGroup.add(mcBridge);
    [-0.18, 0.18].forEach(oz => {
      const yl = new THREE.Mesh(new THREE.BoxGeometry(66.0, 0.02, 0.12), matMcYel);
      yl.position.set(-238.0, 0.175, -65.5 + oz); worldGroup.add(yl);
    });
    // 美村橋雙側寬敞花崗岩人行道＋深色河濱金屬欄杆（x ∈ [-216, -200]）
    [-74.6, -56.4].forEach(bz => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.22, 2.4), matMcWalk);
      sw.position.set(-208.5, 0.12, bz); sw.receiveShadow = true; worldGroup.add(sw);
      const edgeZ = bz + (bz < -65.5 ? -1.05 : 1.05);
      [0.52, 0.96].forEach(ry => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.08, 0.08), matMcRail);
        rail.position.set(-208.5, ry, edgeZ); worldGroup.add(rail);
      });
      for (let rx = -216.5; rx <= -200.5; rx += 2.6) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.02, 0.10), matMcRail);
        post.position.set(rx, 0.51, edgeZ); worldGroup.add(post);
      }
    });
    // 西門路口四向白色斑馬線＋三組高架懸臂紅綠燈號誌桿
    addWhiteZebra(-182.5, -65.5, 11.5, Math.PI / 2); // 東側（西門入口）
    addWhiteZebra(-200.8, -65.5, 15.2, Math.PI / 2); // 西側（美村路橋頭）
    addWhiteZebra(-192.0, -75.0, 15.5, 0);           // 北側（興大路往西北）
    addWhiteZebra(-192.0, -56.0, 15.5, 0);           // 南側（興大路往南）
    [
      [-183.6, -56.2, Math.PI, true],  // 東南角（紅燈）
      [-183.6, -74.8, Math.PI, false], // 東北角（綠燈）
      [-200.6, -74.8, 0, true],        // 西北角（紅燈）
      [-200.6, -56.2, 0, false]        // 西南角（綠燈）
    ].forEach(([sx, sz, srot, isRed]) => {
      const sg = new THREE.Group(); sg.position.set(sx, 0, sz); sg.rotation.y = srot;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 6.2, 8), matSigPole);
      pole.position.y = 3.1; pole.castShadow = true; sg.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.13, 0.13), matSigPole);
      arm.position.set(3.0, 5.9, 0); sg.add(arm);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 0.32), matSigBox);
      box.position.set(4.1, 5.9, 0); sg.add(box);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), isRed ? matSigRed : matSigGrn);
      lamp.position.set(4.1, 5.9, 0.17); sg.add(lamp);
      worldGroup.add(sg);
    });
    // 美村路二段跨橋西望兩側 4 層樓暖灰騎樓街屋群（實景街景對岸建築）
    [
      [-232.0, -81.0, 22.0, 14.0, 13.0, '#c8c4bc'],
      [-257.0, -81.0, 22.0, 13.2, 13.0, '#d5cec4'],
      [-232.0, -50.0, 22.0, 14.2, 13.0, '#bfc1c4'],
      [-257.0, -50.0, 22.0, 13.5, 13.0, '#d1ccc4']
    ].forEach(([bx, bz, bw, bh, bd, col]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), getDistrictMat(col));
      m.position.set(bx, bh / 2, bz); m.castShadow = true; m.receiveShadow = true; worldGroup.add(m);
      const rf = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.35, bd + 0.4), matSnow);
      rf.position.set(bx, bh + 0.18, bz); worldGroup.add(rf);
    });

    // 10. 南門路 × 正義街／南門路59巷路口（340.0, -64.0）360° 環景精準實景校正！
    // (10a) 四向白色斑馬線＋四組高架懸臂紅綠燈號誌桿
    addWhiteZebra(340.0, -72.8, 10.0, 0);            // 北側（正義街）
    addWhiteZebra(340.0, -55.2, 10.0, 0);            // 南側（南門路59巷）
    addWhiteZebra(332.8, -64.0, 13.2, Math.PI / 2);  // 西側（南門路往國光路）
    addWhiteZebra(347.2, -64.0, 13.2, Math.PI / 2);  // 東側（南門路往東）
    [
      [333.6, -71.8, 0, true],         // 西北角
      [346.4, -71.8, Math.PI, false],  // 東北角
      [333.6, -56.2, 0, false],        // 西南角
      [346.4, -56.2, Math.PI, true]    // 東南角
    ].forEach(([sx, sz, srot, isRed]) => {
      const sg = new THREE.Group(); sg.position.set(sx, 0, sz); sg.rotation.y = srot;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 6.2, 8), matSigPole);
      pole.position.y = 3.1; pole.castShadow = true; sg.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.13, 0.13), matSigPole);
      arm.position.set(2.8, 5.9, 0); sg.add(arm);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 0.32), matSigBox);
      box.position.set(3.8, 5.9, 0); sg.add(box);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), isRed ? matSigRed : matSigGrn);
      lamp.position.set(3.8, 5.9, 0.17); sg.add(lamp);
      worldGroup.add(sg);
    });

    // (10b) 西北側（325.5, -77.5）：3 層樓白牆紅棕框角間建築（高 10.2m = 3F × 3.4m，依街景圖 2！）
    const nwNmGrp = new THREE.Group();
    nwNmGrp.position.set(325.5, 0, -77.5);
    const matNmWhite = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.78 });
    const matNmTerra = new THREE.MeshStandardMaterial({ color: '#9a3c2f', roughness: 0.72 });
    const matNmBase  = new THREE.MeshStandardMaterial({ color: '#443832', roughness: 0.80 });
    const nwNmBody = new THREE.Mesh(new THREE.BoxGeometry(14.6, 10.2, 9.6), makeExactFloorsMat('#eef2f6', 3));
    nwNmBody.position.y = 5.1; nwNmBody.castShadow = true; nwNmBody.receiveShadow = true; nwNmGrp.add(nwNmBody);
    // 紅棕色屋頂女兒牆與角柱飾框（街景圖 2 經典外觀）
    const nwTopTrim = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.55, 10.0), matNmTerra);
    nwTopTrim.position.y = 10.2; nwNmGrp.add(nwTopTrim);
    const nwMidTrim = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.32, 9.9), matNmTerra);
    nwMidTrim.position.y = 3.6; nwNmGrp.add(nwMidTrim);
    const nwColE = new THREE.Mesh(new THREE.BoxGeometry(0.42, 10.2, 0.42), matNmTerra);
    nwColE.position.set(7.25, 5.1, 4.75); nwNmGrp.add(nwColE);
    const nw1F = new THREE.Mesh(new THREE.BoxGeometry(14.4, 3.3, 9.4), matNmBase);
    nw1F.position.y = 1.65; nwNmGrp.add(nw1F);
    worldGroup.add(nwNmGrp);
    boxColliders.push({ minX: 318.0, maxX: 333.0, minZ: -82.5, maxZ: -72.5, maxY: 10.6 });

    // (10c) 西南側（325.5, -47.5）：6 層樓暖棕灰轉角大樓（高 20.4m = 6F × 3.4m，深褐石材騎樓＋陽台線板＋「套房出租」紅布條，依街景圖 1！）
    const swNmGrp = new THREE.Group();
    swNmGrp.position.set(325.5, 0, -47.5);
    const swNmBody = new THREE.Mesh(new THREE.BoxGeometry(15.0, 20.4, 15.0), makeExactFloorsMat('#8e7868', 6));
    swNmBody.position.y = 10.2; swNmBody.castShadow = true; swNmBody.receiveShadow = true; swNmGrp.add(swNmBody);
    addFloorLedges(swNmGrp, 15.0, 15.0, 20.4, 6);
    const sw1F = new THREE.Mesh(new THREE.BoxGeometry(15.3, 3.6, 15.3), matNmBase);
    sw1F.position.y = 1.8; swNmGrp.add(sw1F);
    const swRoof = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.4, 15.4), matSnow);
    swRoof.position.y = 20.6; swNmGrp.add(swRoof);
    worldGroup.add(swNmGrp);
    boxColliders.push({ minX: 317.8, maxX: 333.2, minZ: -55.2, maxZ: -39.8, maxY: 20.8 });

    // (10d) 東北側（x∈[346, 412], z∈[-160, -71]）：整個街區巨大汽車停車場＋白色浪板圍籬（依街景圖 3！）
    const neLotPad = new THREE.Mesh(new THREE.BoxGeometry(66.0, 0.12, 88.0), matAlleyAsphalt);
    neLotPad.position.set(379.0, 0.06, -115.2); neLotPad.receiveShadow = true; worldGroup.add(neLotPad);
    const matWhiteFence = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.62, metalness: 0.18 });
    // 西側沿正義街白色浪板圍籬（x = 346.4, z ∈ [-158, -71.2]）
    const fenceW = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.5, 86.8), matWhiteFence);
    fenceW.position.set(346.4, 1.25, -114.6); fenceW.castShadow = true; fenceW.receiveShadow = true; worldGroup.add(fenceW);
    boxColliders.push({ minX: 346.1, maxX: 346.7, minZ: -158.0, maxZ: -71.2, maxY: 2.6 });
    // 南側沿南門路白色浪板圍籬（預留停車場寬敞出入口 x∈[368, 388]！）
    [[346.4, 368.0], [388.0, 411.5]].forEach(([xA, xB]) => {
      const len = xB - xA;
      const fs = new THREE.Mesh(new THREE.BoxGeometry(len, 2.5, 0.28), matWhiteFence);
      fs.position.set((xA + xB) / 2, 1.25, -71.2); fs.castShadow = true; fs.receiveShadow = true; worldGroup.add(fs);
      boxColliders.push({ minX: xA, maxX: xB, minZ: -71.5, maxZ: -70.9, maxY: 2.6 });
    });
    const neLotTag = makeBuildingTagSprite('南門正義大型汽車停車場', '#38bdf8', 0.85);
    neLotTag.position.set(374.0, 8.5, -108.0); worldGroup.add(neLotTag);

    // (10e) 東南側（359.5, -43.5 與 386.5, -43.5）：兩棟真實 10 層樓現代大樓（高 34.0m = 10F × 3.4m，轉角棟一樓「全家 FamilyMart」，依街景圖 4！）
    [
      { cx: 359.5, cz: -43.5, hasFM: true  },
      { cx: 386.5, cz: -43.5, hasFM: false }
    ].forEach(({ cx, cz, hasFM }) => {
      const tGrp = new THREE.Group();
      tGrp.position.set(cx, 0, cz);
      const tH = 34.0; // 真實 10 層樓 × 3.4m
      const tBody = new THREE.Mesh(new THREE.BoxGeometry(22.0, tH, 20.0), makeExactFloorsMat('#b8a490', 10));
      tBody.position.y = tH / 2; tBody.castShadow = true; tBody.receiveShadow = true; tGrp.add(tBody);
      addFloorLedges(tGrp, 22.0, 20.0, tH, 10);
      // 1-2F 深色花崗岩基座騎樓＋2F 景觀露台護欄
      const podium = new THREE.Mesh(new THREE.BoxGeometry(22.6, 6.8, 20.6), matNmBase);
      podium.position.y = 3.4; podium.castShadow = true; tGrp.add(podium);
      const tRoof = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.45, 20.4), matSnow);
      tRoof.position.y = tH + 0.22; tGrp.add(tRoof);
      const tPent = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.6, 7.5), matNmWhite);
      tPent.position.set(0, tH + 2.0, 0); tGrp.add(tPent);
      if (hasFM) {
        // 轉角一樓「全家 FamilyMart（南門店）」綠白藍招牌與明亮落地窗
        const fmGlass = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.8, 0.22), new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 0.2, roughness: 0.16 }));
        fmGlass.position.set(-5.2, 1.5, -10.35); tGrp.add(fmGlass);
        [
          { y: 3.72, h: 0.28, col: '#16a34a' },
          { y: 3.46, h: 0.22, col: '#f8fafc' },
          { y: 3.20, h: 0.28, col: '#0284c7' }
        ].forEach(b => {
          const nB = new THREE.Mesh(new THREE.BoxGeometry(12.2, b.h, 0.26), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.38 }));
          nB.position.set(-5.3, b.y, -10.42); tGrp.add(nB);
          const wB = new THREE.Mesh(new THREE.BoxGeometry(0.26, b.h, 11.2), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.38 }));
          wB.position.set(-11.42, b.y, -4.8); tGrp.add(wB);
        });
        const fmSign = new THREE.Mesh(
          new THREE.PlaneGeometry(5.6, 0.82),
          new THREE.MeshStandardMaterial({ map: makeSignTexture('FamilyMart 全家', '#f8fafc', '#0284c7', 512, 84, 42), roughness: 0.38 })
        );
        fmSign.rotation.y = Math.PI;
        fmSign.position.set(-5.5, 3.46, -10.58); tGrp.add(fmSign);
        const fmTag = makeBuildingTagSprite('全家 FamilyMart', '#f59e0b', 0.80);
        fmTag.position.set(-6.0, 8.2, -10.2); tGrp.add(fmTag);
      }
      worldGroup.add(tGrp);
      boxColliders.push({ minX: cx - 11.4, maxX: cx + 11.4, minZ: cz - 10.4, maxZ: cz + 10.4, maxY: tH + 1 });
    });

    // 11. 國光路（中潭公路）南端經過獸醫教學醫院後的巨大「國光橋」＋ 國光路 × 祥興路東北角「16 層新型現代住宅大樓」！
    // (11a) 巨大國光橋（x = 238.5, z ∈ [230, 308]，寬 20m 四線道跨舊旱溪大橋：中央水泥分隔島＋雙側白灰方柱水泥護欄＋伸縮縫＋黃色網狀線！）
    const ggBrgGrp = new THREE.Group();
    const matGgDeck  = new THREE.MeshStandardMaterial({ color: '#47505e', roughness: 0.86 });
    const matGgConc  = new THREE.MeshStandardMaterial({ color: '#d8dee6', roughness: 0.78 });
    const matGgMed   = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.84 });
    const matGgYel   = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.70 });
    const matGgJoint = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.45, metalness: 0.35 });
    const matGgSteel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.32, metalness: 0.78 });

    // 主橋面（z = 230..308，跨過舊旱溪 z = 246..257 並延伸至南岸）
    const ggDeck = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.42, 78.0), matGgDeck);
    ggDeck.position.set(238.5, 0.21, 269.0); ggDeck.receiveShadow = true; ggBrgGrp.add(ggDeck);
    // 橋下跨河巨型混凝土橋墩（舊旱溪南北岸與河中支撐）
    [244, 258, 276].forEach(pz => {
      [-5.5, 5.5].forEach(ox => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.0), matGgMed);
        pier.position.set(238.5 + ox, -0.9, pz); ggBrgGrp.add(pier);
      });
    });
    // 中央低矮水泥分隔島＋雙側黃線
    const ggMed = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 74.0), matGgMed);
    ggMed.position.set(238.5, 0.56, 269.0); ggMed.castShadow = true; ggBrgGrp.add(ggMed);
    [-0.65, 0.65].forEach(ox => {
      const yl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 74.0), matGgYel);
      yl.position.set(238.5 + ox, 0.44, 269.0); ggBrgGrp.add(yl);
    });
    // 橋面雙側藍色鋼製伸縮縫
    [235.5, 272.5].forEach(jz => {
      const jt = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.03, 0.55), matGgJoint);
      jt.position.set(238.5, 0.435, jz); ggBrgGrp.add(jt);
    });
    // 雙側寬敞水泥人行道＋實景白灰方柱雙橫樑水泥橋欄（x = 228.0 & 249.0）
    [-10.4, 10.4].forEach(ox => {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.28, 76.0), matGgConc);
      walk.position.set(238.5 + ox, 0.52, 269.0); walk.receiveShadow = true; ggBrgGrp.add(walk);
      const edgeX = 238.5 + ox + (ox < 0 ? -0.72 : 0.72);
      [0.88, 1.32].forEach(ry => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 75.5), matGgConc);
        beam.position.set(edgeX, ry, 269.0); beam.castShadow = true; ggBrgGrp.add(beam);
      });
      for (let pz = 232; pz <= 306; pz += 3.2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.24, 0.36), matGgConc);
        post.position.set(edgeX, 0.96, pz); post.castShadow = true; ggBrgGrp.add(post);
      }
      // 橋側弧形高架路燈
      for (let lz = 240; lz <= 296; lz += 28) {
        const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7.2, 8), matGgSteel);
        lp.position.set(edgeX, 4.1, lz); ggBrgGrp.add(lp);
      }
    });
    // 祥興路口東側黃色網狀線（還原街景圖 2 & 3！）
    const yBox = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 11.5),
      new THREE.MeshBasicMaterial({
        map: makeTexture(128, (g, s) => {
          g.clearRect(0, 0, s, s);
          g.strokeStyle = '#facc15'; g.lineWidth = 6;
          g.strokeRect(4, 4, s - 8, s - 8);
          for (let i = -s; i < s * 2; i += 28) {
            g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke();
            g.beginPath(); g.moveTo(i, s); g.lineTo(i + s, 0); g.stroke();
          }
        }, 1, 1, true),
        transparent: true, opacity: 0.85, depthWrite: false
      })
    );
    yBox.rotation.x = -Math.PI / 2;
    yBox.position.set(243.5, 0.115, 224.0); ggBrgGrp.add(yBox);
    // 橋頭西側旱溪河岸自行車道入口不鏽鋼 U 型車阻（還原街景圖 4！）
    [224.2, 226.0].forEach(ux => {
      const uBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.08), matGgSteel);
      uBar.position.set(ux, 0.36, 232.0); ggBrgGrp.add(uBar);
    });
    worldGroup.add(ggBrgGrp);
    const ggBrgTag = makeBuildingTagSprite('國光橋', '#fb923c', 0.96);
    ggBrgTag.position.set(238.5, 11.5, 254.0); worldGroup.add(ggBrgTag);

    // (11b) 東側河濱「祥興路」14 棟全新 16 層現代住宅大樓天際線（每棟高 54.4m = 16F × 3.4m，含西側 7 棟＋東側 7 棟、1240巷口 7-11 祥興門市、大里祥興停車場與祥興路綠帶分隔島！）
    const h16 = 54.4;
    const mat16Light  = makeExactFloorsMat('#e2e6ec', 16);
    const mat16Warm   = makeExactFloorsMat('#d6d3ce', 16);
    const mat16Dark   = makeExactFloorsMat('#262b33', 16);
    const mat16Bronze = new THREE.MeshStandardMaterial({ color: '#7c5c46', roughness: 0.52, metalness: 0.28 });
    const mat16Stone  = new THREE.MeshStandardMaterial({ color: '#1f242c', roughness: 0.68, metalness: 0.15 });
    const mat16Frame  = new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.72 });

    // 祥興路中央綠帶矮灌木分隔島（西段與東段，依街景圖 3 & 5！）
    const matXxMed = new THREE.MeshStandardMaterial({ color: '#5b8259', roughness: 0.90 });
    [[252, 333], [347, 462]].forEach(([xA, xB]) => {
      const len = xB - xA, midX = (xA + xB) / 2;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.28, 1.35), matGgConc);
      curb.position.set(midX, 0.14, 224.0); curb.receiveShadow = true; worldGroup.add(curb);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(len - 1.2, 0.68, 0.95), matXxMed);
      hedge.position.set(midX, 0.56, 224.0); hedge.castShadow = true; worldGroup.add(hedge);
    });
    // 大里祥興停車場（位於東側群中間空地 x∈[388, 404], z∈[196, 217]）
    const daliLot = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.12, 20.0), matAlleyAsphalt);
    daliLot.position.set(396.0, 0.06, 206.5); daliLot.receiveShadow = true; worldGroup.add(daliLot);

    // 14 棟 16 層新型住宅大樓精準佈局（西側 4 前排＋3 後排 ＝ 7 棟；東側 4 前排＋3 後排 ＝ 7 棟，共 14 棟！）
    const xiangxing16FTowers = [
      // 西側（國光路 x=248 ～ 1240巷 x=340）：前排 4 棟（z=207）＋ 後排 3 棟（z=185）
      { x: 263, z: 207, w: 18, d: 15, style: 0 },
      { x: 285, z: 207, w: 17, d: 15, style: 1 },
      { x: 306, z: 207, w: 17, d: 15, style: 0 },
      { x: 326, z: 207, w: 16, d: 15, style: 1 },
      { x: 285, z: 185, w: 17, d: 15, style: 0 },
      { x: 306, z: 185, w: 17, d: 15, style: 1 },
      { x: 326, z: 185, w: 16, d: 15, style: 0 },
      // 東側（1240巷 x=340 以東沿河濱祥興路）：前排 4 棟（z=207）＋ 後排 3 棟（z=185）
      { x: 356, z: 207, w: 17, d: 15, style: 1, has711: true }, // 1240巷對面東側 1F「7-ELEVEN 祥興門市」
      { x: 377, z: 207, w: 17, d: 15, style: 0 },
      { x: 414, z: 207, w: 18, d: 15, style: 1 },
      { x: 438, z: 207, w: 18, d: 15, style: 0 },
      { x: 356, z: 185, w: 17, d: 15, style: 0 },
      { x: 377, z: 185, w: 17, d: 15, style: 1 },
      { x: 414, z: 185, w: 18, d: 15, style: 0 }
    ];

    xiangxing16FTowers.forEach((tw) => {
      const tg = new THREE.Group();
      tg.position.set(tw.x, 0, tw.z);
      const mainBody = new THREE.Mesh(new THREE.BoxGeometry(tw.w, h16, tw.d), tw.style === 0 ? mat16Light : mat16Warm);
      mainBody.position.y = h16 / 2; mainBody.castShadow = true; mainBody.receiveShadow = true; tg.add(mainBody);
      // 1-2F 深炭灰石材現代基座
      const pod = new THREE.Mesh(new THREE.BoxGeometry(tw.w + 0.5, 6.8, tw.d + 0.5), mat16Stone);
      pod.position.y = 3.4; tg.add(pod);
      // 南面（面祥興路河岸）深炭灰中央凹槽陽台帶＋兩側古銅／白色立面飾框
      const bayS = new THREE.Mesh(new THREE.BoxGeometry(tw.w * 0.44, h16 - 5.2, 0.42), mat16Dark);
      bayS.position.set(0, h16 / 2 + 2.6, tw.d / 2 + 0.08); tg.add(bayS);
      [-tw.w * 0.24, tw.w * 0.24].forEach(ox => {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.55, h16 + 1.2, 0.55), tw.style === 0 ? mat16Bronze : mat16Frame);
        rib.position.set(ox, (h16 + 1.2) / 2, tw.d / 2 + 0.14); tg.add(rib);
      });
      // 首棟（國光路口）西面也加設中央凹槽陽台與古銅直框
      if (tw.x === 263) {
        const bayW = new THREE.Mesh(new THREE.BoxGeometry(0.42, h16 - 5.2, tw.d * 0.48), mat16Dark);
        bayW.position.set(-tw.w / 2 - 0.08, h16 / 2 + 2.6, 0); tg.add(bayW);
        [-tw.d * 0.26, tw.d * 0.26].forEach(oz => {
          const ribW = new THREE.Mesh(new THREE.BoxGeometry(0.55, h16 + 1.2, 0.55), mat16Bronze);
          ribW.position.set(-tw.w / 2 - 0.14, (h16 + 1.2) / 2, oz); tg.add(ribW);
        });
      }
      // 標誌性頂樓現代白色／深色框格冠飾（街景圖 2 & 4 經典造型！）
      const crownBarTop = new THREE.Mesh(new THREE.BoxGeometry(tw.w * 0.72, 0.55, tw.d * 0.62), tw.style === 0 ? mat16Frame : mat16Stone);
      crownBarTop.position.y = h16 + 3.6; tg.add(crownBarTop);
      [-tw.w * 0.34, 0, tw.w * 0.34].forEach(cx => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.6, tw.d * 0.58), tw.style === 0 ? mat16Frame : mat16Bronze);
        col.position.set(cx, h16 + 1.8, 0); tg.add(col);
      });
      // 轉角棟一樓「7-ELEVEN 祥興門市」（依街景圖 3！）
      if (tw.has711) {
        const sWin = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.75, 0.22), new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 0.2, roughness: 0.16 }));
        sWin.position.set(0, 1.45, tw.d / 2 + 0.30); tg.add(sWin);
        [
          { y: 3.85, h: 0.26, col: '#f97316' },
          { y: 3.60, h: 0.22, col: '#f8fafc' },
          { y: 3.35, h: 0.26, col: '#15803d' },
          { y: 3.12, h: 0.18, col: '#dc2626' }
        ].forEach(b => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(12.2, b.h, 0.28), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.38 }));
          bar.position.set(0, b.y, tw.d / 2 + 0.35); tg.add(bar);
        });
        const sSign = new THREE.Mesh(
          new THREE.PlaneGeometry(5.6, 0.80),
          new THREE.MeshStandardMaterial({ map: makeSignTexture('7-ELEVEN 祥興門市', '#f8fafc', '#15803d', 512, 96, 44), roughness: 0.35 })
        );
        sSign.position.set(0, 3.52, tw.d / 2 + 0.52); tg.add(sSign);
        const sTag = makeBuildingTagSprite('7-11 祥興門市', '#f59e0b', 0.80);
        sTag.position.set(0, 8.2, tw.d / 2 + 0.8); tg.add(sTag);
      }
      worldGroup.add(tg);
      boxColliders.push({ minX: tw.x - tw.w / 2 - 0.3, maxX: tw.x + tw.w / 2 + 0.3, minZ: tw.z - tw.d / 2 - 0.3, maxZ: tw.z + tw.d / 2 + 0.3, maxY: h16 + 4.0 });
    });

    // (11c) 南門路59巷東側（353.0, 72.0，77弄口東北角）：「美廉社 Simple Mart」桃紅白字轉角超商＋取暖回溫據點！
    const smGrp = new THREE.Group();
    smGrp.position.set(353.0, 0, 72.0);
    const matSmPink  = new THREE.MeshStandardMaterial({ color: '#db2777', roughness: 0.38 });
    const matSmGlass = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 0.24, roughness: 0.18 });
    const smBody = new THREE.Mesh(new THREE.BoxGeometry(13.0, 10.6, 11.0), getDistrictMat('#d8dce0'));
    smBody.position.y = 5.3; smBody.castShadow = true; smBody.receiveShadow = true; smGrp.add(smBody);
    const smRoof = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.35, 11.4), matSnow);
    smRoof.position.y = 10.75; smGrp.add(smRoof);
    // 1F 明亮超商玻璃門面（西面朝南門路59巷、南面朝77弄）
    const smWinW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 8.8), matSmGlass);
    smWinW.position.set(-6.54, 1.42, 0.4); smGrp.add(smWinW);
    const smWinS = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.7, 0.18), matSmGlass);
    smWinS.position.set(-0.4, 1.42, 5.54); smGrp.add(smWinS);
    // 經典美廉社桃紅＋白色環繞看板（西面＋南面無縫轉角）
    const smBarW = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 11.4), matSmPink);
    smBarW.position.set(-6.58, 3.55, 0); smGrp.add(smBarW);
    const smBarS = new THREE.Mesh(new THREE.BoxGeometry(13.4, 1.05, 0.28), matSmPink);
    smBarS.position.set(0, 3.55, 5.58); smGrp.add(smBarS);
    const smTex = makeSignTexture('美廉社 Simple Mart', '#db2777', '#ffffff', 512, 112, 46);
    const smSignMat = new THREE.MeshStandardMaterial({ map: smTex, roughness: 0.36 });
    const smSignW = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.96), smSignMat);
    smSignW.rotation.y = -Math.PI / 2; smSignW.position.set(-6.75, 3.55, 0.6); smGrp.add(smSignW);
    const smSignS = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.96), smSignMat);
    smSignS.position.set(-1.2, 3.55, 5.75); smGrp.add(smSignS);
    worldGroup.add(smGrp);
    boxColliders.push({ minX: 346.2, maxX: 359.8, minZ: 66.2, maxZ: 77.8, maxY: 11.0 });
    const smTag = makeBuildingTagSprite('美廉社 Simple Mart', '#f59e0b', 0.80);
    smTag.position.set(353.0, 13.6, 72.0); worldGroup.add(smTag);
  })();

  // 載入「台灣基督長老教會 國光教會」Blender 精細模型（順時針轉 90 度：rotation.y = -Math.PI / 2，並於轉角招牌柱貼上清晰直書「臺中基督長老教會 國光教會」！）
  loadBlenderModel('./models/guoguang_church.glb?v=3', (m) => {
    m.position.set(304.0, 0, 69.0);
    m.rotation.y = -Math.PI / 2;
    // 繪製真實高解析直書招牌貼圖（暖金頂端＋典雅線框＋「臺中基督長老教會 國光教會」）
    const sc = document.createElement('canvas');
    sc.width = 160; sc.height = 896;
    const sg = sc.getContext('2d');
    const bg = sg.createLinearGradient(0, 0, 0, 896);
    bg.addColorStop(0, '#d8c298'); bg.addColorStop(0.22, '#ebe5d8'); bg.addColorStop(1, '#e8e5df');
    sg.fillStyle = bg; sg.fillRect(0, 0, 160, 896);
    sg.strokeStyle = '#475569'; sg.lineWidth = 4;
    sg.strokeRect(12, 16, 136, 864);
    sg.fillStyle = '#4a3d30'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
    sg.font = 'bold 26px "Noto Sans TC", sans-serif';
    ['臺','中','基','督'].forEach((ch, idx) => sg.fillText(ch, 102, 76 + idx * 32));
    ['長','老','教','會'].forEach((ch, idx) => sg.fillText(ch, 58, 76 + idx * 32));
    sg.fillStyle = '#2c2620';
    sg.font = '900 64px "Noto Sans TC", sans-serif';
    ['國','光','教','會'].forEach((ch, idx) => sg.fillText(ch, 80, 290 + idx * 96));
    const signTex = new THREE.CanvasTexture(sc);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 });
    // 貼於轉角招牌柱 (sx=9.65, sz=7.85) 面向兩條街的兩個立面
    const pS = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 9.1), signMat);
    pS.position.set(9.65, 7.15, 8.58);
    m.add(pS);
    const pE = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 9.1), signMat);
    pE.rotation.y = Math.PI / 2;
    pE.position.set(10.38, 7.15, 7.85);
    m.add(pE);
    worldGroup.add(m);
  });

  // 各區學生宿舍「一層樓高水泥圍牆（高 3.2m）」：除大門口留出通道外，全區完整圍起並具備實體碰撞！
  const matDormWall = new THREE.MeshStandardMaterial({ color: '#cfd5dc', roughness: 0.88 });
  const matDormCap  = new THREE.MeshStandardMaterial({ color: '#b4bcc6', roughness: 0.82 });
  function addDormConcreteWall(x1, z1, x2, z2, gaps = []) {
    const isH = Math.abs(z2 - z1) < 0.01;
    const start = isH ? Math.min(x1, x2) : Math.min(z1, z2);
    const end   = isH ? Math.max(x1, x2) : Math.max(z1, z2);
    const sorted = [...gaps].sort((a, b) => a[0] - b[0]);
    const segs = [];
    let cur = start;
    for (const [gc, gw] of sorted) {
      const gs = gc - gw / 2, ge = gc + gw / 2;
      if (gs > cur + 0.6) segs.push([cur, gs]);
      cur = Math.max(cur, ge);
    }
    if (end > cur + 0.6) segs.push([cur, end]);
    const wallH = 3.2;
    for (const [a, b] of segs) {
      const len = b - a, mid = (a + b) / 2;
      const cx = isH ? mid : x1, cz = isH ? z1 : mid;
      const w = isH ? len : 0.44, d = isH ? 0.44 : len;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), matDormWall);
      wall.position.set(cx, wallH * 0.5, cz); wall.castShadow = true; wall.receiveShadow = true; worldGroup.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(isH ? len : 0.58, 0.18, isH ? 0.58 : len), matDormCap);
      cap.position.set(cx, wallH + 0.09, cz); worldGroup.add(cap);
      const snow = new THREE.Mesh(new THREE.BoxGeometry(isH ? len : 0.46, 0.08, isH ? 0.46 : len), matSnow);
      snow.position.set(cx, wallH + 0.22, cz); worldGroup.add(snow);
      const nPil = Math.max(1, Math.floor(len / 8));
      for (let i = 0; i <= nPil; i++) {
        const p = a + (len * i) / nPil;
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.62, wallH + 0.24, 0.62), matDormCap);
        pil.position.set(isH ? p : x1, (wallH + 0.24) * 0.5, isH ? z1 : p); pil.castShadow = true; worldGroup.add(pil);
      }
      boxColliders.push({
        minX: cx - w * 0.5 - 0.1, maxX: cx + w * 0.5 + 0.1,
        minZ: cz - d * 0.5 - 0.1, maxZ: cz + d * 0.5 + 0.1,
        maxY: wallH + 0.25
      });
    }
  }
  // 1. 西南側男生宿舍區（完整包覆 5 棟仁／義／禮／智／信齋與最西南角大水塔，西牆緊貼興大路東緣 x=-185.2，南牆延伸至 z=263.5，零穿牆！）
  addDormConcreteWall(-185.2, 152.2, -133.5, 152.2, []);              // 北牆（仁齋北緣，讓出忠明南路側腳踏車停車場）
  addDormConcreteWall(-185.2, 263.5, -133.5, 263.5, []);              // 南牆（完整包覆信齋與西南角大水塔）
  addDormConcreteWall(-185.2, 152.2, -185.2, 263.5, []);              // 西牆（沿興大路單黃線東側，依 324／430 興大路街景！）
  addDormConcreteWall(-133.5, 152.2, -133.5, 263.5, [[158, 12]]);     // 東牆（預留男宿大門）
  // 2. 東側女生宿舍區（誠／樸／勤／華／怡軒，建築 x∈[257, 330], z∈[-157.5, -99.5]）：四面留足淨距零穿牆！
  addDormConcreteWall(251.5, -161.5, 333.5, -161.5, [[298, 11]]);     // 北牆（預留北門）
  addDormConcreteWall(251.5,  -96.0, 333.5,  -96.0, []);              // 南牆（怡軒與郵局／學人宿舍之間）
  addDormConcreteWall(251.5, -161.5, 251.5,  -96.0, [[-124, 11]]);    // 西牆（預留國光路正門）
  addDormConcreteWall(333.5, -161.5, 333.5,  -96.0, []);              // 東牆（正義街側）
  // 3. 東側興大二村宿舍區（建築 x∈[255, 307], z∈[-35, -19]）：四面留足淨距零穿牆！
  addDormConcreteWall(251.5,  -42.5, 310.5,  -42.5, []);              // 北牆
  addDormConcreteWall(251.5,  -12.5, 310.5,  -12.5, []);              // 南牆
  addDormConcreteWall(251.5,  -42.5, 251.5,  -12.5, [[-27, 11]]);     // 西牆（預留興大二村大門）
  addDormConcreteWall(310.5,  -42.5, 310.5,  -12.5, []);              // 東牆
  // 校內主幹道白色斑馬線與黃緣綠帶中央分隔島（依 21 分鐘慢跑實景影片還原校園道路標線與安全島質感！）
  const matZebraWhite = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.78 });
  const matMedianCurb = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.75 });
  const matMedianGrass = new THREE.MeshStandardMaterial({ color: '#5c8562', roughness: 0.94 });
  function addCampusCrosswalk(cx, cz, width, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(cx, 0.095, cz);
    grp.rotation.y = rotY;
    const count = Math.max(4, Math.floor(width / 1.15));
    for (let i = 0; i < count; i++) {
      const ox = -width / 2 + 0.55 + (i * (width - 1.1)) / Math.max(1, count - 1);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 2.8), matZebraWhite);
      stripe.position.x = ox; grp.add(stripe);
    }
    worldGroup.add(grp);
  }
  // 校內主要路口黃黑相間橡膠減速丘（還原 21 分鐘實景影片校園馬路質感！）
  const bumpTex = makeTexture(128, (g, s) => {
    g.fillStyle = '#1e293b'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#facc15';
    for (let x = 0; x < s; x += 32) g.fillRect(x, 0, 16, s);
  }, 4, 1, true);
  const matSpeedBump = new THREE.MeshStandardMaterial({ map: bumpTex, roughness: 0.72 });
  [
    [-7.9, -20.5, 9.2, 0], [-7.9, 52.5, 9.2, 0], [-88.2, -20.5, 8.2, 0],
    [-88.2, 52.5, 8.2, 0], [85.0, -20.5, 7.6, 0], [-70.0, 138.0, 7.2, Math.PI / 2]
  ].forEach(([bx, bz, bw, brot]) => {
    const bump = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.08, 0.42), matSpeedBump);
    bump.position.set(bx, 0.082, bz); bump.rotation.y = brot; bump.receiveShadow = true;
    worldGroup.add(bump);
  });

  // 主要校園路口斑馬線（100% 精準對齊 OSM 真實十字路口，絕不穿建築或落水！）
  [
    [-7.9, -84.0, 9.5, 0], [-7.9, -14.5, 9.5, 0], [-7.9, -2.5, 9.5, 0],
    [-7.9, 58.0, 9.5, 0], [-7.9, 70.0, 9.5, 0],
    [-88.2, -14.5, 8.5, 0], [-88.2, 58.0, 8.5, 0],
    [85.0, -14.5, 8.0, 0], [85.0, 58.0, 8.0, 0], [-70.0, 143.0, 7.5, Math.PI / 2]
  ].forEach(([x, z, w, r]) => addCampusCrosswalk(x, z, w, r));

  // 中央黃緣綠帶分隔島（嚴格對齊 OSM 校內 4 條真實雙向分隔大道中線：中興路、中軸東西大道、西側南北大道、南側東西大道！）
  // 兩端圓弧黃色路緣石＋中央綠草植栽帶＋冬季白雪滾邊＋分隔島路樹（在每個路口前自動留白不擋斑馬線！）
  const matMedianLamp = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.5 });
  const matMedianBulb = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.5 });
  window.__medianTreeSpots = [];

  function addDividedMedian(x1, z1, x2, z2, width = 1.6) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 6) return;
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const rotY = Math.atan2(x2 - x1, z2 - z1);
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    grp.rotation.y = rotY;

    const straightLen = Math.max(2, len - width);
    // 黃色水泥路緣主體與兩端圓弧島頭
    const curb = new THREE.Mesh(new THREE.BoxGeometry(width, 0.26, straightLen), matMedianCurb);
    curb.position.y = 0.13; curb.castShadow = true; curb.receiveShadow = true; grp.add(curb);
    const grass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.34, 0.30, straightLen), matMedianGrass);
    grass.position.y = 0.16; grass.receiveShadow = true; grp.add(grass);
    [-straightLen / 2, straightLen / 2].forEach(ez => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(width / 2, width / 2, 0.26, 12), matMedianCurb);
      cap.position.set(0, 0.13, ez); cap.castShadow = true; cap.receiveShadow = true; grp.add(cap);
      const capGrass = new THREE.Mesh(new THREE.CylinderGeometry((width - 0.34) / 2, (width - 0.34) / 2, 0.30, 12), matMedianGrass);
      capGrass.position.set(0, 0.16, ez); grp.add(capGrass);
    });

    // 分隔島上改為柔和冬日灰綠色的「低矮修剪綠灌木叢」＋ 雙向校園路燈（視野開闊、色調自然不刺眼！）
    const matShrub = new THREE.MeshStandardMaterial({ color: '#5b8060', roughness: 0.94 });
    const shrubLen = Math.max(1.5, straightLen - 1.2);
    const shrub = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.55, width - 0.52), 0.52, shrubLen), matShrub);
    shrub.position.set(0, 0.54, 0); shrub.castShadow = true; shrub.receiveShadow = true; grp.add(shrub);
    const shrubSnow = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.42, width - 0.68), 0.08, shrubLen - 0.3), matSnow);
    shrubSnow.position.set(0, 0.82, 0); grp.add(shrubSnow);
    // 註冊分隔島矮灌木物理碰撞（人無法直接走穿，雪球低空也會被灌木擋下，可當掩體或起跳越過！）
    const isEW = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const halfX = isEW ? (len * 0.5) : (width * 0.5);
    const halfZ = isEW ? (width * 0.5) : (len * 0.5);
    boxColliders.push({ minX: cx - halfX, maxX: cx + halfX, minZ: cz - halfZ, maxZ: cz + halfZ, maxY: 1.05 });

    const lampFracs = len >= 42 ? [0.22, 0.78] : [0.5];
    for (const lf of lampFracs) {
      const lz = -straightLen / 2 + straightLen * lf;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 7), matMedianLamp);
      pole.position.set(0, 2.7, lz); pole.castShadow = true; grp.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), matMedianLamp);
      arm.position.set(0, 5.25, lz); grp.add(arm);
      [-0.72, 0.72].forEach(bx => {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), matMedianBulb);
        bulb.position.set(bx, 5.15, lz); grp.add(bulb);
      });
    }

    // 馬路兩側緊貼路緣的人行道（內緣齊平柏油路面無白雪縫隙、自動避開橫向支路與建築！）＋ 兩側行道樹點位
    const matSidewalk = new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.88 });
    const matSwCurb   = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 });
    const sideOffset  = width / 2 + 4.05; // 緊貼雙向柏油路外側邊緣（0 縫隙、不撞旁側系館！）
    const nx = Math.cos(rotY), nz = -Math.sin(rotY);
    const swLen = Math.max(2, straightLen - 1.6);
    const step = 4.5;
    const nSegs = Math.max(1, Math.round(swLen / step));
    const segD = swLen / nSegs;
    [-1, 1].forEach((side) => {
      for (let s = 0; s < nSegs; s++) {
        const localZ = -swLen / 2 + (s + 0.5) * segD;
        const tFrac = 0.5 + localZ / Math.max(1, len);
        const wx = x1 + (x2 - x1) * tFrac + nx * (side * sideOffset);
        const wz = z1 + (z2 - z1) * tFrac + nz * (side * sideOffset);
        // 若遇垂直匯入的支路、建築牆面或中興湖水，自動留出平順路緣開口不穿圖！
        if (!isClearOfRoads(wx, wz, 0.15) || !isSpotClear(wx, wz, 0.9) || isInLakeWater(wx, wz)) continue;
        const sw = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.10, segD + 0.08), matSidewalk);
        sw.position.set(side * sideOffset, 0.052, localZ); sw.receiveShadow = true; grp.add(sw);
        const swEdge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, segD + 0.08), matSwCurb);
        swEdge.position.set(side * (sideOffset - 1.02), 0.066, localZ); grp.add(swEdge);
      }
      // 沿兩側人行道外側種植整排行道樹（每 14m 一棵）
      const nSideTrees = Math.max(1, Math.floor((len - 6) / 14));
      for (let i = 0; i < nSideTrees; i++) {
        const t = (i + 0.5) / nSideTrees;
        const bx = x1 + (x2 - x1) * t + nx * (side * (sideOffset + 0.45));
        const bz = z1 + (z2 - z1) * t + nz * (side * (sideOffset + 0.45));
        window.__medianTreeSpots.push([bx, bz]);
      }
    });
    worldGroup.add(grp);
  }

  // 1. 中興路南北雙向大道（x ≈ -7.9，正門大道一路往南經惠蓀堂、中興湖東側到忠明南路！）
  addDividedMedian(-7.9, -76, -7.9, -17, 1.8);   // 北段（惠蓀堂／行政大樓南側）
  addDividedMedian(-7.9,  -1, -7.9,  56, 1.8);   // 中段（中興湖東側大道，空拍 01:04 / 01:28！）
  addDividedMedian(-8.2,  73, -8.2, 105, 1.6);   // 南段（圖書館東側）
  addDividedMedian(-8.5, 116, -8.5, 127, 1.4);   // 最南段（留出忠明南路路口空間）

  // 2. 中軸東西雙向大道（z ≈ -8.6，興大路一路向東經行政大樓南側、中興湖北側、電機大樓到國光路！）
  addDividedMedian(-143, -8.8, -96, -8.8, 1.5);  // 西段（綜合大樓／社管大樓間）
  addDividedMedian( -80, -8.7, -17, -8.7, 1.6);  // 中西段（行政大樓南側／中興湖北側）
  addDividedMedian(   1, -8.5,  79, -8.5, 1.6);  // 中東段（中興路到椰林路）
  addDividedMedian(  91, -8.3, 146, -8.3, 1.6);  // 東段（椰林路到工學院）
  addDividedMedian( 158, -8.3, 197, -8.3, 1.5);  // 最東段（接國光路東門）

  // 3. 西側南北雙向大道（x ≈ -88.2，黑森林北側一路往南經社管大樓、中興湖西側到圖書館西側！）
  addDividedMedian(-88.6, -135, -88.5, -86, 1.4); // 黑森林西側段
  addDividedMedian(-88.4,  -73, -88.3, -17, 1.4); // 行政大樓西側／綜合大樓東側
  addDividedMedian(-88.1,   -1, -88.0,  56, 1.4); // 中興湖西側／社管大樓東側（空拍 01:28！）
  addDividedMedian(-87.9,   72, -87.9,  98, 1.4); // 圖書館西側段

  // 4. 南側東西雙向大道（z ≈ 64.0，中興湖南側一路向東經農環大樓、溫室北側到國光路！）
  addDividedMedian(   2, 64.2,  79, 64.0, 1.6);   // 農環大樓／溫室北側段
  addDividedMedian(  91, 63.9, 146, 63.7, 1.6);   // 生科／生技大樓段
  addDividedMedian( 158, 63.5, 202, 63.4, 1.5);   // 最東段（接國光路）

  // 忠明南路四線道東西兩段引道（真實 z = 135，中段 x ∈ [-95, 133] 潛入地下道供校園人行穿越！）
  addFourLane(-146, 135, 14, 102, Math.PI / 2);
  addFourLane(185, 135, 14, 104, Math.PI / 2);
  // 忠明南路地下道兩端實景結構（西出口 x=-95 與東出口 x=133：黑白條紋分隔護欄、銀色限高鋼架、綠底斑馬線與紅綠燈！）
  const stripeTex = makeTexture(256, (g, s) => {
    g.fillStyle = '#f8fafc';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#1e293b';
    for (let x = 0; x < s; x += 32) g.fillRect(x, 0, 16, s);
  }, 10, 1, true);
  const matStripeWall = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.8 });
  const matSteel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.72 });
  const matTunnel = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.95 });

  // 西出口地下道引道兩側黑白條紋水泥護牆（x ∈ [-166, -95], z = 135 ± 4.6）＋ 橘白反光防撞桿 ＋ 綠色標線型人行道（實景影片 Sheet 2 & 3！）
  [-4.6, 4.6].forEach(dz => {
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(70, 0.95, 0.65), matStripeWall);
    barrier.position.set(-131, 0.48, 135 + dz);
    barrier.castShadow = true; barrier.receiveShadow = true;
    worldGroup.add(barrier);
    boxColliders.push({ minX: -166, maxX: -95, minZ: 135 + dz - 0.4, maxZ: 135 + dz + 0.4, maxY: 1.2 });
  });
  // 地下道旁亮橘白反光軟質防撞桿
  const matBollardOrg = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.45 });
  const matBollardWht = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.15 });
  for (let bx = -160; bx <= -98; bx += 4.0) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.85, 8), matBollardOrg);
    post.position.set(bx, 0.425, 129.6); worldGroup.add(post);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.16, 8), matBollardWht);
    band.position.set(bx, 0.68, 129.6); worldGroup.add(band);
  }
  // 忠明南路南側綠色標線型人行道（緊貼路緣 z=143.6，避免與相鄰柏油路面重疊閃爍）
  const greenWalk = new THREE.Mesh(
    new THREE.BoxGeometry(70, 0.08, 2.0),
    new THREE.MeshStandardMaterial({ color: '#1f7a5a', roughness: 0.85 })
  );
  greenWalk.position.set(-130, 0.064, 143.6); greenWalk.receiveShadow = true; worldGroup.add(greenWalk);
  // 地下道入口門洞與深色隧道口（西 x=-95 與東 x=133）
  [-95, 133].forEach(px => {
    const portal = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 14.8), matWhiteTrim);
    portal.position.set(px, 1.2, 135);
    portal.castShadow = true;
    worldGroup.add(portal);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.9, 9.2), matTunnel);
    mouth.position.set(px, 0.95, 135);
    worldGroup.add(mouth);
  });
  // 西出口銀色金屬限高門架（橫跨忠明南路 x=-122, z=135）＋ 藍紅圓形交通標誌
  const gantryGrp = new THREE.Group();
  gantryGrp.position.set(-122, 0, 135);
  [-7.2, 7.2].forEach(gz => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 6.2, 10), matSteel);
    post.position.set(0, 3.1, gz); post.castShadow = true; gantryGrp.add(post);
  });
  const trussTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 14.8), matSteel);
  trussTop.position.set(0, 5.75, 0); gantryGrp.add(trussTop);
  const signBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 16), new THREE.MeshBasicMaterial({ color: '#1d4ed8' }));
  signBlue.rotation.z = Math.PI / 2; signBlue.position.set(-0.3, 5.75, -2.5); gantryGrp.add(signBlue);
  const signRed = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 16), new THREE.MeshBasicMaterial({ color: '#dc2626' }));
  signRed.rotation.z = Math.PI / 2; signRed.position.set(-0.3, 5.75, 2.5); gantryGrp.add(signRed);
  worldGroup.add(gantryGrp);

  // 興大路 × 忠明南路路口「綠底白色斑馬線」與紅綠燈號誌桿！
  const crosswalkTex = makeTexture(256, (g, s) => {
    g.fillStyle = '#38a169';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#ffffff';
    for (let y = 10; y < s; y += 36) g.fillRect(0, y, s, 18);
  }, 1, 1, true);
  const cwMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 15.5), new THREE.MeshStandardMaterial({ map: crosswalkTex, roughness: 0.85 }));
  cwMesh.rotation.x = -Math.PI / 2;
  cwMesh.position.set(-178, 0.095, 135);
  worldGroup.add(cwMesh);
  // 補上南側（跨興大路）與西側（跨忠明南路）綠底白色斑馬線
  const cwSouth = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 15.5), new THREE.MeshStandardMaterial({ map: crosswalkTex, roughness: 0.85 }));
  cwSouth.rotation.x = -Math.PI / 2; cwSouth.rotation.z = Math.PI / 2;
  cwSouth.position.set(-192, 0.095, 144.6); worldGroup.add(cwSouth);
  const cwWest = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 15.5), new THREE.MeshStandardMaterial({ map: crosswalkTex, roughness: 0.85 }));
  cwWest.rotation.x = -Math.PI / 2;
  cwWest.position.set(-201.5, 0.095, 135); worldGroup.add(cwWest);

  // 路口懸臂式紅綠燈號誌桿
  const tlGrp = new THREE.Group();
  tlGrp.position.set(-171, 0, 126);
  const tlPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.4, 10), matSteel);
  tlPole.position.y = 3.2; tlGrp.add(tlPole);
  const tlArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 8), matSteel);
  tlArm.rotation.x = Math.PI / 2; tlArm.position.set(0, 6.0, 2.4); tlGrp.add(tlArm);
  const tlBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 1.5), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
  tlBox.position.set(0, 6.0, 3.8); tlGrp.add(tlBox);
  const tlGreen = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
  tlGreen.position.set(-0.22, 6.0, 4.2); tlGrp.add(tlGreen);
  worldGroup.add(tlGrp);

  // === 興大路 × 忠明南路路口實景地標：西南側「萊爾富 Hi-Life」＋東南側「積善」木格柵牌子與腳踏車停車場！ ===
  (function buildZhongmingCornerLandmarks() {
    // 1) 西南側（-205.2, 151.5，東移貼齊縮減後的興大路西緣！）：三層樓轉角街屋＋一樓「萊爾富 Hi-Life」
    const hlGrp = new THREE.Group();
    hlGrp.position.set(-205.2, 0, 151.5);
    const matHlWall  = new THREE.MeshStandardMaterial({ color: '#c8bfa8', roughness: 0.84 });
    const matHlPink  = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.38 });
    const matHlWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 });
    const matHlBlue  = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.38 });
    const matHlGlass = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.16, metalness: 0.25, emissive: '#38bdf8', emissiveIntensity: 0.18 });
    const matHlOrg   = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.48 });

    const hlBody = new THREE.Mesh(new THREE.BoxGeometry(15.6, 10.6, 11.6), matHlWall);
    hlBody.position.y = 5.3; hlBody.castShadow = true; hlBody.receiveShadow = true; hlGrp.add(hlBody);
    const hlRoof = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.35, 12.0), matSnow);
    hlRoof.position.y = 10.75; hlGrp.add(hlRoof);
    // 1F 明亮超商落地窗（北側面向忠明南路、東側面向興大路）
    const gNorth = new THREE.Mesh(new THREE.BoxGeometry(14.2, 2.75, 0.16), matHlGlass);
    gNorth.position.set(0.2, 1.45, -5.82); hlGrp.add(gNorth);
    const gEast = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 10.2), matHlGlass);
    gEast.position.set(7.82, 1.45, -0.2); hlGrp.add(gEast);
    // 經典萊爾富粉紅／白／藍三色環繞招牌帶（北面與東面無縫轉角）
    [
      { y: 3.92, h: 0.32, mat: matHlPink  },
      { y: 3.64, h: 0.24, mat: matHlWhite },
      { y: 3.36, h: 0.32, mat: matHlBlue  }
    ].forEach(b => {
      const nBar = new THREE.Mesh(new THREE.BoxGeometry(16.05, b.h, 0.24), b.mat);
      nBar.position.set(0, b.y, -5.88); hlGrp.add(nBar);
      const eBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, b.h, 12.05), b.mat);
      eBar.position.set(7.88, b.y, 0); hlGrp.add(eBar);
    });
    // 萊爾富 Hi-Life 文字招牌面（北面面向忠明南路、東面面向興大路）
    const hlSignTex = makeSignTexture('Hi-Life 萊爾富', '#f8fafc', '#e11d48', 512, 96, 48);
    const hlSignMat = new THREE.MeshStandardMaterial({ map: hlSignTex, roughness: 0.35 });
    const hlSN = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.86), hlSignMat);
    hlSN.rotation.y = Math.PI; hlSN.position.set(4.2, 3.64, -6.04); hlGrp.add(hlSN);
    const hlSE = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.86), hlSignMat);
    hlSE.rotation.y = Math.PI / 2; hlSE.position.set(8.04, 3.64, -2.6); hlGrp.add(hlSE);
    // 轉角 4 支橘色防撞桿
    [[7.9, -6.1], [7.2, -6.2], [8.2, -5.3], [8.2, -4.5]].forEach(([bx, bz]) => {
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.78, 8), matHlOrg);
      bol.position.set(bx, 0.39, bz); hlGrp.add(bol);
    });
    worldGroup.add(hlGrp);
    boxColliders.push({ minX: -213.2, maxX: -197.2, minZ: 145.5, maxZ: 157.5, maxY: 11.0 });
    const hlTag = makeBuildingTagSprite('萊爾富 Hi-Life', '#f59e0b', 0.82);
    hlTag.position.set(-205.2, 13.6, 151.5); worldGroup.add(hlTag);

    // 2) 東南側（-180.5, 146.2）：「積善」深色橫向木格柵牆＋暖金木匾＋紅磚開花灌木花台＋黃黑斜紋轉角島！
    const jsGrp = new THREE.Group();
    jsGrp.position.set(-180.5, 0, 146.2);
    const matWoodDark  = new THREE.MeshStandardMaterial({ color: '#463529', roughness: 0.86 });
    const matBrickLow  = new THREE.MeshStandardMaterial({ color: '#7c4738', roughness: 0.88 });
    const matJsShrub   = new THREE.MeshStandardMaterial({ color: '#3f623c', roughness: 0.90 });
    const matJsFlower  = new THREE.MeshBasicMaterial({ color: '#ea580c' });
    // 深色橫向木格柵背景牆（7 根橫木板＋3 根直立柱）
    [-2.5, 0, 2.5].forEach(px => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.16), matWoodDark);
      post.position.set(px, 1.6, 0.12); post.castShadow = true; jsGrp.add(post);
    });
    for (let si = 0; si < 8; si++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.16, 0.08), matWoodDark);
      slat.position.set(0, 1.15 + si * 0.28, 0.04); slat.castShadow = true; jsGrp.add(slat);
    }
    // 暖金黃色「積 善」典雅木匾（面向北側忠明南路，rotation.y = Math.PI 防止鏡像！）
    const jsPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(3.15, 1.18),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('積   善', '#d99b38', '#1e1b18', 512, 192, 92), roughness: 0.55 })
    );
    jsPlaque.rotation.y = Math.PI;
    jsPlaque.position.set(0, 2.42, -0.04);
    jsGrp.add(jsPlaque);
    // 下方紅磚花台＋濃密開花灌木
    const jsPlanter = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.42, 1.15), matBrickLow);
    jsPlanter.position.set(0, 0.21, -0.42); jsPlanter.receiveShadow = true; jsGrp.add(jsPlanter);
    const jsBush = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.78, 0.98), matJsShrub);
    jsBush.position.set(0, 0.80, -0.42); jsBush.castShadow = true; jsGrp.add(jsBush);
    for (let fi = -2.1; fi <= 2.1; fi += 0.65) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), matJsFlower);
      fl.position.set(fi, 0.92 + (Math.abs(Math.round(fi * 3)) % 2) * 0.12, -0.92); jsGrp.add(fl);
    }
    // 轉角西側黃黑斜紋分隔島＋橘色防撞桿與交通錐
    const stripeTex = makeTexture(128, (g, s) => {
      g.fillStyle = '#eab308'; g.fillRect(0, 0, s, s);
      g.fillStyle = '#18181b';
      for (let i = -s; i < s * 2; i += 28) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 14, 0); g.lineTo(i - 10, s); g.lineTo(i - 24, s); g.closePath(); g.fill();
      }
    }, 3, 1, true);
    const curbIsl = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.85), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.72 }));
    curbIsl.position.set(-4.0, 0.21, -1.2); curbIsl.castShadow = true; jsGrp.add(curbIsl);
    [-5.1, -4.3, -3.5, -2.7].forEach(bx => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 8), matHlOrg);
      p.position.set(bx, 0.78, -1.2); jsGrp.add(p);
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 8), matHlOrg);
    cone.position.set(-5.8, 0.34, -1.2); jsGrp.add(cone);
    worldGroup.add(jsGrp);
    boxColliders.push({ minX: -183.4, maxX: -177.6, minZ: 145.0, maxZ: 146.8, maxY: 3.4 });

    // 3) 東南側「積善腳踏車停車場」（x ∈ [-176.5, -146.0], z ∈ [144.2, 151.8]，緊鄰積善牌子東側、仁齋北側！）
    const bikeLotPad = new THREE.Mesh(
      new THREE.BoxGeometry(30.5, 0.12, 7.6),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88 })
    );
    bikeLotPad.position.set(-161.2, 0.06, 148.0); bikeLotPad.receiveShadow = true; worldGroup.add(bikeLotPad);
    // 沿忠明南路南緣的藍底彩繪矮圍欄＋綠色鐵網（兩側預留出入口供進出停放）
    const matBlueCurb = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.78 });
    const matGreenNet = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.65, wireframe: true });
    [[-175.8, -165.0], [-159.0, -147.2]].forEach(([xA, xB]) => {
      const len = xB - xA, midX = (xA + xB) / 2;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.52, 0.24), matBlueCurb);
      curb.position.set(midX, 0.26, 144.25); curb.castShadow = true; worldGroup.add(curb);
      const net = new THREE.Mesh(new THREE.BoxGeometry(len, 0.85, 0.08), matGreenNet);
      net.position.set(midX, 0.94, 144.25); worldGroup.add(net);
      boxColliders.push({ minX: xA, maxX: xB, minZ: 144.0, maxZ: 144.5, maxY: 1.4 });
    });
    const jsBikeTag = makeBuildingTagSprite('積善 · 腳踏車停車場', '#34d399', 0.78);
    jsBikeTag.position.set(-163.0, 5.2, 147.2); worldGroup.add(jsBikeTag);

    // 4) 男宿義齋（z≈182.5）興大路西側對面「7-ELEVEN 頂橋門市」（東移至 x=-202.0 貼齊馬路西緣 -196.0！）
    const sevGrp = new THREE.Group();
    sevGrp.position.set(-202.0, 0, 185.5);
    const sevBody = new THREE.Mesh(new THREE.BoxGeometry(10.0, 11.2, 9.6), matHlWall);
    sevBody.position.y = 5.6; sevBody.castShadow = true; sevBody.receiveShadow = true; sevGrp.add(sevBody);
    const sevRoof = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.35, 10.0), matSnow);
    sevRoof.position.y = 11.35; sevGrp.add(sevRoof);
    const sevGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 8.4), matHlGlass);
    sevGlass.position.set(5.04, 1.45, 0); sevGrp.add(sevGlass);
    [
      { y: 3.92, h: 0.28, col: '#f97316' },
      { y: 3.66, h: 0.24, col: '#f8fafc' },
      { y: 3.40, h: 0.28, col: '#15803d' },
      { y: 3.16, h: 0.20, col: '#dc2626' }
    ].forEach(b => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, b.h, 9.8), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.38 }));
      bar.position.set(5.08, b.y, 0); sevGrp.add(bar);
    });
    const sevSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 0.86),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('7-ELEVEN 頂橋門市', '#f8fafc', '#15803d', 512, 96, 44), roughness: 0.35 })
    );
    sevSign.rotation.y = Math.PI / 2;
    sevSign.position.set(5.24, 3.58, 0); sevGrp.add(sevSign);
    worldGroup.add(sevGrp);
    boxColliders.push({ minX: -207.1, maxX: -196.9, minZ: 180.6, maxZ: 190.4, maxY: 11.5 });
    const sevTag = makeBuildingTagSprite('7-11 頂橋門市', '#f59e0b', 0.80);
    sevTag.position.set(-202.0, 13.8, 185.5); worldGroup.add(sevTag);
  })();
}

// 6.3 建置真實中興湖（含蘭亭小島、蘭亭涼亭、紅拱橋、臺灣池、海南池）
let lakeWaterMesh;
const lakeFountains = [];
function buildRealZhongxingLake() {
  const outerShape = makeXZShape(CAMPUS_DATA.lake.outer);
  if (CAMPUS_DATA.lake.island.length >= 3) {
    const hole = new THREE.Path();
    const ip = CAMPUS_DATA.lake.island;
    hole.moveTo(ip[0][0], -ip[0][1]);
    for (let i = 1; i < ip.length; i++) hole.lineTo(ip[i][0], -ip[i][1]);
    hole.closePath();
    outerShape.holes.push(hole);
  }

  const waterMat = new THREE.MeshStandardMaterial({
    color: '#34785c', roughness: 0.14, metalness: 0.30, transparent: true, opacity: 0.90
  });
  const lakeGeo = new THREE.ShapeGeometry(outerShape);
  lakeWaterMesh = new THREE.Mesh(lakeGeo, waterMat);
  lakeWaterMesh.rotation.x = -Math.PI / 2;
  lakeWaterMesh.position.y = 0.08;
  lakeWaterMesh.receiveShadow = true;
  worldGroup.add(lakeWaterMesh);

  // 臺灣池與海南池（依空拍 01:08 加上岸邊自然石塊邊界）
  const pondRockMat = new THREE.MeshStandardMaterial({ color: '#7b7870', roughness: 0.92 });
  for (const pond of CAMPUS_DATA.lake.ponds) {
    const pGeo = new THREE.ShapeGeometry(makeXZShape(pond.pts));
    const pMesh = new THREE.Mesh(pGeo, waterMat);
    pMesh.rotation.x = -Math.PI / 2;
    pMesh.position.y = 0.08;
    pMesh.receiveShadow = true;
    worldGroup.add(pMesh);
    for (let i = 0; i < pond.pts.length; i += 2) {
      const [rx, rz] = pond.pts[i];
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), pondRockMat);
      rock.scale.set(1.2, 0.55, 1.0);
      rock.position.set(rx, 0.18, rz);
      worldGroup.add(rock);
    }
  }

  // 環湖經典紅磚白邊步道（依空拍 00:56, 01:08, 01:28 緊貼中興湖岸緣草地，並自動偵測退縮絕不跑到馬路上！）
  const lakeRingRed  = new THREE.MeshStandardMaterial({ color: '#b45a46', roughness: 0.88 });
  const lakeRingCurb = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.84 });
  const lp = CAMPUS_DATA.lake.outer;
  const lakeCx = -48.6, lakeCz = 27.9;
  const ringPts = lp.map(([px, pz]) => {
    const dx = px - lakeCx, dz = pz - lakeCz;
    const len = Math.max(1, Math.hypot(dx, dz));
    const nx = dx / len, nz = dz / len;
    // 預設緊貼湖岸外推 2.6m；若鄰近馬路則自動內縮避讓，確保 100% 留在草地不侵佔馬路！
    for (const off of [2.6, 2.0, 1.4, 0.85]) {
      const rx = px + nx * off, rz = pz + nz * off;
      if (isClearOfRoads(rx, rz, 1.8)) return [rx, rz];
    }
    return null;
  });
  for (let i = 0; i < ringPts.length; i++) {
    const a = ringPts[i], b = ringPts[(i + 1) % ringPts.length];
    if (!a || !b) continue;
    const [ax, az] = a, [bx, bz] = b;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (!isClearOfRoads(mx, mz, 1.6)) continue;
    const segLen = Math.hypot(bx - ax, bz - az);
    if (segLen < 0.8) continue;
    const rotY = Math.atan2(bx - ax, bz - az);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, segLen + 0.5), lakeRingCurb);
    curb.position.set(mx, 0.055, mz); curb.rotation.y = rotY;
    curb.receiveShadow = true; worldGroup.add(curb);
    const redP = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.075, segLen + 0.45), lakeRingRed);
    redP.position.set(mx, 0.062, mz); redP.rotation.y = rotY;
    redP.receiveShadow = true; worldGroup.add(redP);
  }

  // 湖心生態樹島（依空拍 00:08, 01:16, 01:32：無聯外紅橋，島上覆滿翠綠樹叢＋旁側白色漂浮鵝台！）
  if (CAMPUS_DATA.lake.island.length >= 3) {
    const islGeo = new THREE.ExtrudeGeometry(makeXZShape(CAMPUS_DATA.lake.island), { depth: 0.55, bevelEnabled: false });
    const islMesh = new THREE.Mesh(islGeo, new THREE.MeshStandardMaterial({ color: '#2f6a34', roughness: 0.92 }));
    islMesh.rotation.x = -Math.PI / 2;
    islMesh.receiveShadow = true;
    worldGroup.add(islMesh);

    // 湖心島濃密樹冠（還原空拍 01:16 翠綠圓島）
    loadBlenderModel('./models/tall_canopy_tree.glb', (tTpl) => {
      [[-48.6, 27.9, 0.85], [-46.2, 26.5, 0.72], [-50.8, 29.2, 0.76], [-47.8, 30.2, 0.68]].forEach(([tx, tz, sc], idx) => {
        const t = tTpl.clone(true);
        t.position.set(tx, 0.45, tz);
        t.rotation.y = idx * 1.5;
        t.scale.setScalar(sc);
        worldGroup.add(t);
      });
    });

    // 湖面漂浮木棧鵝屋浮台（空拍 01:16 湖心島東側實景細節：原木浮台＋紅頂小鵝舍！）
    const raftGrp = new THREE.Group();
    raftGrp.position.set(-40.5, 0.14, 26.5);
    const raftDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.0), new THREE.MeshStandardMaterial({ color: '#78553a', roughness: 0.85 }));
    raftGrp.add(raftDeck);
    const hutBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 1.0), matWhiteTrim);
    hutBody.position.set(0, 0.48, 0); raftGrp.add(hutBody);
    const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.55, 4), new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.7 }));
    hutRoof.position.set(0, 1.12, 0); hutRoof.rotation.y = Math.PI / 4; raftGrp.add(hutRoof);
    worldGroup.add(raftGrp);

    // 蘭亭／白石觀景涼亭移至東南岸林間高台（空拍 00:44–00:52 真實位置！）
    loadBlenderModel('./models/lanting_pavilion.glb', (pav) => {
      pav.position.set(-18.5, 0.35, 42.5);
      pav.rotation.y = 0.8;
      worldGroup.add(pav);
    });
  }

  // 中興湖招牌
  const sp = makeBuildingTagSprite('中興湖 · 鵝島', '#34d399', 1.05);
  sp.position.set(-48.6, 11.2, 27.9);
  worldGroup.add(sp);

  // 實景湖畔細節：蘑菇造型涼亭（移至東南岸草地 -22.5, 48.5 完全避開馬路與停車格！）、3 座深木色親水觀景木棧台、中興湖石碑與 5 座白色放射噴泉
  loadBlenderModel('./models/mushroom_pavilion.glb', (m) => {
    m.position.set(-22.5, 0, 48.5);
    worldGroup.add(m);
  });
  const deckWood = new THREE.MeshStandardMaterial({ color: '#5c402c', roughness: 0.85 });
  function addLakeDeck(dx, dz, w, d, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(dx, 0, dz); grp.rotation.y = rotY;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), deckWood);
    deck.position.y = 0.50; deck.receiveShadow = true; deck.castShadow = true; grp.add(deck);
    const nPosts = Math.max(3, Math.round(w / 2.2));
    for (let i = 0; i <= nPosts; i++) {
      const px = -w / 2 + (w * i) / nPosts;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.18), deckWood);
      post.position.set(px, 1.05, -d / 2 + 0.15); grp.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.14), deckWood);
    rail.position.set(0, 1.55, -d / 2 + 0.15); grp.add(rail);
    worldGroup.add(grp);
  }
  addLakeDeck(-44, 51.2, 13.5, 4.2, 0);        // 南岸木棧觀景台
  addLakeDeck(-24, 24.5, 11.0, 4.0, -1.45);    // 東岸親水木棧平台（空拍 00:24）
  addLakeDeck(-25.5, 43.5, 9.5, 3.8, -0.78);   // 東南岸親水木棧平台（空拍 00:36）

  // 湖畔自然巨石「中興湖」石碑（移至東北岸草地，絕不泡水！）
  const boulderMat = new THREE.MeshStandardMaterial({ color: '#78756e', roughness: 0.92 });
  const stele = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), boulderMat);
  stele.scale.set(1.2, 1.45, 0.65);
  stele.position.set(-14.8, 1.3, 4.5);
  stele.castShadow = true;
  worldGroup.add(stele);

  // 湖畔木質公園長椅（沿中興湖環湖步道與大草坪邊緣擺設，增加校園生活感！）
  const benchLegMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.5 });
  [
    [-19, 14, -1.4], [-21, 32, -1.6], [-34, 52, 0.1], [-58, 53, -0.2],
    [-76, 36, 1.4], [-74, 14, 1.7], [-54, -4, 3.1], [-32, -4, 3.0]
  ].forEach(([bx, bz, brot]) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, 0, bz); bGrp.rotation.y = brot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.55), deckWood);
    seat.position.y = 0.46; seat.castShadow = true; bGrp.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.07), deckWood);
    back.position.set(0, 0.74, -0.26); back.rotation.x = -0.18; back.castShadow = true; bGrp.add(back);
    [-0.85, 0.85].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.46, 0.50), benchLegMat);
      leg.position.set(lx, 0.23, 0); bGrp.add(leg);
    });
    worldGroup.add(bGrp);
  });

  // 湖面 5 座動態白色放射噴泉（還原空拍 01:16, 01:28, 01:32 五處白色水花環！）
  const fountainMat = new THREE.MeshBasicMaterial({ color: '#f0f9ff', transparent: true, opacity: 0.78 });
  const ringMat     = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  [[-64, 16], [-32, 12], [-66, 36], [-30, 38], [-48, 44]].forEach(([fx, fz]) => {
    const jet = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 10), fountainMat);
    jet.position.set(fx, 1.7, fz);
    jet.rotation.x = Math.PI;
    worldGroup.add(jet);
    lakeFountains.push(jet);
    const sprayRing = new THREE.Mesh(new THREE.RingGeometry(0.6, 2.6, 16), ringMat);
    sprayRing.rotation.x = -Math.PI / 2;
    sprayRing.position.set(fx, 0.14, fz);
    worldGroup.add(sprayRing);
  });

  // 湖岸垂柳（Blender 垂柳模型）
  loadBlenderModel('./models/weeping_willow.glb', (wTemplate) => {
    [[-21, 10], [-20, 38], [-58, 52], [-78, 30], [-74, 4]].forEach(([wx, wz], idx) => {
      if (!isSpotClear(wx, wz, 1.5)) return;
      const w = wTemplate.clone(true);
      w.position.set(wx, 0, wz);
      w.rotation.y = idx * 1.4;
      w.scale.setScalar(0.95 + (idx % 3) * 0.12);
      worldGroup.add(w);
    });
  });
}

// 6.4 運動場（30 座真實南側籃球場、排球場、網球場、溜冰場 ＋ 籃球架與球網）
const hoopInstances = [];
function buildSportsCourts() {
  const matBasketball = new THREE.MeshStandardMaterial({ color: '#2b6b8c', roughness: 0.86 });
  const matVolleyball = new THREE.MeshStandardMaterial({ color: '#c46c4c', roughness: 0.88 });
  const matTennis     = new THREE.MeshStandardMaterial({ color: '#2f7a52', roughness: 0.86 });
  const matSkating    = new THREE.MeshStandardMaterial({ color: '#a5cde0', roughness: 0.72 });
  const matNet        = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9, transparent: true, opacity: 0.75 });
  const matPole       = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });

  const matApron      = new THREE.MeshStandardMaterial({ color: '#2d5a47', roughness: 0.90 });

  for (const ct of CAMPUS_DATA.courts) {
    // 溜冰場 (C25) 與攀岩場 (C04) 已由精細 3D 結構取代，不重複繪製平面避免穿圖！
    if (ct.sport === '溜冰' || ct.sport === 'climbing') continue;
    const xs = ct.pts.map(p => p[0]), zs = ct.pts.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    // 東門舊網球場（x > 180）現已改建為「三層樓立體機車停車場」，不繪製網球場！
    if (ct.sport === 'tennis' && minX > 180) continue;
    const w = maxX - minX, d = maxZ - minZ;

    // 偵測「大球場區外框地坪」（如 8 座籃球場外框 C00、5 座排球場外框 C22）→ 降低高度為外框底坪，避免與內部單場共面閃爍或誤生巨型球架／球網！
    const isOuterComplex = (ct.sport === 'basketball' && w > 22 && d > 22) || (ct.sport === 'volleyball' && w > 22);
    const geo = new THREE.ShapeGeometry(makeXZShape(ct.pts));
    const mat = isOuterComplex ? matApron
      : (ct.sport === 'basketball' ? matBasketball
      : (ct.sport === 'volleyball' ? matVolleyball
      : (ct.sport === 'tennis' ? matTennis : matCourt)));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = isOuterComplex ? 0.038 : 0.068;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);

    if (isOuterComplex) continue;

    // 僅在「單座標準籃球場」兩端擺放 Blender 3D 籃球架（避開多場大外框！）
    if (ct.sport === 'basketball' && w > 5 && d > 5 && w < 22 && d < 22) {
      if (d >= w) {
        hoopInstances.push({ x: ct.c[0], z: minZ + 0.8, rot: Math.PI, scale: 0.85 });
        hoopInstances.push({ x: ct.c[0], z: maxZ - 0.8, rot: 0, scale: 0.85 });
      } else {
        hoopInstances.push({ x: minX + 0.8, z: ct.c[1], rot: -Math.PI / 2, scale: 0.85 });
        hoopInstances.push({ x: maxX - 0.8, z: ct.c[1], rot: Math.PI / 2, scale: 0.85 });
      }
    } else if ((ct.sport === 'volleyball' || ct.sport === 'tennis') && w > 4 && d > 4 && w < 20 && d < 20) {
      // 僅在「單座標準排球／網球場」擺放中央球網與網柱
      const netH = ct.sport === 'volleyball' ? 2.2 : 1.05;
      const isNS = d >= w;
      const netLen = (isNS ? w : d) * 0.88;
      const netMesh = new THREE.Mesh(
        new THREE.BoxGeometry(isNS ? netLen : 0.06, ct.sport === 'volleyball' ? 0.85 : 0.8, isNS ? 0.06 : netLen),
        matNet
      );
      netMesh.position.set(ct.c[0], netH - 0.4, ct.c[1]);
      worldGroup.add(netMesh);
      [-netLen / 2, netLen / 2].forEach(off => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, netH, 6), matPole);
        pole.position.set(ct.c[0] + (isNS ? off : 0), netH / 2, ct.c[1] + (isNS ? 0 : off));
        worldGroup.add(pole);
      });
    }
  }
}

// 6.5 Blender 細分雕塑「興大白鵝」吉祥物雕塑 ＋ 湖畔悠閒白鵝群
function buildGiantGooseSculpture(x, z) {
  loadBlenderModel('./models/giant_goose.glb', (goose) => {
    goose.position.set(x, 0, z);
    goose.rotation.y = -0.85;
    worldGroup.add(goose);
  });
  cylColliders.push({ x, z, r: 3.9, maxY: 9.0 });

  // 中興湖畔與校園霸王白鵝群（會悠閒散步、靠近會追人嘎嘎叫、被雪球打到還會暴走狂追啄人！）
  const lakeGeese = [
    [-20, 18, 0.6, false], [-18, 22, 1.9, false], [-22, 34, -0.5, false], [-26, 46, 2.2, false],
    [-40, 53, 0.2, false], [-52, 54, -1.1, false], [-46, 26, 1.2, true],  [-15, 10, 2.6, false],
    [-68, 26, 0.4, false], [-54, -18, -0.8, false], [-18, -32, 1.5, false], [-74, 262, 0.1, false]
  ];
  const angryBubbleTex = makeSignTexture('💢 嘎！！', '#dc2626', '#ffffff', 220, 76, 38);
  loadBlenderModel('./models/white_goose.glb', (gTemplate) => {
    lakeGeese.forEach(([gx, gz, rot, onIsland], idx) => {
      const g = gTemplate.clone(true);
      const gy = onIsland ? 0.55 : 0;
      g.position.set(gx, gy, gz);
      g.rotation.y = rot;
      const sc = 0.96 + (idx % 3) * 0.09;
      g.scale.setScalar(sc);
      const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: angryBubbleTex, transparent: true }));
      bubble.position.set(0, 1.75, 0);
      bubble.scale.set(1.8, 0.62, 1);
      bubble.visible = false;
      g.add(bubble);
      worldGroup.add(g);
      liveGeese.push({
        mesh: g, bubble, onIsland,
        homeX: gx, homeZ: gz, baseY: gy,
        pos: new THREE.Vector3(gx, gy, gz),
        yaw: rot, phase: idx * 1.7,
        wanderAng: rot, wanderTimer: 1.5 + Math.random() * 3,
        state: 'wander', target: null, rageTimer: 0,
        honkCd: 2.0 + Math.random() * 5,
        peckCd: 0
      });
    });
  });
}

const liveGeese = [];
function updateGeese(dt, now) {
  for (const g of liveGeese) {
    g.honkCd = Math.max(0, g.honkCd - dt);
    g.peckCd = Math.max(0, g.peckCd - dt);
    g.rageTimer = Math.max(0, g.rageTimer - dt);

    // 島上白鵝悠閒巡島與偶爾嘎嘎叫
    if (g.onIsland) {
      g.phase += dt * 3.5;
      g.mesh.rotation.y = g.yaw + Math.sin(now * 0.0008 + g.phase) * 0.6;
      g.mesh.rotation.z = Math.sin(g.phase) * 0.08;
      if (gameState === 'playing' && g.honkCd <= 0 && g.pos.distanceTo(player.pos) < 42) {
        sfx.playGooseHonk(Math.max(0.15, 1 - g.pos.distanceTo(player.pos) / 48) * 0.55, false);
        g.honkCd = 7 + Math.random() * 8;
      }
      continue;
    }

    // 尋找目標：若沒被雪球激怒，靠近 14.5m 內的任何存活角色（玩家或 AI）就會觸發霸王鵝追逐！
    if (gameState === 'playing') {
      if (g.target && (!g.target.alive || (g.rageTimer <= 0 && Math.hypot(g.target.pos.x - g.homeX, g.target.pos.z - g.homeZ) > 34))) {
        g.target = null;
        g.state = 'wander';
      }
      if (!g.target) {
        let bestD = getDiff().gooseAggro, bestF = null;
        for (const f of fighters) {
          if (!f.alive) continue;
          const d = Math.hypot(f.pos.x - g.pos.x, f.pos.z - g.pos.z);
          if (d < bestD) { bestD = d; bestF = f; }
        }
        if (bestF) {
          g.target = bestF;
          g.state = 'chase';
          const dP = g.pos.distanceTo(player.pos);
          if (dP < 48 && g.honkCd <= 0.3) {
            sfx.playGooseHonk(Math.max(0.2, 1 - dP / 52), true);
            g.honkCd = 1.6 + Math.random() * 0.9;
          }
        }
      }
    } else {
      g.target = null;
      g.state = 'wander';
    }

    let desiredYaw = g.yaw, speed = 1.35, wantsMove = true;
    if (g.state === 'chase' && g.target) {
      const dx = g.target.pos.x - g.pos.x;
      const dz = g.target.pos.z - g.pos.z;
      const dist = Math.hypot(dx, dz);
      const gd = getDiff();
      speed = g.rageTimer > 0 ? (gd.gooseSpeed + 1.3) : gd.gooseSpeed;
      if (dist > 0.1) {
        desiredYaw = Math.atan2(dx, dz);
      } else {
        wantsMove = false;
      }
      // 追人時狂嘎嘎叫！
      const dP = g.pos.distanceTo(player.pos);
      if (g.honkCd <= 0 && dP < 50) {
        sfx.playGooseHonk(Math.max(0.18, 1 - dP / 54), true);
        g.honkCd = 1.35 + Math.random() * 0.95;
      }
      // 追到了就啄人一口！
      if (dist < 1.55 && g.peckCd <= 0) {
        g.peckCd = 1.6;
        if (dP < 45) sfx.playGooseHonk(Math.max(0.35, 1 - dP / 48), true);
        spawnBurst(g.target.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 8, '#ffffff', 5.0);
        g.target.warmth = Math.max(0, g.target.warmth - getDiff().goosePeck);
        if (g.target.isPlayer) {
          frostAlpha = Math.min(0.65, frostAlpha + 0.35);
          player.vel.y = Math.max(player.vel.y, 4.2);
          spawnHitDirectionArc(g.pos);
          sfx.playHurt();
          addKillFeed('🦢 被中興湖霸王鵝啄了一口！快跑！', false);
        } else if (dP < 48) {
          sfx.playEnemyScream(g.target.warmth <= 0, dP);
        }
        if (g.target.warmth <= 0) {
          g.target.alive = false;
          g.target.deaths++;
          g.target.respawnTimer = 4.0;
          g.target.mesh.visible = false;
          addKillFeed(`🦢 中興湖霸王鵝 趕跑了 ${g.target.name}！`, g.target.team === 'orange');
          g.target = null; g.state = 'wander';
        }
      }
    } else {
      // 悠閒巡邏散步
      g.wanderTimer -= dt;
      if (g.wanderTimer <= 0) {
        g.wanderTimer = 2.2 + Math.random() * 3.5;
        const dh = Math.hypot(g.homeX - g.pos.x, g.homeZ - g.pos.z);
        if (dh > 10) g.wanderAng = Math.atan2(g.homeX - g.pos.x, g.homeZ - g.pos.z) + (Math.random() - 0.5) * 0.6;
        else g.wanderAng += (Math.random() - 0.5) * 2.2;
      }
      desiredYaw = g.wanderAng;
      // 散步時偶爾輕輕嘎一聲
      if (gameState === 'playing' && g.honkCd <= 0) {
        const dP = g.pos.distanceTo(player.pos);
        if (dP < 36) sfx.playGooseHonk(Math.max(0.12, (1 - dP / 40) * 0.55), false);
        g.honkCd = 5.5 + Math.random() * 7.0;
      }
    }

    // 非全向「先轉身、再往前走」真實鵝類移動物理：嚴禁橫移或倒退，必須先轉向目標方向才會沿正前方邁步！
    const chasing = g.state === 'chase';
    const yawDiff = Math.atan2(Math.sin(desiredYaw - g.yaw), Math.cos(desiredYaw - g.yaw));
    const maxTurn = (chasing ? 5.2 : 2.8) * dt;
    if (Math.abs(yawDiff) <= maxTurn) g.yaw = desiredYaw;
    else g.yaw += Math.sign(yawDiff) * maxTurn;

    // 只有當鵝身轉到接近目標方向（夾角 < 42°）才開始往前加速，角度過大時原地轉身不位移！
    const remDiff = Math.abs(Math.atan2(Math.sin(desiredYaw - g.yaw), Math.cos(desiredYaw - g.yaw)));
    const alignFactor = (!wantsMove || remDiff > 0.72) ? 0 : Math.cos((remDiff / 0.72) * (Math.PI * 0.5));
    const fwdSpeed = speed * alignFactor;
    const moveX = Math.sin(g.yaw);
    const moveZ = Math.cos(g.yaw);

    // 僅沿正前方移動與避水避牆
    if (fwdSpeed > 0.02) {
      const nextX = g.pos.x + moveX * fwdSpeed * dt;
      const nextZ = g.pos.z + moveZ * fwdSpeed * dt;
      if (!isInLakeWater(nextX, nextZ)) {
        g.pos.x = nextX; g.pos.z = nextZ;
        resolveHorizontalCollisions(g.pos, 0.55);
      } else {
        g.wanderAng = g.yaw + Math.PI * 0.85;
      }
    }
    g.pos.y = getGroundHeight(g.pos.x, g.pos.z);

    // 校正 white_goose.glb 模型正面朝向（本地 -Z 為鵝喙正前方 → rotation.y = g.yaw + Math.PI，狂奔時向前傾 -0.24！）
    const isPivoting = remDiff > 0.08 && fwdSpeed <= 0.02;
    g.phase += dt * (chasing && fwdSpeed > 0.5 ? 16.0 : (fwdSpeed > 0.1 || isPivoting ? 5.6 : 1.5));
    const hopAmp = fwdSpeed > 0.1 ? (chasing ? 0.16 : 0.05) : (isPivoting ? 0.03 : 0.0);
    g.mesh.position.set(g.pos.x, g.pos.y + Math.abs(Math.sin(g.phase)) * hopAmp, g.pos.z);
    g.mesh.rotation.y = g.yaw + Math.PI;
    g.mesh.rotation.z = Math.sin(g.phase) * (chasing && fwdSpeed > 0.5 ? 0.24 : (fwdSpeed > 0.1 || isPivoting ? 0.11 : 0.02));
    g.mesh.rotation.x = (chasing && fwdSpeed > 1.0) ? -0.24 : 0.0;
    g.bubble.visible = chasing;
  }
}

// 6.6 積雪松樹、雪堡掩體、補給大雪堆、雪人與校園指標
const pineMats = ['#24523f', '#2d634b', '#387559'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
function addSnowTree(x, z, scale = 1, isPine = true) {
  if (!isSpotClear(x, z, 2.5)) return;
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, isPine ? 3.8 : 2.9, 7), matBark);
  trunk.position.y = isPine ? 1.9 : 1.45;
  trunk.castShadow = true;
  grp.add(trunk);

  if (isPine) {
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.8 - i * 0.62, 3.9 - i * 0.35, 8), pineMats[i]);
      cone.position.y = 3.8 + i * 2.2;
      cone.castShadow = true;
      grp.add(cone);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9 - i * 0.45, 1.3, 8), matSnow);
      cap.position.y = 4.9 + i * 2.2;
      grp.add(cap);
    }
  } else {
    const leafMat = new THREE.MeshStandardMaterial({ color: '#3f8c54', roughness: 0.88 });
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), leafMat);
    crown.position.y = 4.4; crown.castShadow = true; grp.add(crown);
    const snow = new THREE.Mesh(new THREE.SphereGeometry(1.85, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.44), matSnow);
    snow.position.y = 5.0; grp.add(snow);
  }
  worldGroup.add(grp);
  cylColliders.push({ x, z, r: 0.65 * scale, maxY: 8 });
}

function addSnowFort(x, z, rotY = 0) {
  if (!isSpotClear(x, z, 3.0)) return;
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.5, 1.35), matSnow);
  wall.position.y = 0.75; wall.castShadow = true; wall.receiveShadow = true;
  grp.add(wall);
  const top = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.24, 1.5), matWhiteTrim);
  top.position.y = 1.55; grp.add(top);
  worldGroup.add(grp);
  const swap = Math.abs(Math.sin(rotY)) > 0.5;
  const hw = swap ? 0.85 : 3.5, hd = swap ? 3.5 : 0.85;
  boxColliders.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, maxY: 1.7 });
}

function addSupplyPile(x, z) {
  if (!isSpotClear(x, z, 2.0)) return;
  const pile = new THREE.Mesh(new THREE.SphereGeometry(2.0, 14, 10), matSnow);
  pile.scale.set(1.2, 0.62, 1.2); pile.position.set(x, 0.32, z);
  pile.receiveShadow = true; pile.castShadow = true;
  worldGroup.add(pile);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), matWhiteTrim);
  pole.position.set(x, 1.55, z); worldGroup.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.08),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45 }));
  flag.position.set(x + 0.5, 2.45, z); worldGroup.add(flag);
  supplyPoints.push({ x, z, r: 4.8 });
}

function addSnowman(x, z, scarfColor = '#ef4444') {
  if (!isSpotClear(x, z, 1.5)) return;
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 12), matSnow);
  b1.position.y = 0.8; b1.castShadow = true; grp.add(b1);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), matSnow);
  b2.position.y = 1.9; b2.castShadow = true; grp.add(b2);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.13, 8, 14),
    new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.8 }));
  scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.5; grp.add(scarf);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: '#f97316' }));
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.9, 0.72); grp.add(nose);
  worldGroup.add(grp);
  cylColliders.push({ x, z, r: 0.95, maxY: 2.5 });
}

// 執行校園建置
buildCampusBuildings();
buildCampusRoads();
buildRealZhongxingLake();
buildSportsCourts();
buildGiantGooseSculpture(-16, 26);

// 檢查是否避開主要校道（避免樹木長在馬路中央）
function isClearOfRoads(x, z, pad = 3.2) {
  for (const road of CAMPUS_DATA.roads) {
    const hw = road.w * 0.5 + pad;
    const pts = road.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const [cx, cz] = closestPointOnSegment(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (Math.hypot(x - cx, z - cz) < hw) return false;
    }
  }
  return true;
}

// 高效能 GPU InstancedMesh 工廠：將 Blender GLB 的子網格轉成 InstancedMesh（數百棵樹與車輛也能 60fps！）
function spawnInstancedGLB(url, transforms, tintMaterialName = null, palette = null) {
  if (!transforms.length) return;
  gltfLoader.load(url, (gltf) => {
    gltf.scene.updateMatrixWorld(true);
    const meshes = [];
    gltf.scene.traverse((obj) => {
      if (obj.isMesh) meshes.push(obj);
    });
    const dummy = new THREE.Object3D();
    const mat4 = new THREE.Matrix4();
    const tmpColor = new THREE.Color();

    for (const src of meshes) {
      const im = new THREE.InstancedMesh(src.geometry, src.material, transforms.length);
      im.castShadow = true;
      im.receiveShadow = true;
      const shouldTint = tintMaterialName && palette && src.material?.name?.includes(tintMaterialName);
      for (let i = 0; i < transforms.length; i++) {
        const t = transforms[i];
        dummy.position.set(t.x, t.y || 0, t.z);
        dummy.rotation.set(0, t.rot || 0, 0);
        dummy.scale.set(t.scale || 1, t.scaleY || t.scale || 1, t.scale || 1);
        dummy.updateMatrix();
        mat4.multiplyMatrices(dummy.matrix, src.matrixWorld);
        im.setMatrixAt(i, mat4);
        if (shouldTint) {
          tmpColor.set(palette[i % palette.length]);
          im.setColorAt(i, tmpColor);
        }
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      worldGroup.add(im);
    }
  }, undefined, (err) => console.warn('Instanced GLB load failed:', url, err));
}

// =========================================================================
// 6.7 校園專屬停車場、路邊停車格、機車格與腳踏車停放區（須先於林木建置，避免樹木長進車位）
// =========================================================================
const carInstances = [];
const scooterInstances = [];
const eScooterInstances = [];
const bikeRackInstances = [];
const parkingClearZones = []; // { minX, maxX, minZ, maxZ } 避免樹木長在停車場內
const spawnClearZones = ZONES.map(z => [z.spawn.x, z.spawn.z]);

const matLotAsphalt = new THREE.MeshStandardMaterial({ color: '#39404a', roughness: 0.90 });
const matBikePad    = new THREE.MeshStandardMaterial({ color: '#bfc8d1', roughness: 0.90 });
const matLineWhite  = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
const matLineBlue   = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

function isInParkingZone(x, z, pad = 2.0) {
  for (const pz of parkingClearZones) {
    if (x >= pz.minX - pad && x <= pz.maxX + pad && z >= pz.minZ - pad && z <= pz.maxZ + pad) return true;
  }
  return false;
}

// 檢查整個停車矩形（9 個採樣點）是否完全避開建築、湖泊與所有校道
function isRectClearOfAllRoads(cx, cz, w, d, rotY, roadPad = 1.2) {
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  for (const lx of [-w / 2, 0, w / 2]) {
    for (const lz of [-d / 2, 0, d / 2]) {
      const wx = cx + lx * cosR + lz * sinR;
      const wz = cz - lx * sinR + lz * cosR;
      if (!isSpotClear(wx, wz, 1.0)) return false;
      for (const r of CAMPUS_DATA.roads) {
        const hw = r.w * 0.5 + roadPad;
        const pts = r.pts;
        for (let i = 0; i < pts.length - 1; i++) {
          const [rx, rz] = closestPointOnSegment(wx, wz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
          if (Math.hypot(wx - rx, wz - rz) < hw) return false;
        }
      }
    }
  }
  return true;
}

// 畫出單一白色停車格線框（支援任意旋轉角度）
function drawStallLines(cx, cz, w, d, rotY, colorMat = matLineWhite) {
  const grp = new THREE.Group();
  grp.position.set(cx, 0.065, cz);
  grp.rotation.y = rotY;
  const lw = 0.09;
  const sL = new THREE.Mesh(new THREE.PlaneGeometry(lw, d), colorMat);
  sL.rotation.x = -Math.PI / 2; sL.position.x = -w / 2;
  const sR = new THREE.Mesh(new THREE.PlaneGeometry(lw, d), colorMat);
  sR.rotation.x = -Math.PI / 2; sR.position.x = w / 2;
  const sB = new THREE.Mesh(new THREE.PlaneGeometry(w, lw), colorMat);
  sB.rotation.x = -Math.PI / 2; sB.position.z = -d / 2;
  const sF = new THREE.Mesh(new THREE.PlaneGeometry(w, lw), colorMat);
  sF.rotation.x = -Math.PI / 2; sF.position.z = d / 2;
  grp.add(sL, sR, sB, sF);
  worldGroup.add(grp);
}

function addCarAtStall(x, z, rotY, drawPad = false) {
  if (drawPad) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 4.9), matLotAsphalt);
    pad.position.set(x, 0.032, z);
    pad.rotation.y = rotY;
    pad.receiveShadow = true;
    worldGroup.add(pad);
  }
  drawStallLines(x, z, 2.25, 4.7, rotY, matLineWhite);
  carInstances.push({ x, z, rot: rotY, scale: 1.0 });
  const swap = Math.abs(Math.sin(rotY)) > 0.5;
  const hw = swap ? 2.1 : 0.95, hd = swap ? 0.95 : 2.1;
  boxColliders.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, maxY: 1.55 });
  parkingClearZones.push({ minX: x - 2.6, maxX: x + 2.6, minZ: z - 2.6, maxZ: z + 2.6 });
}

// 統一嚴格 9 點建築淨距防呆：確保任何汽車／機車／電動滑板車／腳踏車停車場四角與中心絕不被建築吃掉！
function isRectClearOfBuildings(cx, cz, w, d, rotY = 0, margin = 3.0) {
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  for (const sx of [-0.5, 0, 0.5]) {
    for (const sz of [-0.5, 0, 0.5]) {
      const lx = sx * w, lz = sz * d;
      const gx = cx + lx * cosR + lz * sinR;
      const gz = cz - lx * sinR + lz * cosR;
      if (!isSpotClear(gx, gz, margin)) return false;
    }
  }
  return true;
}

// (1) 建置真實校內專屬柏油汽車停車場（含白線車格、空車位，嚴格避開道路與建築！）
function buildCarParkingLot(cx, cz, cols, rows, rotY = 0) {
  const stallW = 2.6, stallD = 4.9, aisle = 4.2;
  const lotW = cols * stallW + 2.2;
  const lotD = rows === 1 ? (stallD + 2.0) : (rows * stallD + aisle + 1.8);
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  if (!isRectClearOfAllRoads(cx, cz, lotW, lotD, rotY, 1.0)) return;
  if (!isRectClearOfBuildings(cx, cz, lotW, lotD, rotY, 3.0)) return;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(lotW, 0.07, lotD), matLotAsphalt);
  slab.position.set(cx, 0.036, cz);
  slab.rotation.y = rotY;
  slab.receiveShadow = true;
  worldGroup.add(slab);

  const halfW = Math.abs(lotW * cosR) * 0.5 + Math.abs(lotD * sinR) * 0.5 + 1.0;
  const halfD = Math.abs(lotW * sinR) * 0.5 + Math.abs(lotD * cosR) * 0.5 + 1.0;
  parkingClearZones.push({ minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD });

  for (let r = 0; r < rows; r++) {
    const lz = rows === 1 ? 0 : (r === 0 ? -(aisle / 2 + stallD / 2) : (aisle / 2 + stallD / 2));
    for (let c = 0; c < cols; c++) {
      const lx = -(cols - 1) * stallW * 0.5 + c * stallW;
      const wx = cx + lx * cosR + lz * sinR;
      const wz = cz - lx * sinR + lz * cosR;
      const carRot = rotY + (r === 1 ? Math.PI : 0);
      // 約 75% 停車格有停車，保留 25% 真實空車格！
      const occupied = ((c * 7 + r * 3 + Math.abs(Math.round(cx))) % 4) !== 0;
      if (occupied) {
        addCarAtStall(wx, wz, carRot, false);
      } else {
        drawStallLines(wx, wz, 2.25, 4.7, carRot, matLineWhite);
      }
    }
  }
}

// (1) 依官方地圖校正的校內專屬汽車停車場（校門口西側慢車道不設汽車位，改全數停放機車！）
buildCarParkingLot(-38, -128, 4, 1, 0);        // 黑森林／正門西側汽車停車場
buildCarParkingLot(44, -95, 4, 1, 0);          // 惠蓀堂南側廣場汽車停車場
buildCarParkingLot(24, 148, 4, 1, 0);          // 體育館北側汽車停車場
buildCarParkingLot(220, 108, 4, 1, Math.PI/2); // 機械二館東側汽車停車場

// 東門三層樓「立體機車停車場」（取代原本東門網球場與平面汽車停車場，位置 x∈[202.5, 222.5], z∈[-6.2, 13.2]）
loadBlenderModel('./models/motorcycle_garage.glb?v=1', (m) => {
  m.position.set(212.5, 0, 3.5);
  worldGroup.add(m);
  const sp = makeBuildingTagSprite('立體機車停車場', '#38bdf8', 0.85);
  sp.position.set(212.5, 13.0, 3.5);
  worldGroup.add(sp);
});
boxColliders.push({ minX: 202.5, maxX: 222.5, minZ: -6.2, maxZ: 13.2, maxY: 10.5 });
parkingClearZones.push({ minX: 200.5, maxX: 223.5, minZ: -8.0, maxZ: 15.0 });

// (2) 沿真實 OSM 校道自動對齊生成「路邊平行停車格」與停放汽車！
const placedRoadCars = [];
for (const road of CAMPUS_DATA.roads) {
  if (road.w < 3.5) continue; // 只在主要柏油車道路邊畫車格
  const pts = road.pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
    const segLen = Math.hypot(x2 - x1, z2 - z1);
    if (segLen < 12) continue;
    const ux = (x2 - x1) / segLen, uz = (z2 - z1) / segLen;
    // 道路右側法向量
    const nx = -uz, nz = ux;
    const roadRot = Math.atan2(x2 - x1, z2 - z1);
    const offset = road.w * 0.5 + 1.35;
    for (let d = 5.5; d <= segLen - 5.5; d += 9.5) {
      if (carInstances.length >= 46) break;
      const cx = x1 + ux * d + nx * offset;
      const cz = z1 + uz * d + nz * offset;
      if (cx < -16 && cz < -134) continue; // 校門口西側慢車道絕不停汽車（全為機車區！）
      if (!isSpotClear(cx, cz, 2.2)) continue;
      if (isInParkingZone(cx, cz, 1.5)) continue;
      if (spawnClearZones.some(([sx, sz]) => Math.hypot(cx - sx, cz - sz) < 8.0)) continue;
      if (placedRoadCars.some(([px, pz]) => Math.hypot(cx - px, cz - pz) < 6.8)) continue;
      // 確保車位本身沒有壓到其他交叉道路
      let hitsOtherRoad = false;
      for (const r2 of CAMPUS_DATA.roads) {
        if (r2 === road) continue;
        for (let j = 0; j < r2.pts.length - 1; j++) {
          const [rx, rz] = closestPointOnSegment(cx, cz, r2.pts[j][0], r2.pts[j][1], r2.pts[j+1][0], r2.pts[j+1][1]);
          if (Math.hypot(cx - rx, cz - rz) < r2.w * 0.5 + 1.4) { hitsOtherRoad = true; break; }
        }
        if (hitsOtherRoad) break;
      }
      if (hitsOtherRoad) continue;
      placedRoadCars.push([cx, cz]);
      addCarAtStall(cx, cz, roadRot, true);
    }
  }
}

// (3) 嚴格依照官方校園地圖「6 大紅圈機車停車場」建置外圍機車格！
function buildOuterMotorcycleBay(cx, cz, count, rotY = 0) {
  const sp = 1.25;
  const bayW = count * sp + 1.2, bayD = 2.6;
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  if (!isRectClearOfAllRoads(cx, cz, bayW, bayD, rotY, 0.6)) return;
  if (!isRectClearOfBuildings(cx, cz, bayW, bayD, rotY, 2.6)) return;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(bayW, 0.06, bayD), matLotAsphalt);
  slab.position.set(cx, 0.032, cz);
  slab.rotation.y = rotY;
  slab.receiveShadow = true;
  worldGroup.add(slab);

  const halfW = Math.abs(bayW * cosR) * 0.5 + Math.abs(bayD * sinR) * 0.5 + 0.8;
  const halfD = Math.abs(bayW * sinR) * 0.5 + Math.abs(bayD * cosR) * 0.5 + 0.8;
  parkingClearZones.push({ minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD });

  for (let i = 0; i < count; i++) {
    const lx = -(count - 1) * sp * 0.5 + i * sp;
    const wx = cx + lx * cosR;
    const wz = cz - lx * sinR;
    if (!isSpotClear(wx, wz, 0.8)) continue;
    drawStallLines(wx, wz, 1.08, 2.15, rotY, matLineWhite);
    if ((i + Math.abs(Math.round(cx))) % 7 !== 0) {
      scooterInstances.push({ x: wx, z: wz, rot: rotY, scale: 1.05 });
      cylColliders.push({ x: wx, z: wz, r: 0.68, maxY: 1.35 });
    }
  }
}

// 1 號機車停車場：雲平樓南側／忠明南路地下道入口旁
buildOuterMotorcycleBay(-122, 128, 9, 0);
buildOuterMotorcycleBay(-104, 128, 8, 0);
// 2 號機車停車場：社管大樓西側外圍長條停車區
buildOuterMotorcycleBay(-150, 14, 9, Math.PI / 2);
buildOuterMotorcycleBay(-150, 34, 9, Math.PI / 2);
// 3 號機車停車場：校門口西側單車道南方的「充滿機車的柏油小巷」（x∈[-132, -34]，北側靠綠籬 z=-151.8 ＋ 南側靠圍欄 z=-146.6，中間留出機車通行道！）
for (let mx = -132; mx <= -34; mx += 1.55) {
  if (Math.round(mx) % 13 === 0) continue;
  // 北側靠綠帶單車道南緣（車頭朝北）
  drawStallLines(mx, -151.8, 1.05, 2.05, 0, matLineWhite);
  scooterInstances.push({ x: mx, z: -151.8, rot: Math.PI, scale: 1.04 });
  cylColliders.push({ x: mx, z: -151.8, r: 0.54, maxY: 1.35 });
  // 南側靠校內圍欄（車頭朝南）
  drawStallLines(mx, -146.6, 1.05, 2.05, 0, matLineWhite);
  scooterInstances.push({ x: mx, z: -146.6, rot: 0, scale: 1.04 });
  cylColliders.push({ x: mx, z: -146.6, r: 0.54, maxY: 1.35 });
}
parkingClearZones.push({ minX: -135, maxX: -32, minZ: -153.5, maxZ: -144.8 });
// 4 號機車停車場：圓廳／學生活動中心北側（北移至 z=-151 遠離建築！）
buildOuterMotorcycleBay(92, -151, 9, Math.PI);
buildOuterMotorcycleBay(114, -151, 9, Math.PI);
// 5 號機車停車場：東側國光路圍牆外人行道「靠馬路側」整排機車停車帶（x = 228.1，靠圍牆側 x=224.3~227.0 留給行人通行！）
const eastGateZs = [-132, -12, 112, 135];
for (let ez = -146; ez <= 216; ez += 2.2) {
  if (eastGateZs.some(gz => Math.abs(ez - gz) < 10)) continue;
  // 每 18m 留出樹穴給東側人行道行道樹
  if (Math.abs(((ez + 146) % 18) - 9) < 2.2) continue;
  if ((Math.round(ez) % 5) === 0) continue; // 偶爾留空位更真實
  drawStallLines(228.1, ez, 1.05, 2.05, Math.PI / 2, matLineWhite);
  scooterInstances.push({ x: 228.1, z: ez, rot: -Math.PI / 2, scale: 1.05 });
  cylColliders.push({ x: 228.1, z: ez, r: 0.68, maxY: 1.35 });
}
// 6 號機車停車場：機械系館南側／溫室北側（忠明南路側）
buildOuterMotorcycleBay(86, 128, 9, Math.PI);
buildOuterMotorcycleBay(106, 128, 8, Math.PI);
// 7 號「台中積善公有機車停車場」：西半 (x∈[114, 155]) 平行整齊三排；東半百公尺無椰樹路段 (x∈[156, 205]) 緊貼興大路南緣 (z=-164.6) 整齊單排！
for (let mx = 114.5; mx <= 155.0; mx += 1.95) {
  if (Math.abs(mx - 132.5) < 4.5) continue;
  [-164.4, -159.4, -155.6].forEach((mz, ri) => {
    if ((Math.round(mx) + ri * 4) % 9 === 0) return;
    drawStallLines(mx, mz, 1.15, 2.15, 0, matLineWhite);
    scooterInstances.push({ x: mx, z: mz, rot: ri === 1 ? Math.PI : 0, scale: 1.05 });
    cylColliders.push({ x: mx, z: mz, r: 0.62, maxY: 1.35 });
  });
}
for (let mx = 156.5; mx <= 205.5; mx += 1.35) {
  if (Math.round(mx * 2) % 17 === 0) continue;
  drawStallLines(mx, -164.6, 1.05, 2.15, 0.06, matLineWhite);
  scooterInstances.push({ x: mx, z: -164.6, rot: 0.06, scale: 1.04 });
  cylColliders.push({ x: mx, z: -164.6, r: 0.56, maxY: 1.35 });
}
// 西側校門「國立中興大學」意象牆前方路邊整排停放機車（還原西門街景實照！）
for (let wz = -51.4; wz <= -43.8; wz += 1.48) {
  scooterInstances.push({ x: -177.9, z: wz, rot: -Math.PI / 2 + 0.12, scale: 1.04 });
  cylColliders.push({ x: -177.9, z: wz, r: 0.55, maxY: 1.35 });
}
// 游泳池東北方水塔東側「地下道入口上方正方形機車停車場」（114.5, 136.5，4 排整齊停滿機車！）
[129.2, 133.8, 139.2, 143.8].forEach((mz, ri) => {
  for (let mx = 106.5; mx <= 122.5; mx += 1.48) {
    if ((ri + Math.round(mx)) % 9 === 0) continue;
    scooterInstances.push({ x: mx, z: mz, rot: ri % 2 === 0 ? 0 : Math.PI, scale: 1.04 });
    cylColliders.push({ x: mx, z: mz, r: 0.54, maxY: 1.65 });
  }
});
parkingClearZones.push({ minX: 91, maxX: 127, minZ: 124, maxZ: 149 });
parkingClearZones.push({ minX: 112, maxX: 158, minZ: -167.0, maxZ: -153.0 });
parkingClearZones.push({ minX: 156, maxX: 207, minZ: -166.2, maxZ: -162.8 });

// (3b) 校內專屬「電動滑板車停放區」（取代校內機車，貼近真實興大校園！）
function buildEScooterBay(cx, cz, count, rotY = 0) {
  const sp = 0.72;
  const bayW = count * sp + 1.0, bayD = 1.8;
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  if (!isRectClearOfAllRoads(cx, cz, bayW, bayD, rotY, 1.0)) return;
  if (!isRectClearOfBuildings(cx, cz, bayW, bayD, rotY, 5.0)) return;

  const pad = new THREE.Mesh(new THREE.BoxGeometry(bayW, 0.06, bayD), matBikePad);
  pad.position.set(cx, 0.032, cz);
  pad.rotation.y = rotY;
  pad.receiveShadow = true;
  worldGroup.add(pad);
  drawStallLines(cx, cz, bayW - 0.24, bayD - 0.24, rotY, matLineWhite);

  const halfW = Math.abs(bayW * cosR) * 0.5 + Math.abs(bayD * sinR) * 0.5 + 0.6;
  const halfD = Math.abs(bayW * sinR) * 0.5 + Math.abs(bayD * cosR) * 0.5 + 0.6;
  parkingClearZones.push({ minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD });

  for (let i = 0; i < count; i++) {
    const lx = -(count - 1) * sp * 0.5 + i * sp;
    const wx = cx + lx * cosR;
    const wz = cz - lx * sinR;
    if (!isSpotClear(wx, wz, 0.7)) continue;
    eScooterInstances.push({ x: wx, z: wz, rot: rotY + ((i % 2) ? 0.08 : -0.06), scale: 1.05 });
    cylColliders.push({ x: wx, z: wz, r: 0.54, maxY: 1.30 });
  }
}

buildEScooterBay(74.0, 2.0, 8, Math.PI / 2);   // 資科／理學西側廣場電動滑板車位
buildEScooterBay(76, 86, 8, Math.PI);          // 機械／作物旁電動滑板車位
buildEScooterBay(-39.9, 70.4, 8, 0);           // 圖書館北側廣場電動滑板車位
buildEScooterBay(-76, 48, 7, Math.PI / 2);     // 中興湖西側草坪電動滑板車位（遠離社管大樓！）
buildEScooterBay(-48, -26, 7, 0);              // 行政大樓南側大草坪電動滑板車位
buildEScooterBay(16, -96, 7, 0);               // 惠蓀堂西側大廣場電動滑板車位

// (4) 專屬「腳踏車停放區」（鋪設水泥車位底板＋藍白框線＋成排腳踏車架，無告示牌）
function buildBikeZone(cx, cz, racksCount, rotY = 0) {
  const rackW = 4.6;
  const zoneW = racksCount * rackW + 1.2, zoneD = 2.6;
  const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
  if (!isRectClearOfAllRoads(cx, cz, zoneW, zoneD, rotY, 0.9)) return;
  if (!isRectClearOfBuildings(cx, cz, zoneW, zoneD, rotY, 3.0)) return;

  const pad = new THREE.Mesh(new THREE.BoxGeometry(zoneW, 0.06, zoneD), matBikePad);
  pad.position.set(cx, 0.032, cz);
  pad.rotation.y = rotY;
  pad.receiveShadow = true;
  worldGroup.add(pad);
  drawStallLines(cx, cz, zoneW - 0.3, zoneD - 0.3, rotY, matLineBlue);

  const halfW = Math.abs(zoneW * cosR) * 0.5 + Math.abs(zoneD * sinR) * 0.5 + 0.8;
  const halfD = Math.abs(zoneW * sinR) * 0.5 + Math.abs(zoneD * cosR) * 0.5 + 0.8;
  parkingClearZones.push({ minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD });

  for (let i = 0; i < racksCount; i++) {
    const lx = -(racksCount - 1) * rackW * 0.5 + i * rackW;
    const wx = cx + lx * cosR;
    const wz = cz - lx * sinR;
    if (!isSpotClear(wx, wz, 1.2)) continue;
    bikeRackInstances.push({ x: wx, z: wz, rot: rotY, scale: 1.0 });
    const swap = Math.abs(Math.sin(rotY)) > 0.5;
    const hw = swap ? 0.95 : 2.25, hd = swap ? 2.25 : 0.95;
    boxColliders.push({ minX: wx - hw, maxX: wx + hw, minZ: wz - hd, maxZ: wz + hd, maxY: 1.30 });
  }
}

buildBikeZone(-59, 69, 2, 0);                 // 圖書館北側廣場腳踏車區
buildBikeZone(-25, 69, 2, 0);                 // 圖書館東北廣場腳踏車區
buildBikeZone(-64, -34, 2, 0);                // 行政大樓南側草坪腳踏車區
buildBikeZone(-118, -40, 2, Math.PI / 2);     // 綜合大樓東側廣場腳踏車區
buildBikeZone(-38, -28, 2, 0);                // 行政大樓南側廣場腳踏車區
buildBikeZone(6, -98, 2, 0);                  // 惠蓀堂西側廣場腳踏車區
buildBikeZone(-28, -124, 2, 0);               // 正門大道西側廣場腳踏車區
buildBikeZone(74, 24, 2, Math.PI / 2);        // 資科／理學廣場腳踏車區
buildBikeZone(12, -54, 2, 0);                 // 化材大樓南側廣場腳踏車區
buildBikeZone(-95, 85, 2, Math.PI / 2);       // 雲平樓／圖書館西側廣場腳踏車區
// 興大路 × 忠明南路東南側「積善腳踏車停車場」（仁齋北側兩排整齊腳踏車架！）
[-172.0, -166.5, -161.0, -155.5, -150.0].forEach((bx) => {
  [146.4, 149.8].forEach((bz) => {
    bikeRackInstances.push({ x: bx, z: bz, rot: 0, scale: 1.08 });
    boxColliders.push({ minX: bx - 1.9, maxX: bx + 1.9, minZ: bz - 0.85, maxZ: bz + 0.85, maxY: 1.25 });
  });
});
parkingClearZones.push({ minX: -183.5, maxX: -145.5, minZ: 143.5, maxZ: 152.5 });

const CAR_PALETTE = ['#e2e8f0', '#f8fafc', '#1e3a5f', '#991b1b', '#475569', '#cbd5e1', '#1e293b', '#d6d3d1'];
const SCOOTER_PALETTE = ['#f8fafc', '#334155', '#dc2626', '#2563eb', '#0f766e', '#eab308', '#94a3b8'];
const ESCOOTER_PALETTE = ['#1e293b', '#e2e8f0', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444'];

// 依街景實照：興大路自北側大門口 (-24) → 西北圓弧彎道 → 西側興大路至忠明南路路口 (122)，全程快車道「兩側路邊」皆停滿平行汽車！
// 1) 北側興大路西段（x∈[-136, -24]，南側 z=-167.4 朝東、北側 z=-180.6 朝西，避開頂橋路口 x∈[-138, -114]！）
for (let xx = -134; xx <= -24; xx += 7.6) {
  if (xx >= -138 && xx <= -114) continue;
  if (Math.abs(Math.round(xx)) % 19 !== 0) addCarAtStall(xx, -167.4, Math.PI / 2, false);
  if (Math.abs(Math.round(xx + 3)) % 17 !== 0) addCarAtStall(xx + 2.2, -180.6, -Math.PI / 2, false);
}
// 2) 西北角整段圓弧轉彎處劃設紅線禁止停車（保持彎道雙向視線與車道完全淨空！）
// 3) 西側興大路全程（z∈[-118, 122] 直抵忠明南路路口，東側 x=-185.4 朝北、西側 x=-198.6 朝南，避開西一門×美村路口、公車亭與西二門！）
for (let xz = -116; xz <= 122; xz += 7.6) {
  const skipEast = Math.abs(xz - (-65.5)) < 17.5 || Math.abs(xz - (-22)) < 6.5 || Math.abs(xz - 68) < 8.5;
  const skipWest = Math.abs(xz - (-65.5)) < 13.5;
  if (!skipEast && Math.abs(Math.round(xz)) % 19 !== 0) addCarAtStall(-185.4, xz, 0, false);
  if (!skipWest && Math.abs(Math.round(xz + 2)) % 17 !== 0) addCarAtStall(-198.6, xz + 2.0, Math.PI, false);
}
// 4) 南門路 × 正義街東北側「巨大汽車停車場」（x∈[351, 406], z∈[-154, -76]，整齊多排停滿汽車！）
[354, 366, 378, 390, 402].forEach((px, ci) => {
  for (let pz = -150; pz <= -78; pz += 5.4) {
    if ((ci + Math.abs(Math.round(pz))) % 5 === 0) continue;
    addCarAtStall(px, pz, ci % 2 === 0 ? Math.PI / 2 : -Math.PI / 2, false);
  }
});

spawnInstancedGLB('./models/parked_car.glb', carInstances, 'CarPaint', CAR_PALETTE);
spawnInstancedGLB('./models/parked_scooter.glb', scooterInstances, 'ScooterBody', SCOOTER_PALETTE);
spawnInstancedGLB('./models/electric_scooter.glb', eScooterInstances, 'EScooterFrame', ESCOOTER_PALETTE);
spawnInstancedGLB('./models/bike_rack.glb', bikeRackInstances);
spawnInstancedGLB('./models/basketball_hoop.glb', hoopInstances);

// 1. 黑森林茂密高大松樹林 + 校園各地高大松樹
const blackForestTrees = [
  [-68, -124, 1.35], [-58, -126, 1.45], [-45, -128, 1.3], [-34, -122, 1.4],
  [-72, -112, 1.3], [-56, -115, 1.5], [-44, -112, 1.35], [-30, -110, 1.25],
  [-66, -100, 1.4], [-50, -98, 1.35], [-36, -98, 1.3], [-22, -104, 1.35],
  [-78, -118, 1.45], [-24, -120, 1.3], [-48, -106, 1.45], [-84, -104, 1.35],
  [-84, -128, 1.4], [-62, -136, 1.45], [-38, -136, 1.4], [-74, -132, 1.38],
  [-52, -132, 1.42], [-28, -130, 1.35], [-60, -108, 1.48], [-38, -108, 1.35],
  [-76, -94, 1.35], [-62, -90, 1.3], [-40, -88, 1.35], [-24, -90, 1.3]
];
const pineInstances = [];
blackForestTrees.forEach(([x, z, s], idx) => {
  if (isSpotClear(x, z, 4.2) && !isInParkingZone(x, z, 2.0)) {
    pineInstances.push({ x, z, scale: s, rot: idx * 1.17 });
    cylColliders.push({ x, z, r: 0.72 * s, maxY: 12 });
  }
});

// 2. 依真實衛星圖：校園外圍「3 排濃密林牆」＋ 校內全區「真實高密度林木網格」（自動避開所有停車場與停車格！）
const tallTreeInstances = [];
const placedTreeCoords = [];

function isInSportsArea(x, z) {
  // 田徑場與看台範圍
  if (x >= -138 && x <= -76 && z >= 142 && z <= 226) return true;
  // 真實 14 棟溫室區範圍（圖書館正東側、農環／作物正南側）
  if (x >= 0 && x <= 73 && z >= 73 && z <= 125) return true;
  // 農藝系實驗地（游泳池館東側）
  if (x >= 94 && x <= 130 && z >= 146 && z <= 186) return true;
  // 雲平樓正前方廣場與忠明南路西出口開闊視野（依街景照：行道樹僅留在左側興大路 x <= -170！）
  if (x >= -168 && x <= -98 && z >= 104 && z <= 144) return true;
  // 忠明南路東西段引道
  if (z >= 126 && z <= 144 && (x <= -92 || x >= 130)) return true;
  // 所有 31 座真實球場
  for (const ct of CAMPUS_DATA.courts) {
    if (pointInPoly(x, z, ct.pts)) return true;
  }
  return false;
}

const goldenShowerInstances = [];
const banyanInstances = [];
const autumnMapleInstances = [];
const umbrellaAlmondInstances = [];

// 嚴格防穿牆守衛：確保任何樹木樹幹與樹冠都不會穿進 79 棟建築、東／南圍牆或獨立地標牆面！
function isTreeSafeFromWalls(x, z, bldgPad = 5.4, wallPad = 3.4) {
  if (!isSpotClear(x, z, bldgPad)) return false;
  // 避開東側圍牆 (x=224) 與南側圍牆 (z=224)
  if (z >= -154 && z <= 228 && Math.abs(x - 224) < wallPad) return false;
  if (x >= -178 && x <= 228 && Math.abs(z - 224) < wallPad) return false;
  // 避開中興奶茶、攀岩場、高台溜冰場、西側一門建築
  if (Math.hypot(x - (-72), z - 148) < 6.5) return false;
  if (Math.hypot(x - (-60.15), z - 215.2) < 7.0) return false;
  if (x >= -40 && x <= -17 && z >= 122 && z <= 140) return false;
  if (Math.hypot(x - (-171.0), z - (-53.5)) < 7.5) return false;
  if (Math.hypot(x - 123.5, z - 93.8) < 11.5) return false; // 留出 F-100 戰機展示區開闊廣場，絕不擋住飛機！
  if (Math.hypot(x - 91.8, z - 72.2) < 9.5) return false;   // 留出機械系館西北角 PL-1 介壽號（中興一號）展示區，絕不擋住飛機！
  if (x >= 198 && x <= 224 && z >= -10 && z <= 17) return false; // 避開東門三層樓立體機車停車場！
  return true;
}

function tryAddCampusTree(x, z, scale, minSpacing = 7.8) {
  if (!isTreeSafeFromWalls(x, z, 5.4, 3.6)) return false;
  if (!isClearOfRoads(x, z, 2.5)) return false;
  if (isInParkingZone(x, z, 2.4)) return false;
  if (isInSportsArea(x, z)) return false;
  // 留出校門口、拱橋與玩家出生點附近開闊空間
  if (x > -26 && x < 6 && z < -134) return false;
  if (Math.hypot(x - (-16), z - 26) < 7.5) return false; // 避開巨型白鵝雕塑
  if (spawnClearZones.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 7.0)) return false;
  if (placedTreeCoords.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < minSpacing)) return false;

  placedTreeCoords.push([x, z]);
  const idx = placedTreeCoords.length;
  const rot = idx * 1.618;
  // 依中興大學真實生態分區混種 6 大喬木（黑森林松樹＋楓香、湖畔老榕＋阿勃勒、校內小葉欖仁＋樟樹！）
  if (x < -18 && z < -68) {
    // 黑森林區：高聳南洋杉／松樹為主，混點冬季楓香／落羽松
    if (idx % 4 === 0) autumnMapleInstances.push({ x, z, scale: scale * 1.05, rot });
    else pineInstances.push({ x, z, scale: scale * 1.12, rot });
  } else if (Math.hypot(x - (-48.6), z - 27.9) < 58) {
    // 中興湖周邊：氣根老榕樹、阿勃勒、冬季落羽松與樟樹交錯
    const m = idx % 4;
    if (m === 0) banyanInstances.push({ x, z, scale: scale * 0.96, rot });
    else if (m === 1) goldenShowerInstances.push({ x, z, scale: scale * 1.04, rot });
    else if (m === 2) autumnMapleInstances.push({ x, z, scale: scale * 1.02, rot });
    else tallTreeInstances.push({ x, z, scale: scale * 0.96, rot });
  } else {
    // 校內其餘各院區：小葉欖仁、樟樹、阿勃勒、楓香、老榕樹自然混種
    const m = idx % 6;
    if (m === 0) umbrellaAlmondInstances.push({ x, z, scale: scale * 1.05, rot });
    else if (m === 1) goldenShowerInstances.push({ x, z, scale: scale * 1.02, rot });
    else if (m === 2) banyanInstances.push({ x, z, scale: scale * 0.92, rot });
    else if (m === 3) autumnMapleInstances.push({ x, z, scale: scale * 1.04, rot });
    else if (m === 4 && z < 40) pineInstances.push({ x, z, scale: scale * 1.08, rot });
    else tallTreeInstances.push({ x, z, scale: scale * 0.96, rot });
  }
  cylColliders.push({ x, z, r: 0.72 * scale, maxY: 14 });
  return true;
}

// (A2) 校外「北側興大路兩旁」、「西側興大路兩旁」高大濃密林蔭（使用 isClearOfBuildingsOnly，絕不被校內 BOUNDS 邊界裁切！）
function addOuterAvenueTree(x, z, scale, mode = 'xingda', minDist = 5.4) {
  if (!isClearOfBuildingsOnly(x, z, 4.5)) return;
  if (z >= -154 && z <= 228 && Math.abs(x - 224) < 2.8) return; // 避開東側圍牆
  if (x >= -178 && x <= 228 && Math.abs(z - 224) < 2.8) return; // 避開南側圍牆
  // 嚴格避開四線道快車道柏油面（但不被 OSM 人行道／自行車道 w=2.2 誤擋！）
  if (z > -181.8 && z < -166.2 && x > -202 && x < 248) return;  // 北側興大路快車道
  if (x > -199.8 && x < -184.2 && z > -182 && z < 248) return;  // 西側興大路快車道
  if (x > 229.8  && x < 247.2  && z > -182 && z < 252) return;  // 東側國光路快車道
  if (Math.hypot(x - 217.5, z - (-142.5)) < 7.5) return false; // 留出興大路×國光路西南角「NCHU」白色立體字標廣場視野！
  // 避開西北角圓弧興大路快車道（圓心 -138, -120，半徑 45.5m..62.5m）
  if (x < -138 && z < -120) {
    const dNW = Math.hypot(x - (-138), z - (-120));
    if (dNW > 45.0 && dNW < 63.0) return false;
  }
  if (x >= 112 && x <= 156 && z >= -168.8 && z <= -152.5) return false; // 避開公有機車停車場西半內縮區！
  if (x >= 156 && x <= 207 && z >= -166.2 && z <= -162.0) return false; // 避開百公尺路邊單排機車格！
  if (x >= -138 && x <= 208 && z >= -159.3 && z <= -156.3) return false; // 留出北側自行車道／林蔭步道中央淨空，讓路樹立於步道兩側！
  if (z > -200.8 && z < -189.2 && x > -110 && x < 42) return;   // 避開北側綠川溪流水面（天橋 x≈45 處即北轉！）
  if (z > -210.0 && z < -197.5 && x > -174 && x <= -110) return; // 避開西北角綠川溪流水面
  if (x > -133.0 && x < -119.0 && z < -180.0 && z > -229.0) return; // 避開西北角頂橋與引道車道
  if (x > -154.0 && x < -130.5 && z > -197.5 && z < -182.2) return; // 避開頂橋福德宮與廟埕廣場
  if (x > 52 && x < 96 && z > -166 && z < -151) return;          // 避開惠蓀堂東北側 45° 天橋南端大圓弧迴旋坡道與階梯
  if (x > 32 && x < 70 && z > -196 && z < -162) {
    // 避開 45° 斜跨主橋正下方樹冠穿橋！
    const diagDist = Math.abs((x - 52.0) - (z - (-179.0))) * 0.707;
    if (diagDist < 4.2) return;
  }
  if (mode !== 'east') {
    for (const road of CAMPUS_DATA.roads) {
      if (road.w < 3.5) continue; // 僅避開汽車車道，允許種在林蔭人行道／自行車道兩側！
      const hw = road.w * 0.5 + 1.1;
      const pts = road.pts;
      for (let i = 0; i < pts.length - 1; i++) {
        const [cx, cz] = closestPointOnSegment(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (Math.hypot(x - cx, z - cz) < hw) return;
      }
    }
  }
  if (placedTreeCoords.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < minDist)) return;
  placedTreeCoords.push([x, z]);
  const idx = placedTreeCoords.length;
  const rot = idx * 1.618;
  if (mode === 'east') {
    // 東側國光路人行道採用較修長的小葉欖仁，絕不穿進東側圍牆！
    umbrellaAlmondInstances.push({ x, z, scale: scale * 0.98, rot });
  } else if (mode === 'xingda_tall') {
    // 校園外北側＆西側興大路路樹：拉高至真實 4–6 樓高（約 14m～21m 高聳林蔭，修長樹幹＋茂密高冠！）
    const m = idx % 5;
    if (m === 0 || m === 2) tallTreeInstances.push({ x, z, scale: scale * 0.96, scaleY: scale * 1.18, rot });
    else if (m === 1) banyanInstances.push({ x, z, scale: scale * 1.12, scaleY: scale * 1.72, rot });
    else if (m === 3) umbrellaAlmondInstances.push({ x, z, scale: scale * 1.10, scaleY: scale * 1.66, rot });
    else goldenShowerInstances.push({ x, z, scale: scale * 1.08, scaleY: scale * 1.74, rot });
  } else {
    // 一般外側道路行道樹
    const m = idx % 4;
    if (m === 0) goldenShowerInstances.push({ x, z, scale: scale * 1.10, rot });
    else if (m === 1) umbrellaAlmondInstances.push({ x, z, scale: scale * 1.12, rot });
    else if (m === 2) tallTreeInstances.push({ x, z, scale: scale * 1.08, rot });
    else banyanInstances.push({ x, z, scale: scale * 1.02, rot });
  }
  cylColliders.push({ x, z, r: 0.65, maxY: 16 });
}
// 北側興大路東北角段「北側慢車道大喬木分隔島」（z=-182.8, x∈[139, 214]，平行對齊北側興大路，種滿 4–6 層樓高大喬木！）
for (let x = 139; x <= 214; x += 6.0) {
  addOuterAvenueTree(x, -182.8, 1.38 + (Math.abs(Math.round(x)) % 3) * 0.10, 'xingda_tall', 4.6);
}
// 北側興大路兩旁＋北側綠川／永東街園道「大量高大行道樹」（對齊校門口與學府路軸線 x=-7.6，避開 x∈[-21, 6]！）
for (let x = -196; x <= 228; x += 6.5) {
  if (x >= -21 && x <= 6) continue; // 避開校門口與學府路車道
  // 興大路南側（緊鄰自行車道 z=-157.8 的南北雙排高大林蔭：北排 z=-161.2、南排 z=-154.2，讓自行車道穿梭在兩排樹之間！）
  if (x >= -138 && x <= 212) {
    addOuterAvenueTree(x, -161.2, 1.32 + (Math.abs(Math.round(x)) % 3) * 0.10, 'xingda_tall', 5.2);
    addOuterAvenueTree(x + 3.2, -154.2, 1.28 + (Math.abs(Math.round(x + 1)) % 3) * 0.09, 'xingda_tall', 5.4);
  }
  // 興大路北側（沿綠川南岸、北岸至永東街的濃密高大樹牆！）
  addOuterAvenueTree(x + 1.5, -184.5, 1.36 + (Math.abs(Math.round(x + 1)) % 3) * 0.10, 'xingda_tall', 5.2);
  addOuterAvenueTree(x + 4.5, -192.5, 1.38 + (Math.abs(Math.round(x + 2)) % 3) * 0.10, 'xingda_tall', 5.4);
  if ((Math.abs(Math.round(x)) % 13) < 7) {
    addOuterAvenueTree(x + 2.0, -201.0, 1.34 + (Math.abs(Math.round(x)) % 3) * 0.09, 'xingda_tall', 5.6);
  }
}
// 西北轉彎段（興大路繞經頂橋福德宮、江川公園與人文大樓西北側的高大濃密弧形林蔭！）
for (let a = 0; a <= 10; a++) {
  const ang = (a / 10) * (Math.PI * 0.5);
  const rIn = 26, rOut = 44;
  const cx = -156, cz = -138;
  addOuterAvenueTree(cx - Math.cos(ang) * rIn,  cz - Math.sin(ang) * rIn,  1.32, 'xingda_tall', 5.2);
  addOuterAvenueTree(cx - Math.cos(ang) * rOut, cz - Math.sin(ang) * rOut, 1.38, 'xingda_tall', 5.2);
}
// 北側學府路兩旁行道樹（x=-18.0 與 x=2.8，精準對齊學府路中心 x=-7.6！）
for (let z = -190; z >= -252; z -= 8.5) {
  addOuterAvenueTree(-18.0, z, 1.24 + (Math.abs(Math.round(z)) % 3) * 0.08, 'xingda_tall', 5.4);
  addOuterAvenueTree(  2.8, z - 3, 1.24 + (Math.abs(Math.round(z + 1)) % 3) * 0.08, 'xingda_tall', 5.4);
}
// 西側興大路兩旁＋綠川興大園道雙岸「大量高大行道樹」（東側雙排 x=-182.0 & -174.5、西側綠川東岸 x=-202.0 & 綠川西岸永南街雙排 x=-212.5 & -221.0）
for (let z = -172; z <= 216; z += 6.5) {
  if (Math.abs(z - (-65.5)) < 13.5 || Math.abs(z - 68) < 10 || Math.abs(z - 135) < 13) continue;
  // 興大路東側（緊鄰馬路東緣與磚道外側的高大行道樹，避開西門廣場／摩斯／意象牆／YouBike 站與雲平樓西南角廣場視野）
  if (z <= 122 && (z < -83 || z > -42)) {
    addOuterAvenueTree(-182.0, z, 1.32 + (Math.abs(Math.round(z)) % 3) * 0.10, 'xingda_tall', 5.2);
    if (z <= 60 || (z >= 78 && z <= 100)) {
      addOuterAvenueTree(-174.5, z + 3.2, 1.26 + (Math.abs(Math.round(z + 1)) % 3) * 0.09, 'xingda_tall', 5.4);
    }
  }
  // 興大路西側（綠川興大園道東岸、西岸永南街連續高大林蔭隧道！）
  addOuterAvenueTree(-202.0, z + 1.5, 1.36 + (Math.abs(Math.round(z + 2)) % 3) * 0.10, 'xingda_tall', 5.2);
  addOuterAvenueTree(-212.5, z + 4.0, 1.38 + (Math.abs(Math.round(z + 1)) % 3) * 0.10, 'xingda_tall', 5.4);
  if ((Math.abs(Math.round(z)) % 13) < 7) {
    addOuterAvenueTree(-221.0, z + 2.0, 1.32 + (Math.abs(Math.round(z)) % 3) * 0.09, 'xingda_tall', 5.6);
  }
}
// 東側國光路（台3線）兩旁行道樹：西側圍牆外人行道靠馬路樹穴（x=228.2）＋ 東側對向人行道整排行道樹（x=249.5）
for (let ez = -137; ez <= 214; ez += 18) {
  if ([-132, -12, 112, 135].some(gz => Math.abs(ez - gz) < 10)) continue;
  addOuterAvenueTree(228.2, ez, 1.05 + (Math.abs(ez) % 3) * 0.07, 'east');
}
for (let ez = -156; ez <= 220; ez += 11) {
  if (Math.abs(ez - (-64)) < 12 || Math.abs(ez - 135) < 14) continue;
  addOuterAvenueTree(249.5, ez, 1.14 + (Math.abs(ez) % 3) * 0.08, 'east');
}
// 東側南門路兩旁行道樹（z=-54.5 與 z=-73.5）
for (let nx = 252; nx <= 316; nx += 11) {
  addOuterAvenueTree(nx, -54.5, 1.10 + (Math.abs(nx) % 3) * 0.07, 'east');
  addOuterAvenueTree(nx + 4, -73.5, 1.10 + (Math.abs(nx + 1) % 3) * 0.07, 'east');
}
// 南側忠明南路（台63線）兩旁＋球場南側整排濃密綠帶行道樹（依衛星空照圖還原！）
for (let sx = -104; sx <= 130; sx += 8) {
  if (Math.abs(sx - (-6)) < 10) continue; // 避開中興路南北通道
  addOuterAvenueTree(sx, 143.5, 1.18 + (Math.abs(sx) % 3) * 0.08, 'xingda');
}
for (let sx = 140; sx <= 218; sx += 10) {
  addOuterAvenueTree(sx, 123.5, 1.12 + (Math.abs(sx) % 3) * 0.07, 'xingda');
  addOuterAvenueTree(sx + 3, 146.5, 1.15 + (Math.abs(sx + 1) % 3) * 0.08, 'xingda');
}
for (let sx = -214; sx <= -116; sx += 10) {
  if (Math.abs(sx - (-192)) < 14) continue; // 避開興大路路口
  addOuterAvenueTree(sx, 146.5, 1.16 + (Math.abs(sx) % 3) * 0.08, 'xingda');
}

// (A) 外圍 3 排濃密高大森林邊界（北/西 興大路、東 國光路內緣 x=220、南 旱溪水岸邊界）
for (let x = -174; x <= 220; x += 9) {
  tryAddCampusTree(x + ((x * 5) % 3), -151 + ((x * 7) % 4), 1.15 + (Math.abs(x) % 3) * 0.12, 6.2);
  tryAddCampusTree(x + 4, -142 + ((x * 3) % 4), 1.05 + (Math.abs(x) % 4) * 0.1, 6.4);
  tryAddCampusTree(x + 2, -133 + ((x * 5) % 3), 0.98 + (Math.abs(x) % 3) * 0.1, 6.8);

  tryAddCampusTree(x + ((x * 3) % 3), 220 - ((x * 5) % 4), 1.18 + (Math.abs(x) % 3) * 0.12, 6.2);
  tryAddCampusTree(x + 4, 212 - ((x * 7) % 4), 1.06 + (Math.abs(x) % 4) * 0.1, 6.4);
}
for (let z = -146; z <= 220; z += 9) {
  tryAddCampusTree(-173 + ((z * 5) % 4), z + ((z * 3) % 3), 1.18 + (Math.abs(z) % 3) * 0.12, 6.2);
  tryAddCampusTree(-164 + ((z * 3) % 4), z + 4, 1.06 + (Math.abs(z) % 4) * 0.1, 6.4);
  tryAddCampusTree(-155 + ((z * 7) % 3), z + 2, 0.98 + (Math.abs(z) % 3) * 0.1, 6.8);

  tryAddCampusTree(220 - ((z * 5) % 4), z + ((z * 3) % 3), 1.18 + (Math.abs(z) % 3) * 0.12, 6.2);
  tryAddCampusTree(212 - ((z * 3) % 4), z + 4, 1.06 + (Math.abs(z) % 4) * 0.1, 6.4);
}

// (B) 校內全區真實綠帶與建物間林木（涵蓋至東側椰林路與國光路沿線！）
for (let gx = -152; gx <= 216; gx += 12) {
  for (let gz = -132; gz <= 136; gz += 12) {
    const hash = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453);
    const frac = hash - Math.floor(hash);
    if (frac > 0.68) continue;
    const jx = gx + (frac - 0.34) * 8.5;
    const jz = gz + (((hash * 7) % 1) - 0.5) * 8.5;
    const sc = 0.92 + ((hash * 13) % 1) * 0.42;
    tryAddCampusTree(jx, jz, sc, 8.2);
  }
}

// 東側界線正義街／南門路58巷＋祥興路＋忠明南路東段行道樹
for (let z = -156; z <= 216; z += 13) {
  if (Math.abs(z - (-64)) < 12 || Math.abs(z - 135) < 14) continue;
  addOuterAvenueTree(333.5, z, 1.12 + (Math.abs(z) % 3) * 0.08, 'east');
}
for (let sx = 254; sx <= 332; sx += 11) {
  addOuterAvenueTree(sx, 124.5, 1.10, 'xingda');
  addOuterAvenueTree(sx + 4, 145.5, 1.12, 'xingda');
  addOuterAvenueTree(sx + 2, 232.0, 1.15, 'xingda');
}
// (C) 依南方空照圖校正：沿舊旱溪／康橋水岸彎曲河道「南北兩岸濃密水岸林帶」＋ 忠明南路綠帶林蔭！
function addRiparianTree(x, z, scale) {
  if (Math.hypot(x - (-76), z - 284) < 13) return; // 留出興大康橋視野
  if (x >= -86 && x <= -62 && z >= 218 && z <= 278) return; // 留出田徑場通往康橋拼花廣場的車道與步道
  if (x >= -178 && x <= 228 && Math.abs(z - 224) < 4.2) return; // 避開南側圍牆 z=224，絕不穿牆！
  if (placedTreeCoords.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 6.5)) return;
  placedTreeCoords.push([x, z]);
  const idx = placedTreeCoords.length;
  const rot = idx * 1.618;
  const m = idx % 4;
  if (m === 0) autumnMapleInstances.push({ x, z, scale: scale * 1.05, rot });
  else if (m === 1) banyanInstances.push({ x, z, scale: scale * 0.94, rot });
  else if (m === 2) umbrellaAlmondInstances.push({ x, z, scale: scale * 1.02, rot });
  else tallTreeInstances.push({ x, z, scale, rot });
}
for (let rx = -172; rx <= 268; rx += 9) {
  const nz = getRiverNorthZ(rx);
  // 北岸河堤濃密林帶（填滿南側圍牆 z=224 與彎曲溪流北岸之間！）
  for (let dz = nz - 9; dz >= 228; dz -= 10) {
    addRiparianTree(rx + ((rx * 3) % 4), dz + ((dz * 5) % 3), 1.08 + (Math.abs(rx + dz) % 3) * 0.12);
  }
  // 南岸康橋水岸公園樹群
  addRiparianTree(rx + 3, nz + 20 + ((rx * 5) % 5), 1.15 + (Math.abs(rx) % 3) * 0.12);
  addRiparianTree(rx - 2, nz + 33 + ((rx * 3) % 6), 1.22 + (Math.abs(rx) % 4) * 0.10);
}
// 忠明南路／蘭花巷南側（田徑場與籃球場北邊）濃密林帶（還原空照圖翠綠樹牆）
for (let tx = -132; tx <= 74; tx += 9) {
  tryAddCampusTree(tx, 138 + ((tx * 3) % 4), 1.12, 6.2);
}

// 馬路兩側人行道行道樹（嚴格檢查距建築 >= 5.2m、距圍牆 >= 3.2m，主力種修長小葉欖仁與阿勃勒，絕不穿牆！）
if (Array.isArray(window.__medianTreeSpots)) {
  window.__medianTreeSpots.forEach(([mx, mz], idx) => {
    if (!isTreeSafeFromWalls(mx, mz, 5.2, 3.2) || !isClearOfRoads(mx, mz, 1.8) || isInLakeWater(mx, mz)) return;
    if (placedTreeCoords.some(([tx, tz]) => Math.hypot(mx - tx, mz - tz) < 6.2)) return;
    placedTreeCoords.push([mx, mz]);
    const sc = 0.92 + (idx % 3) * 0.08;
    if (idx % 3 === 0) goldenShowerInstances.push({ x: mx, z: mz, scale: sc, rot: idx * 2.1 });
    else umbrellaAlmondInstances.push({ x: mx, z: mz, scale: sc * 1.04, rot: idx * 2.1 });
    cylColliders.push({ x: mx, z: mz, r: 0.52, maxY: 11 });
  });
}

spawnInstancedGLB('./models/hero_pine.glb?v=hq_botanical', pineInstances);
spawnInstancedGLB('./models/tall_canopy_tree.glb?v=hq_botanical', tallTreeInstances);
spawnInstancedGLB('./models/golden_shower_tree.glb?v=hq_botanical', goldenShowerInstances);
spawnInstancedGLB('./models/banyan_tree.glb?v=hq_botanical', banyanInstances);
spawnInstancedGLB('./models/autumn_maple_tree.glb?v=hq_botanical', autumnMapleInstances);
spawnInstancedGLB('./models/umbrella_almond_tree.glb?v=hq_botanical', umbrellaAlmondInstances);

// 椰林大道＆椰林路＆籃球場東側大王椰子樹（依 21 分鐘實景慢跑影片擴充高聳整齊椰林列，並嚴格避開道路與建築！）
const royalPalmSpots = [
  // 正門主軸椰林大道
  [-15, -132], [-5, -132], [-15, -118], [-5, -118], [-15, -104], [-5, -104],
  [-15, -90], [-5, -90], [-15, -76], [-5, -76], [-15, -62], [-5, -62],
  [-15, -48], [-5, -48], [-15, -34], [-5, -34],
  // 椰林路（圓廳／綜合教學大樓／食品科學大樓沿線雙排大王椰子，Sheet 1 row 4 & Sheet 2 row 1）
  [41, -110], [41, -98], [41, -86], [41, -74], [41, -50], [41, -38], [41, -26],
  [52, -110], [52, -98], [52, -86], [52, -74], [52, -50], [52, -38], [52, -26],
  [84, -124], [84, -112], [118, -116],
  // 籃球場東側直通游泳池的大王椰子列（Sheet 1 row 1 col 3 & Sheet 2 row 4 col 2）
  [-6, 154], [-6, 164], [-6, 174], [-6, 184], [-6, 194], [-6, 204]
].filter(([x, z]) => isSpotClear(x, z, 3.6) && isClearOfRoads(x, z, 2.2));

loadBlenderModel('./models/royal_palm.glb?v=hq_botanical', (palmTemplate) => {
  royalPalmSpots.forEach(([x, z], idx) => {
    const p = palmTemplate.clone(true);
    p.position.set(x, 0, z);
    p.rotation.y = idx * 0.9;
    p.scale.setScalar(0.95 + (idx % 3) * 0.08);
    worldGroup.add(p);
    cylColliders.push({ x, z, r: 0.55, maxY: 11 });
  });
  // 北側興大路東北角段大王椰子列（完全平行於北側興大路，絕不斜切車道！）：
  // 1) 第一排中央分隔島椰子樹：僅在仁德街路口以東 (x∈[138, 215], z=-174.0)
  for (let px = 138; px <= 215; px += 6.2) {
    const p = palmTemplate.clone(true);
    p.position.set(px, 0.24, -174.0);
    p.rotation.y = px * 0.7;
    p.scale.setScalar(0.98 + (Math.abs(Math.round(px)) % 3) * 0.07);
    worldGroup.add(p);
    cylColliders.push({ x: px, z: -174.0, r: 0.55, maxY: 13 });
  }
  // 2) 第二排停車場外側椰子樹：僅在仁德街路口附近 (x∈[115, 127] 與 [138, 155], z=-166.8)
  for (let px = 115; px <= 155; px += 6.2) {
    if (Math.abs(px - 132.5) < 4.5) continue;
    const p = palmTemplate.clone(true);
    p.position.set(px, 0.24, -166.8);
    p.rotation.y = px * 0.7 + 1.3;
    p.scale.setScalar(0.98 + (Math.abs(Math.round(px + 1)) % 3) * 0.07);
    worldGroup.add(p);
    cylColliders.push({ x: px, z: -166.8, r: 0.55, maxY: 13 });
  }
  // 3) 惠蓀堂北側興大路南緣（天橋西側 x∈[22, 56], z=-164.8）：街景照中經典的一排 6 棵高聳大王椰子！
  for (let px = 22; px <= 56; px += 6.5) {
    const p = palmTemplate.clone(true);
    p.position.set(px, 0.0, -164.8);
    p.rotation.y = px * 0.8;
    p.scale.setScalar(1.06 + (Math.abs(Math.round(px)) % 3) * 0.06);
    worldGroup.add(p);
    cylColliders.push({ x: px, z: -164.8, r: 0.55, maxY: 13 });
  }
});

// 10 座戰術雪堡掩體（全部避開建築、道路、分隔島與湖水！）
[
  [-52, -22, 0], [-14, 14, 0.6], [-48, 56, 0], [-76, 30, Math.PI / 2],
  [26, -86, 0.2], [-44, -84, -0.15], [52, -2, Math.PI / 2],
  [78, -44, 0.3], [-96, -54, 0.4], [14, 52, -0.2]
].forEach(([x, z, r]) => addSnowFort(x, z, r));

// 8 處校園補雪補給站（全部位於開闊草坪／廣場，不擋車道！）
[
  [-50, -18], [-16, 34], [20, -96], [-75, -108],
  [-72, 72], [62, 22], [-108, -40], [78, -104]
].forEach(([x, z]) => addSupplyPile(x, z));

// 可愛雪人點綴
[
  [-44, -36, '#ef4444'], [-12, 20, '#2563eb'], [38, -92, '#f97316'],
  [-78, 64, '#10b981'], [54, -22, '#eab308']
].forEach(([x, z, c]) => addSnowman(x, z, c));

// 空中緩緩飄落的立體雪花（以玩家為中心循環，覆蓋整個大地圖！）
const SNOW_COUNT = 700;
const snowGeo = new THREE.BufferGeometry();
const snowPositions = new Float32Array(SNOW_COUNT * 3);
for (let i = 0; i < SNOW_COUNT; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 140;
  snowPositions[i * 3 + 1] = Math.random() * 44;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snowPoints = new THREE.Points(snowGeo, new THREE.PointsMaterial({
  color: '#ffffff', size: 0.35, transparent: true, opacity: 0.84, depthWrite: false
}));
scene.add(snowPoints);

// =========================================================================
// 7. Blender 4.2 關節冬季學生角色模型 ＋ 第一人稱動態雙手
// =========================================================================
const fighterTemplates = { blue: null, orange: null };

function attachBlenderFighterRig(container, template) {
  const rig = template.clone(true);
  container.clear();
  container.add(rig);
  container.userData.rig = {
    torso: rig.getObjectByName('Torso'),
    head: rig.getObjectByName('Head'),
    leftArm: rig.getObjectByName('LeftArm'),
    rightArm: rig.getObjectByName('RightArm'),
    leftLeg: rig.getObjectByName('LeftLeg'),
    rightLeg: rig.getObjectByName('RightLeg'),
    scarfTail: rig.getObjectByName('ScarfTail'),
    heldBall: rig.getObjectByName('HeldSnowball')
  };
}

function createFighterMesh(team) {
  const grp = new THREE.Group();
  grp.userData = { team, rig: null };
  if (fighterTemplates[team]) {
    attachBlenderFighterRig(grp, fighterTemplates[team]);
  }
  return grp;
}

// 載入紫隊（皇家紫 #7c3aed）與紅隊（莓果紅 #e11d48）Blender 學生角色 GLB，完全不與地圖四色建築／地標衝突！
function recolorFighterTemplate(tpl, coatHex, hatHex) {
  tpl.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mat = obj.material.clone();
    const nm = (mat.name || '').toLowerCase();
    if (nm.includes('coat') || nm.includes('jacket') || nm.includes('sleeve') || nm.includes('glove')) {
      mat.color.set(coatHex);
    } else if (nm.includes('hat') || nm.includes('beanie') || nm.includes('scarf')) {
      mat.color.set(hatHex);
    }
    obj.material = mat;
  });
}
loadBlenderModel('./models/fighter_blue.glb', (tpl) => {
  recolorFighterTemplate(tpl, '#7c3aed', '#4c1d95');
  fighterTemplates.blue = tpl;
  fighters.forEach(f => { if (f.team === 'blue') attachBlenderFighterRig(f.mesh, tpl); });
});
loadBlenderModel('./models/fighter_orange.glb', (tpl) => {
  recolorFighterTemplate(tpl, '#e11d48', '#881337');
  fighterTemplates.orange = tpl;
  fighters.forEach(f => { if (f.team === 'orange') attachBlenderFighterRig(f.mesh, tpl); });
});

// 關節驅動全身角色動畫（跑步擺臂、呼吸、圍巾飄動、蓄力／丟雪球揮臂、滑鏟、跳躍、受擊僵直）
function animateFighterRig(f, dt, now, moveSpeed = 0) {
  const rig = f.mesh.userData.rig;
  if (!rig) return;

  f.animPhase = (f.animPhase || 0) + dt * (moveSpeed > 0.3 ? (3.2 + moveSpeed * 0.78) : 2.1);
  if (f.throwAnim > 0) f.throwAnim = Math.max(0, f.throwAnim - dt * 2.9);
  if (f.flinchTimer > 0) f.flinchTimer = Math.max(0, f.flinchTimer - dt * 3.8);

  const moving = moveSpeed > 0.4;
  const stride = moving ? Math.min(1, moveSpeed / 10) : 0;
  const s = Math.sin(f.animPhase);
  const c = Math.cos(f.animPhase);

  // 1. 滑鏟 / 跳躍 / 奔跑軀幹姿態
  if (rig.torso) {
    if (f.slideTimer > 0) {
      rig.torso.rotation.x = -0.58;
      rig.torso.position.y = 0.52;
    } else if (f.isCrouching) {
      rig.torso.rotation.x = 0.28 + stride * 0.12;
      rig.torso.position.y = 0.56 + (moving ? Math.abs(c) * 0.03 : 0);
    } else if (!f.onGround && f.isPlayer) {
      rig.torso.rotation.x = 0.16;
      rig.torso.position.y = 0.88;
    } else {
      const lean = stride * 0.18 + (f.flinchTimer > 0 ? -Math.sin(f.flinchTimer * Math.PI) * 0.35 : 0);
      rig.torso.rotation.x = lean;
      rig.torso.position.y = 0.82 + (moving ? Math.abs(c) * 0.055 * stride : Math.sin(now * 0.003 + f.pos.x) * 0.018);
    }
    // 丟雪球時軀幹轉體發力
    rig.torso.rotation.y = f.throwAnim > 0 ? Math.sin(f.throwAnim * Math.PI) * 0.42 : 0;
  }

  // 2. 雙腿步態／滑鏟／跳躍
  if (rig.leftLeg && rig.rightLeg) {
    if (f.slideTimer > 0) {
      rig.leftLeg.rotation.x = -1.15;
      rig.rightLeg.rotation.x = -0.75;
    } else if (f.isCrouching) {
      rig.leftLeg.rotation.x = -0.55 + s * 0.42 * stride;
      rig.rightLeg.rotation.x = 0.35 - s * 0.42 * stride;
    } else if (!f.onGround && f.isPlayer) {
      rig.leftLeg.rotation.x = 0.45;
      rig.rightLeg.rotation.x = -0.35;
    } else {
      rig.leftLeg.rotation.x = s * 0.72 * stride;
      rig.rightLeg.rotation.x = -s * 0.72 * stride;
    }
  }

  // 3. 左臂平衡擺動（丟雪球時微往後拉平衡，與第一人稱同步）
  if (rig.leftArm) {
    const tThrow = f.throwAnim > 0 ? (1 - f.throwAnim) : 0;
    const leftThrowOff = f.throwAnim > 0 ? Math.sin(tThrow * Math.PI) * 0.45 : 0;
    rig.leftArm.rotation.x = f.slideTimer > 0 ? -0.9 : (-s * 0.65 * stride + leftThrowOff);
    rig.leftArm.rotation.z = moving ? -0.14 : -0.06;
  }

  // 4. 右臂：統一三段式「高舉過肩甩丟」雪球動畫（與第一人稱 100% 同步！）＞ 蓄力舉臂 ＞ 奔跑擺臂
  if (rig.rightArm) {
    if (f.throwAnim > 0) {
      const t = 1 - f.throwAnim;
      if (t < 0.25) {
        rig.rightArm.rotation.x = -1.95 * (t / 0.25);
      } else if (t < 0.65) {
        rig.rightArm.rotation.x = -1.95 + 2.85 * ((t - 0.25) / 0.40);
      } else {
        rig.rightArm.rotation.x = 0.90 * (1 - (t - 0.65) / 0.35);
      }
      rig.rightArm.rotation.z = 0.22;
    } else if (f.isPlayer && isCharging) {
      rig.rightArm.rotation.x = -1.35 - chargeVal * 0.60;
      rig.rightArm.rotation.z = 0.26;
    } else {
      rig.rightArm.rotation.x = s * 0.65 * stride - 0.22;
      rig.rightArm.rotation.z = 0.12;
    }
  }

  // 5. 圍巾尾端隨風與奔跑速度飄動
  if (rig.scarfTail) {
    rig.scarfTail.rotation.x = stride * 0.55 + Math.sin(now * 0.008 + f.pos.z) * (0.14 + stride * 0.18);
    rig.scarfTail.rotation.z = Math.cos(now * 0.006 + f.pos.x) * (0.10 + stride * 0.14);
  }

  // 6. 頭部微擺與受擊搖頭
  if (rig.head) {
    rig.head.rotation.y = f.flinchTimer > 0 ? Math.sin(f.flinchTimer * 18) * 0.25 : Math.sin(now * 0.0018 + f.pos.x) * 0.08;
  }

  // 7. 手中雪球顯示（出手瞬間 t ∈ [0.28, 0.82] 隱藏，收回手時自動補出下一顆，與第一人稱同步！）
  if (rig.heldBall) {
    const t = f.throwAnim > 0 ? (1 - f.throwAnim) : 0;
    rig.heldBall.visible = !(f.throwAnim > 0 && t >= 0.28 && t < 0.82);
  }
}

// 升級第一人稱動態雙手（左／右皇家紫保暖手套＋羽絨袖口＋毛邊＋發光蓄力雪球）
const fpHands = new THREE.Group();
const fpCoatMat = new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.65 });
const fpMittenMat = new THREE.MeshStandardMaterial({ color: '#4c1d95', roughness: 0.78 });
const fpFurMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.92 });

const fpLeftGrp = new THREE.Group();
const fpLSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.30, 12), fpCoatMat);
fpLSleeve.rotation.x = Math.PI * 0.42; fpLSleeve.position.set(0, -0.05, 0.12);
const fpLFur = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 8, 12), fpFurMat);
fpLFur.position.set(0, -0.01, 0.0);
const fpLHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), fpMittenMat);
fpLHand.scale.set(0.95, 0.85, 1.15); fpLHand.position.set(0, 0, -0.07);
fpLeftGrp.add(fpLSleeve, fpLFur, fpLHand);
fpLeftGrp.position.set(-0.38, -0.34, -0.52);

const fpRightGrp = new THREE.Group();
const fpRSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.30, 12), fpCoatMat);
fpRSleeve.rotation.x = Math.PI * 0.42; fpRSleeve.position.set(0, -0.05, 0.12);
const fpRFur = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 8, 12), fpFurMat);
fpRFur.position.set(0, -0.01, 0.0);
const fpRHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), fpMittenMat);
fpRHand.scale.set(0.95, 0.85, 1.15); fpRHand.position.set(0, 0, -0.07);
const fpBallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, emissive: '#38bdf8', emissiveIntensity: 0.0 });
const fpBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), fpBallMat);
fpBall.position.set(-0.02, 0.09, -0.14);
fpRightGrp.add(fpRSleeve, fpRFur, fpRHand, fpBall);
fpRightGrp.position.set(0.38, -0.32, -0.54);

fpHands.add(fpLeftGrp, fpRightGrp);
camera.add(fpHands);

const predDots = [];
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }));
  m.visible = false;
  scene.add(m);
  predDots.push(m);
}

// 蓄力拋物線預瞄線（淡淡雪白拋物線＋地面／牆面落點光環，長按蓄力或右鍵瞄準時顯示！）
const AIM_ARC_STEPS = 28;
const aimArcPosArr = new Float32Array(AIM_ARC_STEPS * 3);
const aimArcGeo = new THREE.BufferGeometry();
aimArcGeo.setAttribute('position', new THREE.BufferAttribute(aimArcPosArr, 3));
const aimArcMat = new THREE.LineBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.52, depthWrite: false });
const aimArcLine = new THREE.Line(aimArcGeo, aimArcMat);
aimArcLine.frustumCulled = false;
aimArcLine.visible = false;
scene.add(aimArcLine);

const aimRingGrp = new THREE.Group();
const aimRingOuter = new THREE.Mesh(
  new THREE.RingGeometry(0.46, 0.72, 24),
  new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.70, side: THREE.DoubleSide, depthWrite: false })
);
aimRingOuter.rotation.x = -Math.PI / 2;
const aimRingDot = new THREE.Mesh(
  new THREE.CircleGeometry(0.18, 16),
  new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
);
aimRingDot.rotation.x = -Math.PI / 2;
aimRingGrp.add(aimRingOuter, aimRingDot);
aimRingGrp.visible = false;
scene.add(aimRingGrp);

// 溫暖回溫據點（接近中興奶茶／實習商店／摩斯漢堡／萊爾富／7-11／全家／圓廳，可持續取暖回溫！）
const WARMTH_SHOPS = [
  { name: '中興奶茶', x: -72.0,  z: 148.1,  r: 14.0 },
  { name: '實習商店', x: 221.2,  z: -11.5,  r: 15.0 },
  { name: '摩斯漢堡', x: -172.8, z: -56.0,  r: 15.0 },
  { name: '萊爾富',   x: -209.5, z: 151.5,  r: 16.0 },
  { name: '萊爾富（社管）', x: -96.8, z: 14.5, r: 15.0 },
  { name: '7-11',     x: 12.5,   z: -218.0, r: 16.5 },
  { name: '7-11 祥興門市', x: 354.0, z: 215.0, r: 17.5 },
  { name: '7-11 頂橋門市', x: -201.4, z: 185.5, r: 16.0 },
  { name: '全家',     x: -137.0, z: 150.5,  r: 15.0 },
  { name: '全家（南門店）', x: 354.0, z: -54.0, r: 16.0 },
  { name: '美廉社',   x: 346.0, z: 72.0,   r: 15.0 },
  { name: '圓廳',     x: 103.6,  z: -128.1, r: 22.0 }
];

// 雙方隊伍動態主堡（選擇空降點＝紫隊主堡；敵對紅隊自動配對中等距離區域為主堡！）
let blueBaseZone = ZONES[0];
let orangeBaseZone = ZONES[1];
const teamBaseGroup = new THREE.Group();
worldGroup.add(teamBaseGroup);

function rebuildTeamBaseVisuals() {
  while (teamBaseGroup.children.length > 0) {
    teamBaseGroup.remove(teamBaseGroup.children[0]);
  }
  [
    { zone: blueBaseZone,   col: '#7c3aed', glow: '#a78bfa', title: `💜 紫隊主堡 · ${blueBaseZone.name}` },
    { zone: orangeBaseZone, col: '#e11d48', glow: '#fb7185', title: `❤️ 紅隊主堡 · ${orangeBaseZone.name}` }
  ].forEach(({ zone, col, glow, title }) => {
    const bx = zone.spawn.x, bz = zone.spawn.z;
    const by = getGroundHeight(bx, bz);
    const g = new THREE.Group();
    g.position.set(bx, by, bz);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(7.0, 7.8, 36),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14; g.add(ring);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(7.0, 36),
      new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.11; g.add(disc);
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.75, 22, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
    );
    beacon.position.y = 11.0; g.add(beacon);
    const sp = makeBuildingTagSprite(title, col, 1.02);
    sp.position.set(0, 9.5, 0); g.add(sp);
    teamBaseGroup.add(g);
  });
}

function getSafeBaseSpawn(zone, spread = 5.5) {
  for (let tries = 0; tries < 10; tries++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 1.8 + Math.random() * spread;
    const sx = zone.spawn.x + Math.cos(ang) * rad;
    const sz = zone.spawn.z + Math.sin(ang) * rad;
    if (!isInLakeWater(sx, sz)) return [sx, sz];
  }
  return [zone.spawn.x, zone.spawn.z];
}

// 受擊方向指示弧（計算攻擊者相對於玩家視角的螢幕方位角，顯示方向紅弧並平滑淡出！）
const activeHitArcs = [];
const hitDirLayer = document.getElementById('hit-dir-layer');
function spawnHitDirectionArc(sourcePos) {
  if (!hitDirLayer || !sourcePos) return;
  const el = document.createElement('div');
  el.className = 'absolute inset-0 pointer-events-none';
  el.innerHTML = `<svg viewBox="0 0 260 260" class="w-full h-full"><path d="M 88 26 A 108 108 0 0 1 172 26" fill="none" stroke="#ef4444" stroke-width="9" stroke-linecap="round" style="filter:drop-shadow(0 0 8px rgba(239,68,68,0.95))"/></svg>`;
  hitDirLayer.appendChild(el);
  activeHitArcs.push({ el, sx: sourcePos.x, sz: sourcePos.z, life: 1.15, maxLife: 1.15 });
}
function updateHitDirectionArcs(dt) {
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  const rx = Math.cos(player.yaw),  rz = -Math.sin(player.yaw);
  for (let i = activeHitArcs.length - 1; i >= 0; i--) {
    const a = activeHitArcs[i];
    a.life -= dt;
    if (a.life <= 0) {
      a.el.remove();
      activeHitArcs.splice(i, 1);
      continue;
    }
    const dx = a.sx - player.pos.x, dz = a.sz - player.pos.z;
    const fwdDot = dx * fx + dz * fz;
    const rightDot = dx * rx + dz * rz;
    const deg = Math.atan2(rightDot, fwdDot) * 180 / Math.PI;
    a.el.style.transform = `rotate(${deg.toFixed(1)}deg)`;
    a.el.style.opacity = Math.min(1, (a.life / a.maxLife) * 1.25).toFixed(3);
  }
}

// =========================================================================
// 8. 遊戲狀態、8v8 真實校園路點 AI
// =========================================================================
// 經過驗證的開闊校園廣場路點，讓 16 位角色在真實校道與廣場間流暢巡邏交戰
const CAMPUS_WAYPOINTS = [
  [-52, -26], [-10, 14], [-10, 32], [-48, 60], [-86, 68], [-88, 22],
  [-88, -22], [-104, -56], [-62, -108], [-22, -98], [26, -90], [74, -104],
  [54, -56], [56, -12], [62, 22], [50, 66], [8, 60], [-14, -44],
  [84, -36], [84, 24], [-96, 98], [16, 118], [-48, 122]
].filter(([x, z]) => isSpotClear(x, z, 1.5));

let gameState = 'menu'; // 'menu' | 'playing' | 'paused' | 'ended'
let fullMapOpen = false;
let blueScore = 0, orangeScore = 0;
let timeLeft = MATCH_DURATION;
let isThirdPerson = false;
let isADS = false;
let isCharging = false;
let chargeVal = 0;
const DUCK_CD_MAX = 30;
let duckCooldown = 0;
let isPackingSnow = false;
let playerIsStationary = true;
let reloadTimer = 0;
let frostAlpha = 0;
let hitmarkerTimer = 0;
let stepAccum = 0;
let locCheckAccum = 0;
let chargeTickAccum = 0;
let fpThrowAnim = 0;
let fpTwoHandAnim = 0;
let fpBobPhase = 0;

const player = {
  name: '你（紫隊）', team: 'blue', isPlayer: true,
  pos: new THREE.Vector3(-10, 0, 14), vel: new THREE.Vector3(),
  yaw: 0, pitch: 0.12, onGround: true, wasOnGround: true,
  warmth: 100, maxWarmth: 100, stamina: 100, ammo: 5, maxAmmo: 5,
  alive: true, respawnTimer: 0, dashTimer: 0, slideTimer: 0, isCrouching: false, curEyeH: 1.75,
  throwAnim: 0, flinchTimer: 0, animPhase: 0,
  kills: 0, deaths: 0,
  mesh: createFighterMesh('blue')
};
player.mesh.visible = false;
scene.add(player.mesh);

const fighters = [player];
const aiNamesBlue = ['興大阿鵝', '惠蓀小鹿', '湖畔學長', '黑森林遊俠', '總圖學霸', '社管快腿', '資科狙擊手'];
const aiNamesOrange = ['紅隊猛虎', '農環雪王', '圓廳吃貨', '理學冰魔', '森林神射手', '雲平戰神', '電機閃電', '康橋白鵝'];

function pickSafeWaypoint(preferNorth = null) {
  const pool = preferNorth === null ? CAMPUS_WAYPOINTS :
    CAMPUS_WAYPOINTS.filter(([, z]) => preferNorth ? z < 10 : z >= -10);
  const arr = pool.length ? pool : CAMPUS_WAYPOINTS;
  return arr[Math.floor(Math.random() * arr.length)];
}

for (const name of aiNamesBlue) {
  const m = createFighterMesh('blue');
  scene.add(m);
  const [wx, wz] = pickSafeWaypoint(false);
  fighters.push({
    name, team: 'blue', isPlayer: false,
    pos: new THREE.Vector3(wx, 0, wz), vel: new THREE.Vector3(),
    yaw: 0, warmth: 100, maxWarmth: 100, ammo: 5, maxAmmo: 5, isPackingSnow: false, alive: true, respawnTimer: 0,
    fireCd: 1.0 + Math.random(), wp: pickSafeWaypoint(), wpTimer: 0,
    onGround: true, slideTimer: 0, throwAnim: 0, flinchTimer: 0, animPhase: Math.random() * 6,
    kills: 0, deaths: 0, mesh: m
  });
}
for (const name of aiNamesOrange) {
  const m = createFighterMesh('orange');
  scene.add(m);
  const [wx, wz] = pickSafeWaypoint(true);
  fighters.push({
    name, team: 'orange', isPlayer: false,
    pos: new THREE.Vector3(wx, 0, wz), vel: new THREE.Vector3(),
    yaw: Math.PI, warmth: 100, maxWarmth: 100, ammo: 5, maxAmmo: 5, isPackingSnow: false, alive: true, respawnTimer: 0,
    fireCd: 1.0 + Math.random(), wp: pickSafeWaypoint(), wpTimer: 0,
    onGround: true, slideTimer: 0, throwAnim: 0, flinchTimer: 0, animPhase: Math.random() * 6,
    kills: 0, deaths: 0, mesh: m
  });
}

const projectiles = [];
const particles = [];

function spawnBurst(pos, count, color = '#ffffff', speed = 6.5) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 + Math.random() * 0.14, 6, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })
    );
    m.position.copy(pos);
    scene.add(m);
    particles.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 0.75 + 1.5, (Math.random() - 0.5) * speed),
      life: 0.45 + Math.random() * 0.3,
      maxLife: 0.75
    });
  }
}

function addKillFeed(text, isBlue) {
  const el = document.createElement('div');
  el.className = `glass-dark rounded-full px-3 py-1 text-[11px] font-bold text-white border-l-4 ${isBlue ? 'border-[#7c3aed]' : 'border-[#e11d48]'}`;
  el.textContent = text;
  const feed = document.getElementById('kill-feed');
  feed.prepend(el);
  while (feed.children.length > 5) feed.lastChild.remove();
  setTimeout(() => el.remove(), 3800);
}

function buildGiantGooseIceBomb() {
  // 與人等高（約 1.55m）的「巨鵝冰彈」：冰晶雪白圓胖鵝身＋彎曲鵝頸鵝頭＋橘紅冰喙＋雙翼與俏尾！
  const g = new THREE.Group();
  const matIce   = new THREE.MeshStandardMaterial({ color: '#f0f9ff', roughness: 0.18, metalness: 0.12, emissive: '#38bdf8', emissiveIntensity: 0.32 });
  const matWing  = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.22, emissive: '#7dd3fc', emissiveIntensity: 0.25 });
  const matBeak  = new THREE.MeshStandardMaterial({ color: '#fb923c', roughness: 0.35, emissive: '#f97316', emissiveIntensity: 0.22 });
  const matEye   = new THREE.MeshBasicMaterial({ color: '#0f172a' });

  // 圓胖如人高的主冰球鵝身（直徑約 1.35m）
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 14), matIce);
  body.scale.set(0.92, 0.88, 1.18);
  body.castShadow = true; g.add(body);
  // 兩側收攏雪翼
  [-0.56, 0.56].forEach(wx => {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), matWing);
    wing.scale.set(0.45, 0.72, 1.35);
    wing.position.set(wx, 0.04, -0.05); g.add(wing);
  });
  // 後方微翹冰尾
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 8), matWing);
  tail.rotation.x = -Math.PI * 0.38;
  tail.position.set(0, 0.22, -0.78); g.add(tail);
  // 前方昂揚鵝頸＋圓頭（總高約 1.55m，與人等高！）
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.68, 10), matIce);
  neck.rotation.x = 0.24;
  neck.position.set(0, 0.56, 0.52); g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), matIce);
  head.position.set(0, 0.92, 0.64); g.add(head);
  // 橘紅冰喙與雙眼
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), matBeak);
  beak.rotation.x = Math.PI * 0.52;
  beak.position.set(0, 0.88, 0.96); g.add(beak);
  [-0.14, 0.14].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), matEye);
    eye.position.set(ex, 0.96, 0.84); g.add(eye);
  });
  return g;
}

function fireSnowball(owner, dir, speed, damage, isDuck = false) {
  let mesh;
  if (isDuck) {
    mesh = buildGiantGooseIceBomb();
  } else {
    mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 })
    );
    mesh.castShadow = true;
  }
  const start = owner.pos.clone()
    .add(new THREE.Vector3(0, isDuck ? 1.85 : 1.55, 0))
    .addScaledVector(dir, isDuck ? 1.45 : 0.75);
  mesh.position.copy(start);
  if (isDuck) mesh.lookAt(start.clone().add(dir));
  scene.add(mesh);
  projectiles.push({
    owner, team: owner.team, mesh,
    pos: start, vel: dir.clone().multiplyScalar(speed),
    gravity: isDuck ? 15 : 13.5, damage, isDuck, life: 0
  });
}

// 查詢玩家目前所在的真實校園地標名稱
const LANDMARK_LABELS = [
  { name: '中興湖 · 蘭亭', x: -48.6, z: 27.9 },
  { name: '中興湖畔', x: -12, z: 16 },
  { name: '中興湖畔', x: -16, z: 36 },
  { name: '中興湖畔', x: -50, z: -2 },
  { name: '中興湖畔', x: -52, z: 54 },
  { name: '中興湖畔', x: -82, z: 24 },
  { name: '黑森林', x: -48.9, z: -113.6 },
  { name: '行政大樓後草坪', x: -52.4, z: -32.0 },
  { name: '南側運動場', x: -20, z: 132 },
  ...CAMPUS_DATA.buildings.filter(b => b.name && MAJOR_SIGN_NAMES.has(b.name)).map(b => ({
    name: b.name === '國立中興大學圖書館' ? '中興大學圖書館' : b.name,
    x: b.c[0], z: b.c[1]
  }))
];

function getNearestLandmark(x, z) {
  let best = '中興大學校園', bestD = Infinity;
  for (const lm of LANDMARK_LABELS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < bestD) { bestD = d; best = lm.name; }
  }
  if (best === '中興湖畔' || best === '中興湖 · 蘭亭' || best === '黑森林') return best;
  return bestD < 52 ? `${best}附近` : '中興大學校園大道';
}

// =========================================================================
// 9. 輸入控制（Pointer Lock + iframe 友善拖曳降級 + M 全校地圖）
// =========================================================================
const keys = {};
let pointerLocked = false;
let isDraggingLook = false;
let lastMouseX = 0, lastMouseY = 0;

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === canvas;
  document.getElementById('lock-hint').classList.toggle('hidden', gameState !== 'playing' || pointerLocked || fullMapOpen);
});

function tryEnterMobileFullscreen() {
  if (!touchUiActive) return;
  try {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
      const p = req.call(el);
      if (p && typeof p.then === 'function') {
        p.then(() => {
          try { screen.orientation?.lock?.('landscape').catch?.(() => {}); } catch (_) {}
        }).catch(() => {});
      }
    } else {
      try { screen.orientation?.lock?.('landscape').catch?.(() => {}); } catch (_) {}
    }
  } catch (_) {}
}

function toggleFullscreen() {
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        const p = req.call(el);
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (touchUiActive) try { screen.orientation?.lock?.('landscape').catch?.(() => {}); } catch (_) {}
          }).catch(() => {});
        }
      }
    } else {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) ex.call(document);
    }
  } catch (_) {}
}

function safeRequestPointerLock() {
  if (touchUiActive) return;
  try {
    const res = canvas.requestPointerLock?.();
    if (res && typeof res.catch === 'function') res.catch(() => {});
  } catch (_) {}
}

// =========================================================================
// 9b. 手機橫向觸控操作引擎（嚴格僅限純觸控手機／平板啟用，絕不誤判觸控螢幕 Windows 電腦！）
// =========================================================================
const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
const isPhoneOrTablet = Boolean(
  isMobileUA || (window.matchMedia?.('(hover: none) and (pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) <= 900)
);
let touchUiActive = isPhoneOrTablet;
let touchJoyX = 0, touchJoyY = 0, touchJoySprint = false, touchPackHeld = false;
let joyTouchId = null, lookTouchId = null, lookLastX = 0, lookLastY = 0;

function updateMobileOrientation() {
  document.body.classList.toggle('mobile-mode', touchUiActive);
  const rotEl = document.getElementById('rotate-overlay');
  if (rotEl) rotEl.classList.toggle('hidden', !(touchUiActive && window.innerHeight > window.innerWidth));
  const mc = document.getElementById('mobile-controls');
  if (mc) mc.classList.toggle('hidden', !(touchUiActive && gameState === 'playing' && !fullMapOpen));
}
window.addEventListener('resize', updateMobileOrientation);
window.addEventListener('orientationchange', updateMobileOrientation);
// 一旦偵測到滑鼠或鍵盤操作，立即確保切回純電腦鍵鼠模式，徹底避免干擾電腦版！
window.addEventListener('keydown', () => {
  if (touchUiActive && !isMobileUA) { touchUiActive = false; updateMobileOrientation(); }
}, { passive: true });
window.addEventListener('mousedown', () => {
  if (touchUiActive && !isMobileUA) { touchUiActive = false; updateMobileOrientation(); }
}, { passive: true });
updateMobileOrientation();

function triggerGiantGooseThrow() {
  if (duckCooldown > 0 || !player.alive) return;
  duckCooldown = DUCK_CD_MAX;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y += 0.14; dir.normalize();
  fireSnowball(player, dir, 31, 76, true);
  player.throwAnim = 1.0;
  fpThrowAnim = 1.0;
  fpTwoHandAnim = 1.0;
  sfx.playGooseHonk();
}

function triggerThrowRelease() {
  if (isCharging && gameState === 'playing' && !fullMapOpen && player.alive && Math.floor(player.ammo) > 0) {
    const charged = chargeVal >= 0.35;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y += charged ? 0.04 : 0.09;
    dir.normalize();
    const baseDmg = charged ? 44 : 25;
    fireSnowball(player, dir, charged ? 46 : 34, Math.round(baseDmg * getDiff().playerDmgMult), false);
    player.ammo = Math.max(0, Math.floor(player.ammo) - 1);
    player.throwAnim = 1.0;
    fpThrowAnim = 1.0;
    sfx.playThrow(charged);
    fpBall.scale.setScalar(0.25);
  }
  isCharging = false;
  chargeVal = 0;
}

(function initMobileTouchControls() {
  const joyZone = document.getElementById('touch-joy-zone');
  const joyKnob = document.getElementById('touch-joy-knob');
  if (joyZone && joyKnob) {
    const maxR = 42;
    const updateJoy = (clientX, clientY) => {
      const rect = joyZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      let dx = clientX - cx, dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      touchJoyX = dist > 6 ? dx / maxR : 0;
      touchJoyY = dist > 6 ? dy / maxR : 0;
      touchJoySprint = dist > maxR * 0.82;
    };
    const resetJoy = () => {
      joyTouchId = null; touchJoyX = 0; touchJoyY = 0; touchJoySprint = false;
      joyKnob.style.transform = 'translate(0px, 0px)';
    };
    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault(); sfx.unlock();
      if (joyTouchId === null && e.changedTouches.length) {
        const t = e.changedTouches[0];
        joyTouchId = t.identifier;
        updateJoy(t.clientX, t.clientY);
      }
    }, { passive: false });
    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) updateJoy(t.clientX, t.clientY);
      }
    }, { passive: false });
    joyZone.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) { if (t.identifier === joyTouchId) resetJoy(); }
    }, { passive: false });
    joyZone.addEventListener('touchcancel', resetJoy, { passive: false });
  }

  // 右半螢幕自由滑動轉視角（支援與左手搖桿同步多點觸控！）
  canvas.addEventListener('touchstart', (e) => {
    if (gameState !== 'playing' || fullMapOpen) return;
    sfx.unlock();
    for (const t of e.changedTouches) {
      if (lookTouchId === null && t.clientX >= window.innerWidth * 0.35) {
        lookTouchId = t.identifier;
        lookLastX = t.clientX; lookLastY = t.clientY;
        break;
      }
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    if (gameState !== 'playing' || fullMapOpen) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        e.preventDefault();
        const dx = t.clientX - lookLastX, dy = t.clientY - lookLastY;
        lookLastX = t.clientX; lookLastY = t.clientY;
        const sens = isADS ? 0.0028 : 0.0046;
        player.yaw -= dx * sens;
        player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - dy * sens));
      }
    }
  }, { passive: false });
  const endLook = (e) => {
    for (const t of e.changedTouches) { if (t.identifier === lookTouchId) lookTouchId = null; }
  };
  canvas.addEventListener('touchend', endLook, { passive: true });
  canvas.addEventListener('touchcancel', endLook, { passive: true });

  // 右手 7 顆戰術觸控按鈕
  const bindHold = (id, onDown, onUp) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('touchstart', (e) => { e.preventDefault(); sfx.unlock(); el.classList.add('active'); onDown(); }, { passive: false });
    const stop = (e) => { e.preventDefault(); el.classList.remove('active'); if (onUp) onUp(); };
    el.addEventListener('touchend', stop, { passive: false });
    el.addEventListener('touchcancel', stop, { passive: false });
  };
  bindHold('btn-m-throw', () => {
    if (gameState === 'playing' && !fullMapOpen && player.alive && Math.floor(player.ammo) > 0) {
      isCharging = true; chargeVal = 0;
    }
  }, () => triggerThrowRelease());
  bindHold('btn-m-pack', () => { touchPackHeld = true; }, () => { touchPackHeld = false; });
  bindHold('btn-m-goose', () => { if (gameState === 'playing' && !fullMapOpen) triggerGiantGooseThrow(); });
  bindHold('btn-m-jump', () => {
    if (gameState === 'playing' && !fullMapOpen && player.onGround && player.alive) {
      player.isCrouching = false; player.vel.y = 8.0; player.onGround = false; sfx.playJump();
    }
  });
  bindHold('btn-m-crouch', () => {
    if (gameState !== 'playing' || fullMapOpen || !player.onGround || player.slideTimer > 0 || !player.alive) return;
    if (touchJoySprint && player.stamina >= 14) {
      player.stamina -= 14; player.slideTimer = 0.62; player.isCrouching = false; sfx.playSlide();
    } else {
      player.isCrouching = !player.isCrouching;
    }
  });
  bindHold('btn-m-dash', () => {
    if (gameState === 'playing' && !fullMapOpen && player.stamina >= 25 && player.dashTimer <= 0 && player.alive) {
      player.stamina -= 25; player.dashTimer = 0.24; sfx.playDash();
    }
  });
  bindHold('btn-m-view', () => {
    if (gameState !== 'playing' || fullMapOpen) return;
    isThirdPerson = !isThirdPerson;
    player.mesh.visible = isThirdPerson && player.alive;
    fpHands.visible = !isThirdPerson;
  });
})();

canvas.addEventListener('mousedown', (e) => {
  sfx.unlock();
  if (gameState !== 'playing' || fullMapOpen) return;
  if (e.button === 0) {
    if (!pointerLocked) {
      safeRequestPointerLock();
      isDraggingLook = true;
      lastMouseX = e.clientX; lastMouseY = e.clientY;
    }
    if (player.alive && Math.floor(player.ammo) > 0) {
      isCharging = true;
      chargeVal = 0;
    }
  } else if (e.button === 2) {
    isADS = true;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    isDraggingLook = false;
    if (isCharging && gameState === 'playing' && !fullMapOpen && player.alive && Math.floor(player.ammo) > 0) {
      const charged = chargeVal >= 0.35;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      dir.y += charged ? 0.04 : 0.09;
      dir.normalize();
      const baseDmg = charged ? 44 : 25;
      fireSnowball(player, dir, charged ? 46 : 34, Math.round(baseDmg * getDiff().playerDmgMult), false);
      player.ammo = Math.max(0, Math.floor(player.ammo) - 1);
      player.throwAnim = 1.0;
      fpThrowAnim = 1.0;
      sfx.playThrow(charged);
      fpBall.scale.setScalar(0.25);
    }
    isCharging = false;
    chargeVal = 0;
  } else if (e.button === 2) {
    isADS = false;
  }
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'playing' || fullMapOpen) return;
  let dx = 0, dy = 0;
  if (pointerLocked) {
    dx = e.movementX; dy = e.movementY;
  } else if (isDraggingLook) {
    dx = e.clientX - lastMouseX; dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX; lastMouseY = e.clientY;
  }
  if (dx || dy) {
    const sens = isADS ? 0.0016 : 0.0024;
    player.yaw -= dx * sens;
    player.pitch = Math.max(-0.95, Math.min(1.05, player.pitch - dy * sens));
  }
});

function toggleFullMap() {
  if (gameState !== 'playing') return;
  fullMapOpen = !fullMapOpen;
  document.getElementById('fullmap-overlay').classList.toggle('hidden', !fullMapOpen);
  document.getElementById('crosshair').classList.toggle('hidden', fullMapOpen);
  document.getElementById('lock-hint').classList.toggle('hidden', fullMapOpen || pointerLocked);
  if (fullMapOpen) {
    try { document.exitPointerLock?.(); } catch (_) {}
    drawFullMap();
  }
}

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Tab') {
    e.preventDefault();
    if (gameState === 'playing') {
      updateScoreboard();
      document.getElementById('scoreboard-overlay').classList.remove('hidden');
    }
  }
  if (gameState !== 'playing') return;
  if (e.code === 'KeyM') {
    toggleFullMap();
  } else if (e.code === 'Escape') {
    if (fullMapOpen) toggleFullMap();
    else togglePause();
  } else if (fullMapOpen) {
    return;
  } else if (e.code === 'KeyV') {
    isThirdPerson = !isThirdPerson;
    player.mesh.visible = isThirdPerson && player.alive;
    fpHands.visible = !isThirdPerson;
  } else if (e.code === 'KeyG' && duckCooldown <= 0 && player.alive) {
    duckCooldown = DUCK_CD_MAX;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y += 0.14; dir.normalize();
    fireSnowball(player, dir, 31, 76, true);
    player.throwAnim = 1.0;
    fpThrowAnim = 1.0;
    fpTwoHandAnim = 1.0;
    sfx.playGooseHonk();
  } else if (e.code === 'KeyQ' && player.stamina >= 25 && player.dashTimer <= 0 && player.alive) {
    player.stamina -= 25;
    player.dashTimer = 0.24;
    sfx.playDash();
  } else if (e.code === 'KeyC' && player.onGround && player.slideTimer <= 0 && player.alive) {
    const isMoving = keys['KeyW'] || keys['KeyS'] || keys['KeyA'] || keys['KeyD'];
    if (keys['ShiftLeft'] && isMoving && player.stamina >= 14) {
      // 衝刺中按 C：觸發雪地滑鏟！
      player.stamina -= 14;
      player.slideTimer = 0.62;
      player.isCrouching = false;
      sfx.playSlide();
    } else {
      // 站立或步行中按 C：切換蹲下／起立（可躲在分隔島灌木、雪堡與腳踏車後躲避雪球！）
      player.isCrouching = !player.isCrouching;
    }
  } else if (e.code === 'Space' && player.onGround && player.alive) {
    player.isCrouching = false;
    player.vel.y = 8.0;
    player.onGround = false;
    sfx.playJump();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'Tab') document.getElementById('scoreboard-overlay').classList.add('hidden');
});

// =========================================================================
// 10. UI、6 區選單卡片與結算
// =========================================================================
function renderDifficultyButtons() {
  const container = document.getElementById('diff-cards');
  if (!container) return;
  container.innerHTML = DIFFICULTIES.map((d, i) => {
    const active = i === selectedDiffIdx;
    return `
      <button data-diff="${i}" class="rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-black transition flex items-center gap-1.5 ${
        active
          ? 'bg-white text-slate-900 shadow-md scale-[1.03]'
          : 'text-white/85 hover:bg-white/15'
      }">
        <span>${d.icon}</span><span>${d.name}</span>
      </button>`;
  }).join('');
  container.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      sfx.playClick();
      selectedDiffIdx = Number(btn.dataset.diff);
      renderDifficultyButtons();
    });
  });
}
renderDifficultyButtons();

function renderZoneCards() {
  const container = document.getElementById('zone-cards');
  const startBtn = document.getElementById('btn-start');
  if (startBtn && ZONES[selectedZoneIdx]) {
    startBtn.textContent = `即刻空降 ${ZONES[selectedZoneIdx].name}!`;
  }
  container.innerHTML = ZONES.map((z, i) => `
    <button data-idx="${i}" class="zone-card ${i === selectedZoneIdx ? 'selected' : ''} rounded-xl px-1.5 py-1.5 flex items-center justify-center gap-1 text-center">
      <span class="text-sm leading-none shrink-0">${z.icon}</span>
      <span class="text-[11px] xl:text-xs font-black text-slate-800 leading-tight whitespace-nowrap">${z.name}</span>
    </button>
  `).join('');
  container.querySelectorAll('.zone-card').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      sfx.setMode('menu');
      sfx.playClick();
      selectedZoneIdx = Number(btn.dataset.idx);
      renderZoneCards();
    });
  });
}
renderZoneCards();

function resetMatch() {
  blueScore = 0; orangeScore = 0; timeLeft = MATCH_DURATION;
  duckCooldown = 0; reloadTimer = 0; isCharging = false; isADS = false; fullMapOpen = false;
  projectiles.forEach(p => scene.remove(p.mesh)); projectiles.length = 0;
  particles.forEach(p => scene.remove(p.mesh)); particles.length = 0;
  document.getElementById('kill-feed').innerHTML = '';
  document.getElementById('fullmap-overlay').classList.add('hidden');

  const z = ZONES[selectedZoneIdx];
  // 1) 設定紫隊（使用者）主堡為所選空降點；並為紅隊（敵對）自動挑選「中等距離（理想約 155m、85~240m）」的校園區域作為紅隊主堡！
  blueBaseZone = z;
  let bestEnemy = ZONES[(selectedZoneIdx + 1) % ZONES.length];
  let bestScore = Infinity;
  for (let i = 0; i < ZONES.length; i++) {
    if (i === selectedZoneIdx) continue;
    const cand = ZONES[i];
    const dist = Math.hypot(cand.spawn.x - z.spawn.x, cand.spawn.z - z.spawn.z);
    const penalty = (dist < 85 || dist > 245) ? 400 : 0;
    const score = Math.abs(dist - 155) + penalty;
    if (score < bestScore) { bestScore = score; bestEnemy = cand; }
  }
  orangeBaseZone = bestEnemy;
  rebuildTeamBaseVisuals();
  activeHitArcs.forEach(a => a.el.remove());
  activeHitArcs.length = 0;

  fighters.forEach((f) => {
    f.warmth = 100; f.ammo = 5; f.maxAmmo = 5; f.isPackingSnow = false;
    f.alive = true; f.respawnTimer = 0; f.kills = 0; f.deaths = 0;
    f.vel.set(0, 0, 0);
    f.strafeDir = Math.random() < 0.5 ? -1 : 1;
    f.strafeTimer = 1.0 + Math.random() * 1.4;
    f.avoidTimer = 0; f.avoidSign = 1; f.tacticState = 'advance';
    if (f.isPlayer) {
      f.pos.set(z.spawn.x, getGroundHeight(z.spawn.x, z.spawn.z), z.spawn.z);
      f.yaw = z.spawn.yaw; f.pitch = 0.08; f.stamina = 100; f.ammo = f.maxAmmo;
      f.mesh.visible = isThirdPerson;
    } else {
      const homeBase = f.team === 'blue' ? blueBaseZone : orangeBaseZone;
      const [sx, sz] = getSafeBaseSpawn(homeBase, 6.2);
      f.pos.set(sx, getGroundHeight(sx, sz), sz);
      resolveHorizontalCollisions(f.pos, 0.7);
      f.wp = pickBaseTacticalWaypoint(f.team);
      f.mesh.visible = true;
    }
  });
  document.getElementById('location-text').textContent = getNearestLandmark(player.pos.x, player.pos.z);
  addKillFeed(`🏰 紫隊主堡：${blueBaseZone.name}  VS  紅隊主堡：${orangeBaseZone.name}`, true);
}

// 依雙方主堡位置生成戰術推進路點（中線交鋒區、敵方主堡周邊或附近廣場，讓 8v8 團戰更集中緊湊！）
function pickBaseTacticalWaypoint(team) {
  const myB = team === 'blue' ? blueBaseZone.spawn : orangeBaseZone.spawn;
  const enB = team === 'blue' ? orangeBaseZone.spawn : blueBaseZone.spawn;
  const roll = Math.random();
  if (roll < 0.45) {
    // 雙方主堡中線戰區
    const mx = (myB.x + enB.x) * 0.5 + (Math.random() - 0.5) * 34;
    const mz = (myB.z + enB.z) * 0.5 + (Math.random() - 0.5) * 34;
    if (!isInLakeWater(mx, mz)) return [mx, mz];
  } else if (roll < 0.78) {
    // 進攻敵方主堡外圍
    const ex = enB.x + (Math.random() - 0.5) * 26;
    const ez = enB.z + (Math.random() - 0.5) * 26;
    if (!isInLakeWater(ex, ez)) return [ex, ez];
  }
  return pickSafeWaypoint(team === 'orange');
}

function startMatch() {
  sfx.unlock();
  tryEnterMobileFullscreen();
  sfx.setMode('battle');
  sfx.playMatchStart();
  resetMatch();
  gameState = 'playing';
  const dMode = getDiff();
  const modeEl = document.getElementById('hud-mode-text');
  if (modeEl) modeEl.textContent = `8v8 · ${dMode.icon}${dMode.name} · 先到 ${WIN_SCORE} 分`;
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('pause-overlay').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('crosshair').classList.remove('hidden');
  document.getElementById('kill-feed').classList.remove('hidden');
  document.getElementById('lock-hint').classList.toggle('hidden', touchUiActive);
  updateMobileOrientation();
  camera.up.set(0, 1, 0);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  safeRequestPointerLock();
}

function togglePause() {
  if (gameState === 'playing') {
    gameState = 'paused';
    sfx.setMode('paused');
    sfx.playClick();
    document.getElementById('pause-overlay').classList.remove('hidden');
    updateMobileOrientation();
    try { document.exitPointerLock?.(); } catch (_) {}
  } else if (gameState === 'paused') {
    gameState = 'playing';
    sfx.setMode('battle');
    sfx.playClick();
    document.getElementById('pause-overlay').classList.add('hidden');
    updateMobileOrientation();
  }
}

function backToMenu() {
  gameState = 'menu';
  sfx.setMode('menu');
  sfx.playClick();
  fullMapOpen = false;
  try { document.exitPointerLock?.(); } catch (_) {}
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('crosshair').classList.add('hidden');
  document.getElementById('kill-feed').classList.add('hidden');
  document.getElementById('pause-overlay').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('fullmap-overlay').classList.add('hidden');
  document.getElementById('title-screen').classList.remove('hidden');
  updateMobileOrientation();
}

function endMatch() {
  gameState = 'ended';
  fullMapOpen = false;
  document.getElementById('fullmap-overlay').classList.add('hidden');
  try { document.exitPointerLock?.(); } catch (_) {}
  document.getElementById('res-blue').textContent = blueScore;
  document.getElementById('res-orange').textContent = orangeScore;
  const win = blueScore >= orangeScore;
  sfx.setMode('menu');
  sfx.playFanfare(win);
  const dEnd = getDiff();
  document.getElementById('res-title').textContent = win ? '紫隊勝利！' : '紅隊獲勝！';
  document.getElementById('res-badge').textContent = `${dEnd.icon} ${dEnd.name}難度 · ${win ? '🎉 中興校園雪戰冠軍' : '❄ 下次再贏回來'}`;
  const buildRows = (team, color) => fighters.filter(f => f.team === team)
    .sort((a, b) => b.kills - a.kills)
    .map(f => `<div class="flex justify-between text-xs font-bold py-1 border-b border-slate-200">
      <span style="color:${color}">${f.name}</span><span>${f.kills} 淘汰 / ${f.deaths} 凍僵</span>
    </div>`).join('');
  document.getElementById('res-table').innerHTML = `
    <div class="bg-violet-50 rounded-xl p-2.5">${buildRows('blue', '#7c3aed')}</div>
    <div class="bg-rose-50 rounded-xl p-2.5">${buildRows('orange', '#e11d48')}</div>
  `;
  document.getElementById('result-overlay').classList.remove('hidden');
}

function updateScoreboard() {
  const col = (team, title, cls) => `
    <div class="rounded-2xl p-3 bg-white/10">
      <div class="font-black text-sm mb-2 ${cls}">${title}</div>
      ${fighters.filter(f => f.team === team).sort((a, b) => b.kills - a.kills).map(f => `
        <div class="flex justify-between text-xs font-bold py-1 border-b border-white/10">
          <span>${f.name}</span><span>${f.kills} 擊倒 · ${f.deaths} 出局</span>
        </div>`).join('')}
    </div>`;
  document.getElementById('scoreboard-body').innerHTML =
    col('blue', `紫隊 (${blueScore})`, 'text-violet-300') +
    col('orange', `紅隊 (${orangeScore})`, 'text-rose-300');
}

function syncBgmButtons(muted) {
  document.getElementById('btn-bgm').textContent = muted ? '背景配樂：關閉 🔇' : '背景配樂：開啟 🎵';
  document.getElementById('btn-hud-bgm').textContent = muted ? '🔇' : '🎵';
}

document.getElementById('btn-start').addEventListener('click', startMatch);
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-fullmap').addEventListener('click', () => { sfx.playClick(); toggleFullMap(); });
document.getElementById('btn-close-fullmap').addEventListener('click', () => { sfx.playClick(); toggleFullMap(); });
document.getElementById('btn-hud-bgm').addEventListener('click', () => {
  sfx.unlock();
  const m = sfx.toggleBgm();
  syncBgmButtons(m);
  sfx.playClick();
});
document.getElementById('btn-hud-fs')?.addEventListener('click', () => {
  sfx.playClick();
  toggleFullscreen();
});
document.getElementById('btn-bgm').addEventListener('click', () => {
  sfx.unlock();
  const m = sfx.toggleBgm();
  syncBgmButtons(m);
  sfx.playClick();
});
document.getElementById('input-custom-bgm').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  sfx.setCustomBgmUrl(url);
  syncBgmButtons(false);
  document.getElementById('btn-bgm').textContent = `自訂配樂：${file.name.slice(0, 12)} 🎵`;
});
document.getElementById('btn-mute').addEventListener('click', () => {
  sfx.unlock();
  const m = sfx.toggleSfx();
  document.getElementById('btn-mute').textContent = m ? '遊戲音效：靜音 🔇' : '遊戲音效：開啟 🔊';
});
document.getElementById('btn-to-menu').addEventListener('click', backToMenu);
document.getElementById('btn-replay').addEventListener('click', startMatch);
document.getElementById('btn-res-menu').addEventListener('click', backToMenu);

// =========================================================================
// 11. 離屏預渲染真實校園底圖（供右上雷達小地圖 & M 鍵全校大地圖共用）
// =========================================================================
const BASE_MAP_W = 700, BASE_MAP_H = 640;
const baseMapCanvas = document.createElement('canvas');
baseMapCanvas.width = BASE_MAP_W;
baseMapCanvas.height = BASE_MAP_H;
const bmCtx = baseMapCanvas.getContext('2d');

// 戰術地圖與小地圖涵蓋範圍：右側延伸至 x=418，完整納入正義街／南門路59巷／1240巷東側店家與 16 層高樓群！
const MAP_BOUNDS = { minX: BOUNDS.minX - 18, maxX: 418, minZ: BOUNDS.minZ - 36, maxZ: BOUNDS.maxZ };
function worldToBaseMap(x, z) {
  return [
    ((x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * BASE_MAP_W,
    ((z - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ)) * BASE_MAP_H
  ];
}

function drawPolyOnCtx(ctx, pts, fill, stroke = null) {
  if (!pts.length) return;
  ctx.beginPath();
  const [x0, y0] = worldToBaseMap(pts[0][0], pts[0][1]);
  ctx.moveTo(x0, y0);
  for (let i = 1; i < pts.length; i++) {
    const [xi, yi] = worldToBaseMap(pts[i][0], pts[i][1]);
    ctx.lineTo(xi, yi);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
}

(function bakeBaseCampusMap() {
  // 依 Google Maps 實景圖資校正：淺灰白城區底色、校本部淡暖白園區底、薄荷綠公園球場、淡藍水系、省道主幹道 vs 窄巷分級、學校淺黃建築、校外淺灰建築、橘色回溫站！
  bmCtx.fillStyle = '#f1f3f4';
  bmCtx.fillRect(0, 0, BASE_MAP_W, BASE_MAP_H);

  // 校本部淡暖白大學園區底色（Google Maps 大學區域視覺層次）
  drawPolyOnCtx(bmCtx, [[-184, -166], [228, -166], [228, 232], [-184, 232]], '#f8f6ee');

  // 綠地公園、積善公園、康橋水岸公園與運動場（Google Maps 薄荷綠）
  for (const pk of CAMPUS_DATA.parks) drawPolyOnCtx(bmCtx, pk.pts, '#ceead6');
  drawPolyOnCtx(bmCtx, [[-224, 294], [-196, 294], [-196, 326], [-224, 326]], '#ceead6'); // 西南角積善公園
  drawPolyOnCtx(bmCtx, [[-110, 258], [160, 244], [160, 266], [-110, 286]], '#d4edda');   // 康橋水岸綠帶
  for (const ct of CAMPUS_DATA.courts) {
    const isEastGarage = ct.sport === 'tennis' && Math.min(...ct.pts.map(p => p[0])) > 180;
    if (isEastGarage) drawPolyOnCtx(bmCtx, [[202.5, -6.2], [222.5, -6.2], [222.5, 13.2], [202.5, 13.2]], '#fef0b8', '#e6c86e');
    else drawPolyOnCtx(bmCtx, ct.pts, '#a8dfb8', '#78c28e');
  }

  // 校外溪流（Google Maps 淡天藍水系：北段綠川於行人天橋 x≈45 處北轉；南段過忠明南路後明顯向西繞過民宅；南側舊旱溪！）
  drawPolyOnCtx(bmCtx, [
    [-234, 325], [-238, 255], [-236, 185], [-222, 146], [-212, 128], [-212, -135], [-202, -176], [-174, -206], [-116, -209], [-98, -200], [28, -200], [44, -216], [52, -268],
    [62, -268], [54, -210], [36, -190], [-98, -190], [-116, -199], [-168, -196], [-192, -170], [-202, -132], [-202, 128], [-212, 148], [-226, 188], [-228, 255], [-224, 325]
  ], '#aadaff', '#8ac5f5');
  drawPolyOnCtx(bmCtx, [
    [-225, 342], [-178, 330], [-145, 315], [-100, 290], [-69, 275], [-22, 263],
    [8, 247], [40, 247], [96, 232], [128, 235], [162, 242], [206, 246], [420, 246],
    [420, 257], [206, 256], [162, 250], [128, 243], [96, 241], [40, 256], [8, 261],
    [-22, 274], [-69, 288], [-100, 303], [-145, 325], [-178, 342], [-225, 354]
  ], '#aadaff', '#8ac5f5');

  // 校外幹道、忠明南路地下道與巷道（依 Google Maps 寬度分級：忠明南路以南興大路大幅縮減為單黃線窄車道！）
  bmCtx.lineCap = 'round';
  const drawMapRoad = (x1, z1, x2, z2, lw, isCasing = false, fillCol = '#ffffff', caseCol = '#c4cdd6') => {
    bmCtx.strokeStyle = isCasing ? caseCol : fillCol;
    bmCtx.lineWidth = isCasing ? lw + 2.0 : lw;
    bmCtx.beginPath();
    const [a, b] = worldToBaseMap(x1, z1), [c, d] = worldToBaseMap(x2, z2);
    bmCtx.moveTo(a, b); bmCtx.lineTo(c, d); bmCtx.stroke();
  };
  const drawAllMajorRoads = (isCasing) => {
    drawMapRoad(-138, -174, 344, -174, 7.2, isCasing);       // 北側興大路（四線道）
    drawMapRoad(-126, -174, -126, -225, 4.6, isCasing);      // 西北角頂橋
    drawMapRoad(-180, -224, -30, -224, 4.0, isCasing);       // 永東街
    drawMapRoad(-192, -120, -192, 135, 7.2, isCasing);       // 西側興大路（忠明南路以北：四線道）
    drawMapRoad(-192, 135, -192, 320, 3.6, isCasing);        // 興大路（忠明南路以南：大幅縮減為單黃線窄車道！）
    drawMapRoad(-192, -65.5, -248, -65.5, 6.2, isCasing);    // 美村路二段
    // 西北角興大路圓弧轉彎
    bmCtx.strokeStyle = isCasing ? '#c4cdd6' : '#ffffff';
    bmCtx.lineWidth = isCasing ? 9.2 : 7.2;
    bmCtx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const th = (i / 16) * (Math.PI * 0.5);
      const [ax, ay] = worldToBaseMap(-138 - 54 * Math.sin(th), -120 - 54 * Math.cos(th));
      if (i === 0) bmCtx.moveTo(ax, ay); else bmCtx.lineTo(ax, ay);
    }
    bmCtx.stroke();
    // 省道級主幹道（國光路台3線、忠明南路台63線東西地面段）
    drawMapRoad(238.5, -184, 238.5, 320, 8.2, isCasing, '#e9eff8', '#b0bfd4'); // 東側國光路＋國光橋
    drawMapRoad(-225, 135, -192, 135, 7.2, isCasing, '#e9eff8', '#b0bfd4');    // 忠明南路西段
    drawMapRoad(-192, 135, 238.5, 135, 6.6, isCasing, '#e5e9ef', '#b8c2ce');   // 忠明南路地下道貫穿段
    drawMapRoad(238.5, 135, 418.0, 135, 7.2, isCasing, '#e9eff8', '#b0bfd4');  // 忠明南路東段
    // 東側界線與次要幹道
    drawMapRoad(340.0, -184, 340.0, 246, 5.0, isCasing);     // 正義街→南門路59巷→1240巷
    drawMapRoad(238.5, -64, 418.0, -64, 5.6, isCasing);      // 南門路
    drawMapRoad(238.5, 224, 418.0, 224, 4.6, isCasing);      // 祥興路
    // 南側環河路（對照 Google Maps）
    drawMapRoad(-150, 320, -20, 274, 3.8, isCasing);         // 環河路 (Huanhe Rd)
    if (Array.isArray(window.__eastAlleys)) {
      for (const al of window.__eastAlleys) {
        if (al.w >= al.d) drawMapRoad(al.x - al.w / 2, al.z, al.x + al.w / 2, al.z, 2.4, isCasing);
        else drawMapRoad(al.x, al.z - al.d / 2, al.x, al.z + al.d / 2, 2.4, isCasing);
      }
    }
  };
  drawAllMajorRoads(true);
  drawAllMajorRoads(false);

  // 真實校內道路（灰外框＋白內心）
  [true, false].forEach((isCasing) => {
    bmCtx.strokeStyle = isCasing ? '#d1d5db' : '#ffffff';
    bmCtx.lineCap = 'round';
    for (const r of CAMPUS_DATA.roads) {
      bmCtx.lineWidth = Math.max(1.4, r.w * 0.68) + (isCasing ? 1.4 : 0);
      bmCtx.beginPath();
      r.pts.forEach(([x, z], i) => {
        const [mx, my] = worldToBaseMap(x, z);
        if (i === 0) bmCtx.moveTo(mx, my); else bmCtx.lineTo(mx, my);
      });
      bmCtx.stroke();
    }
  });

  // 校外建築（Google Maps 風格統一以「淺灰色」表示：東擴區、南門路59巷東側店家與高樓、西南側兩大街區、頂橋福德宮）
  drawPolyOnCtx(bmCtx, [[-151, -196], [-140, -196], [-140, -184.5], [-151, -184.5]], '#e2e6ea', '#c5cbd3');
  // 南門路59巷／正義街／1240巷「東側建築群與店家」（東北側停車場、東南雙10層大樓＋全家南門店、美廉社、東側祥興路16層大樓＋7-11祥興門市！）
  drawPolyOnCtx(bmCtx, [[346.5, -158], [412, -158], [412, -71], [346.5, -71]], '#e8ecef', '#cbd5e1'); // 東北側大型汽車停車場
  [
    [359.5, -43.5, 22, 20], // 東南角 10F 大樓（1F 全家南門店）
    [386.5, -43.5, 22, 20], // 東南側第二棟 10F 大樓
    [354.0,   4.0, 14, 34], // 南門路59巷東側商街（北段）
    [354.0,  42.0, 14, 28], // 南門路59巷東側商街（中段）
    [353.0,  72.0, 13, 11], // 南門路59巷東側「美廉社 Simple Mart」
    [354.0, 102.0, 14, 34], // 南門路59巷東側商街（南段）
    // 祥興路 14 棟 16 層現代新大樓（西側 7 棟＋東側 7 棟，含東側 7-11 祥興門市！）
    [263, 207, 18, 15], [285, 207, 17, 15], [306, 207, 17, 15], [326, 207, 16, 15],
    [285, 185, 17, 15], [306, 185, 17, 15], [326, 185, 16, 15],
    [356, 207, 17, 15], [377, 207, 17, 15], [414, 207, 18, 15],
    [356, 185, 17, 15], [377, 185, 17, 15], [414, 185, 18, 15]
  ].forEach(([bx, bz, bw, bd]) => {
    drawPolyOnCtx(bmCtx, [
      [bx - bw / 2, bz - bd / 2], [bx + bw / 2, bz - bd / 2],
      [bx + bw / 2, bz + bd / 2], [bx - bw / 2, bz + bd / 2]
    ], '#e2e6ea', '#c5cbd3');
  });
  if (Array.isArray(window.__eastDistrictSpecs)) {
    for (const eb of window.__eastDistrictSpecs) {
      const pts = [
        [eb.x - eb.w / 2, eb.z - eb.d / 2], [eb.x + eb.w / 2, eb.z - eb.d / 2],
        [eb.x + eb.w / 2, eb.z + eb.d / 2], [eb.x - eb.w / 2, eb.z + eb.d / 2]
      ];
      drawPolyOnCtx(bmCtx, pts, '#e2e6ea', '#c5cbd3');
    }
  }
  if (Array.isArray(window.__swDistrictSpecs)) {
    for (const sb of window.__swDistrictSpecs) {
      const c = Math.cos(sb.rot || 0), s = Math.sin(sb.rot || 0), hw = sb.w / 2, hd = sb.d / 2;
      const pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [sb.x + lx * c + lz * s, sb.z - lx * s + lz * c]);
      drawPolyOnCtx(bmCtx, pts, '#e2e6ea', '#c5cbd3');
    }
  }

  // 中興湖、蘭亭小島、臺灣池、海南池（Google Maps 淡天藍水系＋薄荷綠島）
  drawPolyOnCtx(bmCtx, CAMPUS_DATA.lake.outer, '#aadaff', '#7cc4fa');
  drawPolyOnCtx(bmCtx, CAMPUS_DATA.lake.island, '#ceead6', '#86c99b');
  for (const p of CAMPUS_DATA.lake.ponds) drawPolyOnCtx(bmCtx, p.pts, '#aadaff', '#7cc4fa');

  // 校內 79 棟學校建築 ＋ 最南側男宿信齋（Google Maps 風格統一以「淺黃色」表示！）
  for (const b of CAMPUS_DATA.buildings) {
    drawPolyOnCtx(bmCtx, b.pts, '#fef0b8', '#e6c86e');
  }
  drawPolyOnCtx(bmCtx, [[-183.5, 245.5], [-135.5, 245.5], [-135.5, 255.5], [-183.5, 255.5]], '#fef0b8', '#e6c86e'); // 男宿-信齋

  // 回溫站標記（以醒目橘色圓點＋白邊表示，對應所有溫暖店家據點！）
  for (const sh of WARMTH_SHOPS) {
    const [sx, sy] = worldToBaseMap(sh.x, sh.z);
    bmCtx.fillStyle = '#f97316';
    bmCtx.beginPath(); bmCtx.arc(sx, sy, 4.4, 0, Math.PI * 2); bmCtx.fill();
    bmCtx.strokeStyle = '#ffffff'; bmCtx.lineWidth = 1.4; bmCtx.stroke();
  }
})();

const mmCanvas = document.getElementById('minimap');
const mmCtx = mmCanvas.getContext('2d');

function drawMinimap() {
  const w = mmCanvas.width, h = mmCanvas.height;
  mmCtx.clearRect(0, 0, w, h);
  // 以玩家為中心裁切放大局部雷達（半徑約 85m）
  const [px, py] = worldToBaseMap(player.pos.x, player.pos.z);
  const cropW = 240, cropH = 240;
  const sx = px - cropW / 2, sy = py - cropH / 2;

  mmCtx.fillStyle = '#f1f3f4';
  mmCtx.fillRect(0, 0, w, h);
  mmCtx.drawImage(baseMapCanvas, sx, sy, cropW, cropH, 0, 0, w, h);

  // 繪製雙方隊伍主堡標記（紫隊主堡／紅隊主堡）
  [
    { zone: blueBaseZone, col: '#7c3aed', tag: '紫堡' },
    { zone: orangeBaseZone, col: '#e11d48', tag: '紅堡' }
  ].forEach(({ zone, col, tag }) => {
    if (!zone) return;
    const [bx, by] = worldToBaseMap(zone.spawn.x, zone.spawn.z);
    const rx = ((bx - sx) / cropW) * w, ry = ((by - sy) / cropH) * h;
    if (rx < -14 || rx > w + 14 || ry < -14 || ry > h + 14) return;
    mmCtx.strokeStyle = col; mmCtx.lineWidth = 2.2;
    mmCtx.beginPath(); mmCtx.arc(rx, ry, 8.5, 0, Math.PI * 2); mmCtx.stroke();
    mmCtx.fillStyle = col; mmCtx.font = '900 9px "Noto Sans TC", sans-serif'; mmCtx.textAlign = 'center';
    mmCtx.fillText(tag, rx, ry - 10);
  });

  // 繪製隊友與敵人
  for (const f of fighters) {
    if (!f.alive) continue;
    const [fx, fy] = worldToBaseMap(f.pos.x, f.pos.z);
    const rx = ((fx - sx) / cropW) * w;
    const ry = ((fy - sy) / cropH) * h;
    if (rx < -6 || rx > w + 6 || ry < -6 || ry > h + 6) continue;
    if (f.isPlayer) {
      // 玩家朝向扇形（皇家紫，不與四色地圖建築衝突）
      mmCtx.fillStyle = 'rgba(124, 58, 237, 0.28)';
      mmCtx.beginPath();
      mmCtx.moveTo(rx, ry);
      const ang = -player.yaw - Math.PI / 2;
      mmCtx.arc(rx, ry, 18, ang - 0.5, ang + 0.5);
      mmCtx.closePath(); mmCtx.fill();
    }
    mmCtx.fillStyle = f.isPlayer ? '#ffffff' : (f.team === 'blue' ? '#7c3aed' : '#e11d48');
    mmCtx.beginPath(); mmCtx.arc(rx, ry, f.isPlayer ? 4.5 : 3.4, 0, Math.PI * 2); mmCtx.fill();
    if (f.isPlayer) { mmCtx.strokeStyle = '#7c3aed'; mmCtx.lineWidth = 2; mmCtx.stroke(); }
  }
}

const fmCanvas = document.getElementById('fullmap-canvas');
const fmCtx = fmCanvas.getContext('2d');
// 戰術地圖預設僅顯示四大核心地標（行政大樓、惠蓀堂、圖書館、雲平樓）；其餘建築僅在成為隊伍主堡時顯示主堡標示！
const FULLMAP_TAGS = [
  ['行政大樓', -51, -55],
  ['惠蓀堂', 45, -122],
  ['圖書館', -36, 90],
  ['雲平樓', -138, 102]
];

function drawFullMap() {
  const w = fmCanvas.width, h = fmCanvas.height;
  fmCtx.clearRect(0, 0, w, h);
  fmCtx.drawImage(baseMapCanvas, 0, 0, w, h);

  // 地標文字
  fmCtx.font = '800 11px "Noto Sans TC", sans-serif';
  fmCtx.textAlign = 'center';
  for (const [label, lx, lz] of FULLMAP_TAGS) {
    const [bx, by] = worldToBaseMap(lx, lz);
    const x = (bx / BASE_MAP_W) * w, y = (by / BASE_MAP_H) * h;
    fmCtx.fillStyle = 'rgba(255,255,255,0.85)';
    const tw = fmCtx.measureText(label).width + 8;
    fmCtx.fillRect(x - tw / 2, y - 8, tw, 15);
    fmCtx.fillStyle = '#0f172a';
    fmCtx.fillText(label, x, y + 3);
  }

  // 繪製雙方主堡光環（全校戰術地圖）
  [
    { zone: blueBaseZone, col: '#7c3aed', label: `💜 紫隊主堡 (${blueBaseZone ? blueBaseZone.name : ''})` },
    { zone: orangeBaseZone, col: '#e11d48', label: `❤️ 紅隊主堡 (${orangeBaseZone ? orangeBaseZone.name : ''})` }
  ].forEach(({ zone, col, label }) => {
    if (!zone) return;
    const [bx, by] = worldToBaseMap(zone.spawn.x, zone.spawn.z);
    const x = (bx / BASE_MAP_W) * w, y = (by / BASE_MAP_H) * h;
    fmCtx.fillStyle = col + '33';
    fmCtx.beginPath(); fmCtx.arc(x, y, 14, 0, Math.PI * 2); fmCtx.fill();
    fmCtx.strokeStyle = col; fmCtx.lineWidth = 2.6;
    fmCtx.beginPath(); fmCtx.arc(x, y, 14, 0, Math.PI * 2); fmCtx.stroke();
    fmCtx.font = '900 11px "Noto Sans TC", sans-serif'; fmCtx.textAlign = 'center';
    const tw = fmCtx.measureText(label).width + 10;
    fmCtx.fillStyle = col;
    fmCtx.fillRect(x - tw / 2, y - 28, tw, 16);
    fmCtx.fillStyle = '#ffffff';
    fmCtx.fillText(label, x, y - 16);
  });

  // 所有參戰角色即時位置
  for (const f of fighters) {
    if (!f.alive) continue;
    const [bx, by] = worldToBaseMap(f.pos.x, f.pos.z);
    const x = (bx / BASE_MAP_W) * w, y = (by / BASE_MAP_H) * h;
    fmCtx.fillStyle = f.isPlayer ? '#ffffff' : (f.team === 'blue' ? '#7c3aed' : '#e11d48');
    fmCtx.beginPath(); fmCtx.arc(x, y, f.isPlayer ? 6 : 4.5, 0, Math.PI * 2); fmCtx.fill();
    fmCtx.strokeStyle = f.isPlayer ? '#7c3aed' : '#ffffff';
    fmCtx.lineWidth = f.isPlayer ? 2.5 : 1.2;
    fmCtx.stroke();
  }
}

// =========================================================================
// 12. 主迴圈與物理戰鬥更新
// =========================================================================
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  skyMat.uniforms.uTime.value = now * 0.001;
  skyMesh.position.copy(camera.position);
  if (lakeWaterMesh) lakeWaterMesh.position.y = 0.08 + Math.sin(now * 0.002) * 0.025;
  lakeFountains.forEach((jet, idx) => {
    const pulse = 0.85 + Math.sin(now * 0.006 + idx * 2.1) * 0.22;
    jet.scale.set(1, pulse, 1);
  });
  updateGeese(dt, now);

  // 雪花圍繞相機飄落
  const sArr = snowGeo.attributes.position.array;
  const cx = camera.position.x, cz = camera.position.z;
  for (let i = 0; i < SNOW_COUNT; i++) {
    sArr[i * 3 + 1] -= dt * (2.6 + (i % 5) * 0.35);
    sArr[i * 3] += Math.sin(now * 0.001 + i) * dt * 0.5;
    if (sArr[i * 3 + 1] < 0) sArr[i * 3 + 1] = 42;
    if (sArr[i * 3] - cx > 70) sArr[i * 3] -= 140;
    else if (sArr[i * 3] - cx < -70) sArr[i * 3] += 140;
    if (sArr[i * 3 + 2] - cz > 70) sArr[i * 3 + 2] -= 140;
    else if (sArr[i * 3 + 2] - cz < -70) sArr[i * 3 + 2] += 140;
  }
  snowGeo.attributes.position.needsUpdate = true;

  if (gameState === 'menu') {
    const z = ZONES[selectedZoneIdx];
    const ang = now * 0.00018;
    const camX = z.orbit.cx + Math.sin(ang) * z.orbit.r;
    const camZ = z.orbit.cz + Math.cos(ang) * z.orbit.r;
    camera.position.set(camX, z.orbit.h, camZ);
    camera.lookAt(z.orbit.cx, 6, z.orbit.cz);
    sunLight.position.set(z.orbit.cx + 70, 110, z.orbit.cz + 75);
    sunLight.target.position.set(z.orbit.cx, 0, z.orbit.cz);
    fpHands.visible = false;
    renderer.render(scene, camera);
    return;
  }

  if (gameState !== 'playing') {
    renderer.render(scene, camera);
    return;
  }

  // 倒數與勝負判定
  timeLeft = Math.max(0, timeLeft - dt);
  if (timeLeft <= 0 || blueScore >= WIN_SCORE || orangeScore >= WIN_SCORE) {
    endMatch();
    return;
  }

  // 動態陰影跟隨玩家（讓整個 350m 大校園處處都有銳利陰影！）
  sunLight.position.set(player.pos.x + 70, 110, player.pos.z + 75);
  sunLight.target.position.set(player.pos.x, 0, player.pos.z);

  // 玩家移動與動作
  if (player.alive) {
    if (!fullMapOpen) {
      if (keys['ArrowLeft']) player.yaw += dt * 1.9;
      if (keys['ArrowRight']) player.yaw -= dt * 1.9;
    }

    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    let move = new THREE.Vector3();
    if (!fullMapOpen) {
      if (keys['KeyW']) move.add(forward);
      if (keys['KeyS']) move.sub(forward);
      if (keys['KeyD']) move.add(right);
      if (keys['KeyA']) move.sub(right);
      // 同步支援手機左手虛擬搖桿 360° 類比移動
      if (touchJoyX !== 0 || touchJoyY !== 0) {
        move.addScaledVector(forward, -touchJoyY);
        move.addScaledVector(right, touchJoyX);
      }
    }
    if (move.lengthSq() > 0) move.normalize();

    const sprinting = (keys['ShiftLeft'] || touchJoySprint) && move.lengthSq() > 0 && player.stamina > 0;
    if (sprinting) player.isCrouching = false;
    const crouched = (player.isCrouching || keys['ControlLeft']) && player.onGround && player.slideTimer <= 0;
    let speed = crouched ? 3.6 : 6.8; // 降低移動速度，讓校園雪戰節奏更寫實具戰術感
    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      speed = 16.8;
      if (move.lengthSq() === 0) move.copy(forward);
    } else if (player.slideTimer > 0) {
      player.slideTimer -= dt;
      speed = 12.0;
      if (move.lengthSq() === 0) move.copy(forward);
      if (Math.random() < 0.45) spawnBurst(player.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 1, '#f1f5f9', 3);
    } else if (sprinting) {
      speed = 10.2;
      player.stamina = Math.max(0, player.stamina - dt * 20);
    } else {
      player.stamina = Math.min(100, player.stamina + dt * 20);
    }

    // 分步移動＋碰撞解算（每步 <= 0.35m，即使 Q 衝刺或滑鏟也絕不穿牆或穿過載具／灌木！）
    const stepDist = speed * dt;
    const subSteps = Math.max(1, Math.ceil(stepDist / 0.35));
    for (let st = 0; st < subSteps; st++) {
      player.pos.addScaledVector(move, stepDist / subSteps);
      resolveHorizontalCollisions(player.pos, 0.65);
    }
    player.vel.y -= 20 * dt;
    player.pos.y += player.vel.y * dt;

    const gh = getGroundHeight(player.pos.x, player.pos.z);
    if (player.pos.y <= gh) {
      if (!player.wasOnGround && player.vel.y < -3.5) sfx.playLand();
      player.pos.y = gh;
      player.vel.y = 0;
      player.onGround = true;
    }
    player.wasOnGround = player.onGround;
    resolveHorizontalCollisions(player.pos, 0.65);

    if (move.lengthSq() > 0 && player.onGround && player.slideTimer <= 0) {
      stepAccum += dt * (sprinting ? 1.5 : 1);
      if (stepAccum > 0.36) { stepAccum = 0; sfx.playStep(); }
    }

    // 小雪球最多持有 5 顆：必須「靜止時按住 R」才能逐漸補充（在補給雪堆或己方主堡旁搓雪更快！）
    playerIsStationary = move.lengthSq() === 0 && player.onGround && player.dashTimer <= 0 && player.slideTimer <= 0;
    const inOwnBase = blueBaseZone && Math.hypot(player.pos.x - blueBaseZone.spawn.x, player.pos.z - blueBaseZone.spawn.z) < 9.5;
    const nearSupply = inOwnBase || supplyPoints.some(sp => Math.hypot(player.pos.x - sp.x, player.pos.z - sp.z) < sp.r);
    isPackingSnow = Boolean((keys['KeyR'] || touchPackHeld) && playerIsStationary && !isCharging && !fullMapOpen && player.ammo < player.maxAmmo);
    if (isPackingSnow) {
      const prevWhole = Math.floor(player.ammo);
      player.ammo = Math.min(player.maxAmmo, player.ammo + dt * (nearSupply ? 2.2 : 1.15));
      if (Math.floor(player.ammo) > prevWhole) {
        sfx.playReload(player.ammo >= player.maxAmmo);
      }
    }

    // 接近溫暖店家（中興奶茶／實習商店／摩斯漢堡／萊爾富／7-11／全家／圓廳）或己方主堡，逐漸回溫！
    let warmSource = null, warmRate = 0;
    for (const sh of WARMTH_SHOPS) {
      if (Math.hypot(player.pos.x - sh.x, player.pos.z - sh.z) < sh.r) {
        warmSource = sh.name; warmRate = 13.0; break;
      }
    }
    if (!warmSource && inOwnBase) { warmSource = `紫隊主堡（${blueBaseZone.name}）`; warmRate = 8.0; }
    const warmPill = document.getElementById('warmth-shop-pill');
    if (warmSource && player.warmth < player.maxWarmth) {
      player.warmth = Math.min(player.maxWarmth, player.warmth + warmRate * dt);
      frostAlpha = Math.max(0, frostAlpha - dt * 1.2);
      if (warmPill) {
        warmPill.textContent = `☕ 正在 ${warmSource} 旁取暖回溫中…`;
        warmPill.classList.remove('hidden');
      }
    } else if (warmPill) {
      warmPill.classList.add('hidden');
    }

    if (isCharging) {
      chargeVal = Math.min(1, chargeVal + dt * 2.1);
      chargeTickAccum += dt;
      if (chargeTickAccum > 0.14 && chargeVal < 0.98) {
        chargeTickAccum = 0;
        sfx.playChargeTick(chargeVal);
      }
    } else {
      chargeTickAccum = 0;
    }
    // 大雪球 CD 30 秒，且必須「連續持續停留原地」才能倒數；中途移動則重置回 30 秒！
    if (duckCooldown > 0) {
      if (playerIsStationary) duckCooldown = Math.max(0, duckCooldown - dt);
      else duckCooldown = DUCK_CD_MAX;
    }

    // 視角 FOV 與位置
    const targetFov = isADS ? 46 : (player.slideTimer > 0 ? 78 : (sprinting ? 73 : 68));
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
    camera.updateProjectionMatrix();

    const targetEyeH = player.slideTimer > 0 ? 1.00 : (crouched ? 1.06 : 1.75);
    player.curEyeH += (targetEyeH - player.curEyeH) * Math.min(1, dt * 14);
    const eyeH = player.curEyeH;
    if (!isThirdPerson) {
      camera.position.set(player.pos.x, player.pos.y + eyeH, player.pos.z);
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    } else {
      const back = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw)).multiplyScalar(4.6);
      const shoulder = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)).multiplyScalar(0.95);
      camera.position.copy(player.pos).add(new THREE.Vector3(0, eyeH + 0.9, 0)).add(back).add(shoulder);
      camera.lookAt(player.pos.x, player.pos.y + eyeH - 0.1 + player.pitch * 4, player.pos.z);
      player.mesh.position.copy(player.pos);
      player.mesh.rotation.y = player.yaw + Math.PI;
      player.mesh.visible = true;
      animateFighterRig(player, dt, now, move.lengthSq() > 0 ? speed : 0);
    }

    // 第一人稱動態雙手（步行晃動、搓雪補彈、蓄力拉弓、俐落投擲）
    fpHands.visible = !isThirdPerson;
    if (!isThirdPerson) {
      const moveAmt = (move.lengthSq() > 0 && player.onGround) ? (sprinting ? 1.35 : 0.85) : 0;
      fpBobPhase += dt * (moveAmt > 0 ? (sprinting ? 12.5 : 8.5) : 2.2);
      const bobX = Math.cos(fpBobPhase) * 0.018 * moveAmt;
      const bobY = Math.abs(Math.sin(fpBobPhase)) * 0.024 * moveAmt;
      if (fpThrowAnim > 0) fpThrowAnim = Math.max(0, fpThrowAnim - dt * 2.9);
      if (fpTwoHandAnim > 0) fpTwoHandAnim = Math.max(0, fpTwoHandAnim - dt * 2.0);
      if (player.throwAnim > 0) player.throwAnim = Math.max(0, player.throwAnim - dt * 2.9);

      if (isPackingSnow) {
        // 靜止按住 R 雙手合攏做雪球動畫
        const pack = Math.sin(now * 0.028) * 0.05;
        fpLeftGrp.position.lerp(new THREE.Vector3(-0.12 + pack, -0.26, -0.44), 0.25);
        fpRightGrp.position.lerp(new THREE.Vector3(0.12 - pack, -0.26, -0.44), 0.25);
        fpRightGrp.rotation.x = 0.25;
        fpRightGrp.rotation.z = 0;
      } else if (fpTwoHandAnim > 0) {
        // G 鍵「巨鵝冰彈」雙手高舉過頭全力前推投擲動畫！
        const t2 = 1 - fpTwoHandAnim;
        const liftY = t2 < 0.35 ? (0.34 * (t2 / 0.35)) : (0.34 - 0.56 * ((t2 - 0.35) / 0.65));
        const pushZ = t2 < 0.35 ? (0.14 * (t2 / 0.35)) : (0.14 - 0.52 * ((t2 - 0.35) / 0.65));
        const tiltX = t2 < 0.35 ? (0.95 * (t2 / 0.35)) : (0.95 - 1.95 * ((t2 - 0.35) / 0.65));
        fpLeftGrp.position.lerp(new THREE.Vector3(-0.28, -0.18 + liftY, -0.48 + pushZ), 0.42);
        fpRightGrp.position.lerp(new THREE.Vector3( 0.28, -0.18 + liftY, -0.48 + pushZ), 0.42);
        fpLeftGrp.rotation.x = tiltX;
        fpRightGrp.rotation.x = tiltX;
        fpRightGrp.rotation.z = 0;
      } else {
        fpLeftGrp.rotation.x = 0;
        // 與第三人稱完全同步的三段式「高舉過肩甩丟」動畫（共用 player.throwAnim！）
        const t = player.throwAnim > 0 ? (1 - player.throwAnim) : 0;
        let throwX = 0, throwY = 0, throwZ = 0, throwRotX = 0, throwRotZ = 0, leftCounterZ = 0;
        if (player.throwAnim > 0) {
          if (t < 0.25) {
            const k = t / 0.25;
            throwY = 0.20 * k;
            throwZ = 0.16 * k;
            throwRotX = 0.65 * k;
          } else if (t < 0.65) {
            const k = (t - 0.25) / 0.40;
            throwX = -0.10 * k;
            throwY = 0.20 - 0.36 * k;
            throwZ = 0.16 - 0.44 * k;
            throwRotX = 0.65 - 1.85 * k;
            throwRotZ = 0.22 * k;
          } else {
            const k = (t - 0.65) / 0.35;
            throwX = -0.10 * (1 - k);
            throwY = -0.16 * (1 - k);
            throwZ = -0.28 * (1 - k);
            throwRotX = -1.20 * (1 - k);
            throwRotZ = 0.22 * (1 - k);
          }
          leftCounterZ = Math.sin(t * Math.PI) * 0.10;
        }
        const chBack = isCharging ? chargeVal * 0.16 : 0;
        fpLeftGrp.position.lerp(new THREE.Vector3(-0.38 + bobX, -0.34 - bobY + (isCharging ? 0.06 : 0), -0.52 + leftCounterZ), 0.26);
        fpRightGrp.position.lerp(new THREE.Vector3(0.38 + bobX + throwX, -0.32 - bobY + chBack * 0.95 + throwY, -0.54 + chBack + throwZ), 0.34);
        fpRightGrp.rotation.x = chBack * 3.0 + throwRotX;
        fpRightGrp.rotation.z = throwRotZ;
      }
      const tRel = player.throwAnim > 0 ? (1 - player.throwAnim) : 0;
      const ballHidden = player.throwAnim > 0 && tRel >= 0.28 && tRel < 0.82;
      const targetScale = (Math.floor(player.ammo) > 0 && !ballHidden) ? (1 + chargeVal * 0.5) : 0.001;
      fpBall.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.38);
      fpBallMat.emissiveIntensity = isCharging ? chargeVal * 0.9 : 0;
    }

    // 蓄力拋物線預瞄線與落點圈（長按蓄力或右鍵瞄準時顯示淡淡雪白拋物線＋地面／牆面精準落點環！）
    const showArc = ((isCharging && chargeVal > 0.08) || isADS) && Math.floor(player.ammo) > 0 && !fullMapOpen;
    predDots.forEach(d => d.visible = false);
    if (showArc) {
      const charged = chargeVal >= 0.35;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      dir.y += charged ? 0.04 : 0.09;
      dir.normalize();
      const spd = charged ? 46 : 34;
      const v = dir.clone().multiplyScalar(spd);
      const p0 = player.pos.clone().add(new THREE.Vector3(0, 1.55, 0)).addScaledVector(dir, 0.75);
      const tmpPt = new THREE.Vector3();
      let hitPos = null;
      let lastValidIdx = 0;
      for (let i = 0; i < AIM_ARC_STEPS; i++) {
        const t = i * 0.055;
        const px = p0.x + v.x * t;
        const py = p0.y + v.y * t - 0.5 * 13.5 * t * t;
        const pz = p0.z + v.z * t;
        tmpPt.set(px, py, pz);
        const gh = getGroundHeight(px, pz);
        if (i > 0 && (py <= gh + 0.05 || pointHitsBuilding(tmpPt))) {
          hitPos = new THREE.Vector3(px, Math.max(py, gh + 0.08), pz);
          aimArcPosArr[i * 3] = hitPos.x;
          aimArcPosArr[i * 3 + 1] = hitPos.y;
          aimArcPosArr[i * 3 + 2] = hitPos.z;
          lastValidIdx = i;
          break;
        }
        aimArcPosArr[i * 3] = px;
        aimArcPosArr[i * 3 + 1] = py;
        aimArcPosArr[i * 3 + 2] = pz;
        lastValidIdx = i;
      }
      // 其餘頂點收束到落點，確保 Line 無殘留折線
      const endX = aimArcPosArr[lastValidIdx * 3];
      const endY = aimArcPosArr[lastValidIdx * 3 + 1];
      const endZ = aimArcPosArr[lastValidIdx * 3 + 2];
      for (let j = lastValidIdx + 1; j < AIM_ARC_STEPS; j++) {
        aimArcPosArr[j * 3] = endX; aimArcPosArr[j * 3 + 1] = endY; aimArcPosArr[j * 3 + 2] = endZ;
      }
      aimArcGeo.attributes.position.needsUpdate = true;
      aimArcMat.opacity = isCharging ? (0.32 + chargeVal * 0.42) : 0.48;
      aimArcMat.color.set(charged ? '#e0f2fe' : '#f8fafc');
      aimArcLine.visible = true;
      const ringPt = hitPos || new THREE.Vector3(endX, Math.max(endY, getGroundHeight(endX, endZ) + 0.08), endZ);
      aimRingGrp.position.copy(ringPt);
      const pulse = charged ? (1.05 + Math.sin(now * 0.014) * 0.12) : 0.85;
      aimRingGrp.scale.setScalar(pulse);
      aimRingOuter.material.opacity = isCharging ? (0.45 + chargeVal * 0.40) : 0.65;
      aimRingGrp.visible = true;
    } else {
      aimArcLine.visible = false;
      aimRingGrp.visible = false;
    }

    // 每 0.4 秒更新目前位置地標
    locCheckAccum += dt;
    if (locCheckAccum > 0.4) {
      locCheckAccum = 0;
      document.getElementById('location-text').textContent = getNearestLandmark(player.pos.x, player.pos.z);
    }
  } else {
    aimArcLine.visible = false;
    aimRingGrp.visible = false;
    const warmPill = document.getElementById('warmth-shop-pill');
    if (warmPill) warmPill.classList.add('hidden');
    player.respawnTimer -= dt;
    if (player.respawnTimer <= 0) {
      player.alive = true; player.warmth = 100; player.ammo = player.maxAmmo;
      const [sx, sz] = getSafeBaseSpawn(blueBaseZone, 3.2);
      player.pos.set(sx, getGroundHeight(sx, sz), sz);
      resolveHorizontalCollisions(player.pos, 0.7);
    }
  }

  // 8v8 戰術升級 AI（低溫撤退回主堡／溫暖店家、交戰左右側移閃避、繞障防卡牆、閃避暴走霸王鵝、雙主堡協同推進！）
  for (const f of fighters) {
    if (f.isPlayer) continue;
    if (!f.alive) {
      f.mesh.visible = false;
      f.respawnTimer -= dt;
      if (f.respawnTimer <= 0) {
        f.alive = true; f.warmth = 100; f.ammo = 5; f.maxAmmo = 5; f.isPackingSnow = false; f.mesh.visible = true;
        const homeBase = f.team === 'blue' ? blueBaseZone : orangeBaseZone;
        const [sx, sz] = getSafeBaseSpawn(homeBase, 6.0);
        f.pos.set(sx, getGroundHeight(sx, sz), sz);
        resolveHorizontalCollisions(f.pos, 0.7);
        f.wp = pickBaseTacticalWaypoint(f.team);
        f.tacticState = 'advance'; f.avoidTimer = 0;
      }
      continue;
    }

    const diff = getDiff();
    const myBase = f.team === 'blue' ? blueBaseZone : orangeBaseZone;

    // 溫暖店家／主堡回溫（AI 同樣可進店家或退回主堡取暖！）
    if (f.warmth < f.maxWarmth) {
      const atMyBase = Math.hypot(f.pos.x - myBase.spawn.x, f.pos.z - myBase.spawn.z) < 9.5;
      const atShop = WARMTH_SHOPS.some(sh => Math.hypot(f.pos.x - sh.x, f.pos.z - sh.z) < sh.r);
      if (atShop) f.warmth = Math.min(f.maxWarmth, f.warmth + 11.0 * dt);
      else if (atMyBase) f.warmth = Math.min(f.maxWarmth, f.warmth + 8.0 * dt);
    }

    // 戰術狀態切換：低保暖值 (<38) 主動撤退至最近的己方主堡或溫暖店家；回溫至 >=75 恢復進攻
    if (f.warmth < 38 && f.tacticState !== 'retreat') {
      f.tacticState = 'retreat';
      let bestSpot = [myBase.spawn.x, myBase.spawn.z];
      let bestD = Math.hypot(myBase.spawn.x - f.pos.x, myBase.spawn.z - f.pos.z);
      for (const sh of WARMTH_SHOPS) {
        const d = Math.hypot(sh.x - f.pos.x, sh.z - f.pos.z);
        if (d < bestD) { bestD = d; bestSpot = [sh.x, sh.z]; }
      }
      f.wp = bestSpot; f.wpTimer = 0;
    } else if (f.tacticState === 'retreat' && f.warmth >= 75) {
      f.tacticState = 'advance';
      f.wp = pickBaseTacticalWaypoint(f.team); f.wpTimer = 0;
    }

    // 偵測範圍內最近敵人
    let target = null, bestD = diff.aiRange;
    for (const o of fighters) {
      if (o.team === f.team || !o.alive) continue;
      const d = f.pos.distanceTo(o.pos);
      if (d < bestD) { bestD = d; target = o; }
    }

    // 偵測是否有暴走中興湖霸王鵝貼身追擊（< 7.5m 時優先拉開距離！）
    let threatGoose = null, gooseD = 7.5;
    for (const g of liveGeese) {
      if (g.onIsland || g.state !== 'chase') continue;
      const gd = Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z);
      if (gd < gooseD) { gooseD = gd; threatGoose = g; }
    }

    // 計算戰術移動向量（逃鵝 ＞ 交戰側移控距 ＞ 撤退／推進路點 ＋ 智慧繞障）
    f.strafeTimer = (f.strafeTimer || 1.2) - dt;
    if (f.strafeTimer <= 0) {
      f.strafeTimer = 1.0 + Math.random() * 1.4;
      f.strafeDir = (f.strafeDir || 1) * -1;
    }
    f.avoidTimer = Math.max(0, (f.avoidTimer || 0) - dt);

    // AI 與玩家相同規則：最多攜帶 5 顆雪球，用完或空檔時必須「完全靜止原地」才能逐漸做雪球補充！
    if (typeof f.ammo !== 'number') { f.ammo = 5; f.maxAmmo = 5; }
    const aiNearSupply = Math.hypot(f.pos.x - myBase.spawn.x, f.pos.z - myBase.spawn.z) < 9.5 ||
      supplyPoints.some(sp => Math.hypot(f.pos.x - sp.x, f.pos.z - sp.z) < sp.r);
    if (threatGoose) {
      f.isPackingSnow = false; // 遇霸王鵝貼身優先逃跑
    } else if (Math.floor(f.ammo) <= 0) {
      f.isPackingSnow = true;  // 沒雪球了 → 必須停步原地做雪球
    } else if (!target && f.ammo < 2.0) {
      f.isPackingSnow = true;  // 脫戰空檔主動停步補滿雪球
    }

    let dirX = 0, dirZ = 0, moveSpeed = diff.aiSpeed;
    if (f.isPackingSnow) {
      // 靜止原地做雪球（不移動，速率與玩家完全一致！）
      f.ammo = Math.min(f.maxAmmo, f.ammo + dt * (aiNearSupply ? 2.2 : 1.15));
      if (f.ammo >= f.maxAmmo || (target && Math.floor(f.ammo) >= 2 && f.ammo >= 2.25)) {
        f.isPackingSnow = false;
      }
    } else if (threatGoose) {
      const gx = f.pos.x - threatGoose.pos.x, gz = f.pos.z - threatGoose.pos.z;
      const gl = Math.hypot(gx, gz) || 1;
      dirX = gx / gl; dirZ = gz / gl;
      moveSpeed = diff.aiSpeed * 1.15;
    } else if (target && f.tacticState !== 'retreat') {
      const dx = target.pos.x - f.pos.x, dz = target.pos.z - f.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const nx = dx / dist, nz = dz / dist;
      const sx = -nz * (f.strafeDir || 1), sz = nx * (f.strafeDir || 1);
      // 交戰時保持理想射程（14m~26m）並左右橫移閃避雪球！
      const push = dist > 26 ? 0.65 : (dist < 13 ? -0.55 : 0.12);
      dirX = nx * push + sx * 0.85;
      dirZ = nz * push + sz * 0.85;
      const dl = Math.hypot(dirX, dirZ) || 1;
      dirX /= dl; dirZ /= dl;
      moveSpeed = diff.aiSpeed * 0.94;
    } else {
      const dxW = f.wp[0] - f.pos.x, dzW = f.wp[1] - f.pos.z;
      const distW = Math.hypot(dxW, dzW);
      f.wpTimer += dt;
      if (distW < 4.5 || f.wpTimer > 9.5) {
        if (f.tacticState !== 'retreat') {
          f.wp = pickBaseTacticalWaypoint(f.team);
          f.wpTimer = 0;
        }
      } else {
        dirX = dxW / distW; dirZ = dzW / distW;
        if (f.tacticState === 'retreat') moveSpeed = diff.aiSpeed * 1.08;
      }
    }

    // 繞障偏轉：若剛被牆面／建築／車輛阻擋，切線偏轉 ±75° 繞行
    if (f.avoidTimer > 0 && (dirX !== 0 || dirZ !== 0)) {
      const ang = Math.atan2(dirX, dirZ) + (f.avoidSign || 1) * 1.28;
      dirX = Math.sin(ang); dirZ = Math.cos(ang);
    }

    const prevX = f.pos.x, prevZ = f.pos.z;
    if (dirX !== 0 || dirZ !== 0) {
      const nx = f.pos.x + dirX * moveSpeed * dt;
      const nz = f.pos.z + dirZ * moveSpeed * dt;
      if (!isInLakeWater(nx, nz)) {
        f.pos.x = nx; f.pos.z = nz;
      } else {
        f.avoidTimer = 1.0; f.avoidSign = (f.avoidSign || 1) * -1;
      }
      f.yaw = Math.atan2(dirX, dirZ);
    }
    f.pos.y = getGroundHeight(f.pos.x, f.pos.z);
    resolveHorizontalCollisions(f.pos, 0.65);

    const moved = Math.hypot(f.pos.x - prevX, f.pos.z - prevZ);
    if ((dirX !== 0 || dirZ !== 0) && moved < moveSpeed * dt * 0.22) {
      f.avoidTimer = 1.1;
      f.avoidSign = Math.random() < 0.5 ? 1 : -1;
    }

    // 交戰射擊（必須有雪球且未在靜止做雪球時才能丟出，每次消耗 1 顆！）
    if (target && !f.isPackingSnow && Math.floor(f.ammo) > 0) {
      const dx = target.pos.x - f.pos.x, dz = target.pos.z - f.pos.z;
      f.yaw = Math.atan2(dx, dz);
      f.fireCd -= dt;
      if (f.fireCd <= 0) {
        f.fireCd = diff.fireMin + Math.random() * diff.fireRand;
        const aim = target.pos.clone().sub(f.pos).normalize();
        aim.y += Math.min(0.32, bestD * 0.0085);
        aim.x += (Math.random() - 0.5) * diff.spread;
        aim.z += (Math.random() - 0.5) * diff.spread;
        aim.normalize();
        const dmg = f.team === 'orange' ? diff.enemyDmg : diff.allyDmg;
        fireSnowball(f, aim, 30 + (selectedDiffIdx * 2.5), dmg, false);
        f.ammo = Math.max(0, Math.floor(f.ammo) - 1);
        f.throwAnim = 1.0;
      }
    }

    f.mesh.position.copy(f.pos);
    f.mesh.rotation.y = f.yaw;
    animateFighterRig(f, dt, now, moved > 0.01 ? moveSpeed : 0);
  }

  // 雪球物理、建築阻擋與命中判定
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    const prevPos = p.pos.clone();
    p.life += dt;
    p.vel.y -= p.gravity * dt;
    p.pos.addScaledVector(p.vel, dt);
    p.mesh.position.copy(p.pos);
    if (p.isDuck) p.mesh.lookAt(p.pos.clone().add(p.vel));

    // 雙點採樣防穿鑿：檢查中點與終點，確保高速蓄力雪球不會穿過灌木、腳踏車、滑板車、機車或薄牆！
    const midPos = prevPos.clone().add(p.pos).multiplyScalar(0.5);
    let remove = p.life > 4.5 || p.pos.y <= getGroundHeight(p.pos.x, p.pos.z) || pointHitsBuilding(midPos) || pointHitsBuilding(p.pos);

    if (!remove) {
      for (const f of fighters) {
        if (!f.alive || f.team === p.team) continue;
        const hitR = p.isDuck ? 1.7 : 0.95;
        const isLow = f.isCrouching || f.slideTimer > 0;
        const hitCenterY = f.pos.y + (isLow ? 0.65 : 1.1);
        const hitHalfH = isLow ? 0.78 : 1.25;
        if (Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z) < hitR && Math.abs(p.pos.y - hitCenterY) < hitHalfH) {
          remove = true;
          applyDamage(f, p.owner, p.damage);
          break;
        }
      }
    }
    // 雪球打到中興湖白鵝 → 白鵝無敵且立刻暴走狂追丟雪球的人！
    if (!remove) {
      for (const g of liveGeese) {
        if (g.onIsland) continue;
        if (Math.hypot(p.pos.x - g.pos.x, p.pos.z - g.pos.z) < 0.95 && Math.abs(p.pos.y - (g.pos.y + 0.7)) < 1.0) {
          remove = true;
          g.target = p.owner;
          g.state = 'chase';
          g.rageTimer = 10.0;
          g.honkCd = 0.8;
          const dP = g.pos.distanceTo(player.pos);
          if (dP < 55) sfx.playGooseHonk(Math.max(0.4, 1 - dP / 58), true);
          if (p.owner && p.owner.isPlayer) addKillFeed('🦢 你砸到中興湖白鵝了！牠暴走追過來了！！', false);
          break;
        }
      }
    }

    if (remove) {
      if (p.isDuck) {
        sfx.playExplosion();
        spawnBurst(p.pos, 28, '#fef08a', 11.5);
        fighters.forEach(f => {
          if (!f.alive || f.team === p.team) return;
          if (f.pos.distanceTo(p.pos) < 9.5) applyDamage(f, p.owner, 55);
        });
      } else {
        spawnBurst(p.pos, 7, '#ffffff', 5.5);
        const distToPlayer = p.pos.distanceTo(player.pos);
        if (distToPlayer < 45) sfx.playSplat(distToPlayer);
      }
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
    }
  }

  // 粒子更新
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    pt.vel.y -= 14 * dt;
    pt.mesh.position.addScaledVector(pt.vel, dt);
    pt.mesh.material.opacity = Math.max(0, pt.life / pt.maxLife);
    if (pt.life <= 0) { scene.remove(pt.mesh); particles.splice(i, 1); }
  }

  // HUD 更新
  const mins = Math.floor(timeLeft / 60);
  const secs = Math.floor(timeLeft % 60);
  document.getElementById('timer-text').textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  document.getElementById('score-blue').textContent = blueScore;
  document.getElementById('score-orange').textContent = orangeScore;
  document.getElementById('bar-warmth').style.width = `${Math.max(0, player.warmth)}%`;
  document.getElementById('bar-stamina').style.width = `${Math.max(0, player.stamina)}%`;
  document.getElementById('ammo-cur').textContent = Math.floor(player.ammo);
  const mAmmo = document.getElementById('m-ammo-cur');
  if (mAmmo) mAmmo.textContent = Math.floor(player.ammo);
  document.getElementById('ammo-state-text').textContent = isPackingSnow
    ? '做雪球中…'
    : ((keys['KeyR'] || touchPackHeld) && !playerIsStationary && player.ammo < player.maxAmmo
      ? '需靜止做雪球'
      : (Math.floor(player.ammo) === 0 ? '靜止按R做雪球' : '雪球'));
  const duckTxt = duckCooldown > 0
    ? (playerIsStationary ? `靜止 ${Math.ceil(duckCooldown)}s` : `停留 ${DUCK_CD_MAX}s`)
    : '就緒';
  document.getElementById('duck-cd-text').textContent = duckTxt;
  const mGoose = document.getElementById('m-goose-cd');
  if (mGoose) mGoose.textContent = duckCooldown > 0 ? `${Math.ceil(duckCooldown)}s` : '巨鵝';
  document.getElementById('duck-badge').textContent = duckCooldown > 0 ? '0' : '1';

  if (frostAlpha > 0) {
    frostAlpha = Math.max(0, frostAlpha - dt * 1.4);
    document.getElementById('frost-vignette').style.opacity = frostAlpha;
  }
  if (hitmarkerTimer > 0) {
    hitmarkerTimer = Math.max(0, hitmarkerTimer - dt);
    document.getElementById('hitmarker').style.opacity = hitmarkerTimer > 0 ? 1 : 0;
  }
  updateHitDirectionArcs(dt);

  drawMinimap();
  if (fullMapOpen) drawFullMap();
  renderer.render(scene, camera);
}

function applyDamage(target, attacker, amount) {
  if (!target.alive) return;
  target.warmth -= amount;
  target.flinchTimer = 1.0;
  if (target.isPlayer) {
    frostAlpha = Math.min(0.85, frostAlpha + 0.45);
    if (attacker && attacker.pos) spawnHitDirectionArc(attacker.pos);
    sfx.playHurt();
  } else {
    const dToPlayer = target.pos.distanceTo(player.pos);
    if ((attacker && attacker.isPlayer) || dToPlayer < 45) {
      sfx.playEnemyScream(target.warmth <= 0, attacker && attacker.isPlayer ? Math.min(18, dToPlayer) : dToPlayer);
    }
  }
  if (attacker && attacker.isPlayer) {
    hitmarkerTimer = 0.16;
    sfx.playHit(target.warmth <= 0);
  }
  if (target.warmth <= 0) {
    target.warmth = 0;
    target.alive = false;
    target.respawnTimer = 3.0;
    target.deaths += 1;
    if (attacker) attacker.kills += 1;
    spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 22, '#e0f2fe', 8.5);
    if (attacker && attacker.team === 'blue') {
      blueScore += 1;
      addKillFeed(`${attacker.name} 凍僵了 ${target.name}！`, true);
    } else {
      orangeScore += 1;
      addKillFeed(`${attacker ? attacker.name : '紅隊'} 凍僵了 ${target.name}！`, false);
    }
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);
