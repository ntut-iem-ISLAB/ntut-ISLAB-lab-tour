// 機械手臂實驗室，以及疊在同一個場景上的「數位雙生」圖層
import * as THREE from 'three';
import { C, std, mat, UB, UC, US, UP_, box, cyl, ball, pipe, beam, plane, tex, texMat, tileTex, blindTex, woodTex, posterTex, numTex, shell, chair, monitor, table, instBalls, flowLevel, hoseReel, projector, door , bake } from '../kit.js';

/* ───────── 3. 機械手臂實驗室 ───────── */
function cobot(body, cap) {
  const root = new THREE.Group();
  cyl(root, 0.09, 0.1, cap, 0, 0.05, 0);
  const j1 = new THREE.Group(); j1.position.y = 0.1; root.add(j1);
  cyl(j1, 0.075, 0.16, body, 0, 0.08, 0);
  const j2 = new THREE.Group(); j2.position.y = 0.16; j1.add(j2);
  cyl(j2, 0.072, 0.26, body, 0.05, 0, 0, 'x'); cyl(j2, 0.074, 0.02, cap, 0.19, 0, 0, 'x', false);
  cyl(j2, 0.05, 0.36, body, 0.12, 0.18, 0);
  cyl(j2, 0.062, 0.24, body, 0.04, 0.36, 0, 'x'); cyl(j2, 0.064, 0.02, cap, -0.09, 0.36, 0, 'x', false);
  const j3 = new THREE.Group(); j3.position.y = 0.36; j2.add(j3);
  cyl(j3, 0.042, 0.32, body, -0.02, 0.16, 0);
  cyl(j3, 0.046, 0.18, body, 0.02, 0.32, 0, 'x');
  const j4 = new THREE.Group(); j4.position.y = 0.32; j3.add(j4);
  cyl(j4, 0.042, 0.12, body, 0.09, 0.05, 0);
  const j5 = new THREE.Group(); j5.position.set(0.09, 0.11, 0); j4.add(j5);
  cyl(j5, 0.044, 0.03, cap, 0, 0.015, 0, 'y', false); box(j5, 0.07, 0.05, 0.05, body, 0, 0.045, 0.05, false);
  box(j5, 0.1, 0.03, 0.05, cap, 0, 0.05, 0, false); box(j5, 0.014, 0.08, 0.03, mat.black, -0.035, 0.1, 0, false); box(j5, 0.014, 0.08, 0.03, mat.black, 0.035, 0.1, 0, false);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, j: [j1, j2, j3, j4, j5] };
}
const MH5_S = 1.15;
function mh5() {
  const Wm = mat.white, root = new THREE.Group(), ring = std(0x35b3e6, { roughness: 0.4 });
  box(root, 0.26, 0.04, 0.26, mat.grey, 0, 0.02, 0); cyl(root, 0.105, 0.14, Wm, 0, 0.11, 0);
  const S = new THREE.Group(); S.position.y = 0.18; root.add(S);
  box(S, 0.2, 0.2, 0.26, Wm, 0, 0.1, -0.03);
  const L = new THREE.Group(); L.position.set(0, 0.16, 0.04); S.add(L);
  cyl(L, 0.085, 0.24, Wm, 0, 0, 0, 'x'); box(L, 0.1, 0.34, 0.13, Wm, 0.06, 0.17, 0); cyl(L, 0.075, 0.22, Wm, 0, 0.34, 0, 'x');
  const U = new THREE.Group(); U.position.y = 0.34; L.add(U);
  box(U, 0.14, 0.37, 0.13, Wm, -0.02, 0.14, 0); box(U, 0.15, 0.03, 0.14, mat.black, -0.02, 0.03, 0, false); cyl(U, 0.05, 0.17, Wm, -0.02, 0.33, 0, 'x');
  const B = new THREE.Group(); B.position.set(-0.02, 0.33, 0); U.add(B);
  cyl(B, 0.042, 0.08, Wm, 0, 0.045, 0); cyl(B, 0.045, 0.022, ring, 0, 0.094, 0);
  const T = new THREE.Group(); T.position.y = 0.105; B.add(T);
  box(T, 0.07, 0.1, 0.055, mat.steel, 0, 0.05, 0);
  // 手腕相機（Gemini）：裝在夾爪朝外、遠離底座的那一側，鏡頭朝下。夾爪朝下時整組翻轉 180 度，所以「前面」是 -z
  box(T, 0.03, 0.02, 0.03, mat.steel, 0, 0.045, -0.038, false); box(T, 0.078, 0.05, 0.05, mat.grey, 0, 0.05, -0.07); box(T, 0.06, 0.004, 0.034, mat.black, 0, 0.077, -0.07, false);
  const fingers = [-1, 1].map(sx => { const f = new THREE.Group(); box(f, 0.014, 0.1, 0.03, mat.steel, 0, 0.15, 0); cyl(f, 0.024, 0.02, Wm, -sx * 0.004, 0.2, 0, 'x'); T.add(f); return f; });
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, S, L, U, B, T, fingers };
}
/* a：底座轉角；hw：夾爪指尖離桌面的高度（公尺）；grip：0 夾緊、1 張開。夾爪保持朝下。 */
function mh5Pose(m, a, hw, grip) {
  const l1 = 0.34, l2 = 0.33, r = 0.38, h = hw / MH5_S + 0.305 - 0.34, d2 = r * r + h * h;
  const t2 = Math.acos(Math.max(-1, Math.min(1, (d2 - l1 * l1 - l2 * l2) / (2 * l1 * l2))));
  const t1 = Math.atan2(r, h) - Math.atan2(l2 * Math.sin(t2), l1 + l2 * Math.cos(t2));
  m.S.rotation.y = a; m.L.rotation.x = t1; m.U.rotation.x = t2; m.B.rotation.x = Math.PI - t1 - t2;
  m.fingers[0].position.x = -(0.04 + 0.014 * grip); m.fingers[1].position.x = 0.04 + 0.014 * grip;
}
const MH5_K = [[0, -0.6, 0.32, 1], [0.12, -0.6, 0.06, 1], [0.18, -0.6, 0.06, 0], [0.3, -0.6, 0.32, 0], [0.5, 0.6, 0.32, 0], [0.62, 0.6, 0.175, 0], [0.68, 0.6, 0.175, 1], [0.8, 0.6, 0.32, 1], [1, -0.6, 0.32, 1]];
function mh5Key(u) { let i = 0; while (u > MH5_K[i + 1][0]) i++; let f = (u - MH5_K[i][0]) / (MH5_K[i + 1][0] - MH5_K[i][0]); f = f * f * (3 - 2 * f); return [1, 2, 3].map(k => MH5_K[i][k] + (MH5_K[i + 1][k] - MH5_K[i][k]) * f); }
const robotAnim = {};
function buildRobot() {
  const g = new THREE.Group(), W = 9, D = 7.5, H = 3;
  const { walls } = shell(g, W, D, H, texMat(tileTex(W / 0.45, D / 0.45)));
  // 西牆：百葉窗與窗下木櫃
  plane(walls.w, 6.4, 1.6, texMat(blindTex(26)), -W / 2 + 0.02, 1.95, -0.4, Math.PI / 2);
  box(g, 0.58, 0.82, 5.2, mat.wood, -4.2, 0.41, -0.8); box(g, 0.64, 0.04, 5.3, mat.top, -4.18, 0.84, -0.8);
  monitor(g, -4.2, 0.86, -1.6, Math.PI / 2, 0.46); box(g, 0.3, 0.12, 0.4, mat.blue, -4.2, 0.92, -2.6); box(g, 0.3, 0.2, 0.3, mat.card, -4.2, 0.96, 0.9);
  // TM 協作手臂與白色基座
  box(g, 0.75, 0.8, 0.75, mat.white, -2.92, 0.4, 0.4); box(g, 0.01, 0.5, 0.6, mat.grey, -2.54, 0.45, 0.4, false);
  const tm = cobot(mat.robotDark, mat.robotCap); tm.root.position.set(-2.92, 0.8, 0.4); tm.root.scale.setScalar(1.3); g.add(tm.root); robotAnim.tm = tm;
  // 白色工作桌、輸送帶、桌上工具
  table(g, 0.9, 1.9, 0.75, mat.white, -1.98, -0.3, 0, mat.grey);
  const cv = new THREE.Group(); cv.position.set(-2.15, 0.75, -0.3);
  box(cv, 0.24, 0.02, 1.6, mat.belt, 0, 0.1, 0); for (const sx of [-0.135, 0.135]) box(cv, 0.03, 0.08, 1.66, mat.steel, sx, 0.08, 0);
  for (const sz of [-0.8, 0.8]) cyl(cv, 0.04, 0.24, mat.steel, 0, 0.08, sz, 'x', false); for (const sz of [-0.6, 0.6]) box(cv, 0.3, 0.05, 0.05, mat.steel, 0, 0.025, sz, false);
  box(cv, 0.12, 0.14, 0.16, mat.greyDark, 0.2, 0.08, 0.72, false);
  const parcel = box(cv, 0.1, 0.07, 0.1, mat.yellow, 0, 0.15, 0); robotAnim.parcel = parcel;
  g.add(cv);
  box(g, 0.14, 0.12, 0.14, mat.blue, -1.68, 0.83, 0.35); cyl(g, 0.012, 0.16, mat.yellow, -1.66, 0.96, 0.33, 'y', false); cyl(g, 0.012, 0.14, mat.red, -1.7, 0.95, 0.37, 'y', false);
  // 中央電腦桌
  table(g, 1.4, 0.7, 0.75, mat.woodLight, -0.1, 1.7); monitor(g, -0.1, 0.75, 1.6, 0);
  box(g, 0.34, 0.015, 0.12, mat.greyDark, -0.1, 0.76, 1.9, false);
  // 北牆：Yaskawa MH5 工作站（打孔鋁板桌面、手臂後方立柱上的 ZED 2）
  const cell = new THREE.Group(); cell.position.set(-1.2, 0, -3.0); g.add(cell);
  const plate = tex(100, 100, (c, w, h) => { c.fillStyle = '#b9bdc2'; c.fillRect(0, 0, w, h); c.fillStyle = '#6d737a'; c.beginPath(); c.arc(50, 50, 4, 0, 7); c.fill(); }, [17, 11]);
  box(cell, 1.7, 0.03, 1.1, texMat(plate, { roughness: 0.45, metalness: 0.35 }), 0, 0.735, 0); box(cell, 1.64, 0.62, 1.04, mat.grey, 0, 0.41, 0); box(cell, 1.7, 0.1, 1.1, mat.greyDark, 0, 0.05, 0, false);
  for (const [x, z] of [[-0.35, -0.2], [0.05, 0.38], [0.7, 0.3]]) { box(cell, 0.05, 0.002, 0.02, mat.yellow, x, 0.752, z, false); box(cell, 0.02, 0.002, 0.05, mat.yellow, x - 0.015, 0.752, z + 0.02, false); }
  box(cell, 0.32, 0.012, 0.32, mat.steel, 0.25, 0.756, -0.3, false);
  const arm = mh5(); arm.root.position.set(0.25, 0.76, -0.3); arm.root.scale.setScalar(MH5_S); cell.add(arm.root);
  // 第二支 Yaskawa：同型外觀，收起待命，不裝夾爪
  const arm2 = mh5(); arm2.root.position.set(-0.68, 0.76, -0.25); arm2.root.scale.setScalar(MH5_S); arm2.S.rotation.y = 0.9; arm2.L.rotation.x = -0.25; arm2.U.rotation.x = 1.75; arm2.B.rotation.x = 0.9; arm2.T.visible = false; box(cell, 0.32, 0.012, 0.32, mat.steel, -0.68, 0.756, -0.25, false); cell.add(arm2.root);
  box(cell, 0.045, 1.42, 0.045, mat.steel, 0.25, 1.45, -0.5); const zb = beam(cell, [0.25, 2.14, -0.5], [0.25, 2.14, 0.14], 0.03, 0.03, mat.steel); zb.castShadow = true;
  const ZED = [0.25, 2.1, 0.1]; box(cell, 0.18, 0.032, 0.035, mat.grey, ...ZED); for (const sx of [-0.06, 0.06]) cyl(cell, 0.011, 0.006, mat.black, ZED[0] + sx, 2.082, ZED[2], 'y', false);
  // 桌上的小白盒與紙箱：位置由手臂的夾取、放置姿態反推，動畫才對得上
  const wbox = box(cell, 0.066, 0.1, 0.11, std(0xffffff, { roughness: 0.5 }), 0, 0, 0), carton = box(cell, 0.13, 0.115, 0.21, mat.card, 0, 0, 0);
  const tip = new THREE.Vector3(), tipAt = (m, a, hw, grip) => { mh5Pose(m, a, hw, grip); cell.updateWorldMatrix(true, true); return cell.worldToLocal(m.T.localToWorld(tip.set(0, 0.2, 0))); };
  const pk = tipAt(arm, -0.6, 0.06, 1).clone(), pl = tipAt(arm, 0.6, 0.175, 1).clone(), TY = 0.76;
  carton.position.set(pl.x, TY + 0.0575, pl.z); carton.rotation.y = 0.6; wbox.position.set(pk.x, TY + 0.05, pk.z); wbox.rotation.y = -0.6;
  // ── 數位雙生圖層：相機視野、點雲、重建外框、規劃路徑、模擬分身 ──
  const tw = new THREE.Group(); tw.visible = false; cell.add(tw);
  const cob = 0x5b9bff, R = [[-0.8, -0.45], [0.8, -0.45], [0.8, 0.5], [-0.8, 0.5]], fl = [], ff = [];
  R.forEach((q, i) => { const n = R[(i + 1) % 4]; fl.push(...ZED, q[0], TY + 0.004, q[1], q[0], TY + 0.004, q[1], n[0], TY + 0.004, n[1]); ff.push(...ZED, q[0], TY, q[1], n[0], TY, n[1]); });
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fl, 3)); tw.add(new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: cob, transparent: true, opacity: 0.8 })));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(ff, 3)); tw.add(new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: cob, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })));
  const pp = [], pc = [], put = (x, y, z, c) => { pp.push(x, y, z); pc.push(c[0], c[1], c[2]); };
  for (let x = -0.78; x < 0.8; x += 0.035) for (let z = -0.43; z < 0.5; z += 0.035) put(x + Math.sin(z * 90) * 0.006, TY + 0.006, z, [0.75, 0.8, 0.88]);
  const top = (cx, cz, ry, w, d, y, c) => { for (let i = -w / 2; i <= w / 2; i += 0.011) for (let k = -d / 2; k <= d / 2; k += 0.011) put(cx + i * Math.cos(ry) + k * Math.sin(ry), y, cz - i * Math.sin(ry) + k * Math.cos(ry), c); };
  top(pl.x, pl.z, 0.6, 0.13, 0.21, TY + 0.12, [1, 0.55, 0.25]); top(pk.x, pk.z, -0.6, 0.066, 0.11, TY + 0.105, [0.3, 0.6, 1]);
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3)); tw.add(new THREE.Points(cg, new THREE.PointsMaterial({ size: 0.012, vertexColors: true })));
  const obb = (w, h, d, color, x, y, z, ry) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color })); e.position.set(x, y, z); e.rotation.y = ry; tw.add(e); return e; };
  obb(0.145, 0.125, 0.225, 0xff8c3b, pl.x, TY + 0.0625, pl.z, 0.6); obb(0.078, 0.108, 0.122, cob, pk.x, TY + 0.054, pk.z, -0.6);
  const tag3 = (text, color, x, y, z) => { const t = tex(512, 96, (c, w, h) => { c.fillStyle = 'rgba(34,37,41,.9)'; c.beginPath(); c.roundRect(4, 14, w - 8, h - 28, 16); c.fill(); c.strokeStyle = color; c.lineWidth = 4; c.stroke(); c.fillStyle = '#fff'; c.font = 'bold 34px Archivo, "Noto Sans TC", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 2); }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); sp.scale.set(0.5, 0.094, 1); sp.position.set(x, y, z); sp.renderOrder = 5; tw.add(sp); };
  tag3('紙箱 211.8×128.3×115.3 mm', '#ff8c3b', pl.x + 0.12, TY + 0.25, pl.z + 0.05); tag3('小白盒 109.7×66.0×100.7 mm', '#5b9bff', pk.x - 0.1, TY + 0.38, pk.z + 0.12);
  const path = []; for (let i = 0; i <= 160; i++) { const k = mh5Key(i / 160 * 0.8); const q = tipAt(arm, k[0], k[1], k[2]); path.push(q.x, q.y, q.z); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(path, 3)); const pathLine = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: 0xf5a524, dashSize: 0.025, gapSize: 0.015 })); pathLine.computeLineDistances(); tw.add(pathLine);
  for (const u of [0, 0.12, 0.3, 0.5, 0.62, 0.8]) { const k = mh5Key(u), q = tipAt(arm, k[0], k[1], k[2]); const d = new THREE.Mesh(US, new THREE.MeshBasicMaterial({ color: 0xf5a524 })); d.scale.setScalar(0.012); d.position.copy(q); tw.add(d); }
  const ghost = mh5(), gm = new THREE.MeshBasicMaterial({ color: cob, transparent: true, opacity: 0.3, depthWrite: false }); ghost.root.traverse(o => { if (o.isMesh) { o.material = gm; o.castShadow = false; o.receiveShadow = false; } });
  ghost.root.position.copy(arm.root.position); ghost.root.scale.setScalar(MH5_S); tw.add(ghost.root);
  const gbox = obb(0.066, 0.1, 0.11, 0xffffff, 0, 0, 0, 0);
  robotAnim.mh5 = { arm, ghost, gbox, tw, cell, wbox, pk, pl, tipAt, TY };
  // FS100 控制器與教導器
  box(g, 0.5, 0.62, 0.55, mat.grey, -2.55, 0.31, -3.4); box(g, 0.4, 0.02, 0.01, mat.greyDark, -2.55, 0.5, -3.12, false); cyl(g, 0.02, 0.02, mat.red, -2.7, 0.4, -3.12, 'z', false);
  box(g, 0.2, 0.05, 0.28, mat.greyDark, -2.55, 0.645, -3.4);
  plane(walls.n, 0.62, 0.88, texMat(posterTex('機械手臂操作', 2)), 0.6, 1.95, -D / 2 + 0.02);
  // 東牆：投影布幕（簡報內容取自現場照片）、門、收納箱
  const slide = tex(512, 360, (c, w, h) => { c.fillStyle = '#eef3f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#243042'; c.font = 'bold 30px sans-serif'; c.fillText('四個部分', 40, 110); c.fillStyle = '#c9d2d6'; c.fillRect(40, 130, 430, 2); c.font = 'bold 19px sans-serif'; ['硬體', '軟體', '通訊', '研究'].forEach((t, i) => { c.fillStyle = '#243042'; c.fillText(t, 40 + i * 112, 180); c.fillStyle = '#9aa7ad'; c.fillRect(40 + i * 112, 196, 80, 5); c.fillRect(40 + i * 112, 210, 60, 5); }); });
  box(walls.e, 0.09, 0.09, 2.5, mat.white, W / 2 - 0.06, 2.85, 0.2, false);
  plane(walls.e, 2.35, 1.75, new THREE.MeshStandardMaterial({ map: slide, emissive: 0xffffff, emissiveMap: slide, emissiveIntensity: 0.35, roughness: 0.9 }), W / 2 - 0.03, 1.93, 0.2, -Math.PI / 2);
  door(walls.e, W / 2 - 0.02, 2.95, -Math.PI / 2);
  for (const z of [-1.75, -1.15]) for (let i = 0; i < 7; i++) { const y = 0.15 + i * 0.3; box(g, 0.42, 0.26, 0.56, mat.black, 4.22, y, z); box(g, 0.45, 0.04, 0.58, mat.cream, 4.22, y + 0.13, z, false); plane(g, 0.16, 0.12, std(0x6fb3e8), 4.005, y + 0.02, z, -Math.PI / 2); }
  // 簡報區桌椅
  table(g, 0.8, 1.9, 0.74, mat.wood, 3.35, 0.5); chair(g, 2.65, 0.0, Math.PI / 2 + Math.PI, mat.chairGreen); chair(g, 2.65, 0.9, -Math.PI / 2, mat.chairGreen); chair(g, 3.3, 1.85, 0, mat.chairGreen);
  // 南側黃色矮櫃
  box(g, 1.5, 0.82, 0.5, mat.yellow, 3.6, 0.41, 3.45); box(g, 1.56, 0.04, 0.56, mat.woodLight, 3.6, 0.84, 3.43); box(g, 0.4, 0.02, 0.14, mat.black, 3.5, 0.87, 3.4, false);
  projector(g, 1.7, 0.2, H, Math.PI / 2);
  bake(g, [tm.root, parcel, arm.root, wbox, tw]);
  return g;
}


/* 每一格畫面呼叫一次。twin 為 true 時顯示數位雙生圖層 */
export function update(clock, twin) {
  const t = clock * 0.6, j = robotAnim.tm.j, reach = 0.5 + 0.5 * Math.sin(t);
  j[0].rotation.y = Math.PI / 2 + 0.55 * Math.sin(t * 0.5); j[1].rotation.x = 0.35 + 0.4 * reach; j[2].rotation.x = 1.0 + 0.45 * reach; j[3].rotation.x = 0.9 - 0.3 * reach; j[4].rotation.y = t;
  robotAnim.parcel.position.z = -0.7 + ((clock * 0.18) % 1.4);
  // Yaskawa：夾起小白盒，放到紙箱上，一輪 10 秒。數位雙生模式下，藍色分身早 1.2 秒先走
  const M = robotAnim.mh5, u = (clock / 10) % 1, k = mh5Key(u), tp = M.tipAt(M.arm, k[0], k[1], k[2]), B = M.wbox;
  B.scale.set(0.066, 0.1, 0.11);
  if (u >= 0.18 && u < 0.68) { B.position.set(tp.x, tp.y - 0.01, tp.z); B.rotation.y = k[0]; }
  else if (u >= 0.68 && u < 0.9) { B.position.set(M.pl.x, M.TY + 0.165, M.pl.z); B.rotation.y = 0.6; }
  else { B.position.set(M.pk.x, M.TY + 0.05, M.pk.z); B.rotation.y = -0.6; if (u >= 0.9 && u < 0.95) B.scale.multiplyScalar(Math.max(0.001, (u - 0.9) / 0.05)); }
  M.tw.visible = twin;
  if (twin) { const ug = (u + 0.12) % 1, kg = mh5Key(ug), tg = M.tipAt(M.ghost, kg[0], kg[1], kg[2]); M.gbox.visible = ug >= 0.18 && ug < 0.68; M.gbox.position.set(tg.x, tg.y - 0.01, tg.z); M.gbox.rotation.y = kg[0]; }
}
/* 會動的零件目前在場景裡的位置，給編號標記跟著走（data/labs.js 的 track） */
export function anchor(name, out) {
  const M = robotAnim.mh5;
  if (name === 'gripper') return M.arm.T.localToWorld(out.set(0, 0.11, 0));
  return (name === 'ghost' ? M.ghost : M.arm).U.localToWorld(out.set(0, 0, 0));
}
export { buildRobot as build };
