// ✨ ท้องฟ้าด้านหลัง: กลุ่มดาวจริงลอยข้ามจอ (ตำแหน่งดาวจาก RA/Dec · เหนืออยู่บน ตะวันออกอยู่ซ้าย เหมือนมองฟ้าจริง)
// ดาวหลบเมาส์แล้วเด้งกลับ · ชี้ใกล้กลุ่มดาว → เห็นชื่อ · กดที่ว่าง → ดาวตก
// ปรับจำนวน 3 ระดับหรือปิดได้ในหน้าบัญชี · เครื่องที่ตั้ง "ลดการเคลื่อนไหว" เห็นเป็นภาพนิ่ง · หยุดวาดเมื่อสลับแท็บ
const KEY = 'sky-level', still = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)');
export const LEVELS = ['ปิด', 'น้อย', 'กลาง', 'มาก'];
export const skyLevel = () => { const v = localStorage.getItem(KEY); return /^[0-3]$/.test(v) ? +v : localStorage.getItem('sky-off') === '1' ? 0 : 2; };
const AMOUNT = [null, { groups: 2.5, dust: 50 }, { groups: 5, dust: 110 }, { groups: 9, dust: 220 }]; // ต่อพื้นที่จอ 1 ล้านพิกเซล

// [ชื่อ, ดาว 'RA(ชม.),Dec(องศา),โชติมาตร ...', เส้น 'a-b-c ...' (ลำดับดาวเริ่มที่ 0)]
const CONS = [
  ['นายพราน · Orion', '5.919,7.41,.5 5.419,6.35,1.6 5.679,-1.94,1.8 5.604,-1.2,1.7 5.533,-.3,2.2 5.796,-9.67,2.1 5.242,-8.2,.1 5.586,9.93,3.4', '7-0-2-3-4-1-7 2-5-6-4 0-1'],
  ['หมีใหญ่ (ดาวจระเข้) · Ursa Major', '11.062,61.75,1.8 11.031,56.38,2.4 11.897,53.69,2.4 12.257,57.03,3.3 12.9,55.96,1.8 13.399,54.93,2.2 13.792,49.31,1.9', '3-0-1-2-3-4-5-6'],
  ['หมีเล็ก · Ursa Minor', '2.53,89.26,2 17.537,86.59,4.4 16.766,82.04,4.2 15.734,77.79,4.3 16.292,75.76,5 15.345,71.83,3 14.845,74.16,2.1', '0-1-2-3-4-5-6-3'],
  ['ค้างคาว · Cassiopeia', '.153,59.15,2.3 .675,56.54,2.2 .945,60.72,2.5 1.43,60.24,2.7 1.907,63.67,3.4', '0-1-2-3-4'],
  ['หงส์ · Cygnus', '20.69,45.28,1.3 20.37,40.26,2.2 20.77,33.97,2.5 19.75,45.13,2.9 19.512,27.96,3.1 19.938,35.08,3.9 21.216,30.23,3.2', '0-1-5-4 6-2-1-3'],
  ['แมงป่อง · Scorpius', '16.49,-26.43,1 16.091,-19.81,2.6 16.005,-22.62,2.3 15.981,-26.11,2.9 16.353,-25.59,2.9 16.598,-28.22,2.8 16.836,-34.29,2.3 16.864,-38.05,3 16.909,-42.36,3.6 17.203,-43.24,3.3 17.622,-43,1.9 17.793,-40.13,3 17.708,-39.03,2.4 17.56,-37.1,1.6', '1-2-3 2-4-0-5-6-7-8-9-10-11-12-13'],
  ['สิงโต · Leo', '10.139,11.97,1.4 10.122,16.76,3.5 10.333,19.84,2 10.278,23.42,3.4 9.879,26.01,3.9 9.764,23.77,3 11.235,20.52,2.6 11.237,15.43,3.3 11.818,14.57,2.1', '5-4-3-2-1-0-7-8-6-2 6-7'],
  ['กางเขนใต้ · Crux', '12.443,-63.1,.8 12.795,-59.69,1.3 12.519,-57.11,1.6 12.252,-58.75,2.8', '0-2 1-3'],
  ['พิณ · Lyra', '18.616,38.78,0 18.746,37.61,4.4 18.835,33.36,3.5 18.982,32.69,3.2 18.908,36.9,4.3', '0-1-2-3-4-1'],
  ['คนคู่ · Gemini', '7.577,31.89,1.6 7.755,28.03,1.1 7.335,21.98,3.5 7.068,20.57,4 6.629,16.4,1.9 6.732,25.13,3 6.383,22.51,2.9 6.248,22.51,3.3 7.186,30.25,4.4 7.599,26.9,4.1 7.741,24.4,3.6', '0-8-5-6-7 8-9-2-3-4 1-9-10'],
  ['วัว · Taurus', '4.599,16.51,.9 4.478,15.87,3.4 4.33,15.63,3.7 4.382,17.54,3.8 4.477,19.18,3.5 5.438,28.61,1.7 5.627,21.14,3 4.011,12.49,3.5', '6-0-1-2-3-4-5 2-7'],
  ['ม้าบิน · Pegasus', '23.079,15.21,2.5 23.063,28.08,2.4 .22,15.18,2.8 .14,29.09,2.1 22.691,10.83,3.4 22.17,6.2,3.5 21.736,9.88,2.4 22.717,30.22,2.9', '0-1-3-2-0-4-5-6 1-7'],
  ['หมาใหญ่ · Canis Major', '6.752,-16.72,-1.5 6.378,-17.96,2 7.14,-26.39,1.8 6.977,-28.97,1.5 7.402,-29.3,2.5 7.05,-23.83,3', '1-0-5-2-4 2-3'],
  ['นกอินทรี · Aquila', '19.846,8.87,.8 19.771,10.61,2.7 19.922,6.41,3.7 19.425,3.11,3.4 19.104,-4.88,3.4 19.09,13.86,3 20.188,-.82,3.2', '5-1-0-2-6 0-3-4'],
  ['คนยิงธนู · Sagittarius', '18.403,-34.38,1.8 18.35,-29.83,2.7 18.466,-25.42,2.8 18.761,-26.99,3.2 18.921,-26.3,2 19.116,-27.67,3.3 19.043,-29.88,2.6 18.097,-30.42,3', '7-0-1-7 1-2-3-4-5-6-3-1 6-0'],
].map(([name, s, l]) => {
  const rad = Math.PI / 180, eq = s.split(' ').map(x => x.split(',').map(Number)), dp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const v = eq.map(([ra, de]) => [Math.cos(de * rad) * Math.cos(ra * 15 * rad), Math.cos(de * rad) * Math.sin(ra * 15 * rad), Math.sin(de * rad)]);
  const sum = [0, 1, 2].map(k => v.reduce((t, p) => t + p[k], 0)), n = Math.hypot(...sum), c = sum.map(x => x / n), h = Math.hypot(c[0], c[1]);
  const east = [-c[1] / h, c[0] / h, 0], north = [-c[2] * c[0] / h, -c[2] * c[1] / h, h]; // ฉายลงระนาบที่สัมผัสทรงกลมท้องฟ้าตรงกลางกลุ่มดาว
  const xy = v.map(p => [-dp(p, east) / dp(p, c), -dp(p, north) / dp(p, c)]), far = Math.max(...xy.map(p => Math.hypot(...p)));
  return { name, pts: xy.map(([x, y], i) => ({ x: x / far, y: y / far, m: eq[i][2] })), lines: l.split(' ').flatMap(p => { const a = p.split('-').map(Number); return a.slice(1).map((b, i) => [a[i], b]); }) };
});

const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.id = 'sky'; cv.setAttribute('aria-hidden', 'true');
const COLORS = ['#ffffff', '#cfe3ff', '#ffe6c4', '#bcd4ff'], VX = 26, VY = 7, REACH = 120; // ความเร็ว (พิกเซล/วินาที) และระยะที่ดาวเริ่มหลบ
let W = 0, H = 0, M = 0, made = 0, dust = [], groups = [], shots = [], at = null, raf = 0, last = 0;
const rnd = Math.random, wrap = (v, n) => ((v + M) % n + n) % n - M;

function build() {
  if (innerWidth === W && Math.abs(innerHeight + 120 - H) < 120 && made === skyLevel()) return; // แถบที่อยู่บนมือถือเลื่อนเข้าออก ไม่ต้องสุ่มดาวใหม่
  made = skyLevel(); W = innerWidth; H = innerHeight + 120;
  const d = Math.min(2, devicePixelRatio || 1), A = AMOUNT[made], area = W * H / 1e6, R = Math.max(70, Math.min(135, W * 0.17)); M = R + 20;
  cv.width = W * d; cv.height = H * d; cv.style.height = H + 'px'; g.setTransform(d, 0, 0, d, 0, 0);
  const w = W + 2 * M, h = H + 2 * M, star = (x, y, r) => ({ x, y, r, ox: 0, oy: 0, vx: 0, vy: 0, p: rnd() * 6.3, c: COLORS[Math.floor(rnd() * 4)] });
  dust = Array.from({ length: Math.round(area * A.dust) }, () => ({ ...star(rnd() * w - M, rnd() * h - M, 0.5 + rnd() * 0.9), k: 0.35 + rnd() * 0.45 })); // k = ดาวไกลลอยช้ากว่า
  groups = []; const ring = (a, b, n) => { const x = Math.abs(a - b); return Math.min(x, n - x); };
  for (const c of [...CONS].sort(() => rnd() - 0.5).slice(0, Math.max(made, Math.round(area * A.groups)))) { // ทุกกลุ่มลอยเร็วเท่ากัน ระยะห่างจึงคงที่ ไม่ซ้อนกัน
    let best = null;
    for (let i = 0; i < 60; i++) { const x = rnd() * w - M, y = rnd() * h - M, gap = Math.min(1e9, ...groups.map(o => Math.hypot(ring(x, o.x, w), ring(y, o.y, h)))); if (!best || gap > best.gap) best = { x, y, gap }; }
    if (best.gap < R * 1.5) break; // จอเต็มแล้ว
    groups.push({ c, x: best.x, y: best.y, glow: 0, stars: c.pts.map(p => star(p.x * R, p.y * R, Math.max(1.1, 3.1 - p.m * 0.45))) });
  }
}
/** ดาวหนีเมาส์ แล้วมีสปริงดึงกลับที่เดิม (x, y = ตำแหน่งเดิมของดาว) */
function dodge(s, x, y, dt) {
  let ax = -s.ox * 30, ay = -s.oy * 30;
  if (at) { const dx = x + s.ox - at.x, dy = y + s.oy - at.y, d = Math.hypot(dx, dy) || 1; if (d < REACH) { const f = 5200 * (1 - d / REACH) * at.k; ax += dx / d * f; ay += dy / d * f; } }
  const slow = Math.exp(-7 * dt); s.vx = (s.vx + ax * dt) * slow; s.vy = (s.vy + ay * dt) * slow; s.ox += s.vx * dt; s.oy += s.vy * dt;
  return [x + s.ox, y + s.oy];
}
function spot(s, [x, y], t, a) { g.globalAlpha = a + 0.2 * Math.sin(t / 900 + s.p); g.fillStyle = s.c; g.beginPath(); g.arc(x, y, s.r, 0, 6.3); g.fill(); }
function draw(t, dt) {
  g.clearRect(0, 0, W, H); const w = W + 2 * M, h = H + 2 * M;
  for (const s of dust) { s.x = wrap(s.x + VX * s.k * dt, w); s.y = wrap(s.y + VY * s.k * dt, h); spot(s, dodge(s, s.x, s.y, dt), t, 0.45); }
  g.lineWidth = 1.2; g.font = "14px 'IBM Plex Sans Thai Looped', sans-serif"; g.textAlign = 'center';
  const close = at && groups.reduce((a, b) => (Math.hypot(a.x - at.x, a.y - at.y) <= Math.hypot(b.x - at.x, b.y - at.y) ? a : b), groups[0]);
  for (const o of groups) {
    o.x = wrap(o.x + VX * dt, w); o.y = wrap(o.y + VY * dt, h);
    const near = o === close && Math.hypot(o.x - at.x, o.y - at.y) < M + 30; o.glow += ((near ? at.k : 0) - o.glow) * Math.min(1, dt * 5);
    const p = o.stars.map(s => dodge(s, o.x + s.x, o.y + s.y, dt));
    g.globalAlpha = 0.34 + 0.36 * o.glow; g.strokeStyle = '#7cc4ff'; g.beginPath(); for (const [a, b] of o.c.lines) { g.moveTo(...p[a]); g.lineTo(...p[b]); } g.stroke();
    o.stars.forEach((s, i) => spot(s, p[i], t, 0.78));
    if (near && o.glow > 0.02) { g.globalAlpha = 0.9 * o.glow; g.fillStyle = '#cfe3ff'; g.fillText(o.c.name, Math.max(120, Math.min(W - 120, at.x)), Math.max(20, at.y - 18)); } // ชื่อขึ้นเหนือเมาส์
  }
  if (at?.touch) { at.k -= dt; if (at.k <= 0) at = null; }
  shots = shots.filter(m => (m.a -= dt * 1.1) > 0);
  for (const m of shots) { m.x += m.vx * dt; m.y += m.vy * dt; const tail = g.createLinearGradient(m.x, m.y, m.x - m.vx * 0.22, m.y - m.vy * 0.22); tail.addColorStop(0, '#fff'); tail.addColorStop(1, '#ffffff00'); g.globalAlpha = m.a; g.strokeStyle = tail; g.lineWidth = 2; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - m.vx * 0.22, m.y - m.vy * 0.22); g.stroke(); }
  g.globalAlpha = 1;
}
function loop(t) { raf = requestAnimationFrame(loop); if (t - last < (coarse.matches ? 30 : 14)) return; draw(t, Math.min(0.05, Math.max(0, t - last) / 1000)); last = t; } // มือถือราว 30 ภาพต่อวินาที (ประหยัดแบต)
function go() {
  cancelAnimationFrame(raf); raf = 0; cv.hidden = !skyLevel(); if (cv.hidden || document.hidden) return;
  build(); if (still.matches) draw(0, 0); else { last = performance.now(); raf = requestAnimationFrame(loop); }
}
export function setSky(level) { localStorage.setItem(KEY, level); go(); }

document.body.prepend(cv); go();
addEventListener('resize', go); document.addEventListener('visibilitychange', go); still.addEventListener('change', go);
const point = e => { at = { x: e.clientX, y: e.clientY, k: 1, touch: e.pointerType !== 'mouse' }; };
addEventListener('pointermove', point, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { at = null; });
addEventListener('pointerdown', e => {
  if (!raf) return; point(e);
  if (!['HTML', 'BODY', 'MAIN'].includes(e.target.tagName)) return; // เฉพาะที่ว่าง
  const a = 0.35 + rnd() * 0.5, v = 480 + rnd() * 260, dir = rnd() < 0.5 ? 1 : -1; if (shots.length < 6) shots.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v, a: 1 });
}, { passive: true });
