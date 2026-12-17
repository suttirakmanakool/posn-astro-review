import { orbit } from './_orbit.js';

export const info = { desc: 'โคจรครบ 1 รอบพร้อมนับเวลา', params: '{ T: 8 }' };

export default async function (s, { T = 8 } = {}) {
  s.stars();
  const o = orbit(s);
  o.ast.style.opacity = 1;
  const trail = s.path('', { stroke: s.color.good, width: 3 });
  const clock = s.text(40, 46, '', { size: 24, anchor: 'start', color: s.color.accent, weight: 600 });

  // ใช้นาฬิกาของ s.loop (นับต่อเนื่องข้ามสไลด์) → ดาวโคจรต่อจากสไลด์ก่อน ไม่กระโดดกลับจุดเริ่ม
  let start = null;
  s.loop(t => {
    const p = t / 6;                 // รอบละ 6 วินาที (เท่ากับฉากก่อนหน้า)
    start ??= p;                     // เริ่มนับรอบจากตำแหน่งตอนเปิดสไลด์นี้
    const n = Math.floor(p - start), f = p - start - n;
    o.place(o.ast, p);
    trail.setAttribute('d', o.arc(start + n, start + n + f));
    clock.textContent = n >= 1 && f < 0.25 ? `ครบ 1 รอบ: T = ${T} ปี ✓` : `t = ${(T * f).toFixed(1)} ปี`;
  });
}
