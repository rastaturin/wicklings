import * as THREE from 'three';
import { MAP_DEPTH, MAP_WIDTH } from '../world/map.js';
import { AIR } from './air.js';
import { bargeMesh } from './barge.js';
import { crystals } from './crystals.js';
import { goodSets } from './good-meshes.js';
import { landGroup } from './ground.js';
import { HERBS, rockSet } from './plants.js';
import { small } from './screen.js';
import { stumpSet, treeSets } from './trees.js';
import { water } from './water.js';

export const scene = new THREE.Scene();
export const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 420);
export const sun = new THREE.DirectionalLight('#fff', 3);
export const skyLight = new THREE.HemisphereLight('#bcd2e6', '#6f6248', 1);
sun.castShadow = true;
sun.shadow.mapSize.set(small ? 1536 : 2048, small ? 1536 : 2048);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.05;
sun.shadow.radius = 2.6; // the edge of a shadow is soft

const mist = new THREE.Mesh(
  new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(MAP_WIDTH / 2, -3.3, MAP_DEPTH / 2),
  new THREE.MeshBasicMaterial(),
);

mist.material.color = AIR.uHaze.value;
scene.add(mist);
export const buildLayer = new THREE.Group();
export const folkLayer = new THREE.Group();

scene.add(
  sun,
  sun.target,
  skyLight,
  landGroup,
  water,
  crystals,
  rockSet,
  stumpSet,
  bargeMesh,
  buildLayer,
  folkLayer,
  ...HERBS,
  ...treeSets.flat(),
  ...Object.values(goodSets),
);
