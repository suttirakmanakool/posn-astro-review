// ตัวโหลดฉาก: ฉากแต่ละฉากคือไฟล์ใน scenes/ (เช่น scenes/orbit.js)
// steps[].scene ในโจทย์ = ชื่อไฟล์ฉาก หรือเขียนเป็นฟังก์ชันในไฟล์โจทย์โดยตรงก็ได้
import { createStage } from './anim.js';

let current = null;
let version = Date.now();

// เรียกเมื่อไฟล์ฉากถูกแก้ (จาก VS Code) เพื่อให้โหลดใหม่
export function bumpScenes() { version = Date.now(); }

const load = name => import(`../scenes/${name}.js?v=${version}`);

// รายชื่อฉากทั้งหมด + คำอธิบาย (ใช้ในหน้าเพิ่มโจทย์)
export async function sceneList() {
  const names = await fetch('scenes/index.json', { cache: 'no-store' }).then(r => r.json()).catch(() => []);
  return Promise.all(names.map(name => load(name)
    .then(m => ({ name, desc: m.info?.desc || '', params: m.info?.params || '' }))
    .catch(() => ({ name, desc: '⚠ โหลดไม่ได้ (โค้ดผิด?)', params: '' }))));
}

export function stopScene() { current?.stop(); current = null; }

export async function playScene(scene, svg, params = {}) {
  stopScene();
  const stage = createStage(svg);
  current = stage;
  try {
    const fn = typeof scene === 'function' ? scene : (await load(scene)).default;
    if (stage.stopped) return;
    await fn(stage, params);
  } catch (e) {
    if (!stage.stopped) { stage.error(e); console.error(`ฉาก ${scene}:`, e); }
  }
}
