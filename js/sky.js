// ✨ ท้องฟ้าด้านหลัง: ทรงกลมท้องฟ้าจริง (กลุ่มดาวทั้ง 88 อยู่ตำแหน่งจริงเทียบกัน ดู stars.js) เหมือนมองจากข้างใน
// ลอยช้าๆ แล้วทุก 10–20 วินาทีหมุนไปทางอื่นแบบสุ่ม · ดาวหลบเมาส์แล้วเด้งกลับ · ชี้ใกล้กลุ่มดาว → เห็นชื่อ · กดที่ว่าง → ดาวตก
// ระหว่างสอบ (Test / Practice) เหลือแค่จุดสุ่ม ไม่มีเส้น ไม่มีชื่อ ไม่หมุน
// โหมดดูดาว (#/sky เปิดจากหน้าแรก): ไม่เลื่อนเอง ลาก/ซูมเองได้ ชี้หรือแตะเพื่อดูชื่อ ดาวไม่หลบ
// มุมกว้างและเส้นแบบโปรแกรม Stellarium · ปรับจำนวน 3 ระดับหรือปิดได้ในหน้าบัญชี · เครื่องที่ตั้ง "ลดการเคลื่อนไหว" เห็นเป็นภาพนิ่ง · หยุดวาดเมื่อสลับแท็บ
import { CONS } from './stars.js';

const KEY = 'sky-level', still = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)');
export const LEVELS = ['ปิด', 'น้อย', 'กลาง', 'มาก'];
export const skyLevel = () => { const v = localStorage.getItem(KEY); return /^[0-3]$/.test(v) ? +v : localStorage.getItem('sky-off') === '1' ? 0 : 2; };
export const turnRandom = () => localStorage.getItem('sky-turn') === 'random'; // ค่าเริ่มต้น = หมุนทางเดียว
export const setTurn = random => localStorage.setItem('sky-turn', random ? 'random' : 'one');
let gaze = false, zoom = 1, hover = null, picked = null; // โหมดดูดาว
const level = () => gaze ? 3 : skyLevel();
const AMOUNT = [null, { mag: 2.2, dust: 250 }, { mag: 3.9, dust: 700 }, { mag: 9, dust: 1600 }]; // mag = แสดงเฉพาะกลุ่มที่มีดาวสว่างถึงเท่านี้ · dust = ดาวเล็กทั้งฟ้า (เห็นบนจอราวครึ่งหนึ่ง)

const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.id = 'sky'; cv.setAttribute('aria-hidden', 'true');
const COLORS = ['#ffffff', '#cfe3ff', '#ffe6c4', '#bcd4ff'], DRIFT = 0.5, REACH = 95; // ความเร็วลอย (องศา/วินาที) และระยะที่ดาวเริ่มหลบ (พิกเซล)
const rnd = Math.random, RAD = Math.PI / 180, dp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const n = Math.hypot(...a); return a.map(x => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const any = () => { const z = rnd() * 2 - 1, a = rnd() * 2 * Math.PI, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; }; // ทิศสุ่มทั่วทรงกลมเท่าๆ กัน
const star = (v, r) => ({ v, r, ox: 0, oy: 0, vx: 0, vy: 0, p: rnd() * 6.3, c: COLORS[Math.floor(rnd() * 4)] });
const ALL = CONS.map(c => {
  const v = c.stars.map(([ra, de]) => [Math.cos(de * RAD) * Math.cos(ra * 15 * RAD), Math.cos(de * RAD) * Math.sin(ra * 15 * RAD), Math.sin(de * RAD)]);
  return { name: c.name, lines: c.lines, glow: 0, top: Math.min(...c.stars.map(x => x[2])), stars: v.map((x, i) => star(x, Math.max(0.7, 2.5 - c.stars[i][2] * 0.42))) };
});
let W = 0, H = 0, R = 0, base = 0, made = 0, dust = [], shots = [], at = null, raf = 0, last = 0;
// ---------- กล้อง ----------
let F, E, N; // ทิศที่มอง / ซ้ายของจอ (ตะวันออก) / บนของจอ (เหนือ)
const look = f => { F = unit(f); E = unit(cross([0, 0, 1], F)); N = cross(F, E); };
look((c => c.stars[c.stars.length >> 1].v)(ALL[Math.floor(rnd() * 15)])); // เริ่มที่กลุ่มดาวที่คนรู้จัก
/** หมุนกล้องรอบแกน k (เวกเตอร์หนึ่งหน่วย) ไป a เรเดียน */
function turn(k, a) {
  const c = Math.cos(a), s = Math.sin(a), rot = v => { const x = cross(k, v), d = dp(k, v) * (1 - c); return v.map((q, i) => q * c + x[i] * s + k[i] * d); };
  F = unit(rot(F)); E = rot(E); const d = dp(E, F); E = unit(E.map((x, i) => x - d * F[i])); N = cross(F, E); // จัดให้ตั้งฉากกันเสมอ กันค่าเพี้ยนสะสม
}
/** ทิศบนฟ้า → จุดบนจอ (ฉายแบบ stereographic กลุ่มดาวไม่บิดรูป) · นอกจอ = null */
function project(v) {
  const c = dp(v, F); if (c < -0.75) return null;
  const m = Math.max(500, 2.2 * R), k = 2 * R / (1 + c), x = W / 2 - k * dp(v, E), y = H / 2 - k * dp(v, N); return x < -m || x > W + m || y < -m || y > H + m ? null : [x, y];
}
/** จุดบนจอ → ทิศบนฟ้า (กลับด้านของ project) */
function unproject(x, y) {
  const dx = x - W / 2, dy = y - H / 2, r = Math.hypot(dx, dy) || 1e-9, a = 2 * Math.atan(r / (2 * R)), s = Math.sin(a) / r, c = Math.cos(a);
  return F.map((f, i) => f * c - s * (dx * E[i] + dy * N[i]));
}
let spin = null, wait = 10 + rnd() * 10; // wait = วินาทีก่อนหมุนครั้งถัดไป
function steer(dt, calm) {
  turn(N, -DRIFT * RAD * dt); // ลอยไปทางขวาช้าๆ
  if (calm) { spin = null; return; }
  wait -= dt; if (!spin && wait <= 0) {
    const a = rnd() * 2 * Math.PI, roll = (rnd() - 0.5) * 0.8;
    spin = { k: !turnRandom() ? N.map(x => -x) : unit(E.map((x, i) => x * Math.cos(a) + N[i] * Math.sin(a) + F[i] * roll)), a: (20 + rnd() * 25) * RAD, t: 0, d: 8 + rnd() * 2 }; wait = 10 + rnd() * 10;
  }
  if (spin) { const ease = x => x * x * (3 - 2 * x), b = Math.min(1, (spin.t + dt) / spin.d); turn(spin.k, spin.a * (ease(b) - ease(spin.t / spin.d))); spin.t += dt; if (b >= 1) spin = null; }
}
// ---------- กำลังสอบอยู่ไหม ----------
let exam = false, checked = -1e9;
function examining() {
  if (/^#\/(test|exam)\//.test(location.hash) || localStorage.getItem('exam')) return true;
  try { const t = JSON.parse(localStorage.getItem('test-on')); return !!t && !(t.end < Date.now()); } catch { return false; }
}

function build() {
  if (innerWidth === W && Math.abs(innerHeight + 120 - H) < 120 && made === level()) return; // แถบที่อยู่บนมือถือเลื่อนเข้าออก ไม่ต้องสุ่มดาวใหม่
  if (made !== level()) { made = level(); dust = Array.from({ length: AMOUNT[made].dust }, () => star(any(), 0.4 + rnd() * 0.6)); }
  W = innerWidth; H = innerHeight + 120; base = Math.max(240, Math.min(420, innerHeight / 3)); R = base * zoom; // R ยิ่งน้อย มุมยิ่งกว้าง กลุ่มดาวยิ่งชิดกัน
  const d = Math.min(2, devicePixelRatio || 1);
  cv.width = W * d; cv.height = H * d; cv.style.height = H + 'px'; g.setTransform(d, 0, 0, d, 0, 0);
}
/** ดาวหนีเมาส์ แล้วมีสปริงดึงกลับที่เดิม (x, y = ตำแหน่งเดิมของดาว) */
function dodge(s, x, y, dt) {
  let ax = -s.ox * 30, ay = -s.oy * 30;
  if (at) { const dx = x + s.ox - at.x, dy = y + s.oy - at.y, d = Math.hypot(dx, dy) || 1; if (d < REACH) { const f = 5200 * (1 - d / REACH) * at.k; ax += dx / d * f; ay += dy / d * f; } }
  const slow = Math.exp(-7 * dt); s.vx = (s.vx + ax * dt) * slow; s.vy = (s.vy + ay * dt) * slow; s.ox += s.vx * dt; s.oy += s.vy * dt;
  return [x + s.ox, y + s.oy];
}
function spot(s, [x, y], t, a) { g.globalAlpha = a + 0.2 * Math.sin(t / 900 + s.p); g.fillStyle = s.c; g.beginPath(); g.arc(x, y, s.r, 0, 6.3); g.fill(); if (s.r > 1.8) { g.globalAlpha = 0.16; g.beginPath(); g.arc(x, y, s.r * 2.6, 0, 6.3); g.fill(); } } // ดาวสว่างมีแสงฟุ้ง
function draw(t, dt) {
  if (t - checked > 300 || !dt) { checked = t; exam = examining(); }
  if (!gaze) steer(dt, exam); g.clearRect(0, 0, W, H);
  const place = s => { const p = project(s.v); return p && dodge(s, ...p, dt); };
  for (const s of dust) { const p = place(s); if (p) spot(s, p, t, 0.45); }
  if (!exam) {
    const seen = ALL.filter(o => o.top <= AMOUNT[made].mag).map(o => ({ o, p: o.stars.map(place) })).filter(x => x.p.some(Boolean));
    let close = null, best = 80; if (at) for (const { o, p } of seen) for (const q of p) { const d = q ? Math.hypot(q[0] - at.x, q[1] - at.y) : 1e9; if (d < best) { best = d; close = o; } }
    if (gaze) close = hover || picked;
    g.lineWidth = 1; g.strokeStyle = '#6c6cf0';
    for (const { o, p } of seen) {
      o.glow += ((o === close ? at?.k ?? 1 : 0) - o.glow) * Math.min(1, dt * 5);
      g.globalAlpha = 0.62 + 0.38 * o.glow; g.beginPath(); for (const [a, b] of o.lines) if (p[a] && p[b]) { g.moveTo(...p[a]); g.lineTo(...p[b]); } g.stroke();
      o.stars.forEach((s, i) => { if (p[i]) spot(s, p[i], t, 0.78); });
    }
    if (close && gaze) {
      const q = seen.find(x => x.o === close)?.p.filter(p => p && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < innerHeight) || [];
      if (q.length) { g.globalAlpha = 1; g.font = "600 17px 'IBM Plex Sans Thai Looped', sans-serif"; g.textAlign = 'center'; g.fillStyle = '#ffe08a'; g.shadowColor = '#000'; g.shadowBlur = 8; g.fillText(close.name, Math.max(130, Math.min(W - 130, q.reduce((n, p) => n + p[0], 0) / q.length)), Math.max(84, Math.min(...q.map(p => p[1])) - 14)); g.shadowBlur = 0; }
    } else if (close) { g.globalAlpha = 0.9 * close.glow; g.fillStyle = '#cfe3ff'; g.font = "14px 'IBM Plex Sans Thai Looped', sans-serif"; g.textAlign = 'center'; g.fillText(close.name, Math.max(130, Math.min(W - 130, at.x)), Math.max(20, at.y - 18)); } // ชื่อขึ้นเหนือเมาส์
  }
  if (at?.touch) { at.k -= dt; if (at.k <= 0) at = null; }
  shots = shots.filter(m => (m.a -= dt * 1.1) > 0);
  for (const m of shots) { m.x += m.vx * dt; m.y += m.vy * dt; const tail = g.createLinearGradient(m.x, m.y, m.x - m.vx * 0.22, m.y - m.vy * 0.22); tail.addColorStop(0, '#fff'); tail.addColorStop(1, '#ffffff00'); g.globalAlpha = m.a; g.strokeStyle = tail; g.lineWidth = 2; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - m.vx * 0.22, m.y - m.vy * 0.22); g.stroke(); }
  g.globalAlpha = 1;
}
function loop(t) { raf = requestAnimationFrame(loop); if (t - last < (coarse.matches ? 30 : 14)) return; draw(still.matches ? 0 : t, Math.min(0.05, Math.max(0, t - last) / 1000)); last = t; } // มือถือราว 30 ภาพต่อวินาที (ประหยัดแบต)
function go() {
  cancelAnimationFrame(raf); raf = 0; cv.hidden = !level(); if (cv.hidden || document.hidden) return;
  build(); if (still.matches && !gaze) draw(0, 0); else { last = performance.now(); raf = requestAnimationFrame(loop); }
}
export function setSky(level) { localStorage.setItem(KEY, level); go(); }

document.body.prepend(cv); go();
addEventListener('resize', go); addEventListener('hashchange', () => { checked = -1e9; if (still.matches) go(); }); document.addEventListener('visibilitychange', go); still.addEventListener('change', go);
const point = e => { if (!gaze) at = { x: e.clientX, y: e.clientY, k: 1, touch: e.pointerType !== 'mouse' }; };
addEventListener('pointermove', point, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { at = null; });
addEventListener('pointerdown', e => {
  if (!raf || exam || gaze) return; point(e);
  if (!['HTML', 'BODY', 'MAIN'].includes(e.target.tagName)) return; // เฉพาะที่ว่าง
  const a = 0.35 + rnd() * 0.5, v = 480 + rnd() * 260, dir = rnd() < 0.5 ? 1 : -1; if (shots.length < 6) shots.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v, a: 1 });
}, { passive: true });

// ---------- โหมดดูดาว ----------
/** กลุ่มดาวที่ใกล้จุดบนจอที่สุด (วัดถึงดาวและเส้น) */
function nearest(x, y, best) {
  let hit = null;
  for (const o of ALL) {
    const p = o.stars.map(s => project(s.v));
    for (const [a, b] of o.lines) if (p[a] && p[b]) {
      const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + t * dx - x, ay + t * dy - y);
      if (d < best) { best = d; hit = o; }
    }
  }
  return hit;
}
/** หน้า #/sky — คืนฟังก์ชันปิดโหมด */
export function skyPage(app) {
  if (examining()) { app.innerHTML = '<h1>🔭 ดูดาว</h1><p class="card">กำลังสอบอยู่ ดูดาวได้หลังส่งข้อสอบ<br><br><a class="btn primary" href="#/">← กลับหน้าแรก</a></p>'; return; }
  app.innerHTML = `<div id="gaze" tabindex="0" aria-label="ท้องฟ้า ลากเพื่อเลื่อน"></div>
    <div class="gaze-top"><a class="btn" href="#/">✕ ออก</a><span class="gaze-tools"><button type="button" data-z="1.3" aria-label="ซูมเข้า" title="ซูมเข้า">+</button><button type="button" data-z="0.77" aria-label="ซูมออก" title="ซูมออก">−</button><button type="button" data-z="0" title="หมุนให้ทิศเหนืออยู่ด้านบน">เหนือขึ้นบน</button></span></div>
    <p class="gaze-tip">ลากเพื่อเลื่อนฟ้า · ชี้หรือแตะกลุ่มดาวเพื่อดูชื่อ</p>`;
  const pad = app.querySelector('#gaze'), tip = app.querySelector('.gaze-tip'), on = new Map(); let moved = 0;
  gaze = true; zoom = 1; hover = picked = at = spin = null; shots = []; checked = -1e9; document.body.classList.add('gaze'); go(); pad.focus({ preventScroll: true });
  const scale = k => { zoom = Math.max(0.75, Math.min(5, zoom * k)); R = base * zoom; };
  /** หมุนฟ้าให้ดาวที่อยู่ใต้จุด a มาอยู่ใต้จุด b */
  const drag = (a, b) => { const u = unproject(...b), v = unproject(...a), k = cross(u, v), n = Math.hypot(...k); if (n > 1e-9) turn(k.map(x => x / n), Math.atan2(n, dp(u, v))); };
  const mid = () => { const p = [...on.values()]; return p.length < 2 ? [p[0], 0] : [[(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])]; };
  pad.onpointerdown = e => { if (e.button) return; if (!on.size) moved = 0; on.set(e.pointerId, [e.clientX, e.clientY]); try { pad.setPointerCapture(e.pointerId); } catch {} pad.classList.add('drag'); };
  pad.onpointermove = e => {
    if (!on.has(e.pointerId)) { if (e.pointerType === 'mouse') { hover = nearest(e.clientX, e.clientY, 60); pad.style.cursor = hover ? 'pointer' : ''; } return; }
    const [a, da] = mid(), old = on.get(e.pointerId); moved += Math.hypot(e.clientX - old[0], e.clientY - old[1]); on.set(e.pointerId, [e.clientX, e.clientY]);
    if (moved < 6 && on.size < 2) return; // ขยับนิดเดียว = ยังนับว่าแตะ
    const [b, db] = mid(); hover = null; tip.classList.add('off'); drag(a, b); if (da && db) scale(db / da);
  };
  const up = e => {
    const tap = on.delete(e.pointerId) && e.type === 'pointerup' && !on.size && moved < 6; if (!on.size) pad.classList.remove('drag');
    if (tap) { picked = nearest(e.clientX, e.clientY, e.pointerType === 'mouse' ? 60 : 75); tip.classList.add('off'); }
  };
  pad.onpointerup = pad.onpointercancel = up; pad.onpointerleave = () => { hover = null; };
  pad.addEventListener('wheel', e => { e.preventDefault(); const p = [e.clientX, e.clientY], v = unproject(...p); scale(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0015)); const q = project(v); if (q) drag(q, p); }, { passive: false }); // ซูมเข้าหาเมาส์
  app.querySelector('.gaze-tools').onclick = e => { const z = e.target.closest('button')?.dataset.z; if (z === '0') look(F); else if (z) scale(+z); };
  const key = e => {
    if (e.key === 'Escape' && !document.querySelector('.palette-wrap')) { location.hash = '#/'; return; }
    const d = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key], c = [W / 2, H / 2];
    if (d && document.activeElement === pad) { e.preventDefault(); drag(c, [c[0] + d[0], c[1] + d[1]]); } else if (e.key === '+' || e.key === '=') scale(1.15); else if (e.key === '-') scale(0.87);
  };
  addEventListener('keydown', key);
  return () => { removeEventListener('keydown', key); gaze = false; zoom = 1; R = base; hover = picked = null; wait = 10 + rnd() * 10; document.body.classList.remove('gaze'); go(); };
}
