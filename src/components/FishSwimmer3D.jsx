import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { SWIMMERS_3D, SPAWN_CONFIG_3D } from "../config/swimmers3dConfig.js";
import createDriftBehavior from "../behaviors/drift.js";
import createCrossBehavior from "../behaviors/cross.js";
import { cloneFish, enableSwim } from "../lib/fishSwim.js";
import { createSchool } from "../lib/fishSchool.js";
import "../styles/FishSwimmer3D.css";
import { useLowEffects } from "../utils/lowEffects.js";

const BEHAVIORS = { drift: createDriftBehavior, cross: createCrossBehavior };
const RANDOM_SCHOOL_EVENT = "fish-swimmer-3d:spawn-random-school";
const randomBetween = ({ min, max }) => min + Math.random() * (max - min);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function requestRandomFishSchool() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(RANDOM_SCHOOL_EVENT));
  }
}

function getDevOverride() {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return null;
  const type = new URLSearchParams(window.location.search).get("fish");
  return SWIMMERS_3D.find((config) => config.type === type) ?? null;
}

const cloneScene = (source) => {
  const clone = source.clone(true);
  clone.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry = object.geometry.clone();
    if (Array.isArray(object.material)) {
      object.material = object.material.map((material) => material.clone());
    } else {
      object.material = object.material.clone();
    }
  });
  return clone;
};

const disposeScene = (scene) => {
  scene.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    if (Array.isArray(object.material)) {
      object.material.forEach((material) => material.dispose());
    } else {
      object.material.dispose();
    }
  });
};

function CameraSetup({ fov }) {
  const { camera, size } = useThree();

  useEffect(() => {
    camera.fov = fov;
    camera.aspect = size.width / size.height;
    camera.position.z = (size.height / 2) / Math.tan((fov * Math.PI) / 360);
    camera.updateProjectionMatrix();
  }, [camera, fov, size.width, size.height]);

  return null;
}

function FishInstance({ entry, viewport, onFinished }) {
  const group = useRef();
  const elapsed = useRef(0);
  const gltf = useGLTF(entry.model);
  const { scene, swim } = useMemo(() => {
    if (!entry.swim) return { scene: cloneScene(gltf.scene), swim: null };
    const fish = cloneFish(gltf.scene);
    fish.traverse((object) => {
      if (object.isMesh) object.userData.__swimOwned = true;
    });
    return { scene: fish, swim: enableSwim(fish, entry.swim) };
  }, [entry.swim, gltf.scene]);
  const behavior = useMemo(() => {
    const factory = BEHAVIORS[entry.behavior];
    return factory ? factory(entry) : createDriftBehavior(entry);
  }, [entry]);
  const { actions, mixer } = useAnimations(gltf.animations, group);
  const scale = swim ? entry.size / swim.length : entry.size / 2;

  useEffect(() => {
    const action = Object.values(actions)[0];
    if (!action) return undefined;
    action.reset().play();
    action.setEffectiveTimeScale(entry.animationSpeed ?? 1);
    mixer.setTime(Math.random() * (action.getClip().duration || 0));
    return () => mixer.stopAllAction();
  }, [actions, entry.animationSpeed, mixer]);

  useEffect(() => () => {
    if (swim) swim.dispose();
    else disposeScene(scene);
  }, [scene, swim]);

  useFrame((_state, delta) => {
    swim?.update(delta);
    elapsed.current += delta;
    const motion = behavior.update(elapsed.current, delta, viewport);
    group.current.position.set(motion.position.x, motion.position.y, motion.position.z);
    const yaw = entry.forward === "x" && entry.facing === "travel"
      ? (motion.rotation.y < 0 ? Math.PI : 0)
      : motion.rotation.y;
    group.current.rotation.set(motion.rotation.x, yaw, motion.rotation.z);
    const introScale = entry.persistent ? Math.min(1, elapsed.current / 0.8) : 1;
    group.current.scale.setScalar(scale * introScale);
    if (motion.finished) onFinished();
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}

function SchoolSwimmer({ entry, viewport, spawnInView = false, onDone }) {
  const config = entry.school;
  const gltfs = useGLTF(config.species.map((species) => species.model));
  const finished = useRef(false);
  const onDoneRef = useRef(onDone);
  const [schoolSetup, setSchoolSetup] = useState(null);
  const [schoolError, setSchoolError] = useState(null);
  onDoneRef.current = onDone;

  const schoolOptions = useMemo(() => {
    const widthScale = viewport.width / 1280;
    const countScale = Math.min(1, widthScale);
    const { species, count, pxPerMeter, speed = 140, mode = "cross", cross, stay, ...tuning } = config;
    const countValue = Math.max(1, Math.round(randomBetween(count) * countScale));
    const pxPerMeterScale = clamp(widthScale, 0.6, 1.2);
    let spawn;
    let movement;
    let direction = 1;

    if (mode === "stay") {
      const area = stay.area;
      const xMin = area.x.min * viewport.width - viewport.width / 2;
      const xMax = area.x.max * viewport.width - viewport.width / 2;
      const yMax = viewport.height / 2 - area.y.min * viewport.height;
      const yMin = viewport.height / 2 - area.y.max * viewport.height;
      const center = [(xMin + xMax) / 2, (yMin + yMax) / 2, 0];
      const half = [(xMax - xMin) / 2, (yMax - yMin) / 2, 100];

      spawn = {
        center,
        size: [half[0] * 0.6, half[1] * 0.6, 60],
        heading: [1, 0.3, 0],
      };
      movement = { bounds: { center, half } };
    } else {
      direction = Math.random() < 0.5 ? 1 : -1;
      const y = spawnInView
        ? viewport.height / 2 - Math.min(220, viewport.height * 0.35)
        : viewport.height / 2 - (randomBetween(cross.top) / 100) * viewport.height;
      spawn = {
        center: [
          spawnInView ? -direction * viewport.width * 0.15 : direction * -(viewport.width / 2 + 300),
          y,
          0,
        ],
        size: spawnInView ? [160, 100, 40] : [260, 140, 60],
        heading: [direction, 0, 0],
      };
      movement = {
        migrate: {
          direction: [direction, 0, 0],
          lead: 700,
          wobble: {
            amplitude: viewport.height * cross.wobble,
            frequency: 0.08,
          },
        },
      };
    }

    return {
      options: {
        ...tuning,
        species: species.map((spec, index) => ({ scene: gltfs[index].scene, weight: spec.weight })),
        count: countValue,
        pxPerMeter: pxPerMeter * pxPerMeterScale,
        speed,
        spawn,
        ...movement,
      },
      countValue,
      direction,
      mode,
      speed,
    };
  }, [config, gltfs, spawnInView, viewport.height, viewport.width]);

  useEffect(() => {
    let instance;
    try {
      instance = createSchool(schoolOptions.options);
    } catch (error) {
      setSchoolError(error);
      return undefined;
    }
    setSchoolError(null);
    setSchoolSetup({ ...schoolOptions, instance });
    if (process.env.NODE_ENV === "development") {
      console.info(`[FishSwimmer3D] created ${entry.type} school (${schoolOptions.countValue})`);
    }
    return () => instance.dispose();
  }, [entry.type, schoolOptions]);
  if (schoolError) throw schoolError;
  const { instance: school, direction, mode, speed } = schoolSetup || {};

  const finish = useCallback((reason) => {
    if (finished.current) return;
    finished.current = true;
    if (process.env.NODE_ENV === "development") {
      console.info(`[FishSwimmer3D] ${entry.type} removed: ${reason}`);
    }
    onDoneRef.current();
  }, [entry.type]);

  useEffect(() => {
    finished.current = false;
    if (!school || mode === "stay") return undefined;
    const timeout = ((viewport.width + 1200) / speed) * 2 * 1000;
    const timer = setTimeout(() => {
      finish("safety timer");
    }, timeout);
    return () => clearTimeout(timer);
  }, [finish, mode, school, speed, viewport.width]);

  useFrame((_state, delta) => {
    if (!school) return;
    school.update(delta);
    if (
      mode !== "stay" &&
      !finished.current &&
      school.center.x * direction > viewport.width / 2 + 500
    ) {
      finish("exited screen");
    }
  });

  return school ? <primitive object={school.group} /> : null;
}

function Scene({ active, onFinished }) {
  const { size } = useThree();
  const viewport = useMemo(
    () => ({ width: size.width, height: size.height }),
    [size.width, size.height],
  );

  return (
    <>
      <CameraSetup fov={35} />
      <hemisphereLight args={[0xffffff, 0xb8d4e8, 1.9]} />
      <directionalLight position={[-2, 3, 4]} intensity={1.6} />
      {active.map((entry) => (
        entry.config.behavior === "school" ? (
          <FishErrorBoundary
            key={entry.key}
            onError={() => onFinished(entry.key)}
          >
            <SchoolSwimmer
              entry={entry.config}
              viewport={viewport}
              spawnInView={entry.spawnInView}
              onDone={() => onFinished(entry.key)}
            />
          </FishErrorBoundary>
        ) : (
          <FishInstance
            key={entry.key}
            entry={entry.config}
            viewport={viewport}
            onFinished={() => onFinished(entry.key)}
          />
        )
      ))}
    </>
  );
}

class FishErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("[FishSwimmer3D] crashed:", error);
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  return reduced;
}

export default function FishSwimmer3D() {
  const reducedMotion = useReducedMotion();
  const lowEffects = useLowEffects();
  const [webglAvailable, setWebglAvailable] = useState(false);
  const devOverride = useMemo(getDevOverride, []);
  const [active, setActive] = useState(() =>
    [
      ...SWIMMERS_3D
      .filter((config) => config.persistent)
      .map((config) => ({ key: `${config.type}-persistent`, config })),
      ...(devOverride && !devOverride.persistent
        ? [{ key: `${devOverride.type}-dev-${Date.now()}`, config: devOverride }]
        : []),
    ],
  );
  const activeRef = useRef(active);

  useEffect(() => setWebglAvailable(supportsWebGL()), []);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (reducedMotion || lowEffects) return undefined;
    const spawnRandomSchool = () => {
      const schoolConfigs = SWIMMERS_3D.filter(
        (config) => config.behavior === "school" && !config.persistent,
      );
      if (schoolConfigs.length === 0) return;
      const config = schoolConfigs[Math.floor(Math.random() * schoolConfigs.length)];
      if (process.env.NODE_ENV === "development") {
        console.info(`[FishSwimmer3D] banner requested ${config.type}`);
      }
      const key = `${config.type}-${Date.now()}-${Math.random()}`;
      setActive((previous) => [...previous, { key, config, spawnInView: true }]);
    };

    window.addEventListener(RANDOM_SCHOOL_EVENT, spawnRandomSchool);
    return () => window.removeEventListener(RANDOM_SCHOOL_EVENT, spawnRandomSchool);
  }, [reducedMotion, lowEffects]);

  useEffect(() => {
    if (reducedMotion || lowEffects || devOverride) return undefined;
    let checkTimer;
    let cancelled = false;
    const spawned = () => activeRef.current.filter((entry) => !entry.config.persistent);

    const spawnCheck = () => {
      if (cancelled) return;
      const current = spawned();
      const available = SWIMMERS_3D.filter((config) =>
        !config.persistent &&
        (config.behavior !== "school" || !current.some((entry) => entry.config.type === config.type)),
      );
      const chance = Math.pow(SPAWN_CONFIG_3D.decay, current.length);

      if (available.length > 0 && Math.random() < chance) {
        const totalWeight = available.reduce((total, config) => total + (config.spawnWeight ?? 1), 0);
        let selection = Math.random() * totalWeight;
        const config = available.find((candidate) => {
          selection -= candidate.spawnWeight ?? 1;
          return selection < 0;
        }) ?? available[available.length - 1];
        const key = `${config.type}-${Date.now()}`;
        setActive((previous) => [...previous, { key, config }]);
      }

      checkTimer = setTimeout(spawnCheck, randomBetween(SPAWN_CONFIG_3D.checkDelay));
    };

    checkTimer = setTimeout(spawnCheck, SPAWN_CONFIG_3D.firstCheckDelay);
    return () => {
      cancelled = true;
      clearTimeout(checkTimer);
    };
  }, [devOverride, reducedMotion, lowEffects]);

  const handleFinished = (key) => {
    setActive((previous) => previous.filter((entry) => entry.key !== key));
  };

  if (reducedMotion || lowEffects || !webglAvailable || active.length === 0) return null;

  return (
    <FishErrorBoundary>
      <div className="fish-swimmer-3d" aria-hidden="true">
        <Canvas
          flat
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
          camera={{ fov: 35, near: 0.1, far: 5000, position: [0, 0, 1000] }}
        >
          <Suspense fallback={null}>
            <Scene
              active={active}
              onFinished={handleFinished}
            />
          </Suspense>
        </Canvas>
      </div>
    </FishErrorBoundary>
  );
}

SWIMMERS_3D.forEach((config) => {
  if (config.model) useGLTF.preload(config.model);
  if (config.school) useGLTF.preload(config.school.species.map((species) => species.model));
});
