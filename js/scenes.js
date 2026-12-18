// ตัวโหลดฉาก: ฉากแต่ละฉากคือไฟล์ใน scenes/ (เช่น scenes/orbit.js)
// steps[].scene ในโจทย์ = ชื่อไฟล์ฉาก หรือเขียนเป็นฟังก์ชันในไฟล์โจทย์โดยตรงก็ได้
import { createStage } from './anim.js';

let current = null;
let token = 0;
let version = Date.now();

// เรียกเมื่อไฟล์ฉากถูกแก้ (จาก VS Code) เพื่อให้โหลดใหม่
export function bumpScenes() { version = Date.now(); }

const load = name => import(`../scenes/${name}.js?v=${version}`);

// รายชื่อฉากทั้งหมด + คำอธิบาย (ใช้ในหน้าเพิ่มโจทย์)
export async function sceneList() {
  const names = await fetch('scenes/index.json', { cache: 'no-store' }).then(r => r.json()).catch(() => []);
  const list = await Promise.all(names.map(name => load(name)
    .then(m => ({ name, desc: m.info?.desc || '', params: m.info?.params || '' }))
    .catch(async () => ((await fetch(`scenes/${name}.js`, { cache: 'no-store' }).catch(() => null))?.status === 404 ? null // ไฟล์ถูกลบไปแล้ว แต่รายชื่อยังไม่อัปเดต
      : { name, desc: '⚠ โหลดไม่ได้ (โค้ดผิด?)', params: '' }))));
  return list.filter(Boolean);
}

export function stopScene() { token++; current?.stop(); current = null; }

/**
 * เล่นฉากบน svg
 * carry = true → ต่อเนื่องจากฉากก่อนหน้า (ใช้ตอนกดสไลด์ถัดไป/ก่อนหน้า): รูปที่ซ้ำกันจะอยู่ต่อ ไม่เริ่มใหม่
 */
export async function playScene(scene, svg, params = {}, { carry = false } = {}) {
  const my = ++token;
  let fn, loadErr;
  try { fn = typeof scene === 'function' ? scene : (await load(scene)).default; }
  catch (e) { loadErr = e; }
  if (my !== token) return; // มีการเปลี่ยนสไลด์อีกระหว่างโหลด

  const prev = carry && current && current.svg === svg && !current.failed ? current : null;
  current?.stop(!!prev);
  const stage = createStage(svg, prev ? { from: prev } : {});
  current = stage;
  try {
    if (loadErr) throw loadErr;
    const run = fn(stage, params);
    setTimeout(() => stage.release(), 0); // หลังฉากใหม่หยิบรูปเดิมไปใช้แล้ว ที่เหลือค่อยจางหาย
    await run;
  } catch (e) {
    if (!stage.stopped) { stage.failed = true; stage.release(); stage.error(e); console.error(`ฉาก ${scene}:`, e); }
  }
}
