// 📖 ตัวอย่างชุดเพิ่มของคู่มือ: ย้ายข้างคูณ-หาร · กล้อง · ฟิสิกส์ · 3 มิติ
// รูปแบบเดียวกับใน guide.js: { fn, desc, code, kw } · kw = คำค้นเพิ่มเติม (คั่นด้วยช่องว่าง)
// guide.js เป็นคนจัดว่าชุดไหนอยู่หมวดใด
const R = String.raw;

// ============================ สมการ: ย้ายข้างคูณ / หาร ============================
export const EQ_MOVE = [
  { fn: 'ย้ายตัวหารไปคูณ: { num: [...], den: [...] }', kw: 'ย้ายข้าง หาร คูณ เศษส่วน ตัวส่วน',
    desc: 'เขียนเศษส่วนด้วย <code>{ num: [ตัวบน], den: [ตัวล่าง] }</code> ตัวบน/ล่างจะขยับแยกกันได้ — 4 ที่หารอยู่ กระโดดข้าม = ไปเป็นตัวคูณ',
    code: R`const eq = s.eq(320, 180, [{ num: ['x'], den: ['4'] }, '=', '5'], { size: 46 });
await s.write(eq);
await s.wait(0.5);
await s.mark(eq, '4', s.color.sun);
await s.eqTo(eq, ['x', '=', '5', '\\times', '4'], { dur: 1.6, colors: { '4': s.color.sun } });
await s.wait(0.6);
await s.eqTo(eq, ['x', '=', '20'], { from: { '20': ['5', '4'] }, colors: { '20': s.color.good } });
await s.circumscribe(eq);` },
  { fn: 'ย้ายตัวคูณไปหาร', kw: 'ย้ายข้าง คูณ หาร เศษส่วน',
    desc: '3 ที่คูณอยู่หน้า x ย้ายลงไปเป็นตัวส่วนอีกฝั่ง',
    code: R`const eq = s.eq(320, 180, ['3', 'x', '=', '12'], { size: 46 });
await s.write(eq);
await s.wait(0.5);
await s.mark(eq, '3', s.color.warn);
await s.eqTo(eq, ['x', '=', { num: ['12'], den: ['3'] }], { dur: 1.6, colors: { '3': s.color.warn } });
await s.wait(0.6);
await s.eqTo(eq, ['x', '=', '4'], { from: { '4': ['12', '3'] }, colors: { '4': s.color.good } });
await s.circumscribe(eq);` },
  { fn: 'คูณไขว้', kw: 'ย้ายข้าง คูณไขว้ เศษส่วน สัดส่วน',
    desc: 'a/b = c/d → ad = bc ตัวส่วนสองข้างสลับฝั่งขึ้นไปคูณพร้อมกัน',
    code: R`const eq = s.eq(320, 180, [{ num: ['a'], den: ['b'] }, '=', { num: ['c'], den: ['d'] }], { size: 48 });
await s.write(eq);
await s.wait(0.5);
await s.all(s.mark(eq, 'b', s.color.sun), s.mark(eq, 'd', s.color.accent));
await s.eqTo(eq, ['a', 'd', '=', 'b', 'c'], { dur: 2, colors: { b: s.color.sun, d: s.color.accent } });
await s.circumscribe(eq);` },
  { fn: 'ย้ายข้างครบทุกแบบ: บวก → หาร → คูณ', kw: 'ย้ายข้าง บวก ลบ คูณ หาร แก้สมการ',
    desc: 'แก้ 3x/4 + 2 = 8 ทีละขั้น · <b>เปลี่ยนเครื่องหมายระหว่างทาง</b>ใช้ from เช่น −2 มาจาก +2',
    code: R`const eq = s.eq(320, 160, [{ num: ['3', 'x'], den: ['4'] }, '+2', '=', '8'], { size: 44 });
const note = s.text(320, 290, '', { size: 18, color: s.color.muted });
await s.write(eq);
await s.wait(0.5);
note.textContent = '+2 ย้ายไปเป็น −2';
await s.eqTo(eq, [{ num: ['3', 'x'], den: ['4'] }, '=', '8', '-2'], { dur: 1.4, from: { '-2': '+2' }, colors: { '-2': s.color.warn } });
await s.wait(0.4);
await s.eqTo(eq, [{ num: ['3', 'x'], den: ['4'] }, '=', '6'], { from: { '6': ['8', '-2'] } });
await s.wait(0.4);
note.textContent = 'หาร 4 ย้ายไปเป็นคูณ 4';
await s.eqTo(eq, ['3', 'x', '=', '6', '\\times', '4'], { dur: 1.4, colors: { '4': s.color.sun } });
await s.wait(0.4);
await s.eqTo(eq, ['3', 'x', '=', '24'], { from: { '24': ['6', '4'] } });
await s.wait(0.4);
note.textContent = 'คูณ 3 ย้ายไปเป็นหาร 3';
await s.eqTo(eq, ['x', '=', { num: ['24'], den: ['3'] }], { dur: 1.4, colors: { '3': s.color.accent } });
await s.wait(0.4);
await s.eqTo(eq, ['x', '=', '8'], { from: { '8': ['24', '3'] }, colors: { '8': s.color.good } });
note.textContent = '';
await s.circumscribe(eq);` },
  { fn: 'จัดรูปสูตรฟิสิกส์: v = s/t → t = s/v', kw: 'ย้ายข้าง สูตร ความเร็ว จัดรูป',
    desc: 't ขึ้นไปคูณ แล้ว v ลงมาหาร — ใช้แบบเดียวกันกับสูตรอื่นได้',
    code: R`const eq = s.eq(320, 180, ['v', '=', { num: ['s'], den: ['t'] }], { size: 50, colors: { t: s.color.sun } });
await s.write(eq);
await s.wait(0.6);
await s.eqTo(eq, ['v', 't', '=', 's'], { dur: 1.6, colors: { t: s.color.sun } });
await s.wait(0.6);
await s.eqTo(eq, ['t', '=', { num: ['s'], den: ['v'] }], { dur: 1.6, colors: { t: s.color.sun, v: s.color.accent } });
await s.indicate(eq);` },
  { fn: 'ตัดตัวแปรในเศษส่วน: ความเร็วโคจร', kw: 'ตัด ขีดฆ่า แรงโน้มถ่วง แรงสู่ศูนย์กลาง ความเร็วโคจร',
    desc: 'แรงโน้มถ่วง = แรงสู่ศูนย์กลาง · <code>s.cancel</code> ขีดฆ่าตัวที่อยู่ในเศษส่วนได้',
    code: R`const eq = s.eq(320, 180, [{ num: ['GM', ['m', 'm1']], den: [['r^2', 'r2']] }, '=', { num: [['m', 'm2'], 'v^2'], den: ['r'] }], { size: 44 });
await s.write(eq);
await s.wait(0.6);
await s.all(s.cancel(eq, 'm1'), s.cancel(eq, 'm2'));
await s.wait(0.3);
await s.eqTo(eq, [{ num: ['GM'], den: [['r^2', 'r2']] }, '=', { num: ['v^2'], den: ['r'] }]);
await s.wait(0.4);
await s.eqTo(eq, [{ num: ['GM'], den: [['r', 'r3']] }, '=', 'v^2'], { dur: 1.6, from: { r3: ['r2', 'r'] }, colors: { r3: s.color.sun } });
await s.wait(0.4);
await s.eqTo(eq, ['v', '=', ['\\sqrt{\\frac{GM}{r}}', 'ans']], { dur: 1.4, from: { v: 'v^2', ans: ['GM', 'r3'] }, colors: { ans: s.color.good } });
await s.circumscribe(eq);` },
];

// ============================ กล้อง 2 มิติ ============================
export const CAMERA = [
  { fn: 's.pan(x, y, วินาที) · s.pan(รูป, วินาที)', kw: 'แพลนกล้อง เลื่อนกล้อง smooth นุ่ม moving camera manim',
    desc: 'แพลนกล้องไปยังจุดหรือรูป <b>แบบนุ่ม</b> (ออกตัวช้า–เร็ว–หยุดช้า เหมือน Manim) โดยขนาดภาพเท่าเดิม · ของอยู่นอกจอ (x เกิน 640) ได้',
    code: R`s.stars(40);
const names = ['ดาวเคราะห์น้อย', 'ดาวหาง', 'ดาวแคระขาว', 'หลุมดำ'];
const st = names.map((n, i) => {
  s.text(320 + i * 420, 260, n, { size: 22 });
  return s.star(320 + i * 420, 180, 18 + i * 5, { color: [s.color.muted, s.color.accent, s.color.text, s.color.purple][i] });
});
await s.wait(0.6);
for (const x of st.slice(1)) { await s.pan(x, 1.8); await s.wait(0.5); }
await s.resetCam(2);` },
  { fn: 's.fit([รูป, ...], { pad, dur })', kw: 'ซูมพอดี เห็นทั้งหมด กล้อง กรอบ',
    desc: 'กล้องจัดให้เห็นรูปที่ระบุพอดีจอเอง ไม่ต้องคำนวณว่าซูมกี่เท่า',
    code: R`s.stars();
const sun = s.star(120, 180, 30);
const earth = s.circle(440, 120, 9, { fill: s.color.accent });
const moon = s.circle(465, 108, 3, { fill: s.color.text });
s.text(440, 142, 'โลก–ดวงจันทร์', { size: 9 });
await s.wait(0.6);
await s.fit([earth, moon], { pad: 22, dur: 2 });
await s.wait(1);
await s.fit([sun, earth, moon], { pad: 40, dur: 2 });
await s.wait(0.6);
await s.resetCam();` },
  { fn: 's.camFollow(รูป, เท่า)', kw: 'กล้องตาม ติดตาม วัตถุเคลื่อนที่',
    desc: 'กล้องตามรูปที่กำลังเคลื่อนที่ไปเรื่อยๆ · เลิกตามด้วย s.zoom หรือ s.resetCam',
    code: R`s.stars(140);
const o = s.orbit({ e: 0.5 });
s.loop(t => o.place(o.ast, t / 9));
await s.wait(1);
await s.camFollow(o.ast, 3, 2);
await s.wait(5);
await s.resetCam(2);` },
  { fn: 's.resetCam(วินาที)', kw: 'กล้องกลับ ปกติ รีเซ็ต',
    desc: 'กลับมุมมองปกติ (จากทุกคำสั่งกล้อง)',
    code: R`const eq = s.tex(160, 90, 'E = mc^2', { size: 26 });
s.rect(80, 55, 160, 70, { stroke: s.color.accent });
s.star(500, 260, 30);
await s.zoom(160, 90, 3, 1.5);
await s.indicate(eq);
await s.resetCam(1.5);` },
  { fn: 'แพลนไล่อธิบายสมการทีละส่วน', kw: 'กล้อง สมการ อธิบาย แพลน ซูม',
    desc: 'ซูมเข้าไปที่พจน์แรก แล้วแพลนไปพจน์ถัดไป · <code>s.part(eq, ชื่อ)[0]</code> = พจน์ในสมการ',
    code: R`const eq = s.eq(320, 180, ['L', '=', ['4\\pi R^2', 'area'], ['\\sigma T^4', 'flux']], { size: 44 });
await s.write(eq);
await s.wait(0.5);
const [p1, p2] = ['area', 'flux'].map(k => s.center(s.part(eq, k)[0]));
await s.zoom(p1[0], p1[1] + 12, 2.6, 1.6);
const a = s.text(p1[0], p1[1] + 45, 'พื้นที่ผิวดาว', { size: 13, color: s.color.sun });
await s.all(s.write(a), s.mark(eq, 'area', s.color.sun));
await s.wait(0.8);
await s.pan(p2[0], p2[1] + 12, 1.6);
const b = s.text(p2[0], p2[1] + 45, 'พลังงานต่อพื้นที่', { size: 13, color: s.color.accent });
await s.all(s.write(b), s.mark(eq, 'flux', s.color.accent));
await s.wait(0.8);
await s.resetCam(1.6);` },
];

// ============================ ฟิสิกส์: การเคลื่อนที่และแรง ============================
export const PHYS_MOTION = [
  { fn: 'โพรเจกไทล์ + แยกเวกเตอร์ความเร็ว', kw: 'projectile ขว้าง โยน เวกเตอร์ vx vy',
    desc: 'ลูกบอลวิ่งตามสูตรจริง ลูกศร v<sub>x</sub> คงที่ ส่วน v<sub>y</sub> เปลี่ยนตลอด',
    code: R`const v0 = 92, th = 58 * Math.PI / 180, g = 30;      // ความเร็วต้น มุม และ g (หน่วยพิกเซล)
const vx = v0 * Math.cos(th), T = 2 * v0 * Math.sin(th) / g;
const X = t => 60 + vx * 1.7 * t, Y = t => 310 - 1.7 * (v0 * Math.sin(th) * t - g * t * t / 2);
s.line(30, 310, 610, 310, { stroke: s.color.muted });
const ball = s.circle(0, 0, 9, { fill: s.color.sun });
const ax = s.arrow(0, 0, 0, 0, { stroke: s.color.accent, width: 3 });
const ay = s.arrow(0, 0, 0, 0, { stroke: s.color.warn, width: 3 });
const lx = s.tex(0, 0, 'v_x', { size: 18, color: s.color.accent, w: 60, h: 40 });
const ly = s.tex(0, 0, 'v_y', { size: 18, color: s.color.warn, w: 60, h: 40 });
s.place(ball, X(0), Y(0));
s.trace(ball, { color: s.color.line });
const seg = (el, x1, y1, x2, y2) => { el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2); };
await s.tween(5, p => {
  const t = p * T, x = X(t), y = Y(t), vy = v0 * Math.sin(th) - g * t;
  s.place(ball, x, y);
  seg(ax, x, y, x + vx * 1.1, y);
  seg(ay, x, y, x, y - vy * 0.9);
  s.place(lx, x + vx * 1.1 + 16, y);
  s.place(ly, x + 18, y - vy * 0.9);
}, s.ease.linear);` },
  { fn: 'สปริง: การสั่นแบบฮาร์มอนิกอย่างง่าย + กราฟ', kw: 'spring shm สปริง สั่น ฮาร์มอนิก คาบ s.spring',
    desc: '<code>s.spring(x1, y1, x2, y2)</code> = สปริง · ยืด-หดด้วย <code>sp.set(x1, y1, x2, y2)</code> · กราฟ x–t ถูกวาดตามการสั่นจริง',
    code: R`s.line(30, 60, 30, 130, { stroke: s.color.muted, width: 5 });
const sp = s.spring(30, 95, 160, 95);
const m = s.rect(160, 70, 50, 50, { fill: 'rgba(255,198,92,0.3)', stroke: s.color.sun });
const ax = s.coords({ x: [0, 8, 1], y: [-1.5, 1.5, 0.5], box: [260, 60, 330, 240], xLabel: 't', yLabel: 'x' });
const wave = s.path('', { stroke: s.color.accent, width: 3 });
const dot = s.circle(0, 0, 6, { fill: s.color.sun });
s.tex(120, 200, 'x = A\\cos\\omega t', { size: 24, w: 220 });
const x = t => Math.cos(2 * t);
while (true) {
  await s.tween(8, p => {
    const t = p * 8, X = 160 + 45 * x(t);
    sp.set(30, 95, X, 95);
    m.setAttribute('x', X);
    const pts = [];
    for (let k = 0; k <= 200 * p; k++) pts.push(ax.toPx(k / 25, x(k / 25)).join(','));
    if (pts.length > 1) wave.setAttribute('d', 'M' + pts.join('L'));
    s.place(dot, ...ax.toPx(t, x(t)));
  }, s.ease.linear);
}` },
  { fn: 'ลูกตุ้มนาฬิกา + แรงที่กระทำ', kw: 'pendulum ลูกตุ้ม แกว่ง แรงตึง น้ำหนัก',
    desc: 'แรงตึงเชือก (T) และน้ำหนัก (mg) ติดไปกับลูกตุ้มตลอดการแกว่ง',
    code: R`const O = [320, 50], L = 190;
s.line(250, 50, 390, 50, { stroke: s.color.muted, width: 5 });
s.line(320, 50, 320, 290, { stroke: s.color.muted, dash: '4 6', width: 1 });
const rope = s.line(0, 0, 0, 0, { stroke: s.color.text });
const T = s.arrow(0, 0, 0, 0, { stroke: s.color.accent, width: 3 });
const W = s.arrow(0, 0, 0, 0, { stroke: s.color.warn, width: 3 });
const bob = s.circle(0, 0, 14, { fill: s.color.sun });
const lt = s.tex(0, 0, 'T', { size: 18, color: s.color.accent, w: 50, h: 40 });
const lw = s.tex(0, 0, 'mg', { size: 18, color: s.color.warn, w: 60, h: 40 });
const set = (el, a, b) => { el.setAttribute('x1', a[0]); el.setAttribute('y1', a[1]); el.setAttribute('x2', b[0]); el.setAttribute('y2', b[1]); };
s.loop(t => {
  const a = 0.6 * Math.cos(2 * t);                       // มุมแกว่ง (เรเดียน)
  const n = [Math.sin(a), Math.cos(a)], P = [O[0] + L * n[0], O[1] + L * n[1]];
  set(rope, O, P);
  s.place(bob, ...P);
  set(T, P, [P[0] - 80 * n[0], P[1] - 80 * n[1]]);
  set(W, P, [P[0], P[1] + 65]);
  s.place(lt, P[0] - 80 * n[0] + 20, P[1] - 80 * n[1]);
  s.place(lw, P[0] + 24, P[1] + 60);
});` },
  { fn: 'แรงบนพื้นเอียง (Free-body diagram)', kw: 'แรง พื้นเอียง น้ำหนัก แรงปกติ แตกแรง เวกเตอร์',
    desc: 'ลูกศรแรงงอกออกจากกล่อง แล้วแตก mg เป็นสองแนว',
    code: R`const a = 30 * Math.PI / 180, C = [318, 173];
const dn = [-Math.cos(a), Math.sin(a)], up = [-Math.sin(a), -Math.cos(a)];   // ทิศลงตามพื้น / ตั้งฉากพื้น
const to = (d, k) => [C[0] + d[0] * k, C[1] + d[1] * k];
await s.draw(s.polygon([[110, 320], [560, 320], [560, 60]], { stroke: s.color.muted }), 1);
s.angle(110, 320, 0, 30, { r: 60, label: '\\theta' });
const q = [[-28, 0], [28, 0], [28, 46], [-28, 46]].map(([u, w]) => [C[0] - dn[0] * u + up[0] * (w - 23), C[1] - dn[1] * u + up[1] * (w - 23)]);
await s.fadeIn(s.polygon(q, { fill: 'rgba(124,196,255,0.25)', stroke: s.color.accent }));
const force = async (d, k, name, c, o = {}) => {
  const e = to(d, k), ar = s.arrow(...C, ...e, { stroke: c, width: 3.5, ...o });
  await s.growFrom(ar, ...C);
  const l = to(d, k + (d === dn ? 48 : 20));
  await s.write(s.tex(l[0], l[1], name, { size: 20, color: c, w: 120, h: 40 }), 0.4);
};
await force([0, 1], 110, 'mg', s.color.warn);
await force(up, 95, 'N', s.color.good);
await s.wait(0.5);
await force(dn, 55, 'mg\\sin\\theta', s.color.sun, { dash: '5 5' });
await force([-up[0], -up[1]], 95, 'mg\\cos\\theta', s.color.purple, { dash: '5 5' });` },
  { fn: 'การชน: โมเมนตัมคงตัว', kw: 'ชน โมเมนตัม collision อนุรักษ์',
    desc: 'ความเร็วหลังชนคำนวณจากสูตรการชนแบบยืดหยุ่น ลองเปลี่ยน m1, m2, u1 ได้',
    code: R`const m1 = 3, m2 = 1, u1 = 90;                             // มวลและความเร็วก่อนชน
const v1 = (m1 - m2) / (m1 + m2) * u1, v2 = 2 * m1 / (m1 + m2) * u1;
s.line(30, 220, 610, 220, { stroke: s.color.muted });
const A = s.circle(70, 220 - 30, 30, { fill: s.color.accent }), B = s.circle(330, 220 - 18, 18, { fill: s.color.sun });
const info = s.tex(320, 70, 'p = m_1u_1 = ' + m1 * u1, { size: 24 });
const t1 = (330 - 18 - 30 - 70) / u1;
await s.wait(0.5);
await s.tween(t1, (_, p) => s.place(A, 70 + u1 * t1 * p, 190), s.ease.linear);
s.flash(312, 196, { r: 30 });
await s.all(
  s.tween(1.7, (_, p) => { s.place(A, 282 - 18 + 18 + v1 * 1.7 * p, 190); s.place(B, 330 + v2 * 1.7 * p, 202); }, s.ease.linear),
  s.retex(info, 'p = m_1v_1 + m_2v_2 = ' + m1 * v1 + ' + ' + m2 * v2 + ' = ' + (m1 * v1 + m2 * v2)),
);
await s.circumscribe(info);` },
  { fn: 'วงกลม: ความเร็วและความเร่งสู่ศูนย์กลาง', kw: 'วงกลม ความเร่งสู่ศูนย์กลาง เวกเตอร์ โคจร',
    desc: 'v สัมผัสวงกลม · a ชี้เข้าหาจุดศูนย์กลางเสมอ',
    code: R`const C = [320, 180], r = 115;
s.circle(...C, r, { fill: 'none', stroke: s.color.line, dash: '5 6' });
s.star(...C, 14);
const V = s.arrow(0, 0, 0, 0, { stroke: s.color.accent, width: 3 }), A = s.arrow(0, 0, 0, 0, { stroke: s.color.warn, width: 3 });
const p = s.circle(0, 0, 9, { fill: s.color.text });
const lv = s.tex(0, 0, '\\vec{v}', { size: 20, color: s.color.accent, w: 50, h: 40 }), la = s.tex(0, 0, '\\vec{a}', { size: 20, color: s.color.warn, w: 50, h: 40 });
const set = (el, x1, y1, x2, y2) => { el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2); };
s.loop(t => {
  const c = Math.cos(t), n = Math.sin(t), x = C[0] + r * c, y = C[1] - r * n;
  s.place(p, x, y);
  set(V, x, y, x - 70 * n, y - 70 * c);
  set(A, x, y, x - 55 * c, y + 55 * n);
  s.place(lv, x - 86 * n, y - 86 * c);
  s.place(la, x - 45 * c + 16 * n, y + 45 * n + 16 * c);
});` },
];

// ============================ ฟิสิกส์: คลื่น แสง สนาม ============================
export const PHYS_WAVE = [
  { fn: 'คลื่นเคลื่อนที่ + ความยาวคลื่น', kw: 'คลื่น wave ความยาวคลื่น แอมพลิจูด ไซน์',
    desc: 'คลื่นเคลื่อนไปทางขวา แต่จุดบนเส้น (อนุภาค) ขยับแค่ขึ้น-ลง',
    code: R`const A = 60, lam = 180, speed = 70;
s.line(30, 180, 610, 180, { stroke: s.color.muted, width: 1 });
const w = s.path('', { stroke: s.color.accent, width: 3 });
const p = s.circle(0, 0, 8, { fill: s.color.sun });
const y = (x, t) => 180 - A * Math.sin(2 * Math.PI * (x - speed * t) / lam);
s.loop(t => {
  let d = '';
  for (let x = 30; x <= 610; x += 5) d += (d ? 'L' : 'M') + x + ',' + y(x, t).toFixed(1);
  w.setAttribute('d', d);
  s.place(p, 320, y(320, t));
});
await s.wait(1);
const br = s.brace(140, 260, 140 + lam, 260, { label: '\\lambda' });
await s.draw(br, 0.8);
await s.write(s.tex(480, 310, 'v = f\\lambda', { size: 28, color: s.color.good, w: 200 }));` },
  { fn: 'การรวมคลื่น → คลื่นนิ่ง', kw: 'คลื่นนิ่ง ซ้อนทับ superposition standing wave บัพ ปฏิบัพ',
    desc: 'คลื่นไปทางขวา + คลื่นไปทางซ้าย = คลื่นนิ่ง มีจุดที่ไม่ขยับเลย (บัพ)',
    code: R`const mk = (c, width) => s.path('', { stroke: c, width });
const w1 = mk(s.color.accent, 2), w2 = mk(s.color.warn, 2), sum = mk(s.color.sun, 3.5);
const k = 2 * Math.PI / 200, rows = [70, 150, 270];
s.text(40, 25, 'ไปทางขวา →', { size: 14, anchor: 'start', color: s.color.accent });
s.text(40, 112, '← ไปทางซ้าย', { size: 14, anchor: 'start', color: s.color.warn });
s.text(40, 205, 'รวมกัน', { size: 14, anchor: 'start', color: s.color.sun });
const f = [(x, t) => 22 * Math.sin(k * x - 2 * t), (x, t) => 22 * Math.sin(k * x + 2 * t)];
s.loop(t => {
  const d = ['', '', ''];
  for (let x = 0; x <= 560; x += 5) {
    const a = f[0](x, t), b = f[1](x, t);
    [a, b, a + b].forEach((h, i) => { d[i] += (x ? 'L' : 'M') + (40 + x) + ',' + (rows[i] - h).toFixed(1); });
  }
  [w1, w2, sum].forEach((w, i) => w.setAttribute('d', d[i]));
});
await s.wait(2);
const nodes = [0, 100, 200, 300, 400, 500].map(x => s.dot(40 + x, 270, { r: 5, fill: s.color.good }));
await s.stagger(nodes, n => s.grow(n), 0.12);
await s.write(s.text(320, 340, 'จุดเขียว = บัพ (ไม่ขยับ)', { size: 16, color: s.color.good }));` },
  { fn: 'ปรากฏการณ์ดอปเพลอร์ (Doppler)', kw: 'doppler ดอปเปลอร์ ดอปเพลอร์ redshift blueshift เลื่อนแดง เลื่อนน้ำเงิน แสง เสียง',
    desc: 'แหล่งกำเนิดวิ่งไปทางขวา คลื่นด้านหน้าถี่ (เลื่อนน้ำเงิน) ด้านหลังห่าง (เลื่อนแดง)',
    code: R`const v = 42, c = 85, every = 0.5;                        // ความเร็วแหล่งกำเนิด ความเร็วคลื่น เวลาระหว่างลูกคลื่น
const rings = Array.from({ length: 12 }, () => s.circle(0, 0, 1, { fill: 'none', stroke: s.color.accent, width: 2 }));
const src = s.star(0, 0, 10);
s.text(90, 330, 'เลื่อนแดง (λ ยาว)', { size: 15, color: s.color.warn });
s.text(550, 330, 'เลื่อนน้ำเงิน (λ สั้น)', { size: 15, color: s.color.accent });
const X = t => 130 + (v * t) % 380;
s.loop(t0 => {
  const t = t0 % (380 / v);
  s.place(src, X(t), 170);
  rings.forEach((r, i) => {
    const born = (Math.floor(t / every) - i) * every, age = t - born, R = born >= 0 ? c * age : 0;
    r.setAttribute('cx', X(Math.max(0, born))); r.setAttribute('cy', 170);
    r.setAttribute('r', R); r.setAttribute('opacity', born >= 0 ? Math.max(0, 1 - age / 5) : 0);
  });
});` },
  { fn: 'การหักเหของแสง (กฎของสเนลล์)', kw: 'หักเห แสง สเนลล์ snell เลนส์ มุมตกกระทบ',
    desc: 'มุมหักเหคำนวณจากสูตรจริง ลองเปลี่ยน i หรือ n2',
    code: R`const i = 50, n1 = 1, n2 = 1.5;                            // มุมตกกระทบ และดัชนีหักเห
const r = Math.asin(n1 / n2 * Math.sin(i * Math.PI / 180)) * 180 / Math.PI;
const O = [320, 180], at = (deg, L) => [O[0] + L * Math.cos(deg * Math.PI / 180), O[1] - L * Math.sin(deg * Math.PI / 180)];
s.rect(0, 180, 640, 180, { fill: 'rgba(124,196,255,0.14)', stroke: 'none', rx: 0 });
s.line(0, 180, 640, 180, { stroke: s.color.accent });
s.line(320, 30, 320, 330, { stroke: s.color.muted, dash: '5 5' });
s.text(60, 155, 'อากาศ', { size: 15 }); s.text(60, 205, 'แก้ว', { size: 15 });
const a = s.line(...at(90 + i, 200), ...O, { stroke: s.color.sun, width: 3 });
const b = s.arrow(...O, ...at(270 + r, 170), { stroke: s.color.sun, width: 3 });
s.hide(b);
await s.draw(a, 1);
s.show(b);
await s.draw(b, 1);
await s.fadeIn(s.angle(...O, 90, 90 + i, { r: 50, label: 'i' }));
await s.fadeIn(s.angle(...O, 270, 270 + r, { r: 50, label: 'r' }));
await s.write(s.tex(490, 80, 'n_1\\sin i = n_2\\sin r', { size: 24, w: 280 }));
await s.write(s.text(490, 125, 'r = ' + r.toFixed(1) + '°', { size: 20, color: s.color.good }));
while (true) { await s.passFlash(a, { dur: 0.8 }); await s.passFlash(b, { dur: 0.8 }); await s.wait(0.6); }` },
  { fn: 'สนามเวกเตอร์ 2 มิติ: ax.field(ฟังก์ชัน)', kw: 'สนามเวกเตอร์ สนามไฟฟ้า ประจุ vector field ax.field',
    desc: '<code>ax.field((x, y) => [u, v])</code> วาดลูกศรทุกจุดของกราฟ · ตัวอย่างนี้คือสนามไฟฟ้าของประจุบวก–ลบ',
    code: R`const ax = s.coords({ x: [-4, 4, 1], y: [-2, 2, 1], box: [40, 30, 560, 290] });
const q = [[-1.5, 0.2, 1], [1.5, 0.2, -1]];                  // [x, y, ประจุ]
const E = (x, y) => {
  let u = 0, v = 0;
  for (const [a, b, c] of q) { const dx = x - a, dy = y - b, r3 = Math.hypot(dx, dy) ** 3 + 0.05; u += c * dx / r3; v += c * dy / r3; }
  return [u, v];
};
const F = ax.field(E, { step: [0.5, 0.5] });
const plus = s.circle(...ax.toPx(-1.5, 0.2), 14, { fill: s.color.warn }), minus = s.circle(...ax.toPx(1.5, 0.2), 14, { fill: s.color.accent });
s.text(...ax.toPx(-1.5, 0.2), '+', { size: 22, color: '#000' }); s.text(...ax.toPx(1.5, 0.2), '−', { size: 22, color: '#000' });
await s.stagger(F, el => s.fadeIn(el, 0.4), 0.008);
// ประจุทดสอบถูกพาไปตามสนาม
const p = s.circle(0, 0, 6, { fill: s.color.sun });
while (true) {
  let x = -1.4, y = 0.6;
  await s.tween(4, () => { const [u, v] = E(x, y), m = Math.hypot(u, v); if (Math.hypot(x - 1.5, y - 0.2) > 0.2) { x += u / m * 0.02; y += v / m * 0.02; } s.place(p, ...ax.toPx(x, y)); }, s.ease.linear);
}` },
  { fn: 'ดาวเคราะห์ผ่านหน้าดาวฤกษ์ → กราฟแสง', kw: 'transit exoplanet ดาวเคราะห์นอกระบบ กราฟแสง light curve ความสว่าง',
    desc: 'ความสว่างลดตามพื้นที่ที่ดาวเคราะห์บังจริง วาดกราฟไปพร้อมกัน',
    code: R`const R = 60, r = 14, C = [320, 95];
s.circle(...C, R, { fill: s.color.sun });
const pl = s.circle(0, 0, r, { fill: '#0b0f20', stroke: s.color.muted, width: 1 });
const ax = s.coords({ x: [-2, 2, 1], y: [0.92, 1.01, 0.02], box: [90, 205, 460, 115], xLabel: 'เวลา', yLabel: 'ความสว่าง' });
const g = s.path('', { stroke: s.color.sun, width: 3 });
// พื้นที่ซ้อนกันของวงกลม 2 วงที่ห่างกัน d
const over = d => {
  if (d >= R + r) return 0;
  if (d <= R - r) return Math.PI * r * r;
  const a = Math.acos((d * d + r * r - R * R) / (2 * d * r)), b = Math.acos((d * d + R * R - r * r) / (2 * d * R));
  return r * r * (a - Math.sin(2 * a) / 2) + R * R * (b - Math.sin(2 * b) / 2);
};
const flux = t => 1 - over(Math.abs(t) * 70) / (Math.PI * R * R);
while (true) {
  await s.tween(6, p => {
    const t = -2 + 4 * p;
    s.place(pl, C[0] + t * 70, C[1]);
    let d = '';
    for (let u = -2; u <= t + 1e-9; u += 0.02) d += (d ? 'L' : 'M') + ax.toPx(u, flux(u)).map(n => n.toFixed(1)).join(',');
    g.setAttribute('d', d);
  }, s.ease.linear);
  await s.wait(1);
}` },
];

// ============================ 3 มิติ: กล้อง ============================
export const THREE_CAM = [
  { fn: 'await v.camera({ yaw, pitch, roll, scale, at }, วินาที)', kw: 'แพลนกล้อง 3 มิติ ซูม หมุน เล็ง smooth นุ่ม move_camera',
    desc: 'แพลนกล้อง 3 มิติแบบนุ่ม — หมุน ซูม และย้ายจุดที่เล็ง<b>พร้อมกันในคำสั่งเดียว</b> (ใส่เฉพาะค่าที่อยากเปลี่ยน)',
    params: [['yaw, pitch', 'มุมหมุนซ้าย-ขวา / ก้มมอง (องศา)'], ['scale', 'ซูม: 1 หน่วยกี่พิกเซล (มาก = ใกล้)'], ['at', 'จุดที่เล็ง [x, y, z] หรือวัตถุ เช่น ลูกโลก (กล้องจะตามวัตถุต่อให้)'], ['roll', 'เอียงจอ (องศา)']],
    code: R`const v = s.view3d({ scale: 70, yaw: -30, pitch: 25 });
v.circle([0, 0, 0], [0, 0, 1], 2.5, { stroke: s.color.line });
const sun = v.ball([0, 0, 0], 0.5, { color: s.color.sun, glow: 2 });
const planet = v.ball([2.5, 0, 0], 0.2, { color: s.color.accent });
await s.wait(0.5);
await v.camera({ at: planet, scale: 320, yaw: 20, pitch: 10 }, 2.5);   // แพลน+ซูมเข้าหาดาวเคราะห์
await s.wait(0.5);
await v.camera({ yaw: 120 }, 2);                                        // วนดูรอบๆ
await v.camera({ at: sun, scale: 70, yaw: -30, pitch: 60 }, 2.5);       // ถอยออกมามองจากด้านบน` },
  { fn: 'v.follow(วัตถุ)', kw: 'กล้องตาม ติดตาม 3 มิติ',
    desc: 'กล้องตามวัตถุที่เคลื่อนที่ตลอด · หยุดตาม: v.follow(null)',
    code: R`s.stars();
const v = s.view3d({ scale: 90, pitch: 30 });
v.ball([0, 0, 0], 0.35, { color: s.color.sun, glow: 2 });
v.circle([0, 0, 0], [0, 0, 1], 2, { solid: true });
const p = v.ball([2, 0, 0], 0.14, { color: s.color.accent });
s.loop(t => { p.at = s.sph(2, t * 40, 0); v.render(); });
await s.wait(1.5);
await v.camera({ at: p, scale: 260 }, 2);      // camera ที่เล็งวัตถุ = ตามให้เองเลย
await s.wait(3);
v.follow(null);                                  // หยุดตาม ปล่อยให้ดาวลอยผ่านไป
await s.wait(1);
await v.camera({ at: [0, 0, 0], scale: 90 }, 2);` },
  { fn: 's.view3d({ persp: 5 })', kw: 'เพอร์สเปกทีฟ ระยะใกล้ไกล perspective ความลึก',
    desc: 'มุมมองแบบตาเห็นจริง: ใกล้ดูใหญ่ ไกลดูเล็ก (ค่าน้อย = บิดมาก, 0 = ปิด) · ใช้แล้วรู้สึกถึงความลึกมากขึ้น',
    code: R`const v = s.view3d({ scale: 110, yaw: 0, pitch: 12, persp: 4 });
for (let i = -3; i <= 3; i++) for (const x of [-1.2, 1.2]) v.ball([x, i, 0], 0.16, { color: i % 2 ? s.color.accent : s.color.sun });
await s.wait(0.6);
await v.camera({ yaw: 90 }, 3);
await v.camera({ persp: 0 }, 1.5);              // เทียบกับแบบไม่มีระยะ
await v.camera({ persp: 4, yaw: 0 }, 2);` },
];

// ============================ 3 มิติ: วัตถุและพื้นผิว ============================
export const THREE_OBJ = [
  { fn: 'v.ball(p, r, { color, glow })', kw: 'ลูกบอล ทรงกลมทึบ ดาวเคราะห์ แสงเงา ดวงอาทิตย์',
    desc: 'ลูกทรงกลมทึบมีแสงเงา · <b>บังกันหน้า-หลังถูกต้องเอง</b> · glow = รัศมีแสงเรือง (กี่เท่า)',
    code: R`const v = s.view3d({ scale: 90, pitch: 15 });
v.ball([0, 0, 0], 0.6, { color: s.color.sun, glow: 2 });
const p = v.ball([1.8, 0, 0], 0.22, { color: s.color.accent });
v.trace(p, { color: s.color.line });
s.loop(t => { p.at = s.sph(1.8, t * 60, 0); v.render(); });   // ลอดหลังดวงอาทิตย์ได้` },
  { fn: 'v.globe(r, { at, tilt, light, axis })', kw: 'ลูกโลก โลก ทวีป หมุนรอบตัวเอง กลางวัน กลางคืน แกนเอียง ละติจูด',
    desc: 'ลูกโลกมีทวีป เส้นละติจูด-ลองจิจูด และด้านกลางคืน · <code>g.spin(องศาต่อวินาที)</code> หมุนรอบตัวเอง · <code>g.pos(ลองจิจูด, ละติจูด)</code> = จุดบนผิวโลก (หมุนตามโลก)',
    params: [['tilt', 'แกนเอียงกี่องศา (โลก = 23.5)'], ['light', 'ตำแหน่งดวงอาทิตย์ [x, y, z] หรือวัตถุ → เกิดด้านกลางคืน'], ['axis', 'true = แสดงแกนหมุน'], ['rot', 'เริ่มหมุนไปแล้วกี่องศา']],
    code: R`s.stars();
const v = s.view3d({ scale: 125, yaw: -90, pitch: 10 });
const earth = v.globe(1, { tilt: 23.5, light: [5, -3, 0], axis: true, rot: -100 });
const th = v.point(earth.pos(100.5, 13.7), { r: 5, fill: s.color.warn });
const lb = v.text(() => earth.pos(100.5, 13.7), 'กรุงเทพฯ', { size: 15, dy: 18, color: s.color.sun });
await s.wait(1);
earth.spin(25);
s.loop(() => {                                       // จุดติดไปกับผิวโลก · อยู่ด้านหลัง = ซ่อน
  th.at = earth.pos(100.5, 13.7);
  const front = v.project(th.at)[2] > 0 ? 'visible' : 'hidden';
  th.setAttribute('visibility', front); lb.setAttribute('visibility', front);
  v.render();
});` },
  { fn: 'v.curve(u => [x, y, z], จาก, ถึง)', kw: 'เส้นโค้ง 3 มิติ เกลียว พาราเมตริก helix',
    desc: 'เส้นโค้งจากสูตร · เขียน <code>(u, t) =></code> = ขยับตามเวลาเอง',
    code: R`const v = s.view3d({ scale: 100, pitch: 15 });
v.axes(1.4);
const h = v.curve(u => [Math.cos(u), Math.sin(u), u / 8 - 0.8], 0, 4 * Math.PI, { stroke: s.color.sun });
await s.draw(h, 2.5);
v.curve((u, t) => [0.5 * Math.cos(u + 2 * t), 0.5 * Math.sin(u + 2 * t), u / 8 - 0.8], 0, 4 * Math.PI, { stroke: s.color.purple });
v.spin(15);` },
  { fn: 'v.surface((x, y) => z, { x, y, colors })', kw: 'พื้นผิว กราฟ 3 มิติ surface mesh z=f(x,y)',
    desc: 'กราฟพื้นผิว z = f(x, y) ไล่สีตามความสูง · <code>(x, y, t) =></code> = เคลื่อนที่เอง',
    params: [['x, y', 'ช่วง เช่น [-1.5, 1.5]'], ['n', 'ความละเอียด (22) — มากไปจะช้า'], ['colors', 'ไล่สีจากต่ำไปสูง']],
    code: R`const v = s.view3d({ scale: 110, yaw: -30, pitch: 30 });
v.surface((x, y) => (x * x - y * y) / 3, { colors: [s.color.purple, s.color.accent, s.color.sun] });
v.axes(1.8);
await v.camera({ yaw: 60 }, 4);
await v.camera({ pitch: 70 }, 2);` },
  { fn: 'v.param((a, b) => [x, y, z], { u, v })', kw: 'พื้นผิวพาราเมตริก โดนัท ทอรัส torus ทรงกระบอก กรวย',
    desc: 'พื้นผิวอิสระจากมุม/ค่า 2 ตัว เช่น โดนัท ทรงกระบอก กรวย · u, v = ช่วงของ a และ b',
    code: R`const v = s.view3d({ scale: 120, pitch: 35 });
const R = 1, r = 0.4, T = 2 * Math.PI;
v.param((a, b) => [(R + r * Math.cos(b)) * Math.cos(a), (R + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b)],
  { u: [0, T], v: [0, T], n: 36, m: 16, colors: [s.color.warn, s.color.sun] });
v.spin(25);` },
  { fn: 'v.trace(วัตถุ, { color, max })', kw: 'รอยทาง เส้นทาง 3 มิติ',
    desc: 'ทิ้งรอยทางในอวกาศตามวัตถุที่เคลื่อนที่',
    code: R`const v = s.view3d({ scale: 95, pitch: 25 });
v.ball([0, 0, 0], 0.3, { glow: 2 });
const p = v.ball([1.5, 0, 0], 0.1, { color: s.color.accent });
v.trace(p, { color: s.color.purple, max: 700 });
s.loop(t => { p.at = s.sph(1.5, t * 80, 35 * Math.sin(t * 1.1)); v.render(); });
v.spin(6);` },
];

// ============================ 3 มิติ: ลูกเล่นเต็มฉาก ============================
export const THREE_FX = [
  { fn: 'สนามเวกเตอร์ 3 มิติ: v.field + v.flow', kw: 'สนามเวกเตอร์ vector field กระแสวน อนุภาค v.field v.flow',
    desc: '<code>v.field(p => [vx, vy, vz])</code> = ลูกศรทุกจุด · <code>v.flow(สูตรเดียวกัน)</code> = อนุภาคไหลไปตามสนาม',
    code: R`const v = s.view3d({ scale: 105, yaw: -30, pitch: 35 });
const F = ([x, y, z]) => [-y - 0.25 * x, x - 0.25 * y, 0.25];            // กระแสวน + ลอยขึ้น
const f = v.field(F, { x: [-1.5, 1.5, 0.6], y: [-1.5, 1.5, 0.6], z: [-0.6, 0.6, 0.6] });
await s.fadeIn(f, 1);
v.flow(F, { z: [-0.8, 0.2], n: 60 });
v.spin(8);` },
  { fn: 'สนามแม่เหล็กโลก', kw: 'สนามแม่เหล็ก dipole ไดโพล ขั้วแม่เหล็ก เส้นแรงแม่เหล็ก magnetosphere',
    desc: 'เส้นแรงแม่เหล็กของขั้วคู่ (r = L sin²θ) รอบลูกโลก พร้อมลูกศรทิศของสนาม',
    code: R`s.stars();
const v = s.view3d({ scale: 80, yaw: -60, pitch: 12 });
const lines = [];
for (const L of [1.4, 2.3]) for (let a = 0; a < 360; a += 45) {
  const c = a * Math.PI / 180, t0 = Math.asin(Math.sqrt(0.6 / L));
  lines.push(v.curve(t => { const r = L * Math.sin(t) ** 2; return [r * Math.sin(t) * Math.cos(c), r * Math.sin(t) * Math.sin(c), r * Math.cos(t)]; },
    t0, Math.PI - t0, { stroke: L > 2 ? s.color.purple : s.color.accent, width: 1.6, n: 60 }));
}
v.globe(0.6, { light: [5, -3, 1] }).spin(20);
await s.stagger(lines, l => s.draw(l, 0.8), 0.06);
const B = ([x, y, z]) => { const r = Math.hypot(x, y, z), k = -3 * z / r ** 5; return r < 0.7 ? [0, 0, 0] : [k * x, k * y, k * z + 1 / r ** 3]; };
await s.fadeIn(v.field(B, { x: [-2.4, 2.4, 0.6], y: [0, 0, 1], z: [-1.8, 1.8, 0.6], len: 0.35 }));
v.spin(10);` },
  { fn: 'คลื่นน้ำ 3 มิติ: v.surface((x, y, t) => ...)', kw: 'คลื่น คลื่นน้ำ ระลอก แทรกสอด interference ripple',
    desc: 'ใส่ t ในสูตร = พื้นผิวขยับเอง · ตัวอย่าง: คลื่นจาก 2 แหล่งแทรกสอดกัน',
    code: R`const v = s.view3d({ scale: 105, yaw: -35, pitch: 35 });
const src = [[-0.8, 0], [0.8, 0]];
const wave = (x, y, t) => src.reduce((z, [a, b]) => { const r = Math.hypot(x - a, y - b); return z + 0.13 * Math.sin(9 * r - 4 * t) / (1 + r); }, 0);
v.surface(wave, { x: [-1.8, 1.8], y: [-1.6, 1.6], n: 32, colors: ['#123a7a', s.color.accent, '#ffffff'], range: [-0.2, 0.2] });
await s.wait(2);
await v.camera({ pitch: 75, yaw: 0 }, 3);        // มองจากด้านบน เห็นแนวแทรกสอด
await s.wait(1.5);
await v.camera({ pitch: 18, yaw: 40 }, 3);` },
  { fn: 'คลื่นแม่เหล็กไฟฟ้า (E ⟂ B)', kw: 'คลื่นแม่เหล็กไฟฟ้า แสง electromagnetic wave สนามไฟฟ้า สนามแม่เหล็ก',
    desc: 'สนามไฟฟ้า (แดง) กับสนามแม่เหล็ก (ฟ้า) ตั้งฉากกัน และวิ่งไปทางเดียวกัน',
    code: R`const v = s.view3d({ scale: 100, yaw: -25, pitch: 20 });
const f = (x, t) => 0.75 * Math.sin(3.2 * x - 2.5 * t);
v.arrow([-2.6, 0, 0], [2.7, 0, 0], { stroke: s.color.muted });
const bars = Array.from({ length: 25 }, (_, i) => {
  const x = -2.4 + i * 0.2;
  return [x, v.line([x, 0, 0], [x, 0, 0], { stroke: s.color.warn, opacity: 0.6 }), v.line([x, 0, 0], [x, 0, 0], { stroke: s.color.accent, opacity: 0.6 })];
});
v.curve((x, t) => [x, 0, f(x, t)], -2.4, 2.4, { stroke: s.color.warn });
v.curve((x, t) => [x, f(x, t), 0], -2.4, 2.4, { stroke: s.color.accent });
s.loop(t => {
  for (const [x, e, b] of bars) { e.at = [[x, 0, 0], [x, 0, f(x, t)]]; b.at = [[x, 0, 0], [x, f(x, t), 0]]; }
  v.render();
});
v.text([2.95, 0, 0], 'ทิศแสง', { size: 14, color: s.color.muted });
s.tex(80, 50, '\\vec{E}', { size: 26, color: s.color.warn, w: 80 });
s.tex(130, 50, '\\vec{B}', { size: 26, color: s.color.accent, w: 80 });
await s.wait(2);
await v.camera({ yaw: -75, pitch: 12 }, 3);
await v.camera({ yaw: -25, pitch: 35 }, 3);` },
  { fn: 'โลกโคจรรอบดวงอาทิตย์ → ฤดูกาล', kw: 'โคจร โลก ฤดูกาล แกนเอียง ครีษมายัน เหมายัน วิษุวัต season',
    desc: 'แกนโลกเอียง 23.5° ชี้ทิศเดิมตลอด ด้านกลางคืนหันหนีดวงอาทิตย์เสมอ — เห็นว่าซีกโลกไหนได้แสงมาก',
    code: R`s.stars();
const v = s.view3d({ scale: 92, yaw: 0, pitch: 28 });
const sun = v.ball([0, 0, 0], 0.4, { color: s.color.sun, glow: 2.4 });
await s.draw(v.circle([0, 0, 0], [0, 0, 1], 2.4, { solid: true, opacity: 0.6 }), 1.5);
const earth = v.globe(0.42, { at: [2.4, 0, 0], tilt: 23.5, light: sun, axis: true });
[[180, 'มิ.ย. (เหนือ: ฤดูร้อน)'], [270, 'ก.ย.'], [0, 'ธ.ค. (เหนือ: ฤดูหนาว)'], [90, 'มี.ค.']].forEach(([a, n]) =>
  v.text(s.sph(2.4, a, 0), n, { size: 13, color: s.color.muted, dy: a === 90 ? -52 : 58 }));
s.loop(t => { earth.at = s.sph(2.4, t * 24, 0); earth.rot = t * 120; v.render(); });   // รอบละ 15 วินาที
await s.wait(8);
await v.camera({ at: earth, scale: 260 }, 3);             // ซูมตามโลกไปดูกลางวัน-กลางคืน
await s.wait(5);
await v.camera({ at: [0, 0, 0], scale: 92, pitch: 70 }, 3);` },
  { fn: 'หลุมดำ: v.blackhole({ r, inner, outer })', kw: 'หลุมดำ black hole จานพอกพูนมวล accretion disk interstellar เลนส์ความโน้มถ่วง',
    desc: 'จานพอกพูนมวลด้านหลังถูกแรงโน้มถ่วงดัดแสงให้โค้งข้ามเงาหลุมดำ (แบบในหนัง Interstellar) · ฝั่งที่หมุนเข้าหาเราสว่างกว่า · <i>เป็นแบบจำลองอย่างง่าย</i>',
    params: [['r', 'รัศมีชวาร์ซชิลด์ (0.2)'], ['inner, outer', 'ขอบใน/นอกของจาน กี่เท่าของ r'], ['speed', 'ความเร็วหมุนของจาน']],
    code: R`s.stars(120);
const v = s.view3d({ scale: 60, pitch: 8, yaw: 0 });
v.blackhole({ r: 0.2 });
await v.camera({ scale: 165 }, 3);            // เข้าใกล้
await s.wait(1.5);
await v.camera({ pitch: 65 }, 4);             // ลอยขึ้นไปมองจากด้านบน
await s.wait(1);
await v.camera({ pitch: 12, roll: 12 }, 4);   // กลับลงมา พร้อมเอียงกล้อง` },
  { fn: 'ความโค้งกาลอวกาศ (หลุมความโน้มถ่วง)', kw: 'กาลอวกาศ spacetime โค้ง ความโน้มถ่วง สัมพัทธภาพ ไอน์สไตน์',
    desc: 'ผืนผ้ากาลอวกาศยุบลงตามมวลที่เพิ่มขึ้น แล้วดาวเคราะห์กลิ้งวนตามความโค้ง',
    code: R`const v = s.view3d({ scale: 95, yaw: -30, pitch: 32, y: 150 });
const M = s.tracker(0);
const z = (x, y) => -M.value * 0.5 / Math.sqrt(x * x + y * y + 0.12);
v.surface((x, y, t) => z(x, y), { x: [-2, 2], y: [-2, 2], n: 28, range: [-1.2, 0], colors: [s.color.purple, s.color.line, s.color.accent], opacity: 0.85 });
const star = v.ball([0, 0, 0.3], 0.28, { glow: 2 });
s.always(() => { star.at = [0, 0, z(0, 0) + 0.3]; star.update3d(); });
await s.wait(0.5);
await M.to(0.8, 2.5);                          // มวลเพิ่ม → กาลอวกาศโค้งมากขึ้น
const p = v.ball([1.3, 0, 0], 0.09, { color: s.color.good });
s.loop(t => { const a = t * 1.6, r = 1.25; p.at = [r * Math.cos(a), r * Math.sin(a), z(r, 0) + 0.09]; p.update3d(); });
await v.camera({ yaw: 60, pitch: 22 }, 5);` },
  { fn: '4 มิติ: จุด → เส้น → ลูกบาศก์ → เทสเซอแรกต์', kw: '4 มิติ สี่มิติ tesseract hypercube เทสเซอแรกต์ ไฮเปอร์คิวบ์ มิติที่สี่',
    desc: '<code>T.extend(แกน)</code> ยืดออกทีละมิติ (0 = x, 1 = y, 2 = z, 3 = w) · <code>T.turn</code> หมุนในระนาบที่มีแกน w = ลูกบาศก์ในกับนอกสลับกัน',
    code: R`const v = s.view3d({ y: 165, scale: 98, yaw: -30, pitch: 20 });
const T = v.tesseract({ dims: 0 });
const lb = s.text(320, 338, '0 มิติ: จุด', { size: 20, color: s.color.sun });
const names = ['1 มิติ: เส้นตรง', '2 มิติ: สี่เหลี่ยม', '3 มิติ: ลูกบาศก์', '4 มิติ: เทสเซอแรกต์'];
await s.wait(0.8);
for (let k = 0; k < 4; k++) {
  lb.textContent = names[k];
  await T.extend(k, 1, 1.4);
  await s.wait(0.6);
}
lb.textContent = 'หมุนในระนาบ xw: ลูกใน ↔ ลูกนอก';
await T.turn({ xw: 180 }, 5);
lb.textContent = 'หมุนพร้อมกันหลายระนาบ';
T.spin({ xw: 35, yz: 20 });` },
  { fn: 'ผู้สังเกตบนโลก → ออกนอกโลก → ใจกลางระบบสุริยะ', kw: 'ผู้สังเกต ซูมออก โลก อวกาศ ระบบสุริยะ ดวงอาทิตย์ zoom out กล้อง มุมมอง',
    desc: 'เริ่มจากยืนบนพื้นโลกตอนกลางคืน ซูมออกจนเห็นทั้งโลก แล้วค่อยๆ หมุนกล้องมาชี้ดวงอาทิตย์ — ใช้แค่ <code>v.camera</code> ต่อกัน',
    code: R`s.stars(140);
const v = s.view3d({ scale: 30000, yaw: -90, pitch: -66 });       // ซูมลึก: พื้นโลกเต็มจอ
const D = { พุธ: [0.9, 0.05, '#b8b0a8', 4.1], ศุกร์: [1.4, 0.08, '#e8c88a', 1.6], อังคาร: [2.9, 0.06, '#e0714a', 0.53] };
const path = [...Object.values(D).map(d => d[0]), 2.1].map(r => v.circle([0, 0, 0], [0, 0, 1], r, { solid: true, width: 1.2 }));
path.forEach(o => s.hide(o));
const sun = v.ball([0, 0, 0], 0.4, { color: s.color.sun, glow: 2.4 });
const earth = v.globe(0.06, { at: [2.1, 0, 0], light: sun, rot: -100 });
// ผู้สังเกตที่ละติจูด 14° เหนือ ลองจิจูด 100° ตะวันออก
const foot = earth.pos(100, 14), head = earth.pos(100, 14, 0.03);
v.at = earth.pos(100, 14, 0.045);
const man = [v.line(foot, head, { stroke: s.color.warn, width: 5 }), v.point(head, { r: 8, fill: s.color.warn }), v.text(head, 'ผู้สังเกต', { dx: 60, size: 18, color: s.color.warn })];
const cap = s.text(320, 34, 'ยืนบนพื้นโลก มองท้องฟ้ากลางคืน', { size: 20 });
v.render();
await s.wait(2);

s.all(...man.map(m => s.fadeOut(m, 2)));
await v.camera({ at: earth, scale: 1900, pitch: 5, yaw: -20 }, 5);              // 1) ซูมออกจนเห็นทั้งโลก
cap.textContent = 'มองจากนอกโลก';
await s.wait(1.2);

const pl = Object.values(D).map(([r, b, c, w]) => [v.ball([r, 0, 0], b, { color: c }), r, w]);
let t0 = null;
s.loop(t => {                                                          // ดาวเคราะห์เริ่มโคจร
  t0 ??= t;
  pl.forEach(([b, r, w], i) => { b.at = s.sph(r, 70 + i * 100 + (t - t0) * 14 * w, 0); });
  earth.at = s.sph(2.1, (t - t0) * 14, 0); earth.rot = -100 + (t - t0) * 60;
  v.render();
});
path.forEach(o => s.fadeIn(o, 3));
cap.textContent = 'หมุนกล้องไปหาใจกลางระบบสุริยะ';
await v.camera({ at: sun, yaw: 60, pitch: 30, scale: 100 }, 7);     // 2) หมุนกล้องมาเล็งดวงอาทิตย์
cap.textContent = 'ระบบสุริยะชั้นใน';
v.spin(4);` },
];
