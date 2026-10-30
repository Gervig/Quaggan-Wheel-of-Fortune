# Fish Swimmers

This project has two independent fish systems:

- `FishSwimmer` renders 2D image fish with CSS animations.
- `FishSwimmer3D` renders animated GLB models in one shared Three.js canvas.

Both components are mounted globally in `src/App.js`, and both are
pointer-transparent background layers.

## 2D fish swimmers

### Adding a regular fish

Edit `src/config/swimmersConfig.js` and import the image from
`src/images/`:

```js
import anglerFish from "../images/angler.gif";

export const SWIMMERS = [
  {
    type: "angler",
    src: anglerFish,
    scale: 1,
    duration: { min: 10, max: 20 },
    top: { min: 20, max: 70 },
  },
];
```

Configuration:

| Property | Required | Description |
| --- | --- | --- |
| `type` | Yes | Unique identifier. Only one fish of a type can be active. |
| `src` | Yes, except schools | Imported image asset. |
| `scale` | No | Multiplies `SWIM_CONFIG.baseWidth`, which defaults to 90 px. |
| `duration` | No | Random crossing duration in seconds. Falls back to `SWIM_CONFIG.duration`. |
| `top` | No | Random vertical position in viewport height percentage. Falls back to `SWIM_CONFIG.top`. |
| `school` | No | Turns the entry into a school of independently positioned fish. |

### All regular fish examples

#### Static-size image fish

```js
{
  type: "quaggan",
  src: quagganSwimmer,
  scale: 1,
}
```

#### Fish with custom size and speed

```js
{
  type: "dolphin",
  src: dolphin,
  scale: 2.5,
  duration: { min: 4, max: 5 },
  top: { min: 15, max: 80 },
}
```

#### Animated image fish

GIFs work exactly like static images; the GIF animation is handled by the
browser:

```js
{
  type: "dolphin2",
  src: dolphinSwimmer,
  scale: 2.5,
  duration: { min: 3, max: 5 },
}
```

#### A school of fish

Schools omit the top-level `src` and `scale`. The component creates a random
number of members, random member widths, and random positions inside the
school area:

```js
{
  type: "magikarps",
  duration: { min: 14, max: 20 },
  school: {
    sources: [magikarp, anotherMagikarp],
    count: { min: 6, max: 14 },
    fishWidth: { min: 28, max: 50 },
    spread: { x: 220, y: 110 },
  },
}
```

School properties:

| Property | Description |
| --- | --- |
| `sources` | Image pool. Each school member picks one source. |
| `count` | Inclusive random range for the number of members. |
| `fishWidth` | Inclusive random member width in px. |
| `spread` | School width and height in px. |

### 2D spawn settings

```js
export const SPAWN_CONFIG = {
  firstCheckDelay: 10000,
  checkDelay: { min: 4000, max: 40000 },
  decay: 0.3,
};

export const SWIM_CONFIG = {
  baseWidth: 90,
  duration: { min: 12, max: 20 },
  top: { min: 10, max: 85 },
};
```

At every timer check, the component:

1. Excludes types that are already on screen.
2. Uses `decay ** activeCount` as the spawn probability.
3. Randomly chooses one available type.
4. Removes it after its crossing duration.

Do not change the markup or CSS if preserving existing 2D behavior is
important. Reduced-motion users automatically get no visible 2D fish.

## 3D fish swimmers

### Adding a GLB

1. Put the model in `src/models/`.
2. Import it in `src/config/swimmers3dConfig.js`.
3. Add one entry to `SWIMMERS_3D`.

```js
import pufferfishModel from "../models/pufferfish.glb";
```

`FishSwimmer3D` preloads every configured model with `useGLTF.preload`.
Each active fish receives a cloned scene and its own animation mixer, so two
instances do not share animation state.

### Persistent drifting fish

This is the complete pufferfish configuration:

```js
{
  type: "pufferfish",
  model: pufferfishModel,
  size: 140,
  animationSpeed: 1,
  behavior: "drift",
  persistent: true,
  drift: {
    area: {
      x: { min: 0.1, max: 0.9 },
      y: { min: 0.15, max: 0.85 },
    },
    depth: { min: -300, max: 150 },
    speed: { x: 12, y: 8, z: 10 },
    rotationAmplitude: {
      yaw: 40,
      pitch: 20,
      roll: 15,
    },
    rotationSpeed: 0.15,
  },
}
```

Drift properties:

| Property | Description |
| --- | --- |
| `size` | Approximate screen width in px at `z = 0`. The model is assumed to be 2 world units wide, so its scale is `size / 2`. |
| `animationSpeed` | Animation mixer time scale. `1` is normal speed. |
| `area.x`, `area.y` | Position ranges as fractions of the viewport. |
| `depth` | Z range in CSS-pixel-like world units. Negative values are farther from the camera. |
| `speed` | Relative speed for each axis in px/s. |
| `rotationAmplitude` | Maximum yaw, pitch, and roll in degrees. |
| `rotationSpeed` | Overall wobble rate. |

Drift motion is generated from multiple sine waves with independent random
phases. It does not use random velocity steps or React state per frame.

### Cross-screen 3D fish

Use the `cross` behavior for a fish that enters from one side and exits the
other:

```js
{
  type: "voxelFish",
  model: voxelFishModel,
  size: 120,
  animationSpeed: 1.25,
  behavior: "cross",
  persistent: false,
  cross: {
    duration: { min: 8, max: 12 },
    top: { min: 10, max: 85 },
    bob: {
      amplitude: 12,
      frequency: 0.6,
    },
    facing: "travel",
  },
}
```

Cross properties:

| Property | Description |
| --- | --- |
| `duration` | Inclusive random crossing duration in seconds. |
| `top` | Inclusive random vertical position in viewport height percentage. |
| `bob.amplitude` | Vertical bob amount in px. |
| `bob.frequency` | Bob cycles per second. |
| `facing` | `"travel"` turns the fish toward its travel direction; `"camera"` keeps the default camera-facing yaw. |

The direction is randomized per instance. The fish starts and ends outside
the viewport with a margin of `size + 30` px, then removes itself when the
behavior reports completion.

### Full 3D configuration

```js
import pufferfishModel from "../models/pufferfish.glb";
import voxelFishModel from "../models/voxel-fish.glb";

export const SWIMMERS_3D = [
  {
    type: "pufferfish",
    model: pufferfishModel,
    size: 140,
    animationSpeed: 1,
    behavior: "drift",
    persistent: true,
    drift: {
      area: {
        x: { min: 0.1, max: 0.9 },
        y: { min: 0.15, max: 0.85 },
      },
      depth: { min: -300, max: 150 },
      speed: { x: 12, y: 8, z: 10 },
      rotationAmplitude: { yaw: 40, pitch: 20, roll: 15 },
      rotationSpeed: 0.15,
    },
  },
  {
    type: "voxelFish",
    model: voxelFishModel,
    size: 120,
    animationSpeed: 1.25,
    behavior: "cross",
    persistent: false,
    cross: {
      duration: { min: 8, max: 12 },
      top: { min: 10, max: 85 },
      bob: { amplitude: 12, frequency: 0.6 },
      facing: "travel",
    },
  },
];

export const SPAWN_CONFIG_3D = {
  firstCheckDelay: 10000,
  checkDelay: { min: 4000, max: 40000 },
  decay: 0.3,
};
```

Persistent entries are mounted immediately and are not included in the random
spawn count. Non-persistent entries follow the same availability and
`decay ** activeCount` rules as the 2D spawner.

## Adding a new 3D behavior

Create a factory in `src/behaviors/`, then register it in
`src/components/FishSwimmer3D.jsx`:

```js
// src/behaviors/orbit.js
export default function createOrbitBehavior(config) {
  return {
    update(elapsed, delta, viewport) {
      return {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
      };
    },
  };
}
```

```js
import createOrbitBehavior from "../behaviors/orbit.js";

const BEHAVIORS = {
  drift: createDriftBehavior,
  cross: createCrossBehavior,
  orbit: createOrbitBehavior,
};
```

The factory should create per-instance values such as random phases outside
`update`. The `update` function is called from `useFrame` and must return
`position` and `rotation`. A behavior may also return `finished: true` to
remove its instance.

## Shared runtime behavior

The 3D layer:

- Uses one transparent, full-viewport Canvas.
- Uses `flat` rendering to preserve pixel-art colors.
- Uses a perspective camera whose z position is recalculated on resize.
- Uses a hemisphere light and an upper-left-front directional light.
- Has `pointer-events: none` and z-index `1`, behind page content.
- Returns nothing when reduced motion is enabled or WebGL is unavailable.
- Fails silently through the error boundary if a model cannot load.
- Disposes cloned geometries and materials when fish instances unmount.

Do not add `Environment`; it would load lighting over the network. Do not add
normals to deliberately flat-shaded models.
