import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/*
 * A tournament bracket drawn in 3D: 16 seeds on each side narrowing to a final,
 * with points of light running along the lines the way results flow through rounds.
 * Pauses off-screen, renders a single still frame under reduced motion.
 */

function buildBracket() {
  const segs = []; // [x1,y1,z1,x2,y2,z2]
  const nodes = [];
  const paths = []; // polyline paths for pulses
  const rounds = 5; // 16 -> 8 -> 4 -> 2 -> 1 per side
  const width = 7.2;
  const height = 6.4;
  for (const side of [-1, 1]) {
    let ys = Array.from({ length: 16 }, (_, i) => (i / 15 - 0.5) * height);
    for (let r = 0; r < rounds - 1; r++) {
      const x0 = side * (width - r * (width / (rounds - 0.4)));
      const x1 = side * (width - (r + 1) * (width / (rounds - 0.4)));
      const z = Math.sin(r * 0.9) * 0.35;
      const next = [];
      for (let i = 0; i < ys.length; i += 2) {
        const a = ys[i];
        const b = ys[i + 1];
        const m = (a + b) / 2;
        const xm = (x0 + x1) / 2;
        segs.push([x0, a, z, xm, a, z], [x0, b, z, xm, b, z], [xm, a, z, xm, b, z], [xm, m, z, x1, m, z]);
        nodes.push([x0, a, z], [x0, b, z]);
        paths.push([[x0, a, z], [xm, a, z], [xm, m, z], [x1, m, z]]);
        paths.push([[x0, b, z], [xm, b, z], [xm, m, z], [x1, m, z]]);
        next.push(m);
      }
      ys = next;
    }
  }
  // the final
  segs.push([-width / (rounds - 0.4) * 0.6, 0, 0, width / (rounds - 0.4) * 0.6, 0, 0]);
  nodes.push([0, 0, 0]);
  return { segs, nodes, paths };
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(160,185,255,0.8)');
  grd.addColorStop(1, 'rgba(60,100,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function BracketField({ className = '', intensity = 1 }) {
  const mount = useRef(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      el.dataset.fallback = 'true';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x05070d, 9, 20);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, -1.2, 12.5);

    const group = new THREE.Group();
    group.rotation.set(-0.55, 0, 0.12);
    scene.add(group);

    const { segs, nodes, paths } = buildBracket();

    const linePos = new Float32Array(segs.flat());
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x3d6bff, transparent: true, opacity: 0.38 * intensity, blending: THREE.AdditiveBlending, depthWrite: false });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    const tex = glowTexture();
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nodes.flat()), 3));
    const nodeMat = new THREE.PointsMaterial({ size: 0.16, map: tex, color: 0x8fa9ff, transparent: true, opacity: 0.7 * intensity, depthWrite: false, blending: THREE.AdditiveBlending });
    group.add(new THREE.Points(nodeGeo, nodeMat));

    // dust
    const DUST = 420;
    const dust = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      dust[i * 3] = (Math.random() - 0.5) * 26;
      dust[i * 3 + 1] = (Math.random() - 0.5) * 16;
      dust[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
    const dustMat = new THREE.PointsMaterial({ size: 0.05, map: tex, color: 0x6f93ff, transparent: true, opacity: 0.45 * intensity, depthWrite: false, blending: THREE.AdditiveBlending });
    const dustPts = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPts);

    // pulses running along bracket paths
    const PULSES = 34;
    const pulseState = Array.from({ length: PULSES }, () => ({
      path: paths[Math.floor(Math.random() * paths.length)],
      t: Math.random(),
      speed: 0.12 + Math.random() * 0.16
    }));
    const pulsePos = new Float32Array(PULSES * 3);
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
    const pulseMat = new THREE.PointsMaterial({ size: 0.34, map: tex, color: 0xc8d6ff, transparent: true, opacity: 0.95 * intensity, depthWrite: false, blending: THREE.AdditiveBlending });
    group.add(new THREE.Points(pulseGeo, pulseMat));

    const pointOnPath = (path, t, out, i) => {
      // path lengths
      let total = 0;
      const lens = [];
      for (let k = 0; k < path.length - 1; k++) {
        const a = path[k], b = path[k + 1];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        lens.push(l);
        total += l;
      }
      let d = t * total;
      for (let k = 0; k < lens.length; k++) {
        if (d <= lens[k] || k === lens.length - 1) {
          const f = lens[k] ? Math.min(d / lens[k], 1) : 0;
          const a = path[k], b = path[k + 1];
          out[i] = a[0] + (b[0] - a[0]) * f;
          out[i + 1] = a[1] + (b[1] - a[1]) * f;
          out[i + 2] = a[2] + (b[2] - a[2]) * f;
          return;
        }
        d -= lens[k];
      }
    };

    const updatePulses = dt => {
      pulseState.forEach((p, i) => {
        p.t += p.speed * dt;
        if (p.t >= 1) {
          // continue into the next round if one starts where this ended, else respawn
          const end = p.path[p.path.length - 1];
          const nextPaths = paths.filter(q => Math.abs(q[0][0] - end[0]) < 1e-3 && Math.abs(q[0][1] - end[1]) < 1e-3);
          p.path = nextPaths.length ? nextPaths[Math.floor(Math.random() * nextPaths.length)] : paths[Math.floor(Math.random() * paths.length)];
          p.t = 0;
        }
        pointOnPath(p.path, p.t, pulsePos, i * 3);
      });
      pulseGeo.attributes.position.needsUpdate = true;
    };

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // keep the bracket filling narrow screens
      camera.position.z = w < 700 ? 17 : 12.5;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = e => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduce) start();
    });
    io.observe(el);

    let raf = 0;
    let last = performance.now();
    const frame = now => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      group.rotation.y = pointer.x * 0.12 + Math.sin(now * 0.00012) * 0.06;
      group.rotation.x = -0.55 + pointer.y * 0.06;
      dustPts.rotation.y += dt * 0.01;
      updatePulses(dt);
      renderer.render(scene, camera);
      if (visible) raf = requestAnimationFrame(frame);
      else raf = 0;
    };
    const start = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    if (reduce) {
      updatePulses(0);
      renderer.render(scene, camera);
    } else start();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      [lineGeo, nodeGeo, dustGeo, pulseGeo].forEach(g => g.dispose());
      [lineMat, nodeMat, dustMat, pulseMat].forEach(m => m.dispose());
      tex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [intensity]);

  return <div ref={mount} className={`bracket-field ${className}`} aria-hidden="true" />;
}
