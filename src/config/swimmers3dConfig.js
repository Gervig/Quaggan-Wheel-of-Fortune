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
import kurodaiModel from "../models/fish/pixel/kurodai.glb";
import isakiModel from "../models/fish/pixel/isaki.glb";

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
  {
    type: "anchovyBall",
    behavior: "school",
    spawnWeight: 0.1,
    school: {
      species: [
        { model: katakuchiModel, weight: 8 },
        { model: ajiModel, weight: 2 },
      ],
      count: { min: 140, max: 220 },
      pxPerMeter: 240,
      speed: 175,
      mode: "cross",
      cross: { top: { min: 20, max: 75 }, wobble: 0.15 },
      separation: 1.0,
      weights: { cohesion: 1.3, alignment: 1.5 },
    },
  },
  {
    type: "tunaPack",
    behavior: "school",
    spawnWeight: 0.1,
    school: {
      species: [
        { model: kihadaModel, weight: 3 },
        { model: buriModel, weight: 2 },
        { model: hiramasaModel, weight: 2 },
      ],
      count: { min: 8, max: 14 },
      pxPerMeter: 110,
      speed: 200,
      mode: "cross",
      cross: { top: { min: 25, max: 70 }, wobble: 0.08 },
      separation: 1.8,
      weights: { cohesion: 0.6 },
    },
  },
  {
    type: "reefGroup",
    behavior: "school",
    spawnWeight: 0.1,
    school: {
      species: [
        { model: kurodaiModel, weight: 3 },
        { model: madaiModel, weight: 2 },
        { model: isakiModel, weight: 2 },
      ],
      count: { min: 25, max: 40 },
      pxPerMeter: 150,
      speed: 70,
      swimSpeed: 0.6,
      mode: "cross",
      cross: { top: { min: 60, max: 90 }, wobble: 0.08 },
    },
  },
  {
    type: "cutlassLine",
    behavior: "school",
    spawnWeight: 0.1,
    school: {
      species: [{ model: tachiuoModel, weight: 1 }],
      count: { min: 10, max: 16 },
      pxPerMeter: 120,
      speed: 120,
      mode: "cross",
      cross: { top: { min: 30, max: 65 }, wobble: 0.1 },
      weights: { alignment: 2.0, cohesion: 0.5 },
    },
  },
];

export const SPAWN_CONFIG_3D = {
  firstCheckDelay: 10000,
  checkDelay: { min: 4000, max: 40000 },
  decay: 0.3,
};
