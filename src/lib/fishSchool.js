// fishSchool.js - a boids school of Fish Kit fish (CC0 models by @nachat_dayo), rendered with InstancedMesh.
//
// One InstancedMesh per species (so 3 species = 3 draw calls however many fish), each fish with its own tail-beat
// phase (aSwimPhase, see fishSwim.js). The flock is simulated on the CPU with the three classic boids rules:
//   separation  steer away from fish that are too close
//   alignment   steer towards the average heading of neighbours
//   cohesion    steer towards the average position of neighbours
// plus a goal (a point the school migrates to), a soft bounding box, a little wander noise and depth damping,
// so the school stays mostly in the screen plane. All distances are in "world units"; in the website setup
// 1 unit = 1 CSS pixel at the z = 0 plane.
//
// Usage:
//   const gltfs = await Promise.all(urls.map((u) => loader.loadAsync(u)));
//   const school = createSchool({
//     species: gltfs.map((g, i) => ({ scene: g.scene, weight: weights[i] })),
//     count: 120, pxPerMeter: 140,
//     spawn: { center: [-900, 0, 0], size: [260, 140, 60], heading: [1, 0, 0] },
//     goal: [900, 0, 0],
//   });
//   scene.add(school.group);
//   // every frame:   school.update(delta);
//   // later:         school.goal.set(x, y, 0);   school.dispose();
//   // crossing the screen instead of a fixed goal:  createSchool({ ..., migrate: { direction: [1, 0, 0], lead: 700 } })
//   // and remove it when school.center.x > screenWidth / 2 + margin
//
// Complexity is O(n^2) per frame: fine up to ~500 fish. Beyond that, add a spatial hash grid.

import * as THREE from "three";
import { getFishInfo, createSwimUniforms, patchSwimMaterial } from "./fishSwim.js";

const TAU = Math.PI * 2;

export const SCHOOL_DEFAULTS = {
  count: 120,
  pxPerMeter: 140,        // size of the fish: 1 metre of real fish = this many units
  speed: 140,             // cruise speed, units per second
  speedVariation: 0.25,   // +-25 % per fish
  neighbourRadius: 110,   // how far a fish sees, in units (big fish see at least 2.5 body lengths)
  separation: 1.4,        // personal space, in body lengths
  turnRate: 3.2,          // how sharply fish can change heading (higher = snappier)
  weights: { separation: 2.4, alignment: 1.2, cohesion: 0.9, goal: 0.45, wander: 0.35, bounds: 2.5 },
  depth: 70,              // half thickness of the school along z (units); fish are pulled back to z = 0
  depthDamping: 0.2,      // 0 = flat school in the screen plane, 1 = full 3D
  bounds: null,           // { center:[x,y,z], half:[hx,hy,hz] } soft box, or null for open water
  migrate: null,          // { direction:[1,0,0], lead: 700, wobble:{ amplitude: 120, frequency: 0.3 } }: the school keeps
                          // swimming towards a point `lead` units ahead of its own centre (+ a gentle sideways sway).
                          // This is how a school crosses the screen; the goal point can never be overtaken.
  bend: 70,               // see fishSwim.js
  exaggerate: 2,
  swimSpeed: 1,           // tail-beat multiplier
  seed: 1,
};

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSchool(options) {
  const o = { ...SCHOOL_DEFAULTS, ...options, weights: { ...SCHOOL_DEFAULTS.weights, ...(options.weights || {}) } };
  const rand = mulberry32(o.seed);
  const n = o.count;
  const spawn = { center: [0, 0, 0], size: [300, 150, 60], heading: [1, 0, 0], ...(o.spawn || {}) };
  const goal = new THREE.Vector3(...(o.goal || [0, 0, 0]));
  const hasGoal = !!o.goal || !!o.migrate;
  const centre = new THREE.Vector3(...spawn.center);
  const mig = o.migrate && { dir: new THREE.Vector3(...o.migrate.direction).normalize(), lead: o.migrate.lead ?? 700, amp: o.migrate.wobble?.amplitude ?? 0, freq: o.migrate.wobble?.frequency ?? 0.3 };

  // ---- species: one InstancedMesh each -----------------------------------------------------------------------
  const totalW = o.species.reduce((s, sp) => s + (sp.weight ?? 1), 0);
  const group = new THREE.Group();
  const kinds = o.species.map((sp) => {
    const info = getFishInfo(sp.scene);
    let src = null;
    sp.scene.traverse((m) => { if (!src && m.isMesh) src = m; });
    const geometry = src.geometry.clone();                       // own copy: it gets its own aSwimPhase attribute
    const material = src.material.clone();
    patchSwimMaterial(material, createSwimUniforms(info, { bend: o.bend, exaggerate: o.exaggerate }), true);
    return { info, geometry, material, ids: [], mesh: null, phaseAttr: null, scale: o.pxPerMeter };
  });

  // ---- per-fish state -----------------------------------------------------------------------------------------
  const pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), phase = new Float32Array(n);
  const kind = new Uint8Array(n), slot = new Uint16Array(n);
  const perc2 = new Float32Array(n);
  const lenPx = new Float32Array(n), baseSpeed = new Float32Array(n), seedA = new Float32Array(n), scl = new Float32Array(n);
  const hd = new THREE.Vector3(...spawn.heading).normalize();

  for (let i = 0; i < n; i++) {
    let r = rand() * totalW, k = 0;
    for (; k < o.species.length - 1; k++) { r -= o.species[k].weight ?? 1; if (r <= 0) break; }
    kind[i] = k;
    slot[i] = kinds[k].ids.length;
    kinds[k].ids.push(i);
    const size = 0.85 + rand() * 0.3;                            // individual size variation
    scl[i] = (o.pxPerMeter * size);                              // world units per model unit (model unit = metre)
    lenPx[i] = kinds[k].info.length * scl[i];
    perc2[i] = Math.max(o.neighbourRadius, 2.5 * lenPx[i]) ** 2;   // a 1 m tuna must still see the school
    baseSpeed[i] = o.speed * (1 + (rand() * 2 - 1) * o.speedVariation) * Math.pow(Math.max(lenPx[i] / 50, 0.5), 0.25);
    seedA[i] = rand() * 100;
    phase[i] = rand() * TAU;
    for (let a = 0; a < 3; a++) pos[i * 3 + a] = spawn.center[a] + (rand() - 0.5) * spawn.size[a];
    const jitter = [(rand() - 0.5) * 0.6, (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.2];
    const v = new THREE.Vector3(hd.x + jitter[0], hd.y + jitter[1], hd.z + jitter[2]).normalize().multiplyScalar(baseSpeed[i]);
    vel[i * 3] = v.x; vel[i * 3 + 1] = v.y; vel[i * 3 + 2] = v.z;
  }

  kinds.forEach((kd) => {
    const count = Math.max(kd.ids.length, 1);
    kd.phaseArr = new Float32Array(count);
    kd.phaseAttr = new THREE.InstancedBufferAttribute(kd.phaseArr, 1);
    kd.phaseAttr.setUsage(THREE.DynamicDrawUsage);
    kd.geometry.setAttribute("aSwimPhase", kd.phaseAttr);
    kd.mesh = new THREE.InstancedMesh(kd.geometry, kd.material, count);
    kd.mesh.count = kd.ids.length;
    kd.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    kd.mesh.frustumCulled = false;                               // shader + instancing move vertices outside the bounds
    group.add(kd.mesh);
  });

  // ---- simulation -----------------------------------------------------------------------------------------------
  const m4 = new THREE.Matrix4(), bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const W = o.weights;
  let time = 0;

  function update(dt) {
    dt = Math.min(dt, 1 / 20);
    time += dt;

    if (mig) {                                   // goal = a point ahead of the school, swaying sideways
      const side = Math.sin(time * mig.freq * TAU) * mig.amp;
      goal.set(centre.x + mig.dir.x * mig.lead, centre.y + mig.dir.y * mig.lead + side, centre.z + mig.dir.z * mig.lead);
    }

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const px = pos[i3], py = pos[i3 + 1], pz = pos[i3 + 2];
      const vx = vel[i3], vy = vel[i3 + 1], vz = vel[i3 + 2];
      const sepR = o.separation * lenPx[i];
      let sx = 0, sy = 0, sz = 0, ax = 0, ay = 0, az = 0, cx = 0, cy = 0, cz = 0, nb = 0;

      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const j3 = j * 3;
        const dx = pos[j3] - px, dy = pos[j3 + 1] - py, dz = pos[j3 + 2] - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > perc2[i]) continue;
        nb++;
        const jl = Math.hypot(vel[j3], vel[j3 + 1], vel[j3 + 2]) || 1;
        ax += vel[j3] / jl; ay += vel[j3 + 1] / jl; az += vel[j3 + 2] / jl;
        cx += dx; cy += dy; cz += dz;
        const r = 0.5 * (sepR + o.separation * lenPx[j]);          // pair distance: average of both fish' personal space
        if (d2 < r * r) {
          const d = Math.sqrt(d2) + 1e-3, w = (1 - d / r) / d;
          sx -= dx * w; sy -= dy * w; sz -= dz * w;
        }
      }

      const sp = Math.hypot(vx, vy, vz) || 1;
      const hx = vx / sp, hy = vy / sp, hz = vz / sp;
      let fx = sx * W.separation, fy = sy * W.separation, fz = sz * W.separation;

      if (nb > 0) {
        // alignment: difference between the neighbours' mean heading and mine
        const al = Math.hypot(ax, ay, az) || 1;
        fx += (ax / al - hx) * W.alignment; fy += (ay / al - hy) * W.alignment; fz += (az / al - hz) * W.alignment;
        // cohesion: unit vector towards the neighbours' centre
        const cl = Math.hypot(cx, cy, cz) || 1;
        fx += (cx / cl) * W.cohesion; fy += (cy / cl) * W.cohesion; fz += (cz / cl) * W.cohesion;
      }

      if (hasGoal) {
        const gx = goal.x - px, gy = goal.y - py, gz = goal.z - pz;
        const gl = Math.hypot(gx, gy, gz) || 1;
        fx += (gx / gl) * W.goal; fy += (gy / gl) * W.goal; fz += (gz / gl) * W.goal;
      }

      // wander: smooth, individual, never the same twice
      const t = time * 0.6 + seedA[i];
      fx += Math.sin(t * 1.3) * W.wander; fy += Math.sin(t * 0.9 + 2.1) * W.wander; fz += Math.sin(t * 1.1 + 4.2) * W.wander * 0.3;

      // soft bounding box
      if (o.bounds) {
        const c = o.bounds.center, h = o.bounds.half;
        const mx = h[0] * 0.25, my = h[1] * 0.25;
        const ox = px - c[0], oy = py - c[1];
        if (ox > h[0] - mx) fx -= (ox - (h[0] - mx)) / mx * W.bounds; else if (ox < -h[0] + mx) fx -= (ox + (h[0] - mx)) / mx * W.bounds;
        if (oy > h[1] - my) fy -= (oy - (h[1] - my)) / my * W.bounds; else if (oy < -h[1] + my) fy -= (oy + (h[1] - my)) / my * W.bounds;
      }

      // depth: keep the school thin so it reads as a school from the front
      fz = fz * o.depthDamping - (pz / o.depth) * 1.5;

      // steering only turns the fish: drop the part of the force that points along the heading,
      // otherwise cohesion/goal forces keep accelerating the school beyond its cruise speed
      const along = fx * hx + fy * hy + fz * hz;
      fx -= along * hx; fy -= along * hy; fz -= along * hz;

      // integrate: forces are "unit-direction" strengths, turnRate converts them to acceleration
      const acc = baseSpeed[i] * o.turnRate;
      let nvx = vx + fx * acc * dt, nvy = vy + fy * acc * dt, nvz = vz + fz * acc * dt;
      const nl = Math.hypot(nvx, nvy, nvz) || 1;
      const target = baseSpeed[i] * (nb > 0 ? 1 : 0.85);
      const newLen = nl + (target - nl) * (1 - Math.exp(-dt * 2));
      nvx *= newLen / nl; nvy *= newLen / nl; nvz *= newLen / nl;
      vel[i3] = nvx; vel[i3 + 1] = nvy; vel[i3 + 2] = nvz;
      pos[i3] = px + nvx * dt; pos[i3 + 1] = py + nvy * dt; pos[i3 + 2] = pz + nvz * dt;

      // tail-beat: faster when swimming faster
      const kd = kinds[kind[i]];
      phase[i] = (phase[i] + dt * TAU * kd.info.frequency * o.swimSpeed * (0.6 + 0.5 * newLen / baseSpeed[i])) % (TAU * 1000);
    }

    // write instance matrices: nose (+X of the model) along the velocity, belly down
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, kd = kinds[kind[i]];
      bx.set(vel[i3], vel[i3 + 1], vel[i3 + 2]).normalize();
      bz.crossVectors(bx, UP);
      if (bz.lengthSq() < 1e-4) bz.set(0, 0, 1);
      bz.normalize();
      by.crossVectors(bz, bx);
      m4.makeBasis(bx, by, bz).scale(bz.set(scl[i], scl[i], scl[i]));
      m4.setPosition(pos[i3], pos[i3 + 1], pos[i3 + 2]);
      kd.mesh.setMatrixAt(slot[i], m4);
      kd.phaseArr[slot[i]] = phase[i];
    }
    kinds.forEach((kd) => { kd.mesh.instanceMatrix.needsUpdate = true; kd.phaseAttr.needsUpdate = true; });

    let ax = 0, ay = 0, az = 0;                  // school centre, exposed as school.center
    for (let i = 0; i < n; i++) { ax += pos[i * 3]; ay += pos[i * 3 + 1]; az += pos[i * 3 + 2]; }
    centre.set(ax / n, ay / n, az / n);
  }

  // flock statistics, handy for tuning and tests
  function stats() {
    let cx = 0, cy = 0, cz = 0, hx = 0, hy = 0, hz = 0, nn = 0;
    for (let i = 0; i < n; i++) {
      cx += pos[i * 3]; cy += pos[i * 3 + 1]; cz += pos[i * 3 + 2];
      const l = Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]) || 1;
      hx += vel[i * 3] / l; hy += vel[i * 3 + 1] / l; hz += vel[i * 3 + 2] / l;
      let best = Infinity;
      for (let j = 0; j < n; j++) if (j !== i) best = Math.min(best, Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]));
      nn += best / lenPx[i];
    }
    return {
      center: [cx / n, cy / n, cz / n],
      polarization: Math.hypot(hx, hy, hz) / n,   // 1 = everyone heads the same way
      nearestNeighbourBodyLengths: nn / n,         // ~1-2 = a tight school, >5 = scattered
    };
  }

  return {
    group,
    goal,
    count: n,
    update,
    stats,
    center: centre,                              // THREE.Vector3, updated every update(): use it to know when the school left the screen
    dispose() {
      kinds.forEach((kd) => { kd.geometry.dispose(); kd.material.dispose(); kd.mesh.dispose(); });
      group.clear();
    },
  };
}
