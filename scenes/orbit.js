import { orbit } from './_orbit.js';

export const info = { desc: 'วงโคจรวาดขึ้น แล้วดาวเคราะห์น้อยโคจร' };

export default async function (s) {
  s.stars();
  const o = orbit(s);
  s.hide(o.ast); s.hide(o.label);

  await s.all(s.draw(o.path, 1.4), s.grow(o.sun), s.fadeIn(o.glow, 1));
  await s.fadeIn(o.label, 0.4);

  s.loop(t => o.place(o.ast, t / 6));      // โคจรตลอด รอบละ 6 วินาที
  await s.fadeIn(o.ast, 0.5);

  const law = s.tex(110, 50, 'T^2 \\propto a^3', { size: 30 });
  await s.write(law);
}
