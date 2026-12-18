// 📖 คู่มือการทำเฉลยด้วยโค้ด — ทุกตัวอย่างกด ▶ เล่นดูผลได้ทันที
// เพิ่มหัวข้อ/ตัวอย่าง: แก้ SECTIONS ด้านล่าง (code = สิ่งที่เขียนในฟังก์ชันฉาก)
import { esc, tex, toast } from './util.js';
import { playScene, stopScene } from './scenes.js';
import { highlight } from './highlight.js';
import { animOpts } from './anim.js';
import { openPalette } from './palette.js';
import { EQ_MOVE, CAMERA, PHYS_MOTION, PHYS_WAVE, THREE_CAM, THREE_OBJ, THREE_FX } from './guidemore.js';

const R = String.raw; // เขียนโค้ดตัวอย่างโดยไม่ต้อง escape \

// item: { fn: ชื่อคำสั่ง, desc, params: [[ชื่อ, ความหมาย]], code, kw: คำค้นเพิ่ม, run: false = ไม่มีปุ่มเล่น, lang }
// หมวดใหญ่ (ใช้จัดสารบัญและปุ่มกรองในช่องค้นหา) · แต่ละหัวข้อใน SECTIONS บอกหมวดด้วย group
const GROUPS = [
  { id: 'start', icon: '🚀', title: 'เริ่มต้น' },
  { id: 'draw', icon: '✏️', title: 'วาดภาพ' },
  { id: 'anim', icon: '🎬', title: 'แอนิเมชัน' },
  { id: 'math', icon: '🧮', title: 'คณิตศาสตร์' },
  { id: 'phys', icon: '⚛️', title: 'ฟิสิกส์ / ดาราศาสตร์' },
  { id: 'three', icon: '🧊', title: '3 มิติ' },
];

const SECTIONS = [
  // ==================== เริ่มต้น ====================
  {
    id: 'start', group: 'start', title: 'โครงไฟล์และพิกัด',
    intro: `
      <p>ภาพเคลื่อนไหวในสไลด์เรียกว่า <b>ฉาก</b> — 1 ฉาก = 1 ไฟล์ในโฟลเดอร์ <code>scenes/</code></p>
      <ol>
        <li>หน้าแก้โจทย์ → <b>📽 เพิ่ม presentation → 🧩 เขียนด้วยโค้ด</b> → ตั้งชื่อ (ภาษาอังกฤษ) · แต่ละหน้าคือ 1 ฉาก กด ＋ เพิ่มหน้า ได้เรื่อยๆ</li>
        <li>เขียนคำสั่งในฟังก์ชัน → กด <b>Ctrl+S</b> → บันทึกลงไฟล์ทุกหน้า · อยากแก้ใน VS Code กด <b>🧩 เปิดใน VS Code</b></li>
        <li>กลับไปหน้าแก้โจทย์ สไลด์ทุกหน้าเข้ามาให้เอง แล้วกดบันทึกโจทย์</li>
      </ol>
      <p>ตัวช่วยใน VS Code: พิมพ์ <code>s.</code> แล้วเลือกคำสั่ง (มีคำอธิบายไทย) · พิมพ์คำไทย เช่น <code>วงกลม</code> <code>สมการ</code> <code>ทรงกลมฟ้า</code> แล้วกด <b>Tab</b></p>`,
    items: [
      {
        fn: 'โครงไฟล์ฉาก (ทั้งไฟล์)', desc: 'ทุกไฟล์ฉากมีหน้าตาแบบนี้ — info คือคำอธิบายที่ขึ้นในหน้าแก้โจทย์, ตัวแปรในวงเล็บ { d = 10 } คือค่าที่รับจาก "ค่าที่ส่งให้ภาพ" ของสไลด์ (ใส่ค่าเริ่มต้นไว้เสมอ)',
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
    id: 'blocks', group: 'start', title: 'สร้าง presentation แบบไม่เขียนโค้ด (บล็อก)',
    intro: `
      <p>เมนู <b>❓ โจทย์ → 📽 Presentation → ＋ สร้าง presentation</b> หรือ <a href="#/scene/new">📽 เปิดหน้าสร้างเลย</a> — ต่อบล็อกแทนการเขียนโค้ด ใช้บนมือถือได้</p>
      <ol>
        <li>เลือก <b>✏️ 2 มิติ</b> หรือ <b>🧊 3 มิติ</b> (ใช้ปนกันในฉากเดียวได้) หรือเริ่มจาก <b>📋 ฉากตัวอย่าง</b></li>
        <li><b>＋ เพิ่มบล็อก</b>: เลือกหมวด หรือพิมพ์ค้นหา เช่น <code>ย้ายข้าง</code> <code>กล้อง</code> <code>หลุมดำ</code> · ถ้าบล็อกนั้นต้องใช้ของอื่นก่อน (เช่น กราฟต้องมีแกน) ระบบเพิ่มให้เอง</li>
        <li>บล็อกเล่น<b>จากบนลงล่าง</b> · ติ๊ก <b>▶▶ เล่นพร้อมกับบล็อกก่อนหน้า</b> ให้เล่นพร้อมกัน (ตั้งให้เริ่มช้ากว่าได้) · ลาก ⠿ หรือกด ↑ ↓ เพื่อย้ายลำดับ</li>
        <li><b>ลากจุดสีฟ้าบนภาพ</b> เพื่อวางตำแหน่ง · โหมด 3 มิติ ลากที่ว่างเพื่อหมุนดู แล้วกด <b>📷 ใช้มุมนี้</b></li>
        <li>แก้ช่องไหน ภาพจะเล่นตั้งแต่บล็อกนั้นให้ดูทันที · <b>▶ เล่นทั้งหมด</b> = ตั้งแต่ต้น · กดพลาด = <b>↶ ย้อนกลับ</b> (Ctrl+Z)</li>
      </ol>
      <p><b>หลายสไลด์รวดเดียว:</b> กด <b>＋ เพิ่มหน้า</b> = หน้าเปล่า หรือ <b>⧉ ต่อจากหน้านี้</b> = คัดลอกหน้านี้ไปทำต่อ (ของที่เหมือนเดิมจะอยู่ต่อข้ามหน้า ไม่วาดใหม่)
      · <b>📽 นำเสนอ</b> = ลองเล่นทุกหน้า · บันทึกแล้วใส่ทั้งชุดเป็นเฉลยได้ที่หน้าแก้โจทย์ → <b>📽 เพิ่ม presentation</b> · แก้ presentation ทีหลัง ให้กด <b>🔄 ดึงฉบับล่าสุด</b> ในหน้าแก้โจทย์แล้วบันทึก</p>
      <p><b>โจทย์ซับซ้อน?</b> กด <b>🧩 โค้ด</b> เพื่อแก้เป็นโค้ด แล้วกด <b>🎨 บล็อก</b> เพื่อกลับ ทำกี่รอบก็ได้</p>
      <table class="guide-table">
        <tr><th>แก้ในโค้ดแบบนี้</th><th>กลับมาเป็นบล็อกแล้วได้</th></tr>
        <tr><td>เปลี่ยนตัวเลข สี ข้อความ สูตร</td><td>ช่องในบล็อกเดิมเปลี่ยนตาม (ถ้าอ่านไม่ออก จะเก็บเป็นบล็อก 🧩)</td></tr>
        <tr><td>เขียนบรรทัดเพิ่มเอง</td><td>ได้บล็อก <b>🧩 โค้ดของฉัน</b> แทรกไว้ตรงตำแหน่งเดิม ไม่หาย</td></tr>
        <tr><td>เปิดฉากที่เขียนด้วยโค้ดทั้งไฟล์</td><td>แบ่งเป็นบล็อก 🧩 ตามบรรทัดว่าง แล้วแทรกบล็อกสำเร็จรูปเพิ่มได้</td></tr>
        <tr><td>ประกาศ <code>const c = ...</code> ในบล็อก 🧩</td><td>บล็อกถัดๆ ไปเลือก c เป็นวัตถุได้ (เช่น เลื่อน c)</td></tr>
      </table>
      <p>บรรทัด <code>// #เลข</code> ในโค้ดคือป้ายบอกว่าโค้ดช่วงนั้นเป็นของบล็อกไหน — อย่าลบ ไม่อย่างนั้นส่วนนั้นจะกลายเป็นโค้ดธรรมดา</p>`,
    items: [],
  },

  {
    id: 'question', group: 'start', title: 'ไฟล์โจทย์และสไลด์',
    intro: `<p>โจทย์ 1 ข้อ = 1 ไฟล์ใน <code>questions/</code> · ปกติสร้างจากหน้าเว็บ (❓ โจทย์ → เพิ่มโจทย์) แต่เขียน/แก้ใน VS Code ได้เหมือนกัน
      · <code>steps: []</code> = ยังไม่มีเฉลย · แฟ้มและดาวเก็บแยกใน <code>questions/folders.json</code> (จัดจากหน้า 📁 แฟ้มโจทย์)</p>`,
    items: [
      {
        fn: 'โครงไฟล์โจทย์', run: false,
        desc: 'สไลด์แต่ละอันใน steps ใส่ได้: <code>text</code> คำอธิบาย (ใส่ $...$ ได้) · <code>math</code> สมการตัวใหญ่ · <code>image</code> รูป · <code>scene</code> ชื่อฉาก · <code>params</code> ค่าที่ส่งให้ฉาก',
        code: R`export default {
  title: "คาบของดาวเคราะห์น้อย",
  tags: ["เคปเลอร์", "วงโคจร"],                 // ใช้ค้นหาในคลัง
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
    id: 'carry', group: 'start', title: 'ต่อเนื่องข้ามสไลด์',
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
    id: 'trouble', group: 'start', title: 'แก้ปัญหา',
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
        <tr><td>เขียนเองไม่ออก</td><td>ใช้ 🎨 โหมดบล็อก (ไม่ต้องเขียนโค้ด) หรือถาม Claude พร้อมบอกว่าอยากให้ภาพทำอะไร</td></tr>
      </table>`,
    items: [
      ...[],
    ],
  },

  // ==================== วาดภาพ ====================
  {
    id: 'draw2d', group: 'draw', title: 'รูปพื้นฐานและข้อความ',
    intro: '<p>คำสั่งวาดจะคืนค่า "รูป" ให้เก็บใส่ตัวแปร (const) ไว้สั่งให้เคลื่อนไหวทีหลัง · ทุกคำสั่งรับ <code>opt</code> ท้ายสุดสำหรับสีและสไตล์ (ดูหมวด 🎨)</p>',
    items: [
      { fn: 's.circle(x, y, r, opt)', desc: 'วงกลมศูนย์กลาง (x, y) รัศมี r', params: [['x, y', 'จุดศูนย์กลาง'], ['r', 'รัศมี (พิกเซล)']],
        code: R`const a = s.circle(220, 180, 40, { fill: s.color.accent });
const b = s.circle(420, 180, 40, { fill: 'none', stroke: s.color.sun, width: 3 });
await s.all(s.grow(a, 0.9), s.draw(b, 1.4));` },
      { fn: 's.dot(x, y, opt)', desc: 'จุดเล็ก (วงกลมรัศมี 4) ใช้มาร์กตำแหน่ง',
        code: R`const dots = [];
for (let i = 0; i < 8; i++) dots.push(s.dot(80 + i * 70, 180 - i * 15));
await s.stagger(dots, d => s.grow(d), 0.15);` },
      { fn: 's.ellipse(x, y, rx, ry, opt)', desc: 'วงรี รัศมีแนวนอน rx แนวตั้ง ry',
        code: R`const e = s.ellipse(320, 180, 220, 110, { stroke: s.color.line, dash: '6 6' });
await s.draw(e, 1.5);` },
      { fn: 's.rect(x, y, w, h, opt)', desc: 'สี่เหลี่ยม มุมซ้ายบน (x, y) กว้าง w สูง h (มุมมนอัตโนมัติ)',
        code: R`const box = s.rect(200, 120, 240, 120, { stroke: s.color.good, fill: 'rgba(123,224,168,0.1)' });
await s.draw(box);
await s.write(s.text(320, 180, 'กล้องโทรทรรศน์'));` },
      { fn: 's.line(x1, y1, x2, y2, opt)', desc: 'เส้นตรงจาก (x1, y1) ไป (x2, y2)',
        code: R`const l = s.line(100, 300, 540, 60, { stroke: s.color.warn, width: 3 });
await s.draw(l, 1.5);` },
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
    id: 'style', group: 'draw', title: 'สีและสไตล์',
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
    id: 'shapes', group: 'draw', title: 'รูปทรงคณิตศาสตร์ (มุม ปีกกา ส่วนโค้ง)',
    intro: '<p>รูปแบบเดียวกับ Manim · <b>มุมในหมวดนี้เป็นองศา ทวนเข็มนาฬิกา เริ่มจากทางขวา</b> (0° = ขวา, 90° = บน, 180° = ซ้าย) เหมือนในวิชาคณิตศาสตร์</p>',
    items: [
      { fn: 's.arc(x, y, r, มุมเริ่ม, มุมจบ) · s.sector(x, y, r, มุมเริ่ม, มุมจบ)', desc: 'ส่วนโค้งของวงกลม / เสี้ยววงกลม (รูปพาย) ศูนย์กลาง (x, y)',
        code: R`const a = s.arc(180, 200, 90, 0, 135, { width: 3 });
await s.draw(a, 1);
const p = s.sector(460, 200, 100, 0, 60);
await s.drawFill(p);
s.text(460, 320, 'เสี้ยววงกลม 60°', { size: 15, color: s.color.muted });` },
      { fn: 's.polygon([[x, y], ...]) · s.regular(x, y, r, จำนวนเหลี่ยม)', desc: 'รูปหลายเหลี่ยมจากจุด (ปิดรูปให้เอง) / รูป n เหลี่ยมด้านเท่า',
        code: R`const tri = s.polygon([[80, 300], [260, 300], [170, 120]], { fill: 'rgba(123,224,168,0.25)', stroke: s.color.good });
await s.drawFill(tri);
const hex = s.regular(450, 200, 90, 6, { stroke: s.color.sun });
await s.draw(hex, 1.2);` },
      { fn: 's.angle(x, y, มุมเริ่ม, มุมจบ, { r, label })', desc: 'เครื่องหมายมุมที่จุดยอด (x, y) พร้อมป้าย LaTeX · ถ้ามุมเท่ากับ 90° จะวาดเป็นมุมฉาก (สี่เหลี่ยมเล็ก) ให้เอง',
        code: R`const t = 35 * Math.PI / 180, L = 380;
const top = [140 + L * Math.cos(t), 290 - L * Math.sin(t)];
s.line(140, 290, top[0], 290);
s.line(140, 290, ...top);
s.line(top[0], 290, ...top, { stroke: s.color.muted, dash: '5 5' });
await s.draw(s.angle(140, 290, 0, 35, { r: 60, label: '\\theta' }));
await s.draw(s.angle(top[0], 290, 90, 180, { r: 30, color: s.color.accent }));` },
      { fn: 's.brace(x1, y1, x2, y2, { label })', desc: 'วงเล็บปีกกาบอกระยะ · ปีกกาอยู่<b>ขวามือ</b>เมื่อเดินจากจุดแรกไปจุดที่สอง (ซ้าย→ขวา = ใต้เส้น, ขวา→ซ้าย = เหนือเส้น) · ป้ายอยู่ที่ <code>ปีกกา.label</code>',
        code: R`s.stars();
const sun = s.star(120, 190, 16), earth = s.circle(500, 190, 10, { fill: s.color.accent });
await s.all(s.grow(sun), s.grow(earth));
const b = s.brace(120, 215, 500, 215, { label: '1\\ \\text{AU}' });
await s.all(s.draw(b), s.write(b.label));
const b2 = s.brace(500, 160, 120, 160, { label: '1.5 \\times 10^{8}\\ \\text{km}', color: s.color.sun });
await s.fadeIn(b2);` },
      { fn: 's.box(รูป) · s.underline(รูป) · s.cross(รูป)', desc: 'กรอบล้อมรอบ / ขีดเส้นใต้ / กากบาททับ — ใช้เน้นคำตอบหรือขีดฆ่าสิ่งที่ผิด (ใช้กับสมการได้พอดีตัว)',
        code: R`const eq = s.tex(320, 100, 'F = \\frac{GMm}{r^2}', { size: 34 });
await s.write(eq);
await s.draw(s.box(eq));
const wrong = s.tex(320, 240, 'F = \\frac{GMm}{r}', { size: 30, color: s.color.muted });
await s.write(wrong);
await s.draw(s.cross(wrong));
await s.draw(s.underline(eq, { stroke: s.color.good }));` },
      { fn: 's.nextTo(รูป, รูปอ้างอิง, ทิศ) · s.center(รูป)', desc: 'วางรูปไว้ข้างรูปอื่น (ทิศ: right, left, up, down) · s.center = จุดกึ่งกลาง [x, y] ของรูป',
        code: R`const planet = s.circle(320, 170, 40, { fill: s.color.accent });
await s.grow(planet);
const name = s.text(0, 0, 'ดาวเนปจูน', { size: 18 });
s.nextTo(name, planet, 'down');
await s.write(name);
const [x, y] = s.center(planet);
await s.draw(s.arrow(x + 160, y - 70, x + 50, y - 12, { stroke: s.color.sun }));` },
      { fn: 's.parametric(t => [x, y], t เริ่ม, t จบ)', desc: 'เส้นโค้งพาราเมตริกบนจอ (ParametricFunction)',
        code: R`const lis = s.parametric(t => [320 + 200 * Math.sin(3 * t), 180 + 120 * Math.sin(2 * t)], 0, 2 * Math.PI, { stroke: s.color.purple });
await s.draw(lis, 3);` },
      { fn: 's.numberLine({ from, to, step, y })', desc: 'เส้นจำนวนมีขีดและตัวเลข · ตำแหน่งบนจอของค่า v คือ <code>nl.x(v)</code>',
        code: R`const nl = s.numberLine({ from: -2, to: 6, y: 220 });
await s.fadeIn(nl);
const d = s.dot(nl.x(-1), 220, { fill: s.color.sun, r: 7 });
await s.grow(d);
await s.moveTo(d, nl.x(4.5), 220, 2);` },
      { fn: 's.grid({ gap, box })', desc: 'เส้นตารางพื้นหลังแบบกระดาษกราฟ',
        code: R`s.grid({ gap: 40 });
const c = s.circle(320, 180, 80, { fill: 'none', stroke: s.color.accent, width: 3 });
await s.draw(c);` },
    ],
  },

  {
    id: 'astro', group: 'draw', title: 'ดาวและวงโคจรสำเร็จรูป',
    items: [
      { fn: 's.stars(n)', desc: 'ดาวพื้นหลัง n ดวง (ค่าเริ่มต้น 70) — ใส่บรรทัดแรกของแทบทุกฉาก',
        code: R`s.stars(150);` },
      { fn: 's.star(x, y, r, { color })', desc: 'ดาวฤกษ์มีแสงเรือง',
        code: R`s.stars();
const sun = s.star(200, 180, 22);
const red = s.star(440, 180, 12, { color: s.color.warn });
await s.grow(sun, 0.9);
await s.grow(red, 0.9);` },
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

  // ==================== แอนิเมชัน ====================
  {
    id: 'appear', group: 'anim', title: 'ปรากฏ / หายไป (FadeIn, FadeOut)',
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
        code: R`await s.wait(0.3);
await s.grow(s.star(320, 180, 30), 1.2);` },
      { fn: 's.show(รูป) · s.hide(รูป)', desc: 'แสดง / ซ่อนทันที (ไม่ต้อง await) — ใช้ซ่อนไว้ก่อนแล้วค่อยให้ปรากฏ',
        code: R`const a = s.circle(320, 180, 40, { fill: s.color.good });
s.hide(a);
await s.wait(1);
s.show(a);` },
      { fn: 's.slideIn(รูป, ทิศ) · s.slideOut(รูป, ทิศ)', desc: 'จางเข้าพร้อมเลื่อนเข้ามา<b>จากทาง</b>ทิศที่ระบุ / จางออกพร้อมเลื่อน<b>ไปทาง</b>ทิศนั้น (left, right, up, down)',
        code: R`const a = s.tex(320, 110, 'L = 4\\pi R^2 \\sigma T^4', { size: 30 });
const b = s.text(320, 220, 'กฎสเตฟาน–โบลซ์มันน์', { size: 20, color: s.color.muted });
await s.slideIn(a, 'up');
await s.slideIn(b, 'left');
await s.wait(0.8);
await s.all(s.slideOut(a, 'up'), s.slideOut(b, 'down'));` },
      { fn: 's.typewriter(ข้อความ, วินาที)', desc: 'พิมพ์ข้อความทีละตัวอักษร (ใช้กับ s.text)',
        code: R`const t = s.text(320, 160, 'ดาวฤกษ์เกิดจากเมฆฝุ่นและแก๊ส', { size: 26 });
await s.typewriter(t, 2.5);` },
      { fn: 's.drawFill(รูป, วินาที)', desc: 'วาดเส้นขอบก่อน แล้วค่อยเติมสีพื้น',
        code: R`const c = s.circle(220, 180, 70, { fill: s.color.sun, stroke: s.color.warn, width: 3 });
const h = s.regular(440, 180, 70, 6, { fill: s.color.purple });
await s.drawFill(c);
await s.drawFill(h);` },
      { fn: 's.growFrom(รูป, x, y) · s.spinIn(รูป) · s.shrink(รูป)', desc: 'ขยายออกจากจุด (x, y) เช่น ลูกศรงอกจากโคน / หมุนพร้อมขยายออกมา / หดเข้ากลางจนหาย',
        code: R`const ar = s.arrow(120, 300, 480, 120, { stroke: s.color.accent, width: 3 });
await s.growFrom(ar, 120, 300);
const st = s.regular(320, 180, 50, 5, { fill: s.color.sun });
await s.spinIn(st);
await s.wait(0.5);
await s.shrink(st);` },
      { fn: 's.undraw(รูป, วินาที)', desc: 'ลบเส้นย้อนกลับจนหาย (ตรงข้ามกับ s.draw)',
        code: R`const c = s.circle(320, 180, 100, { fill: 'none', stroke: s.color.accent, width: 3 });
await s.draw(c, 1);
await s.undraw(c, 1);` },
    ],
  },

  {
    id: 'motion', group: 'anim', title: 'เคลื่อนที่ / หมุน / ย่อขยาย',
    items: [
      { fn: 's.moveTo(รูป, x, y, วินาที)', desc: 'เลื่อนจุดกึ่งกลางของรูปไปที่ (x, y) — ใช้ได้กับทุกรูป รวมถึงข้อความ สมการ กลุ่ม',
        code: R`const p = s.circle(80, 300, 16, { fill: s.color.sun });
await s.moveTo(p, 320, 80, 1);
await s.moveTo(p, 560, 300, 1);` },
      { fn: 's.moveAlong(รูป, เส้นทาง, วินาที)', desc: 'เลื่อนไปตามเส้นใดก็ได้ (path, วงรี, กราฟ, เส้นโค้ง)',
        code: R`const path = s.path('M 60 300 C 200 -40, 440 400, 580 60', { stroke: s.color.line, dash: '5 5' });
await s.draw(path, 1);
const p = s.circle(60, 300, 10, { fill: s.color.sun });
await s.moveAlong(p, path, 3);` },
      { fn: 's.rotate(รูป, องศา, วินาที, { about }) · s.spin(รูป, องศาต่อวินาที)', desc: 'หมุนไปกี่องศา (บวก = ทวนเข็ม) รอบกลางรูปหรือรอบจุด about = [x, y] / หมุนตลอด (ไม่ต้อง await)',
        code: R`const sq = s.rect(100, 130, 100, 100, { fill: 'rgba(124,196,255,0.2)', stroke: s.color.accent });
await s.rotate(sq, 45, 1);
await s.rotate(sq, -90, 1);
const ar = s.arrow(450, 180, 570, 180, { stroke: s.color.sun, width: 3 });
s.dot(450, 180);
s.spin(ar, 60, { about: [450, 180] });` },
      { fn: 's.scaleTo(รูป, เท่า, วินาที)', desc: 'ย่อ/ขยายเป็นกี่เท่าของขนาดเดิม (1 = ขนาดเดิม)',
        code: R`const c = s.circle(320, 180, 30, { fill: s.color.sun });
await s.scaleTo(c, 3, 1);
await s.scaleTo(c, 0.5, 1);
await s.scaleTo(c, 1, 0.6, s.ease.back);` },
      { fn: 's.swap(a, b, วินาที)', desc: 'สลับตำแหน่ง 2 รูป',
        code: R`const a = s.circle(180, 180, 40, { fill: s.color.accent });
const b = s.star(460, 180, 24);
await s.wait(0.5);
await s.swap(a, b, 1.2);` },
      { fn: 's.place(รูป, x, y)', desc: 'ย้ายไปที่ (x, y) ทันที (ไม่ต้อง await) — ใช้คู่กับ s.loop ทำการเคลื่อนที่แบบกำหนดเอง',
        code: R`const p = s.circle(0, 0, 10, { fill: s.color.accent });
s.loop(t => s.place(p, 320 + 200 * Math.sin(t), 180 + 60 * Math.sin(2 * t)));   // รูปเลข 8` },
      { fn: 's.revolve(รูป, x, y, r, รอบละกี่วินาที)', desc: 'โคจรเป็นวงกลมรอบ (x, y) ตลอด (ไม่ต้อง await)',
        code: R`s.star(320, 180, 20);
const moon = s.circle(0, 0, 8, { fill: s.color.text });
s.revolve(moon, 320, 180, 110, 3);` },
      { fn: 's.trace(รูป, { color })', desc: 'ทิ้งรอยทางตามรูปที่เคลื่อนที่ (สร้างก่อนเริ่มขยับ) — เช่น วงโคจรแบบเอพิไซเคิล',
        code: R`s.star(320, 180, 14);
const pl = s.circle(510, 180, 6, { fill: s.color.text });
s.trace(pl, { color: s.color.accent });
s.loop(t => s.place(pl, 320 + 150 * Math.cos(t) + 40 * Math.cos(5 * t), 180 - 150 * Math.sin(t) - 40 * Math.sin(5 * t)));` },
    ],
  },

  {
    id: 'change', group: 'anim', title: 'แปลงร่าง / เปลี่ยนค่า',
    items: [
      { fn: 's.morph(รูป a, รูป b, วินาที)', desc: 'แปลงร่างรูปทรง a ให้กลายเป็น b ทั้งรูปร่างและสี (Transform) · ซ่อน b ไว้ก่อนด้วย s.hide',
        code: R`const c = s.circle(320, 180, 90, { fill: 'rgba(124,196,255,0.3)', stroke: s.color.accent, width: 3 });
const sq = s.rect(230, 90, 180, 180, { rx: 0, fill: 'rgba(255,198,92,0.3)', stroke: s.color.sun, width: 3 });
const tri = s.polygon([[320, 70], [430, 270], [210, 270]], { fill: 'rgba(196,155,255,0.3)', stroke: s.color.purple, width: 3 });
s.hide(sq); s.hide(tri);
await s.drawFill(c);
await s.morph(c, sq);
await s.morph(sq, tri);` },
      { fn: 's.transform(a, b, วินาที)', desc: 'แปลงข้อความ/สมการ a ให้กลายเป็น b ในตำแหน่งใหม่ (a เลื่อน+ย่อขยายไปทับ b แล้วจางหาย) — ใช้แสดงการจัดรูปสมการ',
        code: R`const a = s.tex(320, 110, 'T^2 = a^3', { size: 34 });
await s.write(a);
const b = s.tex(320, 200, 'T = a^{3/2}', { size: 34, color: s.color.good });
await s.transform(a, b);
const c = s.text(320, 290, 'a = 4 AU  →  T = 8 ปี', { size: 22, color: s.color.sun });
await s.transform(b, c);` },
      { fn: 's.retex(สมการ, latex ใหม่, วินาที)', desc: 'เปลี่ยนสมการทีละขั้น — ใช้แสดงการแทนค่า/จัดรูป',
        code: R`const eq = s.tex(320, 180, 'T^2 = a^3', { size: 40 });
await s.write(eq);
await s.wait(0.6);
await s.retex(eq, 'T^2 = 4^3 = 64');
await s.wait(0.6);
await s.retex(eq, 'T = 8\\ \\text{ปี}');` },
      { fn: 's.recolor(รูป, สี, วินาที)', desc: 'เปลี่ยนสี (ทั้งสีพื้นและสีเส้น)',
        code: R`const st = s.star(320, 180, 26, { color: s.color.accent });
await s.wait(0.5);
await s.recolor(st, s.color.sun, 1);
await s.recolor(st, s.color.warn, 1);` },
      { fn: 's.count(ข้อความ, จาก, ถึง, วินาที, รูปแบบ)', desc: 'ตัวเลขวิ่ง · รูปแบบเป็นฟังก์ชันรับค่า v คืนข้อความ',
        code: R`const t = s.text(320, 180, '', { size: 36, color: s.color.good });
await s.count(t, 0, 8, 2, v => 'T = ' + v.toFixed(1) + ' ปี');` },
      { fn: 's.move(รูป, { attribute: ค่า }, วินาที)', desc: 'เปลี่ยนค่าตัวเลขของรูปโดยตรง (ขั้นสูง) เช่น ขยายรัศมี r',
        code: R`const c = s.circle(320, 180, 10, { fill: 'none', stroke: s.color.sun, width: 3 });
await s.move(c, { r: 140 }, 2);` },
      { fn: 's.tracker(ค่าเริ่ม) · s.always(() => { ... })', desc: 'ตัวแปรที่ค่อยๆ เปลี่ยนค่าได้ (<code>await k.to(ค่าใหม่, วินาที)</code>, อ่านค่าที่ <code>k.value</code>) + คำสั่งที่ทำทุกเฟรมเพื่อให้รูปตามค่านั้น (ValueTracker + updater)',
        code: R`const ax = s.coords({ x: [0, 6, 1], y: [-1.5, 1.5, 0.5] });
await s.fadeIn(ax);
await s.draw(ax.plot(Math.sin), 1.2);
const k = s.tracker(0);
const P = ax.dot(0, 0);
const v = ax.vline(0, 0);
const lb = s.text(470, 40, '', { size: 18, color: s.color.sun });
s.always(() => {
  const x = k.value, y = Math.sin(x), [px, py] = ax.toPx(x, y);
  P.setAttribute('cx', px); P.setAttribute('cy', py);
  v.setAttribute('x1', px); v.setAttribute('x2', px); v.setAttribute('y2', py);
  lb.textContent = 'sin(' + x.toFixed(2) + ') = ' + y.toFixed(2);
});
await k.to(6, 4);
await k.to(1.57, 2);` },
    ],
  },

  {
    id: 'emph', group: 'anim', title: 'เน้นให้สนใจ',
    items: [
      { fn: 's.indicate(รูป) · s.wiggle(รูป)', desc: 'เน้นด้วยการขยายพร้อมเรืองแสง / ส่ายไปมา — ใช้ชี้ว่า "ตรงนี้สำคัญ"',
        code: R`const eq = s.tex(320, 150, 'T^2 = \\frac{4\\pi^2}{GM} a^3', { size: 32 });
await s.write(eq);
await s.indicate(eq);
await s.wiggle(eq);` },
      { fn: 's.flash(รูป หรือ x, y) · s.focus(รูป หรือ x, y)', desc: 'แสงวาบเป็นรัศมี / วงแสงหดเข้าหาจุดที่ต้องการให้ดู',
        code: R`const sn = s.star(320, 180, 14, { color: s.color.warn });
await s.grow(sn);
await s.focus(sn);
await s.flash(sn, { r: 50 });
await s.write(s.text(320, 260, 'ซูเปอร์โนวา!', { size: 22, color: s.color.warn }));` },
      { fn: 's.circumscribe(รูป, { circle })', desc: 'วาดกรอบวิ่งล้อมรอบแล้วหายไป (circle: true = วงรี)',
        code: R`const eq = s.tex(320, 180, 'm - M = 5\\log_{10} d - 5', { size: 30 });
await s.write(eq);
await s.circumscribe(eq);
await s.circumscribe(eq, { circle: true, color: s.color.good });` },
      { fn: 's.passFlash(เส้น, { color })', desc: 'แสงวิ่งไปตามเส้น เช่น แสงเดินทางตามลำแสง หรือดาวเคลื่อนตามวงโคจร',
        code: R`const o = s.ellipse(320, 180, 220, 110, { stroke: s.color.line });
await s.draw(o, 1);
await s.passFlash(o, { dur: 1.5 });
const ray = s.arrow(80, 320, 560, 60, { stroke: s.color.muted });
await s.passFlash(ray, { color: s.color.sun });` },
      { fn: 's.pulse(รูป, จังหวะ)', desc: 'กะพริบเป็นจังหวะตลอด (เช่น ดาวแปรแสง)',
        code: R`const v = s.star(320, 180, 20, { color: s.color.warn });
s.pulse(v, 1.5);
s.text(320, 250, 'ดาวแปรแสง', { color: s.color.muted });` },
    ],
  },

  {
    id: 'camera', group: 'anim', title: 'กล้อง: แพลน ซูม ตามวัตถุ',
    intro: '<p>กล้องเคลื่อนแบบนุ่มเหมือน Manim ทุกคำสั่ง · มีผลเฉพาะสไลด์นั้น · กล้อง 3 มิติอยู่ในหมวด 🧊 3 มิติ (<code>v.camera</code>)</p>',
    items: [
      { fn: 's.zoom(x, y, เท่า, วินาที)', desc: 'กล้องซูมไปที่จุด (x, y) · <code>s.zoom(320, 180, 1)</code> = กลับเป็นปกติ · มีผลเฉพาะสไลด์นั้น',
        code: R`s.stars();
const o = s.orbit({ e: 0.5 });
s.loop(t => o.place(o.ast, t / 5));
await s.wait(1);
await s.zoom(o.sunX, o.cy, 2.5, 1.5);
await s.wait(1.5);
await s.zoom(320, 180, 1, 1.5);` },
      ...CAMERA,
    ],
  },

  {
    id: 'time', group: 'anim', title: 'จังหวะเวลา (รอ พร้อมกัน วนซ้ำ)',
    items: [
      { fn: 'await s.wait(วินาที)', desc: 'หยุดรอ',
        code: R`await s.write(s.text(320, 140, 'นับ 1'));
await s.wait(1);
await s.write(s.text(320, 220, 'นับ 2'));` },
      { fn: 'await s.all(คำสั่ง1, คำสั่ง2, ...)', desc: 'เล่นหลายอย่างพร้อมกัน แล้วรอให้จบทั้งหมด (ไม่ต้องใส่ await ในวงเล็บ)',
        code: R`const a = s.circle(160, 180, 30, { fill: s.color.accent });
const b = s.circle(480, 180, 30, { fill: s.color.sun });
await s.all(s.grow(a, 1), s.grow(b, 1), s.write(s.text(320, 260, 'พร้อมกัน'), 1.2));` },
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
      { fn: 's.stagger(รายการรูป, รูป => คำสั่ง, ห่างกันกี่วินาที)', desc: 'เล่นคำสั่งเดียวกันกับหลายรูปแบบเหลื่อมเวลา (LaggedStart) · ใช้กับกลุ่ม (เช่น ax.riemann) ได้',
        code: R`const dots = [];
for (let i = 0; i < 10; i++) dots.push(s.circle(80 + i * 53, 180, 14, { fill: s.color.sun }));
await s.stagger(dots, d => s.grow(d), 0.1);
await s.stagger(dots, d => s.moveTo(d, s.center(d)[0], 80, 0.5), 0.08);` },
    ],
  },

  {
    id: 'manim', group: 'anim', title: 'ตารางเทียบคำสั่ง Manim',
    intro: `<p>ตารางเทียบชื่อคำสั่งของ Manim กับคำสั่งในเว็บนี้ ใช้ค้นหาเมื่อเห็นตัวอย่าง Manim แล้วอยากทำแบบเดียวกัน</p>
      <table class="guide-table small"><tr><th>Manim</th><th>เว็บนี้</th></tr>${[
        ['Create / Uncreate', 's.draw / s.undraw'], ['Write · AddTextLetterByLetter', 's.write · s.typewriter'], ['DrawBorderThenFill', 's.drawFill'],
        ['FadeIn / FadeOut', 's.fadeIn / s.fadeOut'], ['FadeIn(shift=…) / FadeOut(shift=…)', 's.slideIn / s.slideOut'],
        ['GrowFromCenter', 's.grow'], ['GrowFromPoint · GrowArrow', 's.growFrom'], ['SpinInFromNothing · ShrinkToCenter', 's.spinIn · s.shrink'],
        ['Indicate · Wiggle', 's.indicate · s.wiggle'], ['Flash · FocusOn', 's.flash · s.focus'], ['Circumscribe', 's.circumscribe'], ['ShowPassingFlash', 's.passFlash'],
        ['.animate.move_to · MoveAlongPath', 's.moveTo · s.moveAlong'], ['Rotate · Rotating', 's.rotate · s.spin'], ['ScaleInPlace', 's.scaleTo'],
        ['Transform · ReplacementTransform', 's.morph'], ['FadeTransform · TransformMatchingTex', 's.transform · s.retex'], ['Swap · CyclicReplace', 's.swap'],
        ['FadeToColor', 's.recolor'], ['ChangingDecimal · DecimalNumber', 's.count'],
        ['AnimationGroup · LaggedStart · Succession', 's.all · s.stagger · await ทีละบรรทัด'], ['Wait', 's.wait'],
        ['ValueTracker · add_updater · always_redraw', 's.tracker · s.always'], ['TracedPath', 's.trace'], ['MovingCameraScene · camera.frame.animate', 's.zoom · s.pan · s.fit · s.camFollow'],
        ['Axes · NumberPlane · NumberLine', 's.coords · s.coords({ grid: true }) · s.numberLine'], ['plot · get_area · get_riemann_rectangles', 'ax.plot · ax.area · ax.riemann'],
        ['Brace · Angle · RightAngle', 's.brace · s.angle'], ['SurroundingRectangle · Underline · Cross', 's.box · s.underline · s.cross'],
        ['Arc · Sector · Polygon · RegularPolygon', 's.arc · s.sector · s.polygon · s.regular'], ['ParametricFunction · next_to', 's.parametric · s.nextTo'],
        ['MathTex · Text', 's.tex · s.text'], ['ThreeDScene · move_camera', 's.view3d · v.camera'], ['Surface · ArrowVectorField · StreamLines', 'v.surface · v.field, ax.field · v.flow'],
      ].map(([a, b]) => `<tr><td class="mono">${a}</td><td class="mono">${b}</td></tr>`).join('')}</table>`,
    items: [],
  },

  // ==================== คณิตศาสตร์ ====================
  {
    id: 'latex', group: 'math', title: 'เขียนสมการ LaTeX',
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
    id: 'eqfx', group: 'math', title: 'ลูกเล่นสมการ: ย้ายข้าง บวก ลบ คูณ หาร ยุบพจน์',
    intro: `<p>เขียนสมการแบบ<b>แยกพจน์</b>ด้วย <code>s.eq</code> (พจน์ละช่องในวงเล็บ [ ]) แล้วเปลี่ยนเป็นแถวใหม่ด้วย <code>s.eqTo</code> — พจน์ชื่อเดียวกันจะเลื่อนไปที่ใหม่เอง (เหมือน TransformMatchingTex ของ Manim)</p>
      <ul>
        <li>พจน์ที่มี <code>+</code> <code>-</code> ติดอยู่ เขียนรวมเป็นช่องเดียว เช่น <code>'+3'</code> จะย้ายข้างได้สวยกว่า</li>
        <li>ตั้งชื่อเรียกพจน์ยาวๆ: <code>['\\\\frac{8}{2}', 'f']</code> แล้วเรียกว่า <code>'f'</code></li>
        <li><code>from: { พจน์ใหม่: 'พจน์เดิม' }</code> = พจน์เดิมกลายเป็นพจน์ใหม่ · <code>['ก', 'ข']</code> = หลายพจน์ยุบรวม · <code>รูปบนเวที</code> = ค่าบินออกมาจากรูปนั้น</li>
        <li>ย้ายตัวคูณ/ตัวหารข้ามเครื่องหมาย = เขียนเศษส่วนเป็น <code>{ num: [ตัวบน], den: [ตัวล่าง] }</code> · พจน์ที่ข้ามฝั่งจะกระโดดโค้งไปเอง</li>
        <li>ขีดฆ่าในเศษส่วนใช้ <code>\\\\cancel{2}</code> ของ LaTeX ได้ด้วย</li>
      </ul>`,
    items: [
      { fn: 's.eq(x, y, [พจน์, ...]) · s.eqTo(สมการ, [พจน์ใหม่, ...])', desc: 'สร้างสมการแยกพจน์ แล้วจัดเรียงใหม่ (สลับที่ / ย้ายตำแหน่ง) — พจน์ชื่อเดียวกันเลื่อนไปเอง',
        code: R`const eq = s.eq(320, 180, ['a', '+', 'b', '+', 'c'], { size: 44 });
await s.write(eq);
await s.wait(0.5);
await s.eqTo(eq, ['c', '+', 'a', '+', 'b']);
await s.wait(0.5);
await s.eqTo(eq, ['b', '+', 'c', '+', 'a']);` },
      { fn: 'ย้ายข้าง: from: { พจน์ใหม่: พจน์เดิม }', desc: 'แก้สมการ 2x + 3 = 11 ทีละขั้น — +3 ย้ายข้างกลายเป็น −3, 11 กับ −3 ยุบรวมเป็น 8',
        code: R`const eq = s.eq(320, 180, ['2x', '+3', '=', '11'], { size: 44 });
await s.write(eq);
await s.wait(0.6);
await s.eqTo(eq, ['2x', '=', '11', '-3'], { from: { '-3': '+3' }, colors: { '-3': s.color.warn } });
await s.wait(0.6);
await s.eqTo(eq, ['2x', '=', '8'], { from: { '8': ['11', '-3'] } });
await s.wait(0.6);
await s.eqTo(eq, ['x', '=', ['\\frac{8}{2}', 'f']], { from: { x: '2x', f: '8' } });
await s.wait(0.6);
await s.eqTo(eq, ['x', '=', '4'], { from: { '4': 'f' }, colors: { '4': s.color.good } });
await s.circumscribe(eq);` },
      { fn: 'บวก/ลบเท่ากันทั้งสองข้าง + s.cancel(สมการ, พจน์)', desc: 'เติมพจน์ใหม่ทั้งสองข้าง (สีเด่น) → ขีดฆ่าพจน์ที่หักล้างกัน → ยุบเหลือคำตอบ · ตั้งชื่อพจน์ซ้ำให้ต่างกันด้วย [\'+4\', \'ชื่อ\']',
        code: R`const eq = s.eq(320, 180, ['x', '-4', '=', '6'], { size: 44 });
await s.write(eq);
await s.wait(0.5);
await s.eqTo(eq, ['x', '-4', ['+4', 'L'], '=', '6', ['+4', 'R']], { colors: { L: s.color.sun, R: s.color.sun } });
await s.wait(0.4);
await s.cancel(eq, '-4');
await s.cancel(eq, 'L');
await s.wait(0.4);
await s.eqTo(eq, ['x', '=', '10'], { from: { '10': ['6', 'R'] }, colors: { '10': s.color.good } });` },
      { fn: 'คูณ/หารทั้งสองข้าง + \\cancel', desc: 'หารด้วย 2 ทั้งสองข้าง แล้วตัด 2 บน-ล่างด้วย <code>\\\\cancel{}</code>',
        code: R`const eq = s.eq(320, 180, ['2x', '=', '8'], { size: 44 });
await s.write(eq);
await s.wait(0.5);
await s.eqTo(eq, [['\\frac{2x}{2}', 'L'], '=', ['\\frac{8}{2}', 'R']], { from: { L: '2x', R: '8' }, colors: { L: s.color.accent, R: s.color.accent } });
await s.wait(0.5);
await s.eqTo(eq, [['\\frac{\\cancel{2}x}{\\cancel{2}}', 'L2'], '=', 'R'], { from: { L2: 'L' } });
await s.wait(0.5);
await s.eqTo(eq, ['x', '=', '4'], { from: { x: 'L2', '4': 'R' }, colors: { x: s.color.text, '4': s.color.good } });` },
      { fn: 'ยุบพจน์ (รวมพจน์ที่เหมือนกัน) + s.mark(สมการ, พจน์, สี)', desc: 'ระบายสีพจน์ x กับ y ให้เห็นกลุ่ม → จัดเรียงให้อยู่ติดกัน → ยุบรวม',
        code: R`const eq = s.eq(320, 180, ['3x', '+2y', '+5x', '-y'], { size: 42 });
await s.write(eq);
await s.wait(0.4);
await s.all(s.mark(eq, '3x', s.color.accent), s.mark(eq, '+5x', s.color.accent), s.mark(eq, '+2y', s.color.sun), s.mark(eq, '-y', s.color.sun));
await s.wait(0.4);
await s.eqTo(eq, ['3x', '+5x', '+2y', '-y']);
await s.wait(0.4);
await s.eqTo(eq, ['8x', '+y'], { from: { '8x': ['3x', '+5x'], '+y': ['+2y', '-y'] }, colors: { '8x': s.color.accent, '+y': s.color.sun } });` },
      { fn: 'ดึงตัวแปรจากวัตถุ: s.follow · s.live · from: { พจน์: รูป }', desc: 'รถวิ่งด้วยความเร็ว v ป้าย v ติดตามรถ (<code>s.follow</code>) นาฬิกานับเวลาตลอด (<code>s.live</code>) แล้ว<b>ดึงค่า v และ t ที่เห็นบนจอ</b>บินเข้าไปแทนในสมการ s = vt',
        code: R`const v = 12;   // m/s
s.line(30, 262, 610, 262, { stroke: s.color.muted });
const car = s.rect(40, 232, 50, 26, { fill: s.color.accent, stroke: 'none' });
const vLab = s.tex(0, 0, 'v = ' + v + '\\ \\text{m/s}', { size: 18, color: s.color.sun, w: 160, h: 30 });
s.follow(vLab, car, 0, -36);
const t = s.tracker(0);
const tLab = s.text(90, 40, '', { size: 18, color: s.color.good });
s.live(tLab, () => 't = ' + t.value.toFixed(1) + ' s');
s.always(() => s.place(car, 65 + 12 * v * t.value, 245));
await t.to(3, 3, s.ease.linear);
const eq = s.eq(320, 120, ['s', '=', 'v', 't'], { size: 34 });
await s.write(eq);
await s.wait(0.4);
await s.eqTo(eq, ['s', '=', String(v), '\\times', '3'], { from: { [v]: vLab, '3': tLab }, colors: { [v]: s.color.sun, '3': s.color.good } });
await s.wait(0.5);
await s.eqTo(eq, ['s', '=', ['36\\ \\text{m}', 'ans']], { from: { ans: [String(v), '\\times', '3'] }, colors: { ans: s.color.accent } });
await s.flash(s.part(eq, 'ans')[0]);` },
      { fn: 'ดึงค่า ณ ขณะนั้น (ค่าเปลี่ยนตลอด)', desc: 'ลูกบอลตกอิสระ ความเร็วเพิ่มขึ้นเรื่อยๆ — หยุดแล้วดึงค่า v ที่อ่านได้ตอนนั้นมาคำนวณพลังงานจลน์ (ค่าในสมการคำนวณจากตัวแปรจริง)',
        code: R`const g = 9.8, m = 2;
const ball = s.circle(200, 40, 14, { fill: s.color.sun });
const t = s.tracker(0);
const vLab = s.text(0, 0, '', { size: 16, color: s.color.accent, anchor: 'start' });
s.live(vLab, () => 'v = ' + (g * t.value).toFixed(1) + ' m/s');
s.follow(vLab, ball, 30, 0);
s.always(() => s.place(ball, 200, 40 + 0.5 * g * t.value ** 2 * 25));
await t.to(1.5, 1.5, s.ease.linear);
const vNow = (g * t.value).toFixed(1);
const eq = s.eq(460, 150, ['E_k', '=', '\\tfrac{1}{2}', 'm', 'v^2'], { size: 30, w: 340 });
await s.write(eq);
await s.wait(0.4);
await s.eqTo(eq, ['E_k', '=', '\\tfrac{1}{2}', ['(' + m + ')', 'm'], ['(' + vNow + ')^2', 'v']], { from: { v: vLab }, colors: { v: s.color.accent } });
await s.wait(0.5);
const Ek = (0.5 * m * vNow ** 2).toFixed(0);
await s.eqTo(eq, ['E_k', '=', [Ek + '\\ \\text{J}', 'ans']], { from: { ans: ['\\tfrac{1}{2}', 'm', 'v'] }, colors: { ans: s.color.good } });` },
      ...EQ_MOVE,
    ],
  },

  {
    id: 'graph', group: 'math', title: 'กราฟและระบบพิกัด',
    intro: '<p>กราฟเร็วๆ ใช้ <code>s.axes</code> + <code>s.plot</code> · อยากได้ขีดตัวเลข พื้นที่ใต้กราฟ เส้นสัมผัส ใช้ <code>s.coords</code> (ได้ตัวแปร <code>ax</code> มาวาดต่อ)</p>',
    items: [
      { fn: 's.coords({ x, y, box, xLabel, yLabel, grid }) · ax.plot(x => สูตร)', desc: 'แกนพร้อมขีดและตัวเลข แล้ววาดกราฟ (ส่วนที่เกินแกนถูกตัดทิ้งให้) · <code>ax.plot(f, { from, to })</code> = วาดเฉพาะช่วง',
        code: R`const ax = s.coords({ x: [-1, 5, 1], y: [-1, 25, 5], xLabel: 'x', yLabel: 'y' });
await s.fadeIn(ax);
const g = ax.plot(x => x * x, { from: 0 });
await s.draw(g, 1.5);
await s.write(ax.label(3.6, 21, 'y = x^2', { color: s.color.accent }));` },
      { fn: 'ax.dot(x, y) · ax.label(x, y, latex) · ax.vline(x, y) · ax.hline(x, y)', desc: 'จุด / ป้าย / เส้นประลงแกน ที่ค่า (x, y) ของกราฟ',
        code: R`const ax = s.coords({ x: [0, 5, 1], y: [0, 25, 5], grid: true });
await s.fadeIn(ax);
await s.draw(ax.plot(x => x * x));
const P = ax.dot(3, 9);
await s.grow(P);
await s.all(s.draw(ax.vline(3, 9)), s.draw(ax.hline(3, 9)));
await s.write(ax.label(3.7, 8, '(3,\\ 9)'));` },
      { fn: 'ax.area(f, a, b)', desc: 'ระบายพื้นที่ใต้กราฟจาก x = a ถึง b · ระหว่าง 2 กราฟ: <code>ax.area(f, a, b, { fn2: g })</code>',
        code: R`const ax = s.coords({ x: [0, 5, 1], y: [0, 14, 2] });
const f = x => 0.5 * x * x + 1;
await s.fadeIn(ax);
await s.draw(ax.plot(f));
const A = ax.area(f, 1, 4);
await s.fadeIn(A, 1);
await s.write(ax.label(2.5, 2.5, '\\int_1^4 f(x)\\,dx'));` },
      { fn: 'ax.riemann(f, a, b, จำนวนแท่ง, { at })', desc: 'สี่เหลี่ยมผลรวมรีมันน์ (at: left, mid, right) · ใช้ s.stagger ให้ขึ้นทีละแท่ง',
        code: R`const ax = s.coords({ x: [0, 5, 1], y: [0, 14, 2] });
const f = x => 0.5 * x * x + 1;
await s.fadeIn(ax);
await s.draw(ax.plot(f));
const R = ax.riemann(f, 0, 4, 8);
await s.stagger(R, r => s.growFrom(r, s.center(r)[0], ax.Y(0)), 0.1);` },
      { fn: 'ax.tangent(f, x0, ความยาว)', desc: 'เส้นสัมผัสกราฟที่ x0 · ความชันอยู่ที่ <code>เส้น.slope</code>',
        code: R`const ax = s.coords({ x: [0, 5, 1], y: [0, 14, 2] });
const f = x => 0.5 * x * x + 1;
await s.fadeIn(ax);
await s.draw(ax.plot(f));
const T = ax.tangent(f, 2, 3);
await s.draw(T);
await s.write(ax.label(3.7, 4, 'm = ' + T.slope.toFixed(1), { color: s.color.sun }));` },
      { fn: 'ax.param(t => [x, y], t เริ่ม, t จบ)', desc: 'เส้นโค้งพาราเมตริกในพิกัดของกราฟ เช่น วงรี',
        code: R`const ax = s.coords({ box: [170, 30, 300, 300], x: [-2, 2, 1], y: [-2, 2, 1] });
await s.fadeIn(ax);
const ell = ax.param(t => [1.6 * Math.cos(t), Math.sin(t)], 0, 2 * Math.PI, { stroke: s.color.sun });
await s.draw(ell, 2);` },
      { fn: 's.axes({ box, xLabel, yLabel })', desc: 'แกน x-y · box = [x, y, กว้าง, สูง] ของพื้นที่กราฟ (ค่าเริ่มต้น [60, 40, 520, 280])',
        code: R`const ax = s.axes({ xLabel: 'เวลา (วัน)', yLabel: 'ความสว่าง' });
await s.draw(ax, 1.5);` },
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
    id: 'mathapps', group: 'math', title: 'ตัวอย่างเต็ม: แคลคูลัส ตรีโกณ',
    items: [
      { fn: 'วงกลมหนึ่งหน่วย → กราฟไซน์', desc: 'จุดหมุนบนวงกลม แล้วความสูงของจุดถูกลากไปเป็นกราฟ sin θ (ใช้ tracker + always + coords)',
        code: R`const R = 70, cx = 120, cy = 180;
const circ = s.circle(cx, cy, R, { fill: 'none', stroke: s.color.line, width: 2 });
const ax = s.coords({ box: [230, 110, 380, 140], x: [0, 2 * Math.PI, Math.PI / 2], y: [-1, 1, 1], nums: false });
await s.all(s.draw(circ), s.fadeIn(ax));
const k = s.tracker(0);
const radius = s.line(cx, cy, cx + R, cy, { stroke: s.color.sun });
const link = s.line(0, 0, 0, 0, { stroke: s.color.muted, dash: '4 4', width: 1.5 });
const wave = s.path('', { stroke: s.color.accent, width: 2.5 });
const P = s.circle(cx + R, cy, 6, { fill: s.color.sun });
const Q = s.circle(0, 0, 5, { fill: s.color.accent });
s.always(() => {
  const a = k.value, px = cx + R * Math.cos(a), py = cy - R * Math.sin(a), [qx, qy] = ax.toPx(a, Math.sin(a));
  P.setAttribute('cx', px); P.setAttribute('cy', py);
  radius.setAttribute('x2', px); radius.setAttribute('y2', py);
  link.setAttribute('x1', px); link.setAttribute('y1', py); link.setAttribute('x2', qx); link.setAttribute('y2', qy);
  Q.setAttribute('cx', qx); Q.setAttribute('cy', qy);
  const pts = [];
  for (let i = 0; i <= 80; i++) pts.push(ax.toPx(a * i / 80, Math.sin(a * i / 80)).join(','));
  wave.setAttribute('d', 'M' + pts.join(' L'));
});
await k.to(2 * Math.PI, 5, s.ease.linear);
await s.write(s.tex(420, 60, 'y = \\sin\\theta', { size: 26, color: s.color.accent }));` },
      { fn: 'ผลรวมรีมันน์ → อินทิกรัล', desc: 'เพิ่มจำนวนแท่งทีละขั้น จนกลายเป็นพื้นที่ใต้กราฟ (riemann + area + retex)',
        code: R`const ax = s.coords({ x: [0, 5, 1], y: [0, 14, 2], xLabel: 'x', yLabel: 'y' });
const f = x => 0.5 * x * x + 1;
await s.fadeIn(ax);
await s.draw(ax.plot(f), 1);
const eq = s.tex(260, 50, 'n = 4', { size: 24 });
await s.write(eq);
let R = ax.riemann(f, 0, 4, 4);
await s.stagger(R, r => s.fadeIn(r, 0.3), 0.08);
for (const n of [8, 16, 40]) {
  await s.wait(0.6);
  const R2 = ax.riemann(f, 0, 4, n);
  s.hide(R2);
  await s.all(s.fadeOut(R, 0.4), s.fadeIn(R2, 0.4), s.retex(eq, 'n = ' + n));
  R = R2;
}
await s.wait(0.5);
const A = ax.area(f, 0, 4);
s.hide(A);
await s.all(s.fadeOut(R), s.fadeIn(A), s.retex(eq, '\\int_0^4 f(x)\\,dx \\approx 14.67'));` },
      { fn: 'อนุพันธ์: เส้นสัมผัสวิ่งตามกราฟ', desc: 'ความชันของเส้นสัมผัส = ค่าอนุพันธ์ ณ จุดนั้น (tracker + always)',
        code: R`const ax = s.coords({ x: [0, 6, 1], y: [0, 10, 2] });
const f = x => 0.25 * (x - 3) ** 3 - 1.5 * (x - 3) + 5;
await s.fadeIn(ax);
await s.draw(ax.plot(f), 1.2);
const k = s.tracker(0.8);
const T = s.line(0, 0, 0, 0, { stroke: s.color.sun, width: 2.5 });
const P = ax.dot(0, 0);
const m = s.text(470, 40, '', { size: 18, color: s.color.sun });
s.always(() => {
  const x = k.value, y = f(x), h = 1e-4, sl = (f(x + h) - f(x - h)) / (2 * h);
  const [x1, y1] = ax.toPx(x - 1, y - sl), [x2, y2] = ax.toPx(x + 1, y + sl), [px, py] = ax.toPx(x, y);
  T.setAttribute('x1', x1); T.setAttribute('y1', y1); T.setAttribute('x2', x2); T.setAttribute('y2', y2);
  P.setAttribute('cx', px); P.setAttribute('cy', py);
  m.textContent = "f'(" + x.toFixed(1) + ') = ' + sl.toFixed(2);
});
await k.to(5.2, 4);
await k.to(3, 2);` },
    ],
  },

  // ==================== ฟิสิกส์และดาราศาสตร์ ====================
  {
    id: 'phmotion', group: 'phys', title: 'การเคลื่อนที่และแรง',
    items: [
      ...PHYS_MOTION,
    ],
  },

  {
    id: 'phwave', group: 'phys', title: 'คลื่น แสง และสนาม',
    items: [
      ...PHYS_WAVE,
    ],
  },

  {
    id: 'phastro', group: 'phys', title: 'ดาราศาสตร์: พารัลแลกซ์ เคปเลอร์',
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
      { fn: 'พารัลแลกซ์ด้วยมุมและปีกกา', desc: 'บอกระยะ 1 AU ด้วยปีกกา และมุมพารัลแลกซ์ p ที่ดาว (brace + angle + indicate)',
        code: R`s.stars();
const sun = s.star(320, 290, 14);
const e1 = s.circle(200, 290, 8, { fill: s.color.accent }), e2 = s.circle(440, 290, 8, { fill: s.color.accent });
const st = s.star(320, 70, 7, { color: s.color.text });
await s.all(s.grow(sun), s.grow(e1), s.grow(e2), s.grow(st));
await s.all(s.draw(s.line(200, 290, 320, 70, { stroke: s.color.sun })), s.draw(s.line(440, 290, 320, 70, { stroke: s.color.sun })));
await s.draw(s.line(320, 290, 320, 70, { stroke: s.color.muted, dash: '4 4' }));
const b1 = s.brace(320, 304, 440, 304, { label: '1\\ \\text{AU}' });
await s.all(s.draw(b1), s.write(b1.label));
const pAng = Math.atan2(-(290 - 70), 440 - 320) * 180 / Math.PI + 360;
const ang = s.angle(320, 70, 270, pAng, { r: 46, label: 'p' });
await s.draw(ang);
await s.indicate(ang);
await s.write(s.tex(540, 150, 'd = \\frac{1}{p}', { size: 30 }));` },
      { fn: 'จัดรูปสมการทีละขั้น: กฎข้อ 3 ของเคปเลอร์', desc: 'แรงโน้มถ่วง = แรงสู่ศูนย์กลาง → แทน v → ได้ T² ∝ r³ (slideIn + transform + circumscribe + flash)',
        code: R`const l1 = s.tex(320, 50, '\\frac{GMm}{r^2} = \\frac{mv^2}{r}', { size: 28 });
await s.write(l1);
const l2 = s.tex(320, 125, 'v = \\frac{2\\pi r}{T}', { size: 28, color: s.color.accent });
await s.slideIn(l2, 'left');
await s.wait(0.5);
const l3 = s.tex(320, 205, '\\frac{GM}{r^2} = \\frac{4\\pi^2 r}{T^2}', { size: 28 });
await s.transform(l2, l3);
const l4 = s.tex(320, 290, 'T^2 = \\frac{4\\pi^2}{GM}\\, r^3', { size: 34, color: s.color.good });
await s.write(l4);
await s.circumscribe(l4);
await s.flash(l4, { r: 70, color: s.color.good });` },
      { fn: 'ความรีของวงโคจร (morph)', desc: 'วงกลม (e = 0) ค่อยๆ แปลงร่างเป็นวงรีที่รีขึ้น ดวงอาทิตย์เลื่อนไปอยู่ที่โฟกัส',
        code: R`s.stars();
const a = 140, es = [0, 0.5, 0.8];
const orb = es.map(e => s.ellipse(320, 190, a, a * Math.sqrt(1 - e * e), { stroke: s.color.accent, width: 3 }));
orb.forEach((o, i) => { if (i) s.hide(o); });
const sun = s.star(320, 190, 12);
const lab = s.tex(320, 26, 'e = 0', { size: 26 });
await s.all(s.draw(orb[0], 1.2), s.grow(sun), s.write(lab));
for (let i = 1; i < es.length; i++) {
  await s.wait(0.6);
  await s.all(s.morph(orb[i - 1], orb[i]), s.moveTo(sun, 320 + a * es[i], 190, 1.2), s.retex(lab, 'e = ' + es[i]));
}` },
    ],
  },

  // ==================== 3 มิติ ====================
  {
    id: 'three', group: 'three', title: 'พื้นฐาน 3 มิติ',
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
await s.grow(v.sphere(1), 1);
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
await s.draw(pole, 1.5);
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
await s.draw(v.axes(1.2, ['ตะวันออก', 'เหนือ', 'จุดเหนือศีรษะ']), 1.5);
await v.rotateTo({ yaw: 20 }, 2);` },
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
    id: 'threeobj', group: 'three', title: 'วัตถุทึบ ลูกโลก พื้นผิว',
    items: [
      ...THREE_OBJ,
    ],
  },

  {
    id: 'threecam', group: 'three', title: 'กล้อง 3 มิติ',
    items: [
      ...THREE_CAM,
    ],
  },

  {
    id: 'threefx', group: 'three', title: 'ลูกเล่นเต็มฉาก',
    items: [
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
      ...THREE_FX,
    ],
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
    <div class="g-item card" id="it-${id}">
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
          <div class="g-stage" id="st-${id}" hidden><div class="slides"><div class="stage"><svg viewBox="0 0 640 360"></svg><button class="replay" title="เล่นใหม่">↻</button></div></div></div>
        </div>` : ''}
    </div>`;
}

const groupHead = id => { const g = GROUPS.find(x => x.id === id); return `<div class="g-group" id="gg-${id}">${g.icon} ${g.title}</div>`; };

export function guidePage(app) {
  document.body.classList.add('wide');
  const all = {};
  SECTIONS.forEach(sec => sec.items.forEach((it, k) => { all[`${sec.id}-${k}`] = it; }));

  app.innerHTML = `
    <div class="page-head"><h1>📖 คู่มือการทำเฉลยด้วยโค้ด</h1>
      <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
        <label class="muted" title="ปรับความเร็วการเล่นตัวอย่างทั้งหมด (ไม่มีผลกับโค้ด)">ความเร็ว
          <select id="g-speed"><option value="0.5">🐢 0.5×</option><option value="0.75">0.75×</option><option value="1">1×</option><option value="1.5">1.5×</option></select></label>
        <button id="g-search" class="g-find" title="ค้นหาในคู่มือ (Ctrl+K)">🔍 ค้นหาในคู่มือ <small class="muted">เช่น หลุมดำ, ย้ายข้าง, fade</small> <kbd>Ctrl K</kbd></button>
      </div></div>
    <p class="muted">ทุกตัวอย่างกด <b>▶ ลองเล่น</b> ดูผลได้ทันที · <b>แตะที่โค้ดเพื่อแก้</b> (เปลี่ยนสี ตัวเลข ข้อความ) แล้วกด ▶ อีกครั้ง (คอม: Ctrl+Enter) · ใช้บนมือถือได้ ไม่บันทึกลงไฟล์ — กด ↺ คืนค่าเดิมได้เสมอ · กด <b>📋 คัดลอก</b> แล้ววางในไฟล์ฉากใน VS Code (วางภายใน <code>export default async function (s) { ... }</code>)</p>
    <div class="guide">
      <nav class="g-toc">${GROUPS.map(g => `<details data-g="${g.id}"><summary>${g.icon} ${g.title}</summary>${
        SECTIONS.filter(x => x.group === g.id).map(sec => `<a href="javascript:void 0" data-go="${sec.id}">${sec.title}</a>`).join('')}</details>`).join('')}</nav>
      <div class="g-body">${SECTIONS.map((sec, i) => `${sec.group !== SECTIONS[i - 1]?.group ? groupHead(sec.group) : ''}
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

  let current = null, runNo = 0;
  // รอให้จอเล่นภาพเลื่อนมาอยู่ในสายตาก่อน แล้วค่อยเริ่มเล่น (กันภาพเล่นจบไปก่อนเลื่อนลงมาเห็น)
  const inView = el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; };
  const bringIntoView = async (box, my) => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); // รอให้จอเล่นกางเต็มขนาดก่อนวัด
    if (inView(box)) return;
    // จอเล่นอาจยังขยายตัวอยู่ → วัดซ้ำแล้วเลื่อนต่อจนอยู่ในสายตาครบ (ไม่เกิน ~2 วินาที)
    for (let i = 0; i < 12 && my === runNo && !inView(box); i++) {
      const r = box.getBoundingClientRect();
      scrollBy({ top: r.top < 0 || r.height > innerHeight ? r.top - 12 : r.bottom - innerHeight + 16, behavior: 'smooth' });
      await new Promise(res => setTimeout(res, 160));
    }
    await new Promise(r => setTimeout(r, 250));
  };
  // k = สไลด์ที่เท่าไร (ตัวอย่างหลายสไลด์) · carry = ต่อเนื่องจากสไลด์ที่เล่นอยู่
  const run = async (id, k = 0, carry = false) => {
    const my = ++runNo;
    const box = app.querySelector('#st-' + id), item = box.closest('.g-item'), it = all[id];
    if (current && current !== box) { stopScene(); current.hidden = true; current.querySelector('svg').innerHTML = ''; carry = false; } // กัน id ลูกศรซ้ำกัน
    const fresh = box.hidden;
    current = box; box.hidden = false; box.dataset.k = k;
    if (fresh) box.querySelector('svg').innerHTML = '';
    await bringIntoView(box, my);
    if (my !== runNo) return;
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

  // ---------- สารบัญ: กางหมวดที่กำลังอ่านให้เอง ----------
  const det = [...app.querySelectorAll('.g-toc details')], heads = [...app.querySelectorAll('.g-sec')];
  const spy = () => {
    let k = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top < 140) k = i; });
    const sec = SECTIONS[k];
    if (spy.last === sec.id) return;
    spy.last = sec.id;
    if (innerWidth > 860) det.forEach(d => { d.open = d.dataset.g === sec.group; });
    app.querySelectorAll('[data-go]').forEach(x => x.classList.toggle('on', x.dataset.go === sec.id));
  };
  addEventListener('scroll', spy, { passive: true });
  spy();

  // ---------- 🔍 ค้นหา (แบบเดียวกับช่องค้นหาคำสั่ง) ----------
  const find = () => openPalette((it, mode) => {
    if (!it) return;
    const el = app.querySelector('#it-' + it.id) || app.querySelector('#g-' + it.id);
    el.scrollIntoView({ block: 'start' });
    el.classList.add('g-hit'); setTimeout(() => el.classList.remove('g-hit'), 2200);
    if (mode === 'cmd') el.querySelector('[data-run]')?.click(); // Enter / ▶ = ไปที่ตัวอย่างแล้วเล่นเลย
  }, {
    rank: guideRank, count: guideIndex().length, groups: GROUPS,
    placeholder: '🔍 ค้นหาในคู่มือ เช่น หลุมดำ, ย้ายข้าง, fade, กล้อง, คลื่น',
    foot: 'Enter / ▶ ไปที่ตัวอย่างแล้วเล่น', use: '▶', useTitle: 'ไปที่ตัวอย่างแล้วเล่น', example: 'ไปที่หัวข้อนี้ (ยังไม่เล่น)', unit: 'หัวข้อ',
  });
  app.querySelector('#g-search').onclick = find;
  const onKey = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('.palette-wrap')) find(); } };
  addEventListener('keydown', onKey);

  // ความเร็วการเล่น (จำไว้ในเครื่อง) — ใช้เฉพาะหน้าคู่มือ
  const sp = app.querySelector('#g-speed');
  sp.value = localStorage.getItem('guide-speed') || '1';
  animOpts.speed = +sp.value;
  sp.onchange = () => { animOpts.speed = +sp.value; localStorage.setItem('guide-speed', sp.value); };

  return () => { removeEventListener('scroll', spy); removeEventListener('keydown', onKey); document.querySelector('.palette-wrap')?.remove(); stopScene(); animOpts.speed = 1; document.body.classList.remove('wide'); };
}

// ---------- ดัชนีค้นหาของคู่มือ ----------
let index = null;
const guideIndex = () => (index ??= SECTIONS.flatMap(sec => {
  const g = GROUPS.find(x => x.id === sec.group);
  const base = { group: g.id, icon: g.icon, th: sec.title, insert: '', example: '' };
  // หัวข้อที่เป็นตาราง/คำอธิบายล้วน ค้นเจอได้ด้วย
  const self = sec.items.length ? [] : [{ ...base, id: sec.id, label: sec.title, sig: sec.title, desc: '', body: plain(sec.intro || sec.html) }];
  return [...self, ...sec.items.map((it, k) => ({ ...base, id: `${sec.id}-${k}`, label: it.fn, sig: it.fn, desc: plain(it.desc), kw: it.kw || '', example: (it.slides || [it.code])[0] || '', body: '' }))];
}).map(x => ({ ...x, low: x.label.toLowerCase(), kws: `${x.kw || ''} ${x.th}`.toLowerCase(), hay: `${x.label} ${x.kw || ''} ${x.th} ${x.desc} ${x.body}`.toLowerCase(), codeLow: x.example.toLowerCase() })));
/** จัดอันดับ: ชื่อหัวข้อ > คำค้น/ชื่อหมวด > คำอธิบาย > พบในโค้ดตัวอย่าง */
function guideRank(query, { group = '' } = {}) {
  const q = query.toLowerCase().trim(), words = q.split(/\s+/).filter(Boolean), out = [];
  for (const x of guideIndex()) {
    if (group && x.group !== group) continue;
    let score = 0;
    for (const w of words) {
      const p = new RegExp('(^|[\\s.·(/])' + w.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&')).test(x.low);
      const n = p ? 100 : x.low.includes(w) ? 70 : x.kws.split(' ').includes(w) ? 60 : x.kws.includes(w) ? 50 : x.hay.includes(w) ? 30 : w.length > 2 && x.codeLow.includes(w) ? 10 : 0;
      if (!n) { score = 0; break; }
      score += n;
    }
    if (score || !q) out.push([score, x]);
  }
  return out.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

// ใช้ตอนทดสอบ: รายการโค้ดตัวอย่างทั้งหมด
// ทุกตัวอย่างในคู่มือ สำหรับช่องค้นหาคำสั่งในหน้าเขียนโค้ด (Ctrl+Space)
// whole = โค้ดเป็นไฟล์เต็ม (มี import/export) → ใช้แทนทั้งไฟล์ ไม่ใช่แทรก
const plain = h => (h || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export const guideSnippets = () => SECTIONS.flatMap(sec => sec.items.filter(it => it.code || it.slides).map(it => {
  const code = it.slides ? it.slides[0] : it.code;
  return {
    sec: sec.title, fn: it.fn, desc: plain(it.desc), code, kw: it.kw || '',
    params: (it.params || []).map(([k, v]) => `${k} ${plain(v)}`).join(' '),
    whole: /^\s*(import|export)\s/m.test(code),
  };
}));

export const allExamples = () => SECTIONS.flatMap(sec => sec.items.filter(it => (it.code || it.slides) && it.run !== false)
  .flatMap(it => (it.slides || [it.code]).map(c => ({ sec: sec.id, fn: it.fn, code: toModule(c) }))));
