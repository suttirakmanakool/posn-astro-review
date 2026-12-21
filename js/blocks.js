// 🧱 รายการบล็อกของ "ตัวช่วยสร้างฉาก" — หมวด · ช่องกรอก · โค้ดที่แต่ละบล็อกเขียนให้
// เพิ่มบล็อกใหม่: เพิ่ม 1 รายการใน CMDS ด้านล่าง (หน้าเว็บ ช่องค้นหา และการแปลงโค้ด↔บล็อก ใช้รายการนี้ทั้งหมด)

// ---------------------------------------------------------------- หมวด
// dim: '2d' | '3d' | undefined = ใช้ได้ทั้งสองโหมด
export const CATS = {
  shape: { icon: '🔷', label: 'รูปทรง', dim: '2d' },
  cam3: { icon: '🎥', label: 'ฉากและกล้อง 3 มิติ', dim: '3d' },
  obj3: { icon: '🧊', label: 'วัตถุ 3 มิติ', dim: '3d' },
  line3: { icon: '📏', label: 'จุด เส้น ป้าย 3 มิติ', dim: '3d' },
  surf3: { icon: '🌊', label: 'พื้นผิว สนาม คลื่น', dim: '3d' },
  move3: { icon: '🪐', label: 'เคลื่อนไหว 3 มิติ', dim: '3d' },
  text: { icon: '🔤', label: 'ข้อความ ตัวเลข' },
  eq: { icon: '➗', label: 'สมการ' },
  graph: { icon: '📈', label: 'กราฟ', dim: '2d' },
  phys: { icon: '🌌', label: 'ดาราศาสตร์ ฟิสิกส์', dim: '2d' },
  move: { icon: '🎬', label: 'เคลื่อนไหว', dim: '2d' },
  inout: { icon: '👁', label: 'ปรากฏ / หายไป' },
  emph: { icon: '✨', label: 'เน้นให้เห็น' },
  cam: { icon: '🔍', label: 'กล้อง 2 มิติ', dim: '2d' },
  film: { icon: '🎞', label: 'ติดฟิล์มหน้ากล้อง' },
  time: { icon: '⏱', label: 'เวลาและตัวแปร' },
  code: { icon: '🧩', label: 'โค้ดของฉันเอง' },
};

export const COLORS = {
  text: ['ขาว', '#e6e8f5'], accent: ['ฟ้า', '#7cc4ff'], sun: ['เหลือง', '#ffc65c'], good: ['เขียว', '#7be0a8'],
  warn: ['แดง', '#ff8a8a'], purple: ['ม่วง', '#c49bff'], muted: ['เทา', '#8e94b8'], line: ['น้ำเงิน', '#5a6bb0'],
};

// ---------------------------------------------------------------- ตัวช่วยเขียนโค้ด
const N = v => (Number.isFinite(+v) ? +v : 0);
const has = v => v !== '' && v != null && Number.isFinite(+v);
const S = v => JSON.stringify(String(v ?? '')).replace(/\u2028|\u2029/g, ' ');
const isHex = c => /^#[0-9a-f]{6}$/i.test(c || '');
export const col = k => (isHex(k) ? `'${k}'` : `s.color.${k in COLORS ? k : 'text'}`);
const P = a => `[${[0, 1, 2].map(i => N(a?.[i])).join(', ')}]`;
/** { a: 1, b: undefined } → ", { a: 1 }" (ข้ามค่าว่าง) */
const O = (o, pre = ', ') => {
  const e = Object.entries(o).filter(([, v]) => v != null && v !== false && v !== '');
  return e.length ? `${pre}{ ${e.map(([k, v]) => `${/^\w+$/.test(k) ? k : `'${k}'`}: ${v}`).join(', ')} }` : '';
};

// ---------------------------------------------------------------- สูตรที่ผู้ใช้พิมพ์ → JavaScript
const FN1 = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'sqrt', 'abs', 'exp', 'log10', 'sign', 'floor', 'ceil', 'round'];
const FN = { ...Object.fromEntries(FN1.map(f => [f, `Math.${f}`])), ln: 'Math.log', log: 'Math.log10', hypot: 'Math.hypot', min: 'Math.min', max: 'Math.max', atan2: 'Math.atan2', pow: 'Math.pow' };
const CONST = { pi: 'Math.PI', PI: 'Math.PI', π: 'Math.PI', e: 'Math.E' };
/**
 * แปลงสูตรแบบคณิตศาสตร์เป็นโค้ด: "2x^2 - sin(3x)" → "2 * x ** 2 - Math.sin(3 * x)"
 * คืน { js } หรือ { err }
 */
export function parseExpr(src, vars = ['x']) {
  const toks = String(src ?? '').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\*\*/g, '^').match(/\d+\.?\d*(?:e[+-]?\d+)?(?![A-Za-z])|\d+\.?\d*|\.\d+|[A-Za-zπ_]\w*|[^\s]/g) || [];
  let i = 0;
  const used = new Set();
  const peek = () => toks[i];
  const fail = m => { throw new Error(m); };
  const atom = () => {
    const t = toks[i++];
    if (t == null) fail('สูตรยังไม่จบ');
    if (/^[\d.]/.test(t)) return String(+t);
    if (t === '(') { const r = add(); if (toks[i++] !== ')') fail('วงเล็บไม่ครบคู่'); return `(${r})`; }
    if (t === '|') { const r = add(); if (toks[i++] !== '|') fail('เครื่องหมาย | ไม่ครบคู่'); return `Math.abs(${r})`; }
    if (vars.includes(t)) { used.add(t); return t; }
    if (FN[t] && peek() === '(') {
      i++; const a = [add()];
      while (peek() === ',') { i++; a.push(add()); }
      if (toks[i++] !== ')') fail('วงเล็บไม่ครบคู่');
      return `${FN[t]}(${a.join(', ')})`;
    }
    if (FN[t]) fail(`ใส่วงเล็บหลัง ${t} เช่น ${t}(${vars[0] || 'x'})`);
    if (CONST[t]) return CONST[t];
    // ตัวแปรเขียนติดกัน เช่น xy → x * y
    if (/^[a-z]+$/i.test(t) && [...t].every(c => vars.includes(c))) { [...t].forEach(c => used.add(c)); return `(${[...t].join(' * ')})`; }
    return fail(/\w/.test(t) ? `ไม่รู้จัก "${t}" (ใช้ได้: ${vars.join(', ') || 'ตัวเลข'}, pi, sin, cos, sqrt, ln, log ...)` : `เครื่องหมาย "${t}" อยู่ผิดที่`);
  };
  const pow = () => { const b = atom(); if (peek() !== '^') return b; i++; return `${b} ** ${unaryPow()}`; };
  const unaryPow = () => { if (peek() === '-') { i++; return `(-${wrapPow(unaryPow())})`; } if (peek() === '+') i++; return pow(); };
  const wrapPow = r => (r.includes('**') ? `(${r})` : r);
  const unary = () => { if (peek() === '-') { i++; return `-${wrapPow(unary())}`; } if (peek() === '+') { i++; return unary(); } return pow(); };
  const mul = () => {
    let r = unary();
    for (;;) {
      const t = peek();
      if (t === '*' || t === '/') { i++; r += ` ${t} ${unary()}`; }
      else if (t != null && /^[\dA-Za-zπ_.(]/.test(t)) r += ` * ${pow()}`; // คูณแบบไม่เขียนเครื่องหมาย: 2x, 3(x+1)
      else return r;
    }
  };
  const add = () => { let r = mul(); while (peek() === '+' || peek() === '-') { const op = toks[i++]; r += ` ${op} ${mul()}`; } return r; };
  try {
    if (!toks.length) fail('ใส่สูตรก่อน');
    const js = add();
    if (i < toks.length) fail(`ไม่เข้าใจ "${toks[i]}"`);
    return { js, used: [...used] };
  } catch (e) { return { err: e.message, js: '0', used: [] }; }
}
const X = (src, vars) => parseExpr(src, vars).js;
/** โค้ด → สูตรแบบที่คนพิมพ์ (ใช้ตอนแปลงโค้ดกลับเป็นบล็อก) */
const unExpr = js => js.replace(/Math\.log10/g, 'log10').replace(/Math\.log\b/g, 'ln').replace(/Math\.PI/g, 'pi').replace(/Math\.E\b/g, 'e').replace(/Math\./g, '').replace(/\s*\*\*\s*/g, '^').trim();

// ---------------------------------------------------------------- สมการแยกพจน์
const REL = /^\\(approx|Rightarrow|rightarrow|to|propto|leq?|geq?|neq?|equiv|times|cdot|div|pm)(?![A-Za-z])/;
/** "2x + 3 = 11" → ['2x', '+3', '=', '11'] · x/4 → เศษส่วนที่ย้ายตัวบน/ล่างได้ · ใช้ * หรือ | คั่นตัวที่อยากให้ขยับแยกกัน */
export function splitTerms(str) {
  const src = String(str ?? ''), out = [];
  let cur = '', depth = 0;
  const push = () => { const t = cur.trim().replace(/^([+-])\s+/, '$1'); if (t) out.push(t); cur = ''; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (depth === 0) {
      const m = src.slice(i).match(REL);
      if (m) { push(); out.push(m[0]); i += m[0].length - 1; continue; }
      if (c === '|' || c === '*') { push(); continue; }
      if (c === '=' || c === '<' || c === '>') { push(); out.push(c); continue; }
      if ((c === '+' || c === '-') && cur.trim() && !/[\^_/]\s*$/.test(cur)) push();
    }
    if (c === '\\' && i + 1 < src.length) { cur += c + src[++i]; continue; }
    if ('{(['.includes(c)) depth++; else if ('})]'.includes(c)) depth = Math.max(0, depth - 1);
    cur += c;
  }
  push();
  const strip = t => (/^\(.*\)$/.test(t) ? t.slice(1, -1) : t).trim();
  return out.flatMap(t => {
    let d = 0, k = -1;
    for (let i = 0; i < t.length; i++) { if ('{(['.includes(t[i])) d++; else if ('})]'.includes(t[i])) d--; else if (t[i] === '/' && d === 0) { k = i; break; } }
    if (k < 1 || k === t.length - 1) return [t];
    const sign = /^[+-]/.test(t) ? t[0] : '', top = t.slice(sign ? 1 : 0, k);
    return [...(sign ? [sign] : []), { num: [strip(top)], den: [strip(t.slice(k + 1))] }];
  });
}
const flatKeys = toks => toks.flatMap(t => (t.num ? [...t.num, ...t.den] : [t]));
const termCode = toks => `[${toks.map(t => (t.num ? `{ num: [${t.num.map(S)}], den: [${t.den.map(S)}] }` : S(t))).join(', ')}]`;
/** พจน์ที่ย้ายข้างแล้วเครื่องหมายเปลี่ยน → บอกที่มาให้เอง เช่น -3 มาจาก +3 */
function autoFrom(a, b) {
  const old = flatKeys(a), neu = flatKeys(b), left = [...old], from = {};
  const lone = neu.filter(k => { const i = left.indexOf(k); if (i >= 0) { left.splice(i, 1); return false; } return true; });
  for (const k of lone) {
    const body = k.replace(/^[+-]/, '');
    if (!body || /^[=<>\\]/.test(k)) continue;
    const i = left.findIndex(q => q.replace(/^[+-]/, '') === body);
    if (i >= 0) from[k] = left.splice(i, 1)[0];
  }
  return from;
}

// ---------------------------------------------------------------- ช่องกรอกที่ใช้บ่อย
// t: num bool color sel obj objs text area tex expr terms term p3 img code · adv = อยู่ใน "ปรับเพิ่มเติม" · when(v) = แสดงเมื่อ
const APPEAR = {
  none: 'ขึ้นทันที', hidden: 'ซ่อนไว้ก่อน', fadeIn: 'ค่อยๆ ปรากฏ', write: 'เขียนขึ้นมา', grow: 'ขยายขึ้นมา', draw: 'ลากเส้น', drawFill: 'ลากเส้นแล้วลงสี',
  spinIn: 'หมุนเข้ามา', left: 'เลื่อนเข้าจากซ้าย', right: 'เลื่อนเข้าจากขวา', up: 'เลื่อนเข้าจากบน', down: 'เลื่อนเข้าจากล่าง', typewriter: 'พิมพ์ทีละตัว',
};
const ap = {
  shape: ['none', 'fadeIn', 'grow', 'draw', 'drawFill', 'spinIn', 'left', 'right', 'up', 'down', 'hidden'],
  line: ['none', 'draw', 'fadeIn', 'grow', 'hidden'],
  text: ['none', 'write', 'typewriter', 'fadeIn', 'grow', 'left', 'right', 'up', 'down', 'hidden'],
  soft: ['none', 'fadeIn', 'hidden'],
  soft2: ['none', 'fadeIn', 'draw', 'hidden'],
};
const EASE = { inOut: 'นุ่มหัวท้าย', linear: 'เร็วคงที่', out: 'เร็วแล้วช้าลง', in: 'ช้าแล้วเร็วขึ้น', smooth: 'นุ่มมาก', back: 'เด้งเล็กน้อย' };
const DIRS = { right: 'ขวา', left: 'ซ้าย', up: 'บน', down: 'ล่าง' };
const ANY = ['el'], TWO = ['d2'], GEO = ['geo'];
const f = {
  name: d => ({ k: 'name', label: 'ชื่อ (ไว้เลือกในบล็อกอื่น)', t: 'text', d, wide: true, adv: true }),
  num: (k, label, d, o = {}) => ({ k, label, t: 'num', d, ...o }),
  x: (d = 320, k = 'x', label = 'x (ซ้าย→ขวา)') => ({ k, label, t: 'num', d }),
  y: (d = 180, k = 'y', label = 'y (บน→ล่าง)') => ({ k, label, t: 'num', d }),
  color: (d = 'text', label = 'สี', k = 'color') => ({ k, label, t: 'color', d, wide: true }),
  appear: (d, list) => ({ k: 'appear', label: 'วิธีปรากฏ', t: 'sel', d, opts: Object.fromEntries(ap[list].map(a => [a, APPEAR[a]])) }),
  sec: (d = 0.8, label = 'ใช้เวลา (วินาที)') => ({ k: 'sec', label, t: 'num', d, step: 0.1, min: 0, max: Math.max(6, d * 2) }),
  obj: (kinds = ANY, label = 'วัตถุ', k = 'obj', o = {}) => ({ k, label, t: 'obj', kinds, ...o }),
  objs: (label, k = 'objs') => ({ k, label, t: 'objs', kinds: ANY, d: [], wide: true }),
  sel: (k, label, d, opts, o = {}) => ({ k, label, t: 'sel', d, opts, ...o }),
  bool: (k, label, d = false, o = {}) => ({ k, label, t: 'bool', d, ...o }),
  expr: (k, label, d, vars, o = {}) => ({ k, label, t: 'expr', d, vars, wide: true, ...o }),
  p3: (k, label, d = [0, 0, 0], o = {}) => ({ k, label, t: 'p3', d, wide: true, ...o }),
  ease: (d = 'inOut') => ({ k: 'ease', label: 'ลักษณะการเคลื่อนที่', t: 'sel', d, opts: EASE, adv: true }),
  w: (d = 2) => ({ k: 'w', label: 'ความหนาเส้น', t: 'num', d, min: 0.5, max: 12, step: 0.5, adv: true }),
  dashed: () => ({ k: 'dashed', label: 'เส้นประ', t: 'bool', d: false, adv: true }),
  style: d => ({ k: 'style', label: 'แบบ', t: 'sel', d, opts: { fill: 'ทึบ', outline: 'เส้นขอบ', soft: 'โปร่งแสง' } }),
};
const ez = (v, d = 'inOut') => (v.ease && v.ease !== d ? `, s.ease.${v.ease}` : '');
const dash = v => (v.dashed ? "'6 6'" : null);
const line = (v, w = 2, extra = {}) => O({ stroke: col(v.color), width: N(v.w) && N(v.w) !== w ? N(v.w) : w === 2 ? null : N(v.w) || w, dash: dash(v), ...extra });
const look = v => {
  const c = col(v.color), w = N(v.w) || 2;
  if (v.style === 'outline') return O({ fill: "'none'", stroke: c, width: w, dash: dash(v) });
  if (v.style === 'soft') return O({ fill: c, 'fill-opacity': 0.25, stroke: c, width: w, dash: dash(v) });
  return O({ fill: c, stroke: "'none'" });
};
/** โค้ดทำให้รูป o ปรากฏตามวิธีที่เลือก → { setup, anim } */
const show = (v, o, setup) => {
  const a = v.appear, sec = N(v.sec);
  if (a === 'hidden') return { setup: [...setup, `s.hide(${o});`] };
  if (!a || a === 'none') return { setup };
  return { setup, anim: ['left', 'right', 'up', 'down'].includes(a) ? `s.slideIn(${o}, '${a}', ${sec})` : `s.${a}(${o}, ${sec})`, intro: o };
};
const LOOK = (c, style) => [f.color(c), f.style(style), f.w(), f.dashed()];
const XY = [['x', 'y']];
const TRIG = 'ใช้ได้: + - * / ^ ( ) sin cos tan sqrt abs exp ln log(ฐาน 10) pi · พิมพ์ 2x ได้เลย';

// ---------------------------------------------------------------- พื้นผิว / สนาม / เส้นโค้งสำเร็จรูป
const PAL = { ocean: ['ฟ้า-ขาว', null], fire: ['แดง-เหลือง', "['#7a1f1f', s.color.warn, s.color.sun]"], forest: ['เขียว', "['#1f5a4a', s.color.good, '#f4ffd8']"], violet: ['ม่วง-ชมพู', "['#3b2a7a', s.color.purple, '#ffd6f2']"] };
const palF = f.sel('pal', 'ชุดสี', 'ocean', Object.fromEntries(Object.entries(PAL).map(([k, a]) => [k, a[0]])));
const SOLIDS = {
  donut: ['โดนัท (ทอรัส)', '(a, b) => [(1 + 0.4 * Math.cos(b)) * Math.cos(a), (1 + 0.4 * Math.cos(b)) * Math.sin(a), 0.4 * Math.sin(b)]', '[0, 2 * Math.PI]', '[0, 2 * Math.PI]'],
  cylinder: ['ทรงกระบอก', '(a, h) => [0.7 * Math.cos(a), 0.7 * Math.sin(a), h]', '[0, 2 * Math.PI]', '[-1, 1]'],
  cone: ['กรวย', '(a, h) => [h * Math.cos(a), h * Math.sin(a), 0.8 - 1.6 * h]', '[0, 2 * Math.PI]', '[0, 1]'],
  ball: ['ทรงกลม', '(a, b) => [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]', '[0, 2 * Math.PI]', '[-Math.PI / 2, Math.PI / 2]'],
  mobius: ['แถบเมอบิอุส', '(a, w) => [(1 + w * Math.cos(a / 2)) * Math.cos(a), (1 + w * Math.cos(a / 2)) * Math.sin(a), w * Math.sin(a / 2)]', '[0, 2 * Math.PI]', '[-0.35, 0.35]'],
  well: ['หลุมโน้มถ่วง', '(a, r) => [r * Math.cos(a), r * Math.sin(a), 0.6 - 0.3 / r]', '[0, 2 * Math.PI]', '[0.2, 1.5]'],
};
const FIELDS = {
  swirl: ['หมุนวน', '[-y, x, 0]'],
  out: ['พุ่งออกจากจุด (ประจุบวก)', '(r => [x / r, y / r, z / r])(Math.max(0.15, Math.hypot(x, y, z) ** 3))'],
  in: ['ดึงเข้าหาจุด (ความโน้มถ่วง)', '(r => [-x / r, -y / r, -z / r])(Math.max(0.15, Math.hypot(x, y, z) ** 3))'],
  dipole: ['แม่เหล็กสองขั้ว', '(r => [3 * x * z / r, 3 * y * z / r, (2 * z * z - x * x - y * y) / r])(Math.max(0.1, Math.hypot(x, y, z) ** 5))'],
  uniform: ['สม่ำเสมอ', '[0, 0, 1]'],
  custom: ['เขียนสูตรเอง', null],
};
const fieldF = [f.sel('kind', 'สนาม', 'swirl', Object.fromEntries(Object.entries(FIELDS).map(([k, a]) => [k, a[0]])), { wide: true }),
  ...['x', 'y', 'z'].map((a, i) => f.expr('f' + a, `องค์ประกอบ ${a} =`, ['-y', 'x', '0'][i], ['x', 'y', 'z'], { when: v => v.kind === 'custom' }))];
const fieldFn = v => `([x, y, z]) => ${v.kind === 'custom' ? `[${['fx', 'fy', 'fz'].map(k => X(v[k], ['x', 'y', 'z'])).join(', ')}]` : (FIELDS[v.kind] || FIELDS.swirl)[1]}`;

// ---------------------------------------------------------------- บล็อกทั้งหมด
// kind = ชนิดของรูปที่สร้าง: el (มีบนจอ) d2 (ขยับใน 2 มิติได้) geo (มีเส้น: ใช้เป็นทางเดิน/แปลงร่าง) text tex eq ax plot var o3 (มีตำแหน่ง 3 มิติ) globe tess v3
// parts = ส่วนย่อยที่เลือกได้ · pt = จุดที่ลาก/คลิกบนภาพได้ · sp = ระบบพิกัดของจุด ('ax' = ค่าในกราฟ, '3d')
export const CMDS = {
  // ================= รูปทรง =================
  circle: {
    cat: 'shape', icon: '⚪', label: 'วงกลม / จุด', kw: 'circle dot', kind: ['el', 'd2', 'geo'], pt: XY,
    fields: [f.x(), f.y(), f.num('r', 'รัศมี', 20, { min: 1, max: 170 }), ...LOOK('accent', 'fill'), f.appear('grow', 'shape'), f.sec(0.6), f.name('วงกลม')],
    code: (v, o) => show(v, o, [`const ${o} = s.circle(${N(v.x)}, ${N(v.y)}, ${N(v.r)}${look(v)});`]),
  },
  ellipse: {
    cat: 'shape', icon: '⬭', label: 'วงรี', kw: 'ellipse วงโคจร', kind: ['el', 'd2', 'geo'], pt: XY,
    fields: [f.x(), f.y(), f.num('rx', 'รัศมีแนวนอน', 150, { min: 1, max: 310 }), f.num('ry', 'รัศมีแนวตั้ง', 90, { min: 1, max: 175 }), ...LOOK('line', 'outline'), f.appear('draw', 'shape'), f.sec(1.2), f.name('วงรี')],
    code: (v, o) => show(v, o, [`const ${o} = s.ellipse(${N(v.x)}, ${N(v.y)}, ${N(v.rx)}, ${N(v.ry)}${look(v)});`]),
  },
  rect: {
    cat: 'shape', icon: '▭', label: 'สี่เหลี่ยม', kw: 'rect box กรอบ', kind: ['el', 'd2', 'geo'], pt: XY,
    fields: [f.x(220, 'x', 'มุมซ้ายบน x'), f.y(120, 'y', 'มุมซ้ายบน y'), f.num('rw', 'กว้าง', 200, { min: 1, max: 640 }), f.num('h', 'สูง', 120, { min: 1, max: 360 }), ...LOOK('line', 'outline'), f.appear('draw', 'shape'), f.sec(0.8), f.name('สี่เหลี่ยม')],
    code: (v, o) => show(v, o, [`const ${o} = s.rect(${N(v.x)}, ${N(v.y)}, ${N(v.rw)}, ${N(v.h)}${look(v)});`]),
  },
  line: {
    cat: 'shape', icon: '📏', label: 'เส้นตรง / ลูกศร', kw: 'line arrow vector เวกเตอร์ แรง', kind: ['el', 'd2', 'geo'], pt: [['x1', 'y1'], ['x2', 'y2']],
    fields: [f.x(160, 'x1', 'จุดเริ่ม x'), f.y(180, 'y1', 'จุดเริ่ม y'), f.x(480, 'x2', 'จุดปลาย x'), f.y(180, 'y2', 'จุดปลาย y'), f.bool('arrow', 'มีหัวลูกศร'), f.color('text'), f.w(), f.dashed(), f.appear('draw', 'line'), f.sec(0.8), f.name('เส้น')],
    code: (v, o) => show(v, o, [`const ${o} = s.${v.arrow ? 'arrow' : 'line'}(${N(v.x1)}, ${N(v.y1)}, ${N(v.x2)}, ${N(v.y2)}${line(v)});`]),
  },
  tri: {
    cat: 'shape', icon: '🔺', label: 'สามเหลี่ยม (ลาก 3 มุม)', kw: 'triangle polygon', kind: ['el', 'd2', 'geo'], pt: [['x1', 'y1'], ['x2', 'y2'], ['x3', 'y3']],
    fields: [f.x(200, 'x1', 'มุม 1 x'), f.y(280, 'y1', 'มุม 1 y'), f.x(440, 'x2', 'มุม 2 x'), f.y(280, 'y2', 'มุม 2 y'), f.x(440, 'x3', 'มุม 3 x'), f.y(100, 'y3', 'มุม 3 y'), ...LOOK('accent', 'outline'), f.appear('draw', 'shape'), f.sec(1), f.name('สามเหลี่ยม')],
    code: (v, o) => show(v, o, [`const ${o} = s.polygon([[${N(v.x1)}, ${N(v.y1)}], [${N(v.x2)}, ${N(v.y2)}], [${N(v.x3)}, ${N(v.y3)}]]${look(v)});`]),
  },
  regular: {
    cat: 'shape', icon: '⬡', label: 'รูปหลายเหลี่ยมด้านเท่า', kw: 'regular polygon hexagon', kind: ['el', 'd2', 'geo'], pt: XY,
    fields: [f.x(), f.y(), f.num('r', 'รัศมี', 80, { min: 5, max: 170 }), f.num('n', 'จำนวนด้าน', 6, { min: 3, max: 12 }), ...LOOK('accent', 'outline'), f.appear('draw', 'shape'), f.sec(1), f.name('หลายเหลี่ยม')],
    code: (v, o) => show(v, o, [`const ${o} = s.regular(${N(v.x)}, ${N(v.y)}, ${N(v.r)}, ${Math.max(3, Math.round(N(v.n)))}${look(v)});`]),
  },
  arc: {
    cat: 'shape', icon: '◔', label: 'ส่วนโค้ง / เสี้ยววงกลม', kw: 'arc sector พื้นที่กวาด', kind: ['el', 'd2', 'geo'], pt: XY,
    fields: [f.x(), f.y(), f.num('r', 'รัศมี', 100, { min: 5, max: 170 }), f.num('a0', 'จากมุม (องศา)', 0, { min: -360, max: 360 }), f.num('a1', 'ถึงมุม (องศา)', 60, { min: -360, max: 360 }), f.bool('pie', 'ระบายเป็นรูปพาย', true), f.color('accent'), f.w(), f.dashed(), f.appear('draw', 'shape'), f.sec(1), f.name('ส่วนโค้ง')],
    code: (v, o) => show(v, o, [`const ${o} = s.${v.pie ? 'sector' : 'arc'}(${N(v.x)}, ${N(v.y)}, ${N(v.r)}, ${N(v.a0)}, ${N(v.a1)}${line(v, 2, v.pie ? { fill: col(v.color), 'fill-opacity': 0.25 } : {})});`]),
  },
  angle: {
    cat: 'shape', icon: '∠', label: 'เครื่องหมายมุม', kw: 'angle theta องศา', kind: ['el', 'd2'], pt: XY,
    fields: [f.x(200, 'x', 'จุดยอด x'), f.y(280, 'y', 'จุดยอด y'), f.num('a0', 'จากมุม (องศา)', 0, { min: -360, max: 360 }), f.num('a1', 'ถึงมุม (องศา)', 40, { min: -360, max: 360 }), f.num('r', 'ขนาด', 34, { min: 10, max: 120 }), { k: 'label', label: 'ป้าย (LaTeX)', t: 'tex', d: '\\theta', wide: true }, f.color('sun'), f.appear('draw', 'line'), f.sec(0.6), f.name('มุม')],
    code: (v, o) => show(v, o, [`const ${o} = s.angle(${N(v.x)}, ${N(v.y)}, ${N(v.a0)}, ${N(v.a1)}${O({ r: N(v.r), label: v.label ? S(v.label) : null, color: col(v.color) })});`]),
  },
  brace: {
    cat: 'shape', icon: '⏟', label: 'ปีกกาบอกระยะ', kw: 'brace ระยะทาง', kind: ['el', 'd2'], pt: [['x1', 'y1'], ['x2', 'y2']],
    fields: [f.x(160, 'x1', 'จุดเริ่ม x'), f.y(220, 'y1', 'จุดเริ่ม y'), f.x(480, 'x2', 'จุดปลาย x'), f.y(220, 'y2', 'จุดปลาย y'), { k: 'label', label: 'ป้าย (LaTeX)', t: 'tex', d: 'd', wide: true }, f.bool('flip', 'กลับไปอีกด้าน'), f.color('text'), f.appear('draw', 'line'), f.sec(0.8), f.name('ปีกกา')],
    code: (v, o) => show(v, o, [`const ${o} = s.brace(${(v.flip ? [v.x2, v.y2, v.x1, v.y1] : [v.x1, v.y1, v.x2, v.y2]).map(N).join(', ')}${O({ label: v.label ? S(v.label) : null, color: col(v.color) })});`]),
  },
  curve: {
    cat: 'shape', icon: '➰', label: 'เส้นโค้งจากสูตร x(t), y(t)', kw: 'parametric spiral เกลียว', kind: ['el', 'd2', 'geo'], pt: XY, help: TRIG,
    fields: [f.x(320, 'x', 'จุดศูนย์กลาง x'), f.y(180, 'y', 'จุดศูนย์กลาง y'), f.expr('ex', 'x(t) =', 'cos(3t)', ['t']), f.expr('ey', 'y(t) =', 'sin(2t)', ['t']), f.num('t0', 't เริ่ม', 0, { step: 0.1 }), f.num('t1', 't จบ', 6.283, { step: 0.1 }), f.num('k', 'ขยาย (พิกเซลต่อ 1)', 130, { min: 1, max: 300 }), f.color('accent'), f.w(2.5), f.dashed(), f.appear('draw', 'line'), f.sec(2), f.name('เส้นโค้ง')],
    code: (v, o) => show(v, o, [`const ${o} = s.parametric(t => [${N(v.x)} + ${N(v.k)} * (${X(v.ex, ['t'])}), ${N(v.y)} - ${N(v.k)} * (${X(v.ey, ['t'])})], ${N(v.t0)}, ${N(v.t1)}${line(v, 2.5)});`]),
  },
  grid: {
    cat: 'shape', icon: '▦', label: 'ตารางพื้นหลัง', kw: 'grid', kind: ['el'],
    fields: [f.num('gap', 'ระยะห่าง (พิกเซล)', 40, { min: 10, max: 120 }), f.appear('fadeIn', 'soft'), f.sec(0.6), f.name('ตาราง')],
    code: (v, o) => show(v, o, [`const ${o} = s.grid({ gap: ${Math.max(5, N(v.gap))} });`]),
  },
  image: {
    cat: 'shape', icon: '🖼', label: 'รูปภาพ', kw: 'image picture รูปถ่าย', kind: ['el', 'd2'], pt: XY,
    fields: [{ k: 'src', label: 'ที่อยู่รูป (เช่น questions/images/q1.jpg)', t: 'img', d: '', wide: true }, f.x(320, 'x', 'กึ่งกลาง x'), f.y(180, 'y', 'กึ่งกลาง y'), f.num('iw', 'กว้าง', 320, { min: 10, max: 640 }), f.num('h', 'สูง', 200, { min: 10, max: 360 }), f.appear('fadeIn', 'shape'), f.sec(0.8), f.name('รูปภาพ')],
    code: (v, o) => (v.src ? show(v, o, [`const ${o} = s.image(${S(v.src)}, ${N(v.x)}, ${N(v.y)}, ${N(v.iw)}, ${N(v.h)});`]) : { setup: [`const ${o} = s.group(); // ⚠ ยังไม่ได้เลือกรูป`] }),
  },

  // ================= ข้อความ ตัวเลข =================
  text: {
    cat: 'text', icon: '🔤', label: 'ข้อความ', kw: 'text ตัวหนังสือ ป้าย', kind: ['el', 'd2', 'text'], pt: XY,
    fields: [{ k: 'text', label: 'ข้อความ', t: 'text', d: 'ข้อความ', wide: true }, f.x(320, 'x', 'กึ่งกลาง x'), f.y(300, 'y', 'กึ่งกลาง y'), f.num('size', 'ขนาดตัวอักษร', 20, { min: 8, max: 80 }), f.color('text'),
      f.bool('bold', 'ตัวหนา', false, { adv: true }), f.sel('anchor', 'จัดชิด', 'middle', { middle: 'กลาง', start: 'ซ้าย', end: 'ขวา' }, { adv: true }), f.appear('write', 'text'), f.sec(0.8), f.name('ข้อความ')],
    code: (v, o) => show(v, o, [`const ${o} = s.text(${N(v.x)}, ${N(v.y)}, ${S(v.text)}${O({ size: N(v.size), color: col(v.color), weight: v.bold ? 700 : null, anchor: v.anchor && v.anchor !== 'middle' ? `'${v.anchor}'` : null })});`]),
  },
  count: {
    cat: 'text', icon: '🔢', label: 'ตัวเลขวิ่ง', kw: 'count counter นับ', parts: null,
    fields: [f.obj(['text'], 'ข้อความที่จะเปลี่ยนเป็นตัวเลข'), { k: 'fmt', label: 'รูปแบบ ({v} = ตัวเลข)', t: 'text', d: 't = {v} ปี', wide: true }, f.num('from', 'จาก', 0), f.num('to', 'ถึง', 8), f.num('dec', 'ทศนิยม (ตำแหน่ง)', 1, { min: 0, max: 6 }), f.sec(1.5)],
    code: (v, o, c) => ({ setup: [], anim: `s.count(${c.ref(v.obj)}, ${N(v.from)}, ${N(v.to)}, ${N(v.sec)}, v => ${fmtNum(v.fmt, 'v', v.dec)})` }),
  },
  retext: {
    cat: 'text', icon: '✏️', label: 'เปลี่ยนข้อความ', kw: 'change text',
    fields: [f.obj(['text'], 'ข้อความเดิม'), { k: 'text', label: 'ข้อความใหม่', t: 'text', d: 'ข้อความใหม่', wide: true }, f.sec(0.6)],
    code: (v, o, c) => ({ setup: [], anim: `(async () => { await s.fadeOut(${c.ref(v.obj)}, ${N(v.sec) / 2}); ${c.ref(v.obj)}.textContent = ${S(v.text)}; await s.fadeIn(${c.ref(v.obj)}, ${N(v.sec) / 2}); })()` }),
  },

  // ================= สมการ =================
  tex: {
    cat: 'eq', icon: '∑', label: 'สมการ (LaTeX)', kw: 'tex latex formula สูตร', kind: ['el', 'd2', 'tex'], pt: XY,
    fields: [{ k: 'latex', label: 'สมการ', t: 'tex', d: 'T^2 = a^3', wide: true }, f.x(320, 'x', 'กึ่งกลาง x'), f.y(60, 'y', 'กึ่งกลาง y'), f.num('size', 'ขนาด', 28, { min: 8, max: 90 }), f.color('text'), f.appear('write', 'text'), f.sec(0.8), f.name('สมการ')],
    code: (v, o) => show(v, o, [`const ${o} = s.tex(${N(v.x)}, ${N(v.y)}, ${S(v.latex)}${O({ size: N(v.size), color: col(v.color) })});`]),
  },
  retex: {
    cat: 'eq', icon: '🔁', label: 'เปลี่ยนสมการ (จางแล้วเปลี่ยน)', kw: 'retex',
    fields: [f.obj(['tex'], 'สมการ'), { k: 'latex', label: 'สมการใหม่', t: 'tex', d: 'T = 8\\ \\text{ปี}', wide: true }, f.sec(0.6)],
    code: (v, o, c) => ({ setup: [], anim: `s.retex(${c.ref(v.obj)}, ${S(v.latex)}, ${N(v.sec)})` }),
  },
  eq: {
    cat: 'eq', icon: '🧮', label: 'สมการแยกพจน์ (ย้ายข้างได้)', kw: 'eq terms แก้สมการ', kind: ['el', 'd2', 'eq'], pt: XY,
    help: 'พิมพ์ธรรมดาได้เลย เช่น 2x + 3 = 11 · เศษส่วน x/4 · ใช้ * คั่นตัวคูณที่อยากให้ย้ายแยกกัน เช่น 2*x = 8',
    fields: [{ k: 'terms', label: 'สมการ', t: 'terms', d: '2x + 3 = 11', wide: true }, f.x(320, 'x', 'กึ่งกลาง x'), f.y(150, 'y', 'กึ่งกลาง y'), f.num('size', 'ขนาด', 40, { min: 10, max: 90 }), f.color('text'), f.appear('write', 'text'), f.sec(0.8), f.name('สมการแยกพจน์')],
    code: (v, o) => show(v, o, [`const ${o} = s.eq(${N(v.x)}, ${N(v.y)}, ${termCode(splitTerms(v.terms))}${O({ size: N(v.size), color: col(v.color) })});`]),
  },
  eqTo: {
    cat: 'eq', icon: '↪️', label: 'ขั้นต่อไปของสมการ (ย้ายข้าง / ยุบพจน์)', kw: 'eqTo move term ย้ายข้าง ยุบ คูณ หาร บวก ลบ',
    help: 'พิมพ์สมการบรรทัดใหม่ พจน์ที่เหมือนเดิมจะเลื่อนไปเอง พจน์ที่ย้ายข้างจะเปลี่ยนเครื่องหมายระหว่างทางให้เอง',
    fields: [f.obj(['eq'], 'สมการ'), { k: 'terms', label: 'สมการใหม่', t: 'terms', d: '2x = 11 - 3', wide: true }, { k: 'from', label: 'พจน์ใหม่มาจากไหน (ไม่บังคับ) เช่น 8 = 11, -3', t: 'text', d: '', wide: true, adv: true }, f.sec(1.2)],
    code: (v, o, c) => {
      const b = splitTerms(v.terms), from = autoFrom(c.terms(v.obj), b);
      for (const part of String(v.from || '').split(';')) { const m = part.match(/^\s*(.+?)\s*=\s*(.+?)\s*$/); if (m) { const a = m[2].split(',').map(t => t.trim()).filter(Boolean); from[m[1]] = a.length > 1 ? a : a[0]; } }
      const fr = Object.entries(from).map(([k, a]) => `${S(k)}: ${Array.isArray(a) ? `[${a.map(S).join(', ')}]` : S(a)}`).join(', ');
      return { setup: [], anim: `s.eqTo(${c.ref(v.obj)}, ${termCode(b)}${O({ dur: N(v.sec), from: fr ? `{ ${fr} }` : null })})` };
    },
  },
  mark: {
    cat: 'eq', icon: '🖍', label: 'ระบายสีพจน์', kw: 'mark highlight term',
    fields: [f.obj(['eq'], 'สมการ'), { k: 'term', label: 'พจน์', t: 'term', d: '' }, f.color('sun'), f.sec(0.4)],
    code: (v, o, c) => ({ setup: [], anim: `s.mark(${c.ref(v.obj)}, ${S(v.term)}, ${col(v.color)}, ${N(v.sec)})` }),
  },
  cancel: {
    cat: 'eq', icon: '🚫', label: 'ขีดฆ่าพจน์ (ตัดกัน)', kw: 'cancel ตัดทอน หักล้าง',
    fields: [f.obj(['eq'], 'สมการ'), { k: 'term', label: 'พจน์', t: 'term', d: '' }, f.color('warn'), f.sec(0.5)],
    code: (v, o, c) => ({ setup: [], anim: `s.cancel(${c.ref(v.obj)}, ${S(v.term)}${O({ color: col(v.color), dur: N(v.sec) })})` }),
  },

  // ================= กราฟ =================
  coords: {
    cat: 'graph', icon: '📐', label: 'แกนกราฟ (เริ่มจากบล็อกนี้)', kw: 'axes coords แกน x y', kind: ['el', 'ax'],
    fields: [f.num('xa', 'x ต่ำสุด', 0), f.num('xb', 'x สูงสุด', 5), f.num('xs', 'ขีดแกน x ทุกๆ', 1, { step: 0.1 }), f.num('ya', 'y ต่ำสุด', 0), f.num('yb', 'y สูงสุด', 10), f.num('ys', 'ขีดแกน y ทุกๆ', 2, { step: 0.1 }),
      { k: 'xl', label: 'ชื่อแกน x', t: 'text', d: 'x' }, { k: 'yl', label: 'ชื่อแกน y', t: 'text', d: 'y' }, f.bool('grid', 'มีเส้นตาราง'), f.bool('nums', 'มีตัวเลข', true),
      f.num('bx', 'ซ้ายสุดบนจอ', 70, { adv: true }), f.num('by', 'บนสุดบนจอ', 40, { adv: true }), f.num('bw', 'กว้างบนจอ', 520, { adv: true }), f.num('bh', 'สูงบนจอ', 270, { adv: true }), f.appear('fadeIn', 'soft2'), f.sec(0.8), f.name('แกน')],
    code: (v, o) => {
      const r = (a, b, st) => { const A = N(a), B = N(b) === N(a) ? N(a) + 1 : N(b), w = Math.abs(B - A); let k = Math.abs(N(st)) || 1; if (w / k > 60) k = w / 10; return `[${Math.min(A, B)}, ${Math.max(A, B)}, ${k}]`; };
      return show(v, o, [`const ${o} = s.coords({ box: [${[v.bx, v.by, v.bw, v.bh].map(N).join(', ')}], x: ${r(v.xa, v.xb, v.xs)}, y: ${r(v.ya, v.yb, v.ys)}, xLabel: ${S(v.xl)}, yLabel: ${S(v.yl)}${v.grid ? ', grid: true' : ''}${v.nums ? '' : ', nums: false'} });`]);
    },
  },
  gplot: {
    cat: 'graph', icon: '〰️', label: 'เส้นกราฟ y = f(x)', kw: 'plot function ฟังก์ชัน', kind: ['el', 'd2', 'geo', 'plot'], help: TRIG,
    fields: [f.obj(['ax'], 'แกน', 'ax'), f.expr('expr', 'y =', 'x^2 / 3', ['x']), f.num('from', 'เริ่มที่ x', '', { opt: true, adv: true }), f.num('to', 'จบที่ x', '', { opt: true, adv: true }), f.color('accent'), f.w(2.5), f.dashed(), f.appear('draw', 'line'), f.sec(1.5), f.name('กราฟ')],
    code: (v, o, c) => show(v, o, [`const ${fnOf(o)} = x => ${X(v.expr, ['x'])};`, `const ${o} = ${c.ref(v.ax)}.plot(${fnOf(o)}${line(v, 2.5, { from: has(v.from) ? N(v.from) : null, to: has(v.to) ? N(v.to) : null })});`]),
  },
  gdata: {
    cat: 'graph', icon: '⁘', label: 'จุดข้อมูล (จากตาราง)', kw: 'scatter data points ข้อมูล', kind: ['el', 'd2'],
    fields: [f.obj(['ax'], 'แกน', 'ax'), { k: 'pts', label: 'จุด x,y (คั่นแต่ละจุดด้วยเว้นวรรคหรือขึ้นบรรทัดใหม่)', t: 'area', d: '0,1 1,2.2 2,3.9 3,6.1 4,7.8 5,9.5', wide: true }, f.bool('join', 'ลากเส้นเชื่อม'), f.num('r', 'ขนาดจุด', 5, { min: 1, max: 14 }), f.color('sun'), f.sel('appear', 'วิธีปรากฏ', 'seq', { seq: 'ขึ้นทีละจุด', ...Object.fromEntries(ap.soft.map(a => [a, APPEAR[a]])) }), f.sec(1), f.name('ข้อมูล')],
    code: (v, o, c) => {
      const pts = points(v.pts), ax = c.ref(v.ax), a = `[${pts.map(p => `[${p.join(', ')}]`).join(', ')}]`;
      const setup = [`const ${o} = s.group();`, ...(v.join && pts.length > 1 ? [`${o}.append(s.polyline(${a}.map(([x, y]) => ${ax}.toPx(x, y)), { stroke: ${col(v.color)}, width: 1.5 }));`] : []), `for (const [x, y] of ${a}) ${o}.append(${ax}.dot(x, y, { r: ${N(v.r)}, fill: ${col(v.color)} }));`];
      if (v.appear === 'seq') return { setup: [...setup, `[...${o}.children].forEach(s.hide);`], anim: `s.stagger(${o}, el => s.fadeIn(el, 0.3), ${+(N(v.sec) / Math.max(1, pts.length)).toFixed(3)})`, intro: o };
      return show(v, o, setup);
    },
  },
  gdot: {
    cat: 'graph', icon: '🔵', label: 'จุดบนกราฟ (ใส่ค่า x, y)', kw: 'point dot', kind: ['el', 'd2', 'geo'], pt: XY, sp: 'ax',
    fields: [f.obj(['ax'], 'แกน', 'ax'), f.num('x', 'x', 3, { step: 0.1 }), f.num('y', 'y', 3, { step: 0.1 }), f.num('r', 'ขนาดจุด', 6, { min: 1, max: 20 }), f.color('sun'), f.appear('grow', 'shape'), f.sec(0.5), f.name('จุด')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.ref(v.ax)}.dot(${N(v.x)}, ${N(v.y)}, { r: ${N(v.r)}, fill: ${col(v.color)} });`]),
  },
  glabel: {
    cat: 'graph', icon: '🏷', label: 'ป้ายสมการบนกราฟ', kw: 'label', kind: ['el', 'd2', 'tex'], pt: XY, sp: 'ax',
    fields: [f.obj(['ax'], 'แกน', 'ax'), { k: 'latex', label: 'ป้าย (LaTeX)', t: 'tex', d: 'y = f(x)', wide: true }, f.num('x', 'x', 4, { step: 0.1 }), f.num('y', 'y', 8, { step: 0.1 }), f.num('size', 'ขนาด', 20, { min: 8, max: 60 }), f.color('accent'), f.appear('write', 'text'), f.sec(0.6), f.name('ป้าย')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.ref(v.ax)}.label(${N(v.x)}, ${N(v.y)}, ${S(v.latex)}, { size: ${N(v.size)}, color: ${col(v.color)} });`]),
  },
  gguide: {
    cat: 'graph', icon: '⊢', label: 'เส้นประลงแกน x และ y', kw: 'vline hline guide', kind: ['el'], pt: XY, sp: 'ax',
    fields: [f.obj(['ax'], 'แกน', 'ax'), f.num('x', 'x', 3, { step: 0.1 }), f.num('y', 'y', 3, { step: 0.1 }), f.sel('which', 'ลากเส้น', 'both', { both: 'ทั้งสองแกน', v: 'ลงแกน x', h: 'ไปแกน y' }), f.color('muted'), f.appear('draw', 'line'), f.sec(0.6), f.name('เส้นประ')],
    code: (v, o, c) => {
      const a = k => `${c.ref(v.ax)}.${k}(${N(v.x)}, ${N(v.y)}, { stroke: ${col(v.color)} })`;
      return show(v, o, [`const ${o} = s.group();`, `${o}.append(${[v.which !== 'h' && a('vline'), v.which !== 'v' && a('hline')].filter(Boolean).join(', ')});`]);
    },
  },
  garea: {
    cat: 'graph', icon: '🟦', label: 'พื้นที่ใต้กราฟ', kw: 'area integral ปริพันธ์ อินทิกรัล', kind: ['el', 'd2'],
    fields: [f.obj(['plot'], 'กราฟ', 'plot'), f.num('a', 'จาก x', 1, { step: 0.1 }), f.num('b', 'ถึง x', 4, { step: 0.1 }), f.obj(['plot'], 'ระหว่างกับกราฟ (ไม่บังคับ)', 'plot2', { opt: true, adv: true }), f.color('accent'), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('พื้นที่')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.axOf(v.plot)}.area(${c.fn(v.plot)}, ${N(v.a)}, ${N(v.b)}${O({ fn2: v.plot2 ? c.fn(v.plot2) : null, fill: col(v.color), 'fill-opacity': 0.3 })});`]),
  },
  griemann: {
    cat: 'graph', icon: '📊', label: 'แท่งผลรวมรีมันน์', kw: 'riemann sum', kind: ['el', 'd2'],
    fields: [f.obj(['plot'], 'กราฟ', 'plot'), f.num('a', 'จาก x', 0, { step: 0.1 }), f.num('b', 'ถึง x', 4, { step: 0.1 }), f.num('n', 'จำนวนแท่ง', 8, { min: 1, max: 60 }), f.sel('at', 'ความสูงวัดที่', 'mid', { left: 'ซ้าย', mid: 'กลาง', right: 'ขวา' }), f.color('purple'), f.sel('appear', 'วิธีปรากฏ', 'seq', { seq: 'ขึ้นทีละแท่ง', none: 'ขึ้นทันที', fadeIn: 'ค่อยๆ ปรากฏ', hidden: 'ซ่อนไว้ก่อน' }), f.sec(1.2), f.name('รีมันน์')],
    code: (v, o, c) => {
      const n = Math.min(200, Math.max(1, Math.round(N(v.n)))), setup = [`const ${o} = ${c.axOf(v.plot)}.riemann(${c.fn(v.plot)}, ${N(v.a)}, ${N(v.b)}, ${n}, { at: '${v.at}', fill: ${col(v.color)}, stroke: ${col(v.color)} });`];
      return v.appear === 'seq' ? { setup: [...setup, `[...${o}.children].forEach(s.hide);`], anim: `s.stagger(${o}, el => s.fadeIn(el, 0.3), ${+(N(v.sec) / n).toFixed(3)})`, intro: o } : show(v, o, setup);
    },
  },
  gtangent: {
    cat: 'graph', icon: '📉', label: 'เส้นสัมผัส (ความชัน)', kw: 'tangent slope derivative อนุพันธ์', kind: ['el', 'd2', 'geo'],
    fields: [f.obj(['plot'], 'กราฟ', 'plot'), f.num('x', 'ที่ x', 3, { step: 0.1 }), f.num('len', 'ความยาว (หน่วยแกน x)', 2, { step: 0.1 }), f.color('sun'), f.w(), f.appear('draw', 'line'), f.sec(0.8), f.name('เส้นสัมผัส')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.axOf(v.plot)}.tangent(${c.fn(v.plot)}, ${N(v.x)}, ${N(v.len) || 1}${line(v)});`]),
  },
  grun: {
    cat: 'graph', icon: '🏃', label: 'จุดวิ่งบนกราฟ', kw: 'run dot along tangent', kind: ['el', 'd2'],
    fields: [f.obj(['plot'], 'กราฟ', 'plot'), f.num('a', 'จาก x', 0, { step: 0.1 }), f.num('b', 'ถึง x', 5, { step: 0.1 }), f.bool('tan', 'มีเส้นสัมผัสวิ่งตาม'), f.color('sun'), f.sec(3), f.name('จุดวิ่ง')],
    code: (v, o, c) => {
      const k = `k${o.slice(1)}`, t = `t${o.slice(1)}`, ax = c.axOf(v.plot), fn = c.fn(v.plot);
      return {
        setup: [`const ${k} = s.tracker(${N(v.a)});`, `const ${o} = ${ax}.dot(${N(v.a)}, ${fn}(${N(v.a)}), { r: 7, fill: ${col(v.color)} });`,
          ...(v.tan ? [`const ${t} = s.line(0, 0, 0, 0, { stroke: ${col(v.color)} });`] : []),
          `s.always(() => {`, `  const x = ${k}.value, y = ${fn}(x);`, `  s.place(${o}, ...${ax}.toPx(x, y));`,
          ...(v.tan ? [`  const m = (${fn}(x + 1e-4) - ${fn}(x - 1e-4)) / 2e-4, [x0, y0] = ${ax}.toPx(x, y), [x1, y1] = ${ax}.toPx(x + 1, y + m), L = 70 / Math.hypot(x1 - x0, y1 - y0);`,
            `  for (const [q, a] of Object.entries({ x1: x0 - (x1 - x0) * L, y1: y0 - (y1 - y0) * L, x2: x0 + (x1 - x0) * L, y2: y0 + (y1 - y0) * L })) ${t}.setAttribute(q, a);`] : []),
          `});`],
        anim: `${k}.to(${N(v.b)}, ${N(v.sec)})`,
      };
    },
  },
  gparam: {
    cat: 'graph', icon: '🌀', label: 'เส้นโค้งบนกราฟ x(t), y(t)', kw: 'parametric orbit', kind: ['el', 'd2', 'geo'], help: TRIG,
    fields: [f.obj(['ax'], 'แกน', 'ax'), f.expr('ex', 'x(t) =', '2.5 + 2cos(t)', ['t']), f.expr('ey', 'y(t) =', '5 + 3sin(t)', ['t']), f.num('t0', 't เริ่ม', 0, { step: 0.1 }), f.num('t1', 't จบ', 6.283, { step: 0.1 }), f.color('good'), f.w(2.5), f.dashed(), f.appear('draw', 'line'), f.sec(2), f.name('เส้นโค้ง')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.ref(v.ax)}.param(t => [${X(v.ex, ['t'])}, ${X(v.ey, ['t'])}], ${N(v.t0)}, ${N(v.t1)}${line(v, 2.5)});`]),
  },
  gfield: {
    cat: 'graph', icon: '🧲', label: 'สนามเวกเตอร์ 2 มิติ', kw: 'vector field', kind: ['el'], help: TRIG,
    fields: [f.obj(['ax'], 'แกน', 'ax'), f.expr('ex', 'แนว x =', '-y', ['x', 'y']), f.expr('ey', 'แนว y =', 'x', ['x', 'y']), f.num('len', 'ความยาวลูกศร', 26, { min: 5, max: 60 }), f.color('accent'), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('สนาม')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.ref(v.ax)}.field((x, y) => [${X(v.ex, ['x', 'y'])}, ${X(v.ey, ['x', 'y'])}], { len: ${N(v.len)}, color: ${col(v.color)} });`]),
  },
  numline: {
    cat: 'graph', icon: '↔️', label: 'เส้นจำนวน', kw: 'number line', kind: ['el', 'd2'], pt: [['x0', 'y']],
    fields: [f.num('from', 'จาก', 0), f.num('to', 'ถึง', 10), f.num('step', 'ขีดทุกๆ', 1, { step: 0.1 }), f.num('x0', 'ซ้ายสุด x', 60), f.num('x1', 'ขวาสุด x', 580), f.y(200), f.appear('fadeIn', 'soft2'), f.sec(0.8), f.name('เส้นจำนวน')],
    code: (v, o) => { const w = Math.abs(N(v.to) - N(v.from)) || 1; let st = Math.abs(N(v.step)) || 1; if (w / st > 60) st = w / 10; return show(v, o, [`const ${o} = s.numberLine({ from: ${N(v.from)}, to: ${N(v.from) + w}, step: ${st}, x0: ${N(v.x0)}, x1: ${N(v.x1)}, y: ${N(v.y)} });`]); },
  },
  // แบบเก่า (ฉากที่สร้างไว้ก่อนหน้ายังเปิดได้)
  axes: {
    old: true, cat: 'graph', icon: '📐', label: 'แกน x-y (แบบเดิม)', kind: ['el'],
    fields: [{ k: 'xl', label: 'ชื่อแกน x', t: 'text', d: 'x' }, { k: 'yl', label: 'ชื่อแกน y', t: 'text', d: 'y' }, f.appear('fadeIn', 'soft'), f.sec(0.6), f.name('แกน')],
    code: (v, o) => show(v, o, [`const ${o} = s.axes({ xLabel: ${S(v.xl)}, yLabel: ${S(v.yl)} });`]),
  },
  plot: {
    old: true, cat: 'graph', icon: '〰️', label: 'กราฟฟังก์ชัน (แบบเดิม)', kind: ['el', 'd2', 'geo'],
    fields: [f.expr('expr', 'y =', 'x^2', ['x']), f.num('x0', 'x ต่ำสุด', 0), f.num('x1', 'x สูงสุด', 3), f.num('y0', 'y ต่ำสุด', 0), f.num('y1', 'y สูงสุด', 9), f.color('accent'), f.appear('draw', 'line'), f.sec(1.5), f.name('กราฟ')],
    code: (v, o) => show(v, o, [`const ${o} = s.plot(x => ${X(v.expr, ['x'])}, { x: [${N(v.x0)}, ${N(v.x1)}], y: [${N(v.y0)}, ${N(v.y1)}], stroke: ${col(v.color)} });`]),
  },

  // ================= ดาราศาสตร์ ฟิสิกส์ =================
  stars: {
    cat: 'phys', both: true, icon: '✨', label: 'ดาวพื้นหลัง', kw: 'stars background อวกาศ',
    fields: [f.num('n', 'จำนวนดาว', 70, { min: 0, max: 300 })],
    code: v => ({ setup: [`s.stars(${Math.min(600, N(v.n))});`] }),
  },
  star: {
    cat: 'phys', icon: '🌟', label: 'ดาวฤกษ์ (มีแสงเรือง)', kw: 'star sun ดวงอาทิตย์', kind: ['el', 'd2'], pt: XY,
    fields: [f.x(), f.y(), f.num('r', 'รัศมี', 14, { min: 1, max: 90 }), f.color('sun'), f.appear('grow', 'shape'), f.sec(0.6), f.name('ดาว')],
    code: (v, o) => show(v, o, [`const ${o} = s.star(${N(v.x)}, ${N(v.y)}, ${N(v.r)}, { color: ${col(v.color)} });`]),
  },
  orbit: {
    cat: 'phys', icon: '🪐', label: 'วงโคจรวงรี + ดาวเคราะห์', kw: 'orbit kepler เคปเลอร์', kind: ['el'], pt: XY,
    parts: { ast: ['ดาวเคราะห์', ['el', 'd2', 'geo'], 'moving'], sun: ['ดาวกลาง', ['el', 'd2', 'geo']], path: ['เส้นทางโคจร', ['el', 'd2', 'geo']] }, noSelf: true,
    els: (v, o) => [`${o}.path`, `${o}.glow`, `${o}.sun`, ...(v.label ? [`${o}.label`] : []), ...(v.moving ? [`${o}.ast`] : [])],
    fields: [f.x(300, 'x', 'ศูนย์กลาง x'), f.y(180, 'y', 'ศูนย์กลาง y'), f.num('a', 'กึ่งแกนเอก (พิกเซล)', 210, { min: 20, max: 310 }), f.num('e', 'ความรี', 0.6, { min: 0, max: 0.95, step: 0.05 }), { k: 'label', label: 'ชื่อดาวกลาง', t: 'text', d: 'ดวงอาทิตย์' },
      f.bool('moving', 'ดาวเคราะห์โคจร', true), f.num('period', 'โคจรรอบละ (วินาที)', 6, { min: 1, max: 30, step: 0.5 }), f.sel('appear', 'วิธีปรากฏ', 'draw', { none: 'ขึ้นทันที', draw: 'ลากเส้น' }), f.sec(1.4), f.name('วงโคจร')],
    code: (v, o) => {
      const e = Math.min(Math.max(N(v.e), 0), 0.95), draw = v.appear === 'draw', sec = N(v.sec);
      const setup = [`const ${o} = s.orbit({ cx: ${N(v.x)}, cy: ${N(v.y)}, a: ${N(v.a)}, e: ${e}, label: ${S(v.label)} });`];
      if (v.moving) { if (draw) setup.push(`s.hide(${o}.ast);`); setup.push(`s.loop(t => ${o}.place(${o}.ast, t / ${N(v.period) || 6})); // โคจรตลอด`); } else setup.push(`${o}.ast.remove();`);
      return { setup, anim: draw ? `s.all(s.draw(${o}.path, ${sec}), s.grow(${o}.sun), s.fadeIn(${o}.glow, ${sec})${v.moving ? `, s.fadeIn(${o}.ast, ${sec})` : ''})` : null };
    },
  },
  phase: {
    cat: 'phys', icon: '🌗', label: 'ดิถีดวงจันทร์', kw: 'moon phase ข้างขึ้น ข้างแรม', kind: ['el', 'd2'], pt: XY,
    fields: [f.x(), f.y(), f.num('r', 'รัศมี', 60, { min: 5, max: 170 }), f.num('p0', 'เริ่มที่ดิถี (วัน 0–29.5)', 0, { min: 0, max: 29.5, step: 0.5 }), f.num('p1', 'ถึงดิถี (วัน)', 29.5, { min: 0, max: 59, step: 0.5 }), f.sec(6), f.name('ดวงจันทร์')],
    code: (v, o) => {
      const p = `p${o.slice(1)}`, x = N(v.x), y = N(v.y), r = N(v.r);
      return { setup: [`const ${o} = s.group(), ${p} = s.path('', { fill: '#f3efdc', stroke: 'none' });`, `${o}.append(s.circle(${x}, ${y}, ${r}, { fill: '#232842' }), ${p});`,
        `const m${o.slice(1)} = d => { // d = อายุดวงจันทร์ (วัน) · 0 = จันทร์ดับ, 14.75 = จันทร์เพ็ญ`, `  const q = ((d / 29.5) % 1 + 1) % 1, k = Math.cos(2 * Math.PI * q), wax = q < 0.5;`,
        `  ${p}.setAttribute('d', \`M${x},${y - r} A${r},${r} 0 0 \${wax ? 1 : 0} ${x},${y + r} A\${Math.abs(k) * ${r}},${r} 0 0 \${(k > 0) === wax ? 0 : 1} ${x},${y - r}\`);`, `};`, `m${o.slice(1)}(${N(v.p0)});`],
      anim: `s.tween(${N(v.sec)}, t => m${o.slice(1)}(${N(v.p0)} + ${+(N(v.p1) - N(v.p0)).toFixed(4)} * t), s.ease.linear)` };
    },
  },
  wave: {
    cat: 'phys', icon: '🌊', label: 'คลื่น (เคลื่อนที่ / คลื่นนิ่ง)', kw: 'wave sine wavelength ความยาวคลื่น', kind: ['el', 'd2', 'geo'], pt: XY,
    fields: [f.sel('type', 'ชนิด', 'run', { run: 'เคลื่อนที่ไปทางขวา', back: 'เคลื่อนที่ไปทางซ้าย', stand: 'คลื่นนิ่ง' }), f.x(60, 'x', 'ซ้ายสุด x'), f.y(180, 'y', 'แนวสมดุล y'), f.num('len', 'ความยาวทั้งหมด', 520, { min: 20, max: 640 }), f.num('A', 'แอมพลิจูด', 50, { min: 1, max: 170 }), f.num('lam', 'ความยาวคลื่น', 160, { min: 10, max: 640 }), f.num('T', 'คาบ (วินาที)', 2, { min: 0.2, max: 12, step: 0.1 }), f.color('accent'), f.w(3), f.appear('fadeIn', 'soft'), f.sec(0.6), f.name('คลื่น')],
    code: (v, o) => {
      const l = N(v.lam) || 100, T = N(v.T) || 2, k = `2 * Math.PI * u / ${l}`, w = `2 * Math.PI * t / ${T}`;
      const y = v.type === 'stand' ? `Math.sin(${k}) * Math.cos(${w})` : `Math.sin(${k} ${v.type === 'back' ? '+' : '-'} ${w})`;
      return show(v, o, [`const ${o} = s.path('', { stroke: ${col(v.color)}, width: ${N(v.w) || 3} });`, `s.loop(t => ${o}.setAttribute('d', 'M' + Array.from({ length: 161 }, (_, i) => {`, `  const u = ${N(v.len)} * i / 160;`, `  return \`\${(${N(v.x)} + u).toFixed(1)},\${(${N(v.y)} - ${N(v.A)} * ${y}).toFixed(1)}\`;`, `}).join(' L')));`]);
    },
  },
  ripple: {
    cat: 'phys', icon: '🎯', label: 'คลื่นวงกลมแผ่ออก', kw: 'ripple doppler ดอปเพลอร์ แสง เสียง', kind: ['el'], pt: XY,
    fields: [f.x(), f.y(), f.num('R', 'รัศมีไกลสุด', 170, { min: 20, max: 400 }), f.num('n', 'จำนวนวง', 5, { min: 1, max: 12 }), f.num('T', 'แผ่ถึงขอบใน (วินาที)', 4, { min: 0.5, max: 15, step: 0.5 }), f.num('v', 'แหล่งกำเนิดเคลื่อนที่ (0 = นิ่ง)', 0, { min: -0.9, max: 0.9, step: 0.1 }), f.color('accent'), f.name('คลื่นวงกลม')],
    code: (v, o) => {
      const n = Math.max(1, Math.round(N(v.n))), T = N(v.T) || 4, u = N(v.v);
      return { setup: [`const ${o} = s.group();`, `for (let i = 0; i < ${n}; i++) ${o}.append(s.circle(${N(v.x)}, ${N(v.y)}, 1, { fill: 'none', stroke: ${col(v.color)}, width: 2, 'data-i': i }));`, `s.loop(t => [...${o}.children].forEach((c, i) => {`, `  const q = (t / ${T} + i / ${n}) % 1;`, `  c.setAttribute('r', ${N(v.R)} * q); c.setAttribute('opacity', 1 - q);`,
        ...(u ? [`  c.setAttribute('cx', ${N(v.x)} - ${+(u * N(v.R)).toFixed(2)} * q);`] : []), `}));`] };
    },
  },
  pendulum: {
    cat: 'phys', icon: '🕰', label: 'ลูกตุ้ม', kw: 'pendulum แกว่ง', kind: ['el'], pt: XY,
    fields: [f.x(320, 'x', 'จุดแขวน x'), f.y(50, 'y', 'จุดแขวน y'), f.num('L', 'ความยาวเชือก', 200, { min: 20, max: 300 }), f.num('a', 'มุมแกว่ง (องศา)', 30, { min: 0, max: 90 }), f.num('T', 'คาบ (วินาที)', 2.5, { min: 0.3, max: 12, step: 0.1 }), f.num('r', 'ขนาดลูกตุ้ม', 14, { min: 2, max: 50 }), f.color('sun'), f.appear('fadeIn', 'soft'), f.sec(0.6), f.name('ลูกตุ้ม')],
    code: (v, o) => show(v, o, [`const ${o} = s.group();`, `${o}.append(s.line(${N(v.x)}, ${N(v.y)}, ${N(v.x)}, ${N(v.y) + N(v.L)}, { stroke: s.color.muted }), s.circle(${N(v.x)}, ${N(v.y) + N(v.L)}, ${N(v.r)}, { fill: ${col(v.color)} }));`, `s.loop(t => ${o}.setAttribute('transform', \`rotate(\${${N(v.a)} * Math.cos(2 * Math.PI * t / ${N(v.T) || 2.5})} ${N(v.x)} ${N(v.y)})\`));`]),
  },
  springMass: {
    cat: 'phys', icon: '🪀', label: 'มวลติดสปริง', kw: 'spring mass shm ฮาร์มอนิก', kind: ['el'], pt: XY, parts: { mass: ['มวล', ['el', 'd2', 'geo']] },
    fields: [f.x(100, 'x', 'จุดยึด x'), f.y(180, 'y', 'จุดยึด y'), f.sel('dir', 'แนว', 'h', { h: 'นอน', v: 'ตั้ง' }), f.num('L', 'ความยาวปกติ', 180, { min: 40, max: 400 }), f.num('A', 'แอมพลิจูด', 60, { min: 0, max: 200 }), f.num('T', 'คาบ (วินาที)', 2, { min: 0.3, max: 12, step: 0.1 }), f.num('m', 'ขนาดมวล', 44, { min: 10, max: 120 }), f.color('accent'), f.appear('fadeIn', 'soft'), f.sec(0.6), f.name('สปริง')],
    code: (v, o) => {
      const h = v.dir !== 'v', x = N(v.x), y = N(v.y), L = N(v.L), m = N(v.m), p = `p${o.slice(1)}`;
      return show(v, o, [`const ${o} = s.group(), ${p} = s.spring(${x}, ${y}, ${h ? x + L : x}, ${h ? y : y + L});`, `${o}.mass = s.rect(${h ? x + L : x - m / 2}, ${h ? y - m / 2 : y + L}, ${m}, ${m}, { fill: ${col(v.color)}, stroke: 'none' });`, `${o}.append(${p}, ${o}.mass);`,
        `s.loop(t => { const d = ${N(v.A)} * Math.cos(2 * Math.PI * t / ${N(v.T) || 2}); ${p}.set(${x}, ${y}, ${h ? `${x + L} + d, ${y}` : `${x}, ${y + L} + d`}); s.place(${o}.mass, ${h ? `${x + L + m / 2} + d, ${y}` : `${x}, ${y + L + m / 2} + d`}); });`]);
    },
  },
  projectile: {
    cat: 'phys', icon: '🏀', label: 'โพรเจกไทล์', kw: 'projectile ขว้าง ยิง', kind: ['el', 'd2', 'geo'], pt: XY,
    fields: [f.x(80, 'x', 'จุดยิง x'), f.y(300, 'y', 'จุดยิง y'), f.num('a', 'มุมยิง (องศา)', 50, { min: 1, max: 85 }), f.num('R', 'ระยะตก (พิกเซล)', 440, { min: -560, max: 560 }), f.bool('trail', 'ทิ้งรอยทาง', true), f.num('r', 'ขนาดลูก', 8, { min: 2, max: 30 }), f.color('sun'), f.sec(2), f.name('โพรเจกไทล์')],
    code: (v, o) => {
      const x = N(v.x), y = N(v.y), R = N(v.R), H = +(Math.abs(R) * Math.tan(N(v.a) * Math.PI / 180)).toFixed(2);
      return { setup: [`const ${o} = s.circle(${x}, ${y}, ${N(v.r)}, { fill: ${col(v.color)} });`, ...(v.trail ? [`s.trace(${o}, { color: ${col(v.color)}, dash: '3 6' });`] : [])],
        anim: `s.tween(${N(v.sec)}, u => s.place(${o}, ${x} + ${R} * u, ${y} - ${H} * u * (1 - u)), s.ease.linear)` };
    },
  },

  // ================= เคลื่อนไหว 2 มิติ =================
  moveTo: {
    cat: 'move', icon: '➡️', label: 'เลื่อนไปที่', kw: 'move shift', pt: XY,
    fields: [f.obj(TWO), f.x(480, 'x', 'ไปที่ x'), f.y(180, 'y', 'ไปที่ y'), f.sec(1), f.ease()],
    code: (v, o, c) => ({ setup: [], anim: `s.moveTo(${c.ref(v.obj)}, ${N(v.x)}, ${N(v.y)}, ${N(v.sec)}${ez(v)})` }),
  },
  moveAlong: {
    cat: 'move', icon: '🛤', label: 'เลื่อนไปตามเส้น', kw: 'move along path ทางเดิน',
    fields: [f.obj(TWO), f.obj(GEO, 'เส้นทาง (เส้น วงรี กราฟ)', 'path'), f.sec(2), f.ease()],
    code: (v, o, c) => ({ setup: [], anim: `s.moveAlong(${c.ref(v.obj)}, ${c.ref(v.path)}, ${N(v.sec)}${ez(v)})` }),
  },
  revolve: {
    cat: 'move', icon: '🔄', label: 'โคจรรอบจุด (วนตลอด)', kw: 'revolve circular หมุนรอบ วงกลม', pt: XY,
    fields: [f.obj(TWO), f.obj(TWO, 'รอบวัตถุ (ว่าง = รอบจุดด้านล่าง)', 'about', { opt: true }), f.x(320, 'x', 'จุดศูนย์กลาง x'), f.y(180, 'y', 'จุดศูนย์กลาง y'), f.num('r', 'รัศมี', 120, { min: 1, max: 310 }), f.num('period', 'รอบละ (วินาที) ติดลบ = ตามเข็ม', 4, { min: -20, max: 20, step: 0.5 })],
    code: (v, o, c) => {
      const T = N(v.period) || 4;
      if (v.about && c.ref(v.about)) return { setup: [`s.loop(t => { const [x, y] = s.center(${c.ref(v.about)}), a = 2 * Math.PI * t / ${T}; s.place(${c.ref(v.obj)}, x + ${N(v.r)} * Math.cos(a), y - ${N(v.r)} * Math.sin(a)); });`] };
      return { setup: [`s.revolve(${c.ref(v.obj)}, ${N(v.x)}, ${N(v.y)}, ${N(v.r)}, ${T});`] };
    },
  },
  rotate: {
    cat: 'move', icon: '↻', label: 'หมุน', kw: 'rotate องศา',
    fields: [f.obj(TWO), f.num('deg', 'กี่องศา (บวก = ทวนเข็ม)', 90, { min: -720, max: 720 }), f.sec(1), f.ease()],
    code: (v, o, c) => ({ setup: [], anim: `s.rotate(${c.ref(v.obj)}, ${N(v.deg)}, ${N(v.sec)}${v.ease && v.ease !== 'inOut' ? `, { e: s.ease.${v.ease} }` : ''})` }),
  },
  spin: {
    cat: 'move', icon: '🌀', label: 'หมุนรอบตัวเอง (วนตลอด)', kw: 'spin rotating',
    fields: [f.obj(TWO), f.num('deg', 'องศาต่อวินาที', 90, { min: -720, max: 720 })],
    code: (v, o, c) => ({ setup: [`s.spin(${c.ref(v.obj)}, ${N(v.deg)});`] }),
  },
  scaleTo: {
    cat: 'move', icon: '🔎', label: 'ย่อ / ขยาย', kw: 'scale resize ขนาด',
    fields: [f.obj(TWO), f.num('k', 'เป็นกี่เท่าของเดิม', 2, { min: 0.1, max: 8, step: 0.1 }), f.sec(0.8), f.ease()],
    code: (v, o, c) => ({ setup: [], anim: `s.scaleTo(${c.ref(v.obj)}, ${N(v.k)}, ${N(v.sec)}${ez(v)})` }),
  },
  swap: {
    cat: 'move', icon: '🔀', label: 'สลับที่กัน', kw: 'swap',
    fields: [f.obj(TWO, 'ชิ้นที่ 1'), f.obj(TWO, 'ชิ้นที่ 2', 'obj2'), f.sec(1)],
    code: (v, o, c) => ({ setup: [], anim: `s.swap(${c.ref(v.obj)}, ${c.ref(v.obj2)}, ${N(v.sec)})` }),
  },
  morph: {
    cat: 'move', icon: '🦋', label: 'แปลงร่างเป็นอีกรูป', kw: 'morph transform เปลี่ยนรูป', help: 'สร้างรูปปลายทางไว้ก่อน แล้วตั้งวิธีปรากฏเป็น "ซ่อนไว้ก่อน"',
    fields: [f.obj(TWO, 'จากรูป'), f.obj(TWO, 'เป็นรูป', 'obj2'), f.sec(1.2)],
    code: (v, o, c) => ({ setup: [], anim: `s.morph(${c.ref(v.obj)}, ${c.ref(v.obj2)}, ${N(v.sec)})` }),
  },
  follow: {
    cat: 'move', icon: '🧲', label: 'ติดตามวัตถุอื่นตลอด', kw: 'follow attach ป้ายชื่อ',
    fields: [f.obj(TWO, 'ให้สิ่งนี้'), f.obj(TWO, 'ตามสิ่งนี้', 'obj2'), f.num('dx', 'ห่างแนวนอน', 0, { min: -200, max: 200 }), f.num('dy', 'ห่างแนวตั้ง (ลบ = อยู่เหนือ)', -30, { min: -200, max: 200 })],
    code: (v, o, c) => ({ setup: [`s.follow(${c.ref(v.obj)}, ${c.ref(v.obj2)}, ${N(v.dx)}, ${N(v.dy)});`] }),
  },
  trace: {
    cat: 'move', icon: '〽️', label: 'ทิ้งรอยทาง', kw: 'trace path รอย', kind: ['el', 'd2'], help: 'วางบล็อกนี้ไว้ก่อนบล็อกที่ทำให้วัตถุเคลื่อนที่',
    fields: [f.obj(TWO), f.color('accent'), f.w(), f.num('max', 'ยาวแค่ไหน (จำนวนจุด)', 600, { min: 20, max: 2000, step: 10 }), f.name('รอยทาง')],
    code: (v, o, c) => ({ setup: [`const ${o} = s.trace(${c.ref(v.obj)}, { color: ${col(v.color)}, width: ${N(v.w) || 2}, max: ${N(v.max) || 600} });`] }),
  },
  nextTo: {
    cat: 'move', icon: '📎', label: 'วางไว้ข้างๆ (ทันที)', kw: 'nextTo align จัดตำแหน่ง',
    fields: [f.obj(TWO, 'ย้ายสิ่งนี้'), f.obj(ANY, 'ไปข้างสิ่งนี้', 'obj2'), f.sel('dir', 'ด้าน', 'right', DIRS), f.num('gap', 'ห่างกัน', 12, { min: 0, max: 200 })],
    code: (v, o, c) => ({ setup: [`s.nextTo(${c.ref(v.obj)}, ${c.ref(v.obj2)}, '${v.dir}', ${N(v.gap)});`] }),
  },

  // ================= ปรากฏ / หายไป =================
  fadeIn: {
    cat: 'inout', icon: '🌤️', label: 'แสดงวัตถุ (ที่ซ่อนไว้)', kw: 'fade in appear show',
    fields: [f.obj(ANY), f.sel('fx', 'วิธี', 'fadeIn', Object.fromEntries(['fadeIn', 'grow', 'draw', 'write', 'spinIn', 'left', 'right', 'up', 'down'].map(a => [a, APPEAR[a]]))), f.sec(0.6)],
    code: (v, o, c) => { const r = show({ appear: v.fx, sec: v.sec }, c.ref(v.obj), []); return { ...r, setup: v.fx === 'fadeIn' ? [] : [`s.show(${c.ref(v.obj)});`] }; },
  },
  fadeOut: {
    cat: 'inout', icon: '🌫️', label: 'ทำให้หายไป', kw: 'fade out hide ซ่อน ลบ',
    fields: [f.obj(ANY), f.sel('fx', 'วิธี', 'fadeOut', { fadeOut: 'จางหาย', undraw: 'ลบเส้นย้อนกลับ', shrink: 'หดจนหาย', left: 'เลื่อนออกซ้าย', right: 'เลื่อนออกขวา', up: 'เลื่อนออกบน', down: 'เลื่อนออกล่าง' }), f.sec(0.5)],
    code: (v, o, c) => ({ setup: [], anim: v.fx in DIRS ? `s.slideOut(${c.ref(v.obj)}, '${v.fx}', ${N(v.sec)})` : `s.${v.fx || 'fadeOut'}(${c.ref(v.obj)}, ${N(v.sec)})` }),
  },
  seqIn: {
    cat: 'inout', icon: '🎞', label: 'แสดงหลายชิ้นไล่ทีละชิ้น', kw: 'stagger lagged',
    fields: [f.objs('เลือกวัตถุ (ที่ซ่อนไว้)'), f.sel('fx', 'วิธี', 'fadeIn', Object.fromEntries(['fadeIn', 'grow', 'draw', 'write', 'spinIn'].map(a => [a, APPEAR[a]]))), f.num('lag', 'ห่างกัน (วินาที)', 0.2, { min: 0, max: 3, step: 0.05 }), f.sec(0.6)],
    code: (v, o, c) => ({ setup: [], anim: `s.stagger([${c.list(v.objs).join(', ')}], el => s.${v.fx}(s.show(el), ${N(v.sec)}), ${N(v.lag)})` }),
  },
  clear: {
    cat: 'inout', icon: '🧹', label: 'ล้างจอ (ทุกอย่างที่วาดไว้)', kw: 'clear erase all ลบทั้งหมด',
    fields: [f.objs('ยกเว้น (เก็บไว้)'), f.sec(0.6)],
    code: (v, o, c) => { const a = c.before(v.objs); return { setup: [], anim: a.length ? `s.all(${a.map(e => `s.fadeOut(${e}, ${N(v.sec)})`).join(', ')})` : null }; },
  },

  // ================= เน้น =================
  indicate: emph('🔆', 'เรืองแสงวูบหนึ่ง', 'indicate', [f.color('sun'), f.num('k', 'ขยาย (เท่า)', 1.2, { min: 1, max: 3, step: 0.1 }), f.sec(0.8)], (v, r) => `s.indicate(${r}, { color: ${col(v.color)}, scale: ${N(v.k)}, dur: ${N(v.sec)} })`),
  flash: emph('💥', 'แสงวาบรอบๆ', 'flash', [f.color('sun'), f.num('r', 'ขนาด', 36, { min: 5, max: 150 }), f.sec(0.6)], (v, r) => `s.flash(${r}, { color: ${col(v.color)}, r: ${N(v.r)}, dur: ${N(v.sec)} })`),
  circumscribe: emph('⭕', 'วาดกรอบล้อมแล้วหายไป', 'circumscribe', [f.color('sun'), f.bool('circle', 'เป็นวงรี'), f.sec(1.2)], (v, r) => `s.circumscribe(${r}, { color: ${col(v.color)}, dur: ${N(v.sec)}${v.circle ? ', circle: true' : ''} })`),
  wiggle: emph('👋', 'ส่ายไปมา', 'wiggle', [f.sec(1)], (v, r) => `s.wiggle(${r}, ${N(v.sec)})`),
  focus: emph('🔦', 'วงแสงหดเข้าหา', 'focus', [f.sec(0.8)], (v, r) => `s.focus(${r}, { dur: ${N(v.sec)} })`),
  passFlash: emph('⚡', 'แสงวิ่งไปตามเส้น', 'passing flash', [f.color('sun'), f.num('w', 'ความหนา', 5, { min: 1, max: 14 }), f.sec(1)], (v, r) => `s.passFlash(${r}, { color: ${col(v.color)}, width: ${N(v.w)}, dur: ${N(v.sec)} })`),
  recolor: emph('🎨', 'เปลี่ยนสี', 'recolor', [f.color('warn'), f.sec(0.5)], (v, r) => `s.recolor(${r}, ${col(v.color)}, ${N(v.sec)})`, true),
  pulse: {
    cat: 'emph', icon: '💓', label: 'กะพริบ (วนตลอด)', kw: 'pulse blink',
    fields: [f.obj(ANY), f.num('period', 'จังหวะละ (วินาที)', 1.2, { min: 0.2, max: 8, step: 0.1 })],
    code: (v, o, c) => ({ setup: [`s.pulse(${c.ref(v.obj)}, ${N(v.period) || 1.2});`] }),
  },
  boxed: {
    cat: 'emph', icon: '🔲', label: 'ตีกรอบ / ขีดเส้นใต้ / กากบาท', kw: 'box underline cross คำตอบ', kind: ['el', 'd2'],
    fields: [f.obj(ANY), f.sel('type', 'แบบ', 'box', { box: 'กรอบ', underline: 'ขีดเส้นใต้', cross: 'กากบาท' }), f.color('sun'), f.appear('draw', 'line'), f.sec(0.8), f.name('กรอบ')],
    code: (v, o, c) => show(v, o, [`const ${o} = s.${v.type}(${c.ref(v.obj)}, { stroke: ${col(v.color)} });`]),
  },

  // ================= กล้อง 2 มิติ =================
  zoom: {
    cat: 'cam', icon: '🔍', label: 'ซูมไปที่จุด', kw: 'zoom camera', pt: XY,
    fields: [f.x(320, 'x', 'เล็งที่ x'), f.y(180, 'y', 'เล็งที่ y'), f.num('k', 'ขยาย (เท่า)', 2, { min: 0.2, max: 12, step: 0.1 }), f.sec(1.5), f.ease('smooth')],
    code: v => ({ setup: [], anim: `s.zoom(${N(v.x)}, ${N(v.y)}, ${N(v.k) || 1}, ${N(v.sec)}${ez(v, 'smooth')})` }),
  },
  pan: {
    cat: 'cam', icon: '🎥', label: 'แพลนกล้อง (ไม่ซูม)', kw: 'pan camera', pt: XY,
    fields: [f.x(420, 'x', 'ไปที่ x'), f.y(180, 'y', 'ไปที่ y'), f.sec(1.5)],
    code: v => ({ setup: [], anim: `s.pan(${N(v.x)}, ${N(v.y)}, ${N(v.sec)})` }),
  },
  fit: {
    cat: 'cam', icon: '🖼️', label: 'ซูมให้เห็นวัตถุพอดีจอ', kw: 'fit camera',
    fields: [f.objs('เลือกวัตถุ'), f.num('pad', 'เว้นขอบ', 40, { min: 0, max: 150 }), f.sec(1.5)],
    code: (v, o, c) => ({ setup: [], anim: `s.fit([${c.list(v.objs).join(', ')}], { pad: ${N(v.pad)}, dur: ${N(v.sec)} })` }),
  },
  camFollow: {
    cat: 'cam', icon: '🏎', label: 'กล้องตามวัตถุตลอด', kw: 'camera follow',
    fields: [f.obj(TWO), f.num('k', 'ขยาย (เท่า)', 2, { min: 0.2, max: 12, step: 0.1 }), f.sec(1.2)],
    code: (v, o, c) => ({ setup: [], anim: `s.camFollow(${c.ref(v.obj)}, ${N(v.k) || 1}, ${N(v.sec)})` }),
  },
  pin: {
    cat: 'film', icon: '📌', label: 'ติดฟิล์มหน้ากล้อง (อยู่นิ่งบนจอ)', kw: 'pin fixed in frame hud overlay manim ฟิล์ม ติดจอ ไม่ขยับตามกล้อง', help: 'ฉากหลังเลื่อน/ซูม/หมุนกล้องได้ตามปกติ แต่ของที่ติดฟิล์มจะอยู่ที่เดิมบนจอเสมอ และอยู่หน้าสุด (เหมือน fixed in frame ของ Manim)',
    fields: [f.objs('เลือกวัตถุที่จะติดฟิล์ม')],
    code: (v, o, c) => ({ setup: [`s.pin(${c.list(v.objs).join(', ')});`] }),
  },
  resetCam: {
    cat: 'cam', icon: '↩️', label: 'กล้องกลับมุมปกติ', kw: 'reset camera',
    fields: [f.sec(1.5)],
    code: v => ({ setup: [], anim: `s.resetCam(${N(v.sec)})` }),
  },

  // ================= เวลาและตัวแปร =================
  wait: {
    cat: 'time', icon: '⏸️', label: 'รอ', kw: 'wait pause หยุด',
    fields: [f.sec(1, 'รอ (วินาที)')],
    code: v => ({ setup: [], anim: `s.wait(${N(v.sec)})` }),
  },
  tracker: {
    cat: 'time', icon: '🎚', label: 'ตัวแปร (ค่าที่เปลี่ยนได้)', kw: 'tracker variable value', kind: ['var'],
    fields: [f.num('v', 'ค่าเริ่มต้น', 0, { step: 0.1 }), { ...f.name('ตัวแปร'), adv: false }],
    code: (v, o) => ({ setup: [`const ${o} = s.tracker(${N(v.v)});`] }),
  },
  trackerTo: {
    cat: 'time', icon: '📶', label: 'เปลี่ยนค่าตัวแปร', kw: 'tracker to',
    fields: [f.obj(['var'], 'ตัวแปร'), f.num('v', 'เป็นค่า', 10, { step: 0.1 }), f.sec(2), f.ease()],
    code: (v, o, c) => ({ setup: [], anim: `${c.ref(v.obj)}.to(${N(v.v)}, ${N(v.sec)}${ez(v)})` }),
  },
  live: {
    cat: 'time', icon: '🔢', label: 'ป้ายแสดงค่าตัวแปร', kw: 'live number label', kind: ['el', 'd2', 'text'], pt: XY, help: 'สูตร: ใช้ k แทนค่าตัวแปร เช่น k^2 หรือ 9.8k',
    fields: [f.obj(['var'], 'ตัวแปร'), { k: 'fmt', label: 'รูปแบบ ({v} = ตัวเลข)', t: 'text', d: 't = {v} s', wide: true }, f.expr('expr', 'ค่าที่แสดง', 'k', ['k']), f.num('dec', 'ทศนิยม (ตำแหน่ง)', 1, { min: 0, max: 6 }), f.x(320), f.y(40), f.num('size', 'ขนาด', 22, { min: 8, max: 80 }), f.color('good'), f.name('ป้ายค่า')],
    code: (v, o, c) => ({ setup: [`const ${o} = s.text(${N(v.x)}, ${N(v.y)}, '', { size: ${N(v.size)}, color: ${col(v.color)} });`, `s.live(${o}, () => { const k = ${c.ref(v.obj)}.value; return ${fmtNum(v.fmt, `(${X(v.expr, ['k'])})`, v.dec)}; });`] }),
  },
  bind: {
    cat: 'time', icon: '🔗', label: 'ผูกวัตถุกับตัวแปร', kw: 'bind updater always', help: 'พอค่าตัวแปรเปลี่ยน วัตถุจะขยับตามสูตร · k = ค่าตัวแปร',
    fields: [f.obj(TWO), f.obj(['var'], 'ตัวแปร', 'v'), f.sel('prop', 'เปลี่ยน', 'x', { x: 'ตำแหน่ง x', y: 'ตำแหน่ง y', scale: 'ขนาด (เท่า)', rot: 'มุมหมุน (องศา)', op: 'ความทึบ 0–1' }), f.expr('expr', 'เท่ากับ', '100 + 40k', ['k'])],
    code: (v, o, c) => {
      const e = c.ref(v.obj), q = X(v.expr, ['k']);
      const act = { x: `s.place(${e}, ${q}, s.center(${e})[1])`, y: `s.place(${e}, s.center(${e})[0], ${q})`, scale: `${e}.style.scale = ${q}`, rot: `${e}.style.rotate = -(${q}) + 'deg'`, op: `${e}.style.opacity = ${q}` }[v.prop];
      return { setup: [...(v.prop === 'scale' || v.prop === 'rot' ? [`${e}.style.transformBox = 'fill-box'; ${e}.style.transformOrigin = 'center';`] : []), `s.always(() => { const k = ${c.ref(v.v)}.value; ${act}; });`] };
    },
  },

  // ================= โค้ดเอง =================
  custom: {
    cat: 'code', icon: '🧩', label: 'โค้ดของฉัน', kw: 'custom code javascript เขียนเอง', kind: [],
    help: 's = เวที · v = มุมมอง 3 มิติ · ใช้ชื่อวัตถุจากบล็อกอื่นได้ (ดูป้าย o1, o2 … บนหัวบล็อก) · ตัวแปรที่ประกาศด้วย const ที่นี่ บล็อกถัดๆ ไปเลือกใช้ได้',
    fields: [{ k: 'code', label: '', t: 'code', d: "const c = s.circle(320, 180, 30, { fill: s.color.good });\nawait s.grow(c);", wide: true }, f.name('โค้ดของฉัน')],
    code: v => ({ setup: String(v.code ?? '').replace(/\s+$/, '').split('\n') }),
  },

  // ================= 3 มิติ: ฉากและกล้อง =================
  view3d: {
    cat: 'cam3', icon: '🧊', label: 'ฉาก 3 มิติ (มุมมองเริ่มต้น)', kw: 'view3d camera', kind: ['v3'], help: 'ลากบนภาพเพื่อหมุนดู แล้วกด "ใช้มุมนี้"',
    fields: [f.num('yaw', 'หมุนซ้าย-ขวา (องศา)', -35, { min: -180, max: 180 }), f.num('pitch', 'ก้มมองลง (องศา)', 20, { min: -90, max: 90 }), f.num('scale', 'ซูม (พิกเซลต่อ 1 หน่วย)', 120, { min: 5, max: 400 }), f.num('persp', 'ความลึก (0 = แบน, 4–8 = ใกล้ใหญ่ไกลเล็ก)', 0, { min: 0, max: 12, step: 0.5 }), f.num('roll', 'เอียงจอ (องศา)', 0, { min: -180, max: 180, adv: true }), f.p3('at', 'จุดที่กล้องเล็ง', [0, 0, 0], { adv: true }), f.x(320, 'x', 'จุดศูนย์กลางบนจอ x'), f.y(185, 'y', 'จุดศูนย์กลางบนจอ y')].map(q => (['x', 'y'].includes(q.k) ? { ...q, adv: true } : q)),
    code: (v, o, c) => ({ setup: [`const ${c.vname} = s.view3d(${O({ x: N(v.x) === 320 ? null : N(v.x), y: N(v.y) === 185 ? null : N(v.y), scale: N(v.scale) || 1, yaw: N(v.yaw), pitch: N(v.pitch), roll: N(v.roll) || null, at: (v.at || []).some(q => N(q)) ? P(v.at) : null, persp: N(v.persp) || null }, '')});`] }),
  },
  cam3: {
    cat: 'cam3', v3: true, icon: '🎥', label: 'เลื่อน/หมุน/ซูมกล้อง', kw: 'camera rotate zoom มุมกล้อง', help: 'ลากบนภาพให้ได้มุมที่ต้องการ แล้วกด "ใช้มุมนี้"',
    fields: [f.num('yaw', 'หมุนซ้าย-ขวา (องศา)', 30, { min: -360, max: 360 }), f.num('pitch', 'ก้มมองลง (องศา)', 25, { min: -90, max: 90 }), f.num('scale', 'ซูม (พิกเซลต่อ 1 หน่วย)', 160, { min: 1, max: 1000 }), f.sel('aim', 'เล็งที่', 'keep', { keep: 'ที่เดิม', point: 'จุด', obj: 'วัตถุ (ตามต่อไป)' }), f.p3('at', 'จุดที่เล็ง', [0, 0, 0], { when: v => v.aim === 'point' }), f.obj(['o3'], 'วัตถุที่เล็ง', 'obj', { when: v => v.aim === 'obj' }), f.num('roll', 'เอียงจอ (องศา)', '', { opt: true, adv: true }), f.sec(3)],
    code: (v, o, c) => ({ setup: [], anim: `${c.view}.camera(${O({ yaw: N(v.yaw), pitch: N(v.pitch), scale: N(v.scale) || 1, at: v.aim === 'point' ? P(v.at) : v.aim === 'obj' ? c.ref(v.obj) : null, roll: has(v.roll) ? N(v.roll) : null }, '')}, ${N(v.sec)})` }),
  },
  camSpin: {
    cat: 'cam3', v3: true, icon: '🎠', label: 'กล้องหมุนรอบฉากตลอด', kw: 'spin camera orbit',
    fields: [f.num('deg', 'องศาต่อวินาที', 15, { min: -120, max: 120 })],
    code: (v, o, c) => ({ setup: [`${c.view}.spin(${N(v.deg)});`] }),
  },
  camFollow3: {
    cat: 'cam3', v3: true, icon: '🛰', label: 'กล้องตามวัตถุ 3 มิติ', kw: 'follow camera',
    fields: [f.obj(['o3'])],
    code: (v, o, c) => ({ setup: [`${c.view}.follow(${c.ref(v.obj)});`] }),
  },

  // ================= 3 มิติ: วัตถุ =================
  ball: {
    cat: 'obj3', v3: true, icon: '🔴', label: 'ลูกทรงกลม (มีแสงเงา)', kw: 'ball sphere planet ดาว', kind: ['el', 'o3'], pt: [['p']], sp: '3d',
    fields: [f.p3('p', 'ตำแหน่ง x, y, z (z = ขึ้น)'), f.num('r', 'รัศมี', 0.25, { min: 0.02, max: 2, step: 0.01 }), f.num('glow', 'แสงเรือง (เท่าของรัศมี)', 0, { min: 0, max: 6, step: 0.5 }), f.color('sun'), f.appear('fadeIn', 'soft'), f.sec(0.6), f.name('ลูกทรงกลม')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.view}.ball(${P(v.p)}, ${N(v.r) || 0.1}, { color: ${col(v.color)}${N(v.glow) ? `, glow: ${N(v.glow)}` : ''} });`]),
  },
  globe: {
    cat: 'obj3', v3: true, icon: '🌍', label: 'ลูกโลก (หมุนได้ มีกลางวัน-กลางคืน)', kw: 'globe earth โลก', kind: ['el', 'o3', 'globe'], pt: [['p']], sp: '3d',
    fields: [f.p3('p', 'ตำแหน่ง x, y, z'), f.num('r', 'รัศมี', 1, { min: 0.05, max: 3, step: 0.05 }), f.num('tilt', 'แกนเอียง (องศา)', 23.5, { min: -180, max: 180, step: 0.5 }), f.num('spin', 'หมุน (องศาต่อวินาที)', 20, { min: -180, max: 180 }), f.bool('axis', 'แสดงแกนหมุน', true), f.sel('light', 'แสงอาทิตย์จาก', 'none', { none: 'ไม่มี (สว่างทั้งลูก)', point: 'จุด', obj: 'วัตถุ' }), f.p3('sun', 'ตำแหน่งดวงอาทิตย์', [8, 0, 0], { when: v => v.light === 'point' }), f.obj(['o3'], 'ดวงอาทิตย์', 'src', { when: v => v.light === 'obj' }), f.bool('grid', 'เส้นละติจูด-ลองจิจูด', true, { adv: true }), f.num('rot', 'เริ่มหมุนที่ (องศา)', -100, { min: -360, max: 360, adv: true }), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('โลก')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.view}.globe(${N(v.r) || 1}${O({ at: P(v.p), tilt: N(v.tilt) || null, rot: N(v.rot) || null, axis: v.axis ? 'true' : null, grid: v.grid ? null : '!1', light: v.light === 'point' ? P(v.sun) : v.light === 'obj' ? c.ref(v.src) : null })});`, ...(N(v.spin) ? [`${o}.spin(${N(v.spin)});`] : [])]),
  },
  surfPoint: {
    cat: 'obj3', v3: true, icon: '📍', label: 'จุดบนผิวโลก (ละติจูด ลองจิจูด)', kw: 'place on globe observer ผู้สังเกต', kind: ['el', 'o3'],
    fields: [f.obj(['globe'], 'ลูกโลก', 'globe'), f.num('lat', 'ละติจูด', 13.75, { min: -90, max: 90, step: 0.25 }), f.num('lon', 'ลองจิจูด', 100.5, { min: -180, max: 180, step: 0.5 }), { k: 'label', label: 'ป้ายชื่อ', t: 'text', d: 'กรุงเทพฯ' }, f.color('warn'), f.appear('fadeIn', 'soft'), f.sec(0.5), f.name('จุดบนโลก')],
    code: (v, o, c) => {
      const pos = `${c.ref(v.globe)}.pos(${N(v.lon)}, ${N(v.lat)}, 0.01)`, l = `l${o.slice(1)}`;
      return show(v, o, [`const ${o} = ${c.view}.point(${pos}, { r: 5, fill: ${col(v.color)} });`, ...(v.label ? [`const ${l} = ${c.view}.text(() => ${o}.at, ${S(v.label)}, { size: 14, dy: -14, color: ${col(v.color)} });`] : []),
        `s.loop(() => { ${o}.at = ${pos}; ${o}.update3d(); ${v.label ? `${l}.update3d(); ` : ''}const back = ${c.view}.project(${o}.at)[2] < ${c.view}.project(${c.ref(v.globe)}.at)[2]; ${o}.setAttribute('opacity', back ? 0.15 : 1);${v.label ? ` ${l}.setAttribute('opacity', back ? 0 : 1);` : ''} });`]);
    },
  },
  sphere3: {
    cat: 'obj3', v3: true, icon: '🫧', label: 'ทรงกลมโปร่ง', kw: 'sphere celestial', kind: ['el', 'o3'], pt: [['p']], sp: '3d',
    fields: [f.p3('p', 'ตำแหน่ง x, y, z'), f.num('r', 'รัศมี', 1, { min: 0.05, max: 3, step: 0.05 }), f.bool('eq', 'มีเส้นศูนย์สูตร', true), f.color('line'), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('ทรงกลม')],
    code: (v, o, c) => show(v, o, v.eq ? [`const ${o} = s.group();`, `${o}.append(${c.view}.sphere(${N(v.r)}, { at: ${P(v.p)}, stroke: ${col(v.color)} }), ${c.view}.circle(${P(v.p)}, [0, 0, 1], ${N(v.r)}, { stroke: ${col(v.color)}, about: ${P(v.p)} }));`, `${o}.at = ${P(v.p)};`] : [`const ${o} = ${c.view}.sphere(${N(v.r)}, { at: ${P(v.p)}, stroke: ${col(v.color)} });`]),
  },
  skyDome: {
    cat: 'obj3', v3: true, icon: '🌐', label: 'ทรงกลมท้องฟ้า (ทิศ ขอบฟ้า ขั้วฟ้า)', kw: 'celestial sphere horizon zenith ขอบฟ้า จุดเหนือศีรษะ', kind: ['el'],
    help: 'ทิศเหนือ = แกน x · ทิศตะวันตก = แกน y · เหนือศีรษะ = แกน z',
    fields: [f.num('lat', 'ละติจูดผู้สังเกต', 15, { min: -90, max: 90 }), f.num('r', 'รัศมี', 1.2, { min: 0.3, max: 2, step: 0.05 }), f.bool('eq', 'เส้นศูนย์สูตรฟ้า + ขั้วฟ้า', true), f.bool('mer', 'เส้นเมริเดียน'), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('ท้องฟ้า')],
    code: (v, o, c) => {
      const V = c.view, r = N(v.r) || 1, L = N(v.lat), w = +(r * 1.12).toFixed(3), sgn = L < 0 ? -1 : 1;
      return show(v, o, [`const ${o} = s.group();`, `${o}.append(${V}.sphere(${r}), ${V}.circle([0, 0, 0], [0, 0, 1], ${r}, { stroke: s.color.good }));`,
        `for (const [p, n] of [[[${w}, 0, 0], 'N'], [[0, ${-w}, 0], 'E'], [[${-w}, 0, 0], 'S'], [[0, ${w}, 0], 'W'], [[0, 0, ${w}], 'Z']]) ${o}.append(${V}.text(p, n, { size: 15, color: s.color.good }));`,
        ...(v.eq ? [`${o}.append(${V}.circle([0, 0, 0], s.sph(1, 0, ${L}), ${r}, { stroke: s.color.warn }), ${V}.line([0, 0, 0], s.sph(${sgn * r}, 0, ${L}), { stroke: s.color.warn, width: 1.5, dash: '5 5' }), ${V}.text(s.sph(${sgn * w}, 0, ${L}), '${L < 0 ? 'ขั้วฟ้าใต้' : 'ขั้วฟ้าเหนือ'}', { size: 13, color: s.color.warn }));`] : []),
        ...(v.mer ? [`${o}.append(${V}.circle([0, 0, 0], [0, 1, 0], ${r}, { stroke: s.color.muted }));`] : [])]);
    },
  },
  solid: {
    cat: 'obj3', v3: true, icon: '🍩', label: 'ทรงตันสำเร็จรูป', kw: 'torus cylinder cone mobius โดนัท กรวย ทรงกระบอก หลุมโน้มถ่วง', kind: ['el'],
    fields: [f.sel('shape', 'รูปทรง', 'donut', Object.fromEntries(Object.entries(SOLIDS).map(([k, a]) => [k, a[0]]))), palF, f.num('op', 'ความทึบ', 0.92, { min: 0.1, max: 1, step: 0.05 }), f.num('n', 'ความละเอียด', 22, { min: 6, max: 40, adv: true }), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('ทรงตัน')],
    code: (v, o, c) => { const q = SOLIDS[v.shape] || SOLIDS.donut; return show(v, o, [`const ${o} = ${c.view}.param(${q[1]}, ${O({ u: q[2], v: q[3], n: N(v.n) || 22, m: v.shape === 'mobius' ? 6 : null, colors: (PAL[v.pal] || [])[1], opacity: N(v.op) }, '')});`]); },
  },
  cube: {
    cat: 'obj3', v3: true, icon: '📦', label: 'กล่อง / ลูกบาศก์ (โครงเส้น)', kw: 'cube box', kind: ['el'],
    fields: [f.p3('p', 'จุดกึ่งกลาง x, y, z'), f.p3('size', 'กว้าง ยาว สูง', [1, 1, 1]), f.color('accent'), f.w(), f.appear('draw', 'line'), f.sec(1), f.name('กล่อง')],
    code: (v, o, c) => {
      const [a, b, h] = [0, 1, 2].map(i => N(v.size?.[i]) / 2), [x, y, z] = [0, 1, 2].map(i => N(v.p?.[i]));
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * a, y + j * b]), st = `{ stroke: ${col(v.color)}, width: ${N(v.w) || 2} }`;
      return show(v, o, [`const ${o} = s.group();`, `[${q.map(p => `[${p.join(', ')}]`).join(', ')}].forEach(([x, y], i, q) => {`, `  const [X, Y] = q[(i + 1) % 4];`, `  ${o}.append(${c.view}.line([x, y, ${z - h}], [X, Y, ${z - h}], ${st}), ${c.view}.line([x, y, ${z + h}], [X, Y, ${z + h}], ${st}), ${c.view}.line([x, y, ${z - h}], [x, y, ${z + h}], ${st}));`, `});`]);
    },
  },
  tesseract: {
    cat: 'obj3', v3: true, icon: '🧿', label: 'ลูกบาศก์ 4 มิติ (เทสเซอแรกต์)', kw: 'tesseract 4d hypercube', kind: ['el', 'tess'],
    fields: [f.num('size', 'ขนาด', 0.7, { min: 0.2, max: 1.5, step: 0.05 }), f.sel('dims', 'เริ่มจาก', '4', { 0: 'จุด (0 มิติ)', 1: 'เส้น (1 มิติ)', 2: 'สี่เหลี่ยม (2 มิติ)', 3: 'ลูกบาศก์ (3 มิติ)', 4: '4 มิติ' }), f.num('xw', 'หมุนในระนาบ xw (องศา/วินาที)', 40, { min: -180, max: 180 }), f.num('yz', 'หมุนในระนาบ yz (องศา/วินาที)', 0, { min: -180, max: 180 }), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('4 มิติ')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.view}.tesseract({ size: ${N(v.size) || 0.7}, dims: ${N(v.dims)} });`, ...(N(v.xw) || N(v.yz) ? [`${o}.spin(${O({ xw: N(v.xw) || null, yz: N(v.yz) || null }, '')});`] : [])]),
  },
  blackhole: {
    cat: 'obj3', v3: true, icon: '🕳', label: 'หลุมดำ + จานพอกพูนมวล', kw: 'black hole accretion', kind: ['el'],
    fields: [f.p3('p', 'ตำแหน่ง x, y, z'), f.num('r', 'ขนาด', 0.2, { min: 0.05, max: 0.6, step: 0.01 }), f.num('inner', 'ขอบในของจาน (เท่า)', 3, { min: 1.5, max: 6, step: 0.1 }), f.num('outer', 'ขอบนอกของจาน (เท่า)', 8, { min: 3, max: 16, step: 0.5 }), f.num('speed', 'ความเร็วหมุน', 1, { min: 0, max: 5, step: 0.1 }), f.appear('fadeIn', 'soft'), f.sec(1.2), f.name('หลุมดำ')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.view}.blackhole({ r: ${N(v.r) || 0.2}, at: ${P(v.p)}, inner: ${N(v.inner)}, outer: ${N(v.outer)}, speed: ${N(v.speed)} });`]),
  },

  // ================= 3 มิติ: จุด เส้น ป้าย =================
  axes3: {
    cat: 'line3', v3: true, icon: '📐', label: 'แกน x y z', kw: 'axes', kind: ['el'],
    fields: [f.num('len', 'ความยาว', 1.3, { min: 0.2, max: 4, step: 0.1 }), { k: 'names', label: 'ชื่อแกน (คั่นด้วย ,)', t: 'text', d: 'x, y, z' }, f.appear('fadeIn', 'soft2'), f.sec(0.8), f.name('แกน')],
    code: (v, o, c) => { const n = String(v.names || '').split(',').map(q => q.trim()); return show(v, o, [`const ${o} = ${c.view}.axes(${N(v.len) || 1.3}, [${[0, 1, 2].map(i => S(n[i] || '')).join(', ')}]);`]); },
  },
  point3: {
    cat: 'line3', v3: true, icon: '🔵', label: 'จุด', kw: 'point', kind: ['el', 'o3'], pt: [['p']], sp: '3d',
    fields: [f.p3('p', 'ตำแหน่ง x, y, z', [0.8, 0, 0.5]), f.num('r', 'ขนาด (พิกเซล)', 6, { min: 1, max: 30 }), f.color('sun'), f.appear('grow', 'shape'), f.sec(0.5), f.name('จุด')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.view}.point(${P(v.p)}, { r: ${N(v.r)}, fill: ${col(v.color)} });`]),
  },
  line3: {
    cat: 'line3', v3: true, icon: '↗️', label: 'เส้น / ลูกศร', kw: 'line arrow vector', kind: ['el'], pt: [['p1'], ['p2']], sp: '3d',
    fields: [f.p3('p1', 'จุดเริ่ม x, y, z'), f.p3('p2', 'จุดปลาย x, y, z', [1, 0.5, 0.8]), f.bool('arrow', 'มีหัวลูกศร', true), f.color('accent'), f.w(), f.dashed(), f.appear('draw', 'line'), f.sec(0.8), f.name('เส้น')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.view}.${v.arrow ? 'arrow' : 'line'}(${P(v.p1)}, ${P(v.p2)}${line(v)});`]),
  },
  circle3: {
    cat: 'line3', v3: true, icon: '⭕', label: 'วงกลม / วงโคจรในอวกาศ', kw: 'circle orbit equator', kind: ['el'], pt: [['p']], sp: '3d',
    fields: [f.p3('p', 'ศูนย์กลาง x, y, z'), f.num('r', 'รัศมี', 1, { min: 0.05, max: 4, step: 0.05 }), f.num('inc', 'เอียงจากแนวราบ (องศา)', 0, { min: -90, max: 90 }), f.bool('solid', 'เส้นทึบทั้งวง (ไม่ประด้านหลัง)'), f.color('line'), f.w(), f.appear('draw', 'line'), f.sec(1), f.name('วงกลม')],
    code: (v, o, c) => { const i = N(v.inc); return show(v, o, [`const ${o} = ${c.view}.circle(${P(v.p)}, ${i ? `s.sph(1, 0, ${90 - i})` : '[0, 0, 1]'}, ${N(v.r)}${line(v, 2, { solid: v.solid ? 'true' : null, about: (v.p || []).some(q => N(q)) ? P(v.p) : null })});`]); },
  },
  angle3: {
    cat: 'line3', v3: true, icon: '∠', label: 'มุมระหว่างสองจุด', kw: 'angle', kind: ['el'], pt: [['c'], ['a'], ['b']], sp: '3d',
    fields: [f.p3('c', 'จุดยอด'), f.p3('a', 'จุดที่ 1', [1, 0, 0]), f.p3('b', 'จุดที่ 2', [0.8, 0, 0.6]), f.num('r', 'รัศมี', 0.4, { min: 0.05, max: 2, step: 0.05 }), f.color('sun'), f.appear('draw', 'line'), f.sec(0.6), f.name('มุม')],
    code: (v, o, c) => show(v, o, [`const ${o} = ${c.view}.angle(${P(v.c)}, ${P(v.a)}, ${P(v.b)}, ${N(v.r)}, { stroke: ${col(v.color)} });`]),
  },
  text3: {
    cat: 'line3', v3: true, icon: '🏷', label: 'ป้าย (ติดกับจุดหรือวัตถุ)', kw: 'text label tex', kind: ['el'], pt: [['p']], sp: '3d',
    fields: [{ k: 'text', label: 'ข้อความ', t: 'text', d: 'ดาว', wide: true }, f.bool('tex', 'เป็นสมการ LaTeX'), f.obj(['o3'], 'ติดกับวัตถุ (ว่าง = ใช้ตำแหน่งด้านล่าง)', 'obj', { opt: true }), f.p3('p', 'ตำแหน่ง x, y, z', [0, 0, 1.2]), f.num('size', 'ขนาด', 18, { min: 8, max: 60 }), f.num('dy', 'เลื่อนแนวตั้ง (พิกเซล)', -18, { min: -100, max: 100 }), f.num('dx', 'เลื่อนแนวนอน (พิกเซล)', 0, { min: -100, max: 100, adv: true }), f.color('text'), f.appear('fadeIn', 'soft'), f.sec(0.5), f.name('ป้าย')],
    code: (v, o, c) => { const r = v.obj && c.ref(v.obj); return show(v, o, [`const ${o} = ${c.view}.${v.tex ? 'tex' : 'text'}(${r ? `() => ${r}.at` : P(v.p)}, ${S(v.text)}, { size: ${N(v.size)}, color: ${col(v.color)}, dx: ${N(v.dx)}, dy: ${N(v.dy)} });`, ...(r ? [`s.always(() => ${o}.update3d());`] : [])]); },
  },
  curve3: {
    cat: 'line3', v3: true, icon: '➰', label: 'เส้นโค้งจากสูตร x(u), y(u), z(u)', kw: 'curve helix เกลียว', kind: ['el'], help: TRIG + ' · ใส่ t (เวลา) ในสูตร เส้นจะขยับเอง',
    fields: [f.expr('ex', 'x =', 'cos(u)', ['u', 't']), f.expr('ey', 'y =', 'sin(u)', ['u', 't']), f.expr('ez', 'z =', 'u/12 - 0.8', ['u', 't']), f.num('a', 'u เริ่ม', 0, { step: 0.1 }), f.num('b', 'u จบ', 18.85, { step: 0.1 }), f.color('accent'), f.w(2.5), f.appear('draw', 'line'), f.sec(2), f.name('เส้นโค้ง')],
    code: (v, o, c) => { const E = ['ex', 'ey', 'ez'].map(k => parseExpr(v[k], ['u', 't'])), t = E.some(e => e.used.includes('t')); return show(t && v.appear === 'draw' ? { ...v, appear: 'fadeIn' } : v, o, [`const ${o} = ${c.view}.curve(${t ? '(u, t)' : 'u'} => [${E.map(e => e.js).join(', ')}], ${N(v.a)}, ${N(v.b)}${line(v, 2.5)});`]); },
  },
  skyPoint: {
    cat: 'line3', v3: true, icon: '🌠', label: 'ดาวบนท้องฟ้า (มุมทิศ มุมเงย)', kw: 'azimuth altitude star', kind: ['el', 'o3'],
    fields: [f.num('az', 'มุมทิศ (จากเหนือไปตะวันออก)', 60, { min: 0, max: 360 }), f.num('alt', 'มุมเงย', 40, { min: -90, max: 90 }), f.num('r', 'รัศมีท้องฟ้า', 1.2, { min: 0.3, max: 2, step: 0.05 }), f.bool('guide', 'แสดงมุมทิศและมุมเงย', true), f.color('sun'), f.appear('fadeIn', 'soft'), f.sec(0.6), f.name('ดาว')],
    code: (v, o, c) => {
      const V = c.view, r = N(v.r) || 1, az = N(v.az), g = `g${o.slice(1)}`, st = `s.sph(${r}, ${-az}, ${N(v.alt)})`;
      return show(v, o, [`const ${o} = ${V}.point(${st}, { r: 6, fill: ${col(v.color)} });`, ...(v.guide ? [`const ${g} = s.group();`, `${g}.append(${V}.line([0, 0, 0], ${st}, { stroke: ${col(v.color)}, width: 1.5 }), ${V}.line([0, 0, 0], s.sph(${r}, ${-az}, 0), { stroke: s.color.muted, width: 1.5, dash: '4 4' }));`,
        `${g}.append(${V}.polyline(Array.from({ length: 41 }, (_, i) => s.sph(${+(r * 0.45).toFixed(3)}, ${-az} * i / 40, 0)), { stroke: s.color.good, solid: true }), ${V}.angle([0, 0, 0], s.sph(1, ${-az}, 0), s.sph(1, ${-az}, ${N(v.alt) || 0.01}), ${+(r * 0.35).toFixed(3)}, { stroke: s.color.accent }));`] : [])]);
    },
  },

  // ================= 3 มิติ: พื้นผิว สนาม คลื่น =================
  surface: {
    cat: 'surf3', v3: true, icon: '🏔', label: 'พื้นผิว z = f(x, y)', kw: 'surface wave คลื่นน้ำ', kind: ['el'], help: TRIG + ' · ใส่ t (เวลา) ในสูตรเพื่อให้เป็นคลื่นเคลื่อนที่',
    fields: [f.expr('expr', 'z =', '0.25 sin(5 sqrt(x^2 + y^2) - 3t)', ['x', 'y', 't']), f.num('w', 'ขอบเขต (± หน่วย)', 1.5, { min: 0.3, max: 4, step: 0.1 }), f.num('n', 'ความละเอียด', 22, { min: 6, max: 36 }), palF, f.num('op', 'ความทึบ', 0.92, { min: 0.1, max: 1, step: 0.05 }), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('พื้นผิว')],
    code: (v, o, c) => { const e = parseExpr(v.expr, ['x', 'y', 't']), w = N(v.w) || 1; return show(v, o, [`const ${o} = ${c.view}.surface(${e.used.includes('t') ? '(x, y, t)' : '(x, y)'} => ${e.js}, ${O({ x: `[${-w}, ${w}]`, y: `[${-w}, ${w}]`, n: N(v.n) || 22, colors: (PAL[v.pal] || [])[1], opacity: N(v.op) }, '')});`]); },
  },
  field3: {
    cat: 'surf3', v3: true, icon: '🧲', label: 'สนามเวกเตอร์ 3 มิติ', kw: 'vector field electric magnetic ไฟฟ้า แม่เหล็ก', kind: ['el'],
    fields: [...fieldF, f.num('w', 'ขอบเขต (± หน่วย)', 1.2, { min: 0.3, max: 3, step: 0.1 }), f.num('gap', 'ระยะห่างลูกศร', 0.4, { min: 0.2, max: 1.5, step: 0.05 }), f.sel('zs', 'ระนาบ', 'flat', { flat: 'แนวราบ (z = 0)', side: 'แนวตั้ง (y = 0)', all: 'เต็มปริมาตร' }), f.num('len', 'ความยาวลูกศร', 0.35, { min: 0.05, max: 1, step: 0.05 }), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('สนาม')],
    code: (v, o, c) => {
      const w = N(v.w) || 1, g = Math.max(N(v.gap) || 0.4, v.zs === 'all' ? w / 3 : w / 12), all = `[${-w}, ${w}, ${+g.toFixed(3)}]`;
      return show(v, o, [`const ${o} = ${c.view}.field(${fieldFn(v)}, { x: ${all}, y: ${v.zs === 'side' ? '[0, 0, 1]' : all}, z: ${v.zs === 'flat' ? '[0, 0, 1]' : all}, len: ${N(v.len)} });`]);
    },
  },
  flow: {
    cat: 'surf3', v3: true, icon: '🎐', label: 'อนุภาคไหลตามสนาม', kw: 'flow particles', kind: ['el'],
    fields: [...fieldF, f.num('w', 'ขอบเขต (± หน่วย)', 1.4, { min: 0.3, max: 3, step: 0.1 }), f.num('n', 'จำนวนอนุภาค', 80, { min: 5, max: 250 }), f.num('speed', 'ความเร็ว', 0.8, { min: 0.1, max: 4, step: 0.1 }), f.bool('flat', 'อยู่ในแนวราบเท่านั้น', true), f.color('sun'), f.name('อนุภาค')],
    code: (v, o, c) => { const w = N(v.w) || 1, r = `[${-w}, ${w}]`; return { setup: [`const ${o} = ${c.view}.flow(${fieldFn(v)}, { x: ${r}, y: ${r}${v.flat ? '' : `, z: ${r}`}, n: ${Math.min(400, N(v.n))}, speed: ${N(v.speed)}, color: ${col(v.color)} });`] }; },
  },
  emWave: {
    cat: 'surf3', v3: true, icon: '📡', label: 'คลื่นแม่เหล็กไฟฟ้า', kw: 'electromagnetic light แสง', kind: ['el'],
    fields: [f.num('A', 'แอมพลิจูด', 0.5, { min: 0.1, max: 1.5, step: 0.05 }), f.num('lam', 'ความยาวคลื่น', 1.5, { min: 0.3, max: 5, step: 0.1 }), f.num('T', 'คาบ (วินาที)', 2, { min: 0.3, max: 10, step: 0.1 }), f.num('L', 'ความยาวทั้งหมด', 3.6, { min: 1, max: 6, step: 0.1 }), f.appear('fadeIn', 'soft'), f.sec(0.8), f.name('คลื่น EM')],
    code: (v, o, c) => {
      const V = c.view, h = N(v.L) / 2, q = `${N(v.A)} * Math.sin(2 * Math.PI * (u / ${N(v.lam) || 1} - t / ${N(v.T) || 2}))`;
      return show(v, o, [`const ${o} = s.group();`, `${o}.append(${V}.arrow([${-h}, 0, 0], [${+(h + 0.2).toFixed(3)}, 0, 0], { stroke: s.color.muted }));`, `${o}.append(${V}.curve((u, t) => [u, 0, ${q}], ${-h}, ${h}, { stroke: s.color.warn }), ${V}.curve((u, t) => [u, ${q}, 0], ${-h}, ${h}, { stroke: s.color.accent }));`,
        `${o}.append(${V}.text([${-h}, 0, ${+(N(v.A) + 0.15).toFixed(3)}], 'E', { color: s.color.warn }), ${V}.text([${-h}, ${+(N(v.A) + 0.15).toFixed(3)}, 0], 'B', { color: s.color.accent }));`]);
    },
  },

  // ================= 3 มิติ: เคลื่อนไหว =================
  move3: {
    cat: 'move3', v3: true, icon: '➡️', label: 'เลื่อนไปที่จุด', kw: 'move', pt: [['p']], sp: '3d',
    fields: [f.obj(['o3']), f.p3('p', 'ไปที่ x, y, z', [1, 0, 0]), f.sec(1.5)],
    code: (v, o, c) => ({ setup: [], anim: `${c.view}.moveTo(${c.ref(v.obj)}, ${P(v.p)}, ${N(v.sec)})` }),
  },
  orbit3: {
    cat: 'move3', v3: true, icon: '🪐', label: 'โคจรรอบ (วนตลอด)', kw: 'orbit revolve ดาวเคราะห์ ดวงจันทร์',
    fields: [f.obj(['o3'], 'ให้วัตถุนี้โคจร'), f.obj(['o3'], 'รอบวัตถุ (ว่าง = รอบจุดกำเนิด)', 'about', { opt: true }), f.num('r', 'รัศมีวงโคจร', 1.4, { min: 0.1, max: 5, step: 0.05 }), f.num('period', 'รอบละ (วินาที)', 8, { min: 0.5, max: 60, step: 0.5 }), f.num('e', 'ความรี', 0, { min: 0, max: 0.9, step: 0.05, adv: true }), f.num('inc', 'ระนาบเอียง (องศา)', 0, { min: -90, max: 90 }), f.num('ph', 'เริ่มที่มุม (องศา)', 0, { min: 0, max: 360, adv: true }), f.bool('ring', 'แสดงเส้นวงโคจร', true)],
    code: (v, o, c) => {
      const e = Math.min(0.9, Math.max(0, N(v.e))), r = N(v.r), b = +(r * Math.sqrt(1 - e * e)).toFixed(4), i = N(v.inc), ci = +Math.cos(i * Math.PI / 180).toFixed(5), si = +Math.sin(i * Math.PI / 180).toFixed(5), id = o.slice(1), ab = v.about && c.ref(v.about), el = c.ref(v.obj);
      return { setup: [`const q${id} = a => { // จุดบนวงโคจรที่มุม a`, `  const x = ${r} * (Math.cos(a) - ${e}), y = ${b} * Math.sin(a), c = ${ab ? `${ab}.at` : '[0, 0, 0]'};`, `  return [c[0] + x${ci === 1 ? '' : ` * ${ci}`}, c[1] + y, c[2]${si ? ` - x * ${si}` : ''}];`, `};`,
        ...(v.ring ? [`const ${o} = ${c.view}.polyline([], { stroke: s.color.line, width: 1.5 });`, `const r${id} = () => { ${o}.at = Array.from({ length: 91 }, (_, i) => q${id}(Math.PI * i / 45)); ${o}.update3d(); };`, `r${id}();`] : []),
        `s.loop(t => {`, `  const M = 2 * Math.PI * t / ${N(v.period) || 8} + ${+(N(v.ph) * Math.PI / 180).toFixed(4)};`, ...(e ? ['  let E = M;', `  for (let k = 0; k < 6; k++) E -= (E - ${e} * Math.sin(E) - M) / (1 - ${e} * Math.cos(E)); // เร็วตอนใกล้ ช้าตอนไกล`] : []),
        `  ${el}.at = q${id}(${e ? 'E' : 'M'}); ${el}.update3d();${ab && v.ring ? ` r${id}();` : ''}`, `});`] };
    },
  },
  dayPath: {
    cat: 'move3', v3: true, icon: '🌅', label: 'เส้นทางดาว/ดวงอาทิตย์ใน 1 วัน', kw: 'diurnal motion declination เดคลิเนชัน', kind: ['el', 'o3'], help: 'ใช้คู่กับ "ทรงกลมท้องฟ้า" ใส่ละติจูดและรัศมีเดียวกัน',
    fields: [f.num('lat', 'ละติจูดผู้สังเกต', 15, { min: -90, max: 90 }), f.num('dec', 'เดคลิเนชัน', 23.5, { min: -90, max: 90, step: 0.5 }), f.num('r', 'รัศมีท้องฟ้า', 1.2, { min: 0.3, max: 2, step: 0.05 }), f.num('T', '1 วันใช้ (วินาที)', 10, { min: 1, max: 60 }), f.bool('ring', 'แสดงเส้นทาง', true), f.color('sun'), f.name('ดาวบนฟ้า')],
    code: (v, o, c) => {
      const L = N(v.lat) * Math.PI / 180, D = N(v.dec) * Math.PI / 180, r = N(v.r), q = a => +a.toFixed(4), sd = Math.sin(D), cd = Math.cos(D);
      const C = [q(r * sd * Math.cos(L)), 0, q(r * sd * Math.sin(L))];
      return { setup: [...(v.ring ? [`${c.view}.circle([${C.join(', ')}], s.sph(1, 0, ${N(v.lat)}), ${q(r * cd)}, { stroke: ${col(v.color)}, width: 1.5 });`] : []), `const ${o} = ${c.view}.point([0, 0, 0], { r: 8, fill: ${col(v.color)} });`, `s.loop(t => { // H = มุมชั่วโมง (0 = อยู่บนเมริเดียน)`, `  const H = 2 * Math.PI * t / ${N(v.T) || 10} - Math.PI / 2;`, `  ${o}.at = [${C[0]} - ${q(r * cd * Math.sin(L))} * Math.cos(H), ${q(r * cd)} * Math.sin(H), ${C[2]} + ${q(r * cd * Math.cos(L))} * Math.cos(H)];`, `  ${o}.update3d(); ${o}.setAttribute('opacity', ${o}.at[2] < 0 ? 0.25 : 1); // ใต้ขอบฟ้า = จาง`, `});`] };
    },
  },
  trace3: {
    cat: 'move3', v3: true, icon: '〽️', label: 'ทิ้งรอยทาง', kw: 'trace', kind: ['el'],
    fields: [f.obj(['o3']), f.color('accent'), f.num('max', 'ยาวแค่ไหน (จำนวนจุด)', 500, { min: 20, max: 1500, step: 10 }), f.name('รอยทาง')],
    code: (v, o, c) => ({ setup: [`const ${o} = ${c.view}.trace(${c.ref(v.obj)}, { color: ${col(v.color)}, max: ${N(v.max) || 500} });`] }),
  },
  tessExtend: {
    cat: 'move3', v3: true, icon: '📤', label: 'ยืดออกทีละมิติ (เทสเซอแรกต์)', kw: 'tesseract extend dimension',
    fields: [f.obj(['tess'], 'เทสเซอแรกต์'), f.sel('k', 'มิติที่', '3', { 0: '1 (จุด → เส้น)', 1: '2 (เส้น → สี่เหลี่ยม)', 2: '3 (→ ลูกบาศก์)', 3: '4 (→ 4 มิติ)' }), f.sec(1.2)],
    code: (v, o, c) => ({ setup: [], anim: `${c.ref(v.obj)}.extend(${N(v.k)}, 1, ${N(v.sec)})` }),
  },
};

function emph(icon, label, kw, fields, code, d2) {
  return { cat: 'emph', icon, label, kw, fields: [f.obj(d2 ? TWO : ANY), ...fields], code: (v, o, c) => ({ setup: [], anim: code(v, c.ref(v.obj)) }) };
}
function fnOf(o) { return 'f' + o.slice(1); }
function fmtNum(fmt, v, dec) {
  const [a, b = ''] = String(fmt || '{v}').split('{v}'), q = `${v}.toFixed(${Math.max(0, Math.min(6, Math.round(N(dec))))})`;
  return [a && S(a), q, b && S(b)].filter(Boolean).join(' + ');
}
function points(str) {
  return (String(str ?? '').match(/-?\d*\.?\d+(?:e-?\d+)?\s*[,;:\t]\s*-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(p => p.split(/[,;:\t]/).map(Number));
}

// ---------------------------------------------------------------- ข้อมูลฉาก
export const dimOf = d => (d.both ? undefined : CATS[d.cat].dim);
/** ตัวแปรที่ประกาศระดับบนสุดในโค้ดที่เขียนเอง → บล็อกอื่นเลือกใช้ได้ */
export function declared(code) {
  const out = [], top = topLevel(String(code || ''));
  String(code || '').split('\n').forEach((l, i) => {
    if (!top[i]) return;
    const m = l.match(/^\s*(?:const|let|var)\s+(.*)$/);
    if (m) for (const q of m[1].matchAll(/(?:^|,\s*)([A-Za-z_$][\w$]*)\s*=(?!=)\s*(?!\s*(?:\([^)]*\)|\w+)\s*=>)/g)) out.push(q[1]);
  });
  return [...new Set(out)];
}
/** รายการวัตถุที่บล็อกลำดับ i เลือกใช้ได้ → [{ id, label, icon }] */
export function choices(model, i, kinds) {
  const out = [], hit = k => k && kinds.some(q => k.includes(q));
  model.cmds.slice(0, i).forEach((c, n) => {
    const d = CMDS[c.type];
    if (!d || c.off) return;
    const nm = c.v.name || d.label;
    if (c.type === 'custom') { if (!kinds.includes('plot')) declared(c.v.code).forEach(q => out.push({ id: 'v:' + q, label: `${q} (จากโค้ด)`, icon: '🧩', n: n + 1 })); return; }
    if (!d.noSelf && hit(d.kind)) out.push({ id: c.id, label: nm, icon: d.icon, n: n + 1 });
    for (const [p, [pl, pk, need]] of Object.entries(d.parts || {})) if (hit(pk) && (!need || c.v[need])) out.push({ id: `${c.id}.${p}`, label: `${nm} → ${pl}`, icon: d.icon, n: n + 1 });
  });
  return out;
}
export const nextId = model => Math.max(0, ...model.cmds.map(c => c.id), ...model.cmds.filter(c => c.type === 'custom').flatMap(c => [...String(c.v.code).matchAll(/\b[a-z](\d+)\b/g)].map(m => +m[1]))) + 1;

/** สร้างบล็อกใหม่พร้อมค่าเริ่มต้น (เลือกวัตถุล่าสุดที่ใช้ได้ให้) · at = จะแทรกที่ลำดับไหน */
export function newBlock(model, type, at = model.cmds.length) {
  const d = CMDS[type], v = {};
  for (const q of d.fields) v[q.k] = q.t === 'obj' ? null : q.t === 'objs' ? [] : structuredClone(q.d);
  if (v.name) { const same = model.cmds.filter(c => c.v.name?.startsWith(v.name)).length; v.name += same ? ` ${same + 1}` : ''; }
  for (const q of d.fields) if (q.t === 'obj' && !q.opt) {
    const taken = d.fields.filter(p => p.t === 'obj' && p !== q).map(p => v[p.k]);
    const list = choices(model, at, q.kinds).filter(a => !taken.includes(a.id));
    v[q.k] = list.at(-1)?.id ?? null;
  }
  const c = { id: nextId(model), type, together: false, v };
  if (type === 'eqTo' || type === 'mark' || type === 'cancel') {
    const t = termsAt({ cmds: [...model.cmds.slice(0, at), c] }, v.obj, at);
    if (type !== 'eqTo') v.term = flatKeys(t).find(q => !/^[=<>\\]/.test(q)) || '';
  }
  return c;
}
/** พจน์ของสมการ id ก่อนถึงบล็อกลำดับ i */
export function termsAt(model, id, i) {
  let t = [];
  for (const c of model.cmds.slice(0, i)) { if (c.off) continue; if ((c.type === 'eq' && c.id === id) || (c.type === 'eqTo' && c.v.obj === id)) t = splitTerms(c.v.terms); }
  return t;
}
export const termKeys = t => [...new Set(flatKeys(t))];

/** เติมช่องที่ยังไม่มีในข้อมูลเก่า */
export function hydrate(m) {
  const cmds = (m.cmds || []).filter(c => CMDS[c.type]).map(c => {
    const v = { ...c.v };
    if (c.type === 'rect' && v.rw === undefined && v.w !== undefined) { v.rw = v.w; v.w = 2; } // ข้อมูลรุ่นเก่า: w = กว้าง
    for (const q of CMDS[c.type].fields) if (v[q.k] === undefined) v[q.k] = q.t === 'obj' ? null : q.t === 'objs' ? [] : structuredClone(q.d);
    return { ...c, v };
  });
  return { desc: m.desc || '', mode: m.mode || (cmds.some(c => CMDS[c.type].v3) ? '3d' : '2d'), args: m.args || '', params: m.params || '', head: m.head || '', tail: m.tail || '', cmds };
}

// ---------------------------------------------------------------- บล็อก → โค้ด
const clean = t => String(t || '').replace(/[\r\n\u2028\u2029]+/g, ' ');
/** แปลงเป็นหน่วย (บล็อกที่เล่นพร้อมกันอยู่หน่วยเดียวกัน): [{ ids, lines }] · probe = ใส่ตัวบอกว่ากำลังเล่นบล็อกไหน */
export function units(model, { probe = false } = {}) {
  const out = [], views = [];
  let grp = null, offLead = false;
  const vars = new Set();
  const flush = () => {
    if (!grp) return;
    const lines = [...grp.setup];
    if (grp.anims.length === 1) lines.push(`await ${grp.anims[0]};`);
    else if (grp.anims.length) lines.push('await s.all(', ...grp.anims.map(a => `  ${a},`), ');');
    out.push({ ids: grp.ids, lines, solo: grp.solo });
    grp = null;
  };
  model.cmds.forEach((c, i) => {
    const d = CMDS[c.type];
    if (c.off || !d) { if (!c.together) offLead = true; return; }
    const id = c.id, o = `o${id}`, isC = c.type === 'custom';
    const joined = c.together && grp && !grp.solo && !offLead && !isC;
    offLead = false;
    const byId = k => model.cmds.slice(0, i).find(q => q.id === k && !q.off);
    const ref = k => {
      if (k == null || k === '') return null;
      const s = String(k);
      if (s.startsWith('v:')) return vars.has(s.slice(2).split('.')[0]) ? s.slice(2) : null;
      const [n, part] = s.split('.'), b = byId(+n);
      return b && (part ? CMDS[b.type].parts?.[part] : CMDS[b.type].kind) ? `o${n}${part ? '.' + part : ''}` : null;
    };
    const ctx = {
      ref, view: views.at(-1) || (vars.has('v') ? 'v' : null), vname: views.length || vars.has('v') ? `v${id}` : 'v',
      terms: k => termsAt(model, k, i),
      list: a => (a || []).flatMap(k => els(k)),
      axOf: k => { const b = byId(+k); return b ? ref(b.v.ax) : null; },
      fn: k => (byId(+k) ? `f${k}` : 'x => 0'),
      before: keep => model.cmds.slice(0, i).filter(q => !q.off && CMDS[q.type]?.kind?.includes('el') && !(keep || []).some(k => String(k).split('.')[0] === String(q.id))).flatMap(q => els(q.id)),
    };
    const els = k => { const b = byId(+k), r = ref(k); if (b && CMDS[b.type].els && !String(k).includes('.')) return CMDS[b.type].els(b.v, `o${b.id}`); return r ? [r] : []; };
    const why = problem(model, c, i, ctx);
    const r = why ? { setup: [`// ⚠ ข้ามบล็อกนี้: ${why}`] } : d.code(c.v, o, ctx);
    if (c.type === 'view3d') views.push(ctx.vname);
    if (isC) declared(c.v.code).forEach(q => vars.add(q));
    if (!joined) { flush(); grp = { ids: [], setup: [], anims: [], solo: isC }; }
    grp.ids.push(id);
    grp.setup.push(`// #${id} ${d.icon} ${clean(isC ? c.v.name : d.label + (c.v.name ? ': ' + c.v.name : ''))}${joined ? ' (พร้อมกัน)' : ''}`);
    if (probe) grp.setup.push(`await s.__step?.(${id});`);
    const dl = joined ? N(c.delay) : 0;
    grp.setup.push(...(r.setup || []));
    if (r.anim) {
      if (dl > 0) {
        if (r.intro) grp.setup.push(`s.hide(${r.intro});`);
        grp.anims.push(`s.wait(${dl}).then(() => ${r.intro ? `${r.anim.replace(r.intro, `s.show(${r.intro})`)}` : r.anim})`);
      } else grp.anims.push(r.anim);
    }
  });
  flush();
  return out;
}
/** บล็อกนี้ยังขาดอะไร (null = พร้อมใช้) */
export function problem(model, c, i = model.cmds.indexOf(c), ctx = null) {
  const d = CMDS[c.type];
  if (d.v3 && !(ctx ? ctx.view : model.cmds.slice(0, i).some(q => !q.off && (q.type === 'view3d' || (q.type === 'custom' && declared(q.v.code).includes('v')))))) return 'ต้องมีบล็อก "ฉาก 3 มิติ" อยู่ก่อนหน้า';
  for (const q of d.fields) {
    if (q.when && !q.when(c.v)) continue;
    const opts = q.t === 'obj' || q.t === 'objs' ? choices(model, i, q.kinds).map(a => String(a.id)) : null;
    if (q.t === 'obj') {
      if (c.v[q.k] == null || c.v[q.k] === '') { if (!q.opt) return `ยังไม่ได้เลือก "${q.label}"`; } else if (!opts.includes(String(c.v[q.k]))) return `"${q.label}" ที่เลือกไว้ไม่มีแล้ว หรืออยู่หลังบล็อกนี้`;
    }
    if (q.t === 'objs' && c.type !== 'clear' && !(c.v[q.k] || []).some(k => opts.includes(String(k)))) return `ยังไม่ได้เลือก "${q.label}"`;
    if (q.t === 'expr') { const e = parseExpr(c.v[q.k], q.vars).err; if (e) return `สูตร "${q.label}": ${e}`; }
    if (q.t === 'term' && !c.v[q.k]) return 'ยังไม่ได้เลือกพจน์';
    if (q.t === 'terms' && !splitTerms(c.v[q.k]).length) return 'ยังไม่ได้พิมพ์สมการ';
  }
  if (c.v.plot != null && c.v.plot !== '') { const b = model.cmds.find(q => q.id === +c.v.plot); if (b && b.v.ax == null) return 'กราฟที่เลือกยังไม่มีแกน'; }
  return null;
}

export function generate(model, opts = {}) {
  const meta = JSON.stringify({ v: 2, desc: model.desc, mode: model.mode, args: model.args || undefined, params: model.params || undefined, cmds: model.cmds }).replace(/\u2028|\u2029/g, ' ');
  return [
    ...(model.head ? [model.head.trim(), ''] : []),
    `export const info = { desc: ${S(model.desc)}${model.params ? `, params: ${S(model.params)}` : ''} };`,
    '',
    "/** @param {import('../js/anim.js').Stage} s */",
    `export default async function (${model.args || 's'}) {`,
    units(model, opts).map(u => u.lines.map(l => (l ? '  ' + l : l)).join('\n')).join('\n\n'),
    '}',
    ...(model.tail ? ['', model.tail.trim()] : []),
    '',
    ...(opts.probe ? [] : ['// ข้อมูลของตัวช่วยสร้างฉาก (ไม่ต้องแก้) — แก้โค้ดด้านบนได้ตามปกติ แล้วกดกลับไปโหมดบล็อกได้',
      `// @builder ${meta}`, '']),
  ].join('\n');
}

// ---------------------------------------------------------------- โค้ด → บล็อก
/** ข้ามข้อความ '...' "..." `...` คอมเมนต์ และ regex ที่เริ่มตรง i → ตำแหน่งถัดไป (ไม่ใช่ = คืน i เดิม) */
function skip(src, i) {
  const c = src[i];
  if (c === '/' && src[i + 1] === '/') { const k = src.indexOf('\n', i); return k < 0 ? src.length : k; }
  if (c === '/' && src[i + 1] === '*') { const k = src.indexOf('*/', i + 2); return k < 0 ? src.length : k + 2; }
  if (c === '"' || c === "'") { let k = i + 1; while (k < src.length && src[k] !== c && src[k] !== '\n') k += src[k] === '\\' ? 2 : 1; return k + 1; }
  if (c === '`') {
    let k = i + 1;
    while (k < src.length && src[k] !== '`') {
      if (src[k] === '\\') { k += 2; continue; }
      if (src[k] === '$' && src[k + 1] === '{') { k = closing(src, k + 1) + 1; continue; }
      k++;
    }
    return k + 1;
  }
  if (c === '/' && /(^|[=(,:;!&|?{}[\n]|=>|return)\s*$/.test(src.slice(Math.max(0, i - 12), i))) {
    let k = i + 1, cls = false;
    while (k < src.length && src[k] !== '\n' && (cls || src[k] !== '/')) { if (src[k] === '\\') k++; else if (src[k] === '[') cls = true; else if (src[k] === ']') cls = false; k++; }
    return src[k] === '/' ? k + 1 : i;
  }
  return i;
}
/** ตำแหน่งวงเล็บปิดของวงเล็บเปิดที่ i (-1 = ไม่ครบคู่) */
function closing(src, i) {
  let d = 0;
  for (let k = i; k < src.length;) {
    const n = skip(src, k);
    if (n > k) { k = n; continue; }
    if ('([{'.includes(src[k])) d++;
    else if (')]}'.includes(src[k]) && --d === 0) return k;
    k++;
  }
  return -1;
}
/** บรรทัดไหนอยู่ระดับบนสุด (ไม่ได้อยู่ในวงเล็บหรือข้อความยาว) */
function topLevel(src) {
  const starts = [0]; for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
  const top = starts.map(() => true);
  let d = 0, ln = 0;
  for (let k = 0; k < src.length;) {
    const n = skip(src, k), e = n > k ? n : k + 1;
    if (n === k) { if ('([{'.includes(src[k])) d++; else if (')]}'.includes(src[k])) d--; }
    while (ln + 1 < starts.length && starts[ln + 1] <= e) { ln++; top[ln] = d <= 0 && !(n > k && starts[ln] < n); }
    k = e;
  }
  return top;
}
const dedent = lines => {
  const a = [...lines];
  while (a.length && !a[0].trim()) a.shift();
  while (a.length && !a.at(-1).trim()) a.pop();
  const top = topLevel(a.join('\n')), m = Math.min(...a.filter((l, i) => l.trim() && top[i]).map(l => l.match(/^ */)[0].length), 99);
  return a.map(l => (l.slice(0, m).trim() ? l : l.slice(Math.min(m, l.match(/^ */)[0].length)))).join('\n');
};
const tokens = src => {
  const out = [];
  for (let k = 0; k < src.length;) {
    if (/\s/.test(src[k])) { k++; continue; }
    const n = skip(src, k);
    if (n > k) { const t = src.slice(k, n); if (!/^\/[/*]/.test(t)) out.push(t[0] === "'" && !t.includes('"') && !t.includes('\\') ? `"${t.slice(1, -1)}"` : t); k = n; continue; }
    const prev = out.at(-1), neg = src[k] === '-' && (!prev || /^[([,:=<>?&|*/+{;-]$|^return$/.test(prev) || prev === '=>');
    const m = src.slice(k).match(neg ? /^-\s*\d*\.?\d+(?:e[+-]?\d+)?/i : /^(?:s\.color\.\w+|[A-Za-z_$][\w$]*|\d*\.?\d+(?:e[+-]?\d+)?|=>|\*\*)/i);
    const t = m ? m[0].replace(/\s/g, '') : src[k];
    out.push(/^-?[\d.]/.test(t) && Number.isFinite(+t) ? String(+t) : t); k += m ? m[0].length : 1;
  }
  return out;
};
const same = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };

/** ผู้ใช้แก้ตัวเลข/สี/ข้อความในโค้ดของบล็อก → หาว่าตรงกับช่องไหน แล้วใส่ค่าใหม่ให้ · คืน true = ตรงกันหมดแล้ว */
function reconcile(model, ids, want) {
  const W = tokens(want);
  const gen = () => { const u = units(model).find(q => q.ids[0] === ids[0]); return u ? tokens(u.lines.join('\n')) : []; };
  const blocks = ids.map(id => model.cmds.find(c => c.id === id));
  let G = gen(), at = same(W, G);
  for (let guard = 0; guard < 60; guard++) {
    if (at === W.length && at === G.length) return true;
    const w = W[at], num = w != null && /^-?[\d.]/.test(w) ? +w : null;
    let str = null; try { if (w?.[0] === '"') str = JSON.parse(w); } catch { /* ข้อความแปลก → ข้าม */ }
    if (str == null && w?.[0] === "'") str = w.slice(1, -1).replace(/\\(.)/g, '$1');
    const color = w?.startsWith('s.color.') ? w.slice(8) : isHex(str) ? str : null;
    const near = [...new Set(W.slice(at, at + 5).filter(t => /^-?[\d.]/.test(t)).map(Number))], run = W.slice(at, at + 9).filter(t => /^-?[\d.]/.test(t)).map(Number);
    const tryList = [];
    for (const c of blocks) for (const q of CMDS[c.type].fields) {
      const set = val => tryList.push([c, q.k, val]);
      if (q.t === 'num') { for (const t of near) { set(t); set(-t); } }
      else if (q.t === 'p3') { if (run.length >= 3) set(run.slice(0, 3)); if (num != null) [0, 1, 2].forEach(i => { const a = [...c.v[q.k]]; a[i] = num; set(a); }); }
      else if (q.t === 'bool') set(!c.v[q.k]);
      else if (q.t === 'sel') Object.keys(q.opts).forEach(k => k !== String(c.v[q.k]) && set(k));
      else if (q.t === 'color' && color) set(color);
      else if (['text', 'tex', 'term', 'img'].includes(q.t) && str != null) set(str);
      else if (q.t === 'terms' && str != null) { // แก้พจน์ในรายการ → ประกอบกลับเป็นสมการ
        let k = at; while (k > 0 && W[k] !== '[') k--;
        const e = W.slice(k), n = e.indexOf(']'); const a = e.slice(1, n).filter(t => t[0] === '"').map(t => JSON.parse(t)); if (!e.slice(0, n).includes('{')) set(a.join(' | '));
      } else if (q.t === 'expr') { // สูตร: อ่านทั้งก้อนหลัง => หรือหลัง [ , จนจบ
        for (let k = at; k >= 0 && k > at - 120; k--) if (['=>', '[', ',', '('].includes(W[k])) {
          let d = 0, n = k + 1; for (; n < W.length; n++) { if ('([{'.includes(W[n])) d++; else if (')]}'.includes(W[n])) { if (--d < 0) break; } else if (d === 0 && (W[n] === ',' || W[n] === ';')) break; }
          const t = unExpr(W.slice(k + 1, n).join(' ').replace(/ \. /g, '.')); if (t && !parseExpr(t, q.vars).err) set(t);
        }
      }
    }
    let best = null;
    for (const [c, k, val] of tryList) {
      const old = c.v[k]; c.v[k] = val;
      const g = gen(), n = same(W, g), full = n === W.length && n === g.length;
      if (full || n > at) if (!best || full || n > best.n) best = { c, k, val, n: full ? Infinity : n };
      c.v[k] = old;
      if (full) break;
    }
    if (!best) return false;
    best.c.v[best.k] = best.val;
    G = gen(); at = same(W, G);
  }
  return false;
}

export const isBuilderCode = text => /^\/\/ @builder /m.test(text);
/**
 * อ่านโค้ดเป็นข้อมูลบล็อก (ไม่ทำให้โค้ดที่เขียนเองหาย)
 * - บล็อกเดิมที่ไม่ได้แก้ หรือแก้แค่ค่า → เป็นบล็อกเหมือนเดิม · ส่วนที่เขียนเอง/แก้โครงสร้าง → บล็อก 🧩
 * คืน { model, stats: { kept, changed, custom } } · โยน error ถ้าหาฟังก์ชันฉากไม่เจอ
 */
export function parseCode(text) {
  let src = String(text).replace(/\r\n/g, '\n'), meta = null;
  const mm = src.match(/^\/\/ @builder (.*)$/m);
  if (mm) {
    try { meta = JSON.parse(mm[1]); } catch { /* ข้อมูลเสีย → อ่านเป็นโค้ดธรรมดา */ }
    src = src.replace(/^\/\/ ข้อมูลของตัวช่วยสร้างฉาก.*\n/m, '').replace(mm[0], '');
  }
  if (meta && meta.v !== 2) return { model: hydrate(meta), stats: { kept: meta.cmds?.length || 0, changed: 0, custom: 0 } };
  const base = hydrate(meta || {});
  // ---- ส่วนหัว: info + ฟังก์ชัน ----
  const ex = src.match(/^export\s+default\s+(?:async\s+)?function\b[^(]*\(/m);
  if (!ex) throw new Error('ไม่พบ export default async function (s) { ... } — โหมดบล็อกอ่านได้เฉพาะฉากที่มีฟังก์ชันนี้');
  const p0 = ex.index + ex[0].length - 1, p1 = closing(src, p0), b0 = src.indexOf('{', p1), b1 = closing(src, b0);
  if (p1 < 0 || b0 < 0 || b1 < 0) throw new Error('วงเล็บในโค้ดไม่ครบคู่');
  const model = { ...base, cmds: [] };
  model.args = src.slice(p0 + 1, p1).trim(); if (model.args === 's') model.args = '';
  let head = src.slice(0, ex.index).replace(/\/\*\*[^\n]*import\('[^\n]*\*\/\s*$/, '');
  const im = head.match(/^export\s+const\s+info\s*=\s*\{/m);
  if (im) {
    const a = im.index + im[0].length - 1, z = closing(head, a), body = head.slice(a, z + 1);
    const read = k => { const q = body.match(new RegExp(`\\b${k}\\s*:\\s*('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")`)); return !q ? '' : q[1][0] === '"' ? JSON.parse(q[1]) : q[1].slice(1, -1).replace(/\\(.)/g, '$1'); };
    model.desc = read('desc'); model.params = read('params');
    head = head.slice(0, im.index) + head.slice(z + 1).replace(/^;?[^\S\n]*\n?/, '');
  }
  model.head = head.trim(); model.tail = src.slice(b1 + 1).trim();
  // ---- แบ่งเนื้อโค้ดตามป้าย "// #เลข" ----
  const lines = src.slice(b0 + 1, b1).split('\n'), top = topLevel(lines.join('\n')), secs = [{ id: null, lines: [] }];
  lines.forEach((l, i) => {
    const q = top[i] && l.match(/^\s*\/\/ #(\d+)\s*(.*)$/);
    if (q) secs.push({ id: +q[1], title: q[2], lines: [] }); else secs.at(-1).lines.push(l);
  });
  const stats = { kept: 0, changed: 0, custom: 0 }, gone = new Set();
  let idNo = Math.max(nextId(base), ...[...src.matchAll(/\b[a-z](\d+)\b/g)].map(m => +m[1] + 1), 1);
  const addCustom = (code, name, id) => {
    if (!code.trim()) return;
    stats.custom++;
    model.cmds.push({ id: id ?? idNo++, type: 'custom', together: false, v: { name: name || 'โค้ดของฉัน', code } });
  };
  const splitFree = ls => { // โค้ดอิสระ: แบ่งบล็อกตามบรรทัดว่าง
    const tp = topLevel(ls.join('\n')); let cur = [];
    const push = () => { const code = dedent(cur); cur = []; if (!code.trim()) return; const t = code.match(/^\/\/\s*(.+)/); addCustom(code, (t ? t[1].replace(/^[\d).\s]+/, '') : code.split('\n')[0]).slice(0, 60)); };
    ls.forEach((l, i) => { if (!l.trim() && tp[i]) push(); else cur.push(l); });
    push();
  };
  const all = units(base), byFirst = new Map(all.map(u => [u.ids[0], u])), done = new Set();
  splitFree(secs[0].lines);
  const work = { ...base, cmds: structuredClone(base.cmds) };
  for (let i = 1; i < secs.length; i++) {
    const sec = secs[i], u = byFirst.get(sec.id), orig = work.cmds.find(c => c.id === sec.id);
    if (orig?.type === 'custom' && !done.has(sec.id)) { // บล็อกโค้ดเดิม
      done.add(sec.id);
      const code = dedent(sec.lines), was = dedent(String(orig.v.code).split('\n'));
      if (!code.trim()) continue;
      stats[code === was ? 'kept' : 'changed']++;
      model.cmds.push({ ...orig, v: { ...orig.v, code, name: sec.title.replace(/^🧩\s*/, '') || orig.v.name } });
      continue;
    }
    if (!u || done.has(sec.id)) { const t = sec.title.replace(/^\S+\s*/, ''); addCustom(dedent(sec.lines), t, null); continue; }
    // รวมป้ายของบล็อกที่เล่นพร้อมกัน
    const ids = u.ids; let ls = [...sec.lines], n = 1;
    while (n < ids.length && secs[i + n]?.id === ids[n]) ls.push(...secs[i + n++].lines);
    const whole = n === ids.length; i += n - 1;
    ids.slice(0, n).forEach(k => done.add(k));
    const pure = a => a.filter(l => l.trim() && !/^\s*\/\//.test(l));
    const gen = pure(u.lines), got = pure(ls), eq = (a, b) => tokens(a.join('\n')).join(' ') === tokens(b.join('\n')).join(' ');
    const notes = ls.filter((l, k) => /^\s*\/\//.test(l) && !/^\s*\/\/ ⚠/.test(l));
    let rest = got.slice(gen.length), ok = whole && got.length >= gen.length && eq(gen, got.slice(0, gen.length)), changed = false;
    if (!ok && whole && got.length) { // ลองอ่านค่าที่แก้กลับเข้าช่อง (อาจมีบรรทัดเพิ่มต่อท้าย)
      for (const len of [...new Set([got.length, gen.length])].filter(q => q <= got.length)) {
        const keep = structuredClone(work.cmds);
        if (reconcile(work, ids, got.slice(0, len).join('\n'))) { ok = true; changed = true; rest = got.slice(len); break; }
        work.cmds = keep;
      }
    }
    if (ok) {
      const bs = ids.map(k => work.cmds.find(c => c.id === k)); model.cmds.push(...bs); stats[changed ? 'changed' : 'kept'] += bs.length;
      if (notes.length || rest.length) { // เก็บของที่เพิ่มเอง (รวมคอมเมนต์) ตามรูปเดิม
        const g = new Set(rest), extra = ls.filter(l => notes.includes(l) || g.has(l));
        if (rest.length) { const k = ls.indexOf(rest[0]); addCustom(dedent([...notes.filter(q => ls.indexOf(q) < k), ...ls.slice(k)]), ''); } else addCustom(dedent(extra), 'หมายเหตุ');
      }
    } else if (got.length) {
      ids.slice(0, n).forEach(k => gone.add(k));
      addCustom(dedent(ls), sec.title.replace(/^\S+\s*/, '').slice(0, 60));
    }
  }
  // บล็อกที่ปิดไว้ (ไม่อยู่ในโค้ด) → ใส่คืนหลังบล็อกที่อยู่ก่อนมัน
  base.cmds.forEach((c, i) => { if (!c.off) return; const prev = base.cmds.slice(0, i).reverse().map(q => model.cmds.findIndex(m => m.id === q.id)).find(k => k >= 0); model.cmds.splice((prev ?? -1) + 1, 0, c); });
  // วัตถุที่กลายเป็นโค้ดเอง → อ้างด้วยชื่อตัวแปรแทน
  for (const c of model.cmds) for (const q of CMDS[c.type].fields) {
    const fix = k => { const [n, p] = String(k ?? '').split('.'); return gone.has(+n) ? `v:o${n}${p ? '.' + p : ''}` : k; };
    if (q.t === 'obj') c.v[q.k] = fix(c.v[q.k]); else if (q.t === 'objs') c.v[q.k] = (c.v[q.k] || []).map(fix);
  }
  if (!meta) model.mode = /view3d/.test(src) ? '3d' : '2d';
  return { model, stats };
}

// ---------------------------------------------------------------- ฉากตัวอย่างเริ่มต้น
// [ชนิด, ค่าที่ต่างจากปกติ, พร้อมกัน?] · '@n' = อ้างบล็อกลำดับที่ n (เริ่มที่ 1)
export const TEMPLATES = [
  { icon: '⬜', label: 'ว่าง 2 มิติ', mode: '2d', cmds: [['stars']] },
  { icon: '🧊', label: 'ว่าง 3 มิติ', mode: '3d', cmds: [['stars'], ['view3d']] },
  { icon: '🧮', label: 'แก้สมการย้ายข้าง', mode: '2d', cmds: [['eq', { terms: '2x + 3 = 11', size: 46 }], ['mark', { obj: '@1', term: '+3', color: 'sun' }], ['wait', { sec: 0.5 }], ['eqTo', { obj: '@1', terms: '2x = 11 - 3' }], ['wait', { sec: 0.6 }], ['eqTo', { obj: '@1', terms: '2x = 8', from: '8 = 11, -3' }], ['wait', { sec: 0.6 }], ['eqTo', { obj: '@1', terms: 'x = 4', from: 'x = 2x; 4 = 8' }], ['boxed', { obj: '@1' }]] },
  { icon: '📈', label: 'กราฟ + จุดวิ่ง', mode: '2d', cmds: [['coords'], ['gplot', { ax: '@1', expr: 'x^2 / 3' }], ['glabel', { ax: '@1', latex: 'y = \\frac{x^2}{3}', x: 3.4, y: 8 }, true], ['grun', { plot: '@2', tan: true }], ['garea', { plot: '@2', a: 1, b: 4 }]] },
  { icon: '🪐', label: 'วงโคจรเคปเลอร์', mode: '2d', cmds: [['stars'], ['orbit'], ['text', { text: 'ใกล้ดวงอาทิตย์ → เร็วขึ้น', y: 335 }], ['tex', { latex: 'T^2 \\propto a^3', x: 110, y: 40 }]] },
  { icon: '🏀', label: 'โพรเจกไทล์', mode: '2d', cmds: [['line', { x1: 40, y1: 310, x2: 600, y2: 310, color: 'muted' }], ['angle', { x: 80, y: 300, a0: 0, a1: 50 }], ['projectile'], ['brace', { x1: 80, y1: 318, x2: 520, y2: 318, label: 'R' }]] },
  { icon: '🌞', label: 'ดวงอาทิตย์ โลก ดวงจันทร์', mode: '3d', cmds: [['stars'], ['view3d', { pitch: 28, scale: 105 }], ['ball', { r: 0.32, glow: 3, name: 'ดวงอาทิตย์' }], ['globe', { r: 0.16, p: [1.7, 0, 0], light: 'obj', src: '@3', grid: false, spin: 60, name: 'โลก' }], ['ball', { r: 0.05, p: [2, 0, 0], color: 'text', name: 'ดวงจันทร์' }], ['orbit3', { obj: '@4', about: '@3', r: 1.7, period: 12 }], ['orbit3', { obj: '@5', about: '@4', r: 0.34, period: 2.5 }], ['wait', { sec: 2 }], ['cam3', { aim: 'obj', obj: '@4', scale: 330, yaw: 20, pitch: 18 }]] },
  { icon: '🌐', label: 'ทรงกลมท้องฟ้า', mode: '3d', cmds: [['view3d', { yaw: 120, pitch: 18, scale: 115 }], ['skyDome'], ['dayPath'], ['skyPoint', { az: 60, alt: 40, color: 'accent' }]] },
  { icon: '🌊', label: 'คลื่นน้ำ 3 มิติ', mode: '3d', cmds: [['view3d', { pitch: 35 }], ['surface'], ['camSpin', { deg: 10 }]] },
  { icon: '🕳', label: 'หลุมดำ', mode: '3d', cmds: [['stars', { n: 140 }], ['view3d', { pitch: 12, scale: 110 }], ['blackhole'], ['cam3', { yaw: 60, pitch: 35, scale: 130, sec: 5 }]] },
];
export function fromTemplate(t) {
  const model = hydrate({ mode: t.mode, cmds: [] });
  for (const [type, v = {}, together = false] of t.cmds) {
    const c = newBlock(model, type);
    for (const [k, val] of Object.entries(v)) c.v[k] = typeof val === 'string' && /^@\d+$/.test(val) ? model.cmds[+val.slice(1) - 1].id : structuredClone(val);
    c.together = together; model.cmds.push(c);
  }
  return model;
}
