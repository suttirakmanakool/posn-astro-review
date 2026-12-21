// 🎲 โอกาสติด: ทำนายคะแนนคนสุดท้ายที่ติด (cut-off) ของปีนี้ จากข้อมูลรายปีที่แอดมินใส่ + แบบสอบถามคะแนนจากนักเรียน
//
// แบบจำลอง (คะแนนคิดเป็นสัดส่วนของคะแนนเต็ม 0–1):
//  1. ปีอ้างอิง (ปีล่าสุดที่ประกาศผล): คะแนนผู้สอบ ~ Beta(m·k, (1−m)·k) เบ้ขวา · บังคับให้สัดส่วนคนที่ได้ ≥ cut = U
//     โดย U ~ Beta(K, N−K+1) คือสัดส่วนที่อยู่เหนือคนอันดับ K จริงๆ (ลำดับสถิติ ไม่ใช่ K/N เป๊ะ) · m = คะแนนเฉลี่ย (รู้ หรือ เดาจากประวัติ)
//  2. ปีนี้: logit(ค่าเฉลี่ย) = logit(m) + ความยากที่เลือก + ε, ε ~ N(0, σ²) · cut = คะแนนที่มีคนได้มากกว่า U' ~ Beta(K', N'−K'+1)
//     จำลองหลายร้อยแบบด้วยลำดับ Halton (กระจายสม่ำเสมอกว่าสุ่มธรรมดา)
//  3. แบบสอบถาม (ทฤษฎีของเบส์):
//     - คนที่บอกว่าติด/ไม่ติด → P(ติด | คะแนน x, cut c) = ε + (1−2ε)·Φ((x−c)/σr) · σr = จำคะแนนคลาด · ε = ตอบผิด/โควตา
//     - คะแนนของผู้ตอบทุกคน → บอกความยากของข้อสอบ แต่ผู้ตอบไม่ใช่ตัวอย่างสุ่ม (คนทำได้ดีมักมาตอบ)
//       จึงให้เปอร์เซ็นไทล์ของผู้ตอบ ~ Beta(1+λ, 1) แล้วเฉลี่ยทุก λ ตามความน่าจะเป็นก่อนเห็นข้อมูล (λ = 0 คือสุ่มจริง)
//       + เผื่อคำตอบเพี้ยน 2% (ผสมกับการแจกแจงสม่ำเสมอ) คำตอบเดียวจึงดึงผลไม่ได้มาก
//  4. ความหนาแน่นของ cut = KDE ถ่วงน้ำหนัก (แบนด์วิดท์ Silverman) × ความน่าจะเป็นจากคนที่บอกผล → CDF = โอกาสติดที่คะแนน x
import { me, viewRole, explain, getChance, getYears, saveYear, patchYear, yearAnswers, myAnswer, sendAnswer, dropAnswer, removeYear } from './cloud.js';
import { gate, act, oops, loading, when } from './classroom.js';
import { rated } from './evalpage.js';
import { esc, toast, ask } from './util.js';

/* ====================== คณิต ====================== */
const lg = x => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
  let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x); };
function cf(a, b, x) {
  let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d); let h = d;
  for (let m = 1; m < 300; m++) {
    const m2 = 2 * m; let u = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1 + u * d; d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d); c = 1 + u / c; if (Math.abs(c) < 1e-30) c = 1e-30; h *= d * c;
    u = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1 + u * d; d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d); c = 1 + u / c; if (Math.abs(c) < 1e-30) c = 1e-30; const e = d * c; h *= e;
    if (Math.abs(e - 1) < 1e-10) break;
  }
  return h;
}
/** P(X > x) เมื่อ X ~ Beta(a, b) (incomplete beta แบบเศษส่วนต่อเนื่อง) */
export function tail(a, b, x) {
  if (x <= 0) return 1; if (x >= 1) return 0;
  const f = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? 1 - f * cf(a, b, x) / a : f * cf(b, a, 1 - x) / b;
}
const logpdf = (a, b, x) => lg(a + b) - lg(a) - lg(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x);
function root(g, lo, hi, tol) { // Illinois (regula falsi ที่ไม่ค้าง)
  let fl = g(lo), fh = g(hi); if (fl * fh > 0) return Math.abs(fl) < Math.abs(fh) ? lo : hi;
  for (let i = 0; i < 80 && hi - lo > tol; i++) {
    let m = (lo * fh - hi * fl) / (fh - fl); if (i % 4 === 3) m = (lo + hi) / 2; const f = g(m); if (Math.abs(f) < 1e-12) return m;
    if (f * fh < 0) { lo = hi; fl = fh; } else fl /= 2; hi = m; fh = f; if (lo > hi) { [lo, hi] = [hi, lo]; [fl, fh] = [fh, fl]; }
  }
  return (lo * fh - hi * fl) / (fh - fl);
}
/** x ที่ P(X > x) = p · ค้นบนสเกล logit ให้แม่นทั้งค่าใกล้ 0 และ 1 */
const quant = (a, b, p) => { const l = root(l => Math.log(tail(a, b, 1 / (1 + Math.exp(-l))) + 1e-300) - Math.log(p), -12, 12, 1e-7); return 1 / (1 + Math.exp(-l)); };
/** ความเข้มข้น k ที่ทำให้ P(X > c) = p เมื่อค่าเฉลี่ย = m */
const conc = (m, c, p) => Math.exp(root(l => { const k = Math.exp(l); return Math.log(tail(m * k, (1 - m) * k, c) + 1e-300) - Math.log(p); }, Math.log(1 / Math.min(m, 1 - m)), 7.5, 1e-5));
export const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = Math.exp(-z * z / 2) * 0.3989422804014327 * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; };
function nInv(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p > 0.97575) return -nInv(1 - p);
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const MAXR = 1200, Z = Array.from({ length: MAXR }, (_, i) => [2, 3, 5, 7].map(b => nInv(halton(i + 20, b)))), U = Z.map((_, i) => halton(i + 20, 11));
/** สัดส่วนผู้สอบที่ได้ "มากกว่า" คนอันดับ K จาก N ~ Beta(K, N−K+1) ที่เปอร์เซ็นไทล์ Φ(z) */
const shareQ = (K, N, z) => quant(K, N - K + 1, 1 - Phi(z));
// ข้อสอบยาก/ง่ายขึ้น การกระจายเปลี่ยนแค่ไหนไม่รู้แน่ → สุ่ม u: 0 = ความเข้มข้นเท่าเดิม, 1 = ความกว้างเปลี่ยนตามค่าเฉลี่ย
const adj = (m, k, m2, u) => Math.max(1.2, (k + 1) * ((1 - m2) * m / (m2 * (1 - m))) ** u - 1);
const logit = p => Math.log(p / (1 - p)), move = (m, d) => 1 / (1 + Math.exp(-logit(m) - d));
const lse = a => { const M = Math.max(...a); return M + Math.log(a.reduce((s, v) => s + Math.exp(v - M), 0)); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const r1 = x => +(+x).toFixed(1);

// ค่าที่ใช้กับแบบสอบถาม (หน่วย = % ของคะแนนเต็ม)
const SIG_R = 0.75, EPS = 0.03, DELTA = 0.02, LAM = [[0, 0.2], [1, 0.2], [2, 0.18], [4, 0.16], [8, 0.14], [16, 0.12]];
const GRID = 0.1, GN = 1001; // ตารางคำนวณ cut 0–100% ทีละ 0.1

/** เตรียมข้อมูล: ปีเป้าหมาย ปีอ้างอิง ค่าเฉลี่ยก่อนเห็นข้อมูล และผลสำรวจ */
export function prepare(years, old) {
  const BE = new Date().getFullYear() + 543;
  const Y = years.length ? years : old?.cut > 0 ? [{ year: BE - 1, ...old, open: false, askResult: false, pts: [], res: '', fromOld: true }] : [];
  const last = Y.at(-1); if (!last) return { Y, target: null, anchor: null };
  const target = last.cut > 0 ? { year: last.year + 1, full: last.full, total: 0, seats: 0, cut: 0, mean: 0, pts: [], res: '', virtual: true } : last;
  const ok = y => y.cut > 0 && y.seats > 0 && y.total > y.seats;
  const known = Y.filter(y => ok(y) && y.year < target.year), A = known.at(-1);
  if (!A) return { Y, target, anchor: null };
  const c0 = A.cut / A.full * 100, has = target.seats > 0 && target.total > target.seats;
  // ค่าเฉลี่ยของปีอ้างอิง: รู้ → ใช้เลย · ไม่รู้ → สัดส่วน เฉลี่ย/cut ของปีอื่นที่รู้ · ไม่มีเลย → สมมุติ 46–65% ของ cut
  let lo, hi, conf, meanFrom;
  const ratios = Y.filter(y => y.cut > 0 && y.mean > 0 && y.mean < y.cut).map(y => y.mean / y.cut);
  if (A.mean > 0 && A.mean < A.cut) { const m = A.mean / A.full * 100; [lo, hi, conf] = [m - 0.5, m + 0.5, 90]; meanFrom = 'known'; }
  else if (ratios.length) {
    const r = ratios.reduce((s, v) => s + v, 0) / ratios.length, sd = ratios.length > 1 ? Math.sqrt(ratios.reduce((s, v) => s + (v - r) ** 2, 0) / (ratios.length - 1)) : 0.08;
    const w = 1.2816 * Math.sqrt(sd * sd + 0.03 * 0.03) * c0; [lo, hi, conf] = [c0 * r - w, c0 * r + w, 80]; meanFrom = 'ratio';
  } else { [lo, hi, conf] = [c0 * 0.46, c0 * 0.65, 67.5]; meanFrom = 'guess'; }
  lo = clamp(lo, 2, c0 - 2); hi = clamp(hi, lo + 0.5, c0 - 1);
  const x = target.pts.map(p => clamp(p / target.full * 100, 0, 100));
  return { Y, target, anchor: A, known, N0: A.total, K0: A.seats, N: has ? target.total : A.total, K: has ? target.seats : A.seats, c0, lo, hi, conf, meanFrom, x, r: target.res, full: target.full };
}

let baseKey = '', base = null;
function makeBase(P) {
  const runs = P.x.length ? MAXR : 700, key = [P.N0, P.K0, P.c0, P.lo, P.hi, P.conf, P.N, P.K, runs].join();
  if (key === baseKey) return base;
  const mid = (P.lo + P.hi) / 200, sd = (P.hi - P.lo) / 2 / nInv(0.5 + P.conf / 200) / 100, c0 = P.c0 / 100, cap = (P.meanFrom === 'known' ? P.c0 - 1 : P.c0 - 4) / 100;
  const m = [], k = [], pT = [];
  for (let i = 0; i < runs; i++) {
    let mi = clamp(mid + sd * Z[i][0], 0.02, cap); const p0 = shareQ(P.K0, P.N0, Z[i][1]);
    while (mi < cap && tail(1, (1 - mi) / mi, c0) < p0) mi += 0.004; // ค่าเฉลี่ยต่ำเกินจะมีคนได้ถึง cut ตามจำนวนรับ → ขยับขึ้น
    m.push(mi); k.push(conc(mi, c0, p0)); pT.push(shareQ(P.K, P.N, Z[i][3]));
  }
  baseKey = key; base = { runs, m, k, pT, mid, kc: conc(mid, c0, P.K0 / P.N0) };
  return base;
}

/** ความแกว่งของความยากจากประวัติหลายปี (ต้องมี ≥ 3 ปี) → ±คะแนนเฉลี่ย (หน่วย % ของคะแนนเต็ม) */
export function histTau(P) {
  const B = makeBase(P), ys = P.Y.filter(y => y.cut > 0 && y.seats > 0 && y.total > y.seats);
  if (ys.length < 3) return null;
  const L = ys.map(y => (y.mean > 0 && y.mean < y.cut ? logit(y.mean / y.full)
    : root(l => { const mm = 1 / (1 + Math.exp(-l)); return Math.log(tail(mm * B.kc, (1 - mm) * B.kc, y.cut / y.full) + 1e-300) - Math.log(y.seats / y.total); }, -6, 6, 1e-5)));
  const D = L.slice(1).map((v, i) => v - L[i]), s2 = D.reduce((s, v) => s + v * v, 0) / D.length;
  const t0 = 5 / 100 / (B.mid * (1 - B.mid)), sig = Math.sqrt((D.length * s2 + 2 * t0 * t0) / (D.length + 2)); // หดเข้าหาค่ากลาง ±5 เพราะข้อมูลน้อยปี
  return { tau: clamp(Math.round(sig * B.mid * (1 - B.mid) * 200) / 2, 0.5, 15), n: ys.length };
}

let labKey = '', labLog = null;
/** log ความน่าจะเป็นของคำตอบ ติด/ไม่ติด เมื่อ cut = ค่าบนตาราง */
function labels(P) {
  const key = P.x.join() + '|' + P.r;
  if (key === labKey) return labLog;
  const L = new Float64Array(GN);
  P.x.forEach((x, j) => {
    const c = P.r[j]; if (c !== 'p' && c !== 'f') return;
    for (let g = 0; g < GN; g++) { const q = Phi((x - g * GRID) / SIG_R), pr = EPS + (1 - 2 * EPS) * (c === 'p' ? q : 1 - q); L[g] += Math.log(pr); }
  });
  labKey = key; labLog = P.r.includes('p') || P.r.includes('f') ? L : null;
  return labLog;
}

/** ทำนาย: hard = log2(ยากขึ้นกี่เท่า) · tau = ±คะแนนเฉลี่ยที่แกว่งได้ (%) */
/** แบบจำลองการสอบปีเป้าหมายทุกแบบ: คะแนน ~ Beta(a, b) และ cut (%) */
export function scenarios(P, hard, tau) {
  const B = makeBase(P), n = B.runs, dl = -hard * Math.LN2, tl = tau / 100 / (B.mid * (1 - B.mid));
  const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const m2 = clamp(move(B.m[i], dl + tl * Z[i][2]), 0.02, 0.98), k2 = adj(B.m[i], B.k[i], m2, U[i]);
    a[i] = m2 * k2; b[i] = (1 - m2) * k2; c[i] = 100 * quant(a[i], b[i], B.pT[i]);
  }
  return { a, b, c, n };
}
export { quant };
export function predict(P, hard, tau, { scores = true } = {}) {
  const { a, b, c, n } = scenarios(P, hard, tau), lw = new Float64Array(n);
  // คะแนนของผู้ตอบ → น้ำหนักของแต่ละแบบจำลอง (รวมคะแนนซ้ำให้คำนวณครั้งเดียว)
  const groups = new Map(); for (const x of P.x) { const q = clamp(Math.round(x * 100) / 1e4, 1e-4, 1 - 1e-4); groups.set(q, (groups.get(q) || 0) + 1); }
  if (groups.size && scores) for (let i = 0; i < n; i++) {
    const ll = LAM.map(([l, p]) => Math.log(p));
    for (const [x, cnt] of groups) {
      const f = Math.exp(logpdf(a[i], b[i], x)), F = 1 - tail(a[i], b[i], x);
      LAM.forEach(([l], t) => { ll[t] += cnt * Math.log((1 - DELTA) * f * (1 + l) * Math.max(F, 1e-12) ** l + DELTA); });
    }
    lw[i] = lse(ll);
  }
  const top = Math.max(...lw), w = Array.from(lw, v => Math.exp(v - top));
  // KDE ถ่วงน้ำหนัก (Silverman) × คำตอบ ติด/ไม่ติด
  const sw = w.reduce((s, v) => s + v, 0), ess = sw * sw / w.reduce((s, v) => s + v * v, 0), mu = w.reduce((s, v, i) => s + v * c[i], 0) / sw;
  const sd = Math.sqrt(w.reduce((s, v, i) => s + v * (c[i] - mu) ** 2, 0) / sw), wq = p => wQuant(c, w, p), iqr = wq(0.75) - wq(0.25);
  const h = Math.max(0.2, 0.9 * Math.min(sd, iqr / 1.34 || sd) * ess ** -0.2);
  const f = new Float64Array(GN);
  for (let i = 0; i < n; i++) {
    if (w[i] < 1e-12) continue;
    const g0 = Math.max(0, Math.floor((c[i] - 4 * h) / GRID)), g1 = Math.min(GN - 1, Math.ceil((c[i] + 4 * h) / GRID));
    for (let g = g0; g <= g1; g++) f[g] += w[i] * Math.exp(-0.5 * ((g * GRID - c[i]) / h) ** 2);
  }
  const fs = f.reduce((s, v) => s + v, 0), L = labels(P), post = new Float64Array(GN);
  let lmax = -Infinity; if (L) for (const v of L) lmax = Math.max(lmax, v);
  for (let g = 0; g < GN; g++) post[g] = (0.995 * f[g] / fs + 0.005 / GN) * (L ? Math.exp(L[g] - lmax) : 1); // 0.5% เผื่อแบบจำลองผิดทั้งหมด
  const C = new Float64Array(GN + 1); for (let g = 0; g < GN; g++) C[g + 1] = C[g] + post[g]; const T = C[GN];
  const cdf = x => { const t = clamp(x / GRID + 0.5, 0, GN), g = Math.min(GN - 1, Math.floor(t)); return (C[g] + (t - g) * post[g]) / T; };
  const q = p => { let lo = 0, hi = GN; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (C[md] / T < p) lo = md; else hi = md; } return clamp((lo + (p * T - C[lo]) / (post[lo] || 1) - 0.5) * GRID, 0, 100); };
  // น้ำหนักรวมของแต่ละแบบจำลอง (ใช้หาอันดับและภาพจุด)
  const W = w.map((v, i) => v * (L ? Math.exp(L[clamp(Math.round(c[i] / GRID), 0, GN - 1)] - lmax) : 1));
  const med = q(0.5); let rep = 0, best = -1;
  W.forEach((v, i) => { const s = v * Math.exp(-0.5 * ((c[i] - med) / h) ** 2); if (s > best) { best = s; rep = i; } });
  const sW = W.reduce((s, v) => s + v, 0);
  return {
    chance: cdf, q, a: a[rep], b: b[rep], ess: sW * sW / W.reduce((s, v) => s + v * v, 0), runs: n,
    /** อันดับที่น่าจะได้ (มัธยฐานถ่วงน้ำหนัก) ถ้าได้ x% */
    rank: x => Math.max(1, Math.round(wQuant(Array.from(c, (_, i) => P.N * tail(a[i], b[i], x / 100)), W, 0.5) + 0.5)),
  };
}
function wQuant(v, w, p) {
  const ix = Array.from(v, (_, i) => i).sort((i, j) => v[i] - v[j]), s = w.reduce((x, y) => x + y, 0); let acc = 0;
  for (const i of ix) { acc += w[i]; if (acc >= p * s) return v[i]; }
  return v[ix.at(-1)];
}

/* ====================== หน้าจอ ====================== */
const HARD = [[-0.58, 'ง่ายขึ้นมาก'], [-0.32, 'ง่ายขึ้น'], [0, 'พอ ๆ กัน'], [0.32, 'ยากขึ้น'], [0.58, 'ยากขึ้นมาก']];
const SURE = [[2, 'รู้แล้ว', 'สอบเสร็จแล้ว พอรู้คะแนนเฉลี่ย'], [3, 'ค่อนข้างแน่ใจ', 'แนวข้อสอบเหมือนเดิมทุกปี'], [5, 'ไม่รู้เลย', 'ค่าเริ่มต้น'], [8, 'เดายาก', 'ข้อสอบเปลี่ยนแนว หรือแต่ละปีต่างกันมาก']];
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const guess = () => { const v = rated().slice(-15).map(x => x.v / 5); return v.length ? { m: mean(v), n: v.length } : null; };
const pct = p => (p > 0.99 ? '>99%' : p < 0.01 ? '<1%' : Math.round(p * 100) + '%');
const RES = { pass: 'ติด', fail: 'ไม่ติด', '': '—' };
/** สรุปคำตอบแบบไม่ระบุตัวตน: คะแนนเรียงน้อยไปมาก + ผลของแต่ละคน */
const summarize = list => { const s = [...list].sort((x, y) => x.score - y.score || x.result.localeCompare(y.result)); return { pts: s.map(x => x.score), res: s.map(x => (x.result === 'pass' ? 'p' : x.result === 'fail' ? 'f' : '-')).join('') }; };

export function chancePage(app) {
  if (gate(app, '🎲 โอกาสติด')) return;
  const admin = viewRole() === 'admin', back = '<a href="#/eval" class="back">← ประเมิน</a><h1>🎲 โอกาสติด</h1>'; let dead = false, ro = null, noRules = false;
  app.innerHTML = back + loading;
  load().catch(e => { console.error(e); if (!dead) app.innerHTML = back + oops(e); });

  async function load() {
    // ยังไม่ได้ Publish กฎส่วน chanceYears → ใช้ข้อมูลแบบเดิม (ปีเดียว) ไปก่อน หน้าไม่พัง
    noRules = false;
    const [years, old] = await Promise.all([getYears().catch(e => { if (e?.code !== 'permission-denied') throw e; noRules = true; return []; }), getChance().catch(() => null)]);
    let P = prepare(years, old);
    // แอดมินเปิดหน้า → สรุปคำตอบล่าสุดของปีที่เปิดแบบสอบถาม/ปีเป้าหมาย ให้นักเรียนเห็น (นักเรียนอ่านคำตอบรายคนไม่ได้)
    if (admin && !noRules) {
      for (const y of years.filter(y => y.open || y.year === P.target?.year)) {
        const s = summarize(await yearAnswers(y.year));
        if (s.res !== y.res || s.pts.join() !== y.pts.join()) { await patchYear(y.year, { ...s, sumAt: Date.now() }); Object.assign(y, s, { sumAt: Date.now() }); }
      }
      P = prepare(years, old);
    }
    const mine = {}; for (const y of years.filter(y => y.open)) mine[y.year] = await myAnswer(y.year).catch(() => null);
    if (!dead) show(P, years, old, mine);
  }

  function show(P, years, old, mine) {
    ro?.disconnect();
    const surveys = years.filter(y => y.open).map(y => surveyCard(y, mine[y.year])).join('');
    const adminBox = admin ? '<div id="c-admin"></div>' : '';
    if (!P.anchor) {
      app.innerHTML = `${back}${surveys}<p class="card">${admin ? 'ใส่ข้อมูลอย่างน้อย 1 ปีที่ประกาศผลแล้ว (มีคะแนนคนสุดท้ายที่ติด จำนวนผู้สอบ และจำนวนที่รับ) แล้วหน้านี้จะคำนวณได้' : 'แอดมินยังไม่ได้ใส่ข้อมูลการสอบปีก่อน — ใส่แล้วจะคำนวณได้ที่หน้านี้'}</p>${adminBox}`;
      wireSurveys(years); if (admin) adminUI(years, old); return;
    }
    const c = P.target, A = P.anchor, full = P.full, F = x => r1(x / 100 * full); // % → คะแนนจริงของปีเป้าหมาย
    const g = guess(), ht = histTau(P);
    let st = {}; try { st = JSON.parse(localStorage.getItem('chance-me')) || {}; } catch { /* ไม่มี */ }
    const sure = ht ? [[ht.tau, `ตามข้อมูล ${ht.n} ปี`, `ความยากเปลี่ยนปีละราว ±${ht.tau}% ของคะแนนเต็ม`], ...SURE] : SURE;
    const S = { hard: HARD.some(h => h[0] === st.hard) ? st.hard : 0, tau: sure.some(h => h[0] === st.tau) ? st.tau : ht ? ht.tau : 5 };
    const own = mine[c.year];
    let me_ = own ? own.score : st.full === full && st.me >= 0 && st.me <= full ? st.me : Math.round((g ? g.m : P.c0 / 100) * full);
    const nAns = P.x.length, nP = [...P.r].filter(x => x === 'p').length, nF = [...P.r].filter(x => x === 'f').length;
    const fails = P.x.filter((_, i) => P.r[i] === 'f'), passes = P.x.filter((_, i) => P.r[i] === 'p');
    const seg = (id, list, on) => `<div class="seg c-seg" id="${id}" role="group">${list.map(([v, t, n]) => `<button type="button" data-v="${v}" aria-pressed="${v === on}"${n ? ` title="${n}"` : ''}>${t}</button>`).join('')}</div>`;
    app.innerHTML = `${back}${surveys}
      <p class="muted c-for">ทำนายปี ${c.year}${c.virtual ? ' (รอบถัดไป)' : ''} · อ้างอิงปี ${A.year} · คะแนนเต็ม ${full}</p>
      <div class="card c-top"><b class="c-big" id="c-p"></b><div class="c-me">
        <label for="c-s">ถ้าได้ <b id="c-v"></b> <span class="muted">จาก ${full} คะแนน</span></label>
        <input type="range" id="c-s" min="0" max="${full}" step="0.5" value="${me_}">
        <p id="c-say" class="muted"></p><small class="muted">${own ? 'เริ่มจากคะแนนที่คุณตอบในแบบสอบถาม · ' : g ? `เริ่มจากผลประเมินตัวเอง ${g.n} ครั้งล่าสุด · ` : ''}เลื่อนลองคะแนนที่คิดว่าได้ ทั้งแบบดีที่สุดและแย่ที่สุด</small></div></div>
      <div class="card c-plot"><svg id="c-dots" role="img" aria-label="ผู้สอบจำลอง 1 จุดต่อ 1 คน"></svg>
        <p class="muted c-cap">1 จุด = ผู้สอบ 1 คน (จำลอง ไม่ใช่คะแนนจริง) · <b class="c-hi">จุดสว่าง</b> = คนที่ติด · แถบจาง = ช่วงที่เส้นติดน่าจะอยู่${nAns ? ' · ขีดใต้แกน = คำตอบแบบสอบถาม (<span class="c-okc">เขียว</span> ติด · <span class="c-noc">แดง</span> ไม่ติด)' : ''}</p></div>
      <div class="card"><b>ปี ${c.year} ต้องได้ประมาณเท่าไรถึงติด</b> <span class="muted">(คะแนนของคนสุดท้ายที่ติด)</span>
        <div class="c-nums"><div><b id="c-q50"></b><span>น่าจะประมาณ</span></div><div><b id="c-r80"></b><span>อยู่ในช่วงนี้ 8 ใน 10 ครั้ง</span></div><div><b>${r1(A.cut)}${A.full !== full ? `<small>/${A.full}</small>` : ''}</b><span>ปี ${A.year}</span></div></div>
        ${nAns ? `<p class="c-sv">📝 ใช้คำตอบแบบสอบถาม <b>${nAns}</b> คน${nP + nF ? ` (บอกว่าติด ${nP} · ไม่ติด ${nF})` : ''}${fails.length && passes.length ? ` · คนที่ไม่ติดได้สูงสุด <b>${F(Math.max(...fails))}</b> คนที่ติดได้ต่ำสุด <b>${F(Math.min(...passes))}</b>${Math.max(...fails) >= Math.min(...passes) ? ' <span class="c-noc">(ขัดกัน อาจมีคนจำคะแนนผิดหรือได้โควตา)</span>' : ''}` : ''}</p>` : ''}</div>
      <div class="card"><b>ข้อสอบปีนี้ เทียบกับปีก่อน</b> <span class="muted">คิดแทนคนสอบทั้งหมด ไม่ใช่ตัวเรา · ไม่รู้ให้เลือก "พอ ๆ กัน"${nAns ? ' · มีแบบสอบถามแล้ว เว็บจะปรับตามคำตอบให้อีกที' : ''}</span>${seg('c-hard', HARD, S.hard)}
        <b style="display:block;margin-top:14px">รู้ความยากของปีนี้แค่ไหน</b>${seg('c-sure', sure, S.tau)}<p class="muted" id="c-sure-t"></p></div>
      <div class="card"><b>อยากมีโอกาสติด…ต้องได้กี่คะแนน</b><div class="c-nums" id="c-need"></div></div>
      <details class="card" style="margin-top:14px"><summary>คิดอย่างไร และเชื่อได้แค่ไหน</summary><ul>
        <li>ปีอ้างอิง ${A.year}: สอบ <b>${A.total.toLocaleString()}</b> คน รับ <b>${A.seats.toLocaleString()}</b> คน คนสุดท้ายที่ติดได้ <b>${r1(A.cut)}</b>/${A.full}${A.mean > 0 ? ` เฉลี่ย ${r1(A.mean)}` : ''}${A.note ? ` · ที่มา: ${esc(A.note)}` : ''}${c.virtual || !(c.total > c.seats && c.seats > 0) ? ' · ปีนี้ใช้จำนวนผู้สอบ/รับเท่าปีอ้างอิง' : ` · ปี ${c.year}: สอบ ${c.total.toLocaleString()} รับ ${c.seats.toLocaleString()}`}</li>
        <li>คะแนนสอบมักเป็นแบบ "คนส่วนใหญ่ได้น้อย มีไม่กี่คนได้สูง" เว็บจึงวาดเส้นเบ้ขวา (การแจกแจงเบตา) ให้คนอันดับ ${A.seats} ได้ ${r1(A.cut)} พอดีเหมือนปีอ้างอิง และเผื่อว่าอันดับนั้นแกว่งตามโชคด้วย · คะแนนเฉลี่ย: ${P.meanFrom === 'known' ? 'ใช้ค่าจริงที่แอดมินใส่' : P.meanFrom === 'ratio' ? 'เดาจากปีอื่นที่รู้คะแนนเฉลี่ย' : '<b>ไม่รู้ จึงเดาช่วงกว้าง ๆ</b> (แอดมินใส่คะแนนเฉลี่ยแล้วจะแม่นขึ้น)'}</li>
        <li>แล้วลองจำลองการสอบปี ${c.year} <span id="c-runs"></span> ครั้ง แต่ละครั้งสุ่มว่าข้อสอบยากง่ายแค่ไหนและใครมาสอบ · <b>โอกาสติด = สัดส่วนครั้งที่คะแนนของเราถึงเส้น</b></li>
        <li>แบบสอบถาม: คนที่บอกว่าติด/ไม่ติด ช่วยบอกตำแหน่งเส้นได้ตรงที่สุด (เผื่อจำคะแนนคลาด ±${F(SIG_R)} และตอบผิด ${EPS * 100}%) · คะแนนอย่างเดียวช่วยบอกความยากของข้อสอบ แต่คนที่มาตอบมักเป็นคนที่ทำได้ดี เว็บจึง<b>ไม่ถือว่าผู้ตอบเป็นตัวแทนของผู้สอบทุกคน</b> และกันคำตอบแปลก ๆ ไม่ให้ดึงผลมากเกินไป</li>
        <li><b>เป็นแค่ค่าประมาณ</b> ไม่รวมโควตา การสละสิทธิ์ หรือเกณฑ์แยกวิชา ใช้ดูทิศทาง ไม่ใช่คำตัดสิน</li></ul></details>
      ${adminBox}`;
    const $ = s => app.querySelector(s); let R = null, raf = 0;
    const save = () => { try { localStorage.setItem('chance-me', JSON.stringify({ me: me_, full, hard: S.hard, tau: S.tau })); } catch { /* เต็ม */ } };
    function draw(again) {
      if (again || !R) { R = predict(P, S.hard, S.tau); $('#c-runs').textContent = R.runs.toLocaleString(); }
      const p = me_ / full * 100, ch = R.chance(p), rank = R.rank(p);
      $('#c-p').textContent = pct(ch); $('#c-v').textContent = r1(me_);
      $('#c-p').className = 'c-big ' + (ch >= 0.75 ? 'good' : ch >= 0.4 ? 'mid' : 'low');
      $('#c-say').textContent = `โอกาสติดราว ${pct(ch)} · น่าจะอยู่ราวอันดับ ${rank.toLocaleString()} จาก ${P.N.toLocaleString()} คน (รับ ${P.K})`;
      $('#c-q50').textContent = F(R.q(0.5)); $('#c-r80').textContent = `${Math.round(R.q(0.1) / 100 * full)}–${Math.round(R.q(0.9) / 100 * full)}`;
      $('#c-need').innerHTML = [[0.5, 'ครึ่งต่อครึ่ง'], [0.75, '3 ใน 4'], [0.9, '9 ใน 10'], [0.95, 'เกือบแน่']].map(([q, t]) => `<div><b>${F(R.q(q))}</b><span>${t} (${q * 100}%)</span></div>`).join('');
      const B = base, t = S.tau / 100 / (B.mid * (1 - B.mid)), d = -S.hard * Math.LN2;
      $('#c-sure-t').innerHTML = `แปลว่า ก่อนดูแบบสอบถาม คะแนนเฉลี่ยของทุกคนปีนี้น่าจะอยู่ราว <b>${F(100 * move(B.mid, d - t))}–${F(100 * move(B.mid, d + t))}</b> (ปีอ้างอิงราว ${F(100 * B.mid)})`;
      dots(); save();
    }
    function dots() {
      const v = $('#c-dots'); if (!v) return;
      const W = v.clientWidth || 600, H = 240, T = 34, Bt = H - 30, x = s => 10 + s / 100 * (W - 20), nb = Math.max(40, Math.min(100, Math.floor((W - 20) / 7))), h = [];
      let prev = 0;
      for (let i = nb - 1; i >= 0; i--) { const cum = Math.round(P.N * tail(R.a, R.b, i / nb)), hot = Math.max(0, Math.min(cum, P.K) - prev); h[i] = [cum - prev, hot]; prev = cum; }
      const px = (W - 20) / nb, py = Math.min(px, (Bt - T) / Math.max(1, ...h.map(a => a[0]))), r = Math.max(1.6, Math.min(px, py) * 0.8); let d0 = '', d1 = '';
      h.forEach(([n, hot], i) => { for (let j = 0; j < n; j++) { const s = `M${r1(10 + (i + 0.5) * px)} ${r1(Bt - (j + 0.5) * py)}h0`; if (j >= n - hot) d1 += s; else d0 += s; } });
      const a = x(R.q(0.1)), b = x(R.q(0.9)), mx = x(me_ / full * 100), e = mx > W - 90 ? 'end' : mx < 80 ? 'start' : 'middle';
      const tick = (k, cls) => P.x.map((s, i) => (P.r[i] === k ? `M${r1(x(s))} ${Bt + 3}v6` : '')).join('');
      v.setAttribute('viewBox', `0 0 ${W} ${H}`);
      v.innerHTML = `<rect x="${a}" y="${T}" width="${Math.max(2, b - a)}" height="${Bt - T}" class="c-band"/>
        <g fill="none" stroke-linecap="round" stroke-width="${r}"><path d="${d0}" class="c-lo"/><path d="${d1}" class="c-in2"/></g>
        <path d="M10 ${Bt}H${W - 10}" class="bar-grid"/><g stroke-width="2"><path d="${tick('-')}" class="c-tk"/><path d="${tick('f')}" class="c-tkf"/><path d="${tick('p')}" class="c-tkp"/></g>
        ${[0, 0.25, 0.5, 0.75, 1].map(t => `<text x="${x(t * 100)}" y="${H - 4}" text-anchor="${t ? (t === 1 ? 'end' : 'middle') : 'start'}" class="c-t">${r1(t * full)}</text>`).join('')}
        <path d="M${mx} 22V${Bt}" class="c-me"/><text x="${mx}" y="16" text-anchor="${e}" class="c-t"><tspan font-weight="700">คุณ ${r1(me_)}</tspan></text>`;
    }
    const later = again => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => draw(again)); };
    $('#c-s').oninput = e => { me_ = +e.target.value; later(false); };
    const pick = (id, k) => { $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; S[k] = +b.dataset.v; $(id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); later(true); }; };
    pick('#c-hard', 'hard'); pick('#c-sure', 'tau');
    draw(true);
    ro = new ResizeObserver(() => R && dots()); ro.observe($('#c-dots'));
    wireSurveys(years); if (admin) adminUI(years, old);
  }

  /* ---------- แบบสอบถาม (นักเรียน) ---------- */
  function surveyCard(y, a) {
    return `<form class="card form c-survey" data-y="${y.year}"><p><b>📝 แบบสอบถามคะแนนสอบ ปี ${y.year}</b><br><span class="muted">ช่วยกันประมาณคะแนนคนสุดท้ายที่ติด · ผลที่ทุกคนเห็นไม่มีชื่อใคร (แอดมินเห็นคำตอบแต่ละข้อ แต่ไม่เห็นชื่อ)</span></p>
      <label>สอบได้กี่คะแนน <small>เต็ม ${y.full} · ใส่ตามจริง ถ้าจำไม่ได้แน่ใส่ค่าที่ใกล้ที่สุด</small><input name="s" type="number" min="0" max="${y.full}" step="any" inputmode="decimal" required value="${a ? a.score : ''}"></label>
      ${y.askResult ? `<div><b>ผลสอบ</b> <span class="muted">นับเฉพาะประกาศครั้งแรก ตัวสำรองนับเป็นไม่ติด</span><div class="seg c-seg" role="group">${['pass', 'fail', ''].map(k => `<button type="button" data-r="${k}" aria-pressed="${(a?.result || '') === k}">${k ? RES[k] : 'ยังไม่รู้'}</button>`).join('')}</div></div>` : ''}
      <div class="row-btns add-row"><button class="primary">${a ? '💾 แก้คำตอบ' : '📨 ส่งคำตอบ'}</button>${a ? '<button type="button" data-a="del" class="danger">🗑 ลบคำตอบของฉัน</button>' : ''}</div>
      ${a ? `<small class="muted">ส่งแล้ว: ${r1(a.score)} คะแนน${a.result ? ' · ' + RES[a.result] : ''} · ${when(a.updated)}</small>` : ''}</form>`;
  }
  function wireSurveys(years) {
    app.querySelectorAll('.c-survey').forEach(f => {
      const y = years.find(q => q.year === +f.dataset.y); let res = f.querySelector('[data-r][aria-pressed="true"]')?.dataset.r ?? '';
      f.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { res = b.dataset.r; f.querySelectorAll('[data-r]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
      f.onsubmit = async e => {
        e.preventDefault(); const v = +String(f.s.value).replace(',', '.');
        if (!(Number.isFinite(v) && v >= 0 && v <= y.full)) { toast(`ใส่คะแนน 0–${y.full}`, 'err'); return; }
        const b = f.querySelector('button.primary'); b.disabled = true;
        try { await sendAnswer(y.year, v, y.askResult ? res : ''); toast('ส่งแล้ว ขอบคุณ ✓ (ผลรวมจะอัปเดตเมื่อแอดมินเปิดหน้านี้)'); reload(); } catch (x) { console.error(x); toast(explain(x), 'err'); b.disabled = false; }
      };
      act(f.querySelector('[data-a="del"]'), async () => { if (!(await ask('ลบคำตอบของคุณในแบบสอบถามปีนี้?', { ok: 'ลบ', danger: true }))) return; await dropAnswer(y.year); toast('ลบแล้ว'); reload(); });
    });
  }
  const reload = () => { if (!dead) { app.innerHTML = back + loading; load().catch(e => { console.error(e); if (!dead) app.innerHTML = back + oops(e); }); } };

  /* ---------- แอดมิน: ข้อมูลรายปี ---------- */
  function adminUI(years, old) {
    const box = app.querySelector('#c-admin'); if (!box) return;
    if (noRules) { box.innerHTML = '<p class="card warn">⚙ ข้อมูลรายปีและแบบสอบถามยังใช้ไม่ได้ — ต้องคัดลอกไฟล์ firestore.rules ล่าสุด ไปวางที่ Firebase → Firestore → Rules แล้วกด Publish ก่อน (ตอนนี้หน้านี้ใช้ข้อมูลแบบเดิมไปก่อน)</p>'; return; }
    const BE = new Date().getFullYear() + 543, n = y => (y.pts.length ? `${y.pts.length} คน` : '—');
    box.innerHTML = `<div class="card c-adm"><p><b>⚙ ข้อมูลรายปี</b> <span class="muted">แก้ได้เฉพาะแอดมิน · ดูจากประกาศผลของศูนย์ที่จะสอบ ต้องเป็นศูนย์และระดับชั้นเดียวกันทุกปี</span></p>
      ${!years.length && old?.cut > 0 ? `<p class="muted">มีข้อมูลแบบเดิม (ปีเดียว) อยู่ ${r1(old.cut)}/${old.full} — กด "＋ เพิ่มปี" แล้วข้อมูลเดิมจะใส่ให้ก่อน</p>` : ''}
      ${years.length ? `<div class="c-tbl"><table><thead><tr><th>ปี</th><th>สอบ</th><th>รับ</th><th>คนสุดท้ายที่ติด</th><th>เฉลี่ย</th><th>แบบสอบถาม</th><th>คำตอบ</th><th></th></tr></thead><tbody>
        ${[...years].reverse().map(y => `<tr data-y="${y.year}"><td><b>${y.year}</b></td><td>${y.total || '—'}</td><td>${y.seats || '—'}</td><td>${y.cut ? `${r1(y.cut)}/${y.full}` : '<span class="muted">ยังไม่ประกาศ</span>'}</td><td>${y.mean ? r1(y.mean) : '—'}</td>
          <td><button data-a="open" class="${y.open ? 'on' : ''}" aria-pressed="${y.open}">${y.open ? '🟢 เปิดอยู่' : '⚪ ปิด'}</button> <button data-a="ask" class="${y.askResult ? 'on' : ''}" aria-pressed="${y.askResult}" title="ให้นักเรียนตอบว่าติด/ไม่ติด">${y.askResult ? '✔ ถามติด/ไม่ติด' : '✖ ไม่ถามติด/ไม่ติด'}</button></td>
          <td><button data-a="list">${n(y)}</button></td><td class="row-btns"><button data-a="edit" aria-label="แก้ปี ${y.year}">✏️</button><button data-a="del" class="danger" aria-label="ลบปี ${y.year}">🗑</button></td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="actions"><button id="c-addy">＋ เพิ่มปี</button></div><div id="c-form"></div></div>`;
    const yOf = b => years.find(y => y.year === +b.closest('tr').dataset.y);
    box.querySelector('#c-addy').onclick = () => form(years.length ? null : old?.cut > 0 ? { ...old, year: BE - 1 } : null, years, BE);
    box.querySelectorAll('tr [data-a]').forEach(b => act(b, async () => {
      const y = yOf(b), a = b.dataset.a;
      if (a === 'edit') return form({ ...y, edit: true }, years, BE);
      if (a === 'open') { await patchYear(y.year, { open: !y.open }); toast(y.open ? 'ปิดแบบสอบถามแล้ว' : 'เปิดแบบสอบถามแล้ว นักเรียนเห็นที่หน้านี้'); return reload(); }
      if (a === 'ask') { await patchYear(y.year, { askResult: !y.askResult }); toast(y.askResult ? 'ซ่อนตัวเลือก ติด/ไม่ติด แล้ว' : 'นักเรียนตอบ ติด/ไม่ติด ได้แล้ว'); return reload(); }
      if (a === 'list') return answersUI(y);
      if (a === 'del' && await ask(`ลบข้อมูลปี ${y.year} และคำตอบแบบสอบถามทั้งหมดของปีนี้? ลบแล้วเอาคืนไม่ได้`, { ok: 'ลบ', danger: true })) { await removeYear(y.year); toast('ลบแล้ว'); reload(); }
    }));
  }
  function form(y, years, BE) {
    const box = app.querySelector('#c-form'), f = (k, t, hint, v, x = '') => `<label>${t} <small>${hint}</small><input id="cy-${k}" type="number" min="0" step="any" inputmode="decimal" value="${v || ''}" ${x}></label>`;
    box.innerHTML = `<form class="form c-yform"><p><b>${y?.edit ? `แก้ปี ${y.year}` : 'เพิ่มปี'}</b></p>
      ${f('year', 'ปี (พ.ศ.)', '', y?.year || BE, y?.edit ? 'disabled' : 'step="1"')}${f('full', 'คะแนนเต็ม', '', y?.full || 100)}
      ${f('total', 'คนเข้าสอบ (คน)', 'นับคนที่มาสอบจริง · ปีที่ยังไม่สอบเว้นว่างได้ (ใช้เท่าปีก่อน)', y?.total)}${f('seats', 'รับ (คน)', 'นับเฉพาะที่ติดด้วยคะแนน ไม่รวมโควตา/ตัวสำรอง', y?.seats)}
      ${f('cut', 'คะแนนของคนสุดท้ายที่ติด', 'เว้นว่าง = ยังไม่ประกาศ (ปีนี้จะเป็นปีที่ทำนาย)', y?.cut)}${f('mean', 'คะแนนเฉลี่ยของทุกคน', 'ไม่บังคับ · ใส่แล้วแม่นขึ้นมาก', y?.mean)}
      <label>ที่มา <small>เช่น ศูนย์ไหน ประกาศที่ไหน</small><input id="cy-note" maxlength="300" value="${esc(y?.note || '')}"></label>
      <div class="row-btns add-row"><button class="primary">💾 บันทึก</button><button type="button" id="cy-no">ยกเลิก</button></div></form>`;
    const $ = s => box.querySelector(s); $('#cy-no').onclick = () => { box.innerHTML = ''; };
    $('form').onsubmit = async e => {
      e.preventDefault(); const n = Object.fromEntries(['year', 'full', 'total', 'seats', 'cut', 'mean'].map(k => [k, +$('#cy-' + k).value || 0]));
      const bad = !(Number.isInteger(n.year) && n.year >= 2400 && n.year <= 2700) ? 'ใส่ปีเป็น พ.ศ. 4 หลัก'
        : !y?.edit && years.some(q => q.year === n.year) ? `มีปี ${n.year} แล้ว — กด ✏️ ที่ปีนั้นเพื่อแก้`
          : !(n.full > 0) ? 'ใส่คะแนนเต็ม'
            : (n.total || n.seats) && !(Number.isInteger(n.total) && Number.isInteger(n.seats) && n.seats > 0 && n.total > n.seats) ? 'คนเข้าสอบต้องมากกว่าจำนวนที่รับ (จำนวนเต็ม) หรือเว้นว่างทั้งคู่'
              : n.cut && !(n.total && n.seats) ? 'ปีที่ประกาศผลแล้ว ต้องใส่จำนวนคนสอบและจำนวนที่รับด้วย'
                : n.cut > n.full || n.mean > n.full ? 'คะแนนต้องไม่เกินคะแนนเต็ม'
                  : n.mean && n.cut && n.mean >= n.cut ? 'คะแนนเฉลี่ยควรน้อยกว่าคะแนนคนสุดท้ายที่ติด — เช็กอีกครั้ง หรือเว้นว่าง' : '';
      if (bad) { toast(bad, 'err'); return; }
      const b = $('button.primary'); b.disabled = true;
      try {
        const keep = years.find(q => q.year === n.year) || {};
        await saveYear({ ...keep, ...n, note: $('#cy-note').value.trim(), open: !!keep.open, askResult: !!keep.askResult, pts: keep.pts || [], res: keep.res || '', sumAt: keep.sumAt || 0 });
        toast('บันทึกแล้ว ✓'); reload();
      } catch (x) { console.error(x); toast(explain(x), 'err'); b.disabled = false; }
    };
    box.scrollIntoView({ block: 'nearest' });
  }
  async function answersUI(y) {
    const box = app.querySelector('#c-form'); box.innerHTML = loading;
    const list = (await yearAnswers(y.year)).sort((a, b) => a.score - b.score);
    box.innerHTML = `<p><b>คำตอบปี ${y.year}</b> <span class="muted">${list.length} คน · ไม่แสดงชื่อ · ลบคำตอบที่ดูผิดปกติได้</span> <button type="button" id="cy-no">ปิด</button></p>
      ${list.length ? `<ul class="c-ans">${list.map(a => `<li><b>${r1(a.score)}</b>/${y.full} <span class="${a.result === 'pass' ? 'c-okc' : a.result === 'fail' ? 'c-noc' : 'muted'}">${RES[a.result]}</span> <small class="muted">${when(a.updated)}</small> <button data-u="${esc(a.uid)}" class="danger" aria-label="ลบคำตอบนี้">🗑</button></li>`).join('')}</ul>` : '<p class="muted">ยังไม่มีคำตอบ</p>'}`;
    box.querySelector('#cy-no').onclick = () => { box.innerHTML = ''; };
    box.querySelectorAll('[data-u]').forEach(b => act(b, async () => { if (!(await ask('ลบคำตอบนี้?', { ok: 'ลบ', danger: true }))) return; await dropAnswer(y.year, b.dataset.u); toast('ลบแล้ว'); reload(); }));
  }

  return () => { dead = true; ro?.disconnect(); };
}
