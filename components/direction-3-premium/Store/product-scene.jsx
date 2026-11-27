"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, useGLTF, useProgress } from "@react-three/drei";
import { upgradeShoeMaterials } from "./three/shoe-materials";
import * as THREE from "three";

export const DEFAULT_MODEL = "/model/shoe.glb";
useGLTF.preload(DEFAULT_MODEL);

const TAU = Math.PI * 2;

/**
 * Scroll choreography. `p` is the scroll progress (0 -> 1), one keyframe per chapter.
 * ry = spin, rx = pitch, x = horizontal position as a fraction of the viewport width,
 * y = lift, s = scale. Edit these numbers to change how the shoe moves.
 */
const KEYS = [
  { ry: 3.74, rx: 0.1, x: 0.2, y: 0, s: 1.0 }, // 3/4 view, shoe on the right
  { ry: 3.74 + Math.PI, rx: 0.05, x: -0.2, y: 0.05, s: 1.12 }, // heel view, shoe on the left
  { ry: 3.74 + TAU, rx: 0.55, x: 0.2, y: 0, s: 1.1 }, // tipped toward camera to show the top
  { ry: 5.68 + TAU, rx: 0.12, x: 0, y: 0.25, s: 1.0 }, // final hero pose, centred
];

function sample(progress) {
  const n = KEYS.length - 1;
  const f = Math.min(Math.max(progress, 0), 1) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const t = f - i;
  const e = t * t * (3 - 2 * t); // smoothstep: eases to a stop on each chapter
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const L = THREE.MathUtils.lerp;
  const bump = Math.sin(Math.PI * t); // peaks mid-transition for lift, lean and zoom
  return {
    ry: L(a.ry, b.ry, e),
    rx: L(a.rx, b.rx, e),
    x: L(a.x, b.x, e),
    y: L(a.y, b.y, e) + bump * 0.2,
    s: L(a.s, b.s, e) + bump * 0.08,
    rz: bump * 0.2 * (i % 2 ? -1 : 1),
  };
}

function ShoeRig({ progress, color, modelUrl, tintMaterial, reduceMotion }) {
  const group = useRef();
  const shadow = useRef();
  const { scene } = useGLTF(modelUrl);
  const { viewport, size } = useThree();

  const model = useMemo(() => {
    const c = scene.clone(true);
    upgradeShoeMaterials(c);
    return c;
  }, [scene]);
  const target = useMemo(() => new THREE.Color(color), [color]);
  const tintMats = useMemo(() => {
    const set = new Set();
    model.traverse((o) => {
      if (o.isMesh && o.material?.name?.includes(tintMaterial)) set.add(o.material);
    });
    return [...set];
  }, [model, tintMaterial]);

  const cur = useRef({ ...KEYS[0], rz: 0 });
  const prevP = useRef(0);
  const vel = useRef(0);
  const D = THREE.MathUtils.damp;

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const p = progress.current;
    const t = sample(p);
    const wide = size.width >= 1024;
    const fit = Math.min(1, viewport.width / 3.8); // keeps the shoe inside narrow screens

    // Scroll speed makes the shoe lean into the movement
    vel.current = D(vel.current, (p - prevP.current) / Math.max(dt, 0.001), 8, dt);
    prevP.current = p;
    const lean = THREE.MathUtils.clamp(vel.current * 0.5, -0.4, 0.4);

    const c = cur.current;
    const k = 5;
    c.ry = D(c.ry, t.ry, k, dt);
    c.rx = D(c.rx, t.rx, k, dt);
    c.rz = D(c.rz, t.rz, k, dt);
    c.x = D(c.x, wide ? t.x * viewport.width : 0, k, dt);
    c.y = D(c.y, t.y + (wide ? 0 : viewport.height * 0.17), k, dt);
    c.s = D(c.s, t.s * fit, k, dt);

    const time = state.clock.elapsedTime;
    const bob = reduceMotion ? 0 : Math.sin(time * 1.2) * 0.04;
    const sway = reduceMotion ? 0 : Math.sin(time * 0.7) * 0.05;

    g.rotation.order = "YXZ";
    g.rotation.set(c.rx + lean * 0.4, c.ry + sway, c.rz + lean);
    g.position.set(c.x, c.y + bob, 0);
    g.scale.setScalar(c.s);

    if (shadow.current) shadow.current.position.x = c.x;

    const amt = 1 - Math.pow(0.001, dt);
    tintMats.forEach((m) => m.color.lerp(target, amt));
  });

  return (
    <>
      <group ref={group}>
        <primitive object={model} />
      </group>
      <group ref={shadow}>
        <ContactShadows position={[0, -1.15, 0]} opacity={0.5} scale={6} blur={1.2} far={2.5} />
        <ContactShadows position={[0, -1.15, 0]} opacity={0.25} scale={11} blur={3.2} far={4} />
      </group>
    </>
  );
}

// Plain DOM loader (outside the canvas) instead of drei's <Html> in the fallback
function Loader() {
  const { active, progress } = useProgress();
  return (
    <div
      aria-hidden={!active}
      className={`pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground transition-opacity duration-300 ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      Loading {Math.round(progress)}%
    </div>
  );
}

export default function ProductScene({
  progress,
  color = "#b4572f",
  modelUrl = DEFAULT_MODEL,
  tintMaterial = "body",
  reduceMotion = false,
}) {
  return (
    <div className="relative h-full w-full">
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.5, 7], fov: 35 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 3]} intensity={1.4} />
      <Suspense fallback={null}>
        <ShoeRig
          progress={progress}
          color={color}
          modelUrl={modelUrl}
          tintMaterial={tintMaterial}
          reduceMotion={reduceMotion}
        />
        {/* Product-photo lighting built from softboxes (no files to download) */}
        <Environment resolution={512} frames={1}>
          <Lightformer form="rect" intensity={5} color="#fff4e6" position={[-4, 4, 4]} scale={[7, 4, 1]} />
          <Lightformer form="rect" intensity={2.5} color="#dfe8ff" position={[5, 2, -3]} scale={[5, 4, 1]} />
          <Lightformer form="rect" intensity={2} color="#ffe2c0" position={[0, -3, 3]} scale={[8, 2, 1]} />
          <Lightformer form="ring" intensity={1.5} color="#ffffff" position={[0, 6, 2]} scale={4} />
        </Environment>
      </Suspense>
    </Canvas>
    <Loader />
    </div>
  );
}