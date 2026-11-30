"use client";

import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const TAU = Math.PI * 2;
const TILT = 1.0; // the whole scene is viewed from slightly above
const CT = Math.cos(TILT);
const ST = Math.sin(TILT);
const D = THREE.MathUtils.damp;

const PALETTE = ["#ef8aa3", "#f4b95a", "#f6efe6", "#a98bd6"]; // rose, amber, cream, lilac
const PRODUCT_COUNT = 50; // matches "50+ Products"
const STAR_COUNT = 10000; // matches "10K Creators"

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ galaxy */
function makeGalaxy() {
  const rnd = mulberry32(7);
  const pos = new Float32Array(STAR_COUNT * 3);
  const col = new Float32Array(STAR_COUNT * 3);
  const inner = new THREE.Color("#f6dfb4");
  const mid = new THREE.Color("#ef8aa3");
  const outer = new THREE.Color("#8f6fc9");
  const c = new THREE.Color();
  for (let i = 0; i < STAR_COUNT; i++) {
    const radius = Math.pow(rnd(), 1.6) * 7.5 + 0.3;
    const a = ((i % 3) / 3) * TAU + radius * 0.75;
    const o = () => Math.pow(rnd(), 3) * (rnd() < 0.5 ? 1 : -1) * 0.22 * radius;
    pos[i * 3] = Math.cos(a) * radius + o();
    pos[i * 3 + 1] = o() * 0.5;
    pos[i * 3 + 2] = Math.sin(a) * radius + o();
    const t = radius / 7.8;
    c.copy(inner).lerp(mid, Math.min(1, t * 1.6)).lerp(outer, Math.max(0, (t - 0.55) * 1.8));
    col.set([c.r, c.g, c.b], i * 3);
  }
  return { pos, col };
}

function makeSprite() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const g = cv.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

function Galaxy({ focus, rm }) {
  const pts = useRef();
  const mat = useRef();
  const k = useRef(0);
  const { pos, col } = useMemo(() => makeGalaxy(), []);
  const sprite = useMemo(() => makeSprite(), []);

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05);
    k.current = D(k.current, focus.current === "creators" ? 1 : 0, 4, dt);
    if (!rm) pts.current.rotation.y += dt * 0.05 * (1 + 4 * k.current);
    mat.current.size = 0.05 + 0.035 * k.current;
    mat.current.opacity = 0.8 + 0.2 * k.current;
  });

  return (
    <points ref={pts} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={mat}
        map={sprite}
        size={0.05}
        sizeAttenuation
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------- swarm */
const KINDS = 3; // rings, rounded cubes, capsules

function Swarm({ focus, pointer, rigRef, rm }) {
  const m0 = useRef(), m1 = useRef(), m2 = useRef();
  const meshes = [m0, m1, m2];
  const mats = useRef([]);
  const state = useRef({
    t: 0,
    intro: 0,
    k: 0,
    ox: new Float32Array(PRODUCT_COUNT),
    oy: new Float32Array(PRODUCT_COUNT),
  });
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const box = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 4, 0.18), []);

  const { items, counts } = useMemo(() => {
    const rnd = mulberry32(21);
    const counts = [0, 0, 0];
    const items = Array.from({ length: PRODUCT_COUNT }, (_, n) => {
      const kind = n % KINDS;
      return {
        kind,
        idx: counts[kind]++,
        r: 2.0 + rnd() * 2.6,
        th: rnd() * TAU,
        spd: 0.07 + rnd() * 0.16,
        y: (rnd() - 0.5) * 1.5,
        phase: rnd() * TAU,
        spin: 0.2 + rnd() * 0.6,
        size: 0.55 + rnd() * 0.5,
        color: new THREE.Color(PALETTE[Math.floor(rnd() * PALETTE.length)]),
      };
    });
    return { items, counts };
  }, []);

  useLayoutEffect(() => {
    items.forEach((it) => meshes[it.kind].current.setColorAt(it.idx, it.color));
    meshes.forEach((m) => (m.current.instanceColor.needsUpdate = true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  useFrame((frame, dt) => {
    dt = Math.min(dt, 0.05);
    const s = state.current;
    s.t += rm ? 0 : dt;
    s.intro = rm ? 1 : Math.min(1, s.intro + dt / 2.2);
    const intro = 1 - Math.pow(1 - s.intro, 3); // the one entrance moment
    s.k = D(s.k, focus.current === "products" ? 1 : 0, 5, dt);

    const rig = rigRef.current;
    const sc = rig.scale.x || 1;
    const { viewport } = frame;
    const px = (pointer.current.x * viewport.width) / 2;
    const py = (pointer.current.y * viewport.height) / 2;
    const lpx = (px - rig.position.x) / sc;
    const lpy = (py - rig.position.y) / sc;
    const REACH = 1.7;

    for (let n = 0; n < items.length; n++) {
      const it = items[n];
      const th = it.th + s.t * it.spd;
      const r = it.r * (0.25 + 0.75 * intro);
      const lx = Math.cos(th) * r;
      const lz = Math.sin(th) * r;
      const ly = it.y + Math.sin(s.t * 0.8 + it.phase) * 0.12;
      const x = lx;
      const y = ly * CT - lz * ST;
      const z = ly * ST + lz * CT;

      let tx = 0, ty = 0;
      if (!rm && pointer.current.active) {
        const dx = x - lpx, dy = y - lpy;
        const d = Math.hypot(dx, dy) + 1e-4;
        if (d < REACH) {
          const f = 1 - d / REACH;
          tx = (dx / d) * f * 1.3;
          ty = (dy / d) * f * 1.3;
        }
      }
      s.ox[n] = D(s.ox[n], tx, 6, dt);
      s.oy[n] = D(s.oy[n], ty, 6, dt);

      dummy.position.set(x + s.ox[n], y + s.oy[n], z);
      dummy.rotation.set(s.t * it.spin + it.phase, s.t * it.spin * 0.7, 0);
      dummy.scale.setScalar(it.size * (0.2 + 0.8 * intro) * (1 + 0.3 * s.k));
      dummy.updateMatrix();
      meshes[it.kind].current.setMatrixAt(it.idx, dummy.matrix);
    }
    meshes.forEach((m) => (m.current.instanceMatrix.needsUpdate = true));
    mats.current.forEach((m) => m && (m.emissiveIntensity = 0.55 * s.k));
  });

  const common = {
    color: "#ffffff",
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 1,
    clearcoatRoughness: 0.2,
    emissive: "#ff9db5",
    emissiveIntensity: 0,
  };

  return (
    <>
      <instancedMesh ref={m0} args={[undefined, undefined, counts[0]]} frustumCulled={false}>
        <torusGeometry args={[0.5, 0.17, 24, 48]} />
        <meshPhysicalMaterial ref={(m) => (mats.current[0] = m)} {...common} />
      </instancedMesh>
      <instancedMesh ref={m1} args={[undefined, undefined, counts[1]]} frustumCulled={false}>
        <primitive object={box} attach="geometry" />
        <meshPhysicalMaterial ref={(m) => (mats.current[1] = m)} {...common} />
      </instancedMesh>
      <instancedMesh ref={m2} args={[undefined, undefined, counts[2]]} frustumCulled={false}>
        <capsuleGeometry args={[0.28, 0.6, 8, 24]} />
        <meshPhysicalMaterial ref={(m) => (mats.current[2] = m)} {...common} />
      </instancedMesh>
    </>
  );
}

/* --------------------------------------------------------------------- rig */
function PointerTracker({ pointer }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      pointer.current.x = THREE.MathUtils.clamp(x, -1.2, 1.2);
      pointer.current.y = THREE.MathUtils.clamp(y, -1.2, 1.2);
      pointer.current.active = Math.abs(x) <= 1 && Math.abs(y) <= 1;
    };
    const leave = () => (pointer.current.active = false);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
    };
  }, [gl, pointer]);
  return null;
}

const AMBER = new THREE.Color("#ffb347");
const WARM = new THREE.Color("#fff1e0");

function Rig({ focus, pointer, rm }) {
  const rig = useRef();
  const key = useRef();
  const { viewport, size } = useThree();

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05);
    const g = rig.current;
    const wide = size.width >= 1024;
    const fit = THREE.MathUtils.clamp(viewport.width / 9.5, 0.42, 1);
    const tx = wide ? viewport.width * 0.2 : 0;
    const ty = wide ? 0 : viewport.height * 0.14;

    g.position.x = D(g.position.x, tx, 4, dt);
    g.position.y = D(g.position.y, ty, 4, dt);
    g.scale.setScalar(D(g.scale.x, fit, 4, dt));

    const px = rm ? 0 : pointer.current.active ? pointer.current.x : 0;
    const py = rm ? 0 : pointer.current.active ? pointer.current.y : 0;
    g.rotation.y = D(g.rotation.y, px * 0.18, 3, dt);
    g.rotation.x = D(g.rotation.x, -py * 0.1, 3, dt);

    // "Rating" warms the key light
    const warm = focus.current === "digital" ? 1 : 0;
    key.current.color.lerp(warm ? AMBER : WARM, 1 - Math.pow(0.001, dt));
    key.current.intensity = D(key.current.intensity, warm ? 2.8 : 1.2, 4, dt);
  });

  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight ref={key} position={[3, 5, 6]} intensity={1.2} color="#fff1e0" />
      <group ref={rig}>
        <group rotation={[TILT, 0, 0]}>
          <Galaxy focus={focus} rm={rm} />
        </group>
        <Swarm focus={focus} pointer={pointer} rigRef={rig} rm={rm} />
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ export */
// If WebGL is unavailable (or the scene throws) the hero still looks fine without it.
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    console.warn("3D hero disabled:", err?.message);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function StoreHeaderScene(props) {
  return (
    <SceneBoundary>
      <Scene {...props} />
    </SceneBoundary>
  );
}

function Scene({ focus }) {
  const wrap = useRef(null);
  const pointer = useRef({ x: 0, y: 0, active: false });
  const [visible, setVisible] = useState(true);
  const [rm, setRm] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  // Stop rendering while the header is scrolled out of view
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = (e) => setRm(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  return (
    <div ref={wrap} className="h-full w-full">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0, 9], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <PointerTracker pointer={pointer} />
        <Rig focus={focus} pointer={pointer} rm={rm} />
        {/* Built from light panels, so nothing is downloaded from a CDN */}
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={4} color="#ffe2c0" position={[-5, 3, -2]} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={3} color="#ff9db5" position={[5, -2, 3]} scale={[6, 3, 1]} />
          <Lightformer form="ring" intensity={2} color="#ffffff" position={[0, 5, 5]} scale={4} />
        </Environment>
      </Canvas>
    </div>
  );
}