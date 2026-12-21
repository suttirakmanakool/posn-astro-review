// ชุดคำสั่งเขียนภาพเคลื่อนไหวสำหรับสไลด์ (แนว Math animation)
// ทุกฉากได้ตัวแปร s (เวที) ขนาด 640 x 360 — (0,0) อยู่มุมซ้ายบน, x ไปทางขวา, y ลงล่าง
// คำสั่งวาด: คืนค่ารูปที่วาด  ·  คำสั่งเคลื่อนไหว: ใช้กับ await เพื่อเล่นทีละอย่าง
// ใน VS Code: พิมพ์ s. แล้วจะมีรายการคำสั่งพร้อมคำอธิบายภาษาไทยขึ้นมาให้เลือก

import { createView3d } from './anim3d.js';

/** @typedef {ReturnType<typeof createStage>} Stage  เวทีสำหรับวาดฉาก */

const NS = 'http://www.w3.org/2000/svg';

/** รูปแบบความเร็ว: linear = คงที่, out = เร็วแล้วช้าลง, in = ช้าแล้วเร็วขึ้น, inOut = นุ่มทั้งต้นและท้าย, back = เด้งเล็กน้อย, smooth = นุ่มแบบ Manim (เหมาะกับกล้อง) */
export const ease = {
  linear: x => x,
  out: x => 1 - Math.pow(1 - x, 3),
  in: x => x * x * x,
  inOut: x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  smooth: x => x * x * x * (x * (6 * x - 15) + 10),
  back: x => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2),
};

/** ความเร็วในการเล่นทั้งหมด (1 = ปกติ, 0.5 = ช้าลงครึ่งหนึ่ง) — ปุ่ม 🐢 ในคู่มือ/หน้าเขียนโค้ดปรับค่านี้ */
export const animOpts = { speed: 1 };

const ATTR = { width: 'stroke-width', dash: 'stroke-dasharray', cls: 'class', cap: 'stroke-linecap' };
const norm = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => [ATTR[k] || k, v]));
const lerp = (a, b, t) => a + (b - a) * t;
const rad = Math.PI / 180;
// ระยะที่รูปถูกเลื่อนไปแล้ว (จาก moveTo/place)
const shift = el => { const [x = 0, y = 0] = (el.style.translate || '').split(' ').map(v => parseFloat(v) || 0); return [x, y]; };
// จุดหมุน/ขยาย: กลางรูป หรือจุด at = [x, y] บนเวที
const pivot = (el, at) => { el.style.transformBox = at ? 'view-box' : 'fill-box'; el.style.transformOrigin = at ? `${at[0]}px ${at[1]}px` : 'center'; };
// จุดบนส่วนโค้ง (มุมเป็นองศา ทวนเข็มนาฬิกา เริ่มจากทางขวา แบบคณิตศาสตร์)
const arcPts = (x, y, r, a0, a1, n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 3))) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * rad; return [x + r * Math.cos(a), y - r * Math.sin(a)]; });
const D = pts => 'M' + pts.map(p => p.map(n => +n.toFixed(2)).join(',')).join(' L');
const fmtNum = v => String(+v.toFixed(6));
// ผสมสี (ใช้ตอนแปลงรูป)
const rgba = c => { const m = c && c !== 'none' && c.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m[3] == null ? 1 : +m[3]] : null; };
const mix = (c1, c2, t) => {
  let A = rgba(c1), B = rgba(c2);
  if (!A && !B) return 'none';
  A ??= [...B.slice(0, 3), 0]; B ??= [...A.slice(0, 3), 0];
  const m = A.map((v, i) => lerp(v, B[i], t));
  return `rgba(${m[0] | 0},${m[1] | 0},${m[2] | 0},${m[3].toFixed(3)})`;
};

/**
 * สร้างเวที
 * from = เวทีของสไลด์ก่อนหน้า (ต่อเนื่อง): รูปที่ฉากใหม่สร้างซ้ำแบบเดิมเป๊ะ จะใช้ตัวเดิมต่อ
 * (อยู่ตำแหน่ง/ขนาด/สีเดิม ไม่วาดใหม่) ส่วนรูปที่ฉากใหม่ไม่ใช้จะค่อยๆ จางหายไป
 * @param {SVGSVGElement} svg
 */
export function createStage(svg, { from = null } = {}) {
  const W = 640, H = 360;
  if (!from) {
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<defs><marker id="arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`;
  }
  const root = document.createElementNS(NS, 'g');
  svg.appendChild(root);
  // ฟิล์มหน้ากล้อง (แบบ fixed in frame ของ Manim): ของในชั้นนี้อยู่นิ่งบนจอเสมอ ไม่ขยับตามกล้อง 2 มิติ/3 มิติ และอยู่หน้าสุด
  const hud = document.createElementNS(NS, 'g');
  hud.setAttribute('data-hud', '');
  svg.appendChild(hud);
  let stopped = false;
  const never = new Promise(() => {}); // เมื่อเปลี่ยนสไลด์ ฉากเดิมจะค้างอยู่ที่นี่และถูกทิ้งไป

  // ---- ความต่อเนื่องข้ามสไลด์ ----
  const ctx = from ? from.ctx : { clock0: null, views: [] }; // นาฬิกาเดียวกันตลอดชุดสไลด์
  const pool = from ? from.made.filter(m => m.el.isConnected) : []; // รูปจากสไลด์ก่อน ที่รอให้ใช้ต่อ
  const made = [];          // รูปที่ฉากนี้สร้าง (ส่งต่อให้สไลด์ถัดไป)
  const active = new Set(); // tween ที่กำลังเล่น
  let viewNo = 0;
  const claim = (sig, parent) => {
    const k = pool.findIndex(m => m.sig === sig);
    if (k < 0) return null;
    const { el } = pool.splice(k, 1)[0];
    if (el.__fading) { el.style.transition = ''; el.style.opacity = el.__fading.op; el.__fading = null; }
    el.__carried = true; el.__intro = true;
    parent.appendChild(el); // เรียงลำดับซ้อนตามฉากใหม่
    return el;
  };
  // รูปที่ยกมาจากสไลด์ก่อน: คำสั่ง "ปรากฏ" ครั้งแรก (hide/fadeIn/grow/draw/write) ข้ามไปเลย เพราะเห็นอยู่แล้ว
  const isIntro = el => el.__carried && el.__intro;
  const skip = el => { el.__intro = false; return stopped ? never : Promise.resolve(); };

  // รูปชั่วคราว (เอฟเฟกต์ที่หายไปเอง ไม่ส่งต่อไปสไลด์ถัดไป)
  const temp = (tag, attrs = {}) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(norm(attrs))) e.setAttribute(k, v);
    root.appendChild(e);
    return e;
  };
  // กรอบของรูปบนจอ (สมการ = เฉพาะตัวสมการ ไม่ใช่กล่องทั้งหมด) รวมระยะที่เลื่อนไปแล้ว
  const bb = el => {
    const b = el.getBBox(), [tx, ty] = shift(el);
    const k = el.tagName === 'foreignObject' && (el.querySelector('.eqrow:not(.ghost)') || el.querySelector('.katex'));
    if (k) {
      const fr = el.getBoundingClientRect(), kr = k.getBoundingClientRect(), sc = fr.width ? b.width / fr.width : 1;
      if (kr.width) return { x: b.x + tx + (kr.left - fr.left) * sc, y: b.y + ty + (kr.top - fr.top) * sc, width: kr.width * sc, height: kr.height * sc };
    }
    return { x: b.x + tx, y: b.y + ty, width: b.width, height: b.height };
  };
  // กรอบของ element HTML (พจน์ในสมการ) เป็นพิกัดบนเวที
  const stageRect = el => {
    const r = el.getBoundingClientRect(), m = root.getScreenCTM().inverse();
    const p = new DOMPoint(r.left, r.top).matrixTransform(m), q = new DOMPoint(r.right, r.bottom).matrixTransform(m);
    return { x: p.x, y: p.y, width: q.x - p.x, height: q.y - p.y, cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2 };
  };
  // จุดกลางของอะไรก็ได้: พจน์ในสมการ (HTML) หรือรูปบนเวที
  const anyCenter = el => {
    if (el instanceof SVGElement) { const b = bb(el); return [b.x + b.width / 2, b.y + b.height / 2]; }
    const r = stageRect(el); return [r.cx, r.cy];
  };
  // สร้างแถวพจน์ของสมการ: tokens = ['2x', '+3', ['\\frac{8}{2}', 'ชื่อเรียก'], ...]
  // เศษส่วนที่แต่ละตัวขยับได้: { num: [พจน์บน, ...], den: [พจน์ล่าง, ...] }
  const tokList = tokens => tokens.map(t => (t && t.num ? t : Array.isArray(t) ? { tex: String(t[0]), key: String(t[1]) } : { tex: String(t), key: String(t) }));
  const eqRow = (tokens, colors) => {
    const row = document.createElement('div');
    row.className = 'eqrow';
    row.style.cssText = 'white-space:nowrap;display:flex;align-items:baseline;gap:0.28em';
    const list = tokList(tokens);
    if (list.some(t => t.num)) row.style.alignItems = 'center';
    for (const tok of list) {
      if (tok.num) { // เศษส่วน: แถวบน · เส้นคั่น · แถวล่าง
        const fr = document.createElement('span');
        fr.style.cssText = 'display:inline-flex;flex-direction:column;align-items:center;gap:0.1em';
        const part = a => { const r = eqRow([].concat(a), colors); r.className = ''; return r; };
        const bar = document.createElement('span');
        bar.className = 'tk'; bar.dataset.k = tok.key || 'bar';
        bar.style.cssText = 'display:block;align-self:stretch;height:0.06em;min-height:1.5px;margin:0 -0.12em;background:currentColor;border-radius:1px';
        fr.append(part(tok.num), bar, part(tok.den));
        row.appendChild(fr);
        continue;
      }
      const { tex: t, key } = tok;
      const sp = document.createElement('span');
      sp.className = 'tk'; sp.dataset.k = key;
      sp.style.cssText = `display:inline-block;position:relative;transition:color .4s;${colors[key] ? 'color:' + colors[key] : ''}`;
      sp.innerHTML = katex.renderToString(t, { throwOnError: false, strict: false });
      row.appendChild(sp);
    }
    return row;
  };
  const isGeo = el => typeof el.getTotalLength === 'function' && el.tagName !== 'text';
  const cam = { x: 320, y: 180, k: 1 };
  let camNo = 0;
  const applyCam = () => root.setAttribute('transform', `translate(${W / 2} ${H / 2}) scale(${cam.k}) translate(${-cam.x} ${-cam.y})`);
  // ซูมแบบทวีคูณ + จุดเล็งเลื่อนสัมพันธ์กับการซูม → ภาพเคลื่อนนุ่มตลอดทาง (at เป็นฟังก์ชัน: ตามเป้าที่กำลังเคลื่อนที่ได้)
  const camTo = (at, k1, dur, e = ease.smooth) => {
    const { x: x0, y: y0, k: k0 } = cam, my = ++camNo, zooming = Math.abs(Math.log(k1 / k0)) > 0.02;
    return s.tween(dur, t => {
      if (my !== camNo) return;
      cam.k = k0 * Math.pow(k1 / k0, t);
      const u = zooming ? (1 / cam.k - 1 / k0) / (1 / k1 - 1 / k0) : t, [x, y] = at();
      cam.x = lerp(x0, x, u); cam.y = lerp(y0, y, u);
      applyCam();
    }, e);
  };

  // ---- ไล่สีแบบรัศมีสำหรับดาว (สร้างครั้งเดียวต่อสี ใน <defs>) ----
  const hex = c => { const m = String(c).match(/^#([0-9a-f]{6})$/i); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null; };
  const mix = (c, d, t) => { const A = hex(c), B = hex(d); return A && B ? '#' + A.map((q, i) => Math.round(q + (B[i] - q) * t).toString(16).padStart(2, '0')).join('') : c; };
  const radial = (id, stops) => {
    const defs = svg.querySelector('defs'); id = id.replace(/[^\w-]/g, '');
    if (defs && !svg.querySelector('#' + id)) { const g = document.createElementNS(NS, 'radialGradient'); g.id = id; g.innerHTML = stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join(''); defs.appendChild(g); }
    return defs ? `url(#${id})` : stops[1][1];
  };
  const glowFill = c => radial('sglow' + c, [[0, mix(c, '#ffffff', 0.5), 0.75], [0.25, c, 0.35], [0.55, c, 0.1], [1, c, 0]]);
  const coreFill = c => radial('score' + c, [[0, '#ffffff'], [0.35, mix(c, '#ffffff', 0.55)], [0.8, c], [1, mix(c, '#5a2a00', 0.3)]]);

  /** สีสำเร็จรูป */
  const color = {
    text: '#e6e8f5', muted: '#8e94b8', accent: '#7cc4ff', sun: '#ffc65c',
    good: '#7be0a8', warn: '#ff8a8a', purple: '#c49bff', line: '#5a6bb0',
  };

  const s = {
    /** ความกว้างเวที (640) */ W,
    /** ความสูงเวที (360) */ H,
    root, hud, color, ease, svg, ctx, made,
    get stopped() { return stopped; },
    /** หยุดฉาก · keep = เก็บภาพไว้ให้สไลด์ถัดไปใช้ต่อ (ภาพที่กำลังปรากฏจะถูกทำให้เสร็จทันที) */
    stop(keep = false) {
      stopped = true;
      if (keep) for (const t of active) if (t.intro) t.fn(t.e(1), 1);
      active.clear();
      if (!keep) { root.remove(); hud.remove(); }
    },
    /** (ใช้ภายใน) เริ่มจางรูปจากสไลด์ก่อนที่ฉากนี้ไม่ได้ใช้ */
    release() {
      if (!from) return;
      for (const { el } of pool) {
        if (!el.isConnected || el.__fading) continue;
        el.__fading = { op: el.style.opacity };
        el.style.transition = 'opacity .5s'; el.style.opacity = 0;
      }
      setTimeout(() => {
        for (const { el } of pool.splice(0)) if (el.__fading) el.remove();
        from.root.remove(); from.hud?.remove();
      }, 600);
    },

    // ======================= วาด =======================
    /** สร้าง element SVG ใดก็ได้ (ขั้นสูง) */
    add(tag, attrs = {}, parent = root, content = '') {
      const a = norm(attrs), sig = tag + JSON.stringify(a) + content;
      let e = claim(sig, parent);
      if (!e) {
        e = document.createElementNS(NS, tag);
        for (const [k, v] of Object.entries(a)) e.setAttribute(k, v);
        parent.appendChild(e);
      }
      made.push({ el: e, sig });
      return e;
    },
    /** ติดฟิล์มหน้ากล้อง: el อยู่นิ่งบนจอ ไม่เลื่อน/ซูม/หมุนตามกล้อง (เช่น หัวข้อ สมการ คำอธิบาย) · ตัวอย่าง: s.pin(s.text('Hello world', 320, 30)) */
    pin(...els) { for (const el of els) if (el) { hud.appendChild(el); el.__pinned = true; } return els[0]; },
    /** กลุ่ม — ใช้รวมหลายรูปให้ขยับพร้อมกัน */
    group: (o = {}) => s.add('g', o),
    /** วงกลมศูนย์กลาง (x, y) รัศมี r · ตัวอย่าง: s.circle(320, 180, 20, { fill: s.color.sun }) */
    circle: (x, y, r, o = {}) => s.add('circle', { cx: x, cy: y, r, fill: color.text, ...o }),
    /** จุดเล็กๆ ที่ (x, y) */
    dot: (x, y, o = {}) => s.circle(x, y, 4, { fill: color.accent, ...o }),
    /** ดาวฤกษ์มีแสงเรือง ที่ (x, y) รัศมี r */
    star(x, y, r = 13, { color: c = color.sun } = {}) {
      const g = s.group();
      s.add('circle', { cx: x, cy: y, r: r * 3.2, fill: glowFill(c), cls: 'star-halo' }, g); // แสงฟุ้งรอบดาว
      s.add('path', { d: `M${x - r * 2.6},${y}L${x + r * 2.6},${y}M${x},${y - r * 2.6}L${x},${y + r * 2.6}`, stroke: c, width: Math.max(0.5, r / 16), opacity: 0.22, cls: 'star-spike' }, g); // แฉกแสงแบบภาพถ่าย
      s.add('circle', { cx: x, cy: y, r, fill: coreFill(c) }, g); // ผิวดาว: กลางขาวร้อน ขอบเข้มขึ้น
      return g;
    },
    /** วงรีศูนย์กลาง (x, y) รัศมีแนวนอน rx แนวตั้ง ry */
    ellipse: (x, y, rx, ry, o = {}) => s.add('ellipse', { cx: x, cy: y, rx, ry, fill: 'none', stroke: color.line, width: 2, ...o }),
    /** สี่เหลี่ยม มุมซ้ายบน (x, y) กว้าง w สูง h */
    rect(x, y, w, h, o = {}) {
      const r = s.add('rect', { x, y, height: h, rx: 6, fill: 'none', stroke: color.line, width: 2, ...o });
      r.setAttribute('width', w); // ("width" ใน o = ความหนาเส้น)
      return r;
    },
    /** รูปภาพ กึ่งกลางที่ (x, y) กว้าง w สูง h · ตัวอย่าง: s.image('questions/images/q1.jpg', 320, 180, 300, 200) */
    image(src, x, y, w = 320, h = 200, o = {}) {
      const e = s.add('image', { href: src, x: x - w / 2, y: y - h / 2, height: h, ...o });
      e.setAttribute('width', w); // ("width" ใน o = ความหนาเส้น)
      return e;
    },
    /** เส้นตรงจาก (x1, y1) ไป (x2, y2) */
    line: (x1, y1, x2, y2, o = {}) => s.add('line', { x1, y1, x2, y2, stroke: color.text, width: 2, cap: 'round', ...o }),
    /** ลูกศรจาก (x1, y1) ชี้ไป (x2, y2) */
    arrow: (x1, y1, x2, y2, o = {}) => s.line(x1, y1, x2, y2, { 'marker-end': 'url(#arrowhead)', ...o }),
    /** เส้นอิสระแบบ SVG path (ขั้นสูง) */
    path: (d, o = {}) => s.add('path', { d, fill: 'none', stroke: color.text, width: 2, cap: 'round', 'stroke-linejoin': 'round', ...o }),
    /** เส้นต่อจุด [[x,y], [x,y], ...] */
    polyline: (pts, o = {}) => s.path('M' + pts.map(p => p.map(n => +n.toFixed(2)).join(',')).join(' L'), o),

    /** ข้อความ (ไทยได้) กึ่งกลางที่ (x, y) · anchor: 'start' = ชิดซ้าย, 'middle', 'end' = ชิดขวา */
    text(x, y, str, { size = 18, color: c = color.text, anchor = 'middle', weight = 400, ...o } = {}) {
      const t = s.add('text', {
        x, y, fill: c, 'font-size': size, 'font-weight': weight, 'text-anchor': anchor,
        'dominant-baseline': 'middle', 'font-family': 'Sarabun, sans-serif', ...o,
      }, root, String(str));
      t.textContent = str;
      return t;
    },

    /** สมการ LaTeX กึ่งกลางที่ (x, y) · ตัวอย่าง: s.tex(320, 60, 'T^2 = a^3', { size: 30 }) */
    tex(x, y, latex, { size = 22, color: c = color.text, w = 600, h = 90 } = {}) {
      const fo = s.add('foreignObject', { x: x - w / 2, y: y - h / 2, height: h }, root, `${latex}|${size}|${c}|${w}`);
      fo.setAttribute('width', w);
      fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:${c};font-size:${size}px">${
        katex.renderToString(latex, { throwOnError: false, strict: false })}</div>`;
      return fo;
    },

    /** ดาวพื้นหลัง n ดวง (สุ่มแบบเดิมทุกครั้ง) */
    stars(n = 70, seed = 7) {
      const g = s.group();
      const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      for (let i = 0; i < n; i++) s.add('circle', { cx: rnd() * W, cy: rnd() * H, r: rnd() * 1.3 + 0.3, fill: '#fff', opacity: 0.25 + rnd() * 0.4 }, g);
      return g;
    },

    /** กราฟ y = fn(x) ในกรอบ box = [x, y, กว้าง, สูง] · ตัวอย่าง: s.plot(x => x * x, { x: [0, 3], y: [0, 9] }) */
    plot(fn, { x: [x0, x1] = [0, 1], y: [y0, y1] = [0, 1], box = [60, 40, 520, 280], n = 200, ...o } = {}) {
      const [bx, by, bw, bh] = box, pts = [];
      for (let i = 0; i <= n; i++) {
        const xv = lerp(x0, x1, i / n), yv = fn(xv);
        if (Number.isFinite(yv)) pts.push([bx + (xv - x0) / (x1 - x0) * bw, by + bh - (yv - y0) / (y1 - y0) * bh]);
      }
      return s.polyline(pts, { stroke: color.accent, width: 2.5, ...o });
    },
    /** แกน x-y ในกรอบ box = [x, y, กว้าง, สูง] */
    axes({ box = [60, 40, 520, 280], xLabel = '', yLabel = '', ...o } = {}) {
      const [bx, by, bw, bh] = box, g = s.group();
      s.add('line', { x1: bx, y1: by + bh, x2: bx + bw + 10, y2: by + bh, stroke: color.muted, width: 1.5, 'marker-end': 'url(#arrowhead)', ...o }, g);
      s.add('line', { x1: bx, y1: by + bh, x2: bx, y2: by - 10, stroke: color.muted, width: 1.5, 'marker-end': 'url(#arrowhead)', ...o }, g);
      if (xLabel) g.appendChild(s.text(bx + bw + 14, by + bh + 18, xLabel, { size: 15, color: color.muted, anchor: 'end' }));
      if (yLabel) g.appendChild(s.text(bx - 8, by - 16, yLabel, { size: 15, color: color.muted, anchor: 'start' }));
      return g;
    },

    /**
     * วงโคจรวงรี + ดาวกลาง (ที่จุดโฟกัส) + ดาวเคราะห์
     * คืนค่า { path, sun, glow, label, ast (ดาวเคราะห์), place(el, phase), pos(phase), arc(phase), ... }
     * ตัวอย่างให้โคจร: const o = s.orbit(); s.loop(t => o.place(o.ast, t / 6))
     */
    orbit({ cx = 300, cy = 180, a = 210, e = 0.6, label = 'ดวงอาทิตย์', starColor = color.sun, planetColor = '#d9dcef' } = {}) {
      const b = a * Math.sqrt(1 - e * e), sunX = cx + a * e;
      // ตำแหน่งตามกฎข้อ 2 ของเคปเลอร์ (เร็วตอนใกล้ ช้าตอนไกล) — phase 0..1
      const pos = phase => {
        const M = 2 * Math.PI * phase;
        let E = M;
        for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
        return [cx + a * Math.cos(E), cy - b * Math.sin(E)];
      };
      const path = s.ellipse(cx, cy, a, b, { stroke: color.line, dash: '5 6' });
      const glow = s.circle(sunX, cy, 40, { fill: glowFill(starColor), cls: 'star-halo' });
      const sun = s.circle(sunX, cy, 13, { fill: coreFill(starColor) });
      const lbl = label ? s.text(sunX, cy + 36, label, { size: 14, color: color.muted }) : null;
      const ast = s.circle(...pos(0), 6, { fill: planetColor, style: 'filter: drop-shadow(0 0 5px #9fc8ff)' });
      return {
        cx, cy, a, b, e, sunX, path, glow, sun, label: lbl, ast, planet: ast, pos,
        place(el, phase) {
          const [x, y] = pos(phase); el.setAttribute('cx', x); el.setAttribute('cy', y);
          el.dataset.phase = ((phase % 1) + 1) % 1; // จำตำแหน่งไว้ ให้สไลด์ถัดไปโคจรต่อได้
        },
        /** เฟสปัจจุบัน (0–1) ของดาว — ใช้ให้สไลด์ถัดไปเริ่มต่อจากเดิม เช่น const p0 = o.phase() */
        phase: (el = ast) => +(el.dataset.phase || 0),
        /** เส้นทางโคจร: arc(p) = จากเฟส 0 ถึง p · arc(p0, p1) = จาก p0 ถึง p1 */
        arc(p0, p1) {
          if (p1 === undefined) [p0, p1] = [0, p0];
          const n = Math.max(1, Math.ceil(160 * Math.abs(p1 - p0))), pts = [];
          for (let k = 0; k <= n; k++) pts.push(pos(p0 + (p1 - p0) * k / n));
          return 'M' + pts.map(q => q.map(n => n.toFixed(1)).join(',')).join(' L');
        },
      };
    },

    // ======================= เวลา =======================
    /** ทำอะไรก็ได้เป็นเวลา dur วินาที: fn(t) ถูกเรียกทุกเฟรม t วิ่งจาก 0 → 1 */
    tween(dur, fn, e = ease.inOut, intro = false) {
      if (stopped) return never;
      return new Promise(res => {
        const t0 = performance.now(), job = { fn, e, intro };
        active.add(job);
        const f = now => {
          if (stopped) return;
          const p = Math.min((now - t0) / 1000 * animOpts.speed / Math.max(dur, 0.001), 1);
          fn(e(p), p);
          if (p < 1) requestAnimationFrame(f); else { active.delete(job); res(); }
        };
        requestAnimationFrame(f);
      });
    },
    /** รอ sec วินาที · ตัวอย่าง: await s.wait(1) */
    wait: sec => s.tween(sec, () => {}),
    /** เล่นหลายอย่างพร้อมกัน · ตัวอย่าง: await s.all(s.grow(a), s.fadeIn(b)) */
    all: (...ps) => (stopped ? never : Promise.all(ps)),
    /**
     * วนทำตลอดจนเปลี่ยนสไลด์ (ไม่ต้อง await) — fn(t) โดย t = เวลา (วินาที)
     * นาฬิกานับต่อเนื่องข้ามสไลด์ในชุดเดียวกัน → ของที่โคจร/กะพริบอยู่จะไม่กลับไปเริ่มใหม่
     */
    loop(fn) {
      if (stopped) return;
      ctx.clock0 ??= performance.now();
      const f = now => { if (stopped) return; fn(Math.max(0, now - ctx.clock0) / 1000 * animOpts.speed); requestAnimationFrame(f); };
      requestAnimationFrame(f);
    },

    // ======================= เคลื่อนไหว =======================
    /** แสดงทันที */
    show(el) { el.__out = false; el.style.opacity = 1; return el; },
    /** ซ่อนทันที */
    hide(el) { if (!isIntro(el)) el.style.opacity = 0; return el; },
    /** ค่อยๆ ปรากฏ */
    fadeIn(el, dur = 0.6) {
      el.__out = false;
      if (isIntro(el)) {
        const o0 = parseFloat(el.style.opacity);
        if (!(o0 < 0.99)) return skip(el);
        el.__intro = false;
        return s.tween(0.3, t => el.style.opacity = lerp(o0, 1, t), ease.inOut, true);
      }
      el.style.opacity = 0; return s.tween(dur, t => el.style.opacity = t, ease.inOut, true);
    },
    /** ค่อยๆ จางหาย */
    fadeOut(el, dur = 0.5) {
      const o0 = +(el.style.opacity || 1);
      el.__out = true; // หยุดกะพริบ (s.pulse) ด้วย
      return s.tween(dur, t => el.style.opacity = o0 * (1 - t));
    },
    /** เขียนขึ้นมา: จางเข้า + ลอยขึ้นเล็กน้อย (เหมาะกับข้อความ/สมการ) */
    write(el, dur = 0.8) {
      if (isIntro(el)) return s.fadeIn(el);
      el.style.opacity = 0;
      return s.tween(dur, (t, p) => {
        el.style.opacity = t; el.style.transform = p >= 1 ? '' : `translateY(${(1 - t) * 12}px)`;
      }, ease.out, true);
    },
    /** ลากเส้นให้ปรากฏทีละนิด (ใช้กับเส้น วงกลม วงรี กราฟ และกลุ่ม/วัตถุ 3 มิติ) */
    draw(el, dur = 1) {
      if (el.tagName === 'g') { el.__intro = false; return s.all(...[...el.children].filter(c => c.getTotalLength).map(c => s.draw(c, dur))); }
      if (isIntro(el)) return skip(el);
      const len = el.getTotalLength ? el.getTotalLength() : 1000;
      const dash = el.getAttribute('stroke-dasharray');
      el.style.strokeDasharray = len; el.style.strokeDashoffset = len;
      return s.tween(dur, (t, p) => {
        el.style.strokeDashoffset = len * (1 - t);
        if (p >= 1) { el.style.strokeDasharray = dash || ''; el.style.strokeDashoffset = ''; }
      }, ease.inOut, true);
    },
    /** ขยายจากจุดศูนย์กลาง (เด้งเล็กน้อย) */
    grow(el, dur = 0.6) {
      if (isIntro(el)) return skip(el);
      el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
      el.style.transform = 'scale(0)';
      return s.tween(dur, (t, p) => el.style.transform = p >= 1 ? '' : `scale(${t})`, ease.back, true);
    },
    /** ย้ายจุดกึ่งกลางของรูปไปที่ (x, y) ทันที */
    place(el, x, y) {
      const b = el.getBBox();
      el.style.translate = `${x - (b.x + b.width / 2)}px ${y - (b.y + b.height / 2)}px`;
      return el;
    },
    /** เลื่อนจุดกึ่งกลางของรูปไปที่ (x, y) ในเวลา dur วินาที · ใช้ได้กับทุกรูป */
    moveTo(el, x, y, dur = 1, e = ease.inOut) {
      const b = el.getBBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      const [tx0 = 0, ty0 = 0] = (el.style.translate || '').split(' ').map(v => parseFloat(v) || 0);
      return s.tween(dur, t => el.style.translate = `${lerp(tx0, x - cx, t)}px ${lerp(ty0, y - cy, t)}px`, e);
    },
    /** เปลี่ยนค่าตัวเลขของ attribute เช่น s.move(c, { cx: 400, r: 20 }) (ขั้นสูง) */
    move(el, to, dur = 1, e = ease.inOut) {
      const from = Object.fromEntries(Object.keys(to).map(k => [k, +el.getAttribute(k)]));
      return s.tween(dur, t => { for (const k in to) el.setAttribute(k, lerp(from[k], to[k], t)); }, e);
    },
    /** ให้รูปโคจรเป็นวงกลมรอบ (cx, cy) รัศมี r รอบละ period วินาที (วนตลอด ไม่ต้อง await) */
    revolve(el, cx, cy, r, period = 4) {
      s.loop(t => s.place(el, cx + r * Math.cos(2 * Math.PI * t / period), cy - r * Math.sin(2 * Math.PI * t / period)));
    },
    /** กะพริบ/เต้นเป็นจังหวะ (วนตลอด ไม่ต้อง await) */
    pulse(el, period = 1.2) {
      s.loop(t => { if (!el.__out) el.style.opacity = 0.55 + 0.45 * Math.cos(2 * Math.PI * t / period); });
    },
    /** เปลี่ยนสี (ใช้ได้กับทุกรูป เปลี่ยนทั้งสีพื้นและสีเส้น) · ตัวอย่าง: await s.recolor(c, s.color.warn) */
    recolor(el, c, dur = 0.5) {
      const paint = e => {
        e.style.transition = `fill ${dur}s, stroke ${dur}s, color ${dur}s`;
        if (e.tagName === 'foreignObject') e.firstElementChild.style.color = c;
        else if (e.tagName === 'g') [...e.children].forEach(paint);
        else {
          const f = e.getAttribute('fill');
          if (f && f !== 'none') e.setAttribute('fill', c);
          if (e.getAttribute('stroke')) e.setAttribute('stroke', c);
        }
      };
      paint(el);
      return s.wait(dur);
    },
    /** ตัวเลขวิ่ง · ตัวอย่าง: await s.count(t, 0, 8, 2, v => `t = ${v.toFixed(1)} ปี`) */
    count(el, from, to, dur = 1, format = v => v.toFixed(0)) {
      return s.tween(dur, t => el.textContent = format(lerp(from, to, t)), ease.out);
    },
    /** เปลี่ยนสมการ: จางออก → เปลี่ยน → จางเข้า */
    async retex(el, latex, dur = 0.5) {
      await s.fadeOut(el, dur / 2);
      el.firstElementChild.innerHTML = katex.renderToString(latex, { throwOnError: false, strict: false });
      await s.fadeIn(el, dur / 2);
    },

    // ======================= สมการแยกพจน์ (ย้ายข้าง ยุบพจน์ แทนค่า) =======================
    /**
     * สมการที่แยกเป็นพจน์ๆ — แต่ละพจน์ขยับไปตำแหน่งใหม่ได้ด้วย s.eqTo
     * tokens = ['2x', '+3', '=', '11'] (พจน์ละช่อง, LaTeX) · ตั้งชื่อเรียกพจน์: ['\\frac{8}{2}', 'f']
     * เศษส่วนที่ย้ายตัวบน/ล่างได้: { num: ['x'], den: ['4'] }
     * colors = { ชื่อพจน์: สี } · ตัวอย่าง: const eq = s.eq(320, 180, ['2x', '+3', '=', '11'], { size: 40 })
     */
    eq(x, y, tokens, { size = 30, color: c = color.text, w = 620, h = 120, colors = {} } = {}) {
      const fo = s.add('foreignObject', { x: x - w / 2, y: y - h / 2, height: h }, root, `eq|${JSON.stringify(tokens)}|${size}|${c}|${w}`);
      fo.setAttribute('width', w);
      fo.style.overflow = 'visible'; // พจน์ที่บินมาจากนอกกรอบต้องเห็นตลอดทาง
      fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" class="eqbox" style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:${c};font-size:${size}px"></div>`;
      fo.__eq = { colors: { ...colors } };
      fo.firstChild.appendChild(eqRow(tokens, fo.__eq.colors));
      return fo;
    },
    /**
     * เปลี่ยนสมการเป็นแถวพจน์ใหม่: พจน์ชื่อเดียวกันจะ "เลื่อน" ไปตำแหน่งใหม่ (ย้ายข้าง/สลับที่)
     * พจน์ที่หายไปจะจางออก · พจน์ใหม่จะจางเข้า
     * from = { พจน์ใหม่: 'พจน์เดิม' | ['พจน์เดิม', ...] | รูปบนเวที }
     *   'พจน์เดิม' = พจน์เดิมบินมารวม/กลายเป็นพจน์ใหม่ (ยุบพจน์, ย้ายข้างแล้วเปลี่ยนเครื่องหมาย)
     *   รูปบนเวที = ค่าบินออกมาจากรูปนั้น (ดึงตัวแปรจากวัตถุมาแทนค่า)
     * พจน์ที่ข้ามเครื่องหมาย = จะกระโดดโค้งข้ามไป · arc = ความสูงที่กระโดด (0 = เลื่อนตรงๆ)
     * ตัวอย่าง: await s.eqTo(eq, ['2x', '=', '11', '-3'], { from: { '-3': '+3' } })
     */
    eqTo(fo, tokens, { dur = 1, from = {}, colors = {}, arc = 42 } = {}) {
      const st = fo.__eq;
      if (!st) throw new Error('s.eqTo ใช้ได้กับสมการที่สร้างด้วย s.eq เท่านั้น');
      Object.assign(st.colors, colors);
      const box = fo.firstChild;
      box.querySelectorAll('.ghost').forEach(g => g.remove());
      const old = box.querySelector('.eqrow');
      const oldSp = [...old.querySelectorAll('.tk')];
      oldSp.forEach(sp => { sp.style.transform = ''; sp.style.opacity = ''; });
      const oldPos = oldSp.map(stageRect);
      // แถวเดิมกลายเป็น "เงา" ค้างที่เดิม ใช้จางออก/บินออก
      const ol = old.offsetLeft, ot = old.offsetTop;
      old.classList.add('ghost');
      old.style.position = 'absolute'; old.style.left = ol + 'px'; old.style.top = ot + 'px';
      const row = eqRow(tokens, st.colors);
      box.appendChild(row);
      const newSp = [...row.querySelectorAll('.tk')], newPos = newSp.map(stageRect);
      // โค้งข้ามเครื่องหมาย = : ตัวที่อยู่ล่าง (ตัวส่วน) อ้อมลงล่าง ตัวอื่นอ้อมขึ้นบน
      const eqAt = (sps, pos) => { const k = sps.findIndex(sp => sp.dataset.k === '='); return k < 0 ? null : pos[k]; };
      const e0 = eqAt(oldSp, oldPos), e1 = eqAt(newSp, newPos);
      const hop = (Q, P) => (e0 && e1 && (Q.cx - e0.cx) * (P.cx - e1.cx) < 0 ? (Q.cy > e0.cy + 8 ? arc : -arc) : 0);
      const used = new Set(), jobs = [];
      const take = key => { const i = oldSp.findIndex((sp, j) => !used.has(j) && sp.dataset.k === key); if (i >= 0) used.add(i); return i; };
      // 1) พจน์ใหม่ที่มีที่มาระบุใน from
      newSp.forEach((sp, i) => {
        const src = from[sp.dataset.k];
        if (src == null) return;
        const P = newPos[i];
        if (typeof src === 'object' && !Array.isArray(src)) { // รูปบนเวที/พจน์ HTML
          const [x, y] = anyCenter(src);
          jobs.push(t => { sp.style.transform = `translate(${(x - P.cx) * (1 - t)}px, ${(y - P.cy) * (1 - t)}px) scale(${lerp(0.7, 1, t)})`; sp.style.opacity = Math.min(1, 0.4 + t); });
          return;
        }
        for (const k of [].concat(src)) {
          const j = take(String(k));
          if (j < 0) continue;
          const g = oldSp[j], Q = oldPos[j];
          const h = hop(Q, P), one = ![].concat(src).slice(1).length;
          jobs.push(t => { g.style.transform = `translate(${(P.cx - Q.cx) * t}px, ${(P.cy - Q.cy) * t + h * Math.sin(Math.PI * t)}px)`; g.style.opacity = 1 - t; });
          // พจน์เดียว → พจน์เดียว: ตัวใหม่บินตามเส้นทางเดียวกัน (เปลี่ยนเครื่องหมายระหว่างทาง)
          if (one) jobs.push(t => { sp.style.transform = `translate(${(Q.cx - P.cx) * (1 - t)}px, ${(Q.cy - P.cy) * (1 - t) + h * Math.sin(Math.PI * t)}px)`; });
        }
        jobs.push(t => { sp.style.opacity = t; });
      });
      // 2) พจน์ชื่อเดียวกัน → เลื่อนไปที่ใหม่
      newSp.forEach((sp, i) => {
        if (from[sp.dataset.k] != null) return;
        const j = take(sp.dataset.k), P = newPos[i];
        if (j >= 0) {
          const Q = oldPos[j], h = hop(Q, P);
          oldSp[j].style.visibility = 'hidden';
          jobs.push(t => { sp.style.transform = `translate(${(Q.cx - P.cx) * (1 - t)}px, ${(Q.cy - P.cy) * (1 - t) + h * Math.sin(Math.PI * t)}px)`; });
        } else jobs.push(t => { sp.style.opacity = t; sp.style.transform = `translateY(${-14 * (1 - t)}px)`; }); // พจน์ใหม่
      });
      // 3) พจน์เดิมที่ไม่ได้ใช้ → จางหาย
      oldSp.forEach((g, j) => { if (!used.has(j)) jobs.push(t => { g.style.opacity = 1 - t; g.style.transform = `translateY(${14 * t}px)`; }); });
      jobs.forEach(f => f(0));
      return s.tween(dur, (t, p) => {
        jobs.forEach(f => f(t));
        if (p >= 1) { old.remove(); newSp.forEach(sp => { sp.style.transform = ''; sp.style.opacity = ''; }); }
      }, ease.inOut, true);
    },
    /** พจน์ในสมการที่ชื่อ key (ได้เป็นรายการ) · ใช้กับ s.flash / s.focus ได้ เช่น s.flash(s.part(eq, 'x')[0]) */
    part: (fo, key) => [...fo.querySelectorAll('.eqrow:not(.ghost) .tk')].filter(sp => sp.dataset.k === String(key)),
    /** เปลี่ยนสีพจน์ในสมการ (เน้นพจน์) · ตัวอย่าง: await s.mark(eq, '2x', s.color.sun) */
    mark(fo, key, c = color.sun, dur = 0.4) {
      if (fo.__eq) fo.__eq.colors[key] = c;
      s.part(fo, key).forEach(sp => { sp.style.transition = `color ${dur}s`; sp.style.color = c; });
      return s.wait(dur);
    },
    /** ขีดฆ่าพจน์ในสมการ (พจน์ที่หักล้างกัน / ตัดทิ้ง) · ตัวอย่าง: await s.cancel(eq, '-4') */
    cancel(fo, key, { color: c = color.warn, dur = 0.5 } = {}) {
      // วัดกรอบตัวอักษรจริงของพจน์ (ไม่รวมช่องว่างเหนือ/ใต้บรรทัด) แล้ววางเส้นทแยงพอดีกรอบนั้น
      const lines = s.part(fo, key).map(sp => {
        const g = (sp.querySelector('.katex-html') || sp).getBoundingClientRect(), r = sp.getBoundingClientRect();
        const k = sp.offsetWidth ? r.width / sp.offsetWidth : 1; // อัตราย่อขยายของจอ → หน่วยในสมการ
        const pad = 0.12 * parseFloat(getComputedStyle(sp).fontSize);
        const L = (g.left - r.left) / k - pad, T = (g.top - r.top) / k - pad / 2, W = g.width / k + 2 * pad, H = g.height / k + pad;
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.style.cssText = `position:absolute;left:${L}px;top:${T}px;width:${W}px;height:${H}px;overflow:visible;pointer-events:none`;
        const ln = document.createElementNS(NS, 'line');
        for (const [a, v] of Object.entries({ x1: 0, y1: H, x2: W, y2: 0, stroke: c, 'stroke-width': Math.max(2, pad * 0.8), 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 })) ln.setAttribute(a, v);
        svg.appendChild(ln); sp.appendChild(svg);
        return ln;
      });
      return s.tween(dur, t => lines.forEach(ln => ln.setAttribute('stroke-dashoffset', 1 - t)), ease.out, true);
    },
    /** ให้รูป (เช่น ป้ายค่า v) ติดตามวัตถุที่เคลื่อนที่ ห่าง (dx, dy) ตลอด · ไม่ต้อง await */
    follow(el, target, dx = 0, dy = -30) {
      s.always(() => { if (!target.isConnected) return; const [x, y] = s.center(target); s.place(el, x + dx, y + dy); });
      return el;
    },
    /** ข้อความที่อัปเดตตัวเลขตลอด เช่น s.live(lab, () => 't = ' + k.value.toFixed(1) + ' s') · ไม่ต้อง await */
    live(el, fn) {
      s.always(() => {
        const v = String(fn());
        if (el.__live === v) return;
        el.__live = v;
        if (el.tagName === 'foreignObject') el.firstElementChild.innerHTML = katex.renderToString(v, { throwOnError: false, strict: false });
        else el.textContent = v;
      });
      return el;
    },

    // ======================= รูปทรงคณิตศาสตร์ (แบบ Manim) =======================
    // มุมทุกคำสั่งในหมวดนี้เป็น "องศา ทวนเข็มนาฬิกา เริ่มจากทางขวา" แบบคณิตศาสตร์ (0 = ขวา, 90 = บน)
    /** ส่วนโค้งของวงกลม ศูนย์กลาง (x, y) รัศมี r จากมุม a0 ถึง a1 (องศา) · ตัวอย่าง: s.arc(320, 180, 80, 0, 120) */
    arc: (x, y, r, a0, a1, o = {}) => s.path(D(arcPts(x, y, r, a0, a1)), { stroke: color.accent, ...o }),
    /** เสี้ยววงกลม (รูปพาย) ทึบ จากมุม a0 ถึง a1 · ตัวอย่าง: s.sector(320, 180, 100, 0, 60) */
    sector: (x, y, r, a0, a1, o = {}) => s.path(D([[x, y], ...arcPts(x, y, r, a0, a1)]) + ' Z', { fill: 'rgba(124,196,255,0.25)', stroke: color.accent, ...o }),
    /** รูปหลายเหลี่ยมจากจุด [[x,y], ...] (ปิดรูปให้เอง) · ตัวอย่าง: s.polygon([[200,280],[440,280],[320,80]]) */
    polygon: (pts, o = {}) => s.path(D(pts) + ' Z', { stroke: color.accent, ...o }),
    /** รูป n เหลี่ยมด้านเท่า ศูนย์กลาง (x, y) รัศมี r · ตัวอย่าง: s.regular(320, 180, 80, 6) */
    regular: (x, y, r, n = 6, o = {}) => s.polygon(Array.from({ length: n }, (_, i) => {
      const a = (90 + 360 * i / n) * rad; return [x + r * Math.cos(a), y - r * Math.sin(a)];
    }), o),
    /** เส้นโค้งพาราเมตริก fn(t) = [x, y] บนจอ เมื่อ t จาก t0 ถึง t1 · ตัวอย่าง: s.parametric(t => [320 + 100*Math.cos(t), 180 - 60*Math.sin(2*t)], 0, 2*Math.PI) */
    parametric(fn, t0 = 0, t1 = 1, { n = 240, ...o } = {}) {
      return s.polyline(Array.from({ length: n + 1 }, (_, i) => fn(lerp(t0, t1, i / n))), { stroke: color.accent, width: 2.5, ...o });
    },
    /**
     * เครื่องหมายมุมที่จุดยอด (x, y) จากทิศ a0 ถึง a1 (องศา) · มุม 90° จะเป็นรูปมุมฉากให้เอง
     * ตัวอย่าง: s.angle(200, 280, 0, 40, { label: '\\theta' })
     */
    angle(x, y, a0, a1, { r = 30, label = '', color: c = color.sun, ...o } = {}) {
      const g = s.group();
      if (Math.abs(Math.abs(a1 - a0) - 90) < 1e-6) {
        const k = r * 0.6, u = [Math.cos(a0 * rad), -Math.sin(a0 * rad)], w = [Math.cos(a1 * rad), -Math.sin(a1 * rad)];
        s.add('path', { d: D([[x + u[0] * k, y + u[1] * k], [x + (u[0] + w[0]) * k, y + (u[1] + w[1]) * k], [x + w[0] * k, y + w[1] * k]]), fill: 'none', stroke: c, width: 2, ...o }, g);
      } else s.add('path', { d: D(arcPts(x, y, r, a0, a1)), fill: 'none', stroke: c, width: 2, ...o }, g);
      if (label) {
        const m = (a0 + a1) / 2 * rad, R = r + 16;
        g.label = s.tex(x + R * Math.cos(m), y - R * Math.sin(m), label, { size: 18, color: c, w: 120, h: 40 });
        g.appendChild(g.label);
      }
      return g;
    },
    /**
     * วงเล็บปีกกาจาก (x1, y1) ถึง (x2, y2) + ป้าย (LaTeX) · ปีกกาอยู่ "ขวามือ" เมื่อเดินจากจุดแรกไปจุดที่สอง
     * (ซ้าย→ขวา = อยู่ใต้เส้น, ขวา→ซ้าย = อยู่บนเส้น) · ตัวอย่าง: s.brace(120, 300, 520, 300, { label: 'd' })
     */
    brace(x1, y1, x2, y2, { label = '', h = 12, color: c = color.text, ...o } = {}) {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
      const P = (u, v) => `${(x1 + u * ux + v * nx).toFixed(1)},${(y1 + u * uy + v * ny).toFixed(1)}`;
      const q = Math.min(10, L / 4), m = L / 2;
      const d = `M${P(0, 0)} Q${P(0, h / 2)} ${P(q, h / 2)} L${P(m - q, h / 2)} Q${P(m, h / 2)} ${P(m, h)} Q${P(m, h / 2)} ${P(m + q, h / 2)} L${P(L - q, h / 2)} Q${P(L, h / 2)} ${P(L, 0)}`;
      const g = s.group();
      s.add('path', { d, fill: 'none', stroke: c, width: 2, 'stroke-linejoin': 'round', ...o }, g);
      if (label) {
        const k = h + 20;
        g.label = s.tex(x1 + m * ux + k * nx, y1 + m * uy + k * ny, label, { size: 20, color: c, w: 220, h: 40 });
        g.appendChild(g.label);
      }
      return g;
    },
    /** กรอบล้อมรอบรูป (เน้น) · ตัวอย่าง: s.box(eq) */
    box(el, { pad = 8, ...o } = {}) {
      const b = bb(el);
      return s.rect(b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad, { stroke: color.sun, ...o });
    },
    /** ขีดเส้นใต้รูป/ข้อความ/สมการ */
    underline(el, { gap = 6, ...o } = {}) {
      const b = bb(el);
      return s.line(b.x, b.y + b.height + gap, b.x + b.width, b.y + b.height + gap, { stroke: color.sun, ...o });
    },
    /** กากบาททับรูป (เช่น ตัดพจน์ทิ้ง / คำตอบผิด) */
    cross(el, { pad = 4, ...o } = {}) {
      const b = bb(el), g = s.group(), x0 = b.x - pad, y0 = b.y - pad, x1 = b.x + b.width + pad, y1 = b.y + b.height + pad;
      s.add('line', { x1: x0, y1: y0, x2: x1, y2: y1, stroke: color.warn, width: 3, cap: 'round', ...o }, g);
      s.add('line', { x1: x0, y1, x2: x1, y2: y0, stroke: color.warn, width: 3, cap: 'round', ...o }, g);
      return g;
    },
    /** จุดกึ่งกลางของรูปบนจอ [x, y] (รวมระยะที่เลื่อนไปแล้ว) · ตัวอย่าง: const [x, y] = s.center(c) */
    center(el) {
      if (!(el instanceof SVGElement)) return anyCenter(el); // พจน์ในสมการ (s.part)
      const b = el.getBBox(), [tx, ty] = shift(el); return [b.x + b.width / 2 + tx, b.y + b.height / 2 + ty];
    },
    /** วางรูปไว้ข้างรูปอื่น · dir = 'right' | 'left' | 'up' | 'down' · ตัวอย่าง: s.nextTo(label, c, 'down') */
    nextTo(el, other, dir = 'right', gap = 12) {
      const a = bb(el), b = bb(other), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      const d = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }[dir] || [1, 0];
      return s.place(el, cx + d[0] * (b.width / 2 + gap + a.width / 2), cy + d[1] * (b.height / 2 + gap + a.height / 2));
    },
    /** เส้นจำนวน จาก from ถึง to ทีละ step วางที่ y จาก x0 ถึง x1 · ตำแหน่งบนจอของค่า v: nl.x(v) */
    numberLine({ x0 = 60, x1 = 580, y = 300, from = 0, to = 10, step = 1, labels = true, ...o } = {}) {
      const g = s.group(), X = v => x0 + (v - from) / (to - from) * (x1 - x0);
      s.add('line', { x1: x0 - 12, y1: y, x2: x1 + 16, y2: y, stroke: color.muted, width: 2, 'marker-end': 'url(#arrowhead)', ...o }, g);
      for (let i = 0, v = from; v <= to + 1e-9; v = from + ++i * step) {
        s.add('line', { x1: X(v), y1: y - 6, x2: X(v), y2: y + 6, stroke: color.muted, width: 2 }, g);
        if (labels) g.appendChild(s.text(X(v), y + 22, fmtNum(v), { size: 14, color: color.muted }));
      }
      g.x = X;
      return g;
    },
    /** ตารางเส้นพื้นหลัง (แบบกระดาษกราฟ) ในกรอบ box ทุกๆ gap พิกเซล */
    grid({ box = [0, 0, W, H], gap = 40, ...o } = {}) {
      const [bx, by, bw, bh] = box, g = s.group();
      for (let x = bx; x <= bx + bw + 0.1; x += gap) s.add('line', { x1: x, y1: by, x2: x, y2: by + bh, stroke: color.line, width: 1, opacity: 0.35, ...o }, g);
      for (let y = by; y <= by + bh + 0.1; y += gap) s.add('line', { x1: bx, y1: y, x2: bx + bw, y2: y, stroke: color.line, width: 1, opacity: 0.35, ...o }, g);
      return g;
    },
    /**
     * ระบบพิกัดแบบ Manim (Axes): แกนมีขีดและตัวเลข แล้ววาดด้วยค่าจริงของกราฟ ไม่ต้องคิดพิกเซลเอง
     * x: [ต่ำสุด, สูงสุด, ระยะขีด] · y: [ต่ำสุด, สูงสุด, ระยะขีด] · box = [x, y, กว้าง, สูง] บนจอ
     * คืนค่า ax (ใช้ fadeIn/draw ได้) พร้อมคำสั่ง ax.plot, ax.dot, ax.label, ax.area, ax.riemann, ax.tangent, ax.param, ax.vline, ax.hline, ax.toPx
     * ตัวอย่าง: const ax = s.coords({ x: [0, 5, 1], y: [0, 25, 5] }); await s.draw(ax.plot(x => x * x));
     */
    coords({ box = [70, 30, 520, 280], x: [xa, xb, xs = 1] = [0, 10, 1], y: [ya, yb, ys = 1] = [0, 10, 1], xLabel = '', yLabel = '', grid = false, nums = true } = {}) {
      const [bx, by, bw, bh] = box, g = s.group();
      const X = v => bx + (v - xa) / (xb - xa) * bw, Y = v => by + bh - (v - ya) / (yb - ya) * bh;
      const cl = (v, a, b) => Math.min(Math.max(v, a), b);
      const ox = X(cl(0, xa, xb)), oy = Y(cl(0, ya, yb)); // แกนผ่านจุด 0 (ถ้าอยู่ในช่วง)
      const ticks = (a, b, st) => { const r = []; for (let i = Math.ceil(a / st - 1e-9); i * st <= b + 1e-9; i++) r.push(+(i * st).toFixed(6)); return r; };
      if (grid) {
        for (const v of ticks(xa, xb, xs)) s.add('line', { x1: X(v), y1: by, x2: X(v), y2: by + bh, stroke: color.line, width: 1, opacity: 0.35 }, g);
        for (const v of ticks(ya, yb, ys)) s.add('line', { x1: bx, y1: Y(v), x2: bx + bw, y2: Y(v), stroke: color.line, width: 1, opacity: 0.35 }, g);
      }
      s.add('line', { x1: bx, y1: oy, x2: bx + bw + 12, y2: oy, stroke: color.muted, width: 1.5, 'marker-end': 'url(#arrowhead)' }, g);
      s.add('line', { x1: ox, y1: by + bh, x2: ox, y2: by - 12, stroke: color.muted, width: 1.5, 'marker-end': 'url(#arrowhead)' }, g);
      for (const v of ticks(xa, xb, xs)) {
        s.add('line', { x1: X(v), y1: oy - 4, x2: X(v), y2: oy + 4, stroke: color.muted, width: 1.5 }, g);
        if (nums && v !== 0) g.appendChild(s.text(X(v), oy + 16, fmtNum(v), { size: 12, color: color.muted }));
      }
      for (const v of ticks(ya, yb, ys)) {
        s.add('line', { x1: ox - 4, y1: Y(v), x2: ox + 4, y2: Y(v), stroke: color.muted, width: 1.5 }, g);
        if (nums && v !== 0) g.appendChild(s.text(ox - 8, Y(v), fmtNum(v), { size: 12, color: color.muted, anchor: 'end' }));
      }
      if (xLabel) g.appendChild(s.text(bx + bw + 14, oy - 14, xLabel, { size: 15, color: color.muted, anchor: 'end' }));
      if (yLabel) g.appendChild(s.text(ox + 10, by - 14, yLabel, { size: 15, color: color.muted, anchor: 'start' }));
      const span = yb - ya;
      Object.assign(g, {
        /** ค่า (x, y) ของกราฟ → ตำแหน่งบนจอ [px, py] */
        toPx: (x, y) => [X(x), Y(y)], X, Y,
        /** กราฟ y = fn(x) (ช่วง from–to ตั้งได้) ส่วนที่เกินแกนจะถูกตัดทิ้ง */
        plot(fn, { from = xa, to = xb, n = 240, ...o } = {}) {
          let d = '', pen = false;
          for (let i = 0; i <= n; i++) {
            const xv = lerp(from, to, i / n), yv = fn(xv);
            if (Number.isFinite(yv) && yv >= ya - span * 0.02 && yv <= yb + span * 0.02) {
              d += (pen ? ' L' : d ? ' M' : 'M') + X(xv).toFixed(2) + ',' + Y(yv).toFixed(2); pen = true;
            } else pen = false;
          }
          return s.path(d, { stroke: color.accent, width: 2.5, ...o });
        },
        /** เส้นโค้งพาราเมตริก fn(t) = [x, y] (ค่าในกราฟ) */
        param: (fn, t0, t1, { n = 240, ...o } = {}) => s.polyline(Array.from({ length: n + 1 }, (_, i) => { const [p, q] = fn(lerp(t0, t1, i / n)); return [X(p), Y(q)]; }), { stroke: color.accent, width: 2.5, ...o }),
        /** จุดที่ค่า (x, y) */
        dot: (x, y, o = {}) => s.circle(X(x), Y(y), 5, { fill: color.sun, ...o }),
        /** สมการ/ป้าย LaTeX ที่ค่า (x, y) */
        label: (x, y, latex, o = {}) => s.tex(X(x), Y(y), latex, { size: 18, w: 220, h: 40, ...o }),
        /** เส้นประตั้งจากแกน x ขึ้นไปที่ (x, y) */
        vline: (x, y, o = {}) => s.line(X(x), oy, X(x), Y(y), { stroke: color.muted, width: 1.5, dash: '4 4', ...o }),
        /** เส้นประนอนจากแกน y ไปที่ (x, y) */
        hline: (x, y, o = {}) => s.line(ox, Y(y), X(x), Y(y), { stroke: color.muted, width: 1.5, dash: '4 4', ...o }),
        /** พื้นที่ใต้กราฟ fn จาก x = a ถึง b (หรือระหว่าง 2 กราฟ: { fn2: x => ... }) */
        area(fn, a, b, { fn2 = () => cl(0, ya, yb), n = 120, ...o } = {}) {
          const top = [], bot = [];
          for (let i = 0; i <= n; i++) { const xv = lerp(a, b, i / n); top.push([X(xv), Y(cl(fn(xv), ya, yb))]); bot.unshift([X(xv), Y(cl(fn2(xv), ya, yb))]); }
          return s.path(D([...top, ...bot]) + ' Z', { fill: 'rgba(124,196,255,0.3)', stroke: 'none', ...o });
        },
        /** สี่เหลี่ยมผลรวมรีมันน์ n ชิ้น จาก a ถึง b · at = 'left' | 'mid' | 'right' · คืนกลุ่ม (ใช้ s.stagger ให้ขึ้นทีละแท่งได้) */
        riemann(fn, a, b, n = 8, { at = 'left', ...o } = {}) {
          const grp = s.group(), dx = (b - a) / n, y0 = Y(cl(0, ya, yb));
          for (let i = 0; i < n; i++) {
            const h = fn(a + (i + (at === 'mid' ? 0.5 : at === 'right' ? 1 : 0)) * dx), yy = Y(cl(h, ya, yb));
            const r = s.add('rect', { x: X(a + i * dx), y: Math.min(yy, y0), height: Math.abs(y0 - yy), fill: color.purple, 'fill-opacity': 0.45, stroke: color.purple, width: 1, ...o }, grp);
            r.setAttribute('width', Math.abs(X(a + dx) - X(a)));
          }
          return grp;
        },
        /** สนามเวกเตอร์ 2 มิติ fn(x, y) = [u, v] ทุกขีดของแกน (คืนกลุ่ม) · step = ระยะห่าง · len = ยาวสุดกี่พิกเซล */
        field(fn, { step = [xs, ys], len = 26, color: c = color.accent, width = 1.6 } = {}) {
          const grp = s.group({ 'data-k': 'field' }), P = [];
          for (const a of ticks(xa, xb, step[0])) for (const b of ticks(ya, yb, step[1])) { const [p, q] = fn(a, b), m = Math.hypot(p, q); if (m > 1e-9 && Number.isFinite(m)) P.push([a, b, p, q, m]); }
          const top = [...P].sort((a, b) => a[4] - b[4])[Math.floor(P.length * 0.9)]?.[4] || 1;
          for (const [a, b, p, q, m] of P) {
            const k = Math.min(1, m / top), h = len * (0.35 + 0.65 * k) / 2 / m, x = X(a), y = Y(b);
            s.add('line', { x1: (x - p * h).toFixed(1), y1: (y + q * h).toFixed(1), x2: (x + p * h).toFixed(1), y2: (y - q * h).toFixed(1), stroke: c, opacity: (0.35 + 0.65 * k).toFixed(2), width, cap: 'round', 'marker-end': 'url(#arrowhead)' }, grp);
          }
          return grp;
        },
        /** เส้นสัมผัสกราฟ fn ที่ x0 ยาว len (หน่วยแกน x) · ความชันอยู่ที่ เส้น.slope */
        tangent(fn, x0, len = (xb - xa) / 3, o = {}) {
          const h = (xb - xa) * 1e-4, m = (fn(x0 + h) - fn(x0 - h)) / (2 * h), y0 = fn(x0);
          const el = s.line(X(x0 - len / 2), Y(y0 - m * len / 2), X(x0 + len / 2), Y(y0 + m * len / 2), { stroke: color.sun, ...o });
          el.slope = m;
          return el;
        },
      });
      return g;
    },

    // ======================= แอนิเมชันแบบ Manim =======================
    /** พิมพ์ข้อความทีละตัวอักษร (AddTextLetterByLetter) · ใช้กับ s.text */
    typewriter(el, dur = null) {
      if (isIntro(el)) return skip(el);
      if (el.tagName !== 'text') return s.write(el, dur ?? 0.8);
      const full = el.textContent;
      const parts = typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(full)].map(x => x.segment) : [...full];
      el.textContent = ''; el.style.opacity = 1;
      return s.tween(dur ?? Math.min(2.5, 0.05 * parts.length + 0.2), (t, p) => {
        el.textContent = parts.slice(0, p >= 1 ? parts.length : Math.round(parts.length * t)).join('');
      }, ease.linear, true);
    },
    /** วาดเส้นขอบก่อน แล้วค่อยเติมสีพื้น (DrawBorderThenFill) */
    drawFill(el, dur = 1.2) {
      if (el.tagName === 'g') { el.__intro = false; return s.all(...[...el.children].map(c => s.drawFill(c, dur))); }
      if (isIntro(el)) return skip(el);
      if (!isGeo(el)) return s.write(el, dur);
      const f = el.getAttribute('fill'), st = el.getAttribute('stroke');
      if (!f || f === 'none') return s.draw(el, dur);
      if (!st || st === 'none') el.setAttribute('stroke', f);
      el.style.fillOpacity = 0;
      return s.draw(el, dur * 0.6).then(() => s.tween(dur * 0.4, (t, p) => {
        el.style.fillOpacity = p >= 1 ? '' : t;
        if (p >= 1 && (!st || st === 'none')) st ? el.setAttribute('stroke', st) : el.removeAttribute('stroke');
      }, ease.inOut, true));
    },
    /** ลบเส้นย้อนกลับจนหาย (Uncreate) — ตรงข้ามกับ s.draw */
    undraw(el, dur = 1) {
      if (el.tagName === 'g') return s.all(...[...el.children].map(c => s.undraw(c, dur))).then(() => { el.style.opacity = 0; });
      if (!isGeo(el)) return s.fadeOut(el, dur);
      const len = el.getTotalLength(), dash = el.getAttribute('stroke-dasharray');
      el.style.strokeDasharray = len;
      return s.tween(dur, (t, p) => {
        el.style.strokeDashoffset = len * t;
        if (p >= 1) { el.style.opacity = 0; el.style.strokeDasharray = dash || ''; el.style.strokeDashoffset = ''; }
      });
    },
    /** ค่อยๆ ปรากฏพร้อมเลื่อนเข้ามาจากทิศ dir = 'left' | 'right' | 'up' | 'down' (FadeIn + shift) */
    slideIn(el, dir = 'down', dur = 0.6, dist = 40) {
      if (isIntro(el)) return skip(el);
      const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir] || [0, 1];
      el.style.opacity = 0;
      return s.tween(dur, (t, p) => {
        el.style.opacity = t; el.style.transform = p >= 1 ? '' : `translate(${dx * dist * (1 - t)}px, ${dy * dist * (1 - t)}px)`;
      }, ease.out, true);
    },
    /** ค่อยๆ จางหายพร้อมเลื่อนออกไปทางทิศ dir (FadeOut + shift) */
    slideOut(el, dir = 'down', dur = 0.5, dist = 40) {
      const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir] || [0, 1];
      return s.tween(dur, (t, p) => {
        el.style.opacity = 1 - t; el.style.transform = `translate(${dx * dist * t}px, ${dy * dist * t}px)`;
        if (p >= 1) el.style.transform = '';
      }, ease.in);
    },
    /** ขยายออกมาจากจุด (x, y) (GrowFromPoint) · ตัวอย่าง: await s.growFrom(ar, 120, 300) */
    growFrom(el, x, y, dur = 0.7) {
      if (isIntro(el)) return skip(el);
      pivot(el, [x, y]); el.style.transform = 'scale(0)';
      return s.tween(dur, (t, p) => { el.style.transform = p >= 1 ? '' : `scale(${t})`; }, ease.out, true);
    },
    /** หมุนพร้อมขยายออกมา (SpinInFromNothing) */
    spinIn(el, dur = 0.8) {
      if (isIntro(el)) return skip(el);
      pivot(el); el.style.transform = 'scale(0)';
      return s.tween(dur, (t, p) => { el.style.transform = p >= 1 ? '' : `rotate(${-180 * (1 - t)}deg) scale(${t})`; }, ease.out, true);
    },
    /** หดเข้าหาจุดกลางจนหาย (ShrinkToCenter) */
    shrink(el, dur = 0.5) {
      pivot(el);
      return s.tween(dur, (t, p) => {
        el.style.transform = `scale(${1 - t})`;
        if (p >= 1) { el.style.opacity = 0; el.style.transform = ''; }
      }, ease.in);
    },
    /** เน้น: ขยายเล็กน้อยพร้อมเรืองแสงแล้วกลับ (Indicate) */
    indicate(el, { color: c = color.sun, scale: k = 1.2, dur = 0.8 } = {}) {
      pivot(el);
      const base = el.__scale || 1;
      return s.tween(dur, (t, p) => {
        const w = Math.sin(Math.PI * p);
        el.style.scale = p >= 1 ? (base === 1 ? '' : base) : base * (1 + (k - 1) * w);
        el.style.filter = p >= 1 ? '' : `drop-shadow(0 0 ${8 * w}px ${c})`;
      }, ease.linear);
    },
    /** แสงวาบเป็นรัศมีรอบจุด (Flash) · s.flash(รูป) หรือ s.flash(x, y) */
    flash(target, y, o = {}) {
      let x = target;
      if (typeof target === 'object') { o = y || {}; [x, y] = anyCenter(target); }
      const { color: c = color.sun, r = 36, n = 12, dur = 0.6 } = o;
      const rays = Array.from({ length: n }, () => temp('line', { stroke: c, width: 3, cap: 'round' }));
      return s.tween(dur, (t, p) => {
        rays.forEach((ln, i) => {
          const a = 2 * Math.PI * i / n, r0 = r * (0.4 + 0.8 * t), r1 = r * (0.5 + 1.1 * Math.min(1, t * 1.6));
          ln.setAttribute('x1', x + r0 * Math.cos(a)); ln.setAttribute('y1', y + r0 * Math.sin(a));
          ln.setAttribute('x2', x + r1 * Math.cos(a)); ln.setAttribute('y2', y + r1 * Math.sin(a));
          ln.style.opacity = 1 - t;
          if (p >= 1) ln.remove();
        });
      }, ease.out);
    },
    /** วาดกรอบวิ่งล้อมรอบรูปแล้วหายไป (Circumscribe) · { circle: true } = วงรีแทนสี่เหลี่ยม */
    circumscribe(el, { color: c = color.sun, pad = 8, dur = 1.2, circle = false } = {}) {
      const b = bb(el);
      const e = circle
        ? temp('ellipse', { cx: b.x + b.width / 2, cy: b.y + b.height / 2, rx: b.width / 2 + pad * 2, ry: b.height / 2 + pad * 2, fill: 'none', stroke: c, width: 3 })
        : temp('rect', { x: b.x - pad, y: b.y - pad, height: b.height + 2 * pad, rx: 6, fill: 'none', stroke: c, width: 3 });
      if (!circle) e.setAttribute('width', b.width + 2 * pad);
      const len = e.getTotalLength();
      e.style.strokeDasharray = len; e.style.strokeDashoffset = len;
      return s.tween(dur, (t, p) => {
        e.style.strokeDashoffset = p < 0.5 ? len * (1 - 2 * p) : -len * (2 * p - 1);
        if (p >= 1) e.remove();
      }, ease.linear);
    },
    /** ส่ายไปมา (Wiggle) */
    wiggle(el, dur = 1) {
      pivot(el);
      const r0 = el.__rot || 0, base = el.__scale || 1;
      return s.tween(dur, (t, p) => {
        const w = Math.sin(Math.PI * p);
        el.style.rotate = `${-(r0 + 10 * w * Math.sin(6 * Math.PI * p))}deg`;
        el.style.scale = p >= 1 ? (base === 1 ? '' : base) : base * (1 + 0.1 * w);
      }, ease.linear);
    },
    /** วงแสงหดเข้าหาจุดเพื่อชี้ให้ดู (FocusOn) · s.focus(รูป) หรือ s.focus(x, y) */
    focus(target, y, o = {}) {
      let x = target;
      if (typeof target === 'object') { o = y || {}; [x, y] = anyCenter(target); }
      const { color: c = color.text, dur = 0.8 } = o;
      const e = temp('circle', { cx: x, cy: y, r: 300, fill: c, opacity: 0 });
      return s.tween(dur, (t, p) => {
        e.setAttribute('r', lerp(300, 6, t)); e.setAttribute('opacity', 0.35 * Math.sin(Math.PI * Math.min(1, t * 1.1)));
        if (p >= 1) e.remove();
      }, ease.out);
    },
    /** แสงวิ่งไปตามเส้น (ShowPassingFlash) — ใช้กับเส้น ลูกศร วงกลม กราฟ ทางโคจร */
    passFlash(el, { color: c = color.sun, width = 5, frac = 0.2, dur = 1 } = {}) {
      if (el.tagName === 'g') return s.all(...[...el.children].filter(isGeo).map(k => s.passFlash(k, { color: c, width, frac, dur })));
      if (!isGeo(el)) return s.indicate(el);
      const len = el.getTotalLength(), seg = len * frac, e = el.cloneNode(false);
      e.removeAttribute('marker-end'); e.removeAttribute('stroke-dasharray');
      e.setAttribute('fill', 'none'); e.setAttribute('stroke', c); e.setAttribute('stroke-width', width);
      e.setAttribute('style', `translate:${el.style.translate || 'none'};stroke-dasharray:${seg} ${len + seg};stroke-dashoffset:${seg}`);
      root.appendChild(e);
      return s.tween(dur, (t, p) => {
        e.style.strokeDashoffset = seg - (len + seg) * t;
        if (p >= 1) e.remove();
      }, ease.linear);
    },
    /** หมุนรูป deg องศา (บวก = ทวนเข็ม) รอบกลางรูป หรือรอบจุด { about: [x, y] } (Rotate) */
    rotate(el, deg, dur = 1, { about = null, e = ease.inOut } = {}) {
      pivot(el, about);
      const r0 = el.__rot || 0;
      el.__rot = r0 + deg;
      return s.tween(dur, t => { el.style.rotate = `${-(r0 + deg * t)}deg`; }, e);
    },
    /** หมุนรอบตัวเองตลอด (องศาต่อวินาที บวก = ทวนเข็ม) ไม่ต้อง await (Rotating) */
    spin(el, degPerSec = 90, { about = null } = {}) {
      pivot(el, about);
      const r0 = el.__rot || 0;
      s.loop(t => { el.style.rotate = `${-(r0 + degPerSec * t)}deg`; });
    },
    /** ย่อ/ขยายรูปเป็น k เท่าของขนาดเดิม (ScaleInPlace) · ตัวอย่าง: await s.scaleTo(c, 2) */
    scaleTo(el, k, dur = 0.6, e = ease.inOut) {
      pivot(el);
      const k0 = el.__scale || 1;
      el.__scale = k;
      return s.tween(dur, t => { el.style.scale = lerp(k0, k, t); }, e);
    },
    /** เลื่อนรูปไปตามเส้นทาง (เส้น/วงรี/กราฟ/path) (MoveAlongPath) · ตัวอย่าง: await s.moveAlong(p, curve, 3) */
    moveAlong(el, path, dur = 2, e = ease.inOut) {
      const len = path.getTotalLength(), [tx, ty] = shift(path);
      return s.tween(dur, t => { const q = path.getPointAtLength(len * t); s.place(el, q.x + tx, q.y + ty); }, e);
    },
    /**
     * แปลงร่างรูปทรงหนึ่งเป็นอีกรูป (Transform / ReplacementTransform) เช่น วงกลม → สี่เหลี่ยม → สามเหลี่ยม
     * รูป b ควรสร้างไว้แล้ว (จะถูกซ่อนไว้ให้ก่อนอัตโนมัติ) · ถ้าไม่ใช่รูปเส้น (ข้อความ/สมการ) จะใช้ s.transform แทน
     */
    morph(a, b, dur = 1.2) {
      if (!isGeo(a) || !isGeo(b)) return s.transform(a, b, dur);
      if (isIntro(b)) { a.style.opacity = 0; return skip(b); }
      const closed = el => { const L = el.getTotalLength(), p = el.getPointAtLength(0), q = el.getPointAtLength(L); return Math.hypot(p.x - q.x, p.y - q.y) < 1; };
      const loop = closed(a) && closed(b), N = 160;
      const samp = el => {
        const L = el.getTotalLength(), [tx, ty] = shift(el), m = loop ? N : N + 1;
        return Array.from({ length: m }, (_, i) => { const q = el.getPointAtLength(L * i / N); return [q.x + tx, q.y + ty]; });
      };
      const A = samp(a), B0 = samp(b);
      // จับคู่จุดให้รูปบิดน้อยที่สุด (ลองกลับทิศ และเลื่อนจุดเริ่มสำหรับรูปปิด)
      let best = Infinity, B = B0;
      for (const cand of [B0, [...B0].reverse()]) for (let k = 0; k < (loop ? N : 1); k += 2) {
        let d = 0;
        for (let i = 0; i < A.length; i += 4) { const q = cand[(i + k) % cand.length]; d += (A[i][0] - q[0]) ** 2 + (A[i][1] - q[1]) ** 2; }
        if (d < best) { best = d; B = cand.map((_, i) => cand[(i + k) % cand.length]); }
      }
      const ca = getComputedStyle(a), cb = getComputedStyle(b);
      const wa = parseFloat(ca.strokeWidth) || 0, wb = parseFloat(cb.strokeWidth) || 0;
      const fa = ca.fill, fb = cb.fill, sa = ca.stroke, sb = cb.stroke, foa = +ca.fillOpacity, fob = +cb.fillOpacity;
      const e = temp('path', {});
      a.style.opacity = 0; b.style.opacity = 0;
      return s.tween(dur, (t, p) => {
        e.setAttribute('d', D(A.map((q, i) => [lerp(q[0], B[i][0], t), lerp(q[1], B[i][1], t)])) + (loop ? ' Z' : ''));
        e.setAttribute('fill', mix(fa, fb, t)); e.setAttribute('fill-opacity', lerp(foa, fob, t));
        e.setAttribute('stroke', mix(sa, sb, t)); e.setAttribute('stroke-width', lerp(wa, wb, t));
        if (p >= 1) { e.remove(); b.style.opacity = 1; }
      }, ease.inOut, true);
    },
    /** แปลงรูป/ข้อความ/สมการ a กลายเป็น b: a ย้าย+ย่อขยายไปทับ b พร้อมจางหาย ส่วน b ค่อยๆ ปรากฏ (FadeTransform / TransformMatchingTex) */
    transform(a, b, dur = 1) {
      if (isIntro(b)) { a.style.opacity = 0; return skip(b); }
      const A = bb(a), B = bb(b), [ax, ay] = s.center(a), [bx, by] = s.center(b);
      const kx = Math.max(B.width, 1) / Math.max(A.width, 1), ky = Math.max(B.height, 1) / Math.max(A.height, 1);
      const [atx, aty] = shift(a), [btx, bty] = shift(b);
      pivot(a); pivot(b); b.style.opacity = 0;
      return s.tween(dur, (t, p) => {
        a.style.translate = `${atx + (bx - ax) * t}px ${aty + (by - ay) * t}px`;
        a.style.scale = `${lerp(1, kx, t)} ${lerp(1, ky, t)}`;
        a.style.opacity = 1 - t;
        b.style.translate = `${btx + (ax - bx) * (1 - t)}px ${bty + (ay - by) * (1 - t)}px`;
        b.style.scale = `${lerp(1 / kx, 1, t)} ${lerp(1 / ky, 1, t)}`;
        b.style.opacity = t;
        if (p >= 1) {
          a.style.opacity = 0; a.style.scale = ''; a.style.translate = atx || aty ? `${atx}px ${aty}px` : '';
          b.style.opacity = 1; b.style.scale = ''; b.style.translate = btx || bty ? `${btx}px ${bty}px` : '';
        }
      }, ease.inOut, true);
    },
    /** สลับตำแหน่ง 2 รูป (Swap) */
    swap(a, b, dur = 1) {
      const [ax, ay] = s.center(a), [bx, by] = s.center(b);
      return s.all(s.moveTo(a, bx, by, dur), s.moveTo(b, ax, ay, dur));
    },
    /**
     * เล่นทีละตัวแบบเหลื่อมเวลา (LaggedStart) — รูปหลายรูป หรือกลุ่ม · lag = ห่างกันกี่วินาที
     * ตัวอย่าง: await s.stagger([a, b, c], el => s.grow(el), 0.2)
     */
    stagger(els, fn, lag = 0.15) {
      const list = els instanceof Element ? [...els.children] : [...els];
      if (els instanceof Element) els.__intro = false;
      return s.all(...list.map((el, i) => (i ? s.wait(i * lag) : Promise.resolve()).then(() => fn(el, i))));
    },
    /**
     * ตัวแปรที่ค่อยๆ เปลี่ยนค่าได้ (ValueTracker) · k.value = ค่าตอนนี้ · await k.to(ค่าใหม่, วินาที)
     * ใช้คู่กับ s.always ให้รูปอัปเดตตามค่า เช่น จุดวิ่งบนกราฟ
     */
    tracker(v = 0) {
      const k = {
        get value() { return v; }, set value(x) { v = x; },
        set(x) { v = x; return k; },
        to(x, dur = 1, e = ease.inOut) { const v0 = v; return s.tween(dur, t => { v = lerp(v0, x, t); }, e); },
      };
      return k;
    },
    /** ทำซ้ำทุกเฟรมเพื่ออัปเดตรูปตามค่าที่เปลี่ยน (add_updater / always_redraw) ไม่ต้อง await */
    always(fn) { s.loop(() => fn()); },
    /** ทิ้งรอยทางตามรูปที่เคลื่อนที่ (TracedPath) — สร้างก่อนเริ่มขยับ · max = ความยาวรอย (จำนวนจุด) */
    trace(el, { color: c = color.accent, width = 2, max = 600, ...o } = {}) {
      const path = s.path('', { stroke: c, width, opacity: 0.85, ...o }), pts = [];
      s.loop(() => {
        if (!el.isConnected) return;
        const q = s.center(el), last = pts[pts.length - 1];
        if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 1) {
          pts.push(q); if (pts.length > max) pts.shift();
          if (pts.length > 1) path.setAttribute('d', D(pts));
        }
      });
      return path;
    },
    // ======================= กล้อง (แบบ MovingCamera ของ Manim) =======================
    /** กล้อง: ซูมไปที่จุด (x, y) ขยาย k เท่า แบบนุ่ม · s.zoom(320, 180, 1) = กลับปกติ · มีผลในสไลด์นั้น */
    zoom(x, y, k = 1, dur = 1.5, e = ease.smooth) { return camTo(() => [x, y], k, dur, e); },
    /** แพลนกล้องไปที่จุด (x, y) หรือรูป โดยไม่เปลี่ยนการซูม · ตัวอย่าง: await s.pan(star, 2) หรือ s.pan(500, 100, 2) */
    pan(x, y, dur = 1.5) {
      if (typeof x === 'object') { const el = x; return camTo(() => s.center(el), cam.k, y ?? dur); }
      return camTo(() => [x, y], cam.k, dur);
    },
    /** ซูมให้เห็นรูปที่ระบุพอดีจอ (รูปเดียวหรือหลายรูป) · ตัวอย่าง: await s.fit([a, b], { pad: 40 }) */
    fit(els, { pad = 40, max = 6, dur = 1.5 } = {}) {
      const B = [].concat(els).map(el => (el instanceof SVGElement ? bb(el) : stageRect(el))), x0 = Math.min(...B.map(b => b.x)), y0 = Math.min(...B.map(b => b.y));
      const x1 = Math.max(...B.map(b => b.x + b.width)), y1 = Math.max(...B.map(b => b.y + b.height));
      return camTo(() => [(x0 + x1) / 2, (y0 + y1) / 2], Math.min(max, W / (x1 - x0 + 2 * pad), H / (y1 - y0 + 2 * pad)), dur);
    },
    /** กล้องตามรูปที่เคลื่อนที่ตลอด ขยาย k เท่า (เข้าหาแบบนุ่มใน dur วินาที) · s.zoom / s.resetCam = เลิกตาม */
    camFollow(el, k = cam.k, dur = 1.2) {
      const p = camTo(() => s.center(el), k, dur), my = camNo;
      p.then(() => s.loop(() => { if (my === camNo && el.isConnected) { [cam.x, cam.y] = s.center(el); applyCam(); } }));
      return p;
    },
    /** กล้องกลับมุมปกติ */
    resetCam: (dur = 1.5) => camTo(() => [W / 2, H / 2], 1, dur),

    /** สปริงจาก (x1, y1) ถึง (x2, y2) · ยืด-หด: sp.set(x1, y1, x2, y2) · coils = จำนวนขด */
    spring(x1, y1, x2, y2, { coils = 9, h = 11, ...o } = {}) {
      const d = (ax, ay, bx, by) => {
        const L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, e = Math.min(14, L * 0.12), n = coils * 2;
        const pts = [[0, 0], [e, 0], ...Array.from({ length: n }, (_, i) => [e + (L - 2 * e) * (i + 0.5) / n, i % 2 ? h : -h]), [L - e, 0], [L, 0]];
        return D(pts.map(([u, w]) => [ax + u * ux - w * uy, ay + u * uy + w * ux]));
      };
      const el = s.path(d(x1, y1, x2, y2), { stroke: color.muted, ...o });
      el.set = (...a) => { el.setAttribute('d', d(...a)); return el; };
      return el;
    },

    // ======================= 3 มิติ =======================
    /**
     * แปลงพิกัดทรงกลม → [x, y, z]  (แกน z ชี้ขึ้น = จุดเหนือศีรษะ/ขั้วฟ้า)
     * lon = มุมรอบแกนตั้ง เช่น มุมทิศ, ไรต์แอสเซนชัน (องศา) · lat = มุมเงย, เดคลิเนชัน (องศา)
     * ตัวอย่าง: s.sph(1, 40, 30) = จุดบนทรงกลมรัศมี 1 ที่มุมทิศ 40° มุมเงย 30°
     */
    sph(r, lon, lat) {
      const a = lon * Math.PI / 180, b = lat * Math.PI / 180;
      return [r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), r * Math.sin(b)];
    },

    /**
     * สร้างมุมมอง 3 มิติ แล้ววาดด้วย v.point / v.line / v.circle / v.sphere ...
     * x, y = ตำแหน่งจุดกำเนิดบนจอ · scale = 1 หน่วยกี่พิกเซล · yaw = หมุนซ้าย-ขวา · pitch = ก้มมองลง (องศา)
     * roll = เอียงจอ · at = จุดที่กล้องเล็ง [x, y, z] · persp = ระยะกล้องแบบมีมิติใกล้-ไกล (0 = ไม่มี, 4–8 = ใกล้ใหญ่ไกลเล็ก)
     * ตัวอย่าง: const v = s.view3d({ scale: 120, yaw: -30, pitch: 20 })
     */
    view3d: (o = {}) => createView3d(s, { from, ctx, vNo: viewNo++, ease, color, svg }, o),

    /** แสดง error ในจอ (ช่วยตอนเขียนโค้ด) */
    error(e) {
      s.text(W / 2, H / 2 - 12, '⚠ ฉากนี้มีข้อผิดพลาด', { size: 20, color: color.warn });
      s.text(W / 2, H / 2 + 18, String(e?.message || e).slice(0, 90), { size: 14, color: color.muted });
    },
  };
  return s;
}
