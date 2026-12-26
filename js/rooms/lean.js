// 運籌管理（精實生產）實驗室
import * as THREE from 'three';
import { C, std, mat, UB, UC, US, UP_, box, cyl, ball, pipe, beam, plane, tex, texMat, tileTex, blindTex, woodTex, posterTex, numTex, shell, chair, monitor, table, instBalls, flowLevel, hoseReel, projector, door, bake } from '../kit.js';

const andons = [];
function workstation(num, withTablet = true) {
  const s = new THREE.Group(), pts = [], w = 1.44, x0 = -w / 2, x1 = w / 2, zb = -0.78, zf = 0.14, top = 1.95;
  for (const x of [x0, x1]) { pipe(s, [x, 0, zb], [x, top, zb]); pipe(s, [x, 0, zf], [x, top, zf]); pipe(s, [x, 0.1, zb], [x, 0.1, zf]); pipe(s, [x, top, zb], [x, top, zf]); pipe(s, [x, 0.75, zb], [x, 0.75, zf]); }
  pipe(s, [x0, top, zf], [x1, top, zf]); pipe(s, [x0, top, zb], [x1, top, zb]); pipe(s, [x0, 0.1, zb], [x1, 0.1, zb]); pipe(s, [x0, 0.1, zf], [x1, 0.1, zf]);
  for (const x of [x0, x1]) for (const z of [zb, zf]) for (const y of [0.1, 0.75, top]) box(s, 0.045, 0.05, 0.045, mat.joint, x, y, z, false);
  flowLevel(s, pts, x0, x1, zb, zf, 1.5, 1.36, 5);
  flowLevel(s, pts, x0, x1, zb, zf, 1.14, 1.0, 5);
  flowLevel(s, pts, x0, x1, zb, zf + 0.25, 0.42, 0.56, 4);
  instBalls(s, pts);
  // 料盒
  const tilt = Math.atan2(0.14, 0.92);
  const bins = [[-0.42, 1.44, mat.blue], [-0.1, 1.44, mat.pink], [0.3, 1.44, mat.blue], [-0.32, 1.08, mat.black], [0.2, 1.08, mat.blue], [0.5, 1.08, mat.pink]];
  bins.forEach(([x, y, m], i) => { const b = box(s, 0.26, 0.11, 0.3, m, x, y + 0.03, 0.0 - (i % 2) * 0.12); b.rotation.x = tilt; });
  // 作業檯
  box(s, 1.5, 0.035, 0.62, mat.white, 0, 0.87, 0.5);
  for (const x of [x0, x1]) { pipe(s, [x, 0, 0.76], [x, 0.85, 0.76]); pipe(s, [x, 0.3, zf], [x, 0.3, 0.76]); }
  pipe(s, [x0, 0.3, 0.76], [x1, 0.3, 0.76]);
  box(s, 0.46, 0.2, 0.28, mat.steel, 0.2, 0.2, -0.3);
  // 平板
  if (withTablet) { pipe(s, [0.1, top, zf], [0.1, 1.74, zf + 0.04], mat.joint, 0.012); const t = box(s, 0.36, 0.25, 0.025, mat.white, 0.1, 1.68, zf + 0.07); t.rotation.x = -0.25; const sc = plane(s, 0.3, 0.19, mat.screen, 0.1, 1.68, zf + 0.085); sc.rotation.x = -0.25; }
  // 編號牌
  const nm = texMat(numTex(num), { roughness: 0.6 });
  pipe(s, [-0.5, top, zf], [-0.5, top + 0.16, zf], mat.joint, 0.01);
  box(s, 0.24, 0.24, 0.012, mat.blue, -0.5, top + 0.28, zf, false); plane(s, 0.23, 0.23, nm, -0.5, top + 0.28, zf + 0.008, 0); plane(s, 0.23, 0.23, nm, -0.5, top + 0.28, zf - 0.008, Math.PI);
  // 安燈
  cyl(s, 0.018, 0.34, mat.white, x1, top + 0.17, zf, 'y', false);
  const gm = new THREE.MeshStandardMaterial({ color: 0x1fa64a, emissive: 0x1fff6a, emissiveIntensity: 0.9 }), rm = new THREE.MeshStandardMaterial({ color: 0xc8242a, emissive: 0xff2020, emissiveIntensity: 0.1 });
  cyl(s, 0.034, 0.07, gm, x1, top + 0.47, zf, 'y', false); cyl(s, 0.034, 0.07, rm, x1, top + 0.39, zf, 'y', false); cyl(s, 0.036, 0.02, mat.white, x1, top + 0.515, zf, 'y', false);
  andons.push({ g: gm, r: rm, alert: num === 3 });
  return s;
}
function karakuri(teal = true) {
  const s = new THREE.Group(), pts = [], w = 1.5, x0 = -w / 2, x1 = w / 2, zb = -0.4, zf = 0.4, top = 1.5;
  for (const x of [x0, x1]) { pipe(s, [x, 0.08, zb], [x, top, zb]); pipe(s, [x, 0.08, zf], [x, top, zf]); pipe(s, [x, top, zb], [x, top, zf]); pipe(s, [x, 0.12, zb], [x, 0.12, zf]); for (const z of [zb, zf]) cyl(s, 0.04, 0.08, mat.black, x, 0.04, z, 'x', false); }
  pipe(s, [x0, top, zb], [x1, top, zb]); pipe(s, [x0, top, zf], [x1, top, zf]);
  flowLevel(s, pts, x0, x1, zb, zf, 1.12, 1.0, 5); flowLevel(s, pts, x0, x1, zb, zf, 0.52, 0.64, 5);
  instBalls(s, pts);
  box(s, 0.3, 0.14, 0.34, mat.black, -0.35, 1.13, 0.1); box(s, 0.3, 0.14, 0.34, mat.pink, 0.2, 1.11, 0.2);
  if (teal) { for (const [y, z] of [[1.3, zf + 0.02], [0.86, zf + 0.02]]) { const f = cyl(s, 0.05, w * 0.9, mat.teal, -0.05, y, z, 'x'); f.rotation.y = 0.12; } }
  return s;
}
function binShelf(p, x, z, ry, w = 1.7) {
  const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; const d = 0.5, h = 1.75;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(s, 0.035, h, 0.035, mat.steel, sx * w / 2, h / 2, sz * d / 2, false);
  [0.25, 0.78, 1.3, 1.74].forEach((y, li) => {
    box(s, w, 0.03, d, mat.grey, 0, y, 0);
    if (li < 3) { const n = Math.floor(w / 0.34); for (let i = 0; i < n; i++) { const bx = -w / 2 + 0.2 + i * ((w - 0.4) / (n - 1)); box(s, 0.28, li === 0 ? 0.3 : 0.17, 0.4, (i + li) % 5 === 4 ? mat.blueDark : mat.blue, bx, y + (li === 0 ? 0.17 : 0.1), 0.02); plane(s, 0.14, 0.05, mat.white, bx, y + 0.08, 0.225); } }
  });
  p.add(s); return s;
}
/* ───────── 1. 運籌管理（精實生產）實驗室 ───────── */
function buildLean() {
  const g = new THREE.Group(), W = 12, D = 9, H = 3;
  const { walls } = shell(g, W, D, H, texMat(tileTex(W / 0.45, D / 0.45)));
  // 北牆：百葉窗、窗下木櫃、掛圖
  plane(walls.n, 11, 1.8, texMat(blindTex(30)), 0, 1.85, -D / 2 + 0.02);
  box(g, 9.4, 0.8, 0.5, mat.wood, -0.6, 0.4, -4.22); box(g, 9.5, 0.04, 0.56, mat.top, -0.6, 0.82, -4.2);
  pipe(g, [-5.6, 2.78, -3.85], [5.0, 2.78, -3.85], mat.pipe, 0.016);
  for (const x of [-5.6, -2.1, 1.5, 5.0]) pipe(g, [x, 2.78, -3.85], [x, H, -3.85], mat.pipe, 0.016);
  const pm = [texMat(posterTex('推式／拉式生產', 0)), texMat(posterTex('工作站佈置', 1)), texMat(posterTex('物料流動', 2))];
  for (let i = 0; i < 6; i++) { const m = pm[i % 3]; const o = new THREE.Mesh(UB, [mat.white, mat.white, mat.white, mat.white, m, m]); o.scale.set(0.92, 1.28, 0.02); o.position.set(-4.8 + i * 1.78, 2.1, -3.85); o.castShadow = true; g.add(o); }
  // 西牆：藍色主題牆
  plane(walls.w, 7.6, 2.3, texMat(tex(512, 160, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1d56b8'); gr.addColorStop(1, '#69b6ea'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(250, 60); for (let x = 250; x < 500; x += 16) c.lineTo(x, 60 + ((x / 16) % 5 === 2 ? -26 : (x / 16) % 5 === 3 ? 22 : 0)); c.stroke(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(60, 110); c.lineTo(110, 60); c.lineTo(170, 60); c.lineTo(170, 130); c.lineTo(60, 130); c.fill(); c.fillStyle = '#f5c63c'; c.beginPath(); c.moveTo(120, 40); c.lineTo(200, 40); c.lineTo(215, 70); c.lineTo(135, 70); c.fill(); })), -W / 2 + 0.02, 1.55, 0, Math.PI / 2);
  // 產線：1–4 號工作站（從操作側看由左到右是 4、3、2、1）
  [2.25, 0.75, -0.75, -2.25].forEach((x, i) => { const s = workstation(i + 1); s.position.set(x, 0, 0.6); g.add(s); });
  [[-4.75, -1.3, 5], [-4.75, 0.4, 6]].forEach(([x, z, n]) => { const s = workstation(n); s.position.set(x, 0, z); s.rotation.y = Math.PI / 2; g.add(s); });
  // 卡拉酷力與補料架
  [-3.2, -1.4, 0.4].forEach(x => { const k = karakuri(); k.position.set(x, 0, -3.1); g.add(k); });
  const sup = karakuri(false); sup.position.set(2.5, 0, -3.1); g.add(sup);
  // 南側：模擬倉庫、電視、紙箱
  binShelf(g, 0.6, 4.15, Math.PI); binShelf(g, -3.4, 4.15, Math.PI); binShelf(g, 5.0, 4.15, Math.PI, 1.4);
  for (const x of [-1.4, 2.9]) { box(walls.s, 1.35, 0.78, 0.06, mat.black, x, 1.75, D / 2 - 0.04, false); plane(walls.s, 1.28, 0.71, mat.screen, x, 1.75, D / 2 - 0.075, Math.PI); }
  for (let i = 0; i < 3; i++) { const f = new THREE.Group(); f.position.set(0.1 + i * 0.5, 1.76, 4.15); pipe(f, [-0.18, 0, 0], [0.18, 0, 0], mat.cream, 0.016); for (const sx of [-0.18, 0.18]) pipe(f, [sx, 0, 0], [sx, 0.2, 0], mat.cream, 0.016); g.add(f); }
  box(g, 0.55, 0.4, 0.45, mat.card, -5.4, 0.2, 3.9); box(g, 0.5, 0.36, 0.42, mat.card, -5.42, 0.58, 3.92); box(g, 0.6, 0.3, 0.4, mat.card, 3.0, 0.15, 4.2);
  // 東牆：布幕、門、出口標示
  box(walls.e, 0.08, 0.08, 2.6, mat.white, W / 2 - 0.06, 2.75, -0.5, false); plane(walls.e, 2.4, 1.75, std(0xfcfcfc), W / 2 - 0.03, 1.85, -0.5, -Math.PI / 2);
  door(walls.e, W / 2 - 0.02, 3.3, -Math.PI / 2);
  // 討論桌、圓凳、投影機、電源捲盤
  const gt = std(0x27b04e, { roughness: 0.5 });
  for (const [x, z] of [[3.95, 0.45], [3.95, 1.1], [5.1, 0.45], [5.1, 1.1]]) table(g, 1.1, 0.6, 0.56, gt, x, z, 0, mat.cream);
  cyl(g, 0.17, 0.05, mat.black, -1.3, 0.5, 2.2); cyl(g, 0.02, 0.48, mat.steel, -1.3, 0.25, 2.2, 'y', false); cyl(g, 0.2, 0.02, mat.steel, -1.3, 0.02, 2.2, 'y', false);
  projector(g, 3.2, -0.5, H, Math.PI / 2);
  for (const [x, z] of [[-3.5, -1.6], [-0.5, -1.6], [2.5, -1.6], [4.7, -1.6], [-3.5, 1.8], [-0.5, 1.8], [2.5, 1.8]]) hoseReel(g, x, z, H);
  bake(g);
  return g;
}


/* 每一格畫面呼叫一次：3 號站的紅燈閃爍，其他站亮綠燈 */
export function update(clock) {
  andons.forEach(a => { a.r.emissiveIntensity = a.alert && Math.sin(clock * 5) > 0 ? 1.6 : 0.08; a.g.emissiveIntensity = a.alert ? 0.15 : 0.9; });
}
export { buildLean as build };
