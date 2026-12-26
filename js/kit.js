// 建模工具箱：材質、基本形狀、貼圖、房間外殼、共用家具。三間實驗室都從這裡取用。
import * as THREE from 'three';

const C = {
  wall: 0x989ca1, floorEdge: 0x3a3e43, pipe: 0xcfd4da, joint: 0x23262b, white: 0xf6f6f3,
  blue: 0x1f63d6, pink: 0xf0a3c4, black: 0x1c1d20, wood: 0xb98755, woodLight: 0xd9b98c,
  green: 0x2fb35a, teal: 0x4ed3c0, steel: 0xb9c0c8, card: 0xc49a6c, yellow: 0xf2c230,
};
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
const mat = {
  wall: std(C.wall, { roughness: 0.95 }), pipe: std(C.pipe, { roughness: 0.35, metalness: 0.6 }),
  joint: std(C.joint), white: std(C.white, { roughness: 0.55 }), ball: std(0xffffff, { roughness: 0.4 }),
  blue: std(C.blue, { roughness: 0.5 }), blueDark: std(0x174aa3, { roughness: 0.5 }), pink: std(C.pink), black: std(C.black, { roughness: 0.5 }),
  wood: std(C.wood), woodLight: std(C.woodLight), green: std(C.green, { roughness: 0.6 }), teal: std(C.teal, { roughness: 0.9 }),
  steel: std(C.steel, { roughness: 0.4, metalness: 0.5 }), card: std(C.card, { roughness: 0.95 }), yellow: std(C.yellow),
  cream: std(0xeadfbd), rail: std(0x9aa2ab, { roughness: 0.4, metalness: 0.5 }), red: std(0xd4262c, { roughness: 0.4 }),
  grey: std(0xd7dade, { roughness: 0.6 }), greyDark: std(0x3a3f47, { roughness: 0.6 }), screen: std(0x0d1420, { roughness: 0.2, metalness: 0.3 }),
  chairGreen: std(0x9fca3c), chairBlue: std(0x2a4fa8), belt: std(0x1f6b45, { roughness: 0.9 }), top: std(0xe9e6df, { roughness: 0.6 }),
  robotDark: std(0x2b2e34, { roughness: 0.45, metalness: 0.3 }), robotCap: std(0x8f97a3, { roughness: 0.4, metalness: 0.4 }),
  hose: std(0x2e7be0, { roughness: 0.5 }),
};
const UB = new THREE.BoxGeometry(1, 1, 1), UC = new THREE.CylinderGeometry(1, 1, 1, 14), US = new THREE.SphereGeometry(1, 8, 6), UP_ = new THREE.PlaneGeometry(1, 1);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0), FZ = new THREE.Vector3(0, 0, 1);

function box(p, w, h, d, m, x, y, z, sh = true) { const o = new THREE.Mesh(UB, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; }
function cyl(p, r, h, m, x, y, z, axis = 'y', sh = true) { const o = new THREE.Mesh(UC, m); o.scale.set(r, h, r); o.position.set(x, y, z); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; }
function ball(p, r, m, x, y, z) { const o = new THREE.Mesh(US, m); o.scale.setScalar(r); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }
function pipe(p, a, b, m = mat.pipe, r = 0.014) { _a.fromArray(a); _b.fromArray(b); _d.subVectors(_b, _a); const len = _d.length(); const o = new THREE.Mesh(UC, m); o.scale.set(r, len, r); o.position.copy(_a).addScaledVector(_d, 0.5); o.quaternion.setFromUnitVectors(UPV, _d.normalize()); o.receiveShadow = true; p.add(o); return o; }
function beam(p, a, b, w, h, m) { _a.fromArray(a); _b.fromArray(b); _d.subVectors(_b, _a); const len = _d.length(); const o = new THREE.Mesh(UB, m); o.scale.set(w, h, len); o.position.copy(_a).addScaledVector(_d, 0.5); o.quaternion.setFromUnitVectors(FZ, _d.normalize()); o.receiveShadow = true; p.add(o); return o; }
function plane(p, w, h, m, x, y, z, ry = 0) { const o = new THREE.Mesh(UP_, m); o.scale.set(w, h, 1); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; p.add(o); return o; }
function tex(w, h, draw, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t; }
const texMat = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, ...o });

/* 貼圖 */
const tileTex = (rx, rz) => tex(128, 128, (g, w, h) => { g.fillStyle = '#dcd7ca'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c0baab'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, [rx, rz]);
const blindTex = (ry) => tex(32, 64, (g, w, h) => { g.fillStyle = '#e4e6e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c3c8cd'; g.fillRect(0, h - 10, w, 10); }, [1, ry]);
const woodTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#b88a5a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ad7f50' : '#c2956a'; g.fillRect(i * 32, 0, 30, h); } }, [2, 1]);
function posterTex(title, kind) {
  return tex(256, 356, (g, w, h) => {
    g.fillStyle = '#fbfcfe'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b67c9'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#1f4fa8'; g.fillRect(8, 8, w - 16, 44); g.fillStyle = '#fff'; g.font = 'bold 24px sans-serif'; g.textBaseline = 'middle'; g.fillText(title, 18, 31);
    g.strokeStyle = '#d2382f'; g.fillStyle = '#d2382f'; g.lineWidth = 3;
    if (kind === 0) { for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { g.strokeRect(26 + i * 54, 80 + r * 60, 38, 30); if (i < 3) { g.beginPath(); g.moveTo(66 + i * 54, 95 + r * 60); g.lineTo(78 + i * 54, 95 + r * 60); g.stroke(); } } }
    else if (kind === 1) { for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(70 + i * 56, 90 + r * 36, 11, 0, 7); g.stroke(); } g.strokeRect(34, 66, 180, 110); }
    else { g.strokeRect(30, 70, 60, 34); g.strokeRect(160, 70, 60, 34); g.strokeRect(95, 130, 60, 34); g.beginPath(); g.moveTo(90, 87); g.lineTo(160, 87); g.moveTo(125, 104); g.lineTo(125, 130); g.stroke(); }
    g.fillStyle = '#9fb2cf'; g.fillRect(24, 206, w - 48, 110); g.fillStyle = '#e9eef6'; g.fillRect(30, 212, w - 60, 98); g.fillStyle = '#6f86ab'; for (let i = 0; i < 4; i++) g.fillRect(40 + i * 46, 262, 34, 12);
  });
}
const numTex = (n) => tex(96, 96, (g, w, h) => { g.fillStyle = '#1f4fc4'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 72px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 4); });

/* ───────── 房間外殼：牆面只在鏡頭位於室內側時顯示 ───────── */
function shell(g, W, D, H, floorMat) {
  box(g, W + 0.5, 0.3, D + 0.5, std(C.floorEdge), 0, -0.16, 0, false);
  const fl = new THREE.Mesh(UP_, floorMat); fl.scale.set(W, D, 1); fl.rotation.x = -Math.PI / 2; fl.position.y = 0; fl.receiveShadow = true; g.add(fl);
  const walls = { n: new THREE.Group(), s: new THREE.Group(), e: new THREE.Group(), w: new THREE.Group() };
  plane(walls.n, W, H, mat.wall, 0, H / 2, -D / 2, 0);
  plane(walls.s, W, H, mat.wall, 0, H / 2, D / 2, Math.PI);
  plane(walls.w, D, H, mat.wall, -W / 2, H / 2, 0, Math.PI / 2);
  plane(walls.e, D, H, mat.wall, W / 2, H / 2, 0, -Math.PI / 2);
  for (const k in walls) g.add(walls[k]);
  const ceil = new THREE.Group();
  const cp = new THREE.Mesh(UP_, std(0xfafafa)); cp.scale.set(W, D, 1); cp.rotation.x = Math.PI / 2; cp.position.y = H; ceil.add(cp);
  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let x = -W / 2 + 1.8; x < W / 2 - 1; x += 3) for (let z = -D / 2 + 1.6; z < D / 2 - 1; z += 2.8) { const l = new THREE.Mesh(UP_, glow); l.scale.set(1.2, 0.6, 1); l.rotation.x = Math.PI / 2; l.position.set(x, H - 0.01, z); ceil.add(l); }
  g.add(ceil);
  g.userData.shell = { W, D, H, walls, ceil };
  return { walls, ceil };
}

/* ───────── 共用家具 ───────── */
function chair(p, x, z, ry, m) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry;
  cyl(c, 0.26, 0.03, mat.black, 0, 0.03, 0, 'y', false); cyl(c, 0.03, 0.4, mat.black, 0, 0.24, 0, 'y', false);
  box(c, 0.46, 0.06, 0.44, m, 0, 0.46, 0); box(c, 0.44, 0.42, 0.05, m, 0, 0.78, 0.22);
  p.add(c); return c;
}
function monitor(p, x, y, z, ry = 0, w = 0.54) {
  const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry;
  box(m, 0.2, 0.015, 0.14, mat.black, 0, 0.008, 0, false); box(m, 0.03, 0.14, 0.02, mat.black, 0, 0.08, 0, false);
  box(m, w, w * 0.6, 0.025, mat.black, 0, 0.14 + w * 0.3, 0); plane(m, w - 0.03, w * 0.6 - 0.03, mat.screen, 0, 0.14 + w * 0.3, 0.014);
  p.add(m); return m;
}
function table(p, w, d, h, topMat, x, z, ry = 0, legMat = mat.black) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry;
  box(t, w, 0.04, d, topMat, 0, h - 0.02, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(t, 0.04, h - 0.04, 0.04, legMat, sx * (w / 2 - 0.05), (h - 0.04) / 2, sz * (d / 2 - 0.05), false);
  p.add(t); return t;
}
function instBalls(p, pts, r = 0.026) {
  const im = new THREE.InstancedMesh(US, mat.ball, pts.length); const m4 = new THREE.Matrix4();
  pts.forEach((q, i) => { m4.makeScale(r, r, r); m4.setPosition(q[0], q[1], q[2]); im.setMatrixAt(i, m4); });
  im.receiveShadow = true; p.add(im); return im;
}
/* 傾斜滾輪料架的一層：從後方高處滑到前方低處 */
function flowLevel(s, pts, x0, x1, zb, zf, yb, yf, rails) {
  pipe(s, [x0, yb, zb], [x1, yb, zb]); pipe(s, [x0, yf, zf], [x1, yf, zf]);
  const n = Math.round((zf - zb) / 0.085);
  for (let i = 0; i < rails; i++) {
    const x = x0 + 0.1 + (x1 - x0 - 0.2) * (i / (rails - 1));
    beam(s, [x, yb + 0.02, zb - 0.04], [x, yf + 0.02, zf + 0.04], 0.07, 0.025, mat.rail);
    for (let k = 0; k <= n; k++) { const t = k / n; for (const dx of [-0.018, 0.018]) pts.push([x + dx, yb + (yf - yb) * t + 0.04, zb + (zf - zb) * t]); }
  }
}
function hoseReel(p, x, z, H) {
  const r = new THREE.Group(); r.position.set(x, 0, z);
  box(r, 0.06, 0.3, 0.06, mat.black, 0, H - 0.15, 0, false); cyl(r, 0.3, 0.16, mat.hose, 0, H - 0.5, 0, 'x'); cyl(r, 0.1, 0.18, mat.black, 0, H - 0.5, 0, 'x', false);
  box(r, 0.12, 0.14, 0.14, mat.black, 0, H - 0.82, 0.1, false);
  pipe(r, [0, H - 0.86, 0.1], [0, H - 1.25, 0.1], mat.hose, 0.012); box(r, 0.05, 0.06, 0.05, mat.yellow, 0, H - 1.28, 0.1, false);
  p.add(r);
}
function projector(p, x, z, H, ry = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; box(g, 0.05, 0.3, 0.05, mat.grey, 0, H - 0.15, 0, false); box(g, 0.42, 0.13, 0.32, mat.white, 0, H - 0.36, 0); cyl(g, 0.045, 0.04, mat.black, 0.1, H - 0.36, 0.17, 'z', false); p.add(g); }
function door(wallGroup, x, z, ry) { plane(wallGroup, 0.98, 2.12, std(0x9aa1a8), x, 1.06, z, ry); const k = plane(wallGroup, 0.3, 0.14, new THREE.MeshBasicMaterial({ color: 0x1fae5b }), x, 2.4, z, ry); return k; }


/* ───────── 合併：同一種材質的靜態零件併成一個模型，每一格要畫的次數從幾百次降到幾十次 ───────── */
function mergeInto(parent, meshes) {
  const inv = parent.matrixWorld.clone().invert(), m = new THREE.Matrix4(), by = new Map();
  for (const o of meshes) { const k = o.material.uuid + o.castShadow + o.receiveShadow; (by.get(k) || by.set(k, []).get(k)).push(o); }
  for (const list of by.values()) {
    if (list.length < 2) continue;
    let nv = 0, ni = 0; for (const o of list) { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let v = 0, k = 0;
    for (const o of list) {
      const g = o.geometry.clone().applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)); pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); uv.set(g.attributes.uv.array, v * 2);
      for (const x of g.index.array) idx[k++] = x + v; v += g.attributes.position.count; g.dispose(); o.removeFromParent();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const o = new THREE.Mesh(g, list[0].material); o.castShadow = list[0].castShadow; o.receiveShadow = list[0].receiveShadow; parent.add(o);
  }
}
const mergeable = o => o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.geometry.index;
/* room：整間房間。moving：會動的零件（裡面只在同一個關節內合併，關節還是能動）。牆和天花板會個別隱藏，所以各自合併 */
export function bake(room, moving = []) {
  room.updateMatrixWorld(true); const s = room.userData.shell, parts = [...Object.values(s.walls), s.ceil], stop = new Set([...parts, ...moving]);
  const collect = (o, out) => { for (const c of o.children) if (c.visible && !stop.has(c)) { if (mergeable(c)) out.push(c); collect(c, out); } return out; };
  for (const p of parts) mergeInto(p, collect(p, []));
  mergeInto(room, collect(room, []));
  for (const root of moving) { const gs = []; root.traverse(o => { if (o.isGroup) gs.push(o); }); for (const g of gs) mergeInto(g, g.children.filter(mergeable)); }
}
export { C, std, mat, UB, UC, US, UP_, box, cyl, ball, pipe, beam, plane, tex, texMat, tileTex, blindTex, woodTex, posterTex, numTex, shell, chair, monitor, table, instBalls, flowLevel, hoseReel, projector, door };
