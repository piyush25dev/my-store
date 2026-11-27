import * as THREE from "three";

/**
 * Turns the plain glTF materials in shoe.glb into physically based ones:
 * fabric sheen on the knit and laces, a light clear-coat on the sole and
 * leather overlays, polished metal eyelets. Material names come from the model.
 */
const TWEAKS = {
  body: { roughness: 0.95, sheen: 1, sheenRoughness: 0.5, normalScale: 1.5 }, // knit upper
  tongue: { roughness: 0.92, sheen: 0.8, sheenRoughness: 0.6 },
  laces: { roughness: 0.85, sheen: 0.6, sheenRoughness: 0.5 },
  sole: { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5, normalScale: 0.8 },
  toe: { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5, normalScale: 0.8 },
  outsole: { roughness: 0.9 },
  accent: { roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.35, normalScale: 0.8 },
  lining: { roughness: 1 },
  metal: { metalness: 1, roughness: 0.3 },
  stitch: { roughness: 0.8 },
};

function toPhysical(m) {
  const p = new THREE.MeshPhysicalMaterial({
    name: m.name,
    color: m.color.clone(),
    map: m.map,
    normalMap: m.normalMap,
    roughness: m.roughness,
    metalness: m.metalness,
    side: m.side,
  });
  [p.map, p.normalMap].forEach((t) => t && (t.anisotropy = 8));
  const tw = TWEAKS[m.name] || {};
  for (const [key, val] of Object.entries(tw)) {
    if (key === "normalScale") p.normalScale.setScalar(val);
    else p[key] = val;
  }
  if (tw.sheen) p.sheenColor.set("#ffffff");
  return p;
}

/** Call once on a cloned shoe scene. Each call gets its own material copies. */
export function upgradeShoeMaterials(root) {
  const cache = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!cache.has(o.material)) cache.set(o.material, toPhysical(o.material));
    o.material = cache.get(o.material);
  });
}

export function tintShoe(root, color, materialName = "body") {
  root.traverse((o) => {
    if (o.isMesh && o.material.name === materialName) o.material.color.set(color);
  });
}