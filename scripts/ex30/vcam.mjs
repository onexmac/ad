// vcam.mjs <out> <paint> [--sky=az,el] <name:cam.json> ... : the real viewer's scene from a photograph's solved camera.
// --sky lights it like the photograph: a daylight dome and a sun at the given bearing (degrees from the nose, toward the car's right) and height.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { chromium } = require('playwright');   // playwright ships as CommonJS here
(async () => {
  let [out, paint, ...specs] = process.argv.slice(2); let sky = null;
  specs = specs.filter((s) => { if (s.startsWith('--sky=')) { sky = s.slice(6).split(',').map(Number); return false; } return true; });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const spec of specs) {
    const [name, camf] = spec.split(':'); const c = JSON.parse(fs.readFileSync(camf, 'utf8'));
    const W = 1600, H = Math.round((W * c.H) / c.W);
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    p.on('pageerror', (e) => console.log('[pageerror]', e.message));
    p.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
    await p.goto(`http://localhost:8123/_s/view.html?paint=${paint}`);
    await p.waitForFunction('(window.__ready && window.dbg) || window.__fail', null, { timeout: 240000 });
    const fail = await p.evaluate(() => window.__fail || null); if (fail) { console.log('FAIL', fail); await p.close(); continue; }
    await p.evaluate(({ c, W, H, sky }) => {
      const d = window.dbg, T = d.THREE, cam = d.camera; d.controls.enabled = false; d.controls.update = () => false;
      if (sky) {
        const s = new T.Scene();
        const dome = new T.Mesh(new T.SphereGeometry(40, 48, 24), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
        const pos = dome.geometry.attributes.position, col = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / 40; let r, g, bl; if (t < 0) { r = 0.16; g = 0.15; bl = 0.14; } else { const k = Math.pow(1 - t, 3); r = 0.16 + 0.34 * k; g = 0.2 + 0.32 * k; bl = 0.3 + 0.26 * k; } col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = bl; }
        dome.geometry.setAttribute('color', new T.BufferAttribute(col, 3)); s.add(dome);
        const pm = new T.PMREMGenerator(d.renderer); d.scene.environment = pm.fromScene(s, 0.02).texture;
        const az = (sky[0] * Math.PI) / 180, el = (sky[1] * Math.PI) / 180;
        const sun = new T.DirectionalLight(0xfff4e6, 3.4); sun.position.set(-Math.cos(az) * Math.cos(el) * 20, Math.sin(el) * 20, -Math.sin(az) * Math.cos(el) * 20); d.scene.add(sun);
        d.scene.background = new T.Color(0.62, 0.6, 0.57); d.renderer.toneMappingExposure = 0.7;
      }
      const cz = Math.cos(c.yaw), sz = Math.sin(c.yaw);
      const f = new T.Vector3(sz, -cz, 0), u0 = new T.Vector3(0, 0, 1);
      const r = new T.Vector3().crossVectors(f, u0).normalize();
      const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
      const f2 = f.clone().multiplyScalar(cp).addScaledVector(u0, -sp), u2 = new T.Vector3().crossVectors(r, f2);
      const cr = Math.cos(c.roll), sr = Math.sin(c.roll), u3 = r.clone().multiplyScalar(-sr).addScaledVector(u2, cr);
      const conv = (v) => new T.Vector3(v.x, v.z, -v.y);
      cam.fov = (2 * Math.atan(c.H / (2 * c.f)) * 180) / Math.PI; cam.aspect = W / H; cam.near = 0.3; cam.far = 200; cam.updateProjectionMatrix();
      cam.position.set(c.cx / 1000 + d.car.position.x, c.cz / 1000, -c.cy / 1000);
      cam.up.copy(conv(u3)); cam.lookAt(cam.position.clone().add(conv(f2)));
      d.renderer.render(d.scene, cam);
    }, { c, W, H, sky });
    await p.waitForTimeout(300);
    await p.evaluate(() => { const d = window.dbg; d.renderer.render(d.scene, d.camera); });
    await p.screenshot({ path: `${out}_${name}.png` }); await p.close();
  }
  await b.close();
})();
