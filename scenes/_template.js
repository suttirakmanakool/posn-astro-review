// ฉากใหม่ — แก้โค้ดแล้วกด Ctrl+S หน้าเว็บจะเล่นฉากนี้ใหม่ให้อัตโนมัติ
// พื้นที่วาด 640 x 360 · (0,0) = มุมซ้ายบน
// ตัวช่วย: พิมพ์ s. แล้วเลือกคำสั่งจากรายการ (มีคำอธิบายภาษาไทย)
//          หรือพิมพ์คำไทย เช่น วงกลม / สมการ / เลื่อน / วงโคจร แล้วกด Tab

// desc = คำอธิบายที่ขึ้นในหน้าเพิ่มโจทย์ · params = ตัวอย่างค่าที่ส่งเข้ามาได้
export const info = { desc: 'อธิบายสั้นๆ ว่าฉากนี้แสดงอะไร', params: '{ d: 10 }' };

/** @param {import('../js/anim.js').Stage} s */
export default async function (s, { d = 10 } = {}) {
  s.stars();

  // 1) เขียนสมการขึ้นมา
  const eq = s.tex(320, 60, 'm - M = 5\\log_{10}\\frac{d}{10\\,\\text{pc}}', { size: 28 });
  await s.write(eq);

  // 2) โลกกับดาวขยายขึ้นพร้อมกัน แล้ววาดลูกศรระยะทาง
  const earth = s.circle(110, 230, 12, { fill: s.color.accent });
  const star = s.star(530, 230, 10);
  await s.all(s.grow(earth), s.grow(star));
  const ruler = s.arrow(130, 230, 510, 230, { stroke: s.color.muted });
  await s.draw(ruler, 1);

  // 3) ตัวเลขวิ่ง
  const label = s.text(320, 260, '', { size: 20, color: s.color.good });
  await s.count(label, 0, d, 1.2, v => `d = ${v.toFixed(0)} pc`);
}
