// 自動化實驗室（Rockwell 學習型控制器）
import * as THREE from 'three';
import { C, std, mat, UB, UC, US, UP_, box, cyl, ball, pipe, beam, plane, tex, texMat, tileTex, blindTex, woodTex, posterTex, numTex, shell, chair, monitor, table, instBalls, flowLevel, hoseReel, projector, door, bake } from '../kit.js';

/* ───────── 2. 自動化實驗室 ───────── */
const hmis = [];
function trainer() {
  const t = new THREE.Group();
  box(t, 0.54, 0.05, 0.3, mat.black, 0, 0.025, 0.02); const fr = box(t, 0.54, 0.035, 0.1, mat.black, 0, 0.03, 0.17, false); fr.rotation.x = 0.35;
  const p = new THREE.Group(); p.position.set(0, 0.05, -0.08); p.rotation.x = -0.12; t.add(p);
  box(p, 0.54, 0.4, 0.02, mat.black, 0, 0.2, 0);
  const s = (w, h, d, m, x, y, z) => box(p, w, h, d, m, x, y, z, false);
  s(0.36, 0.04, 0.004, mat.white, 0.02, 0.365, 0.012); s(0.42, 0.028, 0.004, mat.white, 0, 0.03, 0.012);
  cyl(p, 0.036, 0.006, mat.yellow, -0.21, 0.3, 0.013, 'z', false); cyl(p, 0.022, 0.035, mat.red, -0.21, 0.3, 0.03, 'z', false);
  s(0.14, 0.105, 0.03, mat.grey, -0.09, 0.275, 0.025);
  const hm = new THREE.MeshStandardMaterial({ color: 0x7e8f80, emissive: 0x9fd0a8, emissiveIntensity: 0.25, roughness: 0.3 }); hmis.push(hm);
  s(0.09, 0.05, 0.004, hm, -0.09, 0.29, 0.042); for (let i = 0; i < 4; i++) s(0.016, 0.012, 0.006, mat.greyDark, -0.126 + i * 0.024, 0.243, 0.042);
  const cols = [mat.red, mat.green, mat.black, mat.red, mat.green, mat.yellow];
  cols.forEach((m, i) => { const x = -0.21 + (i % 3) * 0.065, y = i < 3 ? 0.165 : 0.09; cyl(p, 0.015, 0.018, m, x, y, 0.02, 'z', false); s(0.03, 0.01, 0.003, mat.white, x, y + 0.03, 0.012); });
  cyl(p, 0.013, 0.02, mat.black, -0.01, 0.09, 0.02, 'z', false);
  s(0.1, 0.1, 0.065, mat.grey, 0.045, 0.23, 0.045); s(0.1, 0.015, 0.05, mat.green, 0.045, 0.287, 0.04); s(0.1, 0.012, 0.05, mat.green, 0.045, 0.175, 0.04); s(0.03, 0.1, 0.06, mat.white, 0.115, 0.23, 0.042);
  s(0.036, 0.12, 0.075, mat.steel, 0.145, 0.21, 0.05);
  s(0.1, 0.12, 0.11, mat.grey, 0.215, 0.14, 0.067); s(0.1, 0.11, 0.12, mat.greyDark, 0.215, 0.255, 0.072);
  for (let i = 0; i < 5; i++) s(0.07, 0.006, 0.004, mat.greyDark, 0.215, 0.1 + i * 0.016, 0.124);
  cyl(p, 0.024, 0.008, mat.blue, 0.215, 0.24, 0.134, 'z', false); s(0.05, 0.02, 0.004, mat.screen, 0.215, 0.29, 0.134);
  for (const [m, r, x] of [[mat.hose, 0.05, 0.1], [mat.white, 0.065, 0.12]]) { const c = new THREE.Mesh(new THREE.TorusGeometry(r, 0.004, 5, 14, Math.PI), m); c.position.set(x, 0.3, 0.07); c.rotation.x = -0.5; p.add(c); }
  return t;
}
function buildAutomation() {
  const g = new THREE.Group(), W = 10, D = 8, H = 3;
  const { walls } = shell(g, W, D, H, texMat(tileTex(W / 0.45, D / 0.45)));
  plane(walls.w, 6.4, 1.7, texMat(blindTex(28)), -W / 2 + 0.02, 1.9, -0.2, Math.PI / 2);
  box(walls.n, 2.2, 0.08, 0.08, mat.white, 3.2, 2.75, -D / 2 + 0.06, false); plane(walls.n, 2.1, 1.5, std(0xfcfcfc), 3.2, 1.95, -D / 2 + 0.03);
  door(walls.e, W / 2 - 0.02, 2.9, -Math.PI / 2);
  // 實習桌：3 排 × 4 張
  for (const z of [-1.4, 0.4, 2.2]) for (const x of [-3.3, -1.1, 1.1, 3.3]) {
    const b = new THREE.Group(); b.position.set(x, 0, z);
    table(b, 1.6, 0.72, 0.78, mat.top, 0, 0);
    const t = trainer(); t.position.set(-0.35, 0.78, -0.05); b.add(t);
    monitor(b, 0.4, 0.78, -0.18); box(b, 0.36, 0.015, 0.12, mat.greyDark, 0.4, 0.79, 0.14, false);
    box(b, 0.18, 0.42, 0.42, mat.black, 0.62, 0.23, -0.05);
    chair(b, 0.1, 0.78, 0, mat.chairBlue);
    g.add(b);
  }
  // 側邊鐵櫃與備品
  for (const z of [-2.6, -1.5]) { box(g, 0.45, 1.8, 1.0, mat.grey, 4.72, 0.9, z); box(g, 0.01, 1.7, 0.02, mat.greyDark, 4.49, 0.9, z, false); }
  box(g, 0.5, 0.35, 0.4, mat.card, 4.65, 0.18, 0.2); box(g, 0.45, 0.3, 0.4, mat.card, 4.65, 0.5, 0.22);
  projector(g, 3.2, -1.2, H, Math.PI);
  bake(g);
  return g;
}


/* 每一格畫面呼叫一次：人機介面螢幕微微明暗 */
export function update(clock) { hmis.forEach((m, i) => m.emissiveIntensity = 0.3 + 0.2 * Math.sin(clock * 2 + i)); }
export { buildAutomation as build };
