// fishSwim.js - procedural swimming for the Fish Kit GLBs (CC0 models by @nachat_dayo).
//
// The GLBs have NO skeleton and NO keyframes. Each file carries:
//   - vertex attribute `_fin`   = (part, finWeight, 0)   part 0 body, 1/2 median fins, 4 pectoral, 6 head detail
//   - vertex attribute `_pivot` = fin pivot (glTF axes)
//   - node extras `userData.fish` = { length, snout, wavelength, frequency, amplitude, env:[e0,e1,e2], ... }
// This module bends the body with a travelling sine wave in the vertex shader and flaps the pectoral fins.
// One shader patch per material, one tiny controller per fish. Cost is a few ALU ops per vertex.
//
// Axes (glTF, Y-up): nose points to +X, up is +Y, a real fish bends sideways along Z.
// Seen from the side that sideways bend points at the camera and is almost invisible, so `bend` lets you rotate the
// bend direction towards the screen plane: 0 = realistic sideways beat, 90 = bend up/down (readable in profile).
//
// Usage:
//   const gltf = await loader.loadAsync(url);
//   const fish = gltf.scene;                       // one fish
//   const swim = enableSwim(fish);                 // per-instance material clones + uniforms
//   fish.scale.setScalar(widthPx / swim.length);   // size it (model units are metres)
//   // every frame:
//   swim.update(delta);                            // advance the tail-beat
//
// For several fish of one species use cloneFish(gltf.scene) first so each one has its own mesh/material.

import * as THREE from "three";

const TAU = Math.PI * 2;

const VERTEX_DECLARATIONS = /* glsl */ `
attribute vec3 _fin;
attribute vec3 _pivot;
uniform float uPhase;       // radians, advanced by the controller
uniform vec4  uBody;        // x: body length, y: snout x, z: wavelength (body lengths), w: amplitude
uniform vec3  uEnv;         // amplitude envelope polynomial: e0 (head), e1, e2 (tail)
uniform float uFinStroke;   // pectoral flap size in radians
uniform vec3  uBendAxis;    // direction the body bends in: (0,0,1) = sideways, (0,1,0) = up/down
#ifdef SWIM_INSTANCED
attribute float aSwimPhase; // per-fish tail-beat phase (InstancedBufferAttribute), used by fishSchool.js
#endif
`;

const VERTEX_BEGIN = /* glsl */ `
vec3 transformed = vec3(position);

float swimPhase = uPhase;
#ifdef SWIM_INSTANCED
swimPhase += aSwimPhase;
#endif

// pectoral fins (part 4) flap around their pivot
if (abs(_fin.x - 4.0) < 0.5) {
  float side  = sign(_pivot.z + 0.000001);
  float angle = side * (0.18 + uFinStroke * sin(swimPhase * 0.5 + side * 0.8)) * _fin.y;
  vec3  axis  = normalize(vec3(0.196, 0.981, 0.0));
  vec3  rel   = transformed - _pivot;
  float c = cos(angle), s = sin(angle);
  rel = rel * c + cross(axis, rel) * s + axis * dot(axis, rel) * (1.0 - c);
  transformed = _pivot + rel;
}

// body: sine wave travelling nose -> tail, small at the head, large at the tail
float d    = (uBody.y - transformed.x) / uBody.x;           // 0 at the nose, 1 at the tail
float env  = uEnv.x * 0.2 + uEnv.y * d + uEnv.z * d * d;
transformed += uBendAxis * (-sin(6.28318530718 * d / uBody.z - swimPhase) * env * uBody.x * uBody.w);
`;

/**
 * Patch a (cloned!) material so it runs the swim shader.
 * instanced = true: the phase comes from the `aSwimPhase` instanced attribute (many fish in one InstancedMesh).
 */
export function patchSwimMaterial(material, uniforms, instanced = false) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n" + VERTEX_DECLARATIONS)
      .replace("#include <begin_vertex>", VERTEX_BEGIN);
  };
  if (instanced) material.defines = { ...(material.defines || {}), SWIM_INSTANCED: "" };
  // all swim materials of one kind share one program; the uniforms differ per material
  material.customProgramCacheKey = () => (instanced ? "fish-swim-v2-instanced" : "fish-swim-v2");
  material.needsUpdate = true;
}

export const bendAxis = (deg) => {
  const a = THREE.MathUtils.degToRad(deg);
  return new THREE.Vector3(0, Math.sin(a), Math.cos(a));
};

/** The shader uniforms for one species (from the GLB's userData.fish). */
export function createSwimUniforms(info, { phase = 0, finStroke = 0.12, bend = 70, exaggerate = 2 } = {}) {
  return {
    uPhase: { value: phase },
    uBody: { value: new THREE.Vector4(info.length, info.snout, info.wavelength, info.amplitude * exaggerate) },
    uEnv: { value: new THREE.Vector3(...info.env) },
    uFinStroke: { value: finStroke },
    uBendAxis: { value: bendAxis(bend) },
  };
}

/** Find the species parameters stored in the GLB (node extras). */
export function getFishInfo(root) {
  let info = null;
  root.traverse((o) => {
    if (!info && o.userData && o.userData.fish) info = o.userData.fish;
  });
  if (!info) throw new Error("fishSwim: no userData.fish found - is this one of the Fish Kit GLBs?");
  return info;
}

/** Clone a loaded fish so it has its own meshes and materials (needed for more than one on screen). */
export function cloneFish(root) {
  const copy = root.clone(true);
  copy.traverse((o) => {
    if (o.isMesh) o.material = o.material.clone();
  });
  return copy;
}

/**
 * Make `root` swim. Returns a controller:
 *   update(delta)  advance the animation (seconds)
 *   speed          tail-beat multiplier, 1 = the species' natural cruise frequency
 *   setBend(deg)   0 = sideways (realistic), 90 = up/down (visible from the side)
 *   options: speed, phase, finStroke, bend (deg, default 70), exaggerate (body-wave multiplier, default 2; 1 = true to life)
 *   phase          current phase in radians (writable)
 *   length         body length in model units (use it to scale to pixels)
 *   info           the species parameters
 */
export function enableSwim(root, { speed = 1, phase = Math.random() * TAU, finStroke = 0.12, bend = 70, exaggerate = 2 } = {}) {
  const info = getFishInfo(root);
  const uniforms = createSwimUniforms(info, { phase, finStroke, bend, exaggerate });
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.userData.__swimOwned) {
      o.material = o.material.clone(); // never patch a material another fish is using
      o.userData.__swimOwned = true;
    }
    o.frustumCulled = false; // the shader moves vertices outside the static bounding box
    patchSwimMaterial(o.material, uniforms);
  });
  return {
    info,
    length: info.length,
    speed,
    get phase() {
      return uniforms.uPhase.value;
    },
    set phase(v) {
      uniforms.uPhase.value = v;
    },
    setBend(deg) {
      uniforms.uBendAxis.value.copy(bendAxis(deg));
    },
    update(delta) {
      uniforms.uPhase.value = (uniforms.uPhase.value + delta * TAU * info.frequency * this.speed) % (TAU * 1000);
    },
    dispose() {
      root.traverse((o) => {
        if (o.isMesh) o.material.dispose();
      });
    },
  };
}
