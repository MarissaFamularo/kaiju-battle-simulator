import * as THREE from 'three';
import { City } from './city.js';
import { Wasteland } from './wasteland.js';
import { makeNoiseTexture } from './textures.js';
import { KREE_LIN, PANDORA_MAP, HUNDUN_MAP, RING_MOON, PLANET_4547B, NEW_GALAXY, GALAXY_186, PANDER } from '../patrick.js';

// PANDORA: "a whole new map and structures" (Patrick, 2026-11-28). Chapter 5 of the campaign happens here.
// This is OUR Pandora, an original planet: no Earth city at all, a blue lake (his), and Claude's calls for the
// rest: Crystal Mountain, a crystal forest, glow-cap plants by the lake, and the Kree-Lin village.
//
//        ridge                          CRYSTAL MOUNTAIN
//   KREE-LIN VILLAGE                      (1500, -1000)
//    (-1300, -900)
//                     BLUE LAKE
//                    (-500, 500)        SPACE BASE (flat)
//   CRYSTAL FOREST                        (500, 900)
//    (-1500, 1300)
export const PANDORA_PLACES = {
  base: { name: 'THE SPACE BASE', x: 500, z: 900 },
  lake: { name: 'THE BLUE LAKE', x: -500, z: 500 },
  mountain: { name: 'CRYSTAL MOUNTAIN', x: 1500, z: -1000 },
  village: { name: 'THE KREE-LIN VILLAGE', x: -1300, z: -900 },
  forest: { name: 'THE CRYSTAL FOREST', x: -1500, z: 1300 },
};
// older code asks for these Earth names; point them somewhere sensible so nothing breaks
const ALIASES = { crater: PANDORA_PLACES.lake, hill: PANDORA_PLACES.mountain, south: PANDORA_PLACES.base, ruins: PANDORA_PLACES.base };
let P = PANDORA_PLACES;
// The same map-maker builds two planets. HUNDUN (chapter 7) is turned right round, has different hills, and is
// green and gold instead of teal and purple.
const pick = (v, d) => { try { return '#' + new THREE.Color(v).getHexString(); } catch (e) { return d; } };
const THEMES = {
  pandora: () => ({ id: 'pandora', noise: 0, grassA: '#2f9a8a', grassB: '#2a6f9a', rock: '#7a6ab0', peak: '#c8b8ff', shore: '#f0c8e8', packed: '#8f88a8',
    lake: pick(PANDORA_MAP.lakeColor, '#1a6aff'), crystals: ['#5affc8', '#8ad8ff', '#ff8ad8', '#fff2a8', '#c8a8ff'], caps: ['#5ad8ff', '#ff7ad8'],
    leaf: pick(PANDORA_MAP.bigTreeColor, '#3ad8a0'), trunk: '#5a4a7a', boulder: '#6a5a9a', far: '#4a3a7a' }),
  hundun: () => { const g = new THREE.Color(pick(HUNDUN_MAP.sandColor, '#e2c890')); return { id: 'hundun', noise: 40, grassA: '#' + g.getHexString(), grassB: '#' + g.clone().multiplyScalar(0.82).getHexString(), rock: '#b89a5a', peak: '#fff2c8', shore: '#ffe8a8', packed: '#b8b09a',
    lake: pick(HUNDUN_MAP.lakeColor, '#ffb03a'), crystals: ['#fff2a8', '#ffd23a', '#c8ff8a', '#ffb03a'], caps: ['#ffd23a', '#ff8a3a'],
    leaf: '#e8c23a', trunk: '#6a4a2a', boulder: '#a88a5a', far: '#5a7a3a' }; },
};
// THE RING MOON (Patrick, 2026-12-06, Part 4 "Survival Rising"): a grey-silver moon with a giant ring across its sky,
// a sea with a beach where your escape pod crashes, and aliens.
THEMES.ringmoon = () => { const g = new THREE.Color(pick(RING_MOON.groundColor, '#9aa8b8')); return { id: 'ringmoon', noise: 70, grassA: '#' + g.getHexString(), grassB: '#' + g.clone().multiplyScalar(0.78).getHexString(), rock: '#6a7088', peak: '#f0f4ff', shore: '#e8dcc0', packed: '#a8a8b0',
  lake: pick(RING_MOON.seaColor, '#2ad8c8'), crystals: ['#8ad8ff', '#c8a8ff', '#ffffff', '#5affc8'], caps: ['#8ad8ff', '#c87aff'],
  leaf: '#7a8aff', trunk: '#3a3a5a', boulder: '#7a7a8a', far: '#3a4058' }; };
const RING_PLACES = { base: { name: 'CRASH BEACH', x: -150, z: 250 }, lake: { name: 'THE SILVER SEA', x: -800, z: 750 }, mountain: { name: 'RING PEAK', x: 1500, z: -1000 }, village: { name: 'THE ALIEN HIVE', x: -1300, z: -900 }, forest: { name: 'THE GLASS FOREST', x: 1300, z: 1300 } };
// PLANET 4547B (Patrick, Part 5): Earth-like, green and blue, with a lot of lava.
THEMES.p4547 = () => { const g = new THREE.Color(pick(PLANET_4547B.grassColor, '#4a9a3a')); return { id: 'p4547', noise: 55, grassA: '#' + g.getHexString(), grassB: '#' + g.clone().multiplyScalar(0.75).getHexString(), rock: '#4a4040', peak: '#2a2222', shore: '#e8d8a0', packed: '#8a7a5a',
  lake: pick(PLANET_4547B.seaColor, '#2a6ad8'), crystals: ['#ff8a3a', '#ffd23a', '#ff5a1a'], caps: ['#ff7a3a', '#ffb03a'],
  leaf: '#3a8a2a', trunk: '#5a3a1a', boulder: '#3a3434', far: '#2a5a3a' }; };
const P4547_PLACES = { base: { name: 'MANILA CRASH SITE', x: -150, z: 250 }, lake: { name: 'THE BLUE SEA', x: -800, z: 750 }, mountain: { name: 'FIRE MOUNTAIN', x: 1500, z: -1000 }, village: { name: 'THE LAVA FIELDS', x: -1300, z: -900 }, forest: { name: 'THE GREEN WOODS', x: 1300, z: 1300 } };
// GALAXY ZERO (Patrick, chapter 10 "Galaxy Zero Part 2": "a new map, a new threat"): a dark purple planet with glowing
// crystal trees and a shining violet sea, under the spiral of Galaxy Zero.
THEMES.gzero = () => { const g = new THREE.Color(pick(NEW_GALAXY.groundColor, '#2a2458')); return { id: 'gzero', noise: 65, grassA: '#' + g.getHexString(), grassB: '#' + g.clone().multiplyScalar(0.7).getHexString(), rock: '#1a1830', peak: '#8affff', shore: '#5a4a8a', packed: '#3a3460',
  lake: pick(NEW_GALAXY.seaColor, '#c03aff'), crystals: ['#3affff', '#ff5ae8', '#ffffff', '#8a7aff'], caps: ['#3affd8', '#ff5ae8'],
  leaf: '#3affd8', trunk: '#1a1a2a', boulder: '#2a2440', far: '#1a1040' }; };
const GZERO_PLACES = { base: { name: 'ZERO LANDING', x: -150, z: 250 }, lake: { name: 'THE VIOLET SEA', x: -800, z: 750 }, mountain: { name: 'STAR PEAK', x: 1500, z: -1000 }, village: { name: 'THE DARK RUINS', x: -1300, z: -900 }, forest: { name: 'THE GLOW WOODS', x: 1300, z: 1300 } };
// GALAXY 186465P (Patrick, chapter 11): where Jack's escape pod crash-lands. Orange sand, gold trees, blue crystals.
THEMES.j186 = () => { const g = new THREE.Color(pick(GALAXY_186.groundColor, '#c8642a')); return { id: 'j186', noise: 75, grassA: '#' + g.getHexString(), grassB: '#' + g.clone().multiplyScalar(0.75).getHexString(), rock: '#5a2a1a', peak: '#ffe0b0', shore: '#f0c080', packed: '#a0522d',
  lake: pick(GALAXY_186.seaColor, '#2ad8b0'), crystals: ['#3a8aff', '#8ad8ff', '#ffffff', '#5a5aff'], caps: ['#3a8aff', '#ffd23a'],
  leaf: '#e8c03a', trunk: '#3a1a0a', boulder: '#6a3a2a', far: '#5a2a3a' }; };
const J186_PLACES = { base: { name: 'POD CRASH SITE', x: -150, z: 250 }, lake: { name: 'THE TEAL LAKE', x: -800, z: 750 }, mountain: { name: 'RED SPIKE', x: 1500, z: -1000 }, village: { name: 'THE STONE ARCHES', x: -1300, z: -900 }, forest: { name: 'THE GOLD GRASS', x: 1300, z: 1300 } };
// PANDER (Patrick, missions 215 to 217): made from pieces of other realities, so it has a bit of everything:
// teal ground, an orange sea, and crystals in every colour.
THEMES.pander = () => { const g = new THREE.Color(pick(PANDER.groundColor, '#3a7a6a')); return { id: 'pander', noise: 70, grassA: '#' + g.getHexString(), grassB: '#' + g.clone().multiplyScalar(0.7).getHexString(), rock: '#3a2a4a', peak: '#ffd23a', shore: '#e8c08a', packed: '#4a5a3a',
  lake: pick(PANDER.seaColor, '#ff8a3a'), crystals: ['#3aff8a', '#ff5ae8', '#3aa8ff', '#ffd23a', '#b07dff'], caps: ['#ff5ae8', '#3affd8'],
  leaf: '#8aff3a', trunk: '#2a1a2a', boulder: '#4a3a5a', far: '#3a2a5a' }; };
const PANDER_PLACES = { base: { name: 'NEW LANDING', x: -150, z: 250 }, lake: { name: 'THE ORANGE SEA', x: -800, z: 750 }, mountain: { name: 'REALITY PEAK', x: 1500, z: -1000 }, village: { name: "STARZILLA'S PIECE", x: -1300, z: -900 }, forest: { name: 'THE MIXED WOODS', x: 1300, z: 1300 } };
const HUNDUN_NAMES = { base: 'NEW HOPE TOWN', lake: 'THE GOLDEN LAKE', mountain: 'STRIPE MOUNTAIN', village: 'THE KREE-LIN CAMP', forest: 'THE GOLD WOODS' };
let THEME = THEMES.pandora(), RIDGE = { x: -1750, z: -1850 };
export function setPandoraTheme(name) {
  THEME = (THEMES[name] || THEMES.pandora)();
  if (THEME.id === 'hundun') {
    P = {}; for (const [k, v] of Object.entries(PANDORA_PLACES)) P[k] = { name: HUNDUN_NAMES[k], x: -v.x, z: -v.z };
    RIDGE = { x: 1750, z: 1850 };
  } else if (THEME.id === 'ringmoon') { P = RING_PLACES; RIDGE = { x: -1750, z: -1850 };
  } else if (THEME.id === 'p4547') { P = P4547_PLACES; RIDGE = { x: -1750, z: -1850 };
  } else if (THEME.id === 'j186') { P = J186_PLACES; RIDGE = { x: -1750, z: -1850 };
  } else if (THEME.id === 'pander') { P = PANDER_PLACES; RIDGE = { x: -1750, z: -1850 };
  } else if (THEME.id === 'gzero') { P = GZERO_PLACES; RIDGE = { x: -1750, z: -1850 };
  } else { P = PANDORA_PLACES; RIDGE = { x: -1750, z: -1850 }; }
}
const WATER_Y = -2.5;

const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hash2(i, j) { const s = Math.sin(i * 91.7 + j * 271.3) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => vnoise(x, z) * 0.6 + vnoise(x * 2.1, z * 2.1) * 0.28 + vnoise(x * 4.3, z * 4.3) * 0.12;
const lakeSize = () => { const v = +PANDORA_MAP.lakeSize; return Number.isFinite(v) && v > 0 ? Math.min(2, Math.max(0.5, v)) : 1; };

// Height of the land at (x, z).
export function pandoraHeight(x, z) {
  let h = 22 + (fbm(x / 300 + THEME.noise, z / 300) - 0.5) * 56; // rolling hills
  // Crystal Mountain
  const mk = 1 - smooth(Math.hypot(x - P.mountain.x, z - P.mountain.z), 0, 950);
  h += 460 * mk ** 1.5 + (fbm(x / 90 + 3, z / 90) - 0.5) * 70 * mk;
  // a ridge behind the village
  h += 170 * (1 - smooth(Math.hypot(x - RIDGE.x, z - RIDGE.z), 0, 700)) ** 1.5;
  // flat ground for the space base and for the village
  const bk = 1 - smooth(Math.hypot(x - P.base.x, z - P.base.z), 280, 540);
  h += (26 - h) * bk;
  const vk = 1 - smooth(Math.hypot(x - P.village.x, z - P.village.z), 240, 480);
  h += (34 - h) * vk;
  // the blue lake: a bowl that dips under the water, with two little islands
  const L = lakeSize(), dl = Math.hypot(x - P.lake.x, z - P.lake.z);
  const lk = 1 - smooth(dl, 330 * L, 560 * L);
  h += (-16 - h) * lk;
  h += 26 * Math.exp(-((Math.hypot(x - P.lake.x - 110 * L, z - P.lake.z + 60 * L) / 62) ** 2));
  h += 22 * Math.exp(-((Math.hypot(x - P.lake.x + 150 * L, z - P.lake.z - 120 * L) / 50) ** 2));
  // the land climbs into mountains all the way round
  h += 320 * smooth(Math.max(Math.abs(x), Math.abs(z)), 2700, 3400);
  return h;
}

export class Pandora extends Wasteland {
  constructor(scene, physics, fx) {
    super(scene, physics, fx);
    this.kind = 'pandora';
    this.bound = 2500;
    this.hasTerrain = true;
    this.noPlant = true;
    this.places = { ...P, crater: P.lake, hill: P.mountain, south: P.base, ruins: P.base };
    this.theme = THEME.id;
  }

  groundAt(x, z) { return pandoraHeight(x, z); }

  terrainBlocks(p0, p1) {
    const dx = p1.x - p0.x, dy = p1.y - p0.y, dz = p1.z - p0.z;
    const n = Math.ceil(Math.hypot(dx, dz) / 40);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (pandoraHeight(p0.x + dx * t, p0.z + dz * t) > p0.y + dy * t + 1) return true;
    }
    return false;
  }

  rayGround(o, d, max) {
    let prev = 0;
    for (let t = 25; t <= max; t += 25) {
      if (o.y + d.y * t <= pandoraHeight(o.x + d.x * t, o.z + d.z * t)) {
        let a = prev, b = t;
        for (let i = 0; i < 6; i++) {
          const m = (a + b) / 2;
          if (o.y + d.y * m <= pandoraHeight(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m;
        }
        return b;
      }
      prev = t;
    }
    return null;
  }

  nearestPlace(x, z) {
    let best = P.base, bd = Infinity;
    for (const p of Object.values(P)) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  // no Earth buildings here at all
  addBuilding() { return null; }

  makeGround() {
    const SIZE = 7000, N = 230;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, N, N);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    const grassA = new THREE.Color(THEME.grassA), grassB = new THREE.Color(THEME.grassB), rock = new THREE.Color(THEME.rock);
    const peak = new THREE.Color(THEME.peak), shore = new THREE.Color(THEME.shore), packed = new THREE.Color(THEME.packed);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = pandoraHeight(x, z);
      pos.setY(i, h);
      c.copy(grassA).lerp(grassB, fbm(x / 90, z / 90));
      const slope = Math.abs(pandoraHeight(x + 20, z) - h) + Math.abs(pandoraHeight(x, z + 20) - h);
      c.lerp(rock, smooth(slope, 9, 20) * 0.9);
      c.lerp(peak, smooth(h, 250, 420) * 0.8);
      c.lerp(packed, (1 - smooth(Math.hypot(x - P.base.x, z - P.base.z), 200, 420)) * 0.7);   // the base's landing ground
      c.lerp(packed, (1 - smooth(Math.hypot(x - P.village.x, z - P.village.z), 160, 360)) * 0.5);
      if (h < 6) c.lerp(shore, 1 - smooth(h, 0, 6));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const noise = makeNoiseTexture({ base: '#ffffff', spots: '#cfcfcf', count: 2600, seed: 11 });
    noise.repeat.set(110, 110);
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: noise, roughness: 1, metalness: 0 }));
    land.receiveShadow = true;
    this.root.add(land);
    this.land = land;

    // the lake: one glowing sheet of water just under the land. It only shows where the land dips.
    const wc = THEME.lake;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), new THREE.MeshStandardMaterial({ color: wc, emissive: wc, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.4 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = WATER_Y;
    this.root.add(water);
    this.waterEdge = -2500; // there is no sea on this map
  }

  makeDecor() {
    // the Earth city's trees, cars and street lamps get built by the base class; hide every one of them
    const before = this.root.children.length;
    City.prototype.makeDecor.call(this);
    for (let i = before; i < this.root.children.length; i++) this.root.children[i].visible = false;
    if (this.carData) for (const car of this.carData) car.alive = false;

    const r = this.rng;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    // (the Ring Moon's beach is open sand, so nothing grows near it)
    const clear = (x, z) => Math.hypot(x - P.base.x, z - P.base.z) > (THEME.id === 'ringmoon' || THEME.id === 'p4547' ? 750 : 380) && Math.hypot(x - P.village.x, z - P.village.z) > 330;

    // crystal trees, everywhere, and thick in the Crystal Forest
    const cols = THEME.crystals;
    const spots = [];
    const tryCrystal = (x, z, hgt) => {
      if (Math.abs(x) > 3200 || Math.abs(z) > 3200 || !clear(x, z)) return;
      const h = pandoraHeight(x, z);
      if (h < 3) return;
      spots.push([x, h, z, hgt]);
    };
    for (let k = 0; k < 520; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 620; tryCrystal(P.forest.x + Math.cos(a) * d, P.forest.z + Math.sin(a) * d, 40 + r() * 150); }
    for (let k = 0; k < 760; k++) tryCrystal((r() - 0.5) * 6200, (r() - 0.5) * 6200, 18 + r() * 80);
    const crystals = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.88 }), spots.length);
    spots.forEach(([x, y, z, hgt], i) => {
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.35, r() * 6, (r() - 0.5) * 0.35));
      m.compose(p.set(x, y - 2, z), q, s.set(hgt, hgt, hgt));
      crystals.setMatrixAt(i, m);
      crystals.setColorAt(i, col.set(cols[i % cols.length]));
    });
    this.root.add(crystals);

    // glow-cap plants around the lake
    const L = lakeSize(), caps = [];
    for (let k = 0; k < 160 && caps.length < 80; k++) {
      const a = r() * 6.28, d = (560 + r() * 260) * L, x = P.lake.x + Math.cos(a) * d, z = P.lake.z + Math.sin(a) * d;
      const h = pandoraHeight(x, z);
      if (h > 2 && clear(x, z)) caps.push([x, h, z, 18 + r() * 34]);
    }
    const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.11, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#e8e0f4', roughness: 0.9 }), caps.length);
    const tops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }), caps.length);
    caps.forEach(([x, y, z, hgt], i) => {
      q.identity();
      m.compose(p.set(x, y - 1, z), q, s.set(hgt, hgt, hgt)); stems.setMatrixAt(i, m);
      m.compose(p.set(x, y - 1 + hgt * 0.92, z), q, s.set(hgt, hgt * 0.6, hgt)); tops.setMatrixAt(i, m);
      tops.setColorAt(i, col.set(THEME.caps[i % 2]));
    });
    stems.castShadow = true;
    this.root.add(stems, tops);

    // BIG trees (Patrick, 2026-11-28: "and big trees"): thick trunks and glowing leaf-clouds, about four Jaegers tall
    const nBig = Math.max(0, Math.min(120, Math.round(Number.isFinite(+PANDORA_MAP.bigTrees) ? +PANDORA_MAP.bigTrees : 40)));
    const bigK = Number.isFinite(+PANDORA_MAP.bigTreeSize) && +PANDORA_MAP.bigTreeSize > 0 ? Math.min(3, +PANDORA_MAP.bigTreeSize) : 1;
    const leaf = THEME.leaf;
    const big = [];
    for (let k = 0; k < nBig * 12 && big.length < nBig; k++) {
      const x = (r() - 0.5) * 4600, z = (r() - 0.5) * 4600, h = pandoraHeight(x, z);
      if (h < 5 || h > 200 || !clear(x, z) || Math.hypot(x - P.base.x, z - P.base.z) < 520) continue;
      if (big.some(([bx, , bz]) => Math.hypot(bx - x, bz - z) < 150)) continue;
      big.push([x, h, z, (190 + r() * 110) * bigK]);
    }
    // "Not all big" (Patrick): the same kind of tree in middle and small sizes too, three of those for every big one
    const nSmall = Math.max(0, Math.min(360, Math.round((Number.isFinite(+PANDORA_MAP.smallTreesPerBig) ? +PANDORA_MAP.smallTreesPerBig : 3) * nBig)));
    for (let k = 0, made = 0; k < nSmall * 12 && made < nSmall; k++) {
      const x = (r() - 0.5) * 4800, z = (r() - 0.5) * 4800, h = pandoraHeight(x, z);
      if (h < 5 || h > 220 || !clear(x, z)) continue;
      if (big.some(([bx, , bz, bh]) => Math.hypot(bx - x, bz - z) < 30 + bh * 0.25)) continue;
      big.push([x, h, z, made % 3 === 0 ? 100 + r() * 70 : 35 + r() * 55]); made++;
    }
    if (big.length) {
      const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.085, 1, 8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: THEME.trunk, roughness: 1, flatShading: true }), big.length);
      const roots = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.22, 7).translate(0, 0.11, 0), new THREE.MeshStandardMaterial({ color: '#4a3a6a', roughness: 1, flatShading: true }), big.length);
      const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshStandardMaterial({ color: leaf, emissive: leaf, emissiveIntensity: 0.35, roughness: 0.9, flatShading: true }), big.length * 4);
      big.forEach(([x, y, z, hgt], i) => {
        q.setFromEuler(new THREE.Euler(0, r() * 6, 0));
        m.compose(p.set(x, y - 3, z), q, s.set(hgt, hgt * 0.8, hgt)); trunks.setMatrixAt(i, m);
        m.compose(p.set(x, y - 3, z), q, s.set(hgt, hgt, hgt)); roots.setMatrixAt(i, m);
        for (let j = 0; j < 4; j++) {
          const a = j * 1.57 + r(), off = j === 0 ? 0 : hgt * 0.2;
          m.compose(p.set(x + Math.cos(a) * off, y + hgt * (j === 0 ? 0.86 : 0.7 + r() * 0.08), z + Math.sin(a) * off), q, s.set(hgt * (j === 0 ? 1 : 0.75), hgt * (j === 0 ? 0.55 : 0.4), hgt * (j === 0 ? 1 : 0.75)));
          leaves.setMatrixAt(i * 4 + j, m);
        }
      });
      trunks.castShadow = leaves.castShadow = true;
      this.root.add(trunks, roots, leaves);
    }

    // purple boulders
    const rocks = [];
    for (let k = 0; k < 900 && rocks.length < 260; k++) {
      const x = (r() - 0.5) * 6000, z = (r() - 0.5) * 6000, h = pandoraHeight(x, z);
      if (clear(x, z) && (h > 70 || (h > 8 && r() < 0.08))) rocks.push([x, h, z, 3 + r() * 10]);
    }
    const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: THEME.boulder, roughness: 1, flatShading: true }), rocks.length);
    rocks.forEach(([x, y, z, sc], i) => {
      q.setFromEuler(new THREE.Euler(r() * 3, r() * 6, r() * 3));
      m.compose(p.set(x, y + sc * 0.2, z), q, s.set(sc, sc * 0.7, sc * (0.7 + r() * 0.6)));
      rockMesh.setMatrixAt(i, m);
    });
    rockMesh.castShadow = rockMesh.receiveShadow = true;
    this.root.add(rockMesh);

    this.makeLandmarks();
  }

  // Pandora's own structures. (The humans' space base is put up by the missions, on the flat ground at places.base.)
  makeLandmarks() {
    const r = this.rng;
    let kc = '#2a7aff'; try { kc = '#' + new THREE.Color(KREE_LIN.color).getHexString(); } catch (e) { /* keep blue */ }
    if (THEME.id === 'ringmoon') kc = '#5a2a6a';
    if (THEME.id === 'p4547') kc = '#3a3434'; // on the Ring Moon the huts are the aliens' hive
    const wall = new THREE.MeshStandardMaterial({ color: kc, roughness: 0.8 });
    const roof = new THREE.MeshBasicMaterial({ color: '#8ad8ff', transparent: true, opacity: 0.9 });
    const gem = new THREE.MeshBasicMaterial({ color: '#c8fff0' });
    const dark = new THREE.MeshStandardMaterial({ color: '#2a2440', roughness: 0.9 });
    const bone = new THREE.MeshStandardMaterial({ color: '#e8e0d0', roughness: 0.9 });
    const flagMat = new THREE.MeshBasicMaterial({ color: kc, side: THREE.DoubleSide });
    const put = (obj, x, z, lift = 0) => { obj.position.set(x, pandoraHeight(x, z) + lift, z); obj.traverse((o) => { if (o.isMesh) o.castShadow = true; }); this.root.add(obj); return obj; };

    // ---- the Kree-Lin village: crystal-roofed round huts in a ring, a totem in the middle, a titan pen beside it
    const V = P.village, huts = Math.max(2, Math.min(12, Math.round(+PANDORA_MAP.villageHuts) || 7));
    for (let i = 0; i < huts; i++) {
      const a = (i / huts) * 6.28, x = V.x + Math.cos(a) * 160, z = V.z + Math.sin(a) * 160, sc = 0.9 + r() * 0.5;
      const hut = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(22, 26, 26, 10), wall); body.position.y = 13; hut.add(body);
      const top = new THREE.Mesh(new THREE.ConeGeometry(31, 38, 6), roof); top.position.y = 45; hut.add(top);
      const door = new THREE.Mesh(new THREE.BoxGeometry(10, 16, 4), dark); door.position.set(0, 8, 25); hut.add(door);
      hut.scale.setScalar(sc); hut.rotation.y = -a + Math.PI / 2; // doors face the middle
      put(hut, x, z, -1);
    }
    const totem = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(8, 11, 120, 8), dark); post.position.y = 60; totem.add(post);
    for (let i = 0; i < 3; i++) { const face = new THREE.Mesh(new THREE.BoxGeometry(30 - i * 4, 22, 24 - i * 3), i % 2 ? bone : wall); face.position.y = 30 + i * 30; totem.add(face); for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), gem); eye.position.set(sx * 6, 33 + i * 30, 12.5 - i * 1.5); totem.add(eye); } }
    for (const sx of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(5, 46, 6), bone); horn.position.set(sx * 20, 118, 0); horn.rotation.z = -sx * 0.7; totem.add(horn); }
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(11), gem); jewel.position.y = 140; totem.add(jewel);
    put(totem, V.x, V.z, -1);
    this.kreeJewel = jewel;
    // the titan pen: a ring of tall crystal posts
    const px = V.x + 330, pz = V.z + 150;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; if (i === 0) continue; put(new THREE.Mesh(new THREE.ConeGeometry(9, 96, 5).translate(0, 48, 0), roof), px + Math.cos(a) * 170, pz + Math.sin(a) * 170, -3); }
    // banners
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4, b = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 80, 5), bone); pole.position.y = 40; b.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), flagMat); fl.position.set(15, 70, 0); b.add(fl);
      put(b, V.x + Math.cos(a) * 250, V.z + Math.sin(a) * 250);
    }

    // ---- an ancient crystal arch on the shore of the lake
    const L = lakeSize();
    const arch = new THREE.Mesh(new THREE.TorusGeometry(120, 15, 8, 22, Math.PI), new THREE.MeshBasicMaterial({ color: '#b8fff0', transparent: true, opacity: 0.9 }));
    arch.rotation.y = 0.5;
    if (THEME.id === 'pandora') put(arch, P.lake.x + 640 * L, P.lake.z + 120, -6); // the arch is Pandora's

    // ---- a giant spire on top of Crystal Mountain
    put(new THREE.Mesh(new THREE.ConeGeometry(46, 260, 6).translate(0, 130, 0), new THREE.MeshBasicMaterial({ color: '#e8d8ff' })), P.mountain.x, P.mountain.z, -10);
    const glow = new THREE.PointLight('#8ad8ff', 2400, 700, 1.6);
    glow.position.set(P.lake.x, 60, P.lake.z);
    this.root.add(glow);
  }

  makeStorm() { /* no storm sea here */ }

  // crystal mountains all the way round
  makeMountains() {
    const r = this.rng, mat = new THREE.MeshStandardMaterial({ color: THEME.far, roughness: 1, flatShading: true });
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * Math.PI * 2 + r() * 0.1, d = 4700 + r() * 700, h = 300 + r() * 700;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(420 + r() * 480, h, 5 + Math.floor(r() * 3)), mat);
      cone.position.set(Math.cos(a) * d, h / 2 - 30, Math.sin(a) * d);
      this.root.add(cone);
    }
  }

  update(dt, time) {
    City.prototype.update.call(this, dt, time);
    if (this.kreeJewel) this.kreeJewel.rotation.y = time * 0.8;
  }
}
