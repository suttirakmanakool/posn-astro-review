// 🧊 ส่วน 3 มิติของเวที: s.view3d({...}) → v
// พิกัด [x, y, z] — z ชี้ขึ้น · กล้อง: yaw (หมุนซ้าย-ขวา), pitch (ก้มมอง), roll (เอียงจอ), scale (ซูม), at (จุดที่กล้องเล็ง)
// anim.js เรียกใช้ไฟล์นี้ ไม่ต้อง import เองในฉาก

const rad = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const NS = 'http://www.w3.org/2000/svg';

// ---------- สี ----------
const rgb = c => {
  if (c[0] === '#') { const h = c.length === 4 ? [...c.slice(1)].map(x => x + x).join('') : c.slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
  const m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [255, 255, 255];
};
const blend = (a, b, t) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((q, i) => Math.round(lerp(q, B[i], t))).join(',')})`; };
/** ไล่สีตามค่า t (0–1) จากรายการสี */
const ramp = (cols, t) => {
  const n = cols.length - 1, k = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(k), n - 1);
  return n < 1 ? cols[0] : blend(cols[i], cols[i + 1], k - i);
};

// ---------- โครงร่างทวีปแบบย่อ [ลองจิจูด, ละติจูด] ----------
const LAND = [
  [-17, 15, -10, 30, -5, 36, 10, 37, 20, 32, 32, 31, 43, 12, 51, 12, 40, -5, 40, -15, 35, -25, 27, -34, 18, -34, 12, -18, 9, 0, 8, 5, -8, 5],
  [-9, 37, -9, 44, -1, 48, 8, 54, 10, 58, 5, 61, 15, 69, 28, 71, 45, 68, 70, 73, 100, 78, 140, 73, 179, 69, 178, 62, 162, 60, 156, 52, 140, 59, 135, 45, 129, 36, 121, 38, 122, 30, 110, 20, 109, 12, 105, 9, 101, 13, 104, 2, 98, 9, 97, 17, 92, 22, 80, 14, 77, 8, 72, 20, 60, 25, 56, 18, 45, 13, 35, 29, 36, 36, 27, 37, 23, 37, 18, 41, 12, 45, 17, 39, 9, 44, 3, 42, -2, 37],
  [-168, 66, -156, 71, -125, 70, -95, 72, -82, 68, -94, 60, -80, 52, -78, 62, -64, 58, -56, 52, -66, 44, -75, 38, -81, 31, -80, 25, -84, 30, -97, 27, -95, 18, -87, 21, -83, 10, -78, 8, -92, 14, -105, 20, -115, 30, -124, 40, -124, 49, -135, 58, -152, 59, -165, 55],
  [-78, 8, -62, 10, -50, 0, -35, -7, -39, -18, -48, -27, -57, -36, -65, -42, -68, -54, -74, -50, -71, -30, -70, -18, -81, -5],
  [114, -22, 122, -18, 130, -12, 136, -12, 140, -17, 142, -11, 146, -19, 153, -27, 150, -37, 140, -38, 130, -32, 116, -35],
  [-60, 76, -30, 83, -20, 75, -22, 70, -42, 60, -52, 66],
  [109, 1, 117, 7, 119, 1, 115, -4, 110, -3], [131, -1, 141, -3, 150, -10, 138, -8], [96, 5, 104, -2, 106, -6, 100, 0],
  [131, 32, 141, 41, 141, 36, 135, 34], [44, -16, 50, -15, 47, -25, 44, -22], [-5, 50, -3, 58, 1, 52],
  Array.from({ length: 24 }, (_, i) => [i * 15 - 180, i % 3 ? -70 : -66]).flat(),
].map(a => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i], a[2 * i + 1]]));

export function createView3d(s, { from, ctx, vNo, ease, color, svg }, opts = {}) {
  let { x: ox = 320, y: oy = 185, scale = 120, yaw = -35, pitch = 20, roll = 0, at: target = [0, 0, 0], persp = 0 } = opts;
  const objs = [];
  // ต่อเนื่องข้ามสไลด์: มุมมองเดียวกับสไลด์ก่อน → เริ่มจากกล้องที่ค้างไว้
  const vSig = JSON.stringify([ox, oy, scale, yaw, pitch, roll, target, persp]), saved = ctx.views[vNo];
  const where = a => (typeof a === 'function' ? a() : a);
  // จุด / ฟังก์ชัน / วัตถุ → จุดเล็ง · วัตถุที่ไม่มีตำแหน่ง 3 มิติ (เช่น รูปทรง 2 มิติ) → เล็งที่เดิม ไม่พัง
  const aim = a => {
    if (Array.isArray(a) || typeof a === 'function') return a;
    let last = Array.isArray(T) ? [...T] : Array.isArray(target) ? [...target] : [0, 0, 0];
    return () => { const p = a?.at, q = typeof p === 'function' ? p() : p; if (Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)) last = q; return last; };
  };
  if (from && saved?.sig === vSig) ({ yaw, pitch, roll, scale, target, persp } = saved.now());
  ctx.views[vNo] = { sig: vSig, now: () => ({ yaw, pitch, roll, scale, target: [...where(target)], persp }), get v() { return v; } };

  const norm3 = a => { const l = Math.hypot(...a) || 1; return a.map(q => q / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const fmt = (x, y) => `${x.toFixed(1)},${y.toFixed(1)}`;
  const reg = (el, update) => { el.update3d = update; objs.push(el); update(); return el; };

  // ---------- กล้อง ----------
  let ca, sa, cp, sp, cr, sr, T;
  const aimCam = () => {
    ca = Math.cos(yaw * rad); sa = Math.sin(yaw * rad); cp = Math.cos(pitch * rad); sp = Math.sin(pitch * rad);
    cr = Math.cos(roll * rad); sr = Math.sin(roll * rad); T = where(target);
  };
  aimCam();
  // หมุนทิศในอวกาศ → [ขวา, ขึ้น, เข้าหาผู้ดู]
  const turn = (x, y, z) => {
    const x1 = x * ca - y * sa, d0 = -(x * sa + y * ca), up = z * cp - d0 * sp;
    return [x1 * cr - up * sr, x1 * sr + up * cr, d0 * cp + z * sp];
  };

  // แบ่งเส้นเป็นส่วนหน้า (เส้นทึบ) กับส่วนหลัง (เส้นประ) ตามความลึก เทียบกับจุด about
  const split = (pts, solid, about) => {
    let f = '', b = '', last = null, lastF = null;
    const ref = solid ? -Infinity : v.project(about)[2] - 1e-9;
    for (const p of pts) {
      const [x, y, d] = v.project(p), isF = d >= ref, xy = fmt(x, y);
      const seg = isF !== lastF ? `M${last || xy} L${xy} ` : `L${xy} `;
      if (isF) f += seg; else b += seg;
      last = xy; lastF = isF;
    }
    return [f.trim(), b.trim()];
  };
  const twoPaths = ({ solid = false, about = [0, 0, 0], ...o }, getPts) => {
    const g = s.group();
    const front = s.add('path', { fill: 'none', stroke: color.line, width: 2, cap: 'round', ...o }, g);
    const back = s.add('path', { fill: 'none', stroke: color.line, width: 2, ...o, dash: '4 5', opacity: 0.45 }, g);
    g.front = front; g.back = back;
    return reg(g, () => { const [f, b] = split(getPts(), solid, about); front.setAttribute('d', f); back.setAttribute('d', b); });
  };
  const ring = (c, n, r, a0 = 0, a1 = 360, steps = 120) => {
    n = norm3(n);
    const t = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = norm3(cross(n, t)), w = cross(n, u), pts = [];
    for (let i = 0; i <= steps; i++) {
      const a = (a0 + (a1 - a0) * i / steps) * rad;
      pts.push([0, 1, 2].map(k => c[k] + r * (Math.cos(a) * u[k] + Math.sin(a) * w[k])));
    }
    return pts;
  };

  // ---------- ลูกทรงกลมทึบ: ชั้นเดียวกันทั้งหมด เรียงหน้า-หลังตามความลึกให้เอง ----------
  let solids = null;
  const solidLayer = () => (solids ??= s.add('g', { 'data-solids': vNo }));
  const sortSolids = () => {
    if (!solids || solids.children.length < 2) return;
    const list = [...solids.children], want = [...list].sort((a, b) => (a.__d || 0) - (b.__d || 0));
    if (want.some((el, i) => el !== list[i])) want.forEach(el => solids.appendChild(el));
  };
  const gradient = (id, stops, attrs = {}) => {
    const defs = svg.querySelector('defs');
    if (!svg.querySelector('#' + id)) {
      const g = document.createElementNS(NS, 'radialGradient');
      g.id = id;
      for (const [k, q] of Object.entries(attrs)) g.setAttribute(k, q);
      g.innerHTML = stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
      defs.appendChild(g);
    }
    return `url(#${id})`;
  };
  const shade = c => gradient('ball-' + rgb(c).join('-'), [[0, blend(c, '#ffffff', 0.55)], [0.45, c], [1, blend(c, '#05070f', 0.72)]], { cx: 0.36, cy: 0.32, r: 0.78 });
  const halo = c => gradient('halo-' + rgb(c).join('-'), [[0, blend(c, '#ffffff', 0.4), 0.9], [0.18, c, 0.5], [0.45, c, 0.16], [0.75, c, 0.05], [1, c, 0]]);
  // ดาวฤกษ์เปล่งแสงเอง: กลางขาวร้อน ขอบมืดลงนิดหน่อย (limb darkening) ไม่มีเงาแบบดาวเคราะห์
  const emit = c => gradient('emit-' + rgb(c).join('-'), [[0, '#ffffff'], [0.3, blend(c, '#ffffff', 0.6)], [0.75, c], [1, blend(c, '#3a1a00', 0.25)]], { cx: 0.5, cy: 0.5, r: 0.5 });
  const circ = (el, x, y, r) => { el.setAttribute('cx', x.toFixed(2)); el.setAttribute('cy', y.toFixed(2)); el.setAttribute('r', r.toFixed(2)); };
  // ฟังก์ชันที่รับเวลา t เป็นตัวสุดท้าย → ขยับเองตลอด (ไม่ต้อง await)
  const animate = (g, on) => { if (on) s.loop(t => { g.t = t; g.update3d(); }); return g; };

  const v = {
    get yaw() { return yaw; }, set yaw(a) { yaw = a; aimCam(); },
    get pitch() { return pitch; }, set pitch(a) { pitch = a; aimCam(); },
    get roll() { return roll; }, set roll(a) { roll = a; aimCam(); },
    get scale() { return scale; }, set scale(a) { scale = a; },
    get at() { return where(target); }, set at(a) { target = aim(a); aimCam(); },
    /** แปลงจุด 3 มิติ [x, y, z] → [x จอ, y จอ, ความลึก (บวก = อยู่ด้านหน้า)] */
    project([px, py, pz]) {
      const [X, U, d] = turn(px - T[0], py - T[1], pz - T[2]);
      const f = persp > 0 ? persp / Math.max(persp - d, persp * 0.08) : 1;
      return [ox + X * scale * f, oy - U * scale * f, d, f];
    },
    /** วาดใหม่ทั้งหมด (เรียกหลังเปลี่ยน el.at เอง) */
    render() { aimCam(); for (const o of objs) o.update3d(); },

    // ======================= กล้อง =======================
    /**
     * แพลนกล้องแบบนุ่ม (คล้าย Manim move_camera): เปลี่ยนมุม ซูม และจุดที่เล็งพร้อมกันในคำสั่งเดียว
     * at = จุด [x, y, z] หรือวัตถุ (กล้องจะตามวัตถุนั้นต่อไป) · scale = ซูม · roll = เอียงจอ
     * ตัวอย่าง: await v.camera({ at: earth, scale: 400, yaw: 30, pitch: 10 }, 3)
     */
    camera(to = {}, dur = 2, e = ease.smooth) {
      const y0 = yaw, p0 = pitch, r0 = roll, s0 = scale, q0 = persp, a0 = target;
      const { yaw: y1 = yaw, pitch: p1 = pitch, roll: r1 = roll, scale: s1 = scale, persp: q1 = persp } = to;
      const a1 = to.at === undefined ? target : aim(to.at);
      const zooming = Math.abs(Math.log(s1 / s0)) > 0.02;
      return s.tween(dur, (t, p) => {
        yaw = lerp(y0, y1, t); pitch = lerp(p0, p1, t); roll = lerp(r0, r1, t); persp = lerp(q0, q1, t);
        scale = s0 * Math.pow(s1 / s0, t); // ซูมแบบทวีคูณ: ความเร็วที่ตาเห็นสม่ำเสมอ แม้ซูมหลายพันเท่า
        const u = zooming ? (1 / scale - 1 / s0) / (1 / s1 - 1 / s0) : t; // จุดเล็งเลื่อนสัมพันธ์กับการซูม ภาพจึงไม่กระชาก
        const A = where(a0), B = where(a1);
        target = p >= 1 ? a1 : A.map((q, k) => lerp(q, B[k], u));
        v.render();
        if (p >= 1 && typeof target === 'function') v.follow(target);
      }, e);
    },
    /** กล้องตามวัตถุที่เคลื่อนที่ตลอด (ไม่ต้อง await) · v.follow(null) = หยุดตาม */
    follow(el) {
      if (!el) { target = [...where(target)]; return; }
      target = aim(el);
      if (v.__following) return;
      v.__following = true;
      s.loop(() => { if (typeof target === 'function') v.render(); });
    },
    /** หมุนมุมมองไปที่ { yaw, pitch } ในเวลา dur วินาที */
    rotateTo: ({ yaw: y1 = yaw, pitch: p1 = pitch }, dur = 2) => v.camera({ yaw: y1, pitch: p1 }, dur, ease.inOut),
    /** หมุนรอบตัวเองตลอด (องศาต่อวินาที) — ไม่ต้อง await */
    spin(degPerSec = 20) {
      let last = null;
      s.loop(t => { yaw += (t - (last ?? t)) * degPerSec; last = t; v.render(); });
    },

    // ======================= จุด เส้น ป้าย =======================
    /** จุด/ดาว ที่ตำแหน่ง p = [x, y, z] · เปลี่ยนตำแหน่ง: v.moveTo(el, [x, y, z]) */
    point(p, { r = 5, ...o } = {}) {
      const el = s.add('circle', { r, fill: color.sun, ...o });
      el.at = p;
      return reg(el, () => { const [x, y] = v.project(el.at); el.setAttribute('cx', x); el.setAttribute('cy', y); });
    },
    /** เส้นตรง 3 มิติจาก p1 ไป p2 */
    line(p1, p2, o = {}) {
      const el = s.line(0, 0, 0, 0, o);
      el.at = [p1, p2];
      return reg(el, () => {
        const [a, b] = el.at.map(v.project);
        el.setAttribute('x1', a[0]); el.setAttribute('y1', a[1]); el.setAttribute('x2', b[0]); el.setAttribute('y2', b[1]);
      });
    },
    /** ลูกศร 3 มิติจาก p1 ชี้ไป p2 */
    arrow: (p1, p2, o = {}) => v.line(p1, p2, { 'marker-end': 'url(#arrowhead)', ...o }),
    /** เส้นต่อจุด 3 มิติ [[x,y,z], ...] (ส่วนที่อยู่ด้านหลังเป็นเส้นประ · solid: true = เส้นทึบทั้งเส้น) */
    polyline(pts, o = {}) {
      const box = { pts };
      const g = twoPaths(o, () => box.pts);
      Object.defineProperty(g, 'at', { configurable: true, get: () => box.pts, set: p => { box.pts = p; } });
      return g;
    },
    /**
     * เส้นโค้ง 3 มิติ fn(u) = [x, y, z] เมื่อ u จาก a ถึง b · ถ้าเขียน (u, t) => ... จะขยับตามเวลา t เอง (เช่น คลื่น)
     * ตัวอย่าง: v.curve((x, t) => [x, 0, 0.4 * Math.sin(4 * x - 3 * t)], -2, 2)
     */
    curve(fn, a = 0, b = 1, { n = 160, solid = true, ...o } = {}) {
      let g = null;
      g = twoPaths({ stroke: color.accent, width: 2.5, solid, ...o }, () => Array.from({ length: n + 1 }, (_, i) => fn(lerp(a, b, i / n), g?.t || 0)));
      return animate(g, fn.length >= 2);
    },
    /**
     * วงกลมในอวกาศ: ศูนย์กลาง c, ตั้งฉากกับทิศ n, รัศมี r (ด้านหลังเป็นเส้นประอัตโนมัติ · solid: true = เส้นทึบ)
     * เช่น เส้นขอบฟ้า/ศูนย์สูตร: v.circle([0,0,0], [0,0,1], 1)
     */
    circle(c, n, r, o = {}) { return twoPaths(o, () => ring(c, n, r)); },
    /** ส่วนโค้งบอกมุมระหว่างทิศ a กับทิศ b (วัดจากจุด c) รัศมี r — ใช้แสดงมุมเงย มุมทิศ ฯลฯ */
    angle(c, a, b, r = 0.3, o = {}) {
      const A = norm3(a.map((q, k) => q - c[k])), B = norm3(b.map((q, k) => q - c[k]));
      const th = Math.acos(Math.min(1, Math.max(-1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, s1 = Math.sin((1 - t) * th), s2 = Math.sin(t * th), sn = Math.sin(th) || 1;
        pts.push([0, 1, 2].map(k => c[k] + r * (s1 * A[k] + s2 * B[k]) / sn));
      }
      return v.polyline(pts, { stroke: color.accent, width: 2.5, ...o });
    },
    /** ทรงกลมโปร่งรัศมี r (เช่น ทรงกลมท้องฟ้า) · ลูกทึบมีแสงเงาใช้ v.ball */
    sphere(r = 1, { at = [0, 0, 0], ...o } = {}) {
      const el = s.add('circle', { fill: 'rgba(124,196,255,0.06)', stroke: color.line, width: 1.5, ...o });
      el.at = at;
      return reg(el, () => { const [x, y, , f] = v.project(el.at); el.setAttribute('cx', x); el.setAttribute('cy', y); el.setAttribute('r', r * scale * f); });
    },
    /** ข้อความที่ตำแหน่ง 3 มิติ p · dx, dy = เลื่อนจากจุดนั้นกี่พิกเซล */
    text(p, str, { dx = 0, dy = 0, ...o } = {}) {
      const el = s.text(0, 0, str, o);
      el.at = p;
      return reg(el, () => { const [x, y] = v.project(where(el.at)); el.setAttribute('x', x + dx); el.setAttribute('y', y + dy); });
    },
    /** สมการ LaTeX ที่ตำแหน่ง 3 มิติ p */
    tex(p, latex, { dx = 0, dy = 0, ...o } = {}) {
      const el = s.tex(0, 0, latex, { w: 300, h: 60, ...o });
      el.at = p;
      const w = +el.getAttribute('width'), h = +el.getAttribute('height');
      return reg(el, () => { const [x, y] = v.project(where(el.at)); el.setAttribute('x', x - w / 2 + dx); el.setAttribute('y', y - h / 2 + dy); });
    },
    /** แกน x y z ยาว len หน่วย พร้อมชื่อแกน */
    axes(len = 1.3, names = ['x', 'y', 'z']) {
      const g = s.group();
      [[len, 0, 0], [0, len, 0], [0, 0, len]].forEach((p, i) => {
        g.appendChild(v.arrow([0, 0, 0], p, { stroke: color.muted, width: 1.5 }));
        g.appendChild(v.text(p.map(q => q * 1.12), names[i], { size: 15, color: color.muted }));
      });
      return g;
    },
    /** เลื่อนจุด/ข้อความ/ลูกทรงกลมไปที่ p ในเวลา dur วินาที */
    moveTo(el, p, dur = 1) {
      const p0 = [...el.at];
      return s.tween(dur, t => { el.at = p0.map((q, k) => lerp(q, p[k], t)); el.update3d(); });
    },
    /** รอยทางของวัตถุที่เคลื่อนที่ใน 3 มิติ (ไม่ต้อง await) · max = จำนวนจุดที่เก็บ */
    trace(el, { color: c = color.accent, width = 2, max = 500, gap = 0.01, ...o } = {}) {
      const g = v.polyline([], { stroke: c, width, solid: true, opacity: 0.85, ...o }), pts = g.at;
      s.loop(() => {
        const q = el.at, last = pts[pts.length - 1];
        if (last && Math.hypot(q[0] - last[0], q[1] - last[1], q[2] - last[2]) < gap) return;
        pts.push([...q]); if (pts.length > max) pts.shift();
        g.update3d();
      });
      return g;
    },

    // ======================= วัตถุทึบ =======================
    /**
     * ลูกทรงกลมทึบมีแสงเงา รัศมี r หน่วย · glow = รัศมีแสงเรือง (กี่เท่าของ r) · min = เล็กสุดกี่พิกเซลเมื่อซูมออก
     * บังกันหน้า-หลังถูกต้องอัตโนมัติ · ขยับ: เปลี่ยน b.at แล้ว b.update3d() หรือ v.moveTo
     */
    ball(p, r = 0.2, { color: c = color.sun, glow = 0, min = 1.5 } = {}) {
      const g = s.add('g', { 'data-ball': `${r}|${c}|${glow}` }, solidLayer());
      const hl = glow ? s.add('circle', { fill: halo(c), r: 1 }, g) : null;
      const b = s.add('circle', { fill: glow ? emit(c) : shade(c), r: 1 }, g);
      g.at = p; g.r = r;
      return reg(g, () => {
        const [x, y, d, f] = v.project(g.at), R = Math.max(min, g.r * scale * f);
        g.__d = d; circ(b, x, y, R); if (hl) circ(hl, x, y, R * glow);
        sortSolids();
      });
    },
    /**
     * ลูกโลก: ทวีป เส้นละติจูด-ลองจิจูด กลางวัน-กลางคืน
     * tilt = แกนเอียง (องศา) · rot = หมุนไปกี่องศา · light = ตำแหน่งดวงอาทิตย์ (จุดหรือวัตถุ) · axis: true = แสดงแกน
     * g.spin(องศาต่อวินาที) = หมุนรอบตัวเอง · g.pos(ลองจิจูด, ละติจูด, สูง) = จุดบนผิวโลก
     */
    globe(r = 1, { at = [0, 0, 0], tilt = 0, rot = 0, light = null, axis = false, grid = true, land = true, min = 3, color: sea = '#2f6fc4', landColor = '#63b874' } = {}) {
      const g = s.add('g', { 'data-globe': `${r}|${tilt}|${sea}` }, solidLayer());
      const ax = axis ? s.add('line', { stroke: color.warn, width: 2, cap: 'round' }, g) : null;
      const disc = s.add('circle', { fill: shade(sea), r: 1 }, g);
      const lp = s.add('path', { fill: landColor, 'fill-opacity': 0.9, stroke: 'none', 'data-k': 'land' }, g);
      const gp = s.add('path', { fill: 'none', stroke: '#ffffff', width: 0.8, opacity: 0.28, 'data-k': 'grid' }, g);
      const np = s.add('path', { fill: '#03050d', 'fill-opacity': 0.62, stroke: 'none', 'data-k': 'night' }, g);
      const atm = s.add('circle', { fill: gradient('atmo', [[0, '#7cc4ff', 0], [0.88, '#7cc4ff', 0], [0.93, '#a8dcff', 0.5], [1, '#a8dcff', 0]]), 'data-k': 'air' }, g); // ชั้นบรรยากาศเรืองที่ขอบ
      const ct = Math.cos(tilt * rad), st = Math.sin(tilt * rad);
      const dir = (lon, lat) => {
        const a = (lon + g.rot) * rad, b = lat * rad, x = Math.cos(b) * Math.cos(a), y = Math.cos(b) * Math.sin(a), z = Math.sin(b);
        return [x * ct + z * st, y, -x * st + z * ct];
      };
      Object.assign(g, {
        at, r, rot,
        pos: (lon, lat, h = 0) => dir(lon, lat).map((q, k) => where(g.at)[k] + q * g.r * (1 + h)),
        spin: (deg = 30) => { const r0 = g.rot; s.loop(t => { g.rot = r0 + deg * t; g.update3d(); }); return g; },
      });
      const grat = [];
      if (grid) {
        for (let lon = 0; lon < 360; lon += 30) grat.push(Array.from({ length: 31 }, (_, i) => [lon, -90 + i * 6]));
        for (let lat = -60; lat <= 60; lat += 30) grat.push(Array.from({ length: 61 }, (_, i) => [i * 6, lat]));
      }
      return reg(g, () => {
        const c = where(g.at), [x, y, d, f] = v.project(c), R = Math.max(min, g.r * scale * f);
        g.__d = d; circ(disc, x, y, R); circ(atm, x, y, R * 1.08);
        const on = (X, U) => `${(x + X * R).toFixed(1)},${(y - U * R).toFixed(1)}`;
        let L = '', G = '';
        if (land && R > 5) for (const poly of LAND) {
          let seen = false, seg = '';
          poly.forEach(([lon, lat], i) => {
            let [X, U, D] = turn(...dir(lon, lat));
            if (D > 0) seen = true; else { const l = Math.hypot(X, U) || 1; X /= l; U /= l; } // จุดด้านหลัง → ชิดขอบดาว
            seg += (i ? 'L' : 'M') + on(X, U);
          });
          if (seen) L += seg + 'Z';
        }
        if (R > 16) for (const ln of grat) {
          let pen = false;
          for (const [lon, lat] of ln) { const [X, U, D] = turn(...dir(lon, lat)); if (D > 0) { G += (pen ? 'L' : 'M') + on(X, U); pen = true; } else pen = false; }
        }
        lp.setAttribute('d', L); gp.setAttribute('d', G);
        if (light) {
          const l = where(aim(light)), [lx, ly, ld] = turn(...norm3([l[0] - c[0], l[1] - c[1], l[2] - c[2]]));
          const a = Math.atan2(-ly, -lx); let N = '';
          for (let i = 0; i <= 36; i++) { const q = a - Math.PI / 2 + Math.PI * i / 36; N += (i ? 'L' : 'M') + on(Math.cos(q), Math.sin(q)); }
          for (let i = 36; i >= 0; i--) { // เส้นแบ่งกลางวัน-กลางคืน
            const q = -Math.PI / 2 + Math.PI * i / 36, k = Math.cos(q) * ld, w = Math.sin(q);
            N += 'L' + on(Math.cos(a) * k - Math.sin(a) * w, Math.sin(a) * k + Math.cos(a) * w);
          }
          np.setAttribute('d', N + 'Z');
        }
        if (ax) {
          const n = [st, 0, ct].map(q => q * g.r * 1.45), p1 = v.project(c.map((q, k) => q - n[k])), p2 = v.project(c.map((q, k) => q + n[k]));
          ax.setAttribute('x1', p1[0]); ax.setAttribute('y1', p1[1]); ax.setAttribute('x2', p2[0]); ax.setAttribute('y2', p2[1]);
        }
        sortSolids();
      });
    },

    // ======================= พื้นผิว สนาม =======================
    /**
     * พื้นผิวพาราเมตริก fn(a, b) = [x, y, z] (เช่น โดนัท ทรงกระบอก) · ถ้าเขียน (a, b, t) => ... จะขยับเอง
     * u, v = ช่วงของ a, b · n = ความละเอียด · colors = ไล่สีจากต่ำไปสูง
     */
    param(fn, { u = [0, 1], v: w = [0, 1], n = 22, m = n, colors = [color.line, color.accent, '#ffffff'], opacity = 0.92, range = null } = {}) {
      const g = s.group({ opacity, 'data-mesh': `${n}x${m}` });
      const cells = Array.from({ length: n * m }, (_, i) => s.add('path', { 'stroke-width': 0.7, stroke: '#10152c', 'stroke-opacity': 0.55, 'data-i': i }, g));
      let lo = range ? range[0] : Infinity, hi = range ? range[1] : -Infinity;
      g.fn = fn;
      reg(g, () => {
        const P = [], S = [], quads = [];
        for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
          const p = g.fn(lerp(u[0], u[1], i / n), lerp(w[0], w[1], j / m), g.t || 0);
          P.push(p); S.push(v.project(p));
          if (!range) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); }
        }
        const k = m + 1;
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
          const q = [i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1];
          quads.push([S[q[0]][2] + S[q[1]][2] + S[q[2]][2] + S[q[3]][2], q]);
        }
        quads.sort((a, b) => a[0] - b[0]); // ไกลก่อน ใกล้ทีหลัง
        quads.forEach(([, q], i) => {
          const z = (P[q[0]][2] + P[q[1]][2] + P[q[2]][2] + P[q[3]][2]) / 4;
          cells[i].setAttribute('d', 'M' + q.map(a => fmt(S[a][0], S[a][1])).join('L') + 'Z');
          cells[i].setAttribute('fill', ramp(colors, hi - lo < 1e-9 ? 0.5 : (z - lo) / (hi - lo)));
        });
      });
      return animate(g, fn.length >= 3);
    },
    /**
     * พื้นผิว z = fn(x, y) · เขียน (x, y, t) => ... = คลื่นที่เคลื่อนที่เอง
     * ตัวอย่าง: v.surface((x, y, t) => 0.2 * Math.sin(5 * Math.hypot(x, y) - 3 * t))
     */
    surface(fn, { x = [-1.5, 1.5], y = [-1.5, 1.5], ...o } = {}) {
      return v.param(fn.length >= 3 ? (a, b, t) => [a, b, fn(a, b, t)] : (a, b) => [a, b, fn(a, b)], { u: x, v: y, ...o });
    },
    /**
     * สนามเวกเตอร์ fn([x, y, z]) = [vx, vy, vz] → ลูกศรทุกจุดในตาราง (สี/ความยาวตามขนาด) · (p, t) => ... = เปลี่ยนตามเวลา
     * x, y, z = [เริ่ม, จบ, ระยะห่าง] · len = ความยาวลูกศรมากสุด
     */
    field(fn, { x = [-1.5, 1.5, 0.5], y = [-1.5, 1.5, 0.5], z = [0, 0, 1], len = 0.4, colors = [color.line, color.accent, color.sun], width = 1.6 } = {}) {
      const axis = ([a, b, st]) => { const r = []; for (let i = 0; a + i * st <= b + 1e-9; i++) r.push(a + i * st); return r; };
      const pts = axis(x).flatMap(a => axis(y).flatMap(b => axis(z).map(c => [a, b, c])));
      const g = s.group({ 'data-field': pts.length });
      const ar = pts.map((_, i) => s.add('line', { width, cap: 'round', 'marker-end': 'url(#arrowhead)', 'data-i': i }, g));
      reg(g, () => {
        const F = pts.map(p => fn(p, g.t || 0)), M = F.map(q => Math.hypot(...q));
        const top = [...M].sort((a, b) => a - b)[Math.floor(M.length * 0.9)] || 1; // ใช้ค่าเปอร์เซ็นไทล์ 90 กันจุดที่แรงผิดปกติ
        pts.forEach((p, i) => {
          const k = Math.min(1, M[i] / top), h = M[i] > 1e-9 ? len * (0.35 + 0.65 * k) / 2 / M[i] : 0;
          const a = v.project(p.map((q, j) => q - F[i][j] * h)), b = v.project(p.map((q, j) => q + F[i][j] * h)), e = ar[i];
          e.setAttribute('x1', a[0].toFixed(1)); e.setAttribute('y1', a[1].toFixed(1)); e.setAttribute('x2', b[0].toFixed(1)); e.setAttribute('y2', b[1].toFixed(1));
          e.setAttribute('stroke', ramp(colors, k));
          e.setAttribute('visibility', h ? 'visible' : 'hidden');
        });
      });
      return animate(g, fn.length >= 2);
    },
    /** อนุภาคไหลไปตามสนาม fn(p) = [vx, vy, vz] (ไม่ต้อง await) · n = จำนวน · speed = ความเร็ว · life = อายุ (วินาที) */
    flow(fn, { x = [-1.5, 1.5], y = [-1.5, 1.5], z = [0, 0], n = 70, speed = 1, life = 3, r = 2.2, color: c = color.sun } = {}) {
      const g = s.group({ 'data-flow': n });
      let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      const born = q => { q.p = [lerp(...x, rnd()), lerp(...y, rnd()), lerp(...z, rnd())]; q.age = 0; q.max = life * (0.6 + 0.8 * rnd()); return q; };
      const ps = Array.from({ length: n }, (_, i) => { const q = born({ el: s.add('circle', { r, fill: c, 'data-i': i }, g) }); q.age = rnd() * q.max; return q; });
      reg(g, () => ps.forEach(q => {
        const [X, Y] = v.project(q.p);
        q.el.setAttribute('cx', X.toFixed(1)); q.el.setAttribute('cy', Y.toFixed(1)); q.el.setAttribute('opacity', Math.max(0, Math.sin(Math.PI * q.age / q.max)).toFixed(2));
      }));
      let last = null;
      s.loop(t => {
        const dt = Math.min(0.05, t - (last ?? t)); last = t;
        for (const q of ps) {
          const a = fn(q.p), mid = fn(q.p.map((w, k) => w + a[k] * speed * dt / 2));
          q.p = q.p.map((w, k) => w + mid[k] * speed * dt); q.age += dt;
          if (q.age > q.max || q.p.some(w => !Number.isFinite(w) || Math.abs(w) > 50)) born(q);
        }
        g.update3d();
      });
      return g;
    },

    // ======================= 4 มิติ และหลุมดำ =======================
    /**
     * เทสเซอแรกต์ (ลูกบาศก์ 4 มิติ) ฉายลงมาเป็น 3 มิติ · size = ครึ่งความยาวด้าน
     * T.spin({ xw: 40 }) = หมุนตลอด (ระนาบ xy xz yz xw yw zw) · await T.turn({ zw: 90 }, 3) = หมุนทีเดียว
     * await T.extend(แกน 0–3, 0 หรือ 1, วินาที) = ยืดออกในมิตินั้น (เริ่มจากจุดด้วย dims: 0)
     */
    tesseract({ size = 0.7, dims = 4, d = 3, colors = [color.accent, color.sun, color.purple], width = 2.2 } = {}) {
      const g = s.group({ 'data-tess': size });
      const V = Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].map(k => (i >> k & 1 ? 1 : -1)));
      const E = [];
      for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) if (!(i >> k & 1)) E.push([i, i | 1 << k, k]);
      const lines = E.map(([a, b, k]) => s.add('line', { stroke: k === 3 ? colors[2] : a >> 3 & 1 ? colors[1] : colors[0], width, cap: 'round', opacity: 0.85, 'data-e': `${a}-${b}` }, g));
      const dots = V.map((_, i) => s.add('circle', { r: 3.4, fill: i >> 3 & 1 ? colors[1] : colors[0], 'data-v': i }, g));
      const AX = { x: 0, y: 1, z: 2, w: 3 };
      g.ext = [0, 1, 2, 3].map(k => (k < dims ? 1 : 0));
      g.ang = { xy: 0, xz: 0, yz: 0, xw: 0, yw: 0, zw: 0 };
      reg(g, () => {
        const P = V.map(q => {
          const p = q.map((a, k) => a * g.ext[k]);
          for (const [pl, a] of Object.entries(g.ang)) if (a) {
            const i = AX[pl[0]], j = AX[pl[1]], c = Math.cos(a * rad), n = Math.sin(a * rad);
            [p[i], p[j]] = [p[i] * c - p[j] * n, p[i] * n + p[j] * c];
          }
          const f = size * d / (d - p[3]); // ของที่อยู่ "ใกล้" ในมิติที่ 4 ดูใหญ่กว่า
          return v.project([p[0] * f, p[1] * f, p[2] * f]);
        });
        E.forEach(([a, b], i) => { const e = lines[i]; e.setAttribute('x1', P[a][0]); e.setAttribute('y1', P[a][1]); e.setAttribute('x2', P[b][0]); e.setAttribute('y2', P[b][1]); });
        dots.forEach((e, i) => { e.setAttribute('cx', P[i][0]); e.setAttribute('cy', P[i][1]); });
      });
      g.spin = (w = { xw: 40 }) => { const a0 = { ...g.ang }; let t0 = null; s.loop(t => { t0 ??= t; for (const k in w) g.ang[k] = a0[k] + w[k] * (t - t0); g.update3d(); }); return g; };
      g.turn = (w, dur = 2, e = ease.smooth) => { const a0 = { ...g.ang }; return s.tween(dur, t => { for (const k in w) g.ang[k] = a0[k] + w[k] * t; g.update3d(); }, e); };
      g.extend = (k, to = 1, dur = 1.2) => { const e0 = g.ext[k]; return s.tween(dur, t => { g.ext[k] = lerp(e0, to, t); g.update3d(); }, ease.smooth); };
      return g;
    },
    /**
     * หลุมดำ + จานพอกพูนมวล: แสงจากจานด้านหลังถูกโน้มถ่วงดัดให้โค้งข้ามเงาของหลุมดำ (สูตรเลนส์ความโน้มถ่วงแบบบาง)
     * ฝั่งที่หมุนเข้าหาเราสว่างกว่า (ดอปเพลอร์) · r = รัศมีชวาร์ซชิลด์ · inner, outer = ขอบจาน (กี่เท่าของ r) · speed = หมุนเร็วแค่ไหน
     */
    blackhole({ r = 0.2, at = [0, 0, 0], inner = 3, outer = 8, speed = 1, bend = 2.4 } = {}) {
      const NR = 9, NP = 64, half = (NP / 2 + 2) * NR;
      const g = s.group({ 'data-bh': r, style: 'filter: blur(0.9px)' }); // เบลอนิดๆ ให้จานแก๊สดูนุ่มเหมือนภาพจริง ไม่เป็นแผ่นๆ
      const glow = s.add('circle', { fill: halo('#ff9a3c'), opacity: 0.5 }, g);
      const mk = k => Array.from({ length: half }, (_, i) => s.add('path', { 'stroke-width': 0.9, 'data-q': k + i }, g));
      const back = mk('b'), hole = s.add('circle', { fill: '#000' }, g);
      const bloom = s.add('circle', { fill: 'none', stroke: '#ffcf8a', width: 7, opacity: 0.18 }, g); // แสงฟุ้งรอบวงแหวนโฟตอน
      const ph = s.add('circle', { fill: 'none', stroke: '#fff1d6', width: 1.4, opacity: 0.95 }, g), front = mk('f');
      const hot = ['#2a0603', '#8a2408', '#e8641a', '#ffb54a', '#fff3d6'];
      g.at = at; g.t = 0;
      reg(g, () => {
        const [cx, cy, , f] = v.project(where(g.at)), K = scale * f;
        circ(glow, cx, cy, r * outer * 1.25 * K); circ(hole, cx, cy, r * 2.6 * K); circ(ph, cx, cy, r * 2.66 * K); circ(bloom, cx, cy, r * 2.75 * K);
        // มุมของจานเทียบกับกล้อง → ครึ่งหลัง/ครึ่งหน้าแบ่งลงตัวเสมอ
        const bend2 = (X, U, D) => {
          const b = Math.hypot(X, U) || 1e-6;
          if (D < 0) { const k = (b + Math.sqrt(b * b + 4 * bend * r * -D)) / 2 / b; X *= k; U *= k; }
          return fmt(cx + X * K, cy - U * K);
        };
        const a0 = -yaw * rad; // φ = 0 อยู่ขวาของจอ
        // ครึ่งหลัง: แบ่งถี่ตรงกลาง เพราะแสงถูกยืดออกมากที่สุดตรงนั้น (ขอบจะได้โค้งเนียน)
        const phi = j => { const u = 2 * j / NP; return a0 + (j <= NP / 2 ? Math.PI * u + 0.42 * Math.sin(2 * Math.PI * u) : Math.PI * u); };
        const G = Array.from({ length: NR + 1 }, (_, i) => {
          const R = r * lerp(inner, outer, (i / NR) ** 1.25);
          return Array.from({ length: NP }, (_, j) => {
            const a = phi(j), D = turn(R * Math.cos(a), R * Math.sin(a), 0);
            if (j === 0 || j === NP / 2) D[2] = 0;
            return bend2(...D);
          });
        });
        let nb = 0, nf = 0;
        for (let i = 0; i < NR; i++) {
          const q = (i + 0.5) / NR, R = lerp(inner, outer, q ** 1.25), w = speed * 2.2 * (inner / R) ** 1.5;
          for (let j = 0; j < NP; j++) {
            const j2 = (j + 1) % NP, a = phi(j + 0.5), isBack = turn(Math.cos(a), Math.sin(a), 0)[2] < 0;
            const el = isBack ? back[nb++] : front[nf++];
            if (!el) continue;
            const toward = turn(-Math.sin(a), Math.cos(a), 0)[2]; // ความเร็วเข้าหาผู้ดู
            const b = a - w * g.t, tex = 0.8 + 0.2 * Math.sin(3 * b + 7 * q) * Math.cos(5 * b - 4 * q);
            const I = (1.05 - 0.75 * q) * tex * (1 + 0.7 * toward), c = ramp(hot, I); // ฝั่งที่วิ่งเข้าหาเราสว่างกว่า (doppler beaming)
            el.setAttribute('d', `M${G[i][j]}L${G[i][j2]}L${G[i + 1][j2]}L${G[i + 1][j]}Z`);
            el.setAttribute('fill', c); el.setAttribute('stroke', c);
            el.setAttribute('opacity', Math.min(1, (1 - q) * 2.6).toFixed(2));
          }
        }
        for (let i = nb; i < half; i++) back[i].setAttribute('d', '');
        for (let i = nf; i < half; i++) front[i].setAttribute('d', '');
      });
      return animate(g, speed !== 0);
    },
  };
  return v;
}
