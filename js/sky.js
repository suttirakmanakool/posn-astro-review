// ✨ ท้องฟ้าด้านหลัง: ดาวลอยช้าๆ · ชี้หรือแตะใกล้ดาว → ลากเส้นเชื่อมเป็นกลุ่มดาว · กดที่ว่าง → ดาวตก
// ปิดได้ในหน้าบัญชี · เครื่องที่ตั้ง "ลดการเคลื่อนไหว" จะเห็นเป็นดาวนิ่ง · หยุดวาดเมื่อสลับแท็บ
const KEY = 'sky-off', still = matchMedia('(prefers-reduced-motion: reduce)');
export const skyOn = () => localStorage.getItem(KEY) !== '1';
const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.id = 'sky'; cv.setAttribute('aria-hidden', 'true');
const COLORS = ['#ffffff', '#cfe3ff', '#ffe6c4', '#bcd4ff'];
let W = 0, H = 0, stars = [], shots = [], at = null, raf = 0, last = 0;

function size() {
  if (innerWidth === W && Math.abs(innerHeight - H) < 120 && stars.length) return; // แถบที่อยู่บนมือถือเลื่อนเข้าออก ไม่ต้องสุ่มดาวใหม่
  W = innerWidth; H = innerHeight + 120; const d = Math.min(2, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; cv.style.height = H + 'px'; g.setTransform(d, 0, 0, d, 0, 0);
  stars = Array.from({ length: Math.min(150, Math.round(W * H / 9000)) }, () => { const big = Math.random() < 0.12; return { x: Math.random() * W, y: Math.random() * H, r: big ? 1.6 + Math.random() : 0.5 + Math.random() * 0.8, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 3, p: Math.random() * 6.3, c: COLORS[Math.floor(Math.random() * 4)] }; });
}
function draw(t, dt) {
  g.clearRect(0, 0, W, H);
  for (const s of stars) {
    s.x = (s.x + s.vx * dt + W) % W; s.y = (s.y + s.vy * dt + H) % H;
    g.globalAlpha = 0.35 + 0.3 * Math.sin(t / 1400 + s.p); g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.3); g.fill();
  }
  if (at) {
    const near = stars.map(s => ({ s, d: Math.hypot(s.x - at.x, s.y - at.y) })).filter(o => o.d < 170).sort((a, b) => a.d - b.d).slice(0, 9); g.strokeStyle = '#7cc4ff'; g.lineWidth = 1;
    near.forEach((a, i) => { for (const b of near.slice(i + 1)) { const d = Math.hypot(a.s.x - b.s.x, a.s.y - b.s.y); if (d > 120) continue; g.globalAlpha = 0.5 * (1 - d / 120) * (1 - a.d / 170) * at.k; g.beginPath(); g.moveTo(a.s.x, a.s.y); g.lineTo(b.s.x, b.s.y); g.stroke(); } });
    if (at.touch) { at.k -= dt; if (at.k <= 0) at = null; }
  }
  shots = shots.filter(m => (m.a -= dt * 1.1) > 0);
  for (const m of shots) { m.x += m.vx * dt; m.y += m.vy * dt; const tail = g.createLinearGradient(m.x, m.y, m.x - m.vx * 0.22, m.y - m.vy * 0.22); tail.addColorStop(0, '#fff'); tail.addColorStop(1, '#ffffff00'); g.globalAlpha = m.a; g.strokeStyle = tail; g.lineWidth = 2; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - m.vx * 0.22, m.y - m.vy * 0.22); g.stroke(); }
  g.globalAlpha = 1;
}
function loop(t) { raf = requestAnimationFrame(loop); if (t - last < 32) return; draw(t, Math.min(0.1, (t - last) / 1000)); last = t; } // ไม่เกินราว 30 ภาพต่อวินาที (ประหยัดแบต)
function go() {
  cancelAnimationFrame(raf); raf = 0; cv.hidden = !skyOn(); if (cv.hidden || document.hidden) return;
  size(); if (still.matches) draw(0, 0); else { last = performance.now(); raf = requestAnimationFrame(loop); }
}
export function setSky(on) { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1'); go(); }

document.body.prepend(cv); go();
addEventListener('resize', go); document.addEventListener('visibilitychange', go); still.addEventListener('change', go);
addEventListener('pointermove', e => { at = { x: e.clientX, y: e.clientY, k: 1, touch: e.pointerType !== 'mouse' }; }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { at = null; });
addEventListener('pointerdown', e => {
  if (!raf) return; at = { x: e.clientX, y: e.clientY, k: 1, touch: e.pointerType !== 'mouse' };
  if (!['HTML', 'BODY', 'MAIN'].includes(e.target.tagName)) return; // เฉพาะที่ว่าง
  const a = 0.35 + Math.random() * 0.5, v = 480 + Math.random() * 260, dir = Math.random() < 0.5 ? 1 : -1; if (shots.length < 6) shots.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v, a: 1 });
}, { passive: true });
