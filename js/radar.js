// แผนภาพใยแมงมุม (radar chart) วาดด้วย SVG ล้วน
export const AXES = [
  'เลือกหลักการ/สูตร',
  'ตั้งสมการ/แทนค่า',
  'การคำนวณ',
  'หน่วย & ความสมเหตุสมผล',
  'การอธิบาย/สื่อสาร',
];

const SIZE = 340, C = SIZE / 2, R = 110, MAX = 5;
const pt = (k, v) => {
  const ang = -Math.PI / 2 + (2 * Math.PI * k) / AXES.length;
  return [C + Math.cos(ang) * R * (v / MAX), C + Math.sin(ang) * R * (v / MAX)];
};
const poly = vals => vals.map((v, k) => pt(k, v).map(n => n.toFixed(1)).join(',')).join(' ');

/** ค่าทุกชุดเป็น 0–5 (หน้าเว็บแสดงเป็นเต็ม 10) · previous = เส้นประ · best = เส้นเขียว · cls = สี (pass / fail) · scale = เลขกำกับวงนอกสุด */
export function radarSVG(scores, previous, best, { cls = '', scale = 10 } = {}) {
  const rings = [1, 2, 3, 4, 5].map(v =>
    `<polygon points="${poly(AXES.map(() => v))}" class="r-ring"/>`).join('');
  const marks = [2.5, 5].map(v => `<text x="${C + 4}" y="${C - R * v / MAX + 11}" class="r-mark">${scale * v / MAX}</text>`).join('');
  const spokes = AXES.map((_, k) => {
    const [x, y] = pt(k, MAX);
    return `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" class="r-spoke"/>`;
  }).join('');
  const labels = AXES.map((a, k) => {
    const [x, y] = pt(k, MAX + 1.1);
    const anchor = Math.abs(x - C) < 5 ? 'middle' : x > C ? 'start' : 'end';
    return `<text x="${x}" y="${y + 4}" text-anchor="${anchor}" class="r-label">${a}</text>`;
  }).join('');
  const prev = previous ? `<polygon points="${poly(previous)}" class="r-prev"/>` : '';
  const max = best ? `<polygon points="${poly(best)}" class="r-best"/>` : '';
  const dots = scores.map((v, k) => { const [x, y] = pt(k, v); return `<circle cx="${x}" cy="${y}" r="4" class="r-dot"/>`; }).join('');
  return `<svg viewBox="-54 24 448 268">${rings}${spokes}${max}${prev}
    <g class="${cls}"><polygon points="${poly(scores)}" class="r-now"/>${dots}</g>${marks}${labels}</svg>`;
}
