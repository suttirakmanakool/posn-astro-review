// 🎨 ตัวช่วยสร้างฉากภาพเคลื่อนไหวแบบไม่ต้องเขียนโค้ด
// เลือกคำสั่งทีละบรรทัด → ตัวช่วยเขียนโค้ดเป็นไฟล์ scenes/<ชื่อ>.js ให้
// ข้อมูลของตัวช่วยเก็บเป็นคอมเมนต์ "// @builder {...}" ในไฟล์ เพื่อเปิดกลับมาแก้ได้
import { api, isDev } from './data.js';
import { draftBar, draftKey, takeOpenDraft } from './drafts.js';
import { esc, tex, toast } from './util.js';
import { playScene, stopScene, sceneList } from './scenes.js';
import { highlight } from './highlight.js';

// ---------------------------------------------------------------- ตัวเลือก
const COLORS = {
  text: '⚪ ขาว', accent: '🔵 ฟ้า', sun: '🟡 เหลือง', good: '🟢 เขียว',
  warn: '🔴 แดง', purple: '🟣 ม่วง', muted: '⚫ เทา', line: '🔷 น้ำเงิน',
};
const APPEAR = { none: 'ขึ้นทันที', fadeIn: 'ค่อยๆ ปรากฏ', grow: 'ขยายขึ้นมา', draw: 'ลากเส้น', write: 'เขียนขึ้นมา' };
const GROUPS = { draw: '✏️ วาด', astro: '🌌 ดาราศาสตร์', graph: '📈 กราฟ', anim: '🎬 เคลื่อนไหว', time: '⏱ เวลา' };

// ---------------------------------------------------------------- ตัวช่วยเขียนโค้ด
const N = v => (Number.isFinite(+v) ? +v : 0);
const S = v => JSON.stringify(String(v ?? ''));
const col = k => `s.color.${k in COLORS ? k : 'text'}`;
const appearCode = (a, o, sec) => ({ fadeIn: `s.fadeIn(${o}, ${sec})`, grow: `s.grow(${o}, ${sec})`, draw: `s.draw(${o}, ${sec})`, write: `s.write(${o}, ${sec})` })[a] || null;

// ฟิลด์ที่ใช้บ่อย
const f = {
  name: d => ({ k: 'name', label: 'ตั้งชื่อ (ไว้เลือกตอนสั่งให้เคลื่อนไหว)', t: 'text', d, wide: true }),
  x: (d = 320, k = 'x', label = 'x (ซ้าย→ขวา)') => ({ k, label, t: 'num', d }),
  y: (d = 180, k = 'y', label = 'y (บน→ล่าง)') => ({ k, label, t: 'num', d }),
  color: (d = 'text') => ({ k: 'color', label: 'สี', t: 'color', d }),
  appear: (d = 'grow', only) => ({ k: 'appear', label: 'วิธีปรากฏ', t: 'sel', d, opts: only ? Object.fromEntries(only.map(o => [o, APPEAR[o]])) : APPEAR }),
  sec: (d = 0.8, label = 'ใช้เวลา (วินาที)') => ({ k: 'sec', label, t: 'num', d, step: 0.1 }),
  obj: (kinds, label = 'วัตถุ') => ({ k: 'obj', label, t: 'obj', kinds }),
};

// ---------------------------------------------------------------- รายการคำสั่ง
// kind = ชนิดของวัตถุที่สร้าง (ใช้เลือกในคำสั่งเคลื่อนไหว) · pt = ช่องตำแหน่งที่คลิกบนภาพแล้วใส่ให้
const CMDS = {
  stars: {
    group: 'astro', icon: '✨', label: 'ดาวพื้นหลัง',
    fields: [{ k: 'n', label: 'จำนวนดาว', t: 'num', d: 70 }],
    code: v => ({ setup: [`s.stars(${N(v.n)});`] }),
  },
  star: {
    group: 'astro', icon: '🌟', label: 'ดาวฤกษ์ (มีแสงเรือง)', kind: 'shape', pt: [['x', 'y']],
    fields: [f.name('ดาว'), f.x(), f.y(), { k: 'r', label: 'รัศมี', t: 'num', d: 14 }, f.color('sun'), f.appear('grow'), f.sec(0.6)],
    code: (v, o) => ({ setup: [`const ${o} = s.star(${N(v.x)}, ${N(v.y)}, ${N(v.r)}, { color: ${col(v.color)} });`], anim: appearCode(v.appear, o, N(v.sec)) }),
  },
  orbit: {
    group: 'astro', icon: '🪐', label: 'วงโคจรวงรี + ดาวเคราะห์', pt: [['x', 'y']],
    fields: [
      f.x(300, 'x', 'ศูนย์กลาง x'), f.y(180, 'y', 'ศูนย์กลาง y'),
      { k: 'a', label: 'กึ่งแกนเอก (พิกเซล)', t: 'num', d: 210 },
      { k: 'e', label: 'ความรี 0–0.9', t: 'num', d: 0.6, step: 0.05 },
      { k: 'label', label: 'ชื่อดาวกลาง', t: 'text', d: 'ดวงอาทิตย์' },
      { k: 'moving', label: 'ดาวเคราะห์โคจร', t: 'bool', d: true },
      { k: 'period', label: 'โคจรรอบละ (วินาที)', t: 'num', d: 6 },
      f.appear('draw', ['none', 'draw']), f.sec(1.4),
    ],
    code: (v, o) => {
      const e = Math.min(Math.max(N(v.e), 0), 0.95);
      const setup = [`const ${o} = s.orbit({ cx: ${N(v.x)}, cy: ${N(v.y)}, a: ${N(v.a)}, e: ${e}, label: ${S(v.label)} });`];
      const show = v.appear === 'draw';
      if (v.moving) {
        if (show) setup.push(`s.hide(${o}.ast);`);
        setup.push(`s.loop(t => ${o}.place(${o}.ast, t / ${N(v.period) || 6})); // โคจรตลอด`);
      } else setup.push(`${o}.ast.remove();`);
      const sec = N(v.sec);
      return { setup, anim: show ? `s.all(s.draw(${o}.path, ${sec}), s.grow(${o}.sun), s.fadeIn(${o}.glow, ${sec})${v.moving ? `, s.fadeIn(${o}.ast, ${sec})` : ''})` : null };
    },
  },
  circle: {
    group: 'draw', icon: '⚪', label: 'วงกลม', kind: 'shape', pt: [['x', 'y']],
    fields: [f.name('วงกลม'), f.x(), f.y(), { k: 'r', label: 'รัศมี', t: 'num', d: 20 }, f.color('accent'),
      { k: 'style', label: 'แบบ', t: 'sel', d: 'fill', opts: { fill: 'ทึบ', outline: 'เส้นขอบ' } }, f.appear('grow'), f.sec(0.6)],
    code: (v, o) => ({
      setup: [`const ${o} = s.circle(${N(v.x)}, ${N(v.y)}, ${N(v.r)}, ${v.style === 'outline' ? `{ fill: 'none', stroke: ${col(v.color)}, width: 2 }` : `{ fill: ${col(v.color)} }`});`],
      anim: appearCode(v.appear, o, N(v.sec)),
    }),
  },
  ellipse: {
    group: 'draw', icon: '⬭', label: 'วงรี', kind: 'shape', pt: [['x', 'y']],
    fields: [f.name('วงรี'), f.x(), f.y(), { k: 'rx', label: 'รัศมีแนวนอน', t: 'num', d: 150 }, { k: 'ry', label: 'รัศมีแนวตั้ง', t: 'num', d: 90 },
      f.color('line'), { k: 'dashed', label: 'เส้นประ', t: 'bool', d: false }, f.appear('draw'), f.sec(1.2)],
    code: (v, o) => ({
      setup: [`const ${o} = s.ellipse(${N(v.x)}, ${N(v.y)}, ${N(v.rx)}, ${N(v.ry)}, { stroke: ${col(v.color)}${v.dashed ? ", dash: '6 6'" : ''} });`],
      anim: appearCode(v.appear, o, N(v.sec)),
    }),
  },
  line: {
    group: 'draw', icon: '📏', label: 'เส้นตรง / ลูกศร', kind: 'shape', pt: [['x1', 'y1'], ['x2', 'y2']],
    fields: [f.name('เส้น'), f.x(160, 'x1', 'จุดเริ่ม x'), f.y(180, 'y1', 'จุดเริ่ม y'), f.x(480, 'x2', 'จุดปลาย x'), f.y(180, 'y2', 'จุดปลาย y'),
      f.color('text'), { k: 'w', label: 'ความหนา', t: 'num', d: 2 },
      { k: 'arrow', label: 'มีหัวลูกศร', t: 'bool', d: false }, { k: 'dashed', label: 'เส้นประ', t: 'bool', d: false }, f.appear('draw'), f.sec(0.8)],
    code: (v, o) => ({
      setup: [`const ${o} = s.${v.arrow ? 'arrow' : 'line'}(${N(v.x1)}, ${N(v.y1)}, ${N(v.x2)}, ${N(v.y2)}, { stroke: ${col(v.color)}, width: ${N(v.w) || 2}${v.dashed ? ", dash: '6 6'" : ''} });`],
      anim: appearCode(v.appear, o, N(v.sec)),
    }),
  },
  rect: {
    group: 'draw', icon: '▭', label: 'สี่เหลี่ยม', kind: 'shape', pt: [['x', 'y']],
    fields: [f.name('กรอบ'), f.x(220, 'x', 'มุมซ้ายบน x'), f.y(120, 'y', 'มุมซ้ายบน y'), { k: 'w', label: 'กว้าง', t: 'num', d: 200 }, { k: 'h', label: 'สูง', t: 'num', d: 120 },
      f.color('line'), f.appear('draw'), f.sec(0.8)],
    code: (v, o) => ({ setup: [`const ${o} = s.rect(${N(v.x)}, ${N(v.y)}, ${N(v.w)}, ${N(v.h)}, { stroke: ${col(v.color)} });`], anim: appearCode(v.appear, o, N(v.sec)) }),
  },
  text: {
    group: 'draw', icon: '🔤', label: 'ข้อความ', kind: 'text', pt: [['x', 'y']],
    fields: [{ k: 'text', label: 'ข้อความ', t: 'text', d: 'ข้อความ', wide: true }, f.name('ข้อความ'), f.x(320, 'x', 'กึ่งกลาง x'), f.y(300, 'y', 'กึ่งกลาง y'),
      { k: 'size', label: 'ขนาดตัวอักษร', t: 'num', d: 20 }, f.color('text'), f.appear('write'), f.sec(0.8)],
    code: (v, o) => ({ setup: [`const ${o} = s.text(${N(v.x)}, ${N(v.y)}, ${S(v.text)}, { size: ${N(v.size)}, color: ${col(v.color)} });`], anim: appearCode(v.appear, o, N(v.sec)) }),
  },
  tex: {
    group: 'draw', icon: '∑', label: 'สมการ (LaTeX)', kind: 'tex', pt: [['x', 'y']],
    fields: [{ k: 'latex', label: 'สมการ', t: 'tex', d: 'T^2 = a^3', wide: true }, f.name('สมการ'), f.x(320, 'x', 'กึ่งกลาง x'), f.y(60, 'y', 'กึ่งกลาง y'),
      { k: 'size', label: 'ขนาด', t: 'num', d: 28 }, f.color('text'), f.appear('write'), f.sec(0.8)],
    code: (v, o) => ({ setup: [`const ${o} = s.tex(${N(v.x)}, ${N(v.y)}, ${S(v.latex)}, { size: ${N(v.size)}, color: ${col(v.color)} });`], anim: appearCode(v.appear, o, N(v.sec)) }),
  },
  axes: {
    group: 'graph', icon: '📐', label: 'แกน x-y', kind: 'shape',
    fields: [f.name('แกน'), { k: 'xl', label: 'ชื่อแกน x', t: 'text', d: 'x' }, { k: 'yl', label: 'ชื่อแกน y', t: 'text', d: 'y' }, f.appear('fadeIn', ['none', 'fadeIn']), f.sec(0.6)],
    code: (v, o) => ({ setup: [`const ${o} = s.axes({ xLabel: ${S(v.xl)}, yLabel: ${S(v.yl)} });`], anim: appearCode(v.appear, o, N(v.sec)) }),
  },
  plot: {
    group: 'graph', icon: '〰️', label: 'กราฟฟังก์ชัน y = f(x)', kind: 'shape',
    fields: [{ k: 'expr', label: 'y = (ใช้ * คูณ, ^ ยกกำลัง, sin cos sqrt log10 exp PI)', t: 'text', d: 'x^2', wide: true, mono: true }, f.name('กราฟ'),
      { k: 'x0', label: 'x ต่ำสุด', t: 'num', d: 0 }, { k: 'x1', label: 'x สูงสุด', t: 'num', d: 3 },
      { k: 'y0', label: 'y ต่ำสุด', t: 'num', d: 0 }, { k: 'y1', label: 'y สูงสุด', t: 'num', d: 9 },
      f.color('accent'), f.appear('draw', ['none', 'draw', 'fadeIn']), f.sec(1.5)],
    code: (v, o) => {
      const expr = String(v.expr || '0').replace(/\^/g, '**').replace(/[;{}`]/g, '');
      return {
        setup: [`const ${o} = s.plot(x => { const { sin, cos, tan, sqrt, log, log10, exp, abs, pow, PI } = Math; return ${expr}; },`,
          `  { x: [${N(v.x0)}, ${N(v.x1)}], y: [${N(v.y0)}, ${N(v.y1)}], stroke: ${col(v.color)} });`],
        anim: appearCode(v.appear, o, N(v.sec)),
      };
    },
  },

  // ----- เคลื่อนไหววัตถุที่สร้างไว้แล้ว -----
  moveTo: {
    group: 'anim', icon: '➡️', label: 'เลื่อนไปที่', pt: [['x', 'y']],
    fields: [f.obj(['shape', 'text', 'tex']), f.x(480, 'x', 'ไปที่ x'), f.y(180, 'y', 'ไปที่ y'), f.sec(1)],
    code: (v, o, c) => ({ setup: [], anim: `s.moveTo(${c.ref(v.obj)}, ${N(v.x)}, ${N(v.y)}, ${N(v.sec)})` }),
  },
  revolve: {
    group: 'anim', icon: '🔄', label: 'โคจรเป็นวงกลมรอบจุด (วนตลอด)', pt: [['x', 'y']],
    fields: [f.obj(['shape', 'text', 'tex']), f.x(320, 'x', 'จุดศูนย์กลาง x'), f.y(180, 'y', 'จุดศูนย์กลาง y'),
      { k: 'r', label: 'รัศมี', t: 'num', d: 120 }, { k: 'period', label: 'รอบละ (วินาที)', t: 'num', d: 4 }],
    code: (v, o, c) => ({ setup: [`s.revolve(${c.ref(v.obj)}, ${N(v.x)}, ${N(v.y)}, ${N(v.r)}, ${N(v.period) || 4});`] }),
  },
  fadeOut: {
    group: 'anim', icon: '🌫️', label: 'จางหาย',
    fields: [f.obj(['shape', 'text', 'tex']), f.sec(0.5)],
    code: (v, o, c) => ({ setup: [], anim: `s.fadeOut(${c.ref(v.obj)}, ${N(v.sec)})` }),
  },
  fadeIn: {
    group: 'anim', icon: '🌤️', label: 'ปรากฏอีกครั้ง',
    fields: [f.obj(['shape', 'text', 'tex']), f.sec(0.6)],
    code: (v, o, c) => ({ setup: [], anim: `s.fadeIn(${c.ref(v.obj)}, ${N(v.sec)})` }),
  },
  recolor: {
    group: 'anim', icon: '🎨', label: 'เปลี่ยนสี',
    fields: [f.obj(['shape', 'text', 'tex']), f.color('warn'), f.sec(0.5)],
    code: (v, o, c) => ({ setup: [], anim: `s.recolor(${c.ref(v.obj)}, ${col(v.color)}, ${N(v.sec)})` }),
  },
  pulse: {
    group: 'anim', icon: '💓', label: 'กะพริบ (วนตลอด)',
    fields: [f.obj(['shape', 'text', 'tex']), { k: 'period', label: 'จังหวะละ (วินาที)', t: 'num', d: 1.2, step: 0.1 }],
    code: (v, o, c) => ({ setup: [`s.pulse(${c.ref(v.obj)}, ${N(v.period) || 1.2});`] }),
  },
  retex: {
    group: 'anim', icon: '🔁', label: 'เปลี่ยนสมการ',
    fields: [f.obj(['tex'], 'สมการ'), { k: 'latex', label: 'สมการใหม่', t: 'tex', d: 'T = 8\\ \\text{ปี}', wide: true }, f.sec(0.6)],
    code: (v, o, c) => ({ setup: [], anim: `s.retex(${c.ref(v.obj)}, ${S(v.latex)}, ${N(v.sec)})` }),
  },
  count: {
    group: 'anim', icon: '🔢', label: 'ตัวเลขวิ่ง',
    fields: [f.obj(['text'], 'ข้อความ'), { k: 'fmt', label: 'รูปแบบ ({v} = ตัวเลข)', t: 'text', d: 't = {v} ปี', wide: true },
      { k: 'from', label: 'จาก', t: 'num', d: 0 }, { k: 'to', label: 'ถึง', t: 'num', d: 8 },
      { k: 'dec', label: 'ทศนิยม (ตำแหน่ง)', t: 'num', d: 1 }, f.sec(1.5)],
    code: (v, o, c) => {
      const [pre, post = ''] = String(v.fmt || '{v}').split('{v}');
      return { setup: [], anim: `s.count(${c.ref(v.obj)}, ${N(v.from)}, ${N(v.to)}, ${N(v.sec)}, v => ${S(pre)} + v.toFixed(${Math.max(0, Math.min(6, N(v.dec)))}) + ${S(post)})` };
    },
  },
  wait: {
    group: 'time', icon: '⏸️', label: 'รอ',
    fields: [f.sec(1, 'รอ (วินาที)')],
    code: v => ({ setup: [], anim: `s.wait(${N(v.sec)})` }),
  },
};

// ---------------------------------------------------------------- สร้างโค้ดจากรายการคำสั่ง
export function generate(model) {
  const byId = Object.fromEntries(model.cmds.map(c => [c.id, c]));
  const ctx = { ref: id => (byId[id] && CMDS[byId[id].type]?.kind ? `o${id}` : null) };
  const out = [];
  let grp = null;
  const flush = () => {
    if (!grp) return;
    out.push(...grp.setup.map(l => '  ' + l));
    if (grp.anims.length === 1) out.push(`  await ${grp.anims[0]};`);
    else if (grp.anims.length > 1) out.push(`  await s.all(\n    ${grp.anims.join(',\n    ')},\n  );`);
    out.push('');
    grp = null;
  };
  model.cmds.forEach((c, i) => {
    const d = CMDS[c.type];
    if (!d) return;
    const needsObj = d.fields.some(x => x.t === 'obj');
    const r = needsObj && !ctx.ref(c.v.obj) ? { setup: ['// ⚠ ยังไม่ได้เลือกวัตถุ'] } : d.code(c.v, `o${c.id}`, ctx);
    if (!(c.together && grp)) { flush(); grp = { setup: [], anims: [] }; }
    const title = `${i + 1}. ${d.label}${c.v.name ? ': ' + c.v.name : ''}${c.together ? ' (พร้อมกับข้อก่อนหน้า)' : ''}`;
    grp.setup.push('// ' + title.replace(/[\r\n]+/g, ' '), ...(r.setup || []));
    if (r.anim) grp.anims.push(r.anim);
  });
  flush();
  const meta = JSON.stringify({ v: 1, desc: model.desc, cmds: model.cmds });
  return [
    '// 🎨 ไฟล์นี้สร้างจาก "ตัวช่วยสร้างฉาก" ในหน้าเว็บ (เฉลย → 🎨 ฉากภาพเคลื่อนไหว)',
    '// แก้ในหน้าเว็บสะดวกที่สุด — ถ้าแก้โค้ดตรงนี้เอง ครั้งหน้าที่บันทึกจากหน้าเว็บจะถูกเขียนทับ',
    `// @builder ${meta}`,
    `export const info = { desc: ${S(model.desc)} };`,
    '',
    "/** @param {import('../js/anim.js').Stage} s */",
    'export default async function (s) {',
    ...out,
    '}',
    '',
  ].join('\n');
}

export const isBuilderCode = text => /^\/\/ @builder /m.test(text);
const readModel = text => {
  const m = text.match(/^\/\/ @builder (.*)$/m);
  const meta = JSON.parse(m[1]);
  return { desc: meta.desc || '', cmds: meta.cmds || [] };
};

// ---------------------------------------------------------------- หน้ารายการฉาก
export function scenesPage(app) {
  app.innerHTML = '<p class="muted">กำลังโหลดฉาก...</p>';
  (async () => {
    const list = await sceneList();
    const texts = await Promise.all(list.map(sc => fetch(`scenes/${sc.name}.js`, { cache: 'no-store' }).then(r => r.text()).catch(() => '')));
    app.innerHTML = `
      <a href="#/solutions" class="back">← เฉลย</a>
      <div class="page-head"><h1>🎨 ฉากภาพเคลื่อนไหว</h1>
        <a href="#/scene/new" class="btn primary">＋ สร้างฉาก (ไม่ต้องเขียนโค้ด)</a></div>
      <p class="muted">🎨 = สร้างด้วยตัวช่วย · 🧩 = เขียนด้วยโค้ด · กดชื่อฉากเพื่อดูตัวอย่าง · กด 🧩 ทางขวาเพื่อแก้โค้ดในเว็บ (ไม่ต้องเปิด VS Code)</p>
      <div class="row-btns" style="margin-bottom:10px"><a href="#/code/new" class="btn">🧩 เขียนฉากใหม่ด้วยโค้ด</a></div>
      <div class="slides"><div class="stage"><svg id="sc-prev"></svg></div></div>
      <ul class="qlist" style="margin-top:14px">${list.map((sc, i) => {
        const b = isBuilderCode(texts[i]);
        return `<li>
          <button class="qbtn" data-play="${esc(sc.name)}"><span>${b ? '🎨' : '🧩'} <b>${esc(sc.name)}</b></span><small>${esc(sc.desc)}</small></button>
          ${b ? `<a class="btn edit" href="#/scene/${encodeURIComponent(sc.name)}" title="แก้ในตัวช่วย">✏️</a>` : ''}
          <a class="btn edit" href="#/code/scenes/${esc(sc.name)}.js" title="แก้โค้ดในเว็บ">🧩</a></li>`;
      }).join('')}</ul>`;
    const svg = app.querySelector('#sc-prev');
    app.querySelectorAll('[data-play]').forEach(b => b.onclick = () => playScene(b.dataset.play, svg));
    if (list[0]) playScene(list[0].name, svg);
  })();
  return () => stopScene();
}

// ---------------------------------------------------------------- หน้าตัวช่วยสร้างฉาก
export function builderPage(app, name) {
  let stop = () => {};
  const start = init => { stop(); stop = builderInner(app, name, init, start) || (() => {}); };
  const opened = takeOpenDraft('builder');
  start(opened ? { key: opened.key, ...opened.d.data } : null);
  return () => stop();
}

function builderInner(app, name, init, restart) {
  const isNew = !name;
  const dev = isDev();
  let model = { desc: '', cmds: [] };
  let bar;
  let savedCode = '', manualEdit = false, dirty = false, active = null, timer;
  const cleanups = [() => stopScene(), () => document.body.classList.remove('wide'), () => clearTimeout(timer)];
  const onBeforeUnload = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', onBeforeUnload);
  cleanups.push(() => window.removeEventListener('beforeunload', onBeforeUnload));

  (async () => {
    if (!isNew) {
      const text = await fetch(`scenes/${name}.js`, { cache: 'no-store' }).then(r => (r.ok ? r.text() : null)).catch(() => null);
      if (text == null) { app.innerHTML = `<h1>ไม่พบฉาก ${esc(name)}</h1><a href="#/scenes">← ฉากทั้งหมด</a>`; return; }
      if (!isBuilderCode(text)) {
        app.innerHTML = `<a href="#/scenes" class="back">← ฉากทั้งหมด</a><h1>🧩 ${esc(name)}</h1>
          <p class="card">ฉากนี้เขียนด้วยโค้ด ตัวช่วยจึงเปิดแก้ไม่ได้ — แก้โค้ดในเว็บได้เลย
          <br><br><a class="btn primary" href="#/code/scenes/${esc(name)}.js">🧩 แก้โค้ด scenes/${esc(name)}.js</a></p>`;
        return;
      }
      model = readModel(text);
      savedCode = text;
      manualEdit = generate(model) !== text;
    }
    if (init) {
      model = init.model; dirty = true;
    } else if (isNew) {
      // ฉากใหม่เริ่มด้วยดาวพื้นหลัง + สมการ 1 บรรทัดให้เห็นภาพ
      model.cmds.push(newCmd('stars'));
      model.cmds.push(newCmd('tex'));
    }
    render();
  })();

  function newCmd(type) {
    const d = CMDS[type];
    const id = Math.max(0, ...model.cmds.map(c => c.id)) + 1;
    const v = Object.fromEntries(d.fields.map(x => [x.k, x.d]));
    if ('name' in v) v.name = `${v.name} ${model.cmds.filter(c => c.type === type).length + 1}`;
    // คำสั่งเคลื่อนไหว: เลือกวัตถุล่าสุดที่เข้ากันให้ก่อน
    const objField = d.fields.find(x => x.t === 'obj');
    if (objField) v.obj = [...model.cmds].reverse().find(c => objField.kinds.includes(CMDS[c.type].kind))?.id ?? null;
    return { id, type, together: false, v };
  }

  function render() {
    document.body.classList.add('wide');
    const palette = Object.entries(GROUPS).map(([g, gl]) => `
      <div class="b-group"><span>${gl}</span>${Object.entries(CMDS).filter(([, d]) => d.group === g)
        .map(([t, d]) => `<button data-add="${t}">${d.icon} ${d.label}</button>`).join('')}</div>`).join('');
    app.innerHTML = `
      <a href="#/scenes" class="back">← ฉากทั้งหมด</a>
      <h1>🎨 ${isNew ? 'สร้างฉากใหม่' : 'แก้ฉาก ' + esc(name)} <small class="muted" style="font-size:1rem">ไม่ต้องเขียนโค้ด</small></h1>
      <div id="b-draft"></div>
      ${dev ? '' : '<p class="card draft-note">📱 ตอนนี้ไม่ได้ต่อกับคอม (ไม่ได้รัน server.js) — สร้างและลองเล่นได้ตามปกติ แต่<b>บันทึกลงไฟล์ไม่ได้</b> · กด <b>📝 บันทึกแบบร่าง</b> เก็บไว้ แล้วไปเปิดบนคอมเพื่อบันทึกลงไฟล์</p>'}
      ${manualEdit ? '<p class="card warn">⚠ ไฟล์นี้ถูกแก้โค้ดใน VS Code หลังสร้างจากตัวช่วย — ถ้ากดบันทึกที่นี่ ส่วนที่แก้เองจะหายไป</p>' : ''}
      <div class="card form two">
        <label>ชื่อฉาก <small>ภาษาอังกฤษ ไม่มีเว้นวรรค เช่น parallax</small>
          <input id="b-name" class="mono" ${isNew ? '' : 'disabled'} placeholder="เช่น lightCurve"></label>
        <label>คำอธิบาย <small>ขึ้นให้เลือกในหน้าเพิ่มโจทย์</small><input id="b-desc" placeholder="ฉากนี้แสดงอะไร"></label>
      </div>
      <div class="builder">
        <div class="b-stage">
          <div class="slides"><div class="stage b-wrap"><svg id="b-svg"></svg><svg id="b-grid" viewBox="0 0 640 360"></svg></div></div>
          <div class="b-bar">
            <span id="b-xy" class="mono">x –, y –</span>
            <label class="chk"><input type="checkbox" id="b-showgrid" checked> เส้นตาราง</label>
            <button id="b-play">▶ เล่นใหม่</button>
          </div>
          <p class="muted tip">💡 กดเลือกคำสั่งทางขวา แล้ว<b>คลิกบนภาพ</b>เพื่อใส่ตำแหน่ง · Shift+คลิก = จุดปลายของเส้น</p>
          <details class="b-code"><summary>📜 ดูโค้ดที่ตัวช่วยเขียนให้ (ไว้ศึกษา)</summary><pre id="b-code"></pre></details>
        </div>
        <div class="b-cmds">
          <div id="b-list"></div>
          <div class="b-add"><b>＋ เพิ่มคำสั่ง</b>${palette}</div>
        </div>
      </div>
      <div class="actions sticky">${dev ? '<button id="b-save" class="primary">💾 บันทึกฉาก</button>' : ''}
        <button id="b-draft-btn" class="${dev ? '' : 'primary'}">📝 บันทึกแบบร่าง</button>
        <span class="muted">บันทึกแล้วไปเลือกใช้ในหน้าแก้โจทย์ได้เลย</span></div>`;

    const $ = q => app.querySelector(q);
    if (!isNew) $('#b-name').value = name; else if (init?.name) $('#b-name').value = init.name;
    bar = draftBar($('#b-draft'), {
      key: init?.key || draftKey('builder', name), type: 'builder',
      onOpen: data => restart({ key: bar.key, ...data }),
    });
    if (init) bar.markLoaded();
    $('#b-draft-btn').onclick = () => {
      const nm = isNew ? $('#b-name').value.trim() : name;
      bar.save(name, nm || model.desc || 'ฉากใหม่', { name: nm, model: JSON.parse(JSON.stringify(model)) });
    };
    $('#b-desc').value = model.desc;
    $('#b-desc').oninput = e => { model.desc = e.target.value; changed(); };
    drawGrid();
    $('#b-showgrid').onchange = e => $('#b-grid').style.display = e.target.checked ? '' : 'none';
    $('#b-play').onclick = run;
    app.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
      const c = newCmd(b.dataset.add);
      model.cmds.push(c); active = c.id; changed(); renderList();
      app.querySelector(`.b-cmd[data-id="${c.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // คลิกบนภาพ = ใส่ตำแหน่ง
    const wrap = $('.b-wrap');
    const toXY = e => {
      const r = $('#b-svg').getBoundingClientRect();
      return [Math.round((e.clientX - r.left) / r.width * 640), Math.round((e.clientY - r.top) / r.height * 360)];
    };
    wrap.onmousemove = e => { const [x, y] = toXY(e); $('#b-xy').textContent = `x ${x}, y ${y}`; };
    wrap.onmouseleave = () => $('#b-xy').textContent = 'x –, y –';
    wrap.onclick = e => {
      const c = model.cmds.find(c => c.id === active), pt = c && CMDS[c.type].pt;
      if (!pt) { toast('เลือกคำสั่งที่มีตำแหน่งก่อน (เช่น วงกลม ข้อความ เลื่อนไปที่)', 'info'); return; }
      const [kx, ky] = e.shiftKey && pt[1] ? pt[1] : pt[0];
      [c.v[kx], c.v[ky]] = toXY(e);
      changed(); renderList();
    };

    if (dev) $('#b-save').onclick = save;
    renderList();
    run();
  }

  function drawGrid() {
    const g = app.querySelector('#b-grid');
    let h = '';
    for (let x = 40; x < 640; x += 40) h += `<line x1="${x}" y1="0" x2="${x}" y2="360" class="g${x % 80 ? '' : ' major'}"/>`;
    for (let y = 40; y < 360; y += 40) h += `<line x1="0" y1="${y}" x2="640" y2="${y}" class="g${y % 80 ? '' : ' major'}"/>`;
    for (let x = 80; x < 640; x += 80) h += `<text x="${x + 3}" y="12">${x}</text>`;
    for (let y = 80; y < 360; y += 80) h += `<text x="3" y="${y - 3}">${y}</text>`;
    g.innerHTML = h;
  }

  function fieldHTML(c, fd, i) {
    const v = c.v[fd.k], id = `f${c.id}-${fd.k}`;
    let input;
    if (fd.t === 'num') input = `<input id="${id}" type="number" step="${fd.step || 1}" value="${esc(v)}">`;
    else if (fd.t === 'bool') return `<label class="chk ${fd.wide ? 'wide' : ''}"><input id="${id}" type="checkbox" ${v ? 'checked' : ''}> ${fd.label}</label>`;
    else if (fd.t === 'color') input = `<select id="${id}">${Object.entries(COLORS).map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    else if (fd.t === 'sel') input = `<select id="${id}">${Object.entries(fd.opts).map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    else if (fd.t === 'obj') {
      const opts = model.cmds.slice(0, i).filter(o => fd.kinds.includes(CMDS[o.type].kind));
      input = `<select id="${id}"><option value="">— เลือก —</option>${opts.map(o =>
        `<option value="${o.id}" ${o.id === v ? 'selected' : ''}>${model.cmds.indexOf(o) + 1}. ${CMDS[o.type].icon} ${esc(o.v.name || CMDS[o.type].label)}</option>`).join('')}</select>`;
      if (!opts.length) input += '<small class="warn-text">ยังไม่มีวัตถุให้เลือก — เพิ่มคำสั่งวาดไว้ด้านบนก่อน</small>';
    } else input = `<input id="${id}" class="${fd.t === 'tex' || fd.mono ? 'mono' : ''}" value="${esc(v)}">`;
    const preview = fd.t === 'tex' ? `<div class="tex-prev">${tex(String(v || ''), false)}</div>` : '';
    return `<label class="${fd.wide ? 'wide' : ''}">${fd.label}${input}${preview}</label>`;
  }

  function renderList() {
    const list = app.querySelector('#b-list');
    if (!model.cmds.length) { list.innerHTML = '<p class="muted card">ยังไม่มีคำสั่ง — กดปุ่มด้านล่างเพื่อเพิ่ม</p>'; return; }
    list.innerHTML = model.cmds.map((c, i) => {
      const d = CMDS[c.type];
      return `<div class="b-cmd card ${c.id === active ? 'active' : ''}" data-id="${c.id}">
        <div class="b-head"><span class="b-num">${i + 1}</span><b>${d.icon} ${d.label}</b>
          ${c.v.name ? `<span class="muted">· ${esc(c.v.name)}</span>` : ''}
          ${d.pt ? '<span class="pin" title="คลิกบนภาพเพื่อใส่ตำแหน่งได้">📍</span>' : ''}
          <span class="b-btns"><button data-act="up" ${i === 0 ? 'disabled' : ''}>↑</button><button data-act="down" ${i === model.cmds.length - 1 ? 'disabled' : ''}>↓</button><button data-act="dup" title="ทำซ้ำ">⧉</button><button data-act="rm" title="ลบ">✕</button></span></div>
        <div class="b-fields">${d.fields.map(fd => fieldHTML(c, fd, i)).join('')}</div>
        ${i > 0 ? `<label class="chk together"><input type="checkbox" data-together ${c.together ? 'checked' : ''}> ▶▶ เล่นพร้อมกับคำสั่งก่อนหน้า</label>` : ''}
      </div>`;
    }).join('');

    list.querySelectorAll('.b-cmd').forEach(card => {
      const c = model.cmds.find(x => x.id === +card.dataset.id), d = CMDS[c.type];
      card.addEventListener('click', () => {
        if (active === c.id) return;
        active = c.id;
        list.querySelectorAll('.b-cmd').forEach(x => x.classList.toggle('active', x === card));
      });
      d.fields.forEach(fd => {
        const inp = card.querySelector(`#f${c.id}-${fd.k}`);
        if (!inp) return;
        const read = () => fd.t === 'bool' ? inp.checked : fd.t === 'num' ? +inp.value : fd.t === 'obj' ? (inp.value ? +inp.value : null) : inp.value;
        inp.addEventListener('input', () => {
          c.v[fd.k] = read(); changed();
          if (fd.t === 'tex') inp.nextElementSibling.innerHTML = tex(String(inp.value || ''), false);
        });
        if (fd.k === 'name') inp.addEventListener('change', renderList); // อัปเดตชื่อในตัวเลือกของคำสั่งอื่น
      });
      const tg = card.querySelector('[data-together]');
      if (tg) tg.onchange = () => { c.together = tg.checked; changed(); };
      card.querySelectorAll('[data-act]').forEach(b => b.onclick = e => {
        e.stopPropagation();
        const i = model.cmds.indexOf(c);
        if (b.dataset.act === 'rm') model.cmds.splice(i, 1);
        else if (b.dataset.act === 'dup') {
          const copy = { ...newCmd(c.type), v: { ...c.v }, together: c.together };
          if ('name' in copy.v) copy.v.name += ' (สำเนา)';
          model.cmds.splice(i + 1, 0, copy); active = copy.id;
        } else {
          const j = b.dataset.act === 'up' ? i - 1 : i + 1;
          [model.cmds[i], model.cmds[j]] = [model.cmds[j], model.cmds[i]];
        }
        changed(); renderList();
      });
    });
  }

  function changed() { dirty = true; clearTimeout(timer); timer = setTimeout(run, 400); }

  async function run() {
    const code = generate(model);
    const pre = app.querySelector('#b-code'), svg = app.querySelector('#b-svg');
    if (!svg) return;
    pre.innerHTML = highlight(code); pre.classList.add('hl');
    try {
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      const mod = await import(url);
      URL.revokeObjectURL(url);
      playScene(mod.default, svg);
    } catch (e) {
      playScene(() => { throw new Error('โค้ดผิด: ' + e.message); }, svg);
    }
  }

  async function save() {
    const nm = isNew ? app.querySelector('#b-name').value.trim() : name;
    if (!/^[A-Za-z][A-Za-z0-9_]{0,40}$/.test(nm)) { toast('ตั้งชื่อฉากเป็นภาษาอังกฤษ ไม่มีเว้นวรรค เช่น lightCurve', 'err'); return; }
    if (!model.desc.trim()) { toast('ใส่คำอธิบายสั้นๆ ก่อน (จะได้จำได้ว่าฉากนี้คืออะไร)', 'err'); return; }
    if (manualEdit && !confirm('ไฟล์นี้ถูกแก้โค้ดเองใน VS Code — บันทึกทับด้วยเวอร์ชันจากตัวช่วยไหม?')) return;
    const code = generate(model);
    try {
      await api(`scene-save?name=${encodeURIComponent(nm)}${isNew ? '&new=1' : ''}`, { method: 'POST', body: code });
      dirty = false; savedCode = code; manualEdit = false; bar.clear();
      toast(`บันทึกลง scenes/${nm}.js แล้ว ✓`);
      if (isNew) location.hash = '#/scene/' + nm;
    } catch (e) { toast(e.message, 'err'); }
  }

  return () => cleanups.forEach(fn => fn());
}
