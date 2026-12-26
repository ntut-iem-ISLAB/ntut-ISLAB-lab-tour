// 主程式：捲動敘事的 3D 導覽。內容文字在 data/labs.js，各房間的模型在 js/rooms/。
// 整個視窗都是 3D 畫面。往下捲，鏡頭沿著一條路線連續移動：開場 → 每間實驗室的全景 → 每一項設備 → 結尾。
// 每一段的文字直接浮在畫面上，捲到哪裡、演到哪裡。想自己轉動鏡頭可以切到「自由探索」。
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/controls/OrbitControls.js';
import { LABS } from '../data/labs.js';
import * as lean from './rooms/lean.js';
import * as automation from './rooms/automation.js';
import * as robot from './rooms/robot.js';

/* ───────── 基本場景 ───────── */
const $ = (id) => document.getElementById(id);
const app = $('app'), stage = $('stage'), canvas = $('scene'), scroller = $('scroller'), track = $('track');
const pinsEl = $('pins'), storyEl = $('story'), railEl = $('rail'), topEl = $('top'), overEl = $('over'), fadeEl = $('fade'), cueEl = $('cue'), veilEl = $('veil');
let mode = 'story';   // story：跟著捲動看導覽；explore：自由探索
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  $('fallback').style.display = 'grid';
}
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 160);
// 導覽模式下，手指滑動是用來捲動的，不交給鏡頭控制（要先註冊，才會排在 OrbitControls 前面）
scroller.addEventListener('pointerdown', e => { if (mode === 'story' && e.pointerType !== 'mouse') e.stopImmediatePropagation(); }, true);
// 鏡頭控制掛在捲動區上：滑鼠拖曳旋轉、滾輪捲動可以同時存在
const controls = renderer ? new OrbitControls(camera, scroller) : null;
scroller.style.touchAction = 'pan-y';

/* ───────── 燈光與地面 ───────── */
const SKY = 0x0c0d0f; // 和 css/style.css 的 --sky 同色
scene.add(new THREE.HemisphereLight(0xffffff, 0x8d9197, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(7, 13, 9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
scene.add(sun);
const fill = new THREE.DirectionalLight(0xe4ecf5, 0.5); fill.position.set(-8, 6, -6); scene.add(fill);
// 背景是網頁的近黑漸層。地面有兩層：一層透明、專門接影子；一層是模擬軟體那種格線（1 公尺一格、5 公尺一條粗線，X 軸紅、Y 軸綠）
const shadow = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.ShadowMaterial({ opacity: 0.45 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.318; shadow.receiveShadow = true; scene.add(shadow);
scene.fog = new THREE.Fog(SKY, 60, 190);
const grid = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uR: { value: 46 } },
  vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec2 p; uniform float uR;
    float line(vec2 q, float w){ vec2 d = fwidth(q), a = abs(fract(q - .5) - .5) / d; return (1. - min(min(a.x, a.y) / w, 1.)) * (1. - smoothstep(.3, .8, max(d.x, d.y))); }
    void main(){
      float fade = 1. - smoothstep(uR * .34, uR, length(p));
      float a = max(line(p, 1.4) * .38, line(p / 5., 2.) * .8);
      vec3 c = vec3(.74, .78, .83);
      vec2 ax = 1. - smoothstep(vec2(.8), vec2(2.2), abs(p) / fwidth(p));          // ax.y：X 軸（z = 0），ax.x：Y 軸（x = 0）
      c = mix(c, vec3(.35, .82, .42), ax.x); c = mix(c, vec3(1., .35, .32), ax.y); a = max(a, max(ax.x, ax.y) * .95);
      gl_FragColor = vec4(c, a * fade);
    }` }));
grid.rotation.x = -Math.PI / 2; grid.position.y = -0.325; grid.renderOrder = -1; scene.add(grid);

const rooms = { lean: lean.build(), automation: automation.build(), robot: robot.build() }; rooms.twin = rooms.robot;
const UPDATE = { lean: lean.update, automation: automation.update, robot: c => robot.update(c, false), twin: c => robot.update(c, true) };
for (const k in rooms) { rooms[k].visible = false; scene.add(rooms[k]); }
// 房間的外框線：鏡頭在房間外面時才顯示，把隱藏起來的牆也勾出來
for (const g of new Set(Object.values(rooms))) {
  const s = g.userData.shell; s.box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s.W + 0.04, s.H, s.D + 0.04)), new THREE.LineBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.5, fog: false }));
  s.box.position.y = s.H / 2; g.add(s.box);
}

/* ───────── 這趟導覽的每一段 ───────── */
const ORDER = ['lean', 'automation', 'robot', 'twin'];
const TOTAL = ORDER.reduce((n, k) => n + LABS[k].spots.length, 0);
// kind：hero 開場、lab 實驗室全景、spot 一項設備、end 結尾。id 也是網址 # 後面的名字。
const SECS = [{ id: 'top', kind: 'hero', lab: ORDER[0], spot: -1 }];
for (const lab of ORDER) { SECS.push({ id: lab, kind: 'lab', lab, spot: -1 }); LABS[lab].spots.forEach((sp, i) => SECS.push({ id: `${lab}-${i + 1}`, kind: 'spot', lab, spot: i })); }
SECS.push({ id: 'end', kind: 'end', lab: ORDER[ORDER.length - 1], spot: -1 });
const N = SECS.length, indexOf = (id) => SECS.findIndex(s => s.id === id);

const V = (a) => new THREE.Vector3(...a);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pad2 = (n) => String(n).padStart(2, '0');

/* ───────── 文字：每一段一個 <section>，全部疊在一起，捲到才顯示 ───────── */
function zoomPhoto(ph) { stopAuto(); $('zoom-img').src = ph.src; $('zoom-img').alt = ph.caption; $('zoom-cap').textContent = ph.caption; $('zoom').showModal(); }
function buildStory() {
  for (const S of SECS) {
    const L = LABS[S.lab], sec = el('section', 'sec sec-' + S.kind), box = el('div', 'sec-in'), eye = el('p', 'eyebrow');
    sec.dataset.id = S.id; sec.setAttribute('aria-hidden', 'true');
    if (S.kind === 'hero') {
      eye.append(el('b', '', 'NTUT IEM'), el('i', '', '智慧型製造系統實驗室'));
      const cta = el('div', 'cta'), b1 = el('button', 'btn', '開始導覽'), b2 = el('button', 'btn ghost', '自由探索');
      b1.onclick = () => jump(1); b2.onclick = () => setMode('explore'); cta.append(b1, b2);
      box.append(eye, el('h1', 'hl', '走進 ISLab'), el('p', 'body', `本導覽僅涵蓋北科大工管系 ISLab 管轄的三間實驗室：運籌管理、自動化與機械手臂，另含數位雙生研究構想。往下捲，探索 ${TOTAL} 個導覽站。`), cta);
    } else if (S.kind === 'lab') {
      if (S.lab === 'twin') eye.append(el('b', '', 'ISLab 研究構想')); else eye.append(el('b', '', 'ISLab 管理空間 ' + pad2(ORDER.indexOf(S.lab) + 1)), el('span', '', '/ ' + pad2(ORDER.length - 1)));   // 數位雙生不是第四間實驗室
      // 地點那一行在「·」斷開，換行時不會把一個詞切成兩半
      const where = el('p', 'where'); for (const part of L.where.split(/\s*[·・]\s*/)) where.append(el('span', '', part));
      box.append(eye, el('h2', 'hl', L.name), where, el('p', 'body', L.desc), el('p', 'note', L.note));
    } else if (S.kind === 'spot') {
      const sp = L.spots[S.spot];
      eye.append(el('b', '', pad2(S.spot + 1)), el('span', '', '/ ' + pad2(L.spots.length)), el('i', '', L.name));
      box.append(eye, el('h2', 'hl', sp.name), el('p', 'body', sp.text));
      if (sp.photos?.length) {
        const shots = el('div', 'shots');
        for (const ph of sp.photos) { const bt = el('button', 'shot'); bt.type = 'button'; bt.setAttribute('aria-label', '放大照片：' + ph.caption); const im = el('img'); im.src = ph.src; im.alt = ''; im.decoding = 'async'; bt.append(im, el('span', '', ph.caption)); bt.onclick = () => zoomPhoto(ph); shots.append(bt); }
        box.append(shots);
      }
    } else {
      eye.append(el('b', '', 'ISLab 導覽結束'));
      const cta = el('div', 'cta'), b1 = el('button', 'btn', '回到開頭'), b2 = el('button', 'btn', '自由探索'), b3 = el('button', 'btn ghost', '打開目錄');
      b1.onclick = () => jump(0); b2.onclick = () => setMode('explore'); b3.onclick = () => toggleOver(true); cta.append(b1, b2, b3);
      box.append(eye, el('h2', 'hl', 'ISLab 導覽到這裡'), el('p', 'body', '已完成 ISLab 管轄實驗空間與研究構想的導覽。回到開頭再次參觀，或切換自由探索，查看各空間與設備。'), cta);
    }
    S.read = clamp(2 + box.querySelector('.hl').textContent.length / 7 + box.querySelector('.body').textContent.length / 7, 5, 16);     // 讀完這一段大約要幾秒
    sec.append(box); storyEl.append(sec); S.el = sec; S.inEl = box; S.v = -1;
  }
}
// 右側進度：三間實驗室及數位雙生構想，每項設備一格
// 自由探索時，上方一排實驗室按鈕，隨時可以跳到另一間
function buildXlabs() {
  for (const lab of ORDER) { const b = el('button', '', LABS[lab].name.replace(/實驗室$|（.*）$/g, '')); b.type = 'button'; b.dataset.lab = lab; b.onclick = () => jump(indexOf(lab)); $('xlabs').append(b); }
}
function buildRail() {
  for (const lab of ORDER) {
    const g = el('div', 'rail-lab'), name = el('button', 'rail-name', LABS[lab].name.replace(/實驗室$|（.*）$/g, '')), ticks = el('div', 'ticks'), i0 = indexOf(lab);
    g.dataset.lab = lab; name.dataset.i = i0; name.onclick = () => jump(i0);
    LABS[lab].spots.forEach((sp, k) => { const t = el('button', 'tick'); t.dataset.i = i0 + 1 + k; t.setAttribute('aria-label', sp.name); t.onclick = () => jump(i0 + 1 + k); ticks.append(t); });
    g.append(name, ticks); railEl.append(g);
  }
}

/* ───────── 版面量測：每一段的文字佔掉哪裡，3D 主角就放在剩下那一塊的中間 ───────── */
let W = 1, H = 1, LEN = 1;          // 視窗寬高；LEN 是每一段在捲動軸上的長度
let frames = [], poses = [], bare = false;
const tanV = () => Math.tan((W < H ? 50 : 42) * Math.PI / 360);
function frameOf(S, center = bare) {     // center：不管文字，主角放畫面正中間
  const top = topEl.offsetHeight || 0, a = S.inEl, r = railEl.getBoundingClientRect();
  if (center || !a.offsetWidth) return { cx: W / 2, cy: H / 2, hw: W / 2, hh: Math.max(80, H / 2 - (bare ? 0 : 70)) };
  if (a.offsetWidth > W * 0.7) {     // 文字在下方：主角放在文字上面
    const y0 = (r.width > W * 0.5 && r.bottom < H * 0.4) ? r.bottom : top, y1 = a.offsetTop - 12;
    return { cx: W / 2, cy: (y0 + y1) / 2, hw: W / 2, hh: Math.max(70, (y1 - y0) / 2) };
  }
  const x0 = a.offsetLeft + a.offsetWidth + 28, x1 = (r.height > 120 && r.left > W * 0.6) ? r.left - 12 : W - 16;   // 文字在左側：主角放在右邊
  return { cx: (x0 + x1) / 2, cy: H / 2 + top * 0.2, hw: Math.max(90, (x1 - x0) / 2), hh: Math.max(80, H / 2 - top) };
}
// 這一段鏡頭停在哪裡（p）、看哪裡（t）。畫面可用的那一塊越窄，鏡頭退得越遠。
function poseOf(S, fr) {
  const L = LABS[S.kind === 'end' ? 'robot' : S.lab], tv = tanV(), th = tv * fr.hw / (H / 2), tvr = tv * fr.hh / (H / 2);   // 結尾借機械手臂實驗室的全景（數位雙生和它是同一間）
  if (S.kind === 'spot') { const sp = L.spots[S.spot], t = V(sp.look || sp.pos), k = Math.max(1, 0.34 / th, 0.25 / tvr); return { p: V(sp.cam).sub(t).multiplyScalar(k).add(t), t, lab: S.lab, yaw: 0.035, cx: fr.cx, cy: fr.cy }; }
  if (L.near && S.kind === 'lab') { const t = V(L.target), k = Math.max(1, 0.36 / th, 0.3 / tvr); return { p: V(L.cam).sub(t).multiplyScalar(k).add(t), t, lab: S.lab, yaw: 0.04, cx: fr.cx, cy: fr.cy }; }
  // 全景：文字在旁邊時，房間可以比空出來的那一塊再大一點，多出來的往文字那一側放（壓到漸層底下沒關係）
  const wide = Math.min(fr.hw * 1.24, fr.cx), thw = tv * wide / (H / 2), cx = fr.cx - (wide - fr.hw);
  const t = V(L.target), k = Math.max(1, 0.52 / thw, 0.4 / tvr), d = V(L.cam).sub(t).multiplyScalar(k);
  if (S.kind === 'hero') { d.applyAxisAngle(UP, -0.7).multiplyScalar(1.12); d.y *= 0.78; }    // 開場：從側一點、低一點的地方看進來
  if (S.kind === 'end') { d.applyAxisAngle(UP, 0.55).multiplyScalar(1.12); d.y *= 0.85; }     // 結尾：退到房間外，換個角度看整間
  return { p: d.add(t), t, lab: S.lab, yaw: S.kind === 'hero' ? 0.09 : 0.05, cx, cy: fr.cy };
}
const UP = new THREE.Vector3(0, 1, 0);
function layout() {
  const old = LEN, keep = old > 1 ? scroller.scrollTop / old : null;
  W = app.clientWidth || 1; H = app.clientHeight || 1; LEN = Math.max(240, Math.round(H * 0.92));
  track.style.height = `calc(100% + ${(N - 1) * LEN}px)`;
  if (keep != null) { scroller.scrollTop = keep * LEN; autoPos = keep * LEN; if (anim) { anim.from *= LEN / old; anim.to = anim.j * LEN; } }
  frames = SECS.map(S => frameOf(S)); poses = SECS.map((S, j) => Object.assign(poseOf(S, frames[j]), { tt: S.inEl.offsetTop, tr: S.inEl.offsetLeft + S.inEl.offsetWidth }));   // tt、tr：這段文字的上緣和右緣
  for (let i = 0; i < N; i++) {
    const A = poses[i], B = poses[Math.min(N - 1, i + 1)]; A.dist = A.p.distanceTo(B.p); A.turn = tmpA.p.copy(A.t).sub(A.p).angleTo(tmpB.p.copy(B.t).sub(B.p)) * 180 / Math.PI;
    A.ms = clamp(800 + A.dist * 55 + A.turn * 7, 1000, 2200);     // 到下一站花多久：越遠、轉越多就越慢
    const nx = SECS[Math.min(N - 1, i + 1)]; A.dip = A.turn > 66 || !!(nx.kind === 'spot' && LABS[nx.lab].spots[nx.spot].fade);                       // 要轉很多：不硬轉，畫面暗一下直接換角度，比較不會暈
  }
  if (renderer) { renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W < H ? 50 : 42; }
}

/* ───────── 捲動位置 → 畫面 ───────── */
// s 是「第幾段」的小數：整數時那一段的文字完整顯示、鏡頭停在那一站；兩個整數之間鏡頭飛往下一站。
const HOLD = 0.4;                    // 每一段前 40% 鏡頭只慢慢環繞，後 60% 飛往下一站
const tmpA = { p: new THREE.Vector3(), t: new THREE.Vector3() }, tmpB = { p: new THREE.Vector3(), t: new THREE.Vector3() }, q = new THREE.Vector3();
function yawed(out, K, a) { q.copy(K.p).sub(K.t).applyAxisAngle(UP, a); out.p.copy(K.t).add(q); out.t.copy(K.t); return out; }
const goal = { p: new THREE.Vector3(), t: new THREE.Vector3(), cx: 0, cy: 0, tt: 0, tr: 0, fade: 0, lab: ORDER[0] };
function evaluate(s) {
  s = clamp(s, 0, N - 1); let i = Math.min(N - 2, Math.floor(s)), f = s - i;
  const A = poses[i], B = poses[i + 1];
  if (f < HOLD) {
    yawed(goal, A, A.yaw * (2 * f / HOLD - 1)); goal.cx = A.cx; goal.cy = A.cy; goal.tt = A.tt; goal.tr = A.tr; goal.fade = 0; goal.lab = A.lab;
  } else {
    const e0 = (f - HOLD) / (1 - HOLD), e = e0 * e0 * e0 * (e0 * (e0 * 6 - 15) + 10);
    yawed(tmpA, A, A.yaw); yawed(tmpB, B, -B.yaw);
    goal.p.lerpVectors(tmpA.p, tmpB.p, e); goal.t.lerpVectors(tmpA.t, tmpB.t, e);
    goal.p.y += Math.sin(Math.PI * e) * Math.min(0.5, tmpA.p.distanceTo(tmpB.p) * 0.08);     // 飛的途中稍微拉高，比較不會穿過設備
    goal.cx = A.cx + (B.cx - A.cx) * e; goal.cy = A.cy + (B.cy - A.cy) * e; goal.tt = A.tt + (B.tt - A.tt) * e; goal.tr = A.tr + (B.tr - A.tr) * e;
    if (A.dip) { const h = e < 0.5 ? A : B; yawed(goal, h, h === A ? A.yaw : -B.yaw); goal.cx = h.cx; goal.cy = h.cy; }
    const swap = A.lab !== B.lab || A.dip;     // 換實驗室：中途整個畫面淡成背景色，趁這時候換房間
    goal.fade = swap ? sstep(0.16, 0.45, e) * (1 - sstep(0.55, 0.84, e)) : 0; goal.lab = e >= 0.5 ? B.lab : A.lab;
  }
  return goal;
}

/* ───────── 狀態 ───────── */
let sm = 0, cur = -1, shown = null, selected = -1;   // sm：平滑後的捲動位置；cur：目前第幾段；shown：畫面上是哪間實驗室
let animate = !reduceMotion, tween = null, auto = false, autoPos = 0, anim = null, cut = null, cutA = 0;
let free = false, freeAt = 0, ret = 0; const user = { p: new THREE.Vector3(), t: new THREE.Vector3() };  // free：使用者正在自己轉鏡頭
const view = { cx: 0, cy: 0 }; let veilAt = [-1, -1];
let pinEls = [], hashTimer = 0;
const raw = () => clamp(scroller.scrollTop / LEN, 0, N - 1);

function showLab(lab) {
  shown = lab; if (renderer) renderer.shadowMap.needsUpdate = true;
  for (const k in rooms) rooms[k].visible = false; rooms[lab].visible = true;
  pinsEl.textContent = ''; pinEls = [];
  LABS[lab].spots.forEach((sp, i) => { const pin = el('button', 'pin', i + 1); pin.hidden = true; pin.setAttribute('aria-label', sp.name); pin.onclick = () => { const j = indexOf(`${lab}-${i + 1}`); mode === 'explore' ? xgo(j) : jump(j); }; pinsEl.append(pin); pinEls.push(pin); });
}
// 換到另一段時更新：右側進度、網址、自由探索的標籤
function onSection(j) {
  cur = j; const S = SECS[j]; app.dataset.kind = S.kind === 'spot' || LABS[S.lab].near && S.kind === 'lab' ? 'close' : 'open'; selected = S.kind === 'spot' ? S.spot : -1;
  railEl.querySelectorAll('.rail-lab').forEach(g => g.setAttribute('aria-current', g.dataset.lab === S.lab && S.kind !== 'hero' && S.kind !== 'end'));
  railEl.querySelectorAll('.tick').forEach(t => { const i = +t.dataset.i; t.classList.toggle('done', i < j); t.setAttribute('aria-current', i === j); });
  clearTimeout(hashTimer); hashTimer = setTimeout(() => { try { if (location.hash !== '#' + S.id) history.replaceState(null, '', '#' + S.id); } catch (e) { /* 有些環境不給改網址，沒關係 */ } }, 400);   // 停下來才改網址，快速捲動時不會一直改
  const L = LABS[S.lab]; $('xcap-n').textContent = S.kind === 'spot' ? pad2(S.spot + 1) : ''; $('xcap-t').textContent = S.kind === 'spot' ? L.spots[S.spot].name : L.name;
  $('xlabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.dataset.lab === S.lab));
  // 自由探索時，標籤下方放這項設備的實際照片（點了放大）
  const xs = $('xshots'); xs.textContent = '';
  for (const ph of (S.kind === 'spot' && L.spots[S.spot].photos) || []) { const bt = el('button', 'shot'); bt.type = 'button'; bt.setAttribute('aria-label', '放大照片：' + ph.caption); const im = el('img'); im.src = ph.src; im.alt = ''; im.decoding = 'async'; bt.append(im, el('span', '', ph.caption)); bt.onclick = () => zoomPhoto(ph); xs.append(bt); }
  placeShots();
  if (!overEl.hidden) markOver();
}
// 照片列緊貼在標籤下方；標籤換行時跟著往下
function placeShots() { requestAnimationFrame(() => { const c = $('xcap'); $('xshots').style.top = (c.offsetTop + c.offsetHeight + 6) + 'px'; }); }

/* ───────── 跳到某一段 ───────── */
const easeOut = (x) => 1 - (1 - x) * (1 - x);
const easeIO = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function jump(j, instant = false) {
  j = clamp(Math.round(j), 0, N - 1); stopAuto(); anim = null;
  if (mode === 'explore') return xgo(j);
  if (instant) { scroller.scrollTop = j * LEN; sm = j; ret = 0; free = false; cut = null; cutA = 0; return; }
  if (free) { free = false; user.p.copy(camera.position); user.t.copy(controls.target); ret = 1; }     // 自己轉過鏡頭：先滑回路線上
  if (!cut && Math.abs(j - raw()) < 0.002) return;     // 已經在這一段
  if (Math.abs(j - raw()) <= 1.6 && !reduceMotion) anim = { from: scroller.scrollTop, to: j * LEN, j, s: performance.now(), ms: travelMs(raw(), j) };   // 近的：順順地捲過去
  else cut = { j, phase: 'out', s: performance.now() };                                                                              // 遠的：淡出、換位置、淡入
}
function travelMs(a, b) { const lo = Math.min(a, b), hi = Math.max(a, b); let ms = 0; for (let i = Math.floor(lo); i < hi; i++) ms += poses[i].ms * (Math.min(hi, i + 1) - Math.max(lo, i)); return clamp(ms, 700, 2600); }
const aim = () => anim ? anim.j : cut ? cut.j : Math.round(raw());
const next = () => jump(aim() + 1), back = () => jump(aim() - 1);

/* ───────── 自由探索 ───────── */
function fly(p, t, ms = 900) {
  if (!controls) return;
  if (reduceMotion || ms === 0) { tween = null; camera.position.copy(p); controls.target.copy(t); controls.update(); return; }
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: p.clone(), t1: t.clone(), s: performance.now(), ms };
}
function xgo(j) { scroller.scrollTop = j * LEN; sm = j; const S = SECS[j], K = poseOf(S, frameOf(S, true)); if (S.lab !== shown) showLab(S.lab); fly(K.p, K.t, clamp(800 + camera.position.distanceTo(K.p) * 55, 900, 2000)); }
function topView() { const s = rooms[shown].userData.shell, tv = tanV(), th = tv * W / H; fly(new THREE.Vector3(0, s.H + Math.max(s.W / 2 / th, s.D / 2 / tv) * 1.18, 0.01), new THREE.Vector3(0, 0, 0)); }
function setMode(m) {
  if (m === mode) return; mode = m; app.dataset.mode = m; stopAuto(); anim = null; cut = null; cutA = 0;
  $('btn-explore').setAttribute('aria-pressed', m === 'explore');
  scroller.style.overflowY = m === 'explore' ? 'hidden' : ''; scroller.style.touchAction = m === 'explore' ? 'none' : 'pan-y';
  if (controls) { controls.enableZoom = controls.enablePan = m === 'explore'; controls.autoRotate = false; }
  $('tools').querySelector('[data-do="spin"]').setAttribute('aria-pressed', 'false');
  if (m === 'explore') { free = true; xgo(clamp(Math.round(sm), 0, N - 1)); }
  else { tween = null; user.p.copy(camera.position); user.t.copy(controls ? controls.target : goal.t); ret = 1; free = false; scroller.focus({ preventScroll: true }); }
  placeShots();
}
const TOOL = {
  here: () => xgo(clamp(Math.round(sm), 0, N - 1)),
  top: () => { if (controls) controls.autoRotate = false; $('tools').querySelector('[data-do="spin"]').setAttribute('aria-pressed', 'false'); topView(); },
  spin: (b) => { if (!controls) return; controls.autoRotate = !controls.autoRotate; b.setAttribute('aria-pressed', controls.autoRotate); },
  pause: (b) => { animate = !animate; b.setAttribute('aria-pressed', !animate); },
  story: () => setMode('story'),
};
$('tools').querySelectorAll('[data-do]').forEach(b => b.onclick = () => TOOL[b.dataset.do](b));
if (reduceMotion) $('tools').querySelector('[data-do="pause"]').setAttribute('aria-pressed', 'true');

/* ───────── 目錄（縮圖總覽） ───────── */
function buildOver() {
  const head = el('div', 'over-head'), x = el('button', 'act', '關閉'); x.onclick = () => toggleOver(false);
  head.append(el('h2', '', 'ISLab 導覽目錄'), x); overEl.append(head);
  for (const lab of ORDER) {
    const L = LABS[lab], sec = el('section'), h3 = el('h3', '', L.name), grid = el('div', 'grid'), i0 = indexOf(lab);
    h3.append(el('small', '', L.spots.length + (lab === 'twin' ? ' 個步驟' : ' 站')));
    [{ name: '全景' }, ...L.spots].forEach((sp, k) => {
      const bt = el('button'), th = el('div', 'th'), cap = el('span'); bt.dataset.i = i0 + k; th.style.backgroundImage = `url(thumbs/${lab}-${k}.jpg)`;
      if (k) cap.append(el('b', '', k)); cap.append(sp.name);
      bt.append(th, cap); bt.onclick = () => { toggleOver(false); jump(i0 + k); }; grid.append(bt);
    });
    sec.append(h3, grid); overEl.append(sec);
  }
}
function markOver() { overEl.querySelectorAll('.grid button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === cur)); }
function toggleOver(on = overEl.hidden) {
  if (on && !overEl.childElementCount) buildOver();
  overEl.hidden = !on; if (on) stopAuto();
  for (const c of app.children) if (c !== overEl) c.inert = on;     // 目錄開著時，Tab 不會跑到後面的按鈕
  if (on) { markOver(); const c = overEl.querySelector('[aria-current="true"]') || overEl.querySelector('.grid button'); c?.focus({ preventScroll: true }); if (c) { const r = c.getBoundingClientRect(), o = overEl.getBoundingClientRect(); overEl.scrollTop += r.top - o.top - (o.height - r.height) / 2; } } else $('btn-over').focus({ preventScroll: true });
}

/* ───────── 自動播放、提示、按鍵 ───────── */
let toastTimer = 0;
function toast(msg, ms = 2200) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms); }
function setAuto(on) {
  if (on && mode === 'explore') setMode('story');
  if (on && raw() >= N - 1.02) jump(0, true);
  auto = on; autoPos = scroller.scrollTop; anim = null; if (on) { cut = null; cutA = 0; } $('btn-auto').setAttribute('aria-pressed', on); document.body.classList.toggle('is-auto', on);
  toast(on ? '自動播放中，捲動或按任一鍵就停' : '已停止自動播放');
}
const stopAuto = () => { if (auto) setAuto(false); };
function fullscreen() { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => toast('這裡無法切換全螢幕')); } catch (e) { toast('這裡無法切換全螢幕'); } }
$('btn-home').onclick = () => { stopAuto(); if (mode === 'explore') setMode('story'); jump(0); };
$('btn-over').onclick = () => toggleOver();
$('btn-auto').onclick = () => setAuto(!auto);
$('btn-explore').onclick = () => setMode(mode === 'explore' ? 'story' : 'explore');
$('zoom-close').onclick = () => $('zoom').close();
$('zoom').addEventListener('click', e => { if (e.target === $('zoom')) $('zoom').close(); });
// 使用者自己動手捲：停掉自動播放和捲動動畫
for (const ev of ['wheel', 'touchstart']) scroller.addEventListener(ev, () => { stopAuto(); anim = null; }, { passive: true });
scroller.addEventListener('pointerdown', () => stopAuto());
// 手指從按鈕、照片或編號上開始滑，也要能捲（這幾層疊在捲動區上面，原生捲動碰不到）
{ let ty = null, y0 = 0, moved = 0, endAt = 0;
  for (const layer of [storyEl, pinsEl, railEl]) {
    layer.addEventListener('touchstart', e => { ty = y0 = e.touches[0].clientY; moved = 0; }, { passive: true });
    layer.addEventListener('touchmove', e => { if (ty == null || mode !== 'story') return; const y = e.touches[0].clientY; moved = Math.max(moved, Math.abs(y - y0)); scroller.scrollTop += ty - y; ty = y; stopAuto(); anim = null; }, { passive: true });
    layer.addEventListener('touchend', () => { endAt = performance.now(); }, { passive: true });
    layer.addEventListener('click', e => { if (moved > 12 && performance.now() - endAt < 500) { e.stopPropagation(); e.preventDefault(); } moved = 0; }, true);   // 剛剛是在滑，不算點擊
  } }
// 滑鼠停在編號、文字按鈕或右側進度上時，滾輪一樣要能捲
app.addEventListener('wheel', e => { if (mode !== 'story' || !overEl.hidden || scroller.contains(e.target)) return; stopAuto(); anim = null; scroller.scrollTop += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; }, { passive: true });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || $('zoom').open) return;
  const k = e.key, low = k.toLowerCase();
  if (k === 'Escape') { if (!overEl.hidden) toggleOver(false); else if (auto) stopAuto(); else if (mode === 'explore') setMode('story'); return; }
  if (!overEl.hidden && low !== 'o') return;                                   // 目錄開著時，其他按鍵留給它自己捲動和選取
  if (auto && k === ' ') { e.preventDefault(); stopAuto(); return; }
  const onButton = e.target.closest?.('button');
  if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(k) || (k === ' ' && !onButton)) { e.preventDefault(); stopAuto(); if (!e.repeat) next(); }
  else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(k)) { e.preventDefault(); stopAuto(); if (!e.repeat) back(); }
  else if (k === 'Home') { e.preventDefault(); stopAuto(); jump(0); }
  else if (k === 'End') { e.preventDefault(); stopAuto(); jump(N - 1); }
  else if (low === 'o') toggleOver();
  else if (low === 'a') { if (!e.repeat) setAuto(!auto); }
  else if (low === 'e') { if (!e.repeat) setMode(mode === 'explore' ? 'story' : 'explore'); }
  else if (low === 'f') { if (!e.repeat) fullscreen(); }
  else if (k !== 'Shift' && k !== 'Tab' && k !== 'Enter') stopAuto();
  // 維護用：按 P 把目前鏡頭位置印在主控台，方便在 data/labs.js 新增導覽點
  if (k === 'p' && controls) console.log('cam:', camera.position.toArray().map(v => +v.toFixed(2)), 'pos:', controls.target.toArray().map(v => +v.toFixed(2)));
});
addEventListener('hashchange', () => { const j = indexOf(location.hash.slice(1)); if (j >= 0 && j !== aim()) jump(j); });
// 滑鼠停下來幾秒就藏游標；自動播放時連上方和右側的小字也收起來（由 CSS 處理）
let idleTimer = 0;
function awake() { document.body.classList.remove('is-idle'); clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (overEl.hidden) document.body.classList.add('is-idle'); }, 2600); }
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, awake, { capture: true, passive: true }); awake();

/* ───────── 每一格畫面 ───────── */
let pixelRatio = Math.min(devicePixelRatio || 1, 1.75);
buildStory(); buildRail(); buildXlabs(); layout();
if (controls) {
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 0.35; controls.maxDistance = 70; controls.maxPolarAngle = Math.PI * 0.6;
  controls.zoomSpeed = 0.9; controls.rotateSpeed = 0.7; controls.autoRotateSpeed = 0.8; controls.enableZoom = false; controls.enablePan = false;
  controls.addEventListener('start', () => { tween = null; });
  // 導覽模式：真的拖了一小段、而且鏡頭已經停下來，才算自己轉鏡頭；單純點一下不算
  let down = null;
  scroller.addEventListener('pointerdown', e => { down = e.pointerType === 'mouse' && e.button === 0 ? [e.clientX, e.clientY] : null; });
  scroller.addEventListener('pointermove', e => { if (!down || mode !== 'story' || free || !(e.buttons & 1) || Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4 || anim || cut || Math.abs(raw() - sm) > 0.08) return; free = true; freeAt = raw(); });
}
if (renderer) {
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;     // 影子只在需要時重算（換房間、手臂在動）
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
}
const v = new THREE.Vector3(), GAP = 30, pts = [];
// 編號標記在畫面上靠太近時互相推開，免得疊在一起點不到（選到的那一個不動）
function spread() {
  for (let n = 0; n < 4; n++) for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = pts[i], b = pts[j]; if (!a.ok || !b.ok) continue;
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= GAP) continue;
    if (d < 0.01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; }
    const push = (GAP - d) / d, ka = i === selected ? 0 : j === selected ? 1 : 0.5;
    a.x -= dx * push * ka; a.y -= dy * push * ka; b.x += dx * push * (1 - ka); b.y += dy * push * (1 - ka);
  }
}
// 捲到兩段中間（文字已經淡出）就停手：順著剛剛捲的方向補到下一段，免得停在沒有文字的地方
let restRaw = 0, restDir = 1, restAt = 0, touching = false;
for (const ev of ['touchstart', 'touchend', 'touchcancel']) addEventListener(ev, e => { touching = e.touches.length > 0; restAt = performance.now(); }, { capture: true, passive: true });
function settleRest(now, r) {
  if (Math.abs(r - restRaw) > 0.0005) { restDir = r > restRaw ? 1 : -1; restRaw = r; restAt = now; return; }
  if (mode !== 'story' || anim || cut || auto || free || touching || !overEl.hidden || now - restAt < 240) return;
  const d = r - Math.round(r); if (Math.abs(d) < 0.1) return;
  jump(restDir > 0 ? Math.ceil(r) : Math.floor(r)); if (anim) anim.ease = easeOut;     // 一開始就有速度，接得上剛剛的捲動
}
// 座標軸指示：把三個軸轉到鏡頭的方向。場景是 Y 朝上，這裡照機器人慣例標成 Z 朝上
const gz = $('gizmo').querySelector('g'), AX = [['x', 'X', [1, 0, 0]], ['y', 'Y', [0, 0, -1]], ['z', 'Z', [0, 1, 0]]].map(([c, t, d]) => {
  const ns = 'http://www.w3.org/2000/svg', l = document.createElementNS(ns, 'line'), x = document.createElementNS(ns, 'text'); l.setAttribute('class', c); x.setAttribute('class', c); x.textContent = t; gz.append(l, x); return { l, x, d: V(d) };
}), qi = new THREE.Quaternion(), bornAt = performance.now();
let gzKey = '';
function gizmo() {
  qi.copy(camera.quaternion).invert(); const key = qi.toArray().map(n => n.toFixed(3)).join(); if (key === gzKey) return; gzKey = key;
  for (const a of AX) { v.copy(a.d).applyQuaternion(qi); a.l.setAttribute('x2', (v.x * 19).toFixed(1)); a.l.setAttribute('y2', (-v.y * 19).toFixed(1)); a.x.setAttribute('x', (v.x * 27).toFixed(1)); a.x.setAttribute('y', (-v.y * 27).toFixed(1)); }
}
// 預熱：趁開場先把其他房間各畫一次（同一格馬上被正確的畫面蓋掉，看不到），第一次走進去才不會頓
const warm = ORDER.slice(1); let tick = 0;
function warmUp(lab) {
  const was = rooms[shown].visible, culled = []; for (const k in rooms) rooms[k].visible = false; rooms[lab].visible = true;
  const w = rooms[lab].userData.shell, parts = [...Object.values(w.walls), w.ceil], vis = parts.map(p => p.visible); parts.forEach(p => { p.visible = true; });
  UPDATE[lab](clock); rooms[lab].traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
  culled.forEach(o => { o.frustumCulled = true; }); parts.forEach((p, i) => { p.visible = vis[i]; });
  for (const k in rooms) rooms[k].visible = false; rooms[shown].visible = was; UPDATE[shown](clock); renderer.shadowMap.needsUpdate = true;
}
// 裝置跟不上時自動降一點解析度，優先保持順暢
let slowSum = 0, slowN = 0;
function adapt(now, real) {
  if (now - bornAt < 2500 || real > 0.25 || document.hidden) return; slowSum += real; if (++slowN < 45) return;
  if (slowSum / slowN > 0.021 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); }
  slowSum = slowN = 0;
}
let clock = 0, last = performance.now();
function frame(now) {
  const real = Math.max(0, (now - last) / 1000), dt = Math.min(0.05, real); last = now; if (animate) clock += dt;
  // 1. 捲動位置（含自動播放、按鍵的捲動動畫、遠距離跳轉的淡出淡入）
  if (auto) { const i = Math.min(N - 2, Math.floor(autoPos / LEN + 1e-6)), f = autoPos / LEN - i;     // 自動播放：先停著慢慢環繞、讓人把字讀完，再飛往下一站
     autoPos += LEN * Math.min(0.25, real) * (f < 0.18 ? 0.18 / SECS[i].read : 0.82 / (poses[i].ms / 1000 + 0.9));
     scroller.scrollTop = autoPos; if (autoPos >= (N - 1) * LEN) setAuto(false); }
  if (anim) { const k = Math.min(1, (now - anim.s) / anim.ms); scroller.scrollTop = anim.from + (anim.to - anim.from) * (anim.ease || easeIO)(k); if (k >= 1) anim = null; }
  if (cut) {
    const k = (now - cut.s) / (cut.phase === 'out' ? 220 : 460);
    if (cut.phase === 'out') { cutA = Math.min(1, k); if (k >= 1) { scroller.scrollTop = cut.j * LEN; sm = cut.j; ret = 0; free = false; cut.phase = 'in'; cut.s = now; } }
    else { cutA = 1 - Math.min(1, k); if (k >= 1) { cut = null; cutA = 0; } }
  }
  const r = raw(); settleRest(now, r);
  sm = reduceMotion ? r : sm + (r - sm) * (1 - Math.exp(-dt * 10)); if (Math.abs(r - sm) < 0.0004) sm = r;
  if (free && mode === 'story' && Math.abs(r - freeAt) > 0.004) { free = false; user.p.copy(camera.position); user.t.copy(controls.target); ret = 1; }   // 又開始捲了：鏡頭滑回路線上
  const j = clamp(Math.round(sm), 0, N - 1); if (j !== cur) onSection(j);
  // 2. 鏡頭
  const g = evaluate(sm);
  if (mode === 'story' && g.lab !== shown) showLab(g.lab);
  const center = bare || mode === 'explore', a = reduceMotion ? 1 : 1 - Math.exp(-dt * 8);
  view.cx += ((center ? W / 2 : g.cx) - view.cx) * a; view.cy += ((center ? H / 2 : g.cy) - view.cy) * a;
  if (controls) {
    if (tween) { const k = Math.min(1, (now - tween.s) / tween.ms), e = easeIO(k); camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.t0, tween.t1, e); if (k >= 1) tween = null; }
    else if (!free) {
      camera.position.copy(g.p); controls.target.copy(g.t);
      if (ret > 0.002) { ret *= Math.exp(-dt * 3.2); const b = ret * ret * (3 - 2 * ret); camera.position.lerp(user.p, b); controls.target.lerp(user.t, b); } else ret = 0;
    }
    controls.update(); if (camera.position.y < 0.15) camera.position.y = 0.15;
  }
  camera.setViewOffset(W, H, W / 2 - view.cx, H / 2 - view.cy, W, H);     // 把鏡頭的中心移到主角該在的位置（文字旁邊或上方）
  fadeEl.style.opacity = Math.max(mode === 'story' ? g.fade : 0, cutA).toFixed(3);
  // 告訴 CSS 目前這段文字的上緣和右緣，漸層才會剛好墊在文字後面
  const tt = Math.round(g.tt / 6) * 6, tr = Math.round(g.tr / 6) * 6; if (tt !== veilAt[0] || tr !== veilAt[1]) { veilAt = [tt, tr]; veilEl.style.setProperty('--text-top', tt + 'px'); veilEl.style.setProperty('--text-right', tr + 'px'); }
  // 3. 文字：離目前位置近的幾段才顯示，其餘隱藏
  for (let i = 0; i < N; i++) {
    const S = SECS[i], d = sm - i; let vis = 0;
    if (Math.abs(d) < 0.6) vis = d >= 0 ? 1 - sstep(0.2, 0.46, d) : sstep(-0.36, -0.1, d);
    const y = reduceMotion || !vis ? 0 : -d * 110; if (vis === S.v && y === S.y) continue; S.v = vis; S.y = y;
    const live = vis > 0.01, on = vis > 0.6;
    if (live !== S.live) { S.live = live; S.el.classList.toggle('live', live); }
    if (on !== S.on) { S.on = on; S.el.classList.toggle('on', on); S.el.setAttribute('aria-hidden', !on); }
    S.el.style.opacity = vis.toFixed(3); S.inEl.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
  }
  cueEl.classList.toggle('gone', sm > 0.2 || mode !== 'story');
  // 4. 3D
  if (renderer && shown) {
    const s = rooms[shown].userData.shell, c = camera.position;     // 牆面：鏡頭在室外那一側時隱藏，才看得進房間
    s.walls.n.visible = c.z > -s.D / 2; s.walls.s.visible = c.z < s.D / 2; s.walls.w.visible = c.x > -s.W / 2; s.walls.e.visible = c.x < s.W / 2; s.ceil.visible = c.y < s.H;
    s.box.visible = Math.abs(c.x) > s.W / 2 || Math.abs(c.z) > s.D / 2 || c.y > s.H;
    grid.material.uniforms.uR.value = reduceMotion ? 46 : 4 + 42 * easeIO(Math.min(1, (now - bornAt) / 1600));     // 進場時格線由中心往外展開
    gizmo();
    UPDATE[shown](clock);
    if (warm.length && now - bornAt > 250) warmUp(warm.shift());
    if (animate && rooms[shown] === rooms.robot && (tick++ & 1)) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera); adapt(now, real);
    // 5. 編號：全景時全部顯示（可以點），看設備時只留那一個；飛行途中跟著文字一起淡出
    const S = SECS[j], spots = LABS[shown].spots, all = mode === 'explore' || S.kind === 'lab', one = S.kind === 'spot' && S.lab === shown ? S.spot : -1; pts.length = spots.length;
    spots.forEach((sp, i) => { (sp.track ? robot.anchor(sp.track, v) : v.set(...sp.pos)).project(camera); const p = pts[i] || (pts[i] = {}); p.ok = (all || i === one) && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; p.x = v.x * W / 2 + W / 2; p.y = -v.y * H / 2 + H / 2; });
    spread();
    pinsEl.style.opacity = mode === 'explore' ? 1 : Math.max(0, S.v).toFixed(2);
    pts.forEach((p, i) => { const e = pinEls[i]; if (!e) return; if (e.hidden === p.ok) e.hidden = !p.ok; e.classList.toggle('cur', i === one); if (p.ok) e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; });
  }
}
new ResizeObserver(() => { layout(); frame(performance.now()); }).observe(app);
setTimeout(async () => { for (const im of storyEl.querySelectorAll('img')) { try { await im.decode(); } catch (e) { /* 解不了就等顯示時再說 */ } } }, 1200);     // 照片先在背景解碼，捲到時才不會頓
document.fonts?.ready?.then(() => { layout(); });   // 字型載入後文字大小會變，重新量一次
// 從網址的 # 開在指定的那一段
{ const j = indexOf(location.hash.slice(1)); jump(j > 0 ? j : 0, true); const g = evaluate(sm); view.cx = g.cx; view.cy = g.cy; showLab(g.lab); }
// 維護用：測試和製作目錄縮圖時從外面呼叫
window.__tour = {
  ids: SECS.map(s => s.id), jump, frame, setMode, setAuto, scene, camera, cam: () => camera.position.toArray().map(v => +v.toFixed(3)),
  state: () => ({ i: cur, id: SECS[cur]?.id, s: +sm.toFixed(3), raw: +raw().toFixed(3), mode, lab: shown, auto, n: N, free, frames: frames[cur] }),
  settle() { sm = raw(); ret = 0; const g = evaluate(sm); view.cx = bare || mode === 'explore' ? W / 2 : g.cx; view.cy = bare || mode === 'explore' ? H / 2 : g.cy; frame(performance.now()); },
  bare(on) { bare = on; for (const c of app.children) if (c !== stage && c !== scroller) c.style.display = on ? 'none' : ''; layout(); this.settle(); },   // 只留 3D 畫面，鏡頭置中
};
if (!window.__STILL) { const loop = (t) => { frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
