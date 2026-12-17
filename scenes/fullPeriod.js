import { orbit } from './_orbit.js';

export const info = { desc: 'โคจรครบ 1 รอบพร้อมนับเวลา', params: '{ T: 8 }' };

export default async function (s, { T = 8 } = {}) {
  s.stars();
  const o = orbit(s);
  const trail = s.path('', { stroke: s.color.good, width: 3 });
  const clock = s.text(40, 46, '', { size: 24, anchor: 'start', color: s.color.accent, weight: 600 });

  while (true) {
    await s.tween(6, p => {
      trail.setAttribute('d', o.arc(p));
      o.place(o.ast, p);
      clock.textContent = `t = ${(T * p).toFixed(1)} ปี`;
    }, s.ease.linear);
    clock.textContent = `ครบ 1 รอบ: T = ${T} ปี ✓`;
    await s.wait(1.5);
  }
}
