// 📖 คู่มือการทำเฉลยด้วยโค้ด — ทุกตัวอย่างกด ▶ เล่นดูผลได้ทันที
// เพิ่มหัวข้อ/ตัวอย่าง: แก้ SECTIONS ด้านล่าง (code = สิ่งที่เขียนในฟังก์ชันฉาก)
import { esc, tex, toast } from './util.js';
import { playScene, stopScene } from './scenes.js';
import { highlight } from './highlight.js';

const R = String.raw; // เขียนโค้ดตัวอย่างโดยไม่ต้อง escape \

// item: { fn: ชื่อคำสั่ง, desc, params: [[ชื่อ, ความหมาย]], code, run: false = ไม่มีปุ่มเล่น, lang }
const SECTIONS = [
  {
    id: 'start', title: '🚀 เริ่มต้น',
    intro: `
      <p>ภาพเคลื่อนไหวในสไลด์เรียกว่า <b>ฉาก</b> — 1 ฉาก = 1 ไฟล์ในโฟลเดอร์ <code>scenes/</code></p>
      <ol>
        <li>หน้าแก้โจทย์ → สไลด์ที่ต้องการ → <b>🧩 เขียนโค้ดเอง</b> → ตั้งชื่อ (ภาษาอังกฤษ) → ไฟล์เปิดใน VS Code</li>
        <li>เขียนคำสั่งในฟังก์ชัน → กด <b>Ctrl+S</b> → หน้าเว็บเล่นฉากใหม่ให้ทันที (เปิดหน้าเฉลยค้างไว้ข้างๆ)</li>
        <li>ในหน้าแก้โจทย์ เลือกชื่อฉากในช่อง "ภาพเคลื่อนไหว" ของสไลด์นั้น</li>
      </ol>
      <p>ตัวช่วยใน VS Code: พิมพ์ <code>s.</code> แล้วเลือกคำสั่ง (มีคำอธิบายไทย) · พิมพ์คำไทย เช่น <code>วงกลม</code> <code>สมการ</code> <code>ทรงกลมฟ้า</code> แล้วกด <b>Tab</b></p>`,
    items: [
      {
        fn: 'โครงไฟล์ฉาก (ทั้งไฟล์)', desc: 'ทุกไฟล์ฉากมีหน้าตาแบบนี้ — info คือคำอธิบายที่ขึ้นในหน้าแก้โจทย์, ตัวแปรในวงเล็บ { d = 10 } คือค่าที่รับจาก "ค่าที่ส่งให้ฉาก" ของสไลด์ (ใส่ค่าเริ่มต้นไว้เสมอ)',
        code: R`export const info = { desc: 'ระยะทางของดาว', params: '{ d: 10 }' };

/** @param {import('../js/anim.js').Stage} s */
export default async function (s, { d = 10 } = {}) {
  s.stars();
  const eq = s.tex(320, 80, 'd = ' + d + '\\ \\text{pc}', { size: 34 });
  await s.write(eq);
}`,
      },
      {
        fn: 'พิกัดบนเวที', desc: 'เวทีกว้าง 640 สูง 360 · (0, 0) อยู่มุมซ้ายบน · x เพิ่มไปทางขวา · <b>y เพิ่มลงล่าง</b> (กลับกับกราฟคณิตศาสตร์) · จุดกึ่งกลางจอคือ (320, 180)',
        code: R`s.dot(0, 0, { r: 6 });        s.text(40, 16, '(0, 0)', { size: 14 });
s.dot(320, 180, { r: 6 });    s.text(320, 160, '(320, 180) กลางจอ', { size: 14 });
s.dot(640, 360, { r: 6 });    s.text(580, 344, '(640, 360)', { size: 14 });
s.arrow(60, 60, 200, 60, { stroke: s.color.good });  s.text(230, 60, 'x', { color: s.color.good });
s.arrow(60, 60, 60, 160, { stroke: s.color.warn });  s.text(60, 180, 'y', { color: s.color.warn });`,
      },
      {
        fn: 'await = รอให้จบก่อน', desc: 'คำสั่งเคลื่อนไหวต้องมี <code>await</code> ข้างหน้า ไม่อย่างนั้นทุกอย่างจะเล่นพร้อมกันหมด · บรรทัดที่ไม่มี await จะทำทันทีแล้วไปบรรทัดถัดไป',
        code: R`const a = s.circle(200, 180, 30, { fill: s.color.accent });
await s.grow(a);           // 1) รอให้ขยายเสร็จ
const b = s.circle(440, 180, 30, { fill: s.color.sun });
await s.grow(b);           // 2) แล้วค่อยขยายวงที่สอง
await s.moveTo(a, 320, 100, 1);   // 3) แล้วค่อยเลื่อน`,
      },
    ],
  },

  {
    id: 'question', title: '📄 ไฟล์โจทย์และสไลด์',
    intro: `<p>โจทย์ 1 ข้อ = 1 ไฟล์ใน <code>questions/</code> · ปกติสร้างจากหน้าเว็บ (เฉลย → ＋ เพิ่มโจทย์) แต่เขียน/แก้ใน VS Code ได้เหมือนกัน</p>`,
    items: [
      {
        fn: 'โครงไฟล์โจทย์', run: false,
        desc: 'สไลด์แต่ละอันใน steps ใส่ได้: <code>text</code> คำอธิบาย (ใส่ $...$ ได้) · <code>math</code> สมการตัวใหญ่ · <code>image</code> รูป · <code>scene</code> ชื่อฉาก · <code>params</code> ค่าที่ส่งให้ฉาก',
        code: R`export default {
  folder: "กลศาสตร์ท้องฟ้า",
  title: "คาบของดาวเคราะห์น้อย",
  question: "ดาวเคราะห์น้อยมีกึ่งแกนเอก 4 AU จงหาคาบ",
  images: ["questions/images/q1.jpg"],          // ไม่มีก็ลบบรรทัดนี้
  steps: [
    { text: "ใช้กฎข้อที่ 3 ของเคปเลอร์", math: "T^2 = a^3", scene: "orbit" },
    { text: "แทนค่า $a = 4$", math: "T^2 = 4^3 = 64", scene: "showAxis", params: { a: 4 } },
    { text: "ดูรูปประกอบ", image: "questions/images/q1-step3.png" },
    { text: "ถอดราก", math: "T = 8\\ \\text{ปี}" }
  ]
}`,
      },
      {
        fn: 'ฉากเฉพาะข้อ (เขียนในไฟล์โจทย์เลย)', run: false,
        desc: 'ถ้าฉากใช้แค่ข้อเดียว เขียนเป็นฟังก์ชันใน scene ได้เลย ไม่ต้องสร้างไฟล์แยก (ข้อนี้จะแก้ได้เฉพาะใน VS Code)',
        code: R`steps: [
  {
    text: "ดาวสองดวงโคจรรอบกัน",
    scene: async (s) => {
      const a = s.star(260, 180, 14);
      const b = s.star(380, 180, 9, { color: s.color.accent });
      s.revolve(b, 320, 180, 60, 3);
      s.revolve(a, 320, 180, 30, 3);
    }
  }
]`,
      },
    ],
  },

  {
    id: 'latex', title: '∑ สมการ LaTeX',
    intro: `<p>ใช้ได้ทั้งในช่อง "สมการ" ของสไลด์ และใน <code>s.tex(...)</code></p>
      <p class="callout">⚠ ในไฟล์ .js ต้องเขียน <b>\\ สองตัว</b> แทน \\ ตัวเดียว เช่น <code>'\\\\frac{a}{b}'</code> · แต่ในช่องกรอกบนหน้าเว็บพิมพ์ตัวเดียวตามปกติ</p>`,
    cheat: [
      ['a^2', 'ยกกำลัง'], ['a_{1}', 'ตัวห้อย'], [R`\frac{a}{b}`, 'เศษส่วน'], [R`\sqrt{x}`, 'ราก'], [R`\sqrt[3]{x}`, 'รากที่ 3'],
      [R`\log_{10} x`, 'ล็อก'], [R`\sin\theta`, 'ตรีโกณ'], [R`\times`, 'คูณ'], [R`\approx`, 'ประมาณ'], [R`\propto`, 'แปรผันตาม'],
      [R`\pi`, 'พาย'], [R`\alpha\ \beta\ \delta\ \lambda`, 'อักษรกรีก'], [R`\Delta`, 'เดลตา'], [R`\odot`, 'ดวงอาทิตย์ (M_\odot)'], [R`^\circ`, 'องศา'],
      [R`\text{AU}`, 'ตัวหนังสือปกติ'], [R`a\ b`, 'เว้นวรรค'], [R`\vec{F}`, 'เวกเตอร์'], [R`\left( \frac{a}{b} \right)`, 'วงเล็บพอดี'],
      [R`\sum_{i=1}^{n}`, 'ผลรวม'], [R`\int_0^1`, 'อินทิกรัล'], [R`\le\ \ge\ \ne`, 'มากน้อย'], [R`\cdot`, 'จุดคูณ'], [R`10^{-3}`, 'ยกกำลังลบ'],
    ],
    items: [],
  },

  {
    id: 'draw2d', title: '✏️ วาด 2 มิติ',
    intro: '<p>คำสั่งวาดจะคืนค่า "รูป" ให้เก็บใส่ตัวแปร (const) ไว้สั่งให้เคลื่อนไหวทีหลัง · ทุกคำสั่งรับ <code>opt</code> ท้ายสุดสำหรับสีและสไตล์ (ดูหมวด 🎨)</p>',
    items: [
      { fn: 's.circle(x, y, r, opt)', desc: 'วงกลมศูนย์กลาง (x, y) รัศมี r', params: [['x, y', 'จุดศูนย์กลาง'], ['r', 'รัศมี (พิกเซล)']],
        code: R`const a = s.circle(220, 180, 40, { fill: s.color.accent });
const b = s.circle(420, 180, 40, { fill: 'none', stroke: s.color.sun, width: 3 });
await s.all(s.grow(a), s.draw(b));` },
      { fn: 's.dot(x, y, opt)', desc: 'จุดเล็ก (วงกลมรัศมี 4) ใช้มาร์กตำแหน่ง',
        code: R`for (let i = 0; i < 8; i++) s.dot(80 + i * 70, 180 - i * 15);` },
      { fn: 's.ellipse(x, y, rx, ry, opt)', desc: 'วงรี รัศมีแนวนอน rx แนวตั้ง ry',
        code: R`const e = s.ellipse(320, 180, 220, 110, { stroke: s.color.line, dash: '6 6' });
await s.draw(e, 1.5);` },
      { fn: 's.rect(x, y, w, h, opt)', desc: 'สี่เหลี่ยม มุมซ้ายบน (x, y) กว้าง w สูง h (มุมมนอัตโนมัติ)',
        code: R`const box = s.rect(200, 120, 240, 120, { stroke: s.color.good, fill: 'rgba(123,224,168,0.1)' });
await s.draw(box);
await s.write(s.text(320, 180, 'กล้องโทรทรรศน์'));` },
      { fn: 's.line(x1, y1, x2, y2, opt)', desc: 'เส้นตรงจาก (x1, y1) ไป (x2, y2)',
        code: R`const l = s.line(100, 300, 540, 60, { stroke: s.color.warn, width: 3 });
await s.draw(l, 1);` },
      { fn: 's.arrow(x1, y1, x2, y2, opt)', desc: 'ลูกศรชี้ไป (x2, y2) — ใช้แทนแรง ความเร็ว ทิศแสง',
        code: R`const earth = s.circle(160, 180, 16, { fill: s.color.accent });
const light = s.arrow(480, 180, 190, 180, { stroke: s.color.sun, width: 3 });
await s.draw(light, 1.2);
await s.write(s.text(335, 155, 'แสงจากดาว', { color: s.color.sun }));` },
      { fn: 's.polyline([[x, y], ...], opt)', desc: 'เส้นต่อจุดหลายจุด',
        code: R`const zig = s.polyline([[80, 260], [200, 100], [320, 260], [440, 100], [560, 260]], { stroke: s.color.purple, width: 3 });
await s.draw(zig, 1.5);` },
      { fn: 's.path(d, opt)', desc: 'เส้นอิสระแบบ SVG path (ขั้นสูง) — M = ย้ายไป, L = ลากเส้น, Q = โค้ง, Z = ปิดรูป',
        code: R`const curve = s.path('M 80 280 Q 320 -40 560 280', { stroke: s.color.accent, width: 3 });
await s.draw(curve, 1.5);` },
      { fn: 's.text(x, y, ข้อความ, { size, color, anchor, weight })', desc: 'ข้อความ (ไทยได้) · anchor: "start" ชิดซ้าย / "middle" กึ่งกลาง (ค่าเริ่มต้น) / "end" ชิดขวา',
        params: [['size', 'ขนาดตัวอักษร (18)'], ['weight', 'ความหนา 400 ปกติ / 700 หนา']],
        code: R`await s.write(s.text(320, 120, 'หัวข้อใหญ่', { size: 34, weight: 700 }));
await s.write(s.text(40, 200, 'ชิดซ้าย', { anchor: 'start', color: s.color.good }));
await s.write(s.text(600, 260, 'ชิดขวา', { anchor: 'end', color: s.color.sun }));` },
      { fn: 's.tex(x, y, latex, { size, color })', desc: 'สมการ LaTeX กึ่งกลางที่ (x, y) (อย่าลืม \\\\ สองตัว)',
        code: R`const eq = s.tex(320, 140, 'F = \\frac{G M m}{r^2}', { size: 40 });
await s.write(eq);
await s.write(s.tex(320, 240, 'L = 4\\pi R^2 \\sigma T^4', { size: 30, color: s.color.sun }));` },
      { fn: 's.group()', desc: 'กลุ่ม — ใส่หลายรูปไว้ด้วยกัน แล้วสั่งเคลื่อนไหวทั้งกลุ่มทีเดียว (ใช้ g.appendChild(รูป))',
        code: R`const g = s.group();
g.appendChild(s.circle(150, 180, 22, { fill: s.color.accent }));
g.appendChild(s.text(150, 220, 'โลก', { size: 14 }));
await s.fadeIn(g);
await s.moveTo(g, 480, 180, 1.5);` },
    ],
  },

  {
    id: 'style', title: '🎨 สีและสไตล์',
    intro: '<p>สีสำเร็จรูปเรียกด้วย <code>s.color.ชื่อ</code> หรือใช้รหัสสี เช่น <code>\'#ff9900\'</code></p>',
    colors: true,
    items: [
      { fn: 'opt (ตัวเลือกท้ายคำสั่งวาด)', desc: 'ใส่ใน { } ท้ายคำสั่งวาดทุกคำสั่ง',
        params: [['fill', 'สีพื้น (\'none\' = โปร่ง)'], ['stroke', 'สีเส้น'], ['width', 'ความหนาเส้น'], ['dash', 'เส้นประ เช่น \'6 6\''], ['opacity', 'ความทึบ 0–1']],
        code: R`s.circle(120, 180, 40, { fill: s.color.sun });
s.circle(260, 180, 40, { fill: 'none', stroke: s.color.accent, width: 4 });
s.circle(400, 180, 40, { fill: 'none', stroke: s.color.good, width: 2, dash: '6 6' });
s.circle(540, 180, 40, { fill: s.color.purple, opacity: 0.4 });` },
    ],
  },

  {
    id: 'astro', title: '🌌 ดาราศาสตร์สำเร็จรูป',
    items: [
      { fn: 's.stars(n)', desc: 'ดาวพื้นหลัง n ดวง (ค่าเริ่มต้น 70) — ใส่บรรทัดแรกของแทบทุกฉาก',
        code: R`s.stars(150);` },
      { fn: 's.star(x, y, r, { color })', desc: 'ดาวฤกษ์มีแสงเรือง',
        code: R`s.stars();
const sun = s.star(200, 180, 22);
const red = s.star(440, 180, 12, { color: s.color.warn });
await s.all(s.grow(sun), s.grow(red));` },
      { fn: 's.orbit({ cx, cy, a, e, label })', desc: 'วงโคจรวงรี + ดาวกลางที่โฟกัส + ดาวเคราะห์ (เคลื่อนที่ตามกฎข้อ 2 ของเคปเลอร์)',
        params: [['a', 'กึ่งแกนเอก (พิกเซล)'], ['e', 'ความรี 0–0.95'], ['o.ast', 'ดาวเคราะห์'], ['o.place(o.ast, เฟส)', 'วางดาวเคราะห์ที่เฟส 0–1 (1 = ครบรอบ)'], ['o.arc(เฟส)', 'เส้นทางจากเฟส 0 ถึงเฟสนั้น'], ['o.path, o.sun, o.glow, o.label', 'ส่วนประกอบ']],
        code: R`s.stars();
const o = s.orbit({ a: 220, e: 0.5 });
await s.all(s.draw(o.path, 1.4), s.grow(o.sun));
s.loop(t => o.place(o.ast, t / 5));   // โคจรรอบละ 5 วินาที` },
      { fn: 'รอยทางโคจร (o.arc)', desc: 'วาดรอยทางที่ดาวเคราะห์ผ่านไปแล้ว',
        code: R`s.stars();
const o = s.orbit({ e: 0.7 });
const trail = s.path('', { stroke: s.color.good, width: 3 });
await s.tween(5, p => { trail.setAttribute('d', o.arc(p)); o.place(o.ast, p); }, s.ease.linear);` },
    ],
  },

  {
    id: 'graph', title: '📈 กราฟ',
    items: [
      { fn: 's.axes({ box, xLabel, yLabel })', desc: 'แกน x-y · box = [x, y, กว้าง, สูง] ของพื้นที่กราฟ (ค่าเริ่มต้น [60, 40, 520, 280])',
        code: R`const ax = s.axes({ xLabel: 'เวลา (วัน)', yLabel: 'ความสว่าง' });
await s.fadeIn(ax);` },
      { fn: 's.plot(x => สูตร, { x: [ต่ำ, สูง], y: [ต่ำ, สูง], box })', desc: 'กราฟฟังก์ชัน · ใช้ Math.sin, Math.exp, Math.sqrt, ** ยกกำลัง',
        code: R`s.axes({ xLabel: 'x', yLabel: 'y' });
const g1 = s.plot(x => x ** 2, { x: [0, 3], y: [0, 9] });
const g2 = s.plot(x => 3 * Math.sin(2 * x) + 4.5, { x: [0, 3], y: [0, 9], stroke: s.color.sun });
await s.draw(g1, 1.2);
await s.draw(g2, 1.2);` },
      { fn: 'ตัวอย่าง: เส้นโค้งวัตถุดำ + กฎของวีน', desc: 'พลอตสูตรพลังค์ (ปรับหน่วยให้อ่านง่าย) ที่ 2 อุณหภูมิ',
        code: R`const B = T => x => (1 / x ** 5) / (Math.exp(14.39 / (x * T)) - 1);   // x = ความยาวคลื่น (ไมครอน), T หน่วยพันเคลวิน
s.axes({ xLabel: 'λ (μm)', yLabel: 'ความเข้ม' });
const hot = s.plot(B(6), { x: [0.1, 3], y: [0, 50], stroke: s.color.accent });
const cool = s.plot(B(4.5), { x: [0.1, 3], y: [0, 50], stroke: s.color.warn });
await s.all(s.draw(hot, 1.5), s.draw(cool, 1.5));
await s.write(s.tex(430, 90, '\\lambda_{max} T = b', { size: 24 }));` },
    ],
  },

  {
    id: 'anim', title: '🎬 เคลื่อนไหว',
    intro: '<p>ใส่ <code>await</code> ข้างหน้าเพื่อรอให้จบก่อน · ตัวเลขท้ายสุดของแต่ละคำสั่ง = เวลา (วินาที)</p>',
    items: [
      { fn: 's.fadeIn(รูป, วินาที) · s.fadeOut(รูป, วินาที)', desc: 'ค่อยๆ ปรากฏ / ค่อยๆ จางหาย',
        code: R`const c = s.circle(320, 180, 50, { fill: s.color.purple });
await s.fadeIn(c, 1);
await s.fadeOut(c, 1);` },
      { fn: 's.write(รูป, วินาที)', desc: 'เขียนขึ้นมา (จางเข้า + ลอยขึ้น) — เหมาะกับข้อความและสมการ',
        code: R`await s.write(s.tex(320, 120, 'T^2 = a^3', { size: 36 }));
await s.write(s.text(320, 220, 'กฎข้อที่ 3 ของเคปเลอร์'));` },
      { fn: 's.draw(รูป, วินาที)', desc: 'ลากเส้นให้ปรากฏทีละนิด — ใช้กับเส้น วงกลม วงรี กราฟ และวัตถุ 3 มิติ',
        code: R`const c = s.circle(320, 180, 100, { fill: 'none', stroke: s.color.accent, width: 3 });
await s.draw(c, 2);` },
      { fn: 's.grow(รูป, วินาที)', desc: 'ขยายจากจุดกลาง (เด้งนิดๆ)',
        code: R`await s.grow(s.star(320, 180, 30), 0.8);` },
      { fn: 's.show(รูป) · s.hide(รูป)', desc: 'แสดง / ซ่อนทันที (ไม่ต้อง await) — ใช้ซ่อนไว้ก่อนแล้วค่อยให้ปรากฏ',
        code: R`const a = s.circle(320, 180, 40, { fill: s.color.good });
s.hide(a);
await s.wait(1);
s.show(a);` },
      { fn: 's.moveTo(รูป, x, y, วินาที)', desc: 'เลื่อนจุดกึ่งกลางของรูปไปที่ (x, y) — ใช้ได้กับทุกรูป รวมถึงข้อความ สมการ กลุ่ม',
        code: R`const p = s.circle(80, 300, 16, { fill: s.color.sun });
await s.moveTo(p, 320, 80, 1);
await s.moveTo(p, 560, 300, 1);` },
      { fn: 's.place(รูป, x, y)', desc: 'ย้ายไปที่ (x, y) ทันที (ไม่ต้อง await) — ใช้คู่กับ s.loop ทำการเคลื่อนที่แบบกำหนดเอง',
        code: R`const p = s.circle(0, 0, 10, { fill: s.color.accent });
s.loop(t => s.place(p, 320 + 200 * Math.sin(t), 180 + 60 * Math.sin(2 * t)));   // รูปเลข 8` },
      { fn: 's.revolve(รูป, x, y, r, รอบละกี่วินาที)', desc: 'โคจรเป็นวงกลมรอบ (x, y) ตลอด (ไม่ต้อง await)',
        code: R`s.star(320, 180, 20);
const moon = s.circle(0, 0, 8, { fill: s.color.text });
s.revolve(moon, 320, 180, 110, 3);` },
      { fn: 's.pulse(รูป, จังหวะ)', desc: 'กะพริบเป็นจังหวะตลอด (เช่น ดาวแปรแสง)',
        code: R`const v = s.star(320, 180, 20, { color: s.color.warn });
s.pulse(v, 1.5);
s.text(320, 250, 'ดาวแปรแสง', { color: s.color.muted });` },
      { fn: 's.recolor(รูป, สี, วินาที)', desc: 'เปลี่ยนสี (ทั้งสีพื้นและสีเส้น)',
        code: R`const st = s.star(320, 180, 26, { color: s.color.accent });
await s.wait(0.5);
await s.recolor(st, s.color.sun, 1);
await s.recolor(st, s.color.warn, 1);` },
      { fn: 's.count(ข้อความ, จาก, ถึง, วินาที, รูปแบบ)', desc: 'ตัวเลขวิ่ง · รูปแบบเป็นฟังก์ชันรับค่า v คืนข้อความ',
        code: R`const t = s.text(320, 180, '', { size: 36, color: s.color.good });
await s.count(t, 0, 8, 2, v => 'T = ' + v.toFixed(1) + ' ปี');` },
      { fn: 's.retex(สมการ, latex ใหม่, วินาที)', desc: 'เปลี่ยนสมการทีละขั้น — ใช้แสดงการแทนค่า/จัดรูป',
        code: R`const eq = s.tex(320, 180, 'T^2 = a^3', { size: 40 });
await s.write(eq);
await s.wait(0.6);
await s.retex(eq, 'T^2 = 4^3 = 64');
await s.wait(0.6);
await s.retex(eq, 'T = 8\\ \\text{ปี}');` },
      { fn: 's.move(รูป, { attribute: ค่า }, วินาที)', desc: 'เปลี่ยนค่าตัวเลขของรูปโดยตรง (ขั้นสูง) เช่น ขยายรัศมี r',
        code: R`const c = s.circle(320, 180, 10, { fill: 'none', stroke: s.color.sun, width: 3 });
await s.move(c, { r: 140 }, 2);` },
    ],
  },

  {
    id: 'time', title: '⏱ จังหวะเวลา',
    items: [
      { fn: 'await s.wait(วินาที)', desc: 'หยุดรอ',
        code: R`await s.write(s.text(320, 140, 'นับ 1'));
await s.wait(1);
await s.write(s.text(320, 220, 'นับ 2'));` },
      { fn: 'await s.all(คำสั่ง1, คำสั่ง2, ...)', desc: 'เล่นหลายอย่างพร้อมกัน แล้วรอให้จบทั้งหมด (ไม่ต้องใส่ await ในวงเล็บ)',
        code: R`const a = s.circle(160, 180, 30, { fill: s.color.accent });
const b = s.circle(480, 180, 30, { fill: s.color.sun });
await s.all(s.grow(a), s.grow(b), s.write(s.text(320, 260, 'พร้อมกัน')));` },
      { fn: 's.loop(t => { ... })', desc: 'ทำซ้ำทุกเฟรมตลอดจนเปลี่ยนสไลด์ · t = เวลาเป็นวินาที (ไม่ต้อง await) · <b>t นับต่อเนื่องข้ามสไลด์</b> — ของที่โคจร/หมุนด้วย loop จึงไม่กลับไปเริ่มใหม่เมื่อกดสไลด์ถัดไป',
        code: R`const c = s.circle(320, 180, 20, { fill: s.color.good });
s.loop(t => c.setAttribute('r', 20 + 15 * Math.sin(3 * t)));` },
      { fn: 'await s.tween(วินาที, t => { ... }, ความเร็ว)', desc: 'ทำอะไรก็ได้ตาม t ที่วิ่งจาก 0 → 1 ในเวลาที่กำหนด (ใช้สร้างการเคลื่อนไหวแบบใหม่เอง)',
        code: R`const bar = s.rect(120, 170, 0, 20, { fill: s.color.accent, stroke: 'none' });
await s.tween(2, t => bar.setAttribute('width', 400 * t));` },
      { fn: 's.ease.linear / out / in / inOut / back', desc: 'รูปแบบความเร็ว ใส่เป็นตัวสุดท้ายของ tween / moveTo / move',
        code: R`const names = ['linear', 'out', 'in', 'inOut', 'back'];
const balls = names.map((n, i) => { s.text(70, 60 + i * 60, n, { size: 14, anchor: 'start' }); return s.circle(150, 60 + i * 60, 10, { fill: s.color.accent }); });
await s.all(...balls.map((b, i) => s.moveTo(b, 560, 60 + i * 60, 2, s.ease[names[i]])));` },
      { fn: 'วนซ้ำทั้งฉาก (while)', desc: 'ให้ทั้งลำดับเล่นซ้ำไปเรื่อยๆ',
        code: R`const c = s.circle(120, 180, 20, { fill: s.color.sun });
while (true) {
  await s.moveTo(c, 520, 180, 1.2);
  await s.moveTo(c, 120, 180, 1.2);
}` },
    ],
  },

  {
    id: 'three', title: '🧊 3 มิติ',
    intro: `<p>สร้างมุมมอง 3 มิติด้วย <code>const v = s.view3d({...})</code> แล้ววาดผ่าน <code>v.</code> · พิกัด [x, y, z] โดย <b>z ชี้ขึ้น</b> (จุดเหนือศีรษะ / ขั้วฟ้าเหนือ) · 1 หน่วย = scale พิกเซล</p>
      <p>ส่วนที่อยู่ด้านหลังทรงกลมจะเป็น<b>เส้นประอัตโนมัติ</b> · คำสั่งเคลื่อนไหว 2 มิติ (fadeIn, draw, grow, write, recolor) ใช้กับวัตถุ 3 มิติได้เลย</p>`,
    items: [
      { fn: 's.view3d({ x, y, scale, yaw, pitch })', desc: 'สร้างมุมมอง 3 มิติ',
        params: [['x, y', 'ตำแหน่งจุดกำเนิดบนจอ (320, 185)'], ['scale', '1 หน่วยกี่พิกเซล (120)'], ['yaw', 'หมุนซ้าย-ขวา (องศา)'], ['pitch', 'ก้มมองลงจากด้านบน (องศา)']],
        code: R`const v = s.view3d({ scale: 120, yaw: -35, pitch: 20 });
const ax = v.axes(1.3);
await s.fadeIn(ax);
await v.rotateTo({ yaw: 40, pitch: 35 }, 2);` },
      { fn: 's.sph(r, lon, lat)', desc: 'แปลงมุม → จุด [x, y, z] บนทรงกลมรัศมี r · lon = มุมรอบแกนตั้ง (มุมทิศ / RA) · lat = มุมเงย / เดคลิเนชัน (องศา)',
        code: R`const v = s.view3d({ pitch: 25 });
v.sphere(1);
for (let lon = 0; lon < 360; lon += 30) v.point(s.sph(1, lon, 30), { r: 4 });
v.circle([0, 0, Math.sin(30 * Math.PI / 180)], [0, 0, 1], Math.cos(30 * Math.PI / 180), { stroke: s.color.sun });` },
      { fn: 'v.sphere(r, opt)', desc: 'ทรงกลม (เช่น ทรงกลมท้องฟ้า โลก) — ใส่ { at: [x,y,z] } เพื่อย้ายตำแหน่ง',
        code: R`const v = s.view3d();
await s.grow(v.sphere(1));
await s.grow(v.sphere(0.25, { at: [1.4, 0, 0.3], fill: 'rgba(255,198,92,0.3)', stroke: s.color.sun }));` },
      { fn: 'v.circle(ศูนย์กลาง, ทิศตั้งฉาก, รัศมี, opt)', desc: 'วงกลมในอวกาศ — เส้นขอบฟ้า/ศูนย์สูตร: ทิศตั้งฉาก [0,0,1] · เส้นเมริเดียน: [0,1,0] หรือ [1,0,0] · วงเอียง: เช่น [0, Math.sin(i), Math.cos(i)]',
        code: R`const v = s.view3d({ pitch: 20 });
v.sphere(1);
const eq = v.circle([0, 0, 0], [0, 0, 1], 1, { stroke: s.color.good });
const mer = v.circle([0, 0, 0], [0, 1, 0], 1, { stroke: s.color.accent });
const tilt = 23.5 * Math.PI / 180;
const ecl = v.circle([0, 0, 0], [0, Math.sin(tilt), Math.cos(tilt)], 1, { stroke: s.color.sun });
await s.draw(eq, 1); await s.draw(mer, 1); await s.draw(ecl, 1);` },
      { fn: 'v.point(p, { r, fill })', desc: 'จุด/ดาว ที่ตำแหน่ง p · ย้ายด้วย v.moveTo(จุด, ตำแหน่งใหม่, วินาที)',
        code: R`const v = s.view3d();
v.sphere(1);
const star = v.point(s.sph(1, 0, 10), { r: 7 });
await s.grow(star);
await v.moveTo(star, s.sph(1, 0, 70), 2);` },
      { fn: 'v.line(p1, p2, opt) · v.arrow(p1, p2, opt)', desc: 'เส้น / ลูกศร 3 มิติ',
        code: R`const v = s.view3d({ pitch: 15 });
v.sphere(1);
const pole = v.arrow([0, 0, -1.3], [0, 0, 1.4], { stroke: s.color.warn, width: 2.5 });
await s.draw(pole, 1);
v.text([0, 0, 1.55], 'ขั้วฟ้าเหนือ', { size: 14 });` },
      { fn: 'v.angle(จุดยอด, ทิศ A, ทิศ B, รัศมี, opt)', desc: 'ส่วนโค้งบอกมุมระหว่างสองทิศ — ใช้แสดงมุมเงย มุมทิศ ละติจูด',
        code: R`const v = s.view3d({ yaw: -50, pitch: 15 });
const O = [0, 0, 0], star = s.sph(1, 40, 35), foot = s.sph(1, 40, 0);
v.circle(O, [0, 0, 1], 1, { stroke: s.color.good });
await s.draw(v.line(O, star, { stroke: s.color.sun }));
await s.draw(v.line(O, foot, { stroke: s.color.muted, dash: '4 4' }));
await s.draw(v.angle(O, foot, star, 0.4));
v.text(s.sph(0.55, 40, 18), 'h', { color: s.color.accent, size: 20 });` },
      { fn: 'v.polyline([[x,y,z], ...], opt)', desc: 'เส้นต่อจุด 3 มิติ (เช่น เส้นทางดาวบนท้องฟ้า เกลียว)',
        code: R`const v = s.view3d({ pitch: 15 });
const pts = [];
for (let i = 0; i <= 200; i++) { const a = i / 200 * 6 * Math.PI; pts.push([Math.cos(a), Math.sin(a), -1 + i / 100]); }
await s.draw(v.polyline(pts, { stroke: s.color.purple }), 2.5);` },
      { fn: 'v.text(p, ข้อความ, opt) · v.tex(p, latex, opt)', desc: 'ป้ายชื่อที่ตำแหน่ง 3 มิติ (ขยับตามเวลาหมุน)',
        code: R`const v = s.view3d();
v.axes();
v.tex([0.8, 0.8, 0.8], '\\vec{r}', { size: 26, color: s.color.sun });
await s.draw(v.arrow([0, 0, 0], [0.8, 0.8, 0.8], { stroke: s.color.sun }));
v.spin(25);` },
      { fn: 'v.axes(ความยาว, [ชื่อแกน])', desc: 'แกน x y z',
        code: R`const v = s.view3d();
await s.fadeIn(v.axes(1.2, ['ตะวันออก', 'เหนือ', 'จุดเหนือศีรษะ']));` },
      { fn: 'await v.rotateTo({ yaw, pitch }, วินาที) · v.spin(องศาต่อวินาที)', desc: 'หมุนมุมมองไปที่มุมใหม่ / หมุนรอบตลอด',
        code: R`const v = s.view3d({ pitch: 10 });
v.sphere(1);
v.circle([0, 0, 0], [0, 0, 1], 1, { stroke: s.color.good });
v.point(s.sph(1, 30, 40));
await v.rotateTo({ pitch: 60 }, 1.5);
v.spin(30);` },
      { fn: 'v.project(p) · v.render() · รูป.at', desc: 'ขั้นสูง: project แปลงจุด 3 มิติ → [x, y, ความลึก] บนจอ · เปลี่ยน รูป.at เองแล้วเรียก v.render() เพื่อวาดใหม่',
        code: R`const v = s.view3d();
v.sphere(1);
const p = v.point([1, 0, 0]);
s.loop(t => { p.at = s.sph(1, t * 60, 30 * Math.sin(t)); v.render(); });` },
    ],
  },

  {
    id: 'carry', title: '🔗 ต่อเนื่องข้ามสไลด์',
    intro: `
      <p><b>ทำไมกดสไลด์ถัดไปแล้วภาพรีเซ็ต?</b> แต่ละสไลด์คือฉากแยกกัน — ทุกครั้งที่เปลี่ยนสไลด์ ฉากใหม่จะ<b>เริ่มรันโค้ดตั้งแต่บรรทัดแรก</b>
      ระบบช่วยให้ต่อเนื่องได้เอง <b>ถ้าโค้ดเขียนตามกติกา 4 ข้อนี้</b> (ไม่ใช่ข้อผิดพลาดของ VS Code — เป็นเรื่องวิธีเขียนฉาก)</p>
      <table class="guide-table">
        <tr><th>กติกา</th><th>เพราะ</th></tr>
        <tr><td>1. ของที่อยากให้อยู่ต่อ ต้อง<b>สร้างด้วยคำสั่งเดิม ตัวเลขเดิมเป๊ะ</b> ในทุกสไลด์</td>
            <td>ระบบเทียบ "คำสั่ง + ตัวเลข" ถ้าตรงกับของในสไลด์ก่อน จะใช้ตัวเดิมต่อ (อยู่ที่เดิม ขนาดเดิม) · ถ้าต่างแม้นิดเดียว = ของใหม่ ของเก่าจางหาย</td></tr>
        <tr><td>2. การเคลื่อนที่ต่อเนื่อง (โคจร หมุน กะพริบ) ใช้ <code>s.loop(t =&gt; ...)</code></td>
            <td>t ของ loop <b>นับต่อข้ามสไลด์</b> · ถ้าใช้ <code>s.tween</code> จะเริ่มจาก 0 ใหม่ทุกสไลด์ → ดาวกระโดดกลับจุดเริ่ม</td></tr>
        <tr><td>3. ไม่ต้องลบคำสั่ง "ปรากฏ" (grow, draw, fadeIn, write, hide)</td>
            <td>ของที่ยกมาจากสไลด์ก่อน ระบบข้ามคำสั่งพวกนี้ให้เอง (เพราะเห็นอยู่แล้ว)</td></tr>
        <tr><td>4. อยากให้ของ<b>ย้ายที่</b> → สร้างที่เดิมก่อน แล้วค่อย <code>s.moveTo</code></td>
            <td>สร้างที่ตำแหน่งใหม่เลย = ของใหม่ (เก่าจาง ใหม่โผล่) ไม่ใช่การเลื่อน</td></tr>
      </table>
      <p class="callout">💡 วิธีง่ายที่สุด: เขียน "ฉากพื้นฐาน" ที่ทุกสไลด์ใช้ร่วมกันไว้ในไฟล์เดียว (ดูตัวอย่างสุดท้าย) — ตัวเลขจะตรงกันเสมอ
      · ปุ่ม ↻ ในสไลด์ = เล่นใหม่ตั้งแต่ต้น (ไม่ต่อเนื่อง)</p>
      <p>ตัวอย่างด้านล่าง: กด <b>▶ สไลด์ 1</b> แล้วกด <b>สไลด์ 2 →</b> (และ 3) เพื่อดูว่าเปลี่ยนสไลด์แล้วเป็นอย่างไร</p>`,
    items: [
      { fn: '❌ แบบที่รีเซ็ต: ใช้ tween', desc: 'ทั้งสองสไลด์ใช้ s.tween ให้ดาวโคจร → พอกดสไลด์ 2 ดาวกระโดดกลับไปเริ่มที่จุดขวาสุด (เฟส 0) ใหม่',
        slides: [
R`s.stars();
const o = s.orbit({ e: 0.5 });
while (true) await s.tween(6, p => o.place(o.ast, p), s.ease.linear);`,
R`s.stars();
const o = s.orbit({ e: 0.5 });
s.text(320, 330, 'สไลด์ 2: ดาวเริ่มใหม่ที่จุดขวาสุด ✗', { color: s.color.warn });
while (true) await s.tween(6, p => o.place(o.ast, p), s.ease.linear);`,
        ] },
      { fn: '✅ แบบต่อเนื่อง: ใช้ loop', desc: 'เปลี่ยน tween เป็น s.loop → ดาวโคจรต่อจากตำแหน่งเดิม · ดวงอาทิตย์และวงโคจรไม่วาดใหม่ · ข้อความของสไลด์ 1 จางหายเอง',
        slides: [
R`s.stars();
const o = s.orbit({ e: 0.5 });
await s.all(s.draw(o.path, 1.2), s.grow(o.sun));   // สไลด์ 2 จะข้ามบรรทัดนี้ให้เอง
s.loop(t => o.place(o.ast, t / 6));                  // รอบละ 6 วินาที
await s.write(s.text(320, 330, 'สไลด์ 1: วงโคจรวงรี'));`,
R`s.stars();
const o = s.orbit({ e: 0.5 });                       // ตัวเลขเดิมเป๊ะ → ใช้ตัวเดิมต่อ
await s.all(s.draw(o.path, 1.2), s.grow(o.sun));
s.loop(t => o.place(o.ast, t / 6));                  // t นับต่อ → ดาวโคจรต่อจากเดิม
await s.write(s.text(320, 330, 'สไลด์ 2: ดาวโคจรต่อจากเดิม ✓', { color: s.color.good }));`,
        ] },
      { fn: 'ย้ายของต่อจากตำแหน่งเดิม (moveTo)', desc: 'ทุกสไลด์สร้างวงกลมที่ (120, 180) เหมือนกัน แล้วสั่ง moveTo → สไลด์ 3 เลื่อนต่อจากที่สไลด์ 2 ไปค้างไว้ ไม่กลับไปจุดเริ่ม',
        slides: [
R`const ball = s.circle(120, 180, 26, { fill: s.color.sun });
await s.grow(ball);`,
R`const ball = s.circle(120, 180, 26, { fill: s.color.sun });   // สร้างที่เดิม
await s.grow(ball);                                             // (ข้ามให้เอง)
await s.moveTo(ball, 320, 100, 1.2);`,
R`const ball = s.circle(120, 180, 26, { fill: s.color.sun });
await s.grow(ball);
await s.moveTo(ball, 520, 260, 1.2);                            // เลื่อนต่อจาก (320, 100)`,
        ] },
      { fn: 'ดาวหมุน/กะพริบต่อเนื่อง (revolve, pulse, spin)', desc: 'revolve, pulse และ v.spin (3 มิติ) ใช้ loop อยู่แล้ว จึงต่อเนื่องเอง · มุมกล้อง 3 มิติก็หมุนต่อจากเดิม',
        slides: [
R`s.stars();
s.star(320, 180, 22);
const moon = s.circle(0, 0, 8, { fill: s.color.text });
s.revolve(moon, 320, 180, 110, 4);`,
R`s.stars();
s.star(320, 180, 22);
const moon = s.circle(0, 0, 8, { fill: s.color.text });
s.revolve(moon, 320, 180, 110, 4);
const v = s.star(520, 80, 9, { color: s.color.warn });        // ของใหม่ในสไลด์ 2
await s.grow(v);
s.pulse(v, 1.5);`,
        ] },
      { fn: 'เริ่มนับรอบจากตำแหน่งปัจจุบัน (o.phase)', desc: 'อยากให้สไลด์ใหม่ "เริ่มนับ" จากจุดที่ดาวอยู่ตอนนี้ (เช่น นับเวลาครบ 1 รอบ) — จำเฟสตอนเปิดสไลด์ไว้ แล้วเทียบกับเฟสปัจจุบันใน loop',
        slides: [
R`s.stars();
const o = s.orbit();
s.loop(t => o.place(o.ast, t / 6));`,
R`s.stars();
const o = s.orbit();
const trail = s.path('', { stroke: s.color.good, width: 3 });
const clock = s.text(40, 40, '', { size: 22, anchor: 'start', color: s.color.accent });
let start = null;
s.loop(t => {
  const p = t / 6;                     // เฟสปัจจุบัน (เหมือนสไลด์ 1)
  start ??= p;                         // จำตำแหน่งตอนเปิดสไลด์นี้
  const f = (p - start) % 1;           // โคจรไปแล้วกี่ส่วนของรอบ
  o.place(o.ast, p);
  trail.setAttribute('d', o.arc(p - f, p));
  clock.textContent = 't = ' + (8 * f).toFixed(1) + ' ปี';
});`,
        ] },
      { fn: 'ฉากพื้นฐานใช้ร่วมกัน (แนะนำ)', run: false,
        desc: 'สร้างไฟล์ที่ขึ้นต้นด้วย _ (เช่น <code>scenes/_kepler.js</code>) เก็บของที่ทุกสไลด์ใช้ แล้วให้ทุกฉาก import ไปเรียก → ตัวเลขตรงกันเสมอ ภาพต่อเนื่องแน่นอน (ไฟล์ที่ขึ้นต้นด้วย _ จะไม่ขึ้นในรายการฉาก)',
        code: R`// ===== scenes/_kepler.js (ของที่ทุกสไลด์มีเหมือนกัน) =====
export function base(s) {
  s.stars();
  const o = s.orbit({ a: 210, e: 0.6 });
  s.loop(t => o.place(o.ast, t / 6));
  return o;
}

// ===== scenes/keplerAxis.js (สไลด์ที่ 2) =====
import { base } from './_kepler.js';
export const info = { desc: 'แสดงกึ่งแกนเอก' };
export default async function (s) {
  const o = base(s);                               // วงโคจร + ดาว ต่อจากสไลด์ก่อน
  const semi = s.line(o.cx, o.cy, o.cx - o.a, o.cy, { stroke: s.color.accent, width: 4 });
  await s.draw(semi, 0.8);                         // เฉพาะของใหม่ของสไลด์นี้
}` },
    ],
  },

  {
    id: 'recipes', title: '🧪 ตัวอย่างฉากเต็ม',
    intro: '<p>คัดลอกไปวางในไฟล์ฉาก แล้วแก้ตัวเลข/ข้อความได้เลย</p>',
    items: [
      { fn: 'พารัลแลกซ์ (2 มิติ)', desc: 'โลกโคจรรอบดวงอาทิตย์ มองดาวใกล้จาก 2 ตำแหน่ง',
        code: R`s.stars();
const sun = s.star(320, 260, 16);
const orbitPath = s.ellipse(320, 260, 120, 40, { stroke: s.color.line, dash: '5 5' });
await s.all(s.grow(sun), s.draw(orbitPath, 1));
const near = s.star(320, 60, 7, { color: s.color.text });
await s.grow(near);
const e1 = s.circle(200, 260, 9, { fill: s.color.accent });
const e2 = s.circle(440, 260, 9, { fill: s.color.accent });
await s.all(s.grow(e1), s.grow(e2));
await s.all(s.draw(s.line(200, 260, 320, 60, { stroke: s.color.sun })), s.draw(s.line(440, 260, 320, 60, { stroke: s.color.sun })));
await s.draw(s.line(320, 260, 320, 60, { stroke: s.color.muted, dash: '4 4' }));
await s.write(s.tex(360, 150, 'p', { size: 26, color: s.color.sun }));
await s.write(s.tex(520, 60, 'd = \\frac{1}{p}', { size: 30 }));` },
      { fn: 'ทรงกลมท้องฟ้า: มุมเงยและมุมทิศ (3 มิติ)', desc: 'ขอบฟ้า + ดาว + มุมเงย h + มุมทิศ A แล้วหมุนดู',
        code: R`const v = s.view3d({ scale: 130, yaw: -55, pitch: 18 });
const O = [0, 0, 0], A = 60, h = 35;
await s.grow(v.sphere(1));
const horizon = v.circle(O, [0, 0, 1], 1, { stroke: s.color.good });
await s.draw(horizon, 1.2);
v.text(s.sph(1.15, 0, 0), 'N', { color: s.color.good });
v.text(s.sph(1.15, 90, 0), 'E', { color: s.color.good });
v.text([0, 0, 1.15], 'จุดเหนือศีรษะ', { size: 13, color: s.color.muted });
const star = v.point(s.sph(1, A, h), { r: 7 });
await s.grow(star);
await s.draw(v.line(O, s.sph(1, A, h), { stroke: s.color.sun }));
await s.draw(v.circle(O, [-Math.sin(A * Math.PI / 180), Math.cos(A * Math.PI / 180), 0], 1, { stroke: s.color.muted, width: 1 }), 1);
await s.draw(v.angle(O, s.sph(1, A, 0), s.sph(1, A, h), 0.45, { stroke: s.color.accent }));
v.text(s.sph(0.6, A, h / 2), 'h', { color: s.color.accent, size: 20 });
await s.draw(v.angle(O, s.sph(1, 0, 0), s.sph(1, A, 0), 0.35, { stroke: s.color.purple }));
v.text(s.sph(0.48, A / 2, 0), 'A', { color: s.color.purple, size: 20 });
await v.rotateTo({ yaw: 20, pitch: 30 }, 3);` },
      { fn: 'วงโคจรเอียงในอวกาศ (3 มิติ)', desc: 'ดาวเคราะห์โคจรในระนาบที่เอียง i องศา เทียบกับระนาบอ้างอิง',
        code: R`const v = s.view3d({ scale: 110, pitch: 22 });
const i = 30 * Math.PI / 180, n = [0, -Math.sin(i), Math.cos(i)];
v.circle([0, 0, 0], [0, 0, 1], 1.4, { stroke: s.color.line });
await s.grow(v.sphere(0.12, { fill: s.color.sun, stroke: 'none' }));
await s.draw(v.circle([0, 0, 0], n, 1.2, { stroke: s.color.accent }), 1.5);
const pl = v.point([1.2, 0, 0], { fill: s.color.text, r: 6 });
s.loop(t => { const a = t * 1.2; pl.at = [1.2 * Math.cos(a), 1.2 * Math.sin(a) * Math.cos(i), 1.2 * Math.sin(a) * Math.sin(i)]; pl.update3d(); });
await v.rotateTo({ yaw: 60, pitch: 10 }, 4);` },
    ],
  },

  {
    id: 'trouble', title: '🛠 แก้ปัญหา',
    html: `
      <table class="guide-table">
        <tr><th>อาการ</th><th>สาเหตุ / วิธีแก้</th></tr>
        <tr><td>สไลด์ขึ้น ⚠ ฉากนี้มีข้อผิดพลาด</td><td>อ่านข้อความใต้ ⚠ · ดูรายละเอียด + เลขบรรทัดได้ที่ F12 → Console · มักเกิดจากวงเล็บ/เครื่องหมายคำพูดไม่ครบ</td></tr>
        <tr><td>ทุกอย่างเกิดพร้อมกันหมด</td><td>ลืม <code>await</code> หน้าคำสั่งเคลื่อนไหว</td></tr>
        <tr><td>สมการขึ้นตัวแดง / ไม่ตรง</td><td>ในไฟล์ .js ต้องใช้ <code>\\\\</code> สองตัว เช่น <code>'\\\\frac{1}{2}'</code></td></tr>
        <tr><td>รูปอยู่กลับหัว / ผิดที่</td><td>ในจอ y เพิ่ม<b>ลงล่าง</b> · ยิ่ง y มากยิ่งอยู่ต่ำ</td></tr>
        <tr><td>"... is not defined"</td><td>สะกดชื่อตัวแปร/คำสั่งผิด หรือใช้ตัวแปรก่อนประกาศ const · ระวังตัวพิมพ์เล็ก-ใหญ่</td></tr>
        <tr><td>"Assignment to constant variable"</td><td>เปลี่ยนค่า const ไม่ได้ ถ้าต้องเปลี่ยนให้ใช้ <code>let</code></td></tr>
        <tr><td>แก้ไฟล์แล้วหน้าเว็บไม่เปลี่ยน</td><td>ตรวจว่า server ยังรันอยู่ (Terminal ใน VS Code) · กด Ctrl+S แล้วหรือยัง · ลองรีเฟรชหน้า</td></tr>
        <tr><td>ฉากใหม่ไม่ขึ้นในรายการ</td><td>ชื่อไฟล์ต้องไม่ขึ้นต้นด้วย _ และต้องมี <code>export default</code></td></tr>
        <tr><td>เขียนเองไม่ออก</td><td>ใช้ 🎨 ตัวช่วยสร้างฉาก หรือถาม Claude พร้อมบอกว่าอยากให้ภาพทำอะไร</td></tr>
      </table>`,
    items: [],
  },
];

// ---------------------------------------------------------------- แสดงผล
const COLOR_NAMES = { text: 'ขาว', muted: 'เทา', accent: 'ฟ้า', sun: 'เหลือง', good: 'เขียว', warn: 'แดง', purple: 'ม่วง', line: 'น้ำเงิน' };
const COLOR_HEX = { text: '#e6e8f5', muted: '#8e94b8', accent: '#7cc4ff', sun: '#ffc65c', good: '#7be0a8', warn: '#ff8a8a', purple: '#c49bff', line: '#5a6bb0' };

const toModule = code => (/export default/.test(code) ? code : `export default async function (s) {\n${code}\n}`);

function itemHTML(sec, it, k) {
  const id = `${sec.id}-${k}`;
  // it.slides = [โค้ดสไลด์ 1, โค้ดสไลด์ 2, ...] → ตัวอย่างหลายสไลด์ กดสลับดูความต่อเนื่องได้
  const codes = it.slides || [it.code];
  return `
    <div class="g-item card" data-search="${esc((it.fn + ' ' + it.desc).toLowerCase())}">
      <div class="g-fn mono">${esc(it.fn)}</div>
      <p class="g-desc">${it.desc}</p>
      ${it.params ? `<table class="guide-table small">${it.params.map(([a, b]) => `<tr><td class="mono">${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>` : ''}
      ${it.code || it.slides ? `
        <div class="g-code">
          <div class="g-code-bar">
            ${it.run === false ? '<span class="muted">ตัวอย่างโค้ด</span>'
              : it.slides ? it.slides.map((_, j) => `<button class="${j ? '' : 'primary'}" data-run="${id}" data-k="${j}">${j ? '' : '▶ '}สไลด์ ${j + 1}${j ? ' →' : ''}</button>`).join('')
              : `<button class="primary" data-run="${id}">▶ ลองเล่น</button>`}
            <button data-copy="${id}">📋 คัดลอก</button>
            <button class="g-reset" data-reset="${id}" hidden title="กลับเป็นโค้ดตัวอย่างเดิม">↺ คืนค่าเดิม</button>
          </div>
          ${codes.map((c, j) => `
          <div class="g-ed" data-pre="${j}" ${j ? 'hidden' : ''}><div class="g-ed-in">
            <pre class="hl" aria-hidden="true">${highlight(c)}</pre>
            <textarea data-ta="${j}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"
              aria-label="โค้ดตัวอย่าง แก้ได้">${esc(c)}</textarea>
          </div></div>`).join('')}
          <div class="g-stage" id="st-${id}" hidden><div class="slides"><div class="stage"><svg></svg><button class="replay" title="เล่นใหม่">↻</button></div></div></div>
        </div>` : ''}
    </div>`;
}

export function guidePage(app) {
  document.body.classList.add('wide');
  const all = {};
  SECTIONS.forEach(sec => sec.items.forEach((it, k) => { all[`${sec.id}-${k}`] = it; }));

  app.innerHTML = `
    <div class="page-head"><h1>📖 คู่มือการทำเฉลยด้วยโค้ด</h1>
      <input id="g-search" placeholder="🔍 ค้นหาคำสั่ง เช่น วงกลม, เลื่อน, 3 มิติ" style="max-width:320px"></div>
    <p class="muted">ทุกตัวอย่างกด <b>▶ ลองเล่น</b> ดูผลได้ทันที · <b>แตะที่โค้ดเพื่อแก้</b> (เปลี่ยนสี ตัวเลข ข้อความ) แล้วกด ▶ อีกครั้ง (คอม: Ctrl+Enter) · ใช้บนมือถือได้ ไม่บันทึกลงไฟล์ — กด ↺ คืนค่าเดิมได้เสมอ · กด <b>📋 คัดลอก</b> แล้ววางในไฟล์ฉากใน VS Code (วางภายใน <code>export default async function (s) { ... }</code>)</p>
    <div class="guide">
      <nav class="g-toc">${SECTIONS.map(sec => `<a href="javascript:void 0" data-go="${sec.id}">${sec.title}</a>`).join('')}</nav>
      <div class="g-body">${SECTIONS.map(sec => `
        <section class="g-sec" id="g-${sec.id}">
          <h2>${sec.title}</h2>
          ${sec.intro || ''}
          ${sec.colors ? `<div class="g-colors">${Object.keys(COLOR_HEX).map(k => `<span><i style="background:${COLOR_HEX[k]}"></i><code>s.color.${k}</code> ${COLOR_NAMES[k]}</span>`).join('')}</div>` : ''}
          ${sec.cheat ? `<table class="guide-table latex"><tr><th>แสดงผล</th><th>พิมพ์ในช่องสมการ</th><th>ในไฟล์ .js</th><th></th></tr>${sec.cheat.map(([l, m]) =>
            `<tr><td>${tex(l)}</td><td class="mono">${esc(l)}</td><td class="mono">${esc(l.replace(/\\/g, '\\\\'))}</td><td class="muted">${m}</td></tr>`).join('')}</table>` : ''}
          ${sec.html || ''}
          ${sec.items.map((it, k) => itemHTML(sec, it, k)).join('')}
        </section>`).join('')}
      </div>
    </div>`;

  let current = null;
  // k = สไลด์ที่เท่าไร (ตัวอย่างหลายสไลด์) · carry = ต่อเนื่องจากสไลด์ที่เล่นอยู่
  const run = async (id, k = 0, carry = false) => {
    const box = app.querySelector('#st-' + id), item = box.closest('.g-item'), it = all[id];
    if (current && current !== box) { current.hidden = true; current.querySelector('svg').innerHTML = ''; carry = false; } // กัน id ลูกศรซ้ำกัน
    current = box; box.hidden = false; box.dataset.k = k;
    item.querySelectorAll('[data-pre]').forEach(p => p.hidden = +p.dataset.pre !== k);
    item.querySelectorAll('[data-run][data-k]').forEach(b => b.classList.toggle('primary', +b.dataset.k === k));
    const svg = box.querySelector('svg');
    try {
      const code = item.querySelector(`[data-ta="${k}"]`).value; // โค้ดที่ผู้ใช้แก้ในหน้าเว็บ
      const url = URL.createObjectURL(new Blob([toModule(code)], { type: 'text/javascript' }));
      const mod = await import(url);
      URL.revokeObjectURL(url);
      playScene(mod.default, svg, {}, { carry });
    } catch (e) { playScene(() => { throw e; }, svg); }
  };
  app.querySelectorAll('[data-run]').forEach(b => b.onclick = () => {
    const k = +(b.dataset.k || 0), box = app.querySelector('#st-' + b.dataset.run);
    run(b.dataset.run, k, k > 0 && current === box); // สไลด์ 2, 3, ... ต่อเนื่องจากที่เล่นอยู่ · สไลด์ 1 = เริ่มใหม่
  });
  app.querySelectorAll('.g-stage .replay').forEach(b => b.onclick = () => { const box = b.closest('.g-stage'); run(box.id.slice(3), +(box.dataset.k || 0)); });
  app.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
    const item = b.closest('.g-item'), k = +(app.querySelector('#st-' + b.dataset.copy).dataset.k || 0);
    await navigator.clipboard.writeText(item.querySelector(`[data-ta="${k}"]`).value);
    toast('คัดลอกแล้ว — วางในไฟล์ฉากได้เลย');
  });

  // ---------- แก้โค้ดในหน้าเว็บ: พิมพ์ในช่อง → สีอัปเดตตาม · Ctrl+Enter = เล่น ----------
  const original = ta => { const it = all[ta.closest('.g-item').querySelector('[data-copy]').dataset.copy]; return it.slides ? it.slides[+ta.dataset.ta] : it.code; };
  const refresh = ta => {
    ta.previousElementSibling.innerHTML = highlight(ta.value);
    const item = ta.closest('.g-item');
    item.querySelector('.g-reset').hidden = ![...item.querySelectorAll('[data-ta]')].some(t => t.value !== original(t));
  };
  app.querySelectorAll('[data-ta]').forEach(ta => {
    ta.oninput = () => refresh(ta);
    ta.onkeydown = e => {
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); refresh(ta); }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const item = ta.closest('.g-item'), btn = item.querySelector(`[data-run][data-k="${ta.dataset.ta}"]`) || item.querySelector('[data-run]');
        btn?.click();
      }
    };
  });
  app.querySelectorAll('[data-reset]').forEach(b => b.onclick = () => {
    b.closest('.g-item').querySelectorAll('[data-ta]').forEach(ta => { ta.value = original(ta); refresh(ta); });
    toast('คืนค่าโค้ดเดิมแล้ว');
  });
  app.querySelectorAll('[data-go]').forEach(a => a.onclick = () =>
    app.querySelector('#g-' + a.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' }));

  // ค้นหา
  app.querySelector('#g-search').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    app.querySelectorAll('.g-item').forEach(it => it.hidden = q && !it.dataset.search.includes(q));
    app.querySelectorAll('.g-sec').forEach(sec => {
      const any = [...sec.querySelectorAll('.g-item')].some(it => !it.hidden);
      sec.hidden = q && !any && !sec.textContent.toLowerCase().includes(q);
    });
  };

  return () => { stopScene(); document.body.classList.remove('wide'); };
}

// ใช้ตอนทดสอบ: รายการโค้ดตัวอย่างทั้งหมด
// ทุกตัวอย่างในคู่มือ สำหรับช่องค้นหาคำสั่งในหน้าเขียนโค้ด (Ctrl+Space)
// whole = โค้ดเป็นไฟล์เต็ม (มี import/export) → ใช้แทนทั้งไฟล์ ไม่ใช่แทรก
const plain = h => (h || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export const guideSnippets = () => SECTIONS.flatMap(sec => sec.items.filter(it => it.code || it.slides).map(it => {
  const code = it.slides ? it.slides[0] : it.code;
  return {
    sec: sec.title, fn: it.fn, desc: plain(it.desc), code,
    params: (it.params || []).map(([k, v]) => `${k} ${plain(v)}`).join(' '),
    whole: /^\s*(import|export)\s/m.test(code),
  };
}));

export const allExamples = () => SECTIONS.flatMap(sec => sec.items.filter(it => (it.code || it.slides) && it.run !== false)
  .flatMap(it => (it.slides || [it.code]).map(c => ({ sec: sec.id, fn: it.fn, code: toModule(c) }))));
