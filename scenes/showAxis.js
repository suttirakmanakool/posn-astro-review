import { orbit } from './_orbit.js';

export const info = { desc: 'แสดงกึ่งแกนเอก a', params: '{ a: 4 }' };

export default async function (s, { a = 4 } = {}) {
  s.stars();
  const o = orbit(s);
  o.ast.style.opacity = 0.45;
  s.loop(t => o.place(o.ast, t / 6));

  const major = s.line(o.cx - o.a, o.cy, o.cx + o.a, o.cy, { stroke: s.color.muted, width: 1.5 });
  await s.draw(major, 1);

  const center = s.dot(o.cx, o.cy);
  await s.grow(center, 0.4);

  const semi = s.line(o.cx, o.cy, o.cx - o.a, o.cy, { stroke: s.color.accent, width: 4 });
  await s.draw(semi, 0.8);

  const lbl = s.tex(o.cx - o.a / 2, o.cy + 30, `a = ${a}\\ \\text{AU}`, { size: 24, color: s.color.accent });
  await s.write(lbl);
}
