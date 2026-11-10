import pufferfishModel from "../models/pufferfish.glb";
import madaiModel from "../models/fish/pixel/madai.glb";
import kihadaModel from "../models/fish/pixel/kihada.glb";
import tachiuoModel from "../models/fish/pixel/tachiuo.glb";
import kasagoModel from "../models/fish/pixel/kasago.glb";
import sabaModel from "../models/fish/pixel/saba.glb";
import katakuchiModel from "../models/fish/pixel/katakuchi.glb";
import ajiModel from "../models/fish/pixel/aji.glb";
import buriModel from "../models/fish/pixel/buri.glb";
import hiramasaModel from "../models/fish/pixel/hiramasa.glb";
import sawaraModel from "../models/fish/pixel/sawara.glb";

export const SWIMMERS_3D = [
  {
    type: "pufferfish",
    model: pufferfishModel,
    size: 140,
    animationSpeed: 1,
    behavior: "drift",
    persistent: true,
    drift: {
      area: { x: { min: 0.1, max: 0.9 }, y: { min: 0.15, max: 0.85 } },
      depth: { min: -300, max: 150 },
      speed: { x: 12, y: 8, z: 10 },
      rotationAmplitude: { yaw: 40, pitch: 20, roll: 15 },
      rotationSpeed: 0.15,
    },
  },
  {
    type: "madai",
    model: madaiModel,
    size: 170,
    forward: "x",
    behavior: "cross",
    facing: "travel",
    swim: { speed: 1, bend: 70, exaggerate: 2 },
    cross: {
      duration: { min: 9, max: 14 },
      top: { min: 15, max: 80 },
      bob: { amplitude: 10, frequency: 0.4 },
    },
  },
  {
    type: "tuna",
    model: kihadaModel,
    size: 170,
    forward: "x",
    behavior: "cross",
    facing: "travel",
    swim: { speed: 1, bend: 70, exaggerate: 2 },
    cross: {
      duration: { min: 9, max: 14 },
      top: { min: 15, max: 80 },
      bob: { amplitude: 10, frequency: 0.4 },
    },
  },
  {
    type: "tachiuo",
    model: tachiuoModel,
    size: 170,
    forward: "x",
    behavior: "cross",
    facing: "travel",
    swim: { speed: 1, bend: 70, exaggerate: 2 },
    cross: {
      duration: { min: 9, max: 14 },
      top: { min: 15, max: 80 },
      bob: { amplitude: 10, frequency: 0.4 },
    },
  },
  {
    type: "kasago",
    model: kasagoModel,
    size: 170,
    forward: "x",
    behavior: "cross",
    facing: "travel",
    swim: { speed: 1, bend: 70, exaggerate: 2 },
    cross: {
      duration: { min: 9, max: 14 },
      top: { min: 15, max: 80 },
      bob: { amplitude: 10, frequency: 0.4 },
    },
  },
  {
    type: "saba",
    model: sabaModel,
    size: 170,
    forward: "x",
    behavior: "cross",
    facing: "travel",
    swim: { speed: 1, bend: 70, exaggerate: 2 },
    cross: {
      duration: { min: 9, max: 14 },
      top: { min: 15, max: 80 },
      bob: { amplitude: 10, frequency: 0.4 },
    },
  },
  {
    type: "mackerelSchool",
    behavior: "school",
    spawnWeight: 0.1,
    school: {
      species: [
        { model: sabaModel, weight: 6 },
        { model: madaiModel, weight: 3 },
        { model: kihadaModel, weight: 1 },
      ],
      count: { min: 70, max: 130 },
      pxPerMeter: 140,
      speed: 140,
      mode: "cross",
      cross: { top: { min: 15, max: 80 }, wobble: 0.12 },
    },
  },
  {
    type: "baitfish",
    behavior: "school",
    spawnWeight: 0.1,
    school: {
      species: [
        { model: katakuchiModel, weight: 6 },
        { model: ajiModel, weight: 3 },
      ],
      count: { min: 120, max: 200 },
      pxPerMeter: 220,
      speed: 170,
      mode: "cross",
      cross: { top: { min: 15, max: 80 }, wobble: 0.12 },
    },
  },
  {
    type: "predators",
    behavior: "school",
    spawnWeight: 0.1,
    school: {
      species: [
        { model: buriModel, weight: 1 },
        { model: hiramasaModel, weight: 1 },
        { model: sawaraModel, weight: 1 },
      ],
      count: { min: 8, max: 14 },
      pxPerMeter: 110,
      speed: 190,
      mode: "cross",
      cross: { top: { min: 15, max: 80 }, wobble: 0.12 },
    },
  },
];

export const SPAWN_CONFIG_3D = {
  firstCheckDelay: 10000,
  checkDelay: { min: 4000, max: 40000 },
  decay: 0.3,
};
