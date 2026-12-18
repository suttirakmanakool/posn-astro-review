// 📚 รายการคำสั่งสั้นๆ สำหรับกล่องแนะนำคำสั่ง (แบบ VS Code) และช่องค้นหา
// แต่ละบรรทัด: [ชื่อคำสั่ง, ชนิด, คำค้นภาษาไทย, โค้ดที่แทรก, คำอธิบาย(ถ้าไม่ใส่ = ดึงจากคู่มือ)]
// ชนิด: fn = คำสั่งวาด/ทั่วไป · anim = เคลื่อนไหว · kw = คำของ JavaScript · v = 3 มิติ · val = ค่า/สี/ความเร็ว
// เพิ่มคำสั่งใหม่: เพิ่มบรรทัดในรายการนี้ได้เลย
import { guideSnippets } from './guide.js';

const LIST = [
  // ---------- คำของ JavaScript ----------
  ['await', 'kw', 'รอ รอให้จบ รอให้เสร็จ', 'await ', 'รอให้คำสั่งเคลื่อนไหวเล่นจบก่อน แล้วค่อยทำบรรทัดถัดไป (ไม่ใส่ = เล่นพร้อมบรรทัดถัดไป)'],
  ['const', 'kw', 'ตัวแปร ตั้งชื่อ เก็บค่า', 'const ชื่อ = ', 'ตั้งชื่อให้รูป/ค่า เพื่อสั่งงานภายหลัง เช่น const c = s.circle(...) แล้ว s.moveTo(c, ...)'],
  ['let', 'kw', 'ตัวแปร เปลี่ยนค่าได้', 'let x = 0;', 'ตัวแปรที่เปลี่ยนค่าได้ภายหลัง (const เปลี่ยนไม่ได้)'],
  ['for', 'kw', 'วนซ้ำ ทำซ้ำ ลูป หลายครั้ง', 'for (let i = 0; i < 5; i++) {\n  \n}', 'ทำซ้ำหลายรอบ เช่น วาดจุด 5 จุด (i = 0, 1, 2, 3, 4)'],
  ['if', 'kw', 'ถ้า เงื่อนไข', 'if (เงื่อนไข) {\n  \n}', 'ทำเฉพาะเมื่อเงื่อนไขเป็นจริง เช่น if (t > 2) { ... }'],
  ['else', 'kw', 'ไม่อย่างนั้น มิฉะนั้น', 'else {\n  \n}', 'ใช้ต่อจาก if: ทำเมื่อเงื่อนไขไม่จริง'],
  ['while', 'kw', 'วนซ้ำ ไม่รู้จบ ตลอด', 'while (true) {\n  \n}', 'วนซ้ำตราบที่เงื่อนไขยังจริง · while (true) = วนตลอด (ต้องมี await ข้างใน)'],
  ['function', 'kw', 'ฟังก์ชัน สร้างคำสั่งเอง', 'function ชื่อ() {\n  \n}', 'สร้างคำสั่งของตัวเองไว้เรียกใช้ซ้ำ'],
  ['return', 'kw', 'คืนค่า', 'return ', 'ส่งค่ากลับจากฟังก์ชัน'],
  ['true', 'kw', 'จริง', 'true', 'ค่าความจริง: จริง'],
  ['false', 'kw', 'เท็จ ไม่จริง', 'false', 'ค่าความจริง: เท็จ'],
  ['Math.PI', 'val', 'พาย pi 3.14', 'Math.PI', 'ค่า π = 3.14159...'],
  ['Math.sin', 'fn', 'ไซน์ ตรีโกณ', 'Math.sin(มุม)', 'sin ของมุม (เรเดียน) · องศา → เรเดียน: มุม * Math.PI / 180'],
  ['Math.cos', 'fn', 'โคไซน์ ตรีโกณ', 'Math.cos(มุม)', 'cos ของมุม (เรเดียน)'],
  ['Math.sqrt', 'fn', 'รากที่สอง สแควร์รูท', 'Math.sqrt(x)', 'รากที่สองของ x'],
  ['Math.pow', 'fn', 'ยกกำลัง', 'Math.pow(x, 2)', 'x ยกกำลัง 2 (เขียน x ** 2 ก็ได้)'],
  ['Math.log10', 'fn', 'ลอการิทึม log', 'Math.log10(x)', 'log ฐาน 10 ของ x'],
  ['Math.round', 'fn', 'ปัดเศษ', 'Math.round(x)', 'ปัดเป็นจำนวนเต็มที่ใกล้ที่สุด'],
  ['toFixed', 'fn', 'ทศนิยม กี่ตำแหน่ง', '.toFixed(1)', 'แสดงตัวเลขทศนิยม 1 ตำแหน่ง เช่น (3.14159).toFixed(2) = "3.14"'],

  // ---------- วาด 2 มิติ ----------
  ['s.stars', 'fn', 'ดาวพื้นหลัง ฉากหลัง ท้องฟ้า', 's.stars();'],
  ['s.circle', 'fn', 'วงกลม', 'const c = s.circle(320, 180, 40, { fill: s.color.accent });'],
  ['s.dot', 'fn', 'จุด', 's.dot(320, 180);'],
  ['s.ellipse', 'fn', 'วงรี', 'const el = s.ellipse(320, 180, 140, 70, { fill: \'none\', stroke: s.color.accent });'],
  ['s.rect', 'fn', 'สี่เหลี่ยม กล่อง', 'const box = s.rect(220, 120, 200, 120, { fill: \'none\', stroke: s.color.accent });'],
  ['s.line', 'fn', 'เส้นตรง เส้น', 'const ln = s.line(120, 300, 520, 300, { stroke: s.color.muted });'],
  ['s.arrow', 'fn', 'ลูกศร เวกเตอร์ ทิศ', 'const ar = s.arrow(120, 300, 520, 300);'],
  ['s.polyline', 'fn', 'เส้นหลายจุด เส้นหัก', 's.polyline([[100, 300], [220, 200], [340, 260]], { stroke: s.color.accent });'],
  ['s.path', 'fn', 'เส้นโค้ง path อิสระ', 's.path(\'M 100 300 Q 320 60 540 300\', { stroke: s.color.accent });'],
  ['s.text', 'fn', 'ข้อความ ตัวหนังสือ ป้าย คำ', 'const label = s.text(320, 60, \'ข้อความ\', { size: 24 });'],
  ['s.tex', 'fn', 'สมการ สูตร latex คณิต', 'const eq = s.tex(320, 120, \'E = mc^2\', { size: 30 });'],
  ['s.group', 'fn', 'กลุ่ม รวมหลายรูป', 'const g = s.group();'],
  ['s.star', 'fn', 'ดาว ดวงอาทิตย์ ดาวฤกษ์ เรืองแสง', 'const st = s.star(320, 180, 20);'],
  ['s.orbit', 'fn', 'วงโคจร เคปเลอร์ ดาวเคราะห์', 'const o = s.orbit({ e: 0.5 });'],
  ['o.place', 'fn', 'วางดาวบนวงโคจร เฟส ตำแหน่งบนวงโคจร', 'o.place(o.ast, 0.25);', 'วางดาว o.ast ที่ตำแหน่งบนวงโคจร (เฟส 0 = จุดใกล้สุด, 0.5 = ครึ่งรอบ, 1 = ครบรอบ) · ใช้ใน s.loop ให้โคจร: o.place(o.ast, t / 6)'],
  ['o.arc', 'fn', 'รอยทางโคจร ส่วนโค้ง เส้นทาง', 'o.arc(0, 0.5)', 'ได้เส้นทางโคจรจากเฟสหนึ่งถึงอีกเฟส (ใช้กับ s.path วาดรอยทาง เช่น พื้นที่ที่กวาดได้)'],
  ['o.phase', 'fn', 'เฟสปัจจุบัน ตำแหน่งตอนนี้', 'o.phase(o.ast)', 'บอกเฟสที่ดาวอยู่ตอนนี้ (0–1) · ใช้เริ่มนับต่อจากตำแหน่งปัจจุบันเมื่อเปลี่ยนสไลด์'],
  ['s.axes', 'fn', 'แกน กราฟ แกน x y', 'const ax = s.axes({ xLabel: \'x\', yLabel: \'y\' });'],
  ['s.plot', 'fn', 'กราฟ พล็อต สูตร ฟังก์ชัน', 's.plot(x => x * x, { x: [0, 10], y: [0, 100] });'],

  // ---------- เคลื่อนไหว ----------
  ['s.fadeIn', 'anim', 'ค่อยๆ ปรากฏ จางเข้า โผล่', 'await s.fadeIn(c, 0.5);'],
  ['s.fadeOut', 'anim', 'จางหาย ค่อยๆ หาย ลบ', 'await s.fadeOut(c, 0.5);'],
  ['s.write', 'anim', 'เขียน ปรากฏทีละตัว พิมพ์', 'await s.write(eq);'],
  ['s.draw', 'anim', 'วาดเส้น ลากเส้น', 'await s.draw(ln, 1);'],
  ['s.grow', 'anim', 'ขยาย โผล่ ปรากฏ ขยายขึ้น', 'await s.grow(c);'],
  ['s.show', 'anim', 'แสดง ให้เห็น', 's.show(c);'],
  ['s.hide', 'anim', 'ซ่อน', 's.hide(c);'],
  ['s.moveTo', 'anim', 'เลื่อน ย้าย เคลื่อนที่', 'await s.moveTo(c, 500, 180, 1);'],
  ['s.place', 'anim', 'วาง ย้ายทันที', 's.place(c, 320, 180);'],
  ['s.revolve', 'anim', 'หมุนรอบ โคจรวงกลม ดวงจันทร์', 's.revolve(moon, 320, 180, 110, 4);'],
  ['s.pulse', 'anim', 'กะพริบ เต้น สว่าง', 's.pulse(st, 1.5);'],
  ['s.recolor', 'anim', 'เปลี่ยนสี', 'await s.recolor(c, s.color.warn, 0.5);'],
  ['s.count', 'anim', 'นับเลข ตัวเลขวิ่ง', 'await s.count(label, 0, 10, 1.2, v => `d = ${v.toFixed(1)}`);'],
  ['s.retex', 'anim', 'เปลี่ยนสมการ แทนค่า', 'await s.retex(eq, \'E = 9 \\\\times 10^{16}\', 0.6);'],
  ['s.move', 'anim', 'เปลี่ยนค่า ขนาด ขยาย', 'await s.move(c, { r: 60 }, 1);'],
  ['s.wait', 'anim', 'รอ หยุด หน่วงเวลา พัก', 'await s.wait(1);'],
  ['s.all', 'anim', 'พร้อมกัน เล่นพร้อมกัน', 'await s.all(s.grow(a), s.grow(b));'],
  ['s.loop', 'anim', 'วนซ้ำ ทุกเฟรม ต่อเนื่อง หมุนตลอด', 's.loop(t => {\n  // t = วินาที (นับต่อข้ามสไลด์)\n});'],
  ['s.tween', 'anim', 'ค่อยๆ เปลี่ยน ทีละนิด', 'await s.tween(1, p => {\n  // p เพิ่มจาก 0 ถึง 1\n});'],

  // ---------- ค่า: สี / ความเร็ว ----------
  ...['text ขาว', 'muted เทา จาง', 'accent ฟ้า', 'sun เหลือง ส้ม ดวงอาทิตย์', 'good เขียว ถูก', 'warn แดง ชมพู ผิด เตือน', 'purple ม่วง', 'line น้ำเงิน เส้น']
    .map(x => { const [k, ...th] = x.split(' '); return [`s.color.${k}`, 'val', 'สี ' + th.join(' '), `s.color.${k}`, `สี${th[0]}`]; }),
  ...['linear คงที่ เท่ากัน', 'out เร็วแล้วช้า', 'in ช้าแล้วเร็ว', 'inOut ช้า-เร็ว-ช้า', 'back เลยแล้วเด้งกลับ']
    .map(x => { const [k, ...th] = x.split(' '); return [`s.ease.${k}`, 'val', 'ความเร็ว ' + th.join(' '), `s.ease.${k}`, `ความเร็วแบบ${th.join(' ')} (ใส่ท้าย tween)`]; }),

  // ---------- 3 มิติ ----------
  ['s.view3d', 'v', '3 มิติ สามมิติ กล้อง มุมมอง', 'const v = s.view3d({ scale: 120 });'],
  ['s.sph', 'v', 'พิกัดทรงกลม มุม ละติจูด ลองจิจูด', 's.sph(1, 30, 20)'],
  ['v.sphere', 'v', 'ทรงกลม ลูกโลก ทรงกลมท้องฟ้า', 'v.sphere(1);'],
  ['v.circle', 'v', 'วงกลม 3 มิติ เส้นศูนย์สูตร ขอบฟ้า', 'v.circle([0, 0, 0], [0, 0, 1], 1, { stroke: s.color.accent });'],
  ['v.point', 'v', 'จุด 3 มิติ ดาว', 'const p = v.point([1, 0, 0]);'],
  ['v.line', 'v', 'เส้น 3 มิติ', 'v.line([0, 0, 0], [1, 0, 0]);'],
  ['v.arrow', 'v', 'ลูกศร 3 มิติ เวกเตอร์', 'v.arrow([0, 0, 0], [0, 0, 1]);'],
  ['v.angle', 'v', 'มุม 3 มิติ มุมเงย มุมทิศ', 'v.angle([0, 0, 0], [1, 0, 0], [0, 1, 0], 0.3);'],
  ['v.polyline', 'v', 'เส้นหลายจุด 3 มิติ', 'v.polyline([[0, 0, 0], [1, 0, 0], [1, 1, 0]]);'],
  ['v.text', 'v', 'ข้อความ 3 มิติ ป้าย', 'v.text([1.1, 0, 0], \'ข้อความ\');'],
  ['v.tex', 'v', 'สมการ 3 มิติ', 'v.tex([0, 0, 1.2], \'\\\\alpha\');'],
  ['v.axes', 'v', 'แกน 3 มิติ xyz', 'v.axes(1.3);'],
  ['v.rotateTo', 'v', 'หมุนกล้อง หมุนมุมมอง', 'await v.rotateTo({ yaw: 60, pitch: 20 }, 2);'],
  ['v.spin', 'v', 'หมุนตลอด หมุนรอบ', 'v.spin(20);'],
  ['v.render', 'v', 'วาดใหม่ อัปเดต', 'v.render();'],
];

let cache = null;
/** คืนรายการคำสั่งพร้อมคำอธิบายและตัวอย่างจากคู่มือ */
export function completions() {
  if (cache) return cache;
  const guide = guideSnippets();
  cache = LIST.map(([label, kind, th, insert, desc]) => {
    // หาตัวอย่างในคู่มือที่มีชื่อคำสั่งนี้ (เช่น "s.fadeIn(รูป, วินาที) · s.fadeOut(...)")
    const g = guide.find(it => new RegExp(`(^|[\\s·])${label.replace(/[.$]/g, '\\$&')}($|[\\s(=·])`).test(it.fn));
    return {
      label, kind, th, insert,
      sig: g?.fn || label,
      desc: desc || g?.desc || '',
      example: g?.code || '', exampleWhole: !!g?.whole,
      low: label.toLowerCase(), hay: `${label} ${th} ${desc || g?.desc || ''}`.toLowerCase(),
    };
  });
  return cache;
}

export const KIND_ICON = { kw: '🔑', fn: '🟪', anim: '🎞', v: '🧊', val: '🎨' };

/** จัดอันดับแบบ VS Code: ขึ้นต้นตรง > มีอยู่ในชื่อ > ตัวอักษรเรียงตามลำดับ > คำไทย/คำอธิบาย */
export function rank(query, { limit = 50, loose = true } = {}) {
  const q = query.toLowerCase().trim();
  const all = completions();
  if (!q) return all.slice(0, limit);
  const bare = q.replace(/^s\./, '');
  const out = [];
  const ns = q.match(/^(s|v|o|math)\.(\w+\.)?/)?.[0]; // พิมพ์ "s." แล้ว → แนะนำเฉพาะคำสั่ง s.
  for (const c of all) {
    if (ns && !c.low.startsWith(ns)) continue;
    const name = c.low, short = name.replace(/^(s|v|o|math)\./, '');
    let score = 0;
    if (name.startsWith(q) || short.startsWith(bare)) score = 100 - name.length / 100;
    // ไม่ขึ้นต้นตรง: ต้องพิมพ์อย่างน้อย 2–3 ตัว และตัวแรกต้องตรงต้นคำ (กันคำแนะนำที่ไม่เกี่ยว เช่น x → toFixed)
    else if (bare.length >= 3 && name.includes(bare)) score = 70;
    else if (bare.length >= 2 && camelStart(bare, c.label) && subseq(bare, short)) score = 50;
    else if (loose && q.split(/\s+/).every(w => c.hay.includes(w))) {
      const words = c.th.split(' ');
      score = words.includes(q) ? 45 : words.some(w => w.startsWith(q)) ? 40 : c.th.includes(q) ? 30 : 20;
    }
    if (score) out.push([score, c]);
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
}
// ตัวแรกที่พิมพ์ ตรงกับตัวแรกของชื่อ หรือต้นคำแบบ camelCase (เช่น "mt" → moveTo)
const camelStart = (q, label) => {
  const short = label.replace(/^(s|v|o|Math)\./, '');
  return [short[0], ...short.slice(1).match(/[A-Z]|\.\w/g) || []].some(ch => ch.replace('.', '')[0].toLowerCase() === q[0]);
};
const subseq = (q, s) => { let i = 0; for (const ch of s) if (ch === q[i]) i++; return q.length > 1 && i === q.length; };

/** ไฮไลต์ตัวอักษรที่ตรงกับคำค้น (ตัวหนา) แบบ VS Code */
export function markMatch(label, query, esc) {
  const q = query.toLowerCase().replace(/^s\./, '');
  if (!q || /[฀-๿]/.test(q)) return esc(label);
  const low = label.toLowerCase(), at = low.indexOf(q);
  if (at >= 0) return esc(label.slice(0, at)) + `<b>${esc(label.slice(at, at + q.length))}</b>` + esc(label.slice(at + q.length));
  let i = 0, html = '';
  for (const ch of label) { if (i < q.length && ch.toLowerCase() === q[i]) { html += `<b>${esc(ch)}</b>`; i++; } else html += esc(ch); }
  return html;
}
