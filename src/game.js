import * as THREE from 'three';
import { WORLD, WAVES, BACKUP, KAIJU_CATS, INVASION_WAVES } from './config.js';
import { Physics } from './physics.js';
import { Particles } from './fx/particles.js';
import { City } from './world/city.js';
import { Wasteland } from './world/wasteland.js';
import { Pandora, setPandoraTheme } from './world/pandora.js';
import { Mech } from './entities/mech.js';
import { buildMech } from './entities/mechModel.js';
import { Kaiju } from './entities/kaiju.js';
import { buildKaiju } from './entities/kaijuModel.js';
import { Projectiles } from './entities/projectiles.js';
import { Military } from './entities/military.js';
import { Drones } from './entities/drones.js';
import { Pilot } from './entities/pilot.js';
import { Tripod, lightningStrike } from './entities/tripod.js';
import { Aliens } from './entities/aliens.js';
import { Camps } from './entities/camps.js';
import { MISSIONS, unlockMission, INFINITY_WAR_MISSION } from './campaign.js';
import { SpawnMenu } from './ui/spawnMenu.js';
import { Scouts } from './entities/scouts.js';
import { AlienShip, CoreReactor } from './entities/ship.js';
import { OutcastMech } from './entities/outcastMech.js';
import { buildStarDestroyer } from './scenes/legion.js';
import { TRIPODS } from './config.js';
import { audio } from './audio.js';
import { TalkMenu } from './ui/talk.js';
import { PANDER, GALAXY_186, NEW_GALAXY, GALAXY, KREE_LIN, SPACE_BASE, BLACK_HOLE, HUNDUN, HUNDUN_MAP, RING_MOON, PLANET_4547B, KNIFE_HEAD, GIPSY_ORION, LIVE_EVENT, INFINITE_WALL, PELICAN, ANTI_RING, HUNGRY, GIANT, REALITY, STARZILLA, DRAGON, LIGHTNING, SPIDER, NEW_PLANET } from './patrick.js';

const $ = (id) => document.getElementById(id);
const LAND = new THREE.Vector3(0, 0, 60);
// third-person camera framing (multiplied by the Jaeger's size)
const CAM = { height: 72, dist: 150, side: 40 };

const _handFrom = new THREE.Vector3();
export class Game {
  constructor(app) {
    this.app = app;
    this.nav = app.nav;
    this.hud = app.hud;
    this.spawnMenu = new SpawnMenu(this);
    this.lowPower = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches; // touch devices get lighter settings
    this.input = app.input;
    this.camera = new THREE.PerspectiveCamera(58, 1, 1, 9000);
    this.view = { yaw: Math.PI, pitch: -0.05 };
    this.buildWorld();
  }

  // ---------------------------------------------------------------- world
  // kind: 'city' (the original map) or 'wasteland' (chapter 2's huge map)
  buildWorld(kind = 'city') {
    if (this.scene) this.disposeWorld();
    this.worldKind = kind;
    this.scene = new THREE.Scene();
    this.physics = new Physics();
    this.fx = new Particles(this.scene);
    if (kind === 'pandora' || kind === 'hundun' || kind === 'ringmoon' || kind === 'p4547' || kind === 'gzero' || kind === 'j186' || kind === 'pander') setPandoraTheme(kind); // the same map-maker builds both planets
    this.city = kind === 'pandora' || kind === 'hundun' || kind === 'ringmoon' || kind === 'p4547' || kind === 'gzero' || kind === 'j186' || kind === 'pander' ? new Pandora(this.scene, this.physics, this.fx) : kind === 'wasteland' ? new Wasteland(this.scene, this.physics, this.fx) : new City(this.scene, this.physics, this.fx);
    this.city.onPlantDamaged = (b, amt, src) => this.onPlantDamaged(b, amt, src);
    this.city.onBuildingDestroyed = (b, src) => this.onBuildingDestroyed(b, src);
    this.projectiles = new Projectiles(this);
    this.military = new Military(this);
    this.drones = new Drones(this);
    this.aliens = new Aliens(this);
    this.scouts = new Scouts(this); // friendly scout Jaegers
    this.camps = kind === 'wasteland' ? new Camps(this) : null; // survivor camps and bunkers
    this.kaijus = [];
    this.sky = null; this.shieldDome = null; this.shieldDown = false; this.rift = null; this.riftK = 0; this.moonEye = null; this.moonBall = null; this.moonAwake = 0; this.moonBits = null; this.moonGone = false; this.planets = null; this.starEyes = null; this.galaxyDisc = null; this.blackHole = null; this.spaceB = []; this.ring = null; this.nova = null; this.labAt = null; this.novaAt = null; this.newEarthG = null; this.giant = null; this.formingPlanet = null; this.eyeScene = null; this.breakout = null; this.crashScene = null; this.manilaScene = null; this.fleetFall = null; this.oldMech = null; this.orionWreck = null; this.liveEvent = null; this.bigWall = null; this.dropScene = null; for (const id of ['kbs-static', 'kbs-link', 'kbs-sim', 'kbs-vision']) { const st = document.getElementById(id); if (st) st.remove(); } this.lifebridge = null; this.lava = null; this.iceScene = null; this.debugCam = null; this.capShips = null; this.portal = null; this.flyingHead = null; this.mechHeadTrophy = null; this.dragonHeadTrophy = null;
    this.warnings = [];
    this.mech = null;
    this.pilot = null;
    this.time = 0;
    this.state = 'title';
    this.dirty = false;
    this.aimPoint = new THREE.Vector3();
    this.aimInfo = null;
    this.shakeAmt = 0;
    this.hitstopT = 0;
    this.camPivot = new THREE.Vector3();
    this.camPos = new THREE.Vector3(0, 300, 800);
    this.city.sun.castShadow = this.app.settings.quality === 'high';
    if (this.app.game) this.app.resize(); // size particles for the new world
  }

  disposeWorld() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) {
          for (const k of ['map', 'emissiveMap', 'normalMap', 'bumpMap']) if (m[k]) m[k].dispose();
          m.dispose();
        }
      }
    });
    try { this.physics.world.free(); } catch (e) { /* already freed */ }
  }

  // ---------------------------------------------------------------- mission flow
  startMission(cfg, mode, missionIdx = 0, grounded = false) {
    const iw = mode === 'infinitywar'; if (iw) mode = 'campaign'; this.infinityWar = iw; // Infinity War mode runs like a campaign mission that never ends
    const mis0 = iw ? INFINITY_WAR_MISSION : MISSIONS[Math.max(0, Math.min(MISSIONS.length - 1, missionIdx || 0))];
    const kind = mode === 'campaign' && mis0.infinite ? 'city' : mode === 'campaign' && mis0.pander ? 'pander' : mode === 'campaign' && mis0.j186 ? 'j186' : mode === 'campaign' && mis0.gzero ? 'gzero' : mode === 'campaign' && mis0.p4547 ? 'p4547' : mode === 'campaign' && mis0.ringmoon ? 'ringmoon' : mode === 'campaign' && mis0.hundun ? 'hundun' : mode === 'campaign' && mis0.pandora ? 'pandora' : mode === 'freeplay' || mode === 'campaign' ? 'wasteland' : 'city'; // chapter 5 has its own map
    // campaign: which mission, and its scratch state
    this.missionIdx = Math.max(0, Math.min(MISSIONS.length - 1, missionIdx || 0));
    this.mission = iw ? INFINITY_WAR_MISSION : mode === 'campaign' ? MISSIONS[this.missionIdx] : null;
    this.ms = { t: 0, started: false, s: {}, gaveLaser: false };
    // Part 3: all weapons are from the future, so every weapon can hurt every tripod. The old rule only holds in the part 1 and 2 story missions.
    this.future = mode !== 'campaign' || (this.mission && this.mission.part >= 3);
    if (this.mission && this.mission.needsSpecial && !['sword', 'laser'].includes(cfg.left) && !['sword', 'laser'].includes(cfg.right)) {
      cfg.right = 'laser'; // nothing else can hurt an Uber Pod or the Emperor Pod
      this.ms.gaveLaser = true;
    }
    // the Emperor Pod is too tall for a sword to reach its body, so that mission always brings a Laser Blaster
    if (this.mission && this.mission.needsLaser && cfg.left !== 'laser' && cfg.right !== 'laser') { cfg.right = 'laser'; this.ms.gaveLaser = true; }
    if (this.dirty || kind !== this.worldKind) this.buildWorld(kind);
    this.dirty = true;
    this.fp = { t: 16, count: 0, craterCd: 0 }; // free play spawn timers
    this.cfg = cfg;
    this.mode = mode;
    this.time = 0;
    this.stats = { kills: 0, tripods: 0, shipsGone: 0, byType: {}, weakHits: 0, damage: 0, start: 0, bonks: 0 };
    this.cooldowns = { drones: 0, apache: 12, gunship: 25, jets: 35, missiles: 0, lightning: 0 };
    this.waveIdx = -1;
    this.waveState = 'pre';
    this.waveTimer = 14;
    this.spawnQueue = [];
    const mega = (this.mission && this.mission.mega) || (mode !== 'campaign' && this.app.hangar && this.app.hangar.settings.mega); // the hangar switch works outside the story
    this.megaOn = !!mega;
    if (mega) cfg = { ...cfg, mega: 5, name: (this.mission && this.mission.megaName) || 'MEGA MECH' };
    this.mech = new Mech(this, cfg);
    this.mech.setPosition(LAND.x, 900, LAND.z);
    this.mech.yaw = Math.PI;
    this.view.yaw = Math.PI;
    this.view.pitch = -0.1;
    this.carrier = this.drones.spawnCarrier(cfg.glow, new THREE.Vector3(LAND.x, 1600, LAND.z + 600));
    this.landing = { t: 0, released: false, landed: false, vy: 0 };
    this.state = 'landing';
    this.hud.freePlay = mode === 'freeplay' || mode === 'campaign';
    this.hud.setup(cfg);
    this.over = false;
    this.lastLowArmor = 0;
    this.tutorial = 0;
    this.tutorialT = 0;
    this.moved = false;
    this.attacked = false;
    audio.intensity = 0.2;
    this.clouds();
    if ((this.mission && this.mission.part >= 3 && !this.mission.core && !this.mission.alien && !this.mission.corrupt && !this.mission.legion && !this.mission.pandora) || mode === 'freeplay') this.skyFleet();
    if (grounded) this.startGrounded();
  }

  // The chapter 2 opening already showed the Jaeger landing, so skip the drop and start on the ground.
  startGrounded() {
    const m = this.mech;
    const at = this.mission && this.mission.startAt ? this.mission.startAt(this) : LAND; // some missions start somewhere else
    m.setPosition(at.x, this.city.groundAt(at.x, at.z), at.z);
    if (at === LAND) this.city.damageArea(new THREE.Vector3(LAND.x, 5, LAND.z), 75, 1400, { source: 'landing', noFx: true });
    this.carrier.g.visible = false;
    this.camPivot.copy(m.pos).add(new THREE.Vector3(0, CAM.height * m.scale, 0));
    this.beginPlay();
  }

  // Part 3 sky (Patrick: "I want to see all the ships from Earth and the destroyed planet"):
  // the fleet in orbit as real ship shapes plus far-off lights, and the broken enemy planet.
  // It all rides along with the camera, so it always looks far away.
  skyFleet() {
    const sky = this.sky = new THREE.Group();
    const noFog = { fog: false, depthWrite: false };
    // far-off ships: points of light
    const n = this.lowPower ? 300 : 600, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, r = 500 + Math.random() * 6000;
      pos.set([Math.cos(a) * r, 2400 + Math.random() * 2200, Math.sin(a) * r], i * 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ff7a4a', size: 3, sizeAttenuation: false, transparent: true, opacity: 0.9, ...noFog }));
    pts.frustumCulled = false;
    // nearer ships: you can see their shape and their engines
    const SH = this.lowPower ? 90 : 170, hullGeo = new THREE.SphereGeometry(1, 10, 6); hullGeo.scale(1, 0.28, 1.6);
    const hulls = new THREE.InstancedMesh(hullGeo, new THREE.MeshBasicMaterial({ color: '#9aa2b6', ...noFog }), SH);
    const engines = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: '#ff5a2a', ...noFog }), SH * 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler();
    for (let i = 0; i < SH; i++) {
      const a = Math.random() * 6.28, r = 700 + Math.random() * 4600, size = 26 + Math.random() * 60;
      p.set(Math.cos(a) * r, 1300 + Math.random() * 1700, Math.sin(a) * r);
      const yaw = -a + (Math.random() - 0.5) * 0.5; // they circle the sky
      q.setFromEuler(e.set(0, yaw, 0));
      hulls.setMatrixAt(i, m.compose(p, q, sc.setScalar(size)));
      for (const sgn of [-1, 1]) {
        const ep = new THREE.Vector3(sgn * 0.5 * size, 0, -1.5 * size).applyQuaternion(q).add(p);
        engines.setMatrixAt(i * 2 + (sgn > 0 ? 1 : 0), m.compose(ep, q, sc.setScalar(size * 0.16)));
      }
    }
    hulls.frustumCulled = engines.frustumCulled = false;
    const fleet = this.skyShips = new THREE.Group(); fleet.add(pts, hulls, engines);
    sky.add(fleet);
    // what is left of the enemy planet: a glowing core and a cloud of broken pieces
    const wreck = new THREE.Group(); wreck.position.set(-3600, 3900, -4300);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(330, 1), new THREE.MeshBasicMaterial({ color: '#ff5a2a', ...noFog })); wreck.add(core);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(620, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff8a4a', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, ...noFog })); wreck.add(halo);
    const CH = 150, chunks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#8a2c3c', ...noFog }), CH);
    for (let i = 0; i < CH; i++) {
      p.randomDirection().multiplyScalar(380 + Math.random() ** 0.6 * 1100); p.y *= 0.55;
      q.setFromEuler(e.set(Math.random() * 6, Math.random() * 6, 0));
      chunks.setMatrixAt(i, m.compose(p, q, sc.setScalar(25 + Math.random() * 110)));
    }
    chunks.frustumCulled = false; wreck.add(chunks);
    const ring = new THREE.Mesh(new THREE.RingGeometry(900, 1500, 48), new THREE.MeshBasicMaterial({ color: '#c96a4a', transparent: true, opacity: 0.22, side: THREE.DoubleSide, ...noFog }));
    ring.rotation.x = 1.2; ring.rotation.y = 0.4; wreck.add(ring);
    this.skyWreck = wreck;
    sky.add(wreck);
    this.scene.add(sky);
  }

  // PART 5: THE OUTCAST (Patrick). An Outcast mech drops out of the sky near you.
  spawnOutcastMech(hp, color) {
    const ref = this.mech && this.mech.piloted ? this.mech.pos : this.pilot && !this.pilot.dead ? this.pilot.pos : this.mech.pos, B = this.city.bound - 150;
    let x = ref.x, z = ref.z;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.28, d = 380 + Math.random() * 200;
      x = THREE.MathUtils.clamp(ref.x + Math.sin(a) * d, -B, B); z = THREE.MathUtils.clamp(ref.z + Math.cos(a) * d, -B, B);
      if (this.city.groundAt(x, z) > 2 && !(this.lava && this.lava.pools.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 20))) break;
    }
    const m = new OutcastMech(this, { x, z, hp, color });
    this.kaijus.push(m);
    return m;
  }

  // PART 5: an Outcast ship. It carries the last of the Tri Legion (Patrick: "the last of the Tri League").
  queueOutcastShip(n) {
    const cargo = [...Array(Math.max(0, Math.min(4, n)))].map(() => 'attacker');
    const ship = this.queueShip(cargo.length ? cargo : ['attacker']);
    if (!cargo.length) ship.cargo = [];
    ship.name = ship.name.replace('Dropship', 'Outcast Ship');
    ship.model.mats.hull.color.set('#7a1a20'); ship.model.mats.hull.emissive.set('#2a0808');
    if (this.nav.clear) this.nav.clear();
    this.hud.alert('AN OUTCAST SHIP IS COMING DOWN!', 5, true);
    this.nav.say('outcastShip', 'An Outcast ship! It is carrying the LAST of the Tri Legion tripods. Shoot the glowing core underneath it!', 3, 0);
    return ship;
  }

  // An alien ship comes down out of the sky and hovers near you, dropping tripods that are already awake.
  queueShip(cargo = ['attacker', 'attacker'], type = 'ship') {
    const ref = this.pilot && !this.pilot.dead ? this.pilot.pos : (this.mech ? this.mech.pos : new THREE.Vector3());
    const B = this.city.bound - 150;
    const a = this.view.yaw + (Math.random() - 0.5) * 1.6, d = 330 + Math.random() * 170;
    const x = THREE.MathUtils.clamp(ref.x + Math.sin(a) * d, -B, B), z = THREE.MathUtils.clamp(ref.z + Math.cos(a) * d, this.city.waterEdge + 120, B);
    const ship = new AlienShip(this, { type, x, z, cargo });
    this.kaijus.push(ship);
    audio.play('alarm');
    this.hud.alert(type === 'destroyer' ? 'STAR DESTROYER COMING DOWN' : type === 'mothership' ? 'THE MOTHERSHIP IS ENTERING THE ATMOSPHERE' : 'ALIEN SHIP ENTERING THE ATMOSPHERE', 5, true);
    this.nav.say(type === 'destroyer' ? 'destroyerWarn' : type === 'mothership' ? 'mothership' : 'shipWarn', type === 'destroyer' ? 'A Tri Legion Star Destroyer! Three prongs and a burning core. It fires a huge beam: get out of the red ring. Shoot the glowing blue core underneath it!' : type === 'mothership'
      ? 'That is the Mothership! It is enormous, and it is full of tripods. Aim for the glowing core underneath it!'
      : 'A ship is coming down out of orbit! Look up. It will drop tripods that are already awake. Shoot the glowing core underneath it!', 3, 0);
    return ship;
  }

  // Part 4: a human links with a kaiju, and it fights on our side (blue halo, green on the radar)
  spawnFriend(cat = 3) {
    const m = this.mech, a = Math.random() * 6.28, d = 130 + Math.random() * 70;
    const k = new Kaiju(this, { cat, x: m.pos.x + Math.cos(a) * d, z: m.pos.z + Math.sin(a) * d, from: 'ground', friendly: true });
    this.kaijus.push(k);
    this.hud.alert('KAIJU LINKED! IT IS ON YOUR SIDE', 4);
    this.nav.say('friend', `A pilot has linked minds with a kaiju! ${k.name} is fighting with us now. Look for the blue halo. You cannot hurt it, and it will not hurt you.`, 3, 0);
    return k;
  }

  // Part 4: a walker built by humans. It looks nothing like the alien ones, and it fights for us.
  spawnWalker() {
    const m = this.mech, a = Math.random() * 6.28, d = 150 + Math.random() * 90;
    const t = this.spawnAwake('guardian', m.pos.x + Math.cos(a) * d, m.pos.z + Math.sin(a) * d);
    this.nav.say('walker', `That white and yellow walker is ours! Humans built it. ${t.name} will fight the alien tripods with you.`, 2, 30);
    return t;
  }

  // Chapter 2 part 2: the truce. An alien tripod that fights on OUR side (blue lights, green on the radar).
  spawnAllyPod(type = 'attacker') {
    const m = this.mech, a = Math.random() * 6.28, d = 150 + Math.random() * 110, B = this.city.bound - 150;
    const t = this.spawnAwake(type, THREE.MathUtils.clamp(m.pos.x + Math.cos(a) * d, -B, B), THREE.MathUtils.clamp(m.pos.z + Math.sin(a) * d, this.city.waterEdge + 120, B), true);
    this.nav.say('allyPod', `${t.name} is on OUR side now! Look for the blue lights. You cannot hurt it, and it will not hurt you.`, 2, 40);
    return t;
  }

  // Chapter 2 part 2: a kaiju the Moon has corrupted. Bigger, faster, and it hits harder. It comes up near you.
  spawnMoonKaiju(cat = 3) {
    const m = this.mech, a = this.view.yaw + (Math.random() - 0.5) * 2.6, d = 300 + Math.random() * 200, B = this.city.bound - 150;
    const k = new Kaiju(this, { cat, x: THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z: THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, this.city.waterEdge + 120, B), from: 'ground', corrupt: true });
    this.kaijus.push(k);
    this.hud.alert(`MOON KAIJU: ${k.name.toUpperCase()}`, 4, true);
    this.nav.say('moonKaiju', `A Moon Kaiju! The Moon has corrupted it. See the orange glow? It is bigger and stronger than a normal one. Category ${cat}!`, 3, 20);
    this.shake(1.2, k.pos);
    return k;
  }

  // Part 4: the tripods' base under the Earth. Turns wherever you are into a cave, and puts the Core Reactor in it.
  enterCore(x, z) {
    this.scene.fog = new THREE.Fog('#2a0a0a', 180, 1500);
    this.scene.background = new THREE.Color('#12060a');
    if (this.city.sky) this.city.sky.visible = false;
    if (this.city.sun) this.city.sun.intensity *= 0.45;
    const cave = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1700, 32, 20), new THREE.MeshBasicMaterial({ color: '#1c0b0d', side: THREE.BackSide, fog: false }));
    dome.scale.y = 0.55; cave.add(dome);
    const lava = new THREE.MeshBasicMaterial({ color: '#ff6a2a', fog: false });
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 6.28, r = 380 + Math.random() * 1000, h = 500 + Math.random() * 500;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(6 + Math.random() * 10, 10 + Math.random() * 16, h, 7), lava);
      p.position.set(Math.cos(a) * r, h / 2 - 60, Math.sin(a) * r); cave.add(p);
    }
    cave.position.set(x, 0, z);
    this.scene.add(cave);
    this.scene.add(new THREE.HemisphereLight('#ff8a5a', '#3a1010', 1.1));
    this.reactor = new CoreReactor(this, { x, z });
    this.kaijus.push(this.reactor);
    return this.reactor;
  }

  // Part 5: we are on the aliens' own planet. Purple sky, a green shield overhead, and our Venture Stars above.
  enterAlienPlanet() {
    this.scene.fog = new THREE.Fog('#3a1f4a', 420, 3400);
    this.scene.background = new THREE.Color('#1a0d26');
    if (this.city.sky) this.city.sky.visible = false;
    if (this.city.sun) this.city.sun.color.set('#d8b8ff');
    this.scene.add(new THREE.HemisphereLight('#b48aff', '#1f4a3a', 0.9));
    const sky = this.sky = new THREE.Group();
    const noFog = { fog: false, depthWrite: false };
    const back = new THREE.Mesh(new THREE.SphereGeometry(8000, 24, 16), new THREE.MeshBasicMaterial({ color: '#241238', side: THREE.BackSide, ...noFog })); sky.add(back);
    // the shield: a green grid across the whole sky (it goes away when the generators are destroyed)
    this.shieldDome = new THREE.Mesh(new THREE.IcosahedronGeometry(6500, 3), new THREE.MeshBasicMaterial({ color: '#5affc0', wireframe: true, transparent: true, opacity: 0.35, ...noFog }));
    sky.add(this.shieldDome);
    // two moons
    const moons = this.skyWreck = new THREE.Group();
    for (const [x, y, z, r, c] of [[-3800, 3600, -3200, 520, '#c8b8e8'], [3000, 2600, -4600, 260, '#8affc0']]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: c, ...noFog })); m.position.set(x, y, z); moons.add(m); }
    sky.add(moons);
    // the Venture Stars, waiting overhead
    const stars = this.skyShips = new THREE.Group();
    const white = new THREE.MeshBasicMaterial({ color: '#dfe6f0', ...noFog }), blue = new THREE.MeshBasicMaterial({ color: '#5ac8ff', ...noFog });
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(160, 80, 760), white));
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(164, 14, 560), blue); stripe.position.y = -42; g.add(stripe);
      for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(200, 14, 260), white); w.position.set(sx * 170, -10, -220); g.add(w); }
      const a = i * 2.1 + 0.4;
      g.position.set(Math.cos(a) * 2300, 1500 + i * 260, Math.sin(a) * 2300); g.rotation.y = -a;
      stars.add(g);
    }
    sky.add(stars);
    this.scene.add(sky);
    // alien spires all over the land
    const spire = new THREE.MeshBasicMaterial({ color: '#7dffb0' }), spire2 = new THREE.MeshBasicMaterial({ color: '#b07dff' });
    const m = this.mech.pos;
    for (let i = 0; i < (this.lowPower ? 40 : 70); i++) {
      const a = Math.random() * 6.28, r = 260 + Math.random() * 1700, x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r, h = 60 + Math.random() * 240;
      if (Math.abs(x) > this.city.bound || Math.abs(z) > this.city.bound) continue;
      const c = new THREE.Mesh(new THREE.ConeGeometry(5 + Math.random() * 10, h, 5), i % 2 ? spire : spire2);
      c.position.set(x, this.city.groundAt(x, z) + h / 2 - 4, z); this.scene.add(c);
    }
  }

  // Chapter 2: Star Destroyers hang in the sky, and so does the Moon, which is alive. this.moonAwake (0 to 1) opens its eye.
  enterLegionSky() {
    const sky = this.sky = new THREE.Group();
    const noFog = { fog: false, depthWrite: false };
    const ships = this.skyShips = new THREE.Group();
    for (let i = 0; i < (this.lowPower ? 5 : 9); i++) {
      const d = buildStarDestroyer(1.6 + (i % 3) * 0.7);
      d.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.fog = false; } });
      const a = i * 0.7 + 0.3, r = 2600 + (i % 4) * 700;
      d.position.set(Math.cos(a) * r, 1900 + (i % 3) * 500, Math.sin(a) * r); d.rotation.x = Math.PI / 2; d.rotation.z = i;
      ships.add(d);
    }
    sky.add(ships);
    const moon = this.skyWreck = new THREE.Group();
    const ball = new THREE.Group(); ball.position.set(-2600, 3700, -3800);
    ball.add(new THREE.Mesh(new THREE.SphereGeometry(620, 32, 22), new THREE.MeshBasicMaterial({ color: '#c4c4d0', ...noFog })));
    const crater = new THREE.MeshBasicMaterial({ color: '#9a9aaa', ...noFog });
    for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new THREE.CircleGeometry(40 + Math.random() * 80, 14), crater); const d = new THREE.Vector3().randomDirection(); c.position.copy(d).multiplyScalar(623); c.lookAt(d.clone().multiplyScalar(1500)); ball.add(c); }
    const eye = this.moonEye = new THREE.Group();
    const white = new THREE.Mesh(new THREE.SphereGeometry(230, 24, 16), new THREE.MeshBasicMaterial({ color: '#ff8a2a', ...noFog })); white.scale.z = 0.2; eye.add(white); // an angry orange eye
    const pupil = this.moonPupil = new THREE.Mesh(new THREE.SphereGeometry(100, 16, 12), new THREE.MeshBasicMaterial({ color: '#12060a', ...noFog })); pupil.scale.set(0.5, 1, 0.3); pupil.position.z = 40; eye.add(pupil);
    const toYou = new THREE.Vector3(2600, -3700, 3800).normalize();
    eye.position.copy(toYou).multiplyScalar(600); eye.lookAt(toYou.clone().multiplyScalar(3000));
    ball.add(eye); moon.add(ball);
    this.moonBall = ball;
    sky.add(moon);
    this.scene.add(sky);
  }

  // The Moon is an ENEMY (Patrick, 2026-11-27). Its beam comes down from its eye onto a spot on the ground.
  // The mission shows a warning ring first; this is the moment it lands.
  moonBeam(x, z) {
    if (!this.moonBall) return;
    const to = new THREE.Vector3(x, this.city.groundAt(x, z) + 4, z);
    const from = this.moonBall.getWorldPosition(new THREE.Vector3()).sub(to).normalize().multiplyScalar(1400).add(to);
    for (let i = 0; i <= 26; i++) this.fx.glow(from.clone().lerp(to, i / 26), new THREE.Color('#ffb04a'), 70, 0.7);
    this.fx.explosion(to, 2); this.fx.flash(to, '#ffb04a', 12000, 0.4);
    this.city.damageArea(to, 45, 900, { source: 'tripod', force: 1.8 });
    audio.play('thunder', to, 1.3); this.shake(1.4, to);
    const m = this.mech;
    if (m && !m.dead && Math.hypot(m.pos.x - x, m.pos.z - z) < 40 + m.radius) m.takeDamage(42 * (m.mega > 1 ? 4 : 1), to);
    if (this.pilot && !this.pilot.dead && Math.hypot(this.pilot.pos.x - x, this.pilot.pos.z - z) < 32) this.pilot.takeDamage(20, to);
    for (const sc of this.scouts.list) if (!sc.dead && Math.hypot(sc.pos.x - x, sc.pos.z - z) < 45) this.scouts.hurt(sc, 200, to);
  }

  // Chapter 2 part 2 finale (Patrick, 2026-11-28): "the tripods shoot all their lasers at the Moon and destroy it".
  // Call every frame while they are firing: a beam from the top of every tripod on our side, up at the Moon.
  moonLasers(color, target = null) {
    if (!this.moonBall && !target) return;
    const moon = target || this.moonBall.getWorldPosition(new THREE.Vector3()), col = new THREE.Color(color), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const t of this.kaijus) {
      if (!t.isTripod || !t.friendly || t.dead) continue;
      a.set(t.pos.x, t.pos.y + t.height, t.pos.z);
      b.copy(moon).sub(a).normalize().multiplyScalar(1500).add(a);
      for (let i = 0; i <= 12; i++) this.fx.glow(a.clone().lerp(b, i / 12), col, 26 + i * 3, 0.12);
    }
    if (Math.random() < 0.2) audio.play('thunder', this.mech.pos, 0.5);
    this.shake(0.25, this.mech.pos);
  }

  // ...and the Moon breaks into pieces that drift apart in the sky.
  destroyMoon(pieces = 40) {
    if (!this.moonBall || this.moonGone) return;
    this.moonGone = true;
    const ball = this.moonBall, at = ball.position.clone();
    ball.visible = false;
    const mat = new THREE.MeshBasicMaterial({ color: '#c4c4d0', fog: false, depthWrite: false }), hot = new THREE.MeshBasicMaterial({ color: '#ff8a2a', fog: false, depthWrite: false });
    this.moonBits = [];
    const n = Math.max(10, Math.min(this.lowPower ? 40 : 80, Math.round(+pieces) || 40));
    for (let i = 0; i < n; i++) {
      const bit = new THREE.Mesh(new THREE.DodecahedronGeometry(60 + Math.random() * 170, 0), i % 5 === 0 ? hot : mat);
      const d = new THREE.Vector3().randomDirection();
      bit.position.copy(at).addScaledVector(d, 150 + Math.random() * 250);
      bit.userData.v = d.multiplyScalar(90 + Math.random() * 260); bit.userData.s = new THREE.Vector3().randomDirection();
      ball.parent.add(bit); this.moonBits.push(bit);
    }
    const cam = this.camera.position, near = at.clone().normalize().multiplyScalar(1300).add(cam);
    this.fx.flash(near, '#fff2c8', 60000, 1.2);
    for (let i = 0; i < 8; i++) this.fx.glow(near.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(120)), new THREE.Color('#ffd28a'), 320, 1.6);
    audio.play('thunder', this.mech.pos, 1.6); audio.play('uiBig');
    this.shake(2.2, this.mech.pos);
    this.hud.alert('THE MOON IS DESTROYED!', 6, true);
  }

  // The very end of chapter 2 part 2 (Patrick, 2026-11-28): "make the sky show all of the planets. At the end
  // the planets wake up, and the Earth." Seven planets grow into the sky, then open one eye each, one after another.
  wakePlanets(eyeColor = '#ffffff') {
    if (!this.sky || this.planets) return;
    const noFog = { fog: false, depthWrite: false };
    let eyeCol = '#ffffff'; try { eyeCol = '#' + new THREE.Color(eyeColor).getHexString(); } catch (e) { /* keep white */ }
    const LIST = [ // name, colour, size, where in the sky (angle, height), ring?
      ['Mercury', '#9a8f86', 150, 0.4, 1500], ['Venus', '#e8c98a', 230, 1.25, 2300], ['Mars', '#c8522e', 200, 2.1, 1700],
      ['Jupiter', '#d8a878', 520, 3.0, 3000], ['Saturn', '#e2cf9a', 430, 3.95, 2400, true], ['Uranus', '#9fe3e6', 300, 4.8, 1900], ['Neptune', '#3f63d8', 290, 5.6, 2700],
    ];
    this.planets = [];
    LIST.forEach(([name, col, R, ang, h, ring], i) => {
      const p = new THREE.Group();
      p.position.set(Math.cos(ang) * 4300, h, Math.sin(ang) * 4300);
      p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.position.clone().negate().normalize()); // its face (+z) looks at you
      p.add(new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), new THREE.MeshBasicMaterial({ color: col, ...noFog })));
      if (name === 'Jupiter') for (const y of [-0.35, 0.1, 0.5]) { const band = new THREE.Mesh(new THREE.TorusGeometry(R * Math.sqrt(1 - y * y) * 1.004, R * 0.06, 6, 40), new THREE.MeshBasicMaterial({ color: '#a8683a', ...noFog })); band.rotation.x = Math.PI / 2; band.position.y = y * R; p.add(band); }
      if (ring) { const rg = new THREE.Mesh(new THREE.RingGeometry(R * 1.3, R * 2.1, 48), new THREE.MeshBasicMaterial({ color: '#cbb98a', side: THREE.DoubleSide, transparent: true, opacity: 0.8, ...noFog })); rg.rotation.x = Math.PI / 2 - 0.35; p.add(rg); }
      const eye = new THREE.Group();
      const white = new THREE.Mesh(new THREE.SphereGeometry(R * 0.4, 20, 14), new THREE.MeshBasicMaterial({ color: eyeCol, ...noFog })); white.scale.z = 0.2; eye.add(white);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(R * 0.17, 14, 10), new THREE.MeshBasicMaterial({ color: '#12060a', ...noFog })); pupil.scale.set(0.5, 1, 0.3); pupil.position.z = R * 0.07; eye.add(pupil);
      eye.position.z = R * 0.97; eye.scale.y = 0.02; p.add(eye);
      const mouth = new THREE.Mesh(new THREE.SphereGeometry(R * 0.5, 20, 12), new THREE.MeshBasicMaterial({ color: '#1a0508', ...noFog })); // it opens when the planet gets hungry
      mouth.scale.set(1, 0.02, 0.2); mouth.position.set(0, -R * 0.55, R * 0.8); p.add(mouth);
      p.traverse((o) => { if (o.isMesh) o.renderOrder = 3; }); p.children[0].renderOrder = 2; pupil.renderOrder = 4; // no depth in the sky, so say what is in front
      p.scale.setScalar(0.001);
      this.sky.add(p);
      this.planets.push({ name, p, eye, pupil, mouth, R, col, base: p.position.clone(), near: 0, squash: 1, t: -i * 1.1 }); // they show up, and wake up, one after another
    });
    this.hud.alert('LOOK UP! THE PLANETS!', 5, true);
  }

  // ---- Chapter 3: THE HUNGRY PLANETS (Patrick, 2026-11-28)
  planetByName(name) { return this.planets && this.planets.find((q) => q.name === name); }

  // a planet breaks into pieces of its own colour
  shatterPlanet(q) {
    if (!q || q.gone) return;
    q.gone = true; q.p.visible = false;
    const mat = new THREE.MeshBasicMaterial({ color: q.col, fog: false, depthWrite: false });
    this.moonBits = this.moonBits || [];
    const size = q.R * q.p.scale.x;
    for (let i = 0; i < (this.lowPower ? 12 : 22); i++) {
      const bit = new THREE.Mesh(new THREE.DodecahedronGeometry(size * (0.12 + Math.random() * 0.25), 0), mat);
      const d = new THREE.Vector3().randomDirection();
      bit.position.copy(q.p.position).addScaledVector(d, size * 0.4);
      bit.userData.v = d.multiplyScalar(60 + Math.random() * 200); bit.userData.s = new THREE.Vector3().randomDirection();
      this.sky.add(bit); this.moonBits.push(bit);
    }
    const near = q.p.position.clone().normalize().multiplyScalar(1300).add(this.camera.position);
    this.fx.flash(near, '#fff2c8', 60000, 1.0);
    for (let i = 0; i < 6; i++) this.fx.glow(near.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(140)), new THREE.Color(q.col), 300, 1.4);
    audio.play('thunder', this.mech.pos, 1.6); this.shake(1.8, this.mech.pos);
  }

  // "the rocky planets get destroyed by a nuke": the rocket's trail goes up from beside you
  nukeTrail(q) {
    const from = new THREE.Vector3(this.mech.pos.x + 80, this.mech.pos.y + 10, this.mech.pos.z + 80);
    const to = q.p.getWorldPosition(new THREE.Vector3()).sub(from).normalize().multiplyScalar(1500).add(from);
    for (let i = 0; i <= 30; i++) this.fx.glow(from.clone().lerp(to, i / 30), new THREE.Color(i % 2 ? '#fff2a8' : '#ff9a3a'), 30 + i, 0.5 + i * 0.03);
    this.fx.explosion(from, 1.5); audio.play('uiBig');
    this.hud.alert(`NUKE LAUNCHED AT ${q.name.toUpperCase()}!`, 4, true);
  }

  // "for the gas giants a hand comes and grabs it then destroys it"
  handGrab(q, color = '#2f8f5a') {
    if (!q || q.gone || q.hand) return;
    let col = '#2f8f5a'; try { col = '#' + new THREE.Color(color).getHexString(); } catch (e) { /* keep green */ }
    const mat = new THREE.MeshBasicMaterial({ color: col, fog: false, depthWrite: false }), dark = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.7), fog: false, depthWrite: false });
    const g = new THREE.Group(), R = q.R;
    g.quaternion.copy(q.p.quaternion);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(R * 2.3, R * 2.3, R * 0.6), mat); palm.position.z = -R * 1.25; g.add(palm);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(R * 1.3, R * 9, R * 0.6), dark); arm.position.set(0, -R * 5.6, -R * 1.25); g.add(arm);
    const fingers = [];
    for (let i = 0; i < 5; i++) {
      const piv = new THREE.Group(), thumb = i === 4;
      const f = new THREE.Mesh(new THREE.BoxGeometry(R * 0.5, R * 2.2, R * 0.5), i % 2 ? dark : mat); f.position.y = R * 1.1; piv.add(f);
      if (thumb) { piv.position.set(R * 1.3, -R * 0.4, -R * 1.25); piv.rotation.z = -1.1; } else piv.position.set((i - 1.5) * R * 0.6, R * 1.15, -R * 1.25);
      g.add(piv); fingers.push(piv);
    }
    palm.renderOrder = 1; arm.renderOrder = 1; for (const f of fingers) f.children[0].renderOrder = 5; // palm behind the planet, fingers in front
    this.sky.add(g);
    q.hand = { g, fingers, t: 0 };
    this.hud.alert(`A GIANT HAND IS GRABBING ${q.name.toUpperCase()}!`, 5, true);
  }

  updateHand(q, big, dt) {
    const h = q.hand; h.t += dt;
    const u = h.t, target = q.p.position, start = _handFrom.copy(target); start.y -= 4200;
    const a = u < 2.5 ? u / 2.5 : u > 4.6 ? Math.max(0, 1 - (u - 4.6) / 1.8) : 1;
    h.g.position.lerpVectors(start, target, a * a * (3 - 2 * a));
    h.g.scale.setScalar(big);
    const close = THREE.MathUtils.clamp((u - 2.5) / 1.1, 0, 1);
    for (const f of h.fingers) f.rotation.x = close * 1.5;
    q.squash = 1 - THREE.MathUtils.clamp((u - 3.3) / 0.9, 0, 1) * 0.6; // the planet gets squeezed
    if (u > 4.2 && !q.gone) this.shatterPlanet(q);
    if (u > 6.5) { this.sky.remove(h.g); q.hand = null; }
  }

  // "and some moons hit the earth": one of the crushed giant's moons lands where the ring was
  moonStrike(x, z) {
    const to = new THREE.Vector3(x, this.city.groundAt(x, z) + 4, z);
    const from = to.clone().add(new THREE.Vector3(500, 1300, -400));
    for (let i = 0; i <= 22; i++) this.fx.glow(from.clone().lerp(to, i / 22), new THREE.Color(i % 3 ? '#c4c4d0' : '#ff9a3a'), 46, 0.6);
    this.fx.explosion(to, 2.4); this.fx.flash(to, '#ffd28a', 14000, 0.4);
    this.city.damageArea(to, 50, 1000, { source: 'tripod', force: 2 });
    audio.play('thunder', to, 1.3); this.shake(1.6, to);
    const m = this.mech;
    if (m && !m.dead && Math.hypot(m.pos.x - x, m.pos.z - z) < 44 + m.radius) m.takeDamage(40 * (m.mega > 1 ? 4 : 1), to);
    if (this.pilot && !this.pilot.dead && Math.hypot(this.pilot.pos.x - x, this.pilot.pos.z - z) < 34) this.pilot.takeDamage(20, to);
    for (const sc of this.scouts.list) if (!sc.dead && Math.hypot(sc.pos.x - x, sc.pos.z - z) < 48) this.scouts.hurt(sc, 200, to);
  }

  spawnPlanetTitan(name, color) {
    const m = this.mech, a = this.view.yaw + (Math.random() - 0.5) * 1.6, d = 340 + Math.random() * 160, B = this.city.bound - 150;
    const k = new Kaiju(this, { cat: 5, x: THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z: THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, this.city.waterEdge + 120, B), from: 'ground', titan: { name, color } });
    this.kaijus.push(k);
    this.hud.alert(`PLANET TITAN: ${k.name.toUpperCase()}`, 5, true);
    this.nav.say('titan_' + name, `A Planet Titan! It is made out of the pieces of ${name}. It is as strong as the biggest kaiju. Get it!`, 3, 0);
    this.shake(1.6, k.pos);
    return k;
  }

  // ---- Chapter 4: THE GALAXY WAKES UP (Patrick, 2026-11-28): "the galaxy wakes up and everything in it"
  wakeGalaxy(count = 30, color = '#ffffff') {
    if (!this.sky || this.starEyes) return;
    const noFog = { fog: false, depthWrite: false };
    let col = '#ffffff'; try { col = '#' + new THREE.Color(color).getHexString(); } catch (e) { /* keep white */ }
    const n = Math.max(5, Math.min(this.lowPower ? 30 : 60, Math.round(+count) || 30));
    const starMat = new THREE.MeshBasicMaterial({ color: col, ...noFog }), dark = new THREE.MeshBasicMaterial({ color: '#12060a', ...noFog });
    this.starEyes = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, up = 0.18 + Math.random() * 0.75, R = 40 + Math.random() * 70;
      const g = new THREE.Group();
      g.position.set(Math.cos(a) * Math.sqrt(1 - up * up), up, Math.sin(a) * Math.sqrt(1 - up * up)).multiplyScalar(5200);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), g.position.clone().negate().normalize());
      const s = new THREE.Mesh(new THREE.SphereGeometry(R, 14, 10), starMat); s.scale.z = 0.25; s.renderOrder = 2; g.add(s);
      const p = new THREE.Mesh(new THREE.SphereGeometry(R * 0.4, 10, 8), dark); p.scale.set(0.5, 1, 0.3); p.position.z = R * 0.2; p.renderOrder = 3; g.add(p);
      g.scale.y = 0.02;
      this.sky.add(g); this.starEyes.push({ g, t: -1 - i * 0.25 });
    }
    // and the galaxy itself: a giant spiral with an eye in the middle
    const disc = this.galaxyDisc = new THREE.Group();
    [['#5a3aa8', 700, 1200], ['#9a6aff', 380, 700], ['#ffd8f0', 0, 380]].forEach(([c, r0, r1], i) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.75, ...noFog })); m.renderOrder = 1 + i * 0.1; disc.add(m); });
    for (let i = 0; i < 4; i++) { const arm = new THREE.Mesh(new THREE.TorusGeometry(820, 60, 6, 20, 1.6), new THREE.MeshBasicMaterial({ color: '#d8c8ff', ...noFog })); arm.rotation.z = i * 1.57; arm.renderOrder = 1.5; disc.add(arm); }
    const holder = new THREE.Group(); holder.position.set(2500, 3500, -3200);
    holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), holder.position.clone().negate().normalize());
    holder.add(disc);
    const eye = new THREE.Group();
    const w = new THREE.Mesh(new THREE.SphereGeometry(260, 20, 14), starMat); w.scale.z = 0.2; w.renderOrder = 2; eye.add(w);
    const pp = new THREE.Mesh(new THREE.SphereGeometry(110, 14, 10), dark); pp.scale.set(0.5, 1, 0.3); pp.position.z = 45; pp.renderOrder = 3; eye.add(pp);
    eye.position.z = 30; eye.scale.y = 0.02; holder.add(eye);
    this.sky.add(holder); this.starEyes.push({ g: eye, t: -n * 0.25 - 3 }); // the galaxy opens its eye last
    this.hud.alert('THE STARS ARE OPENING THEIR EYES!', 5, true);
  }

  spawnStarKaiju(cat = 3, color = '#ffffff', label = 'Star') {
    const m = this.mech, a = this.view.yaw + (Math.random() - 0.5) * 2.2, d = 320 + Math.random() * 180, B = this.city.bound - 150;
    let col = '#ffffff'; try { col = '#' + new THREE.Color(color).getHexString(); } catch (e) { /* keep white */ }
    const k = new Kaiju(this, { cat, x: THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z: THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, this.city.waterEdge + 120, B), from: 'ground', star: { color: col, label } });
    this.kaijus.push(k);
    this.hud.alert(`${label.toUpperCase()} KAIJU: ${k.name.toUpperCase()}`, 4, true);
    if (label === 'Wild') this.nav.say('wildKaiju', `A wild Hundun beast! This planet has its own monsters. Category ${cat}!`, 3, 25);
    else if (label === 'Star') this.nav.say('starKaiju', `A Star Kaiju! It fell out of the sky, and it is made of starlight. Category ${cat}!`, 3, 25);
    else this.nav.say('voidKaiju', `A Void Kaiju! It fell out of the black hole. Category ${cat}!`, 3, 25);
    this.shake(1.2, k.pos);
    return k;
  }

  // "the black hole comes": a black ball with a glowing ring. this.blackHole.k (0 to 1 and beyond) is how big it looks.
  blackHoleStart(color = '#ff9a3a', at = null) {
    if (!this.sky || this.blackHole) return;
    const noFog = { fog: false, depthWrite: false };
    let col = '#ff9a3a'; try { col = '#' + new THREE.Color(color).getHexString(); } catch (e) { /* keep orange */ }
    const g = new THREE.Group();
    if (at) g.position.copy(at); else g.position.set(-2000, 2700, -3300);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), g.position.clone().negate().normalize());
    const ring = new THREE.Mesh(new THREE.RingGeometry(520, 1050, 48), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.85, ...noFog })); ring.renderOrder = 6; g.add(ring);
    const rim = new THREE.Mesh(new THREE.RingGeometry(470, 540, 48), new THREE.MeshBasicMaterial({ color: '#fff2c8', side: THREE.DoubleSide, ...noFog })); rim.renderOrder = 7; g.add(rim);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(480, 28, 20), new THREE.MeshBasicMaterial({ color: '#000000', ...noFog })); ball.renderOrder = 8; g.add(ball);
    for (let i = 0; i < 10; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(60, 14, 4), new THREE.MeshBasicMaterial({ color: '#fff2c8', ...noFog })); const a = i * 0.63; st.position.set(Math.cos(a) * 800, Math.sin(a) * 800, 0); st.rotation.z = a + 1.57; st.renderOrder = 7; ring.add(st); }
    g.scale.setScalar(0.01);
    this.sky.add(g);
    this.blackHole = { g, ring, k: 0.05 };
  }

  // chapter 6: the black hole in Pandora's sky. size 1 is the first time you see it; it gets bigger every mission.
  showBlackHole(size) {
    this.blackHoleStart(GALAXY.blackHoleColor, new THREE.Vector3(-700, 3000, 3700));
    const grow = Number.isFinite(+BLACK_HOLE.growEachMission) && +BLACK_HOLE.growEachMission > 0 ? Math.min(3, +BLACK_HOLE.growEachMission) : 1;
    if (this.blackHole) this.blackHole.k = Math.min(3.2, 0.5 + (size - 1) * 0.45 * grow);
  }

  // ---- Chapter 7: THE ANTI BLACK HOLE RING (Patrick, 2026-11-28: "humans took one year to make anti black hole
  // ring. Humans made antimatter to shoot the black hole."). A giant ring standing up beside the town.
  // progress 0 to 1 is how much of the circle is built.
  buildRing(progress = 1) {
    const c = this.city.places.base, x = c.x + 250, z = c.z - 210, y = this.city.groundAt(x, z);
    const col = (v, d) => { try { return new THREE.Color(v); } catch (e) { return new THREE.Color(d); } };
    if (!this.ring) {
      const g = new THREE.Group(); g.position.set(x, y, z);
      const metal = new THREE.MeshStandardMaterial({ color: '#dfe6f0', metalness: 0.5, roughness: 0.4 });
      const foot = new THREE.Mesh(new THREE.BoxGeometry(150, 26, 70), new THREE.MeshStandardMaterial({ color: '#39404e', metalness: 0.6, roughness: 0.5 })); foot.position.y = 13; g.add(foot);
      for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(9, 14, 60, 8), metal); leg.position.set(sx * 50, 50, 0); g.add(leg); }
      const glowMat = new THREE.MeshStandardMaterial({ color: col(ANTI_RING.ringColor, '#5ac8ff'), emissive: col(ANTI_RING.ringColor, '#5ac8ff'), emissiveIntensity: 1.2, metalness: 0.3, roughness: 0.4 });
      const hoop = new THREE.Mesh(new THREE.BufferGeometry(), glowMat); hoop.position.y = 230; g.add(hoop);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(150, 40), new THREE.MeshBasicMaterial({ color: col(ANTI_RING.beamColor, '#ff5af0'), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); disc.position.y = 230; g.add(disc);
      // it faces the black hole (or straight ahead if there is none yet)
      const h = this.blackHole ? this.blackHolePos() : new THREE.Vector3(x - 700, 0, z + 3700);
      g.rotation.y = Math.atan2(h.x - x, h.z - z);
      this.scene.add(g);
      this.ring = { g, hoop, disc, step: -1, x, z, y: y + 230 };
    }
    const step = Math.round(Math.max(0, Math.min(1, progress)) * 20);
    if (step !== this.ring.step) {
      this.ring.step = step;
      this.ring.hoop.geometry.dispose();
      this.ring.hoop.geometry = new THREE.TorusGeometry(160, 16, 10, 48, Math.max(0.01, (step / 20) * Math.PI * 2)).rotateZ(-Math.PI / 2); // it grows round from the bottom
    }
    return this.ring;
  }

  // the Antimatter Lab: a dome with glowing tanks, a little way from the town
  buildLab() {
    const c = this.city.places.base, x = c.x - 400, z = c.z - 170;
    this.addSpaceBuilding('dome', x, z);
    const tanks = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(ANTI_RING.beamColor || '#ff5af0') });
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.CapsuleGeometry(9, 26, 4, 10), mat); t.position.set(70 + i * 26, 24, 0); tanks.add(t); }
    tanks.position.set(x, this.city.groundAt(x, z), z);
    this.scene.add(tanks);
    this.labAt = { x, z };
    return this.labAt;
  }

  // how charged the ring looks (0 to 1): the inside fills with antimatter glow
  ringCharge(k) { if (this.ring) this.ring.disc.material.opacity = Math.max(0, Math.min(0.85, k * 0.85)); }

  // call every frame while it fires: an antimatter beam from the middle of the ring to the black hole
  ringFire() {
    if (!this.ring || !this.blackHole) return;
    const a = new THREE.Vector3(this.ring.x, this.ring.y, this.ring.z), b = this.blackHolePos().sub(a).normalize().multiplyScalar(1700).add(a);
    const c1 = new THREE.Color(ANTI_RING.beamColor || '#ff5af0'), c2 = new THREE.Color('#ffffff');
    for (let i = 0; i <= 26; i++) this.fx.glow(a.clone().lerp(b, i / 26), i % 3 ? c1 : c2, 60 + (i % 4) * 14, 0.14);
    if (Math.random() < 0.25) audio.play('thunder', this.mech.pos, 0.6);
    this.shake(0.5, this.mech.pos);
  }

  // the black hole is gone: one huge flash
  blackHoleGone() {
    if (!this.blackHole) return;
    const near = this.blackHolePos().sub(this.camera.position).normalize().multiplyScalar(1300).add(this.camera.position);
    // "Ending: black hole goes supernova" (Patrick): shells of light burst out of where it was and fill the sky
    const at = this.blackHole.g.position.clone(), big = this.blackHole.g.scale.x;
    this.novaAt = at.clone();
    const nova = new THREE.Group(); nova.position.copy(at);
    const shells = [['#ffffff', 1], [ANTI_RING.beamColor || '#ff5af0', 0.8], ['#ffd23a', 0.62], ['#5ac8ff', 0.46]].map(([c, k]) => {
      let cc = '#ffffff'; try { cc = '#' + new THREE.Color(c).getHexString(); } catch (e) { /* white */ }
      const m = new THREE.Mesh(new THREE.SphereGeometry(480 * k, 28, 20), new THREE.MeshBasicMaterial({ color: cc, transparent: true, opacity: 0.9, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.renderOrder = 9; nova.add(m); return m;
    });
    for (let i = 0; i < 14; i++) { const ray = new THREE.Mesh(new THREE.ConeGeometry(60, 1800, 5), new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: 0.8, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().randomDirection()); ray.translateY(900); ray.renderOrder = 9; nova.add(ray); shells.push(ray); }
    this.sky.add(nova);
    this.nova = { g: nova, parts: shells, t: 0, k0: Math.max(0.4, big) };
    this.blackHole.g.visible = false; this.blackHole = null;
    this.fx.flash(near, '#ffffff', 90000, 1.6);
    for (let i = 0; i < 10; i++) this.fx.glow(near.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(200)), new THREE.Color(ANTI_RING.beamColor || '#ff5af0'), 380, 1.8);
    audio.play('thunder', this.mech.pos, 1.8); audio.play('uiBig'); this.shake(2.4, this.mech.pos);
    this.hud.alert('SUPERNOVA! THE BLACK HOLE IS BLOWING UP!', 7, true);
  }

  // The very end of chapter 7 (Patrick, 2026-11-28): "the black hole core makes a new earth". A blue and green
  // world grows out of the spot where the black hole blew up.
  newEarth() {
    if (!this.sky || this.newEarthG || !this.novaAt) return;
    const noFog = { fog: false, depthWrite: false };
    const g = new THREE.Group(); g.position.copy(this.novaAt);
    const sea = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 22), new THREE.MeshBasicMaterial({ color: '#2a6ad8', ...noFog })); sea.renderOrder = 10; g.add(sea);
    const land = new THREE.MeshBasicMaterial({ color: '#3aa85a', ...noFog }), cloud = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, ...noFog });
    for (let i = 0; i < 9; i++) { const d = new THREE.Vector3().randomDirection(); const l = new THREE.Mesh(new THREE.SphereGeometry(120 + Math.random() * 130, 10, 8), land); l.position.copy(d).multiplyScalar(480); l.renderOrder = 11; g.add(l); }
    for (let i = 0; i < 6; i++) { const d = new THREE.Vector3().randomDirection(); const c = new THREE.Mesh(new THREE.SphereGeometry(70 + Math.random() * 80, 8, 6), cloud); c.position.copy(d).multiplyScalar(560); c.scale.y = 0.4; c.renderOrder = 12; g.add(c); }
    g.scale.setScalar(0.001);
    this.sky.add(g);
    this.newEarthG = { g, t: 0 };
    this.hud.alert('THE CORE IS TURNING INTO A NEW EARTH!', 7, true);
  }

  // "the person with the hand comes to eat" Hundun: the owner of the giant hand that crushed the gas giants.
  // A head as big as the sky rises over the edge of the world, its mouth opens, and its hand comes up beside it.
  giantComes() {
    if (!this.sky || this.giant) return;
    const noFog = { fog: false, depthWrite: false };
    const col = (v, d) => { try { return new THREE.Color(v); } catch (e) { return new THREE.Color(d); } };
    const skinC = col(HUNGRY.handColor, '#2f8f5a');
    const skin = new THREE.MeshBasicMaterial({ color: skinC, ...noFog }), dark = new THREE.MeshBasicMaterial({ color: skinC.clone().multiplyScalar(0.7), ...noFog });
    const mk = (geo, mat, order, parent) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; parent.add(m); return m; };
    const g = new THREE.Group();
    // away from where the new Earth is, so you can see both
    const side = this.novaAt ? Math.atan2(this.novaAt.x, this.novaAt.z) + 2.2 : 0;
    g.position.set(Math.sin(side) * 4300, -3200, Math.cos(side) * 4300);
    g.rotation.y = Math.atan2(-g.position.x, -g.position.z); // it faces you
    const R = 1500;
    mk(new THREE.SphereGeometry(R, 32, 22), skin, 13, g);
    for (const sx of [-1, 1]) {
      const eye = mk(new THREE.SphereGeometry(R * 0.2, 16, 12), new THREE.MeshBasicMaterial({ color: col(GIANT.eyeColor, '#ffffff'), ...noFog }), 14, g); eye.position.set(sx * R * 0.38, R * 0.3, R * 0.86); eye.scale.z = 0.3;
      const pupil = mk(new THREE.SphereGeometry(R * 0.08, 10, 8), new THREE.MeshBasicMaterial({ color: '#12060a', ...noFog }), 15, g); pupil.position.set(sx * R * 0.38, R * 0.3, R * 0.93);
      const brow = mk(new THREE.BoxGeometry(R * 0.5, R * 0.09, R * 0.1), dark, 15, g); brow.position.set(sx * R * 0.38, R * 0.56, R * 0.84); brow.rotation.z = -sx * 0.35; // angry eyebrows
    }
    const jaw = new THREE.Group(); jaw.position.set(0, -R * 0.32, R * 0.9); g.add(jaw);
    const mouth = mk(new THREE.SphereGeometry(R * 0.5, 18, 12), new THREE.MeshBasicMaterial({ color: '#2a0508', ...noFog }), 14, jaw); mouth.scale.set(1, 0.7, 0.2);
    const n = Math.max(2, Math.min(16, Math.round(+GIANT.teeth) || 8)), tooth = new THREE.MeshBasicMaterial({ color: '#f4eedc', ...noFog });
    for (let i = 0; i < n; i++) { const up = i % 2 === 0, t = mk(new THREE.ConeGeometry(R * 0.05, R * 0.2, 4), tooth, 15, jaw); t.position.set((Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2) * R * 0.16, up ? R * 0.24 : -R * 0.24, R * 0.06); if (up) t.rotation.z = Math.PI; }
    jaw.scale.y = 0.15;
    // the hand: the same shape that grabbed the gas giants, coming up beside the head
    const hand = new THREE.Group(); hand.position.set(-R * 1.7, 0, R * 0.5);
    mk(new THREE.BoxGeometry(R * 0.9, R * 0.9, R * 0.25), skin, 16, hand);
    mk(new THREE.BoxGeometry(R * 0.5, R * 3, R * 0.25), dark, 15, hand).position.y = -R * 1.9;
    for (let i = 0; i < 4; i++) mk(new THREE.BoxGeometry(R * 0.18, R * 0.8, R * 0.2), i % 2 ? dark : skin, 16, hand).position.set((i - 1.5) * R * 0.24, R * 0.82, 0);
    mk(new THREE.BoxGeometry(R * 0.18, R * 0.6, R * 0.2), skin, 16, hand).position.set(R * 0.6, R * 0.1, 0);
    g.add(hand);
    this.sky.add(g);
    this.giant = { g, jaw, hand, handY: R * 0.5, t: 0, y0: -3200, y1: 900 };
    let name = String(GIANT.name || 'THE GIANT').slice(0, 30).toUpperCase();
    this.hud.alert(`${name} HAS COME TO EAT HUNDUN!`, 9, true);
    audio.play('rumble'); audio.play('alarm');
    return name;
  }

  // ---- Chapter 8: REALITY'S CALLING (Patrick, 2026-12-05). Unkhon is in the sky over Hundun, the new Earth is
  // up there too, and a desperate call goes out to other realities for help.
  unkhonSky() {
    if (!this.sky) return;
    if (!this.novaAt) this.novaAt = new THREE.Vector3(-700, 3000, 3700);
    if (!this.newEarthG) { this.newEarth(); if (this.newEarthG) this.newEarthG.t = 99; }
    if (!this.giant) { this.giantComes(); if (this.giant) this.giant.t = 99; }
  }

  // Unkhon's monsters: Patrick said "wait and see", so these are a surprise. Unkhon spits them out of his mouth
  // and they land with a crash: GULPERS, glowing the colour in REALITY.monsterColor.
  spawnGulper(cat = 3) {
    const k = this.spawnStarKaiju(cat, REALITY.monsterColor || '#ff3a8a', 'Gulper');
    if (this.giant && this.giant.g.visible) {
      const from = this.giant.jaw.getWorldPosition(new THREE.Vector3()), to = k.pos.clone().setY(k.pos.y + 40);
      let col = new THREE.Color('#ff3a8a'); try { col = new THREE.Color(REALITY.monsterColor); } catch (e) { /* pink */ }
      for (let i = 0; i <= 24; i++) this.fx.glow(from.clone().lerp(to, i / 24), col, 70 - i * 2, 0.9);
    }
    this.nav.say('gulper', `Unkhon spat something out of his mouth! It is a GULPER, one of his monsters. Category ${cat}!`, 3, 25);
    return k;
  }

  // a glowing portal in the sky: the doorway between realities
  openPortal() {
    if (!this.sky || this.portal) return;
    let col = '#7dffea'; try { col = '#' + new THREE.Color(REALITY.portalColor).getHexString(); } catch (e) { /* keep */ }
    const noFog = { fog: false, depthWrite: false };
    const g = new THREE.Group(); g.position.set(1900, 1500, -2600);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), g.position.clone().negate().normalize());
    const ring = new THREE.Mesh(new THREE.TorusGeometry(520, 60, 10, 48), new THREE.MeshBasicMaterial({ color: col, ...noFog })); ring.renderOrder = 6; g.add(ring);
    const inside = new THREE.Mesh(new THREE.CircleGeometry(500, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...noFog })); inside.renderOrder = 5; g.add(inside);
    g.scale.setScalar(0.01);
    this.sky.add(g);
    this.portal = { g, ring, t: 0 };
    this.hud.alert('A PORTAL TO ANOTHER REALITY IS OPENING!', 5, true);
    audio.play('uiBig');
  }

  // capital ships from other realities fly out of the portal and hang in Hundun's sky. now = already there.
  capitalShips(n = 3, now = false) {
    if (!this.sky) return;
    this.openPortal(); if (now && this.portal) this.portal.t = 99;
    if (this.capShips) return;
    const noFog = { fog: false, depthWrite: false };
    const list = [];
    const hulls = ['#8a96aa', '#c9b27a', '#6a8a7a', '#9a7ab8'], lights = ['#38d8ff', '#ffe14a', '#7dff5a', '#ff7df0'];
    for (let i = 0; i < n; i++) {
      const sh = new THREE.Group();
      const hull = new THREE.MeshBasicMaterial({ color: hulls[i % 4], ...noFog }), dark = new THREE.MeshBasicMaterial({ color: '#3a3f4a', ...noFog }), lit = new THREE.MeshBasicMaterial({ color: lights[i % 4], ...noFog });
      const mk = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.renderOrder = 4; sh.add(m); return m; };
      mk(new THREE.BoxGeometry(120, 50, 520), hull, 0, 0, 0);                   // the long body
      mk(new THREE.ConeGeometry(60, 160, 4), hull, 0, 0, 340).rotation.x = Math.PI / 2; // the nose
      mk(new THREE.BoxGeometry(60, 70, 90), dark, 0, 55, -150);                 // the bridge
      mk(new THREE.BoxGeometry(300, 14, 120), dark, 0, -10, -120);              // wings
      for (const sx of [-1, 0, 1]) mk(new THREE.CylinderGeometry(22, 22, 20, 10), lit, sx * 40, 0, -265).rotation.x = Math.PI / 2; // engines
      for (let w = 0; w < 6; w++) mk(new THREE.BoxGeometry(124, 6, 14), lit, 0, 8, -200 + w * 80); // window stripes
      const at = new THREE.Vector3(-1400 + i * 1300, 1000 + (i % 2) * 350, -1900 + (i % 2) * 500);
      sh.position.copy(now ? at : this.portal.g.position);
      sh.lookAt(at.clone().add(new THREE.Vector3(0, 0, 1)));
      sh.scale.setScalar(now ? 1 : 0.2);
      this.sky.add(sh);
      list.push({ g: sh, from: this.portal.g.position.clone(), at, t: now ? 99 : -i * 2.5 });
    }
    this.capShips = list;
    if (!now) this.nav.say('capShips', 'Look at the portal! CAPITAL SHIPS from other realities are coming through it, full of mechs!', 3, 0);
  }

  // the capital ships fire their big guns at Unkhon in the sky (call every frame)
  shipsFire() {
    if (!this.capShips || !this.giant || !this.giant.g.visible) return;
    const to = this.giant.g.getWorldPosition(new THREE.Vector3());
    for (const c of this.capShips) {
      if (Math.random() > 0.3) continue;
      const a = c.g.getWorldPosition(new THREE.Vector3());
      for (let i = 0; i <= 12; i++) this.fx.glow(a.clone().lerp(to, i / 12), new THREE.Color(i % 2 ? '#7dffea' : '#ffffff'), 50, 0.12);
    }
    if (Math.random() < 0.08) audio.play('thunder', this.mech.pos, 0.4);
  }

  // Mission 9: Unkhon comes down out of the sky to fight on the ground. He is a giant kaiju, tougher than anything.
  spawnUnkhon() {
    if (this.giant) this.giant.leave = true; // the head in the sky sinks away...
    let col = '#2f8f5a'; try { col = '#' + new THREE.Color(HUNGRY.handColor).getHexString(); } catch (e) { /* green */ }
    const k = this.spawnStarKaiju(5, col, 'Giant');
    const tough = Math.max(1, Math.min(10, +REALITY.unkhonHealth || 3));
    k.name = String(GIANT.name || 'UNKHON').slice(0, 30).toUpperCase();
    k.maxHp = k.hp = Math.round(k.hp * 2.2 * tough); k.dmg *= 1.4;
    k.scale *= 2; k.root.scale.setScalar(k.scale); k.radius = k.model.radius * k.scale; k.height = k.model.height * k.scale;
    k.unkhon = true;
    this.hud.alert(`${k.name} IS COMING DOWN TO FIGHT!`, 7, true);
    audio.play('rumble'); audio.play('alarm'); this.shake(2.4, this.mech.pos);
    return k;
  }

  // STARZILLA (Patrick): a giant star lizard from his own reality. He sneaks in through the portal.
  // friendly: true means he fights on your side.
  spawnStarzilla(friendly = false) {
    const m = this.mech, a = this.view.yaw + (Math.random() - 0.5) * 1.2, d = 420, B = this.city.bound - 150;
    let col = '#ffe14a'; try { col = '#' + new THREE.Color(STARZILLA.color).getHexString(); } catch (e) { /* yellow */ }
    const k = new Kaiju(this, { cat: 5, x: THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z: THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, this.city.waterEdge + 120, B), type: 'brute', from: 'ground', friendly, star: { color: col, label: 'Star' } });
    const size = Math.max(1, Math.min(3, +STARZILLA.size || 2)), tough = Math.max(1, Math.min(9999, +STARZILLA.health || 3));
    k.unstoppable = tough > 10; // Patrick: "most of the time he is unstoppable"
    k.name = String(STARZILLA.name || 'STARZILLA').slice(0, 30).toUpperCase();
    k.maxHp = k.hp = Math.round(k.hp * tough);
    k.scale *= size; k.root.scale.setScalar(k.scale); k.radius = k.model.radius * k.scale; k.height = k.model.height * k.scale;
    k.starzilla = true; k.picky = true; k.breath = col; k.breathName = String(STARZILLA.breath || 'COSMIC BREATH').slice(0, 30).toUpperCase();
    this.starzillaLook(k);
    this.kaijus.push(k);
    this.fx.flash(k.pos.clone().setY(k.pos.y + 60), col, 30000, 1); this.fx.ring(k.pos.clone().setY(k.pos.y + 2), 10, 260, 1.2, col, 0.9);
    audio.play('rumble'); this.shake(2, k.pos);
    this.hud.alert(`${k.name} HAS SNUCK IN!`, 6, true);
    return k;
  }

  // Patrick, 2026-12-05: Starzilla's look is "custom, not normal". His own design: a dark cosmic-blue lizard covered in
  // little stars, with big jagged crystal plates down his back and tail in STARZILLA.plateColor. The plates glow
  // brighter just before he uses his breath, so you get a warning.
  starzillaLook(k) {
    let plate = '#b07dff'; try { plate = '#' + new THREE.Color(STARZILLA.plateColor).getHexString(); } catch (e) { /* purple */ }
    const mm = k.model.mats, j = k.model.j;
    mm.skin.color.set('#141a3a'); mm.skin.emissive.set('#2a2a6a'); mm.skin.emissiveIntensity = 0.35;
    mm.belly.color.set('#2a3a6a');
    const plateMat = new THREE.MeshStandardMaterial({ color: plate, emissive: plate, emissiveIntensity: 1.2, roughness: 0.3, metalness: 0.2 });
    const starMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const jag = (parent, x, y, z, h, tilt) => { // a jagged crystal plate: a flat 4-sided spike
      const p = new THREE.Mesh(new THREE.ConeGeometry(h * 0.45, h, 4), plateMat);
      p.scale.z = 0.35; p.position.set(x, y, z); p.rotation.x = tilt; parent.add(p); return p;
    };
    // three rows of plates down the back (big in the middle, small at the sides)
    for (let i = 0; i < 7; i++) {
      const t = i / 6, y = 30 - t * 26, z = -7 - t * 5, h = 9 + Math.sin(t * Math.PI) * 9;
      jag(j.torso, 0, y, z - 2, h, -0.5);
      for (const sd of [-1, 1]) jag(j.torso, sd * 4, y - 2, z, h * 0.6, -0.5).rotation.z = sd * 0.3;
    }
    (j.tail || []).forEach((seg, i) => { if (i < 6) jag(seg, 0, 4 - i * 0.3, 0, 8 - i, -0.4); });
    // little stars all over his skin
    for (let i = 0; i < 26; i++) {
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.55, 5, 4), starMat);
      const a = Math.random() * Math.PI * 2, y = 4 + Math.random() * 26;
      st.position.set(Math.cos(a) * 11.5, y, Math.sin(a) * 10.5); j.torso.add(st);
    }
    k.plates = plateMat;
  }

  // the portal sucks Starzilla back into his own reality (the way to win when he is unstoppable)
  starzillaGone(k) {
    if (!k || k.dead) return;
    const at = k.pos.clone().setY(k.pos.y + k.height * 0.5);
    for (let i = 0; i < 4; i++) this.fx.ring(at, 10, 200 + i * 80, 1 + i * 0.3, '#7dffea', 0.9);
    this.fx.flash(at, '#ffffff', 40000, 1.2); audio.play('uiBig'); this.shake(1.5, at);
    k.dead = true; k.removeMe = true;
    this.hud.alert(`THE PORTAL PULLED ${k.name} BACK TO HIS REALITY!`, 6, true);
  }

  // ---- Reality's Calling, PART 2: King Storm, the lightning dragon (Patrick, 2026-12-05)
  // A smashed reality mech lying on the sand, with three giant claw marks across it. (Starzilla did it. Shh.)
  addWreckedMech(x, z) {
    const m = buildMech({ primary: '#7a8796', accent: '#c9d3df', glow: '#222222', frame: 'titan', left: 'cannon', right: 'sword', head: 'dome', chest: 'standard' });
    const y = this.city.groundAt(x, z);
    m.root.scale.setScalar(0.9); m.root.position.set(x, y + 4, z); m.root.rotation.set(0, 0.7, Math.PI / 2 - 0.15); // lying on its side
    const claw = new THREE.MeshBasicMaterial({ color: '#ff5a1a' }); // glowing hot scratches, so you can see them
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(3, 60, 3), claw); c.position.set(-8 + i * 8, 40, 14); c.rotation.z = 0.5; m.root.add(c); }
    this.scene.add(m.root);
    for (let i = 0; i < 4; i++) this.fx.fire(new THREE.Vector3(x + (Math.random() - 0.5) * 40, y + 6, z + (Math.random() - 0.5) * 40), 0.8);
    return m.root;
  }

  // a lightning bolt from the dragon's storm: it hurts what it hits
  dragonBolt(x, z) {
    lightningStrike(this, x, z, true);
    const to = new THREE.Vector3(x, this.city.groundAt(x, z) + 4, z);
    this.fx.flash(to, DRAGON.lightning || '#8ad8ff', 16000, 0.4); audio.play('thunder', to, 1.2); this.shake(1.2, to);
    const m = this.mech;
    if (m && !m.dead && Math.hypot(m.pos.x - x, m.pos.z - z) < 40 + m.radius) m.takeDamage(35 * (m.mega > 1 ? 4 : 1), to);
    if (this.pilot && !this.pilot.dead && Math.hypot(this.pilot.pos.x - x, this.pilot.pos.z - z) < 30) this.pilot.takeDamage(20, to);
    for (const sc of this.scouts.list) if (!sc.dead && Math.hypot(sc.pos.x - x, sc.pos.z - z) < 44) this.scouts.hurt(sc, 160, to);
  }

  // the three-headed dragon. god: the GOD DRAGON (Starzilla and the dragon mixed together)
  spawnDragon(god = false, near = null, oneHead = false) {
    const m = this.mech, a = this.view.yaw + (Math.random() - 0.5) * 1.2, d = 460, B = this.city.bound - 150;
    let bolt = '#8ad8ff'; try { bolt = '#' + new THREE.Color(DRAGON.lightning).getHexString(); } catch (e) { /* blue */ }
    let gold = '#ffe14a'; try { gold = '#' + new THREE.Color(STARZILLA.color).getHexString(); } catch (e) { /* yellow */ }
    const x = near ? near.x : THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z = near ? near.z : THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, this.city.waterEdge + 120, B);
    const k = new Kaiju(this, { cat: 5, type: 'brute', heads: 3, x, z, from: 'ground', star: { color: god ? gold : bolt, label: 'Dragon' } });
    const size = Math.max(1, Math.min(3, +DRAGON.size || 2)) * (god ? 1.5 : 1);
    const tough = Math.max(1, Math.min(10, +(god ? DRAGON.godHealth : DRAGON.health) || 3));
    k.name = String((god ? DRAGON.godName : DRAGON.name) || 'DRAGON').slice(0, 30).toUpperCase();
    k.maxHp = k.hp = Math.round(k.hp * tough * (god ? 1.5 : 1));
    k.scale *= size; k.root.scale.setScalar(k.scale); k.radius = k.model.radius * k.scale; k.height = k.model.height * k.scale;
    k.breath = bolt; k.breathName = 'LIGHTNING BREATH'; k.dragon = true; k.picky = true; k.god = god;
    if (god) { const mm = k.model.mats; mm.spike.emissive.set(bolt); mm.glow.emissive.set(bolt); mm.mouth.emissive.set(bolt); }
    // Patrick: "King Storm starts with one head, then it grows three". The two side necks start tiny and hidden.
    if (oneHead) { k.growAt = true; k.headGrow = 0; for (const xh of k.model.j.extraHeads) { xh.neck.scale.setScalar(0.01); xh.neck.visible = false; xh.small = true; } }
    this.kaijus.push(k);
    this.fx.flash(k.pos.clone().setY(k.pos.y + 80), god ? gold : bolt, 40000, 1.2);
    for (let i = 0; i < 3; i++) lightningStrike(this, k.pos.x + (Math.random() - 0.5) * 80, k.pos.z + (Math.random() - 0.5) * 80, true);
    audio.play('rumble'); audio.play('thunder', k.pos, 1.5); this.shake(2.2, k.pos);
    this.hud.alert(god ? `THE ${k.name} IS BORN!` : oneHead ? `${k.name}: UNKHON'S DRAGON!` : `${k.name}: UNKHON'S THREE-HEADED DRAGON!`, 6, true);
    return k;
  }

  // THE GIANT ALIEN SPIDER (Patrick: "a giant alien spider comes to attack"). A fast kaiju dressed up as a spider:
  // the kaiju's own body is hidden, and a spider body with SPIDER.legs legs and SPIDER.eyes eyes is built on top.
  spawnSpider() {
    const m = this.mech, a = this.view.yaw + (Math.random() - 0.5) * 1.2, d = 420, B = this.city.bound - 150;
    const num = (v, lo, hi, def) => Math.max(lo, Math.min(hi, Math.round(+v) || def));
    const k = new Kaiju(this, { cat: 5, type: 'stalker', x: THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z: THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, this.city.waterEdge + 120, B), from: 'ground' });
    k.name = String(SPIDER.name || 'ALIEN SPIDER').slice(0, 30).toUpperCase();
    // Patrick's numbers, squeezed between a smallest and a biggest value (that's called "clamping")
    const clamp = (v, lo, hi, def) => Math.max(lo, Math.min(hi, +v || def));
    k.unstoppable = (+SPIDER.health || 3) > 10; // like Starzilla's 9999: you survive it instead of beating it
    k.maxHp = k.hp = Math.round(k.hp * clamp(SPIDER.health, 1, 10, 3));
    k.speed *= clamp(SPIDER.speed, 0.5, 3, 1); k.dmg *= clamp(SPIDER.damage, 0.5, 5, 1);
    k.scale *= clamp(SPIDER.size, 1, 3, 2); k.root.scale.setScalar(k.scale); k.radius = k.model.radius * k.scale * 1.4; k.height = k.model.height * k.scale;
    k.root.traverse((o) => { if (o.isMesh) o.visible = false; }); // hide the normal kaiju
    let col = '#3a1a4a', eyeCol = '#ff2a2a'; try { col = '#' + new THREE.Color(SPIDER.color).getHexString(); } catch (e) { /* purple */ } try { eyeCol = '#' + new THREE.Color(SPIDER.eyeColor).getHexString(); } catch (e) { /* red */ }
    const H = k.model.height, R = k.model.radius;
    const skin = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, flatShading: true });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#000000', emissive: eyeCol, emissiveIntensity: 3 });
    const sp = new THREE.Group(); sp.position.y = H * 0.42;
    const body = new THREE.Mesh(new THREE.SphereGeometry(R * 0.7, 12, 10), skin); body.scale.set(1, 0.7, 1.1); body.position.z = R * 0.5; sp.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(R * 1.1, 12, 10), skin); belly.scale.set(1, 0.85, 1.25); belly.position.set(0, R * 0.25, -R * 1.2); sp.add(belly);
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(R * 0.4, 8, 6), eyeMat); stripe.scale.set(1, 0.3, 1.6); stripe.position.set(0, R * 1.15, -R * 1.2); sp.add(stripe); // a glowing mark on its back
    const nEyes = num(SPIDER.eyes, 1, 12, 6);
    for (let i = 0; i < nEyes; i++) { // eyes in a row across its face
      const e = new THREE.Mesh(new THREE.SphereGeometry(R * 0.11, 8, 6), eyeMat);
      const t = nEyes === 1 ? 0 : i / (nEyes - 1) - 0.5;
      e.position.set(t * R * 0.9, R * 0.3 + Math.cos(t * 3) * R * 0.08, R * 1.15); sp.add(e);
    }
    for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(R * 0.1, R * 0.6, 5), skin); f.position.set(sd * R * 0.25, -R * 0.15, R * 1.2); f.rotation.x = 2.4; sp.add(f); } // fangs
    const legs = [], nLegs = num(SPIDER.legs, 2, 16, 8);
    for (let i = 0; i < nLegs; i++) { // half the legs on each side
      const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), rows = Math.ceil(nLegs / 2);
      const hip = new THREE.Group(); hip.position.set(side * R * 0.55, 0, R * 0.9 - (row / Math.max(1, rows - 1)) * R * 1.4);
      hip.rotation.y = side * (Math.PI / 2) + (row / Math.max(1, rows - 1) - 0.5) * -side * 1.2;
      // a spider leg: up and out to a high knee, then a long thin leg down to the ground, far out to the side
      const KY = H * 0.32, KZ = H * 0.75; // where the knee is
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.08, R * 0.13, Math.hypot(KY, KZ), 6), skin);
      upper.position.set(0, KY / 2, KZ / 2); upper.rotation.x = Math.atan2(KZ, KY); hip.add(upper);
      const knee = new THREE.Group(); knee.position.set(0, KY, KZ); hip.add(knee);
      knee.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.12, 6, 5), skin));
      const FY = -(H * 0.42 + KY), FZ = H * 0.35; // from the knee down to the foot on the ground
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.1, R * 0.03, Math.hypot(FY, FZ), 6), skin);
      lower.position.set(0, FY / 2, FZ / 2); lower.rotation.x = -Math.atan2(FZ, -FY); knee.add(lower);
      sp.add(hip); legs.push({ hip, phase: (i % 2) * Math.PI + row * 0.9, base: hip.rotation.y });
    }
    k.root.add(sp);
    k.spider = { legs, sp }; k.picky = false;
    this.kaijus.push(k);
    // Patrick: "it rises from the desert": a fountain of sand bursts up as it climbs out
    k.sandT = 4;
    this.fx.dust(k.pos, 3, 30); this.shake(2.2, k.pos); audio.play('roar', k.pos, 1); audio.play('rumble');
    for (let i = 0; i < 3; i++) this.fx.ring(k.pos.clone().setY(k.pos.y + 3), 10, 220 + i * 120, 1 + i * 0.4, '#e2c890', 0.9);
    this.hud.alert(`A GIANT ${k.name} IS ATTACKING!`, 5, true);
    return k;
  }

  // A NEW PLANET FORMS IN THE SKY (Patrick, mission 95). A cloud of rocks spins round and round, falling inward,
  // and in the middle a ball grows bigger and bigger until it is a whole planet. p goes from 0 (just rocks) to 1 (a planet).
  newPlanet(p) {
    if (!this.sky) return;
    const col = (c, d) => { try { return new THREE.Color(c); } catch (e) { return new THREE.Color(d); } };
    const size = Math.max(0.5, Math.min(3, +NEW_PLANET.size || 1)) * 520;
    if (!this.formingPlanet) {
      const g = new THREE.Group(); g.position.set(1900, 2500, -3300); this.sky.add(g);
      const noFog = { fog: false };
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 3), new THREE.MeshLambertMaterial({ color: col(NEW_PLANET.color, '#5ac8ff'), emissive: col(NEW_PLANET.color, '#5ac8ff'), emissiveIntensity: 0.25, flatShading: true, ...noFog }));
      ball.scale.setScalar(0.02); g.add(ball);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(size * 1.15, 24, 16), new THREE.MeshBasicMaterial({ color: col(NEW_PLANET.color, '#5ac8ff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, ...noFog }));
      g.add(glow);
      const rockMat = new THREE.MeshLambertMaterial({ color: col(NEW_PLANET.rockColor, '#c8a070'), flatShading: true, ...noFog });
      const rocks = [];
      for (let i = 0; i < 140; i++) { // the cloud of rocks
        const r = new THREE.Mesh(new THREE.IcosahedronGeometry(size * (0.03 + Math.random() * 0.06), 0), rockMat);
        const d = { a: Math.random() * 6.28, R: size * (1.6 + Math.random() * 2.2), y: (Math.random() - 0.5) * size * 0.5, sp: 0.15 + Math.random() * 0.25 };
        r.userData = d; g.add(r); rocks.push(r);
      }
      g.rotation.x = 0.35; g.rotation.z = -0.2;
      this.formingPlanet = { g, ball, glow, rocks, size };
    }
    const P = this.formingPlanet, e = Math.min(1, p);
    P.ball.scale.setScalar(Math.max(0.02, e));
    P.ball.rotation.y += 0.002;
    for (const r of P.rocks) { // the rocks spin and fall in toward the middle as the planet grows
      const d = r.userData; d.a += d.sp * 0.016 * (1 + e * 2);
      const R = P.size * 1.05 + (d.R - P.size * 1.05) * (1 - e);
      r.position.set(Math.cos(d.a) * R, d.y * (1 - e), Math.sin(d.a) * R);
      r.visible = e < 0.98;
    }
    P.glow.material.opacity = e >= 1 ? 0.25 : 0.1 * Math.sin(this.time * 3) * e + 0.05 * e;
  }

  // the unstoppable spider gives up and digs back down into the sand
  spiderDigs(k) {
    if (!k || k.dead) return;
    this.fx.dust(k.pos, 3, 30); this.shake(2, k.pos); audio.play('rumble');
    for (let i = 0; i < 3; i++) this.fx.ring(k.pos.clone().setY(k.pos.y + 3), 10, 220 + i * 120, 1 + i * 0.4, '#e2c890', 0.9);
    k.dead = true; k.removeMe = true;
    this.hud.alert(`THE ${k.name} DUG BACK DOWN INTO THE SAND!`, 6, true);
  }

  // the spider's legs walk: every leg swings back and forth, out of step with its neighbours
  walkSpider(k, dt) {
    if (k.sandT > 0) { // sand pours off it while it climbs out of the ground
      k.sandT -= dt;
      for (let i = 0; i < 4; i++) this.fx.glow(k.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * k.radius * 2, Math.random() * k.height * 0.8, (Math.random() - 0.5) * k.radius * 2)), new THREE.Color(Math.random() < 0.5 ? '#e2c890' : '#c8a060'), 40, 0.8, new THREE.Vector3(0, -60, 0));
      if (Math.random() < dt * 4) this.fx.dust(k.pos, 1.5, 12);
    }
    const sp = k.vel ? Math.min(1, k.vel.length() / 30) : 0;
    k.spider.t = (k.spider.t || 0) + dt * (2 + sp * 8);
    for (const L of k.spider.legs) L.hip.rotation.y = L.base + Math.sin(k.spider.t + L.phase) * (0.12 + sp * 0.3);
    k.spider.sp.position.y = k.model.height * 0.42 + Math.abs(Math.sin(k.spider.t * 2)) * 1.5;
  }

  // Patrick's numbers, kept in a safe range so a typo can't break the game
  lightningCooldown() { return Math.max(3, Math.min(60, +LIGHTNING.cooldown || 12)); }

  // YOUR LIGHTNING POWER (Patrick picked "a button"): a bolt falls where you aim and zaps every enemy near it.
  zap() {
    if (!this.mech || !this.aimPoint) return;
    this.cooldowns.lightning = this.lightningCooldown();
    const x = this.aimPoint.x, z = this.aimPoint.z;
    const dmg = Math.max(50, Math.min(2000, +LIGHTNING.damage || 300)), size = Math.max(30, Math.min(200, +LIGHTNING.size || 70));
    lightningStrike(this, x, z, true);
    const at = new THREE.Vector3(x, this.city.groundAt(x, z), z);
    for (const k of this.kaijus) {
      if (k.dead || k.friendly || k.ally) continue;
      const d = Math.hypot(k.pos.x - x, k.pos.z - z);
      if (d > size + (k.radius || 0)) continue; // too far from the bolt
      if (k.growAt !== undefined) k.zapped = true; // King Storm: lightning makes his heads grow!
      k.takeDamage(dmg, k.pos.clone().setY(k.pos.y + (k.height || 40) * 0.7), at.clone().sub(k.pos).setY(0).normalize().negate(), { source: 'mech', stagger: 0.6 });
    }
    this.nav.say('zap', 'Lightning strike!', 1, 10);
  }

  // King Storm grows two more heads once it is hurt enough. headGrow goes from 0 (no heads) to 1 (all grown).
  growHeads(k, dt) {
    if (k.headGrow === 0 && !k.zapped) return; // Patrick: it grows the heads when we strike it with LIGHTNING (press 5)
    if (k.headGrow === 0) {
      this.hud.alert(`${k.name} IS GROWING MORE HEADS!`, 4, true);
      this.nav.say('heads', `Your lightning hit ${k.name}... and it LIKES it! It is growing two more heads!`, 3, 0);
      audio.play('rumble'); audio.play('thunder', k.pos, 1.5); this.shake(1.5, k.pos);
      for (const xh of k.model.j.extraHeads) xh.neck.visible = true;
    }
    k.headGrow = Math.min(1, k.headGrow + dt / 2.5); // takes 2.5 seconds to grow
    const e = k.headGrow * (2 - k.headGrow);
    for (const xh of k.model.j.extraHeads) {
      xh.neck.scale.setScalar(Math.max(0.01, e));
      if (Math.random() < 0.3) this.fx.glow(xh.head.getWorldPosition(new THREE.Vector3()), new THREE.Color(k.breath || '#8ad8ff'), 20, 0.3);
    }
    if (k.headGrow >= 1) { for (const xh of k.model.j.extraHeads) xh.small = false; delete k.growAt; }
  }

  // Patrick: "Starzilla gets frozen in ice." When the God Dragon falls apart, Starzilla drops out and is frozen solid:
  // a Starzilla statue inside a big block of ice. It is not a fighter any more, just a frozen lizard on the sand.
  freezeStarzilla(x, z, quiet = false) {
    const md = buildKaiju('brute');
    const size = Math.max(1, Math.min(3, +STARZILLA.size || 2)) * 2.6;
    const iceMats = new Set(); md.root.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) iceMats.add(m); });
    for (const m of iceMats) { if (m.color) m.color.set('#9ad8ff'); if (m.emissive) { m.emissive.set('#3a7aaa'); m.emissiveIntensity = 0.4; } } // all ice, every last bit
    const y = this.city.groundAt(x, z);
    md.root.scale.setScalar(size); md.root.position.set(x, y, z); md.root.rotation.y = this.view.yaw + Math.PI;
    const ice = new THREE.Mesh(new THREE.BoxGeometry(md.radius * 3.2, md.height * 1.15, md.radius * 3.2), new THREE.MeshStandardMaterial({ color: '#c8f0ff', transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.1, emissive: '#5ab8ff', emissiveIntensity: 0.25, depthWrite: false }));
    ice.position.y = md.height * 0.55; md.root.add(ice);
    this.scene.add(md.root);
    md.root.userData.md = md;
    if (quiet) return md.root;
    const at = new THREE.Vector3(x, y + md.height * size * 0.5, z);
    this.fx.flash(at, '#c8f0ff', 30000, 1); for (let i = 0; i < 3; i++) this.fx.ring(at, 10, 200 + i * 90, 1 + i * 0.3, '#c8f0ff', 0.9);
    audio.play('uiBig'); this.shake(1.2, at);
    this.hud.alert(`${String(STARZILLA.name || 'STARZILLA').toUpperCase()} IS FROZEN IN ICE!`, 6, true);
    return md.root;
  }

  // Patrick, 2026-12-05: "Make the head on every map next to spawn." Once you have won mission 91 (Rip!), the God
  // Dragon's ripped-off head sits on the ground next to where you start, on every map, like a trophy.
  placeDragonHead() {
    if (!this.mech || (this.mission && (this.mission.ringmoon || this.mission.p4547 || this.mission.gzero || this.mission.j186 || this.mission.pander))) return; // the trophies stayed home on Earth
    let won91 = false, progress = 0;
    try { won91 = !!localStorage.getItem('kbs.trophy.dragonHead'); progress = parseInt(localStorage.getItem('kbs.campaign.v1') || '0', 10) || 0; } catch (e) { return; }
    // Patrick: "mech head on every map before you beat 91, it gets here at 81": after you win mission 81, the smashed
    // head of the clawed reality mech sits by your spawn. Beat mission 91 and the dragon head takes its place.
    if (!won91) { if (progress >= 81) this.placeMechHead(); return; }
    const md = buildKaiju('brute');
    const head = md.j.head; head.parent.remove(head);
    let bolt = '#8ad8ff'; try { bolt = '#' + new THREE.Color(DRAGON.lightning).getHexString(); } catch (e) { /* blue */ }
    md.mats.skin.color.set('#b0902a'); md.mats.skin.emissive.set('#3a2a06'); md.mats.skin.emissiveIntensity = 0.3; md.mats.glow.emissiveIntensity = 5;
    md.mats.glow.emissive.set(bolt); md.mats.spike.color.set('#ffe14a');
    const { x, z } = this.trophySpot();
    const g = new THREE.Group(); g.add(head); head.position.set(0, 0, 0); head.rotation.set(-0.25, 0, 0.35); // tipped over on the sand
    if (md.j.jaw) md.j.jaw.rotation.x = 0.55; // mouth hanging open
    const horn = new THREE.MeshStandardMaterial({ color: '#ffe14a', emissive: '#ffb020', emissiveIntensity: 0.6 });
    for (const sd of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 6), horn); h.position.set(sd * 4, 6, 1); h.rotation.set(-0.6, 0, -sd * 0.4); head.add(h); }
    g.scale.setScalar(5); g.position.set(x, Math.max(this.city.groundAt(x, z), 2) + 22, z);
    g.rotation.y = Math.atan2(this.mech.pos.x - x, this.mech.pos.z - z); // looking at where you start
    this.scene.add(g);
    this.dragonHeadTrophy = g;
  }

  // where a trophy goes: straight ahead of where the camera looks when you start, a little to the right, so you see it
  trophySpot() {
    const f = new THREE.Vector3(); this.camera.getWorldDirection(f); f.y = 0;
    if (f.lengthSq() < 1e-6) f.set(Math.sin(this.mech.yaw || 0), 0, Math.cos(this.mech.yaw || 0));
    const look = Math.atan2(f.x, f.z), B = this.city.bound - 40, c = this.city;
    // Patrick found this bug (2026-12-05): "it's under the water". So we only put it on DRY land:
    // the ground there, and all around it, has to be higher than the water.
    const dry = (x, z) => {
      if (Math.abs(x) > B || Math.abs(z) > B || z < (c.waterEdge ?? -1e9) + 80) return false;
      for (const [dx, dz] of [[0, 0], [35, 0], [-35, 0], [0, 35], [0, -35]]) if (c.groundAt(x + dx, z + dz) < -1) return false;
      return true;
    };
    for (const turn of [-0.5, 0.5, -0.25, 0.25, -0.9, 0.9, 1.4, -1.4, 2, -2, 3.1]) for (const d of [190, 150, 250, 120, 340]) {
      const a = look + turn, x = this.mech.pos.x + Math.sin(a) * d, z = this.mech.pos.z + Math.cos(a) * d;
      if (dry(x, z)) return { x, z };
    }
    return { x: this.mech.pos.x + Math.sin(look) * 130, z: this.mech.pos.z + Math.cos(look) * 130 }; // nowhere dry? right in front of you
  }

  placeMechHead() {
    const m = buildMech({ primary: '#7a8796', accent: '#c9d3df', glow: '#222222', frame: 'titan', left: 'cannon', right: 'sword', head: 'dome', chest: 'standard' });
    const head = m.j.head; head.parent.remove(head);
    const claw = new THREE.MeshBasicMaterial({ color: '#ff5a1a' }); // glowing hot scratches, so you can see them
    // three claw marks, sized to fit ON the head (Patrick, 2026-12-05: "the claw is bigger than the head")
    head.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(head), hs = hb.getSize(new THREE.Vector3()), hc = hb.getCenter(new THREE.Vector3());
    head.worldToLocal(hc); const len = hs.y * 0.4, gap = hs.x * 0.16, thick = Math.max(0.15, hs.x * 0.05);
    const ray = new THREE.Raycaster();
    for (let i = 0; i < 3; i++) {
      const cx = hc.x + (i - 1) * gap, cy = hc.y + hs.y * 0.15;
      ray.set(new THREE.Vector3(cx, cy, hc.z + hs.z * 2), new THREE.Vector3(0, 0, -1)); // find the front of the dome there
      const hit = ray.intersectObject(head, true)[0], cz = hit ? hit.point.z : hc.z + hs.z / 2;
      const c = new THREE.Mesh(new THREE.BoxGeometry(thick, len, thick), claw); c.position.set(cx, cy, cz + thick * 0.2); c.rotation.z = 0.5; head.add(c);
    }
    const { x, z } = this.trophySpot();
    const g = new THREE.Group(); g.add(head); head.position.set(0, 0, 0); head.rotation.set(0.3, 0, 0.5); // knocked over on its side
    g.scale.setScalar(5); g.position.set(x, Math.max(this.city.groundAt(x, z), 2) + 8, z);
    g.rotation.y = Math.atan2(this.mech.pos.x - x, this.mech.pos.z - z);
    this.scene.add(g);
    for (let i = 0; i < 2; i++) this.fx.fire(new THREE.Vector3(x + (Math.random() - 0.5) * 20, this.city.groundAt(x, z) + 6, z + (Math.random() - 0.5) * 20), 0.6);
    this.mechHeadTrophy = g;
  }

  // a big monster leaves the fight: lightning flash and it is gone (not beaten)
  flyAway(k, text) {
    if (!k || k.dead) return;
    const at = k.pos.clone().setY(k.pos.y + k.height * 0.5);
    for (let i = 0; i < 3; i++) lightningStrike(this, k.pos.x + (Math.random() - 0.5) * 60, k.pos.z + (Math.random() - 0.5) * 60, true);
    this.fx.flash(at, '#ffffff', 40000, 1.2); this.fx.ring(at, 10, 300, 1.2, '#8ad8ff', 0.9); audio.play('thunder', at, 1.5); this.shake(1.5, at);
    k.dead = true; k.removeMe = true;
    if (text) this.hud.alert(text, 6, true);
  }

  // Patrick, 2026-12-05: "King Storm gets Starzilla's DNA". They do not mix: King Storm bites Starzilla and a
  // stream of gold starlight (Starzilla's DNA) flows into King Storm. Then King Storm turns into the God Dragon,
  // and Starzilla, weak and hurt, runs off into the storm. Call it every frame with how long it has been going (t).
  takeDNA(d, z, t) {
    if (!d || !z || d.dead || z.dead) return;
    const from = z.pos.clone().setY(z.pos.y + z.height * 0.6), to = d.model.j.head.getWorldPosition(new THREE.Vector3());
    for (let i = 0; i <= 12; i++) { const p = from.clone().lerp(to, ((i / 12) + t * 1.5) % 1); p.y += Math.sin(i + t * 8) * 6; this.fx.glow(p, new THREE.Color(Math.random() < 0.6 ? (STARZILLA.color || '#ffe14a') : (STARZILLA.plateColor || '#b07dff')), 26, 0.12); }
    if (Math.random() < 0.2) this.shake(0.4, d.pos);
    const s = Math.max(0.35, 1 - t * 0.12); z.root.scale.setScalar(z.scale * s); // Starzilla shrinks and weakens a little
  }

  // THE ICE MECH (Patrick: "a cut scene with Starzilla gets grabbed by an ice mech and then he turns to ice").
  // A short movie at the end of mission 91. The camera stops following you, Starzilla walks back in, an ice mech
  // drops from the sky, grabs him, and the ice spreads over him until he is a frozen statue.
  startIceScene(x, z) {
    const B = this.city.bound - 200; x = THREE.MathUtils.clamp(x, -B, B); z = THREE.MathUtils.clamp(z, this.city.waterEdge + 150, B);
    const zl = this.spawnStarzilla(false);
    zl.update = () => {}; zl.emerging = false; zl.picky = false; zl.cine = true; // an actor, not a fighter
    zl.pos.set(x, this.city.groundAt(x, z), z); zl.root.position.copy(zl.pos); zl.root.scale.setScalar(zl.scale);
    const ice = buildMech({ primary: '#d8f4ff', accent: '#7fd0ff', glow: '#5ae0ff', frame: 'titan', left: 'sword', right: 'cannon', head: 'dome', chest: 'standard' });
    const sc = (this.mech ? this.mech.scale : 1) * 2.2, side = new THREE.Vector3(1, 0, 0.3).normalize();
    const land = new THREE.Vector3(x + side.x * (zl.radius + 120), 0, z + side.z * (zl.radius + 120)); land.y = this.city.groundAt(land.x, land.z);
    ice.root.scale.setScalar(sc); ice.root.position.set(land.x, land.y + 900, land.z); ice.root.rotation.y = Math.atan2(x - land.x, z - land.z);
    this.scene.add(ice.root);
    // every material on him, plates and star specks too, so ALL of him turns to ice (Patrick: "all ice, no other colours")
    const all = new Set(); zl.root.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) if (m.color) all.add(m); });
    const mats = [...all].map((m) => ({ m, c: m.color.clone(), e: m.emissive ? m.emissive.clone() : null, ei: m.emissiveIntensity }));
    const look = zl.pos.clone().setY(zl.pos.y + zl.height * 0.45);
    const camAt = look.clone().add(new THREE.Vector3(-side.z, 0, side.x).multiplyScalar(zl.height * 1.7)).add(side.clone().multiplyScalar(90)).setY(look.y + zl.height * 0.3);
    this.debugCam = { pos: camAt, look };
    this.input.enabled = false; this.input.keys.clear(); if (this.input.buttons) this.input.buttons.clear();
    this.hud.alert('CUT SCENE', 3);
    this.nav.say('iceScene', 'Wait... STARZILLA is back! Look up. Something is falling out of the sky!', 3, 0);
    // everybody else steps out of the shot, so the camera can see (they come back when the movie ends)
    const hidden = [];
    for (const k of this.kaijus) if (k !== zl && k.root.visible) { k.root.visible = false; hidden.push(k.root); }
    for (const sc of this.scouts.list) if (sc.root.visible) { sc.root.visible = false; hidden.push(sc.root); }
    this.iceScene = { t: 0, zl, ice, land, mats, x, z, done: false, hidden };
  }

  updateIceScene(dt) {
    const s = this.iceScene; if (!s || s.done) return;
    s.t += dt;
    const { zl, ice, land } = s;
    if (s.t < 2.5) ice.root.position.y = land.y + 900 * Math.max(0, 1 - s.t / 2.5) ** 2; // falling
    else if (!s.landed) {
      s.landed = true; ice.root.position.y = land.y;
      this.fx.ring(land.clone().setY(land.y + 3), 8, 220, 1, '#c8f0ff', 0.9); this.fx.dust(land, 2, 20); this.shake(2, land); audio.play('stomp', land, 1.5);
      this.nav.say('iceMech', 'An ICE MECH! It is going for Starzilla!', 3, 0);
    }
    if (s.t >= 2.8 && s.t < 4.8) { // it walks up to him
      const k = (s.t - 2.8) / 2, target = new THREE.Vector3(s.x, 0, s.z), reach = zl.radius + 30;
      const dir = target.clone().sub(land).setY(0).normalize();
      const p = land.clone().addScaledVector(dir, (land.distanceTo(target.setY(land.y)) - reach) * k);
      ice.root.position.set(p.x, this.city.groundAt(p.x, p.z), p.z);
      ice.j.hips.position.y = 27 + Math.abs(Math.sin(s.t * 8)) * 2;
    }
    if (s.t >= 4.8 && !s.grabbed) { s.grabbed = true; ice.j.torso.rotation.x = 0.35; this.hud.alert('THE ICE MECH GRABBED STARZILLA!', 4, true); audio.play('punch', zl.pos, 1.2); this.shake(1.2, zl.pos); }
    if (s.t >= 5.2 && s.t < 8) { // the ice spreads over him
      const k = Math.min(1, (s.t - 5.2) / 2.5), ice1 = new THREE.Color('#9ad8ff'), ice2 = new THREE.Color('#3a7aaa');
      for (const o of s.mats) { o.m.color.copy(o.c).lerp(ice1, k); if (o.e) { o.m.emissive.copy(o.e).lerp(ice2, k); o.m.emissiveIntensity = o.ei + (0.4 - o.ei) * k; } }
      if (zl.plates) zl.plates.emissiveIntensity = 0.4;
      for (let i = 0; i < 3; i++) this.fx.glow(zl.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * zl.radius * 2, Math.random() * zl.height, (Math.random() - 0.5) * zl.radius * 2)), new THREE.Color('#c8f0ff'), 30, 0.5);
    }
    if (s.t >= 8 && !s.frozen) {
      s.frozen = true;
      zl.dead = true; zl.removeMe = true;
      this.freezeStarzilla(s.x, s.z);
      this.nav.say('frozen', 'He is frozen solid! The ice mech turned Starzilla into a block of ice!', 3, 0);
    }
    if (s.t >= 12) { s.done = true; this.debugCam = null; this.input.enabled = true; for (const r of s.hidden) r.visible = true; }
  }

  // STARZILLA OPENS AN EYE (Patrick, mission 96: "it's a cut scene, it shows Starzilla opens an eye").
  // The frozen Starzilla stands in his block of ice. The camera creeps closer and closer to his face... then ONE eye opens.
  startEyeScene() {
    const { x, z } = this.trophySpot();
    const statue = this.freezeStarzilla(x, z, true); // quiet: no "frozen!" message, he is already frozen
    const md = statue.userData.md;
    let col = '#ffe14a'; try { col = '#' + new THREE.Color(STARZILLA.color).getHexString(); } catch (e) { /* gold */ }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({ color: col, fog: false }));
    eye.position.set(4.2, 2.8, 9.8); eye.scale.set(1, 0.04, 1); eye.visible = false; md.j.head.add(eye); // eyelid shut
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: '#111111', fog: false }));
    pupil.scale.set(0.7, 2.6, 1); pupil.position.set(0.9, 0, 1.6); eye.add(pupil); // a thin lizard pupil
    const halo = new THREE.Mesh(new THREE.SphereGeometry(4.5, 16, 12), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    eye.add(halo); // the eye glows through the ice
    statue.updateMatrixWorld(true);
    const eyeAt = eye.getWorldPosition(new THREE.Vector3());
    const fwd = new THREE.Vector3(Math.sin(statue.rotation.y), 0, Math.cos(statue.rotation.y));
    const hidden = [];
    for (const k of this.kaijus) if (k.root.visible) { k.root.visible = false; hidden.push(k.root); }
    for (const sc of this.scouts.list) if (sc.root.visible) { sc.root.visible = false; hidden.push(sc.root); }
    for (const t of [this.mechHeadTrophy, this.dragonHeadTrophy]) if (t && t.visible !== undefined && t.visible) { t.visible = false; hidden.push(t); }
    this.input.enabled = false; this.input.keys.clear(); if (this.input.buttons) this.input.buttons.clear();
    this.hud.alert('CUT SCENE', 3);
    this.nav.say('eyeScene1', 'Here he is. Starzilla, frozen in his block of ice. He has not moved at all...', 3, 0);
    this.eyeScene = { t: 0, statue, eye, eyeAt, fwd, far: md.height * statue.scale.x * 1.3, near: 26 * statue.scale.x, hidden, done: false, col };
    this.debugCam = { pos: eyeAt.clone(), look: eyeAt.clone() };
    if (this.hud.cross) this.hud.cross.style.visibility = 'hidden';
    this.updateEyeScene(0);
  }

  updateEyeScene(dt) {
    const s = this.eyeScene; if (!s || s.done) return;
    s.t += dt;
    const k = Math.min(1, s.t / 6), ease = k * k * (3 - 2 * k); // the camera creeps in for 6 seconds
    const d = s.far + (s.near - s.far) * ease;
    this.debugCam.pos.copy(s.eyeAt).addScaledVector(s.fwd, d).add(new THREE.Vector3(-s.fwd.z, 0, s.fwd.x).multiplyScalar(d * 0.35));
    this.debugCam.pos.y = s.eyeAt.y + d * 0.15;
    this.debugCam.look.copy(s.eyeAt);
    if (s.t >= 6.5 && !s.crack) { s.crack = true; audio.play('punch', s.eyeAt, 0.6); this.shake(0.4, s.eyeAt); this.nav.say('eyeScene2', 'Wait... did you hear that? A crack in the ice...', 3, 0); }
    if (s.t >= 8) { // ONE EYE OPENS
      s.eye.visible = true;
      const o = Math.min(1, (s.t - 8) / 0.8); s.eye.scale.y = 0.04 + 0.96 * o * o;
      if (!s.open) {
        s.open = true; audio.play('uiBig'); this.shake(1, s.eyeAt);
        this.hud.alert(`${String(STARZILLA.name || 'STARZILLA').toUpperCase()} OPENED AN EYE!`, 6, true);
        this.nav.say('eyeScene3', 'HE IS STILL ALIVE in there!', 3, 0);
      }
      if (Math.random() < 0.5) this.fx.glow(s.eyeAt, new THREE.Color(s.col), 20, 0.3);
    }
    if (s.t >= 13) { s.done = true; this.debugCam = null; this.input.enabled = true; for (const r of s.hidden) r.visible = true; if (this.hud.cross) this.hud.cross.style.visibility = ''; }
  }

  // STARZILLA BREAKS OUT (Patrick, mission 97: "97 Starzilla breaks out"). The frozen statue shakes, the ice cracks
  // and glows, and then the whole block SMASHES. Starzilla is free, and he is mad.
  // t = seconds since it started. Returns the real Starzilla once he is out.
  startBreakout() {
    const { x, z } = this.trophySpot();
    const statue = this.freezeStarzilla(x, z, true);
    for (const t of [this.mechHeadTrophy, this.dragonHeadTrophy]) if (t && t.visible) t.visible = false; // out of the way
    this.breakout = { t: 0, statue, x, z, out: null };
  }

  updateBreakout(dt) {
    const b = this.breakout; if (!b || b.out) return;
    b.t += dt;
    const at = b.statue.position.clone().setY(b.statue.position.y + 80);
    if (b.t < 5) { // shaking and cracking
      b.statue.position.x = b.x + Math.sin(b.t * 40) * b.t * 0.8;
      if (Math.random() < b.t * 0.15) { this.fx.sparks(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 120, Math.random() * 120 - 40, (Math.random() - 0.5) * 120)), 6); audio.play('punch', at, 0.4); }
      if (b.t > 2 && !b.warn) { b.warn = true; this.shake(0.6, at); this.nav.say('crack', 'The ice is CRACKING! Get ready!', 3, 0); }
      return;
    }
    // SMASH! the ice breaks into a thousand pieces
    this.scene.remove(b.statue);
    for (let i = 0; i < 4; i++) this.fx.ring(at.clone().setY(at.y - 70 + i * 40), 10, 260 + i * 80, 1 + i * 0.2, '#c8f0ff', 0.9);
    this.fx.flash(at, '#c8f0ff', 40000, 1.2); this.fx.sparks(at, 80); this.fx.explosion(at, 2); audio.play('explosion', at, 1.5); this.shake(2.5, at);
    const k = this.spawnStarzilla(false);
    k.emerging = false; k.pos.set(b.x, this.city.groundAt(b.x, b.z), b.z); k.root.position.copy(k.pos);
    this.hud.alert(`${k.name} BROKE OUT OF THE ICE!`, 6, true);
    b.out = k;
  }

  // OUT OF THE MECH (Patrick, mission 98: "the mech gets damaged so you stop the neural link for the first time and
  // explore out of the mech"). Glowing spots on the ground around the mech: walk the pilot to each one to explore it.
  exploreSpots(n, color) {
    const m = this.mech, spots = [];
    let col = '#5affc8'; try { col = '#' + new THREE.Color(color).getHexString(); } catch (e) { /* green */ }
    for (let i = 0; i < n; i++) {
      const a = m.yaw + 0.6 + i * (Math.PI * 2 / n), d = 70 + i * 45;
      const x = m.pos.x + Math.sin(a) * d, z = m.pos.z + Math.cos(a) * d, y = Math.max(this.city.groundAt(x, z), 0);
      const g = new THREE.Group(); g.position.set(x, y, z);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 160, 12, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = 80; g.add(beam);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(8, 0.8, 6, 24), new THREE.MeshBasicMaterial({ color: col }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 1; g.add(ring);
      this.scene.add(g);
      spots.push({ g, ring, x, z, found: false });
    }
    return spots;
  }

  // PART 4 OPENING (Patrick, 2026-12-06): "it shows you in an escape pod when the capital ship is crashing, and your escape
  // pod crashes on the beach, and you can see your capital ship crashed" ... "the ship is very far away". Your mech was
  // inside the ship, so it is smashed: from now on you are on foot. Survival Rising!
  startCrashScene() {
    const m = this.mech, B = this.city.places.base;
    // the mech is gone (it was in the ship): hide it, and nothing can hurt it or use it
    if (this.nav.clear) this.nav.clear(); // no 'touchdown' talk: there was no touchdown
    for (const t of [this.mechHeadTrophy, this.dragonHeadTrophy]) if (t && t.visible) t.visible = false; // trophies stayed on Earth
    m.root.visible = false; m.piloted = false; m.wrecked = true; m.takeDamage = () => {}; m.vel.set(0, 0, 0);
    const S = this.city.places.lake, toSea = new THREE.Vector3(S.x - B.x, 0, S.z - B.z).normalize();
    const podAt = new THREE.Vector3(S.x, 0, S.z).addScaledVector(toSea, -560); podAt.y = this.city.groundAt(podAt.x, podAt.z); // on the beach, right by the sea
    const wreckAt = new THREE.Vector3(1900, 0, 1500); wreckAt.y = this.city.groundAt(wreckAt.x, wreckAt.z); // VERY far away
    m.setPosition(wreckAt.x, wreckAt.y, wreckAt.z);
    const ship = this.makeCapShip();
    const shipFrom = new THREE.Vector3(wreckAt.x - 1800, wreckAt.y + 2200, wreckAt.z - 2600);
    ship.position.copy(shipFrom); ship.lookAt(wreckAt);
    // the escape pod: a little capsule with a window
    const pod = new THREE.Group();
    pod.add(new THREE.Mesh(new THREE.CapsuleGeometry(4, 6, 6, 12), new THREE.MeshStandardMaterial({ color: '#e8ecf0', roughness: 0.4, metalness: 0.4 })));
    const win = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), new THREE.MeshBasicMaterial({ color: '#38d8ff' })); win.position.set(0, 2, 3.2); pod.add(win);
    pod.scale.setScalar(1.6); pod.visible = false; this.scene.add(pod);
    const podFrom = podAt.clone().add(new THREE.Vector3(-500, 900, -700));
    this.input.enabled = false; this.input.keys.clear(); if (this.input.buttons) this.input.buttons.clear();
    if (this.hud.cross) this.hud.cross.style.visibility = 'hidden';
    const watch = podAt.clone().addScaledVector(toSea, 130).add(new THREE.Vector3(toSea.z, 0, -toSea.x).multiplyScalar(60)); watch.y = Math.max(this.city.groundAt(watch.x, watch.z), 0) + 110; // out over the water, looking back at the beach
    this.debugCam = { pos: watch.clone(), look: ship.position.clone() };
    this.hud.alert('CUT SCENE', 3);
    this.crashScene = { t: 0, ship, shipFrom, wreckAt, pod, podFrom, podAt, watch, done: false };
  }

  // the capital ship (also used for the wreck that stays on the Ring Moon in every Part 4 mission)
  makeCapShip(hc = '#b8c4d8', dc = '#4a505e', lc = '#38d8ff') {
    const ship = new THREE.Group();
    const hull = new THREE.MeshBasicMaterial({ color: hc, fog: false }), dark = new THREE.MeshBasicMaterial({ color: dc, fog: false }), lit = new THREE.MeshBasicMaterial({ color: lc, fog: false }); // no fog: you can see it from very far away
    const mk = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); ship.add(o); return o; };
    mk(new THREE.BoxGeometry(120, 50, 520), hull, 0, 0, 0); mk(new THREE.ConeGeometry(60, 160, 4), hull, 0, 0, 340).rotation.x = Math.PI / 2;
    mk(new THREE.BoxGeometry(60, 70, 90), dark, 0, 55, -150); mk(new THREE.BoxGeometry(300, 14, 120), dark, 0, -10, -120);
    for (let w = 0; w < 6; w++) mk(new THREE.BoxGeometry(124, 6, 14), lit, 0, 8, -200 + w * 80);
    ship.scale.setScalar(2.5); this.scene.add(ship);
    return ship;
  }

  // PART 4 missions after 117: the wreck is still there (Patrick: "explode and stay there"), smoking far away
  placeWreck() {
    const wreckAt = new THREE.Vector3(1900, 0, 1500); wreckAt.y = this.city.groundAt(wreckAt.x, wreckAt.z);
    const ship = this.makeCapShip();
    ship.position.copy(wreckAt).setY(wreckAt.y + 350); ship.lookAt(wreckAt.x - 250, wreckAt.y - 300, wreckAt.z - 250); ship.rotateZ(0.5);
    this.crashScene = { t: 99, ship, wreckAt, crashed: true, done: true };
    for (const t of [this.mechHeadTrophy, this.dragonHeadTrophy]) if (t && t.visible) t.visible = false;
  }


  // PART 5 OPENING (Patrick, 2026-12-06): "The Outcast. Now you are a soldier on the SS Manila." "An Outcast ship crashes
  // into the SS Manila." "Running inside the ship, not outside, and he gets in an escape pod." The pod lands on 4547B.
  startManilaScene() {
    const m = this.mech, B = this.city.places.base;
    if (this.nav.clear) this.nav.clear();
    for (const t of [this.mechHeadTrophy, this.dragonHeadTrophy]) if (t && t.visible) t.visible = false;
    m.root.visible = false; m.piloted = false; m.wrecked = true; m.takeDamage = () => {}; m.vel.set(0, 0, 0);
    const wreckAt = new THREE.Vector3(B.x + 850, 0, B.z - 750); wreckAt.y = this.city.groundAt(wreckAt.x, wreckAt.z);
    m.setPosition(wreckAt.x, wreckAt.y, wreckAt.z);
    const ship = this.makeCapShip('#d8d0c0', '#5a4a3a', '#ffb03a');               // the SS Manila: sand-coloured, orange lights
    const other = this.makeCapShip('#5a2a2a', '#2a1a1a', '#ff3a3a'); other.scale.setScalar(1.6); // the other Outcast ship: dark red
    const hit = new THREE.Vector3(wreckAt.x - 900, wreckAt.y + 1300, wreckAt.z - 1400);
    const shipFrom = hit.clone().add(new THREE.Vector3(-1800, 0, 600)), otherFrom = hit.clone().add(new THREE.Vector3(600, 500, -1900));
    ship.position.copy(shipFrom); ship.lookAt(hit); other.position.copy(otherFrom); other.lookAt(hit);
    // INSIDE the SS Manila (Patrick: "running inside the ship, not outside"): a corridor, high up out of sight
    const C = new THREE.Vector3(B.x, 3200, B.z), hall = new THREE.Group(); hall.position.copy(C); hall.visible = false;
    const mat = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
    const box = (w, h, d, c, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); o.position.set(x, y, z); hall.add(o); return o; };
    const LEN = 220;
    box(LEN, 1, 16, '#3a3e48', LEN / 2, 0, 0); box(LEN, 1, 16, '#2a2e38', LEN / 2, 13, 0);   // floor, ceiling
    box(LEN, 13, 1, '#5a606e', LEN / 2, 6.5, -8); box(LEN, 13, 1, '#555b68', LEN / 2, 6.5, 8); // walls
    const alarms = [];
    for (let x = 10; x < LEN; x += 22) {
      box(1.5, 13, 1.4, '#8a909e', x, 6.5, -7.6); box(1.5, 13, 1.4, '#8a909e', x, 6.5, 7.6);  // wall ribs
      alarms.push(box(4, 0.6, 2, '#ff2a2a', x + 11, 12.6, 0));                                   // red alarm lights
    }
    box(1, 13, 16, '#1a1a22', LEN + 14, 6.5, 0);                                                 // the end wall
    const pod = this.makePod(); pod.position.set(LEN + 6, 5, 0); pod.rotation.set(0, 0, Math.PI / 2); hall.add(pod);
    const door = box(0.4, 9, 9, '#38d8ff', LEN + 13.4, 6, 0);                                     // the glowing pod hatch
    // Cooper, running (a little stand-in figure; the real soldier climbs out of the pod on the planet)
    const runner = new THREE.Group(), suit = mat('#2a5ad8');
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 2.2, 4, 8), suit); body.position.y = 4.2; runner.add(body);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), mat('#c8f0ff')); helm.position.y = 6.6; runner.add(helm);
    const legs = [-0.6, 0.6].map((z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.6, 0.8), suit); l.geometry.translate(0, -1.3, 0); l.position.set(0, 2.8, z); runner.add(l); return l; });
    runner.position.set(6, 0.5, 0); runner.rotation.y = Math.PI / 2; hall.add(runner);
    this.scene.add(hall);
    // the escape pod that falls to the planet, and where it lands
    const fallPod = this.makePod(); fallPod.scale.setScalar(4); fallPod.visible = false; this.scene.add(fallPod);
    const podAt = new THREE.Vector3(B.x + 60, 0, B.z + 40); podAt.y = this.city.groundAt(podAt.x, podAt.z);
    this.input.enabled = false; this.input.keys.clear(); if (this.input.buttons) this.input.buttons.clear();
    if (this.hud.cross) this.hud.cross.style.visibility = 'hidden';
    const watch = new THREE.Vector3(B.x - 260, 0, B.z + 330); watch.y = this.city.groundAt(watch.x, watch.z) + 60;
    this.debugCam = { pos: watch.clone(), look: hit.clone() };
    this.hud.alert('CUT SCENE', 3);
    // Patrick: "show Cooper in first person, and inside the escape pod". The inside of the pod: a round window and a dashboard
    const cab = new THREE.Group(), cm = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false, depthTest: false, depthWrite: false, transparent: true, opacity: 1, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 12, 32), cm('#4a505e')); ring.position.z = 4; cab.add(ring);
    const rim = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.15, 32), cm('#c8ccd4')); rim.position.z = 3.98; cab.add(rim);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(8, 1.6, 1), cm('#2a2e38')); dash.position.set(0, -2.1, 3.6); cab.add(dash);
    const lights = ['#ff2a2a', '#ffd23a', '#5aff8a', '#38d8ff', '#ff2a2a'].map((c, i) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.1), cm(c)); l.position.set(-1.6 + i * 0.8, -1.55, 3.05); cab.add(l); return l; });
    cab.traverse((o) => { o.renderOrder = 999; }); cab.visible = false; this.scene.add(cab);
    this.manilaScene = { t: 0, ship, other, shipFrom, otherFrom, hit, wreckAt, hall, C, LEN, alarms, runner, legs, door, fallPod, podAt, watch, cab, lights, done: false };
  }

  makePod() {
    const pod = new THREE.Group();
    pod.add(new THREE.Mesh(new THREE.CapsuleGeometry(4, 6, 6, 12), new THREE.MeshBasicMaterial({ color: '#e8ecf0', fog: false })));
    const win = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), new THREE.MeshBasicMaterial({ color: '#38d8ff', fog: false })); win.position.set(0, 2, 3.2); pod.add(win);
    pod.scale.setScalar(1.6);
    return pod;
  }

  updateManilaScene(dt) {
    const s = this.manilaScene; if (!s) return;
    if (s.crashed && Math.random() < 0.5) { // smoke and fire over the wreck, so you can always find it
      const h = 60 + Math.random() * 600;
      this.fx.glow(s.wreckAt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 250, h, (Math.random() - 0.5) * 250)), new THREE.Color(h > 350 ? '#5a5a6a' : '#ff8a3a'), 200, 1.4);
    }
    if (s.done) return;
    s.t += dt; const t = s.t, fire = new THREE.Color('#ff7a1a');
    const name = String(PLANET_4547B.shipName || 'SS MANILA'), coop = String(PLANET_4547B.soldier || 'Cooper');
    // 0-4: outside. The SS Manila (Team Manila) and an Outcast ship, flying... too close
    if (t < 4) {
      if (!s.intro) { s.intro = true; this.hud.alert(`TEAM MANILA. YOU ARE ${coop.toUpperCase()}, A SOLDIER ON THE ${name}.`, 5, true); this.nav.say('manila1', `This is the ${name}. Team Manila has been fighting the Outcast for a long time. Wait... that is an OUTCAST ship, and it is coming straight at us!`, 3, 0); }
      const k = t / 4; s.ship.position.lerpVectors(s.shipFrom, s.hit, k); s.other.position.lerpVectors(s.otherFrom, s.hit, k);
      this.debugCam.look.lerp(s.hit.clone().lerp(s.ship.position, 0.5), 0.1);
    } else if (!s.bang) { // CRASH in the sky
      s.bang = true;
      this.fx.flash(s.hit, '#ffb03a', 90000, 1.5); this.fx.explosion(s.hit, 5); for (let i = 0; i < 3; i++) this.fx.ring(s.hit, 30, 700 + i * 250, 1.4, '#ffd23a', 0.9);
      audio.play('explosion', null, 1.6); this.shake(1.2);
      this.hud.alert('THE OUTCAST SHIP CRASHED INTO THE ' + name + '!', 4, true);
      s.fallFrom = s.ship.position.clone(); s.otherFall = s.other.position.clone();
    }
    // the ships fall the whole time we are inside (you see the end of it when we come back out)
    if (t >= 4 && t < 15) {
      const k = (t - 4) / 11;
      s.ship.position.lerpVectors(s.fallFrom, s.wreckAt.clone().setY(s.wreckAt.y + 30), k * k); s.ship.rotation.z += dt * 0.25;
      s.other.position.lerpVectors(s.otherFall, s.otherFall.clone().add(new THREE.Vector3(2600, -1700, -1200)), Math.min(1, k * 1.5)); s.other.rotation.x += dt * 0.5;
      if (Math.random() < 0.5) this.fx.glow(s.ship.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 200, 0, (Math.random() - 0.5) * 300)), fire, 110, 0.6);
    }
    // 4.6-10.5: INSIDE the ship. Cooper runs down the corridor to the escape pod (Patrick: "running inside the ship")
    if (t >= 4.6 && t < 10.5) {
      if (!s.inside) { s.inside = true; s.hall.visible = true; this.nav.say('manila2', `MAYDAY! We are hit! ${coop}, RUN to the escape pods! GO GO GO!`, 3, 0); this.hud.alert('RUN TO THE ESCAPE POD!', 4, true); }
      const k = Math.min(1, (t - 4.6) / 5), x = 6 + k * (s.LEN - 4);
      s.runner.position.x = x; s.runner.position.z = Math.sin(t * 9) * 0.4;
      s.legs[0].rotation.z = Math.sin(t * 14) * 0.9; s.legs[1].rotation.z = -Math.sin(t * 14) * 0.9;
      s.hall.rotation.x = Math.sin(t * 3) * 0.04; // the ship shakes as it falls
      const on = Math.floor(t * 4) % 2 === 0; for (const a of s.alarms) a.material.color.set(on ? '#ff2a2a' : '#3a0a0a');
      s.door.material.color.set(Math.floor(t * 6) % 2 ? '#38d8ff' : '#a8f0ff');
      if (Math.random() < 0.3) this.shake(0.4);
      // through Cooper's eyes: his head bobs as he runs, and the pod hatch gets closer and closer
      s.runner.visible = false; this.debugCam.fp = true;
      this.debugCam.pos.copy(s.hall.localToWorld(new THREE.Vector3(x, 6.4 + Math.abs(Math.sin(t * 7)) * 0.5, Math.sin(t * 7) * 0.25)));
      this.debugCam.look.copy(s.hall.localToWorld(new THREE.Vector3(x + 40, 5.5, 0)));
      if (k >= 1 && !s.inPod) { s.inPod = true; s.runner.visible = false; this.hud.alert(`${coop.toUpperCase()} MADE IT INTO THE ESCAPE POD!`, 3, true); audio.play('stomp', null, 1); }
    }
    // 10.5: back outside. The pod shoots out of the falling ship
    if (t >= 10.5 && !s.launched) {
      s.launched = true; s.hall.visible = false; this.scene.remove(s.hall);
      s.fallPod.visible = false; s.podFrom = s.ship.position.clone(); s.fallPod.position.copy(s.podFrom);
      s.cab.visible = true; this.debugCam.fp = true; // we are INSIDE the pod now, looking out the window
      this.nav.say('manila3', 'POD AWAY! Hold on tight!', 3, 0);
    }
    if (t >= 10.5 && t < 14) { // the pod falls toward the ground
      const k = (t - 10.5) / 3.5; s.fallPod.position.lerpVectors(s.podFrom, s.podAt.clone().setY(s.podAt.y + 4), k); s.fallPod.rotation.x += dt * 3;
      const ahead = s.podAt.clone().setY(s.podAt.y + 4).sub(s.fallPod.position).normalize();
      this.debugCam.pos.copy(s.fallPod.position).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, 0)); // shaking!
      this.debugCam.look.copy(s.fallPod.position).addScaledVector(ahead, 100);
      if (k < 0.75) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; this.fx.glow(s.fallPod.position.clone().addScaledVector(ahead, 40).add(new THREE.Vector3(Math.sin(a) * 14, Math.cos(a) * 14, Math.sin(a) * 10)), fire, 14, 0.4); } // fire all around the window
    }
    if (t >= 14 && !s.landed) {
      s.landed = true; s.fallPod.position.copy(s.podAt).setY(s.podAt.y + 4); s.fallPod.rotation.set(1.2, 0.4, 0);
      this.fx.ring(s.podAt.clone().setY(s.podAt.y + 2), 6, 120, 1, '#e8dcc0', 0.9); this.fx.dust(s.podAt, 1.5, 12); audio.play('stomp', s.podAt, 1.2); this.shake(1);
      this.hud.alert('THE ESCAPE POD LANDED!', 3, true);
      this.debugCam.pos.copy(s.podAt).setY(s.podAt.y + 6); this.debugCam.look.copy(s.wreckAt).setY(s.wreckAt.y + 80);
    }
    if (t >= 14.4 && !s.outShot) { // Patrick: "but it does show the ship crashing". Outside, to watch the SS Manila come down
      s.outShot = true; s.cab.visible = false; this.debugCam.fp = false; s.fallPod.visible = true;
      this.debugCam.pos.copy(s.watch); this.debugCam.look.copy(s.ship.position);
    }
    if (s.cab.visible) { // the window and dashboard stay in front of Cooper's eyes
      s.cab.position.copy(this.debugCam.pos); s.cab.lookAt(this.debugCam.look);
      s.lights.forEach((l, i) => { l.visible = Math.floor(t * 5 + i * 1.7) % 3 !== 0; });
    }
    if (t >= 15 && !s.crashed) { // and far away, the SS Manila hits the ground
      s.crashed = true; s.other.visible = false;
      s.ship.position.copy(s.wreckAt).setY(s.wreckAt.y + 120); s.ship.lookAt(s.wreckAt.x + 300, s.wreckAt.y - 120, s.wreckAt.z + 200); s.ship.rotateZ(0.35);
      this.fx.flash(s.wreckAt.clone().setY(s.wreckAt.y + 80), '#ffb03a', 80000, 1.5); this.fx.explosion(s.wreckAt.clone().setY(s.wreckAt.y + 40), 4);
      for (let i = 0; i < 4; i++) this.fx.ring(s.wreckAt.clone().setY(s.wreckAt.y + 5), 20, 500 + i * 180, 1.5 + i * 0.3, '#ff9a3a', 0.9);
      audio.play('explosion', null, 1.5); this.shake(2);
      this.hud.alert(`THE ${name} CRASHED ON ${String(PLANET_4547B.name || 'PLANET 4547B')}!`, 4, true);
    }
    if (t >= 14.4 && t < 15) this.debugCam.look.lerp(s.ship.position, 0.3);
    if (t >= 15 && t < 17) this.debugCam.look.lerp(s.wreckAt.clone().setY(s.wreckAt.y + 80), 0.15);
    if (t >= 17 && !s.out) { // Cooper climbs out of the pod
      s.out = true;
      this.pilot = new Pilot(this, this.cfg, s.podAt.clone().setY(s.podAt.y + 8)); this.pilot.vel.set(5, 10, 5);
    }
    if (s.out && this.pilot) { // back in Cooper's eyes as he climbs out of the pod
      this.debugCam.fp = true; this.debugCam.pos.copy(this.pilot.pos).setY(this.pilot.pos.y + 3.6);
      this.debugCam.look.lerp(s.wreckAt.clone().setY(s.wreckAt.y + 60), 0.2);
    }
    if (t >= 19) {
      s.done = true; this.debugCam = null; this.input.enabled = true; if (this.hud.cross) this.hud.cross.style.visibility = ''; this.scene.remove(s.cab);
      if (this.pilot) this.view.yaw = Math.atan2(s.wreckAt.x - this.pilot.pos.x, s.wreckAt.z - this.pilot.pos.z);
      this.nav.say('manila4', `You made it, ${coop}! Look around, soldier. Other survivors are out here, and some of them are hurt. Go help them! And watch out for the LAVA. You have a JUMP KIT too: jump, then jump again in the air!`, 3, 0);
    }
  }

  // PART 5 after 137: the SS Manila wreck stays where it crashed, smoking (like the Part 4 wreck)
  placeManilaWreck() {
    const B = this.city.places.base, wreckAt = new THREE.Vector3(B.x + 850, 0, B.z - 750); wreckAt.y = this.city.groundAt(wreckAt.x, wreckAt.z);
    const ship = this.makeCapShip('#d8d0c0', '#5a4a3a', '#ffb03a');
    ship.position.copy(wreckAt).setY(wreckAt.y + 120); ship.lookAt(wreckAt.x + 300, wreckAt.y - 120, wreckAt.z + 200); ship.rotateZ(0.35);
    this.manilaScene = { t: 99, ship, wreckAt, crashed: true, done: true };
    for (const t of [this.mechHeadTrophy, this.dragonHeadTrophy]) if (t && t.visible) t.visible = false;
  }

  // MISSION 138 (Patrick): "He sees the rest of the fleet crash, and the Outcast ship above him." The dark red ship that
  // rammed the SS Manila hangs in the sky right over Cooper, smoking, and the other Team Manila ships fall one by one.
  startFleetFall(n) {
    const p = this.pilot.pos, R = this.city.bound - 200;
    const red = this.makeCapShip('#5a2a2a', '#2a1a1a', '#ff3a3a'); red.scale.setScalar(1.6);
    red.position.set(p.x + 80, p.y + 650, p.z - 120); red.rotation.set(0.15, 0.6, 0.12);
    const ships = [];
    for (let i = 0; i < n; i++) {
      const a = -1.2 + i * (2.4 / Math.max(1, n - 1)) + Math.PI * 0.75, d = 650 + (i % 3) * 180;
      const to = new THREE.Vector3(THREE.MathUtils.clamp(p.x + Math.sin(a) * d, -R, R), 0, THREE.MathUtils.clamp(p.z + Math.cos(a) * d, -R, R)); to.y = this.city.groundAt(to.x, to.z);
      const from = to.clone().add(new THREE.Vector3(-900 + Math.random() * 300, 1700 + i * 120, -700));
      const sh = this.makeCapShip(i % 2 ? '#c8c0b0' : '#a8b0c0', '#4a4a50', '#ffb03a'); sh.scale.setScalar(1.1); sh.position.copy(from); sh.lookAt(to);
      ships.push({ sh, from, to, at: 2.5 + i * 1.6, crashed: false });
    }
    this.input.enabled = false; this.input.keys.clear(); if (this.input.buttons) this.input.buttons.clear();
    if (this.hud.cross) this.hud.cross.style.visibility = 'hidden';
    this.debugCam = { pos: p.clone().add(new THREE.Vector3(-20, 10, 30)), look: red.position.clone() };
    this.hud.alert('CUT SCENE', 3);
    this.fleetFall = { t: 0, red, ships, end: 2.5 + n * 1.6 + 3, done: false };
  }

  updateFleetFall(dt) {
    const s = this.fleetFall; if (!s) return;
    if (Math.random() < 0.5) this.fx.glow(s.red.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 150, -20, (Math.random() - 0.5) * 250)), new THREE.Color('#6a6a72'), 90, 1.2); // the red ship is smoking
    for (const q of s.ships) if (q.crashed && Math.random() < 0.25) this.fx.glow(q.to.clone().add(new THREE.Vector3((Math.random() - 0.5) * 120, 40 + Math.random() * 400, (Math.random() - 0.5) * 120)), new THREE.Color('#ff8a3a'), 140, 1.2);
    if (s.done) return;
    s.t += dt; const t = s.t;
    if (!s.intro) { s.intro = true; this.nav.say('fleet1', `Look up, ${PLANET_4547B.soldier || 'Cooper'}. That red ship is the Outcast ship that rammed us. It is still up there... right above us.`, 3, 0); this.hud.alert('THE OUTCAST SHIP IS RIGHT ABOVE YOU', 4, true); }
    let watching = null;
    for (const q of s.ships) {
      if (t < q.at) continue;
      const k = Math.min(1, (t - q.at) / 2.6);
      if (!q.crashed) {
        q.sh.position.lerpVectors(q.from, q.to.clone().setY(q.to.y + 40), k * k); q.sh.rotation.z += dt * 0.5;
        this.fx.glow(q.sh.position.clone(), new THREE.Color('#ff7a1a'), 90, 0.5);
        watching = q.sh.position;
        if (k >= 1) {
          q.crashed = true; q.sh.position.copy(q.to).setY(q.to.y + 60); q.sh.lookAt(q.to.x + 200, q.to.y - 100, q.to.z); q.sh.rotateZ(0.4);
          this.fx.flash(q.to.clone().setY(q.to.y + 60), '#ffb03a', 60000, 1.2); this.fx.explosion(q.to.clone().setY(q.to.y + 40), 3);
          this.fx.ring(q.to.clone().setY(q.to.y + 5), 20, 500, 1.4, '#ff9a3a', 0.9); audio.play('explosion', null, 1.2); this.shake(0.8);
          if (!s.said) { s.said = true; this.nav.say('fleet2', 'Oh no. The rest of the fleet is coming down too...', 3, 0); }
          this.hud.alert('ANOTHER MANILA SHIP CRASHED!', 2, true);
        }
      }
    }
    if (t < 2.5) this.debugCam.look.lerp(s.red.position, 0.1);
    else if (watching) this.debugCam.look.lerp(watching, 0.12);
    if (t >= s.end) {
      s.done = true; this.debugCam = null; this.input.enabled = true; if (this.hud.cross) this.hud.cross.style.visibility = '';
      this.nav.say('fleet3', 'The whole fleet crashed on 4547B. There could be more survivors at those crash sites. Go check them! Follow the smoke.', 3, 0);
    }
  }

  // MISSION 139 (Patrick): "He finds a destroyed mech ... it was the old pilot's, the one who stopped the tripods, defeated
  // the Ultra Pod and piloted the Mega Mech." It is YOUR old mech from the hangar, lying smashed on its back, smoking.
  placeOldMech(x, z) {
    const m = buildMech(this.cfg), y = this.city.groundAt(x, z);
    m.root.traverse((o) => { if (o.material && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.45); if (o.material.emissive) o.material.emissive.set('#000000'); } }); // burnt and dark
    m.root.position.set(x, y + 4, z); m.root.rotation.set(-Math.PI / 2.15, 0.5, 0.25); // lying on its back
    this.scene.add(m.root);
    // two little stone markers with helmets on them, for the two crew who did not make it
    const stone = new THREE.MeshStandardMaterial({ color: '#8a8a90', roughness: 0.9 }), helm = new THREE.MeshStandardMaterial({ color: '#e87a2a', roughness: 0.5 });
    let starHelm = null;
    for (const dx of [-28, -18]) {
      const g = new THREE.Group(), sy = this.city.groundAt(x + dx, z + 30);
      const st = new THREE.Mesh(new THREE.BoxGeometry(3, 5, 1.2), stone); st.position.y = 2.5; g.add(st);
      const h = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), helm); h.position.y = 5.8; g.add(h);
      if (dx === -18) starHelm = h;
      if (dx === -18) { const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshBasicMaterial({ color: '#ffd23a' })); star.position.set(0, 3.2, 0.7); g.add(star); } // the old pilot's marker
      g.position.set(x + dx, sy, z + 30); this.scene.add(g);
    }
    this.oldMech = { root: m.root, x, z, starHelm };
    if (this.hasOldHelmet() && this.mission && this.mission.title !== 'The Hero\'s Helmet') starHelm.visible = false; // Cooper is wearing it
    return this.oldMech;
  }

  // MISSION 140 (Patrick): "claiming his helmet". Once Cooper wears the old pilot's helmet, you see a gold visor frame.
  hasOldHelmet() { try { return !!localStorage.getItem('kbs.p5.helmet'); } catch (e) { return false; } }
  showVisor(on) {
    let v = document.getElementById('visor');
    if (!v && !on) return;
    if (!v) {
      v = document.createElement('div'); v.id = 'visor';
      v.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 62%, rgba(40,28,0,0.55) 82%, rgba(10,8,0,0.92) 100%);box-shadow:inset 0 0 0 6px rgba(255,210,58,0.55), inset 0 0 40px rgba(255,210,58,0.35);';
      const star = document.createElement('div'); star.textContent = '\u2605'; star.style.cssText = 'position:absolute;top:10px;left:50%;transform:translateX(-50%);color:#ffd23a;font-size:22px;opacity:0.8;';
      v.appendChild(star); document.body.appendChild(v);
    }
    v.style.display = on ? 'block' : 'none';
  }

  // MISSION 141 (Patrick): "Patrick will come back to life in the Lifebridge 3000." A machine from the SS Manila's
  // medical bay. The hero's helmet remembers him, and the Lifebridge builds him back from that memory.
  // HARDIN'S TRAINING (Patrick): "And training is a sim." Everything except your mech turns into a glowing blue
  // hologram, like the inside of a computer.
  simLook() {
    const keep = new Set(); if (this.mech) this.mech.root.traverse((o) => keep.add(o));
    const holo = new THREE.MeshStandardMaterial({ color: '#06121c', emissive: '#000000', roughness: 1 }); // no glow of its own: the blue lines do the glowing
    const lines = new THREE.MeshBasicMaterial({ color: '#38d8ff', wireframe: true, transparent: true, opacity: 0.24, fog: true });
    const add = [];
    this.scene.traverse((o) => {
      if (!o.isMesh || keep.has(o) || o === this.city.sky || o.renderOrder === -1) return;
      if (o.material && (o.material.blending === THREE.AdditiveBlending || o.material.transparent || o.material.side === THREE.BackSide)) return; // glows, haze and domes stay as they are
      o.material = holo;
      if (!o.isInstancedMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count < 200000) { const w = new THREE.Mesh(o.geometry, lines); w.matrixAutoUpdate = false; add.push([o, w]); }
    });
    for (const [o, w] of add) o.add(w);
    const c = this.city; // smashed buildings get rebuilt: make the rebuilt ones hologram too
    if (c.wallMats && c.rebuildTile) {
      c.wallMats = c.wallMats.map(() => holo); c.roofMat = holo;
      const rb = c.rebuildTile.bind(c);
      c.rebuildTile = (t) => { rb(t); for (const m of t.meshes) { const w = new THREE.Mesh(m.geometry, lines); w.matrixAutoUpdate = false; m.add(w); } };
    }
    this.scene.background = new THREE.Color('#020810'); this.scene.fog = new THREE.Fog('#020810', 300, 2200);
    if (this.city.sky) this.city.sky.visible = false;
    const d = document.createElement('div'); d.id = 'kbs-sim';
    d.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(56,216,255,.05) 0 2px,transparent 2px 5px)';
    d.innerHTML = '<div style="position:absolute;left:18px;bottom:110px;font:700 16px system-ui;letter-spacing:4px;color:#38d8ff;text-shadow:0 0 8px #38d8ff">SIMULATION</div>';
    document.body.append(d);
  }

  // TRAINING 3 (Patrick: "weapons"): a hologram target. It has the same shape as a tripod (pos, hitCache,
  // takeDamage...), so every weapon, the aim and the radar already know how to hit it. The bullseye is a weak spot.
  spawnHoloTarget(x, z, high = false) {
    const g = this, gy = this.city.groundAt(x, z), H = high ? 70 : 34;
    const root = new THREE.Group(); root.position.set(x, gy, z);
    const glow = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#38d8ff', emissiveIntensity: 1.6 });
    const red = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff3a5a', emissiveIntensity: 2.2 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.5, H, 8), glow); pole.position.y = H / 2; root.add(pole);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 2, 24), glow); disc.rotation.x = Math.PI / 2; disc.position.y = H + 8; root.add(disc);
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 2.6, 20), red); eye.rotation.x = Math.PI / 2; eye.position.y = H + 8; root.add(eye);
    this.scene.add(root);
    const c = new THREE.Vector3(x, gy + H + 8, z);
    const t = {
      isTripod: true, spec: { name: 'Hologram Target' }, name: 'Target', type: 'holoTarget', cat: 1,
      pos: new THREE.Vector3(x, gy, z), root, radius: 12, height: H + 20, scale: 1, hp: 60, maxHp: 60,
      dead: false, emerging: false, removeMe: false, revealed: true, friendly: false, deadT: 0,
      hitCache: [{ p: c.clone(), r: 12, weak: false }, { p: c.clone(), r: 5, weak: true, name: 'BULLSEYE' }, { p: new THREE.Vector3(x, gy + H / 2, z), r: 4, weak: false }],
      update(dt) { if (!t.dead) { root.rotation.y += dt * 1.2; return; } t.deadT += dt; root.scale.setScalar(Math.max(0.01, 1 - t.deadT * 3)); if (t.deadT > 0.4) t.removeMe = true; },
      takeDamage(amount, point) {
        if (t.dead) return; t.hp -= amount; if (point) g.fx.sparks(point, 8);
        if (t.hp <= 0) { t.dead = true; g.fx.ring(c, 4, 60, 0.6, '#38d8ff', 0.9); g.fx.flash(c, '#38d8ff', 8000, 0.3); audio.play('uiBig'); }
      },
      remove() { g.scene.remove(root); },
    };
    t.root.rotation.y = Math.random() * 6;
    this.kaijus.push(t);
    return t;
  }
  // TRAINING 5 (Patrick: "battling kaiju"): a kaiju made of light. It fights like a real one.
  holoKaiju(k) {
    const m = new THREE.MeshStandardMaterial({ color: '#0a3a5a', emissive: '#38d8ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.78, roughness: 0.6 });
    k.root.traverse((o) => { if (o.isMesh) o.material = m; });
    k.name = 'HOLO ' + k.name;
    return k;
  }

  // KBS INFINITE WORLD 1 (Patrick): a GIANT WALL that keeps the kaiju out of the city. Built from many blocks, so a
  // kaiju can smash a hole in it. Towers along it carry searchlights that sweep the sky.
  // MISSION 158 (Patrick, 2026-12-06): "rider is on a pelican, he drops and he runs to the escape pod to get away."
  // The Pelican is a flying dropship. Our own look: a boxy army-green hull, a glass nose, two engines that tilt,
  // and a tail with two fins. It carries soldiers, not a mech.
  makeDropship() {
    const P = PELICAN, g = new THREE.Group();
    const hullM = new THREE.MeshStandardMaterial({ color: P.color || '#56604a', roughness: 0.7, metalness: 0.3 });
    const darkM = new THREE.MeshStandardMaterial({ color: '#23271f', roughness: 0.8 });
    const stripeM = new THREE.MeshStandardMaterial({ color: P.stripeColor || '#ffb43a', emissive: P.stripeColor || '#ffb43a', emissiveIntensity: 0.4 });
    const glassM = new THREE.MeshStandardMaterial({ color: '#7ad8ff', emissive: '#1a5a7a', metalness: 0.6, roughness: 0.15 });
    const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
    box(12, 9, 34, hullM, 0, 0, 0);                 // the body (front is +z)
    const nose = box(10, 6, 10, hullM, 0, -0.8, 21); nose.rotation.x = 0.25;
    box(8.4, 3.2, 6, glassM, 0, 2.2, 20);           // cockpit glass
    box(12.4, 1.2, 34.4, stripeM, 0, 3, 0);          // a stripe down the side
    box(4, 5, 14, hullM, 0, 2, -22);                // the tail boom
    for (const sx of [-1, 1]) {
      const fin = box(0.8, 9, 6, hullM, sx * 3, 7, -27); fin.rotation.z = sx * -0.35;
      const wing = box(10, 1.4, 9, hullM, sx * 10, 1, 2);
      const eng = new THREE.Group(); eng.position.set(sx * 16, 1, 2); g.add(eng);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 12, 12), darkM); pod.rotation.x = Math.PI / 2; eng.add(pod);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 12), new THREE.MeshBasicMaterial({ color: '#7ad8ff' })); glow.position.z = -6.1; glow.rotation.y = Math.PI; eng.add(glow);
      g['eng' + (sx < 0 ? 'L' : 'R')] = eng; void wing;
    }
    box(10, 7, 1, darkM, 0, -0.5, -17.2);           // the back ramp (Hardin jumps out of it)
    this.scene.add(g);
    return g;
  }

  // the escape pod: a white and orange capsule with a glowing ring, standing up, ready to blast off
  makeEscapePod(x, z) {
    const g = new THREE.Group(), y = this.city.groundAt(x, z);
    const white = new THREE.MeshStandardMaterial({ color: '#e8ecef', roughness: 0.5, metalness: 0.3 });
    const orange = new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(4, 8, 6, 16), white); body.position.y = 9; g.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.15, 2, 16), orange); band.position.y = 7; g.add(band);
    const win = new THREE.Mesh(new THREE.CircleGeometry(1.6, 16), new THREE.MeshStandardMaterial({ color: '#7ad8ff', emissive: '#2a8aaa' })); win.position.set(0, 11, 4.05); g.add(win);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.4, 8, 24), new THREE.MeshBasicMaterial({ color: '#38d8ff' })); ring.rotation.x = Math.PI / 2; ring.position.y = 2; g.add(ring);
    for (let i = 0; i < 3; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5, 3), orange); const a = i * 2.094; fin.position.set(Math.sin(a) * 4, 3, Math.cos(a) * 4); fin.rotation.y = a; g.add(fin); }
    g.position.set(x, y, z); this.scene.add(g);
    return { g, ring, x, z, y };
  }

  // the other ship, high in the sky, where the escape pod lands. Patrick: "he landed the escape pod on another ship",
  // "a ship as big as a planet, to fight Unkhon. He woke up." It is so big it fills the sky.
  // Returns the ship and the spot on its deck where the pod lands.
  makeSkyShip(x, y, z) {
    const g = new THREE.Group(), nf = { fog: false };
    const hull = new THREE.MeshStandardMaterial({ color: PELICAN.bigShipColor || '#4a5260', emissive: PELICAN.bigShipColor || '#4a5260', emissiveIntensity: 0.6, roughness: 0.6, metalness: 0.3, ...nf });
    const dark = new THREE.MeshStandardMaterial({ color: '#2c3038', emissive: '#2c3038', emissiveIntensity: 0.4, roughness: 0.9, ...nf });
    const lightM = new THREE.MeshBasicMaterial({ color: '#ffd27a', ...nf }), blue = new THREE.MeshBasicMaterial({ color: '#7ad8ff', ...nf });
    const box = (w, h, d, m, px, py, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); g.add(o); return o; };
    box(900, 200, 3000, hull, 0, 0, 0);                 // the main body: as big as a city
    box(860, 4, 2960, dark, 0, 102, 0);                  // the top deck
    box(500, 160, 1400, hull, 0, -170, 300);             // the belly
    box(240, 260, 400, hull, 220, 230, 600);             // the command tower
    for (let i = 0; i < 6; i++) box(700, 60, 120, dark, 0, -40, -1300 + i * 520); // armor plates
    for (let i = 0; i < 20; i++) for (const sx of [-1, 1]) box(16, 6, 16, lightM, sx * 420, 106, -1400 + i * 145); // deck lights
    for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(70, 90, 40, 18), blue); e.position.set(sx * 330, -120, sz * 1000); g.add(e); }
    for (let i = 0; i < 8; i++) { const gun = box(30, 30, 260, dark, (i % 2 ? 1 : -1) * 300, 130, -1100 + i * 260); gun.rotation.y = 0.2; } // big guns to fight Unkhon
    for (let i = 0; i < 40; i++) for (const sx of [-1, 1]) box(2, 8, 50, blue, sx * 451, 40 - (i % 3) * 40, -1450 + i * 74); // rows of windows down the sides
    for (let i = 0; i < 30; i++) box(80, 2, 4, blue, 0, -101, -1400 + i * 97); // lights underneath
    const padAt = new THREE.Vector3(-250, 104.5, -1250);
    const pad = new THREE.Mesh(new THREE.RingGeometry(14, 18, 28), new THREE.MeshBasicMaterial({ color: '#38d8ff', side: THREE.DoubleSide, ...nf })); pad.rotation.x = -Math.PI / 2; pad.position.copy(padAt); g.add(pad);
    g.position.set(x, y, z); this.scene.add(g);
    return { g, land: padAt.clone().add(g.position) };
  }

  placeGiantWall(z = -900) {
    const W = INFINITE_WALL, col = (c, d) => { try { return '#' + new THREE.Color(c).getHexString(); } catch (e) { return d; } };
    const H = Math.max(100, Math.min(400, +W.height || 230)), B = this.city.bound + 200, SEG = 60, T = 36;
    const conc = new THREE.MeshStandardMaterial({ color: col(W.color, '#8d939e'), roughness: 0.85, metalness: 0.1 });
    const dark = new THREE.MeshStandardMaterial({ color: '#4a4f58', roughness: 0.9 });
    const lit = new THREE.MeshStandardMaterial({ color: '#000', emissive: col(W.lightColor, '#ffd27a'), emissiveIntensity: 3 });
    const g = new THREE.Group(); this.scene.add(g);
    const segs = [];
    for (let x = -B; x < B; x += SEG) {
      const s = new THREE.Group(); s.position.set(x + SEG / 2, 0, z);
      const gy = Math.min(this.city.groundAt(x + SEG / 2, z), 20);
      const body = new THREE.Mesh(new THREE.BoxGeometry(SEG, H + 40, T), conc); body.position.y = gy + (H + 40) / 2 - 40; body.castShadow = body.receiveShadow = true; s.add(body);
      for (let r = 1; r < 5; r++) { const band = new THREE.Mesh(new THREE.BoxGeometry(SEG + 0.5, 3, T + 2), dark); band.position.y = gy + r * H / 5; s.add(band); } // panel lines
      const cap = new THREE.Mesh(new THREE.BoxGeometry(SEG, 8, T + 10), dark); cap.position.y = gy + H + 4; s.add(cap);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(SEG - 6, 2, 1), lit); strip.position.set(0, gy + H - 6, T / 2 + 0.6); s.add(strip);
      g.add(s); segs.push({ s, x: x + SEG / 2, gy, broken: false });
    }
    // towers with searchlights
    const beams = [], n = Math.max(0, Math.min(12, Math.round(+W.searchlights) || 0));
    const beamMat = new THREE.MeshBasicMaterial({ color: col(W.lightColor, '#ffd27a'), transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let i = 0; i < n; i++) {
      const x = -B * 0.8 + (i + 0.5) * (B * 1.6 / n), gy = Math.min(this.city.groundAt(x, z), 20);
      const tw = new THREE.Mesh(new THREE.BoxGeometry(44, H + 90, 50), dark); tw.position.set(x, gy + (H + 90) / 2 - 40, z); tw.castShadow = true; g.add(tw);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), lit); lamp.position.set(x, gy + H + 55, z + 20); g.add(lamp);
      const piv = new THREE.Group(); piv.position.copy(lamp.position); g.add(piv);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(34, 1400, 20, 1, true), beamMat); beam.position.y = 700; piv.add(beam);
      beams.push({ piv, ph: i * 1.3 });
    }
    this.bigWall = { g, segs, z, T, H, beams, breach: null, chunks: [] };
  }
  breakGiantWall(x, half = 95) { // KRAAASH! Every block near x flies apart.
    const w = this.bigWall; if (!w) return;
    for (const sg of w.segs) {
      if (sg.broken || Math.abs(sg.x - x) > half) continue;
      sg.broken = true; w.g.remove(sg.s);
      for (let i = 0; i < 10; i++) this.city.spawnChunk(-1, sg.x + (Math.random() - 0.5) * 50, sg.gy + Math.random() * w.H, w.z + (Math.random() - 0.5) * 20,
        5 + Math.random() * 8, 4 + Math.random() * 6, 5 + Math.random() * 8, new THREE.Vector3((Math.random() - 0.5) * 80, 20 + Math.random() * 60, 60 + Math.random() * 90), 3);
      const p = new THREE.Vector3(sg.x, sg.gy + w.H * 0.5, w.z);
      this.fx.explosion(p, 1.6); this.fx.groundDust(p, 120, 60);
    }
    w.breach = { x, half };
    audio.play('explosion', null, 1.6); audio.play('rumble', null, 1); this.shake(2);
  }
  updateGiantWall(dt) {
    const w = this.bigWall; w.t = (w.t || 0) + dt;
    for (const b of w.beams) { b.piv.rotation.z = Math.sin(w.t * 0.5 + b.ph) * 0.6; b.piv.rotation.x = 0.35 + Math.cos(w.t * 0.37 + b.ph) * 0.3; }
    // the wall is solid: you cannot walk through it, only through the hole
    for (const who of [this.mech, this.pilot]) {
      if (!who || who.dead || !who.pos) continue;
      if (who === this.mech && this.pilot && !this.mech.piloted) continue;
      const inHole = w.breach && Math.abs(who.pos.x - w.breach.x) < w.breach.half - 20;
      if (!inHole && Math.abs(who.pos.z - w.z) < w.T / 2 + 14) who.pos.z = who.pos.z > w.z ? w.z + w.T / 2 + 14 : w.z - w.T / 2 - 14;
    }
  }

  // THE LIVE EVENT (Patrick): a portal opens over the base, Cooper's mech gets SUCKED IN, and on the other side the
  // Earth is in pieces, floating across different realities. Titan X is waiting. (The mission drives the phases.)
  startLiveEvent() {
    const L = LIVE_EVENT, m = this.mech, col = (c, d) => { try { return '#' + new THREE.Color(c).getHexString(); } catch (e) { return d; } };
    const pc = col(L.portalColor, '#b07dff');
    const g = new THREE.Group(); g.position.set(m.pos.x, m.pos.y + 650, m.pos.z); g.rotation.x = Math.PI / 2;
    const noFog = { fog: false, depthWrite: false };
    const ring = new THREE.Mesh(new THREE.TorusGeometry(320, 40, 12, 60), new THREE.MeshBasicMaterial({ color: pc, ...noFog })); g.add(ring);
    const swirl = new THREE.Mesh(new THREE.CircleGeometry(300, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...noFog })); g.add(swirl);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(200, 5), new THREE.MeshBasicMaterial({ color: pc, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...noFog })); inner.position.z = -1; g.add(inner);
    g.scale.setScalar(0.01); this.scene.add(g);
    this.input.enabled = false; this.input.keys.clear(); if (this.input.buttons) this.input.buttons.clear();
    this.debugCam = { pos: m.pos.clone().add(new THREE.Vector3(-120, 60, -120)), look: g.position.clone() };
    this.liveEvent = { t: 0, phase: 'open', g, swirl, inner, pc, from: m.pos.clone() };
    audio.play('alarm'); this.shake(1);
    this.hud.alert('LIVE EVENT: THE SKY IS TEARING OPEN!', 5, true);
    this.nav.say('live1', 'Cooper... look UP! A PORTAL! It is pulling everything in. Hold on!', 3, 0);
  }
  updateLiveEvent(dt) {
    const s = this.liveEvent, m = this.mech; s.t += dt;
    s.g.rotation.z += dt * 0.6; s.swirl.rotation.z -= dt * 2.5; s.inner.rotation.z += dt * 4;
    if (s.phase === 'open') {
      s.g.scale.setScalar(Math.min(1, s.t / 3));
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 300 * s.g.scale.x; this.fx.glow(s.g.position.clone().add(new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 30, Math.sin(a) * r)), new THREE.Color(s.pc), 40, 0.6); }
      for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, d = 40 + Math.random() * 300; this.fx.glow(new THREE.Vector3(m.pos.x + Math.cos(a) * d, m.pos.y + Math.random() * 40, m.pos.z + Math.sin(a) * d), new THREE.Color('#c4c4d0'), 10, 1.2, new THREE.Vector3(0, 200 + Math.random() * 200, 0)); } // the ground is lifting up!
      if (s.t > 4) { s.phase = 'suck'; s.t = 0; m.root.visible = false; this.hud.alert('WE ARE GETTING SUCKED IN!', 3, true); this.nav.say('live2', 'AAAAH! We are going in!', 3, 0); audio.play('thunder', null, 1.4); }
    } else if (s.phase === 'suck') { // the camera (and Cooper) fly up into the portal, spinning
      const k = Math.min(1, s.t / 3.2);
      const up = s.from.clone().lerp(s.g.position, k * k);
      this.debugCam.pos.copy(up).add(new THREE.Vector3(Math.cos(s.t * 3) * 30 * (1 - k), -20, Math.sin(s.t * 3) * 30 * (1 - k)));
      this.debugCam.look.copy(s.g.position).add(new THREE.Vector3(0, 100, 0));
      for (let i = 0; i < 4; i++) this.fx.glow(this.debugCam.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 120, 40 + Math.random() * 80, (Math.random() - 0.5) * 120)), new THREE.Color(Math.random() < 0.5 ? s.pc : '#ffffff'), 16, 0.3);
      if (s.t > 3.2) {
        s.phase = 'inside'; s.t = 0;
        this.fx.flash(this.debugCam.pos, '#ffffff', 90000, 1.2); audio.play('explosion', null, 1);
        this.scene.remove(s.g);
        this.enterPandora('#3a1a6a', true); // the air on the other side of the portal
        this.placeEarthChunks();
        this.debugCam = null; m.root.visible = true; this.input.enabled = true;
        this.hud.alert('WHERE ARE WE?!', 4, true);
        this.nav.say('live3', 'We are... somewhere else. Look at the sky: those are PIECES OF EARTH, floating across different realities! Wait. Something BIG is here with us...', 3, 0);
      }
    }
  }
  // pieces of Earth floating in the sky: rock islands with grass and little buildings on top
  placeEarthChunks() {
    const m = this.mech.pos, mats = { rock: new THREE.MeshStandardMaterial({ color: '#6a5a4a', roughness: 0.9 }), grass: new THREE.MeshStandardMaterial({ color: '#4a9a3a', roughness: 0.9 }), bld: new THREE.MeshStandardMaterial({ color: '#9aa4b4', roughness: 0.6 }) };
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group(), a = i * 0.63 + Math.random() * 0.3, d = 500 + Math.random() * 1100, r = 40 + Math.random() * 90;
      const rock = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.6, 7), mats.rock); rock.rotation.x = Math.PI; rock.position.y = -r * 0.8; g.add(rock);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 6, 7), mats.grass); g.add(top);
      for (let b = 0; b < 3 + Math.floor(Math.random() * 4); b++) { const h = 10 + Math.random() * 40; const bl = new THREE.Mesh(new THREE.BoxGeometry(10 + Math.random() * 10, h, 10 + Math.random() * 10), mats.bld); bl.position.set((Math.random() - 0.5) * r, h / 2 + 3, (Math.random() - 0.5) * r); g.add(bl); }
      g.position.set(m.x + Math.cos(a) * d, m.y + 250 + Math.random() * 600, m.z + Math.sin(a) * d); g.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * 6, (Math.random() - 0.5) * 0.4);
      this.scene.add(g);
    }
  }
  // TITAN X (Patrick): "A mech." An evil GIANT mech, much bigger than yours, with a glowing X on its chest.
  // It is built from the same code as the Outcast mechs; only its numbers are different. That is reusing code!
  spawnTitanX() {
    const L = LIVE_EVENT, m = this.mech, a = this.view.yaw + (Math.random() - 0.5), d = 420, B = this.city.bound - 150;
    const col = (c, d2) => { try { return '#' + new THREE.Color(c).getHexString(); } catch (e) { return d2; } };
    const x = THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z = THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, -B, B);
    const size = Math.max(1, Math.min(4, +L.titanSize || 2.5)), xc = col(L.xColor, '#ff2a5a');
    const k = new OutcastMech(this, { x, z, frame: 'titan', size, boss: true, glow: xc, color: col(L.titanColor, '#1a1a24'),
      hp: Math.round(1200 * Math.max(1, Math.min(10, +L.titanHealth || 3))), name: String(L.titanName || 'TITAN X').slice(0, 30).toUpperCase() });
    k.spec = { name: k.name }; k.cat = 5;
    const xm = new THREE.MeshStandardMaterial({ color: '#000', emissive: xc, emissiveIntensity: 4 });
    for (const r of [0.75, -0.75]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 16, 1.2), xm); bar.position.set(0, 7, 6.9); bar.rotation.z = r; k.model.j.chest.add(bar); } // the glowing X
    for (const s2 of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(1.2, 7, 6), xm); horn.position.set(s2 * 3, 7, 0); horn.rotation.z = -s2 * 0.5; k.model.j.head.add(horn); } // two glowing horns
    this.kaijus.push(k);
    this.hud.alert(`${k.name} IS HERE!`, 5, true);
    this.nav.say('titanx', `That is ${k.name}! An evil GIANT MECH, way bigger than us! Shoot the head, that is its cockpit!`, 3, 0);
    return k;
  }

  // PART 6 (Patrick): the wreck of the MARK 3 GIPSY ORION. Our own design: dark blue and silver, with the spinning
  // Reactor Core chest from the hangar ("a spinning disk like that part in the hangar"). It still spins slowly.
  placeOrionWreck(x, z) {
    const O = GIPSY_ORION, model = buildMech({ primary: O.color || '#1a2a5a', accent: O.trim || '#c0c8d4', glow: O.glow || '#38d8ff', frame: 'titan', left: 'cannon', right: 'fist', head: 'dome', chest: 'reactor' });
    const y = this.city.groundAt(x, z);
    model.root.position.set(x, y + 8, z); model.root.rotation.set(-1.25, 0.6, 0.25); // fallen back against the ground
    if (model.j.elbowL) model.j.elbowL.visible = false; // one arm was torn off
    this.scene.add(model.root);
    this.orionWreck = { model, x, z, y };
    return this.orionWreck;
  }
  updateOrionWreck(dt) {
    const w = this.orionWreck, j = w.model.j;
    if (j.reactorSpin) j.reactorSpin.rotation.z += dt * 0.8; // a little power left
    if (Math.random() < 0.3) this.fx.glow(new THREE.Vector3(w.x + (Math.random() - 0.5) * 30, w.y + 20 + Math.random() * 60, w.z + (Math.random() - 0.5) * 30), new THREE.Color('#5a5a6a'), 30, 1.2);
    if (Math.random() < 0.05) this.fx.sparks(new THREE.Vector3(w.x, w.y + 25, w.z), 8);
  }

  // PART 6 (Patrick): KNIFE HEAD. "A head like a knife." "4 claws, a tail, 4 eyes and 2 legs." Our own design.
  spawnKnifeHead(x, z) {
    const K = KNIFE_HEAD, cat = Math.max(1, Math.min(5, Math.round(+K.category) || 4));
    const k = new Kaiju(this, { cat, type: 'brute', x, z, from: 'ground' });
    k.name = String(K.name || 'KNIFE HEAD').slice(0, 30).toUpperCase();
    k.maxHp = k.hp = Math.round(k.hp * Math.max(1, Math.min(10, +K.health || 2)));
    const size = Math.max(1, Math.min(3, +K.size || 1.3));
    k.scale *= size; k.root.scale.setScalar(k.scale); k.radius = k.model.radius * k.scale; k.height = k.model.height * k.scale;
    this.knifeHeadLook(k);
    this.kaijus.push(k);
    return k;
  }
  knifeHeadLook(k) {
    const K = KNIFE_HEAD, mm = k.model.mats, j = k.model.j, col = (c, d) => { try { return '#' + new THREE.Color(c).getHexString(); } catch (e) { return d; } };
    const skin = col(K.color, '#4a3a5a');
    mm.skin.color.set(skin); mm.skin.emissive.set(skin); mm.skin.emissiveIntensity = 0.15;
    const blade = mm.tooth; // the claws
    const eye = new THREE.MeshStandardMaterial({ color: '#000', emissive: col(K.eyeColor, '#ffd23a'), emissiveIntensity: 3.5 });
    const h = j.head;
    // the KNIFE (Patrick: "the same color as the skin, and the face forward, and blend in"): a long flat blade made of
    // its own skin, growing out of the top of the head and pointing FORWARD past the snout
    const kn = new THREE.Mesh(new THREE.ConeGeometry(7, 40, 4), mm.skin); kn.scale.x = 0.22; kn.position.set(0, 3.8, 13); kn.rotation.x = 1.6; kn.castShadow = true; h.add(kn);
    const ridge = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mm.skin); ridge.scale.set(3, 3.2, 9); ridge.position.set(0, 4, 4); h.add(ridge); // blends the knife into the head
    // 4 eyes, two on each side
    for (const s of [-1, 1]) for (const [ey, ez] of [[3.2, 9.5], [1.6, 11.5]]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), eye); e.position.set(s * 4.3, ey, ez); h.add(e);
    }
    // claws: Patrick said 4 (he can change it)
    const n = Math.max(2, Math.min(6, Math.round(+K.claws) || 4));
    for (const a of j.arms || []) {
      for (let i = a.hand.children.length - 1; i >= 0; i--) a.hand.remove(a.hand.children[i]);
      for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 7, 6), blade); c.position.set((i - (n - 1) / 2) * 1.5, 0, 0); c.rotation.x = Math.PI * 0.8; a.hand.add(c); }
    }
  }

  placeLifebridge(x, z) {
    const y = this.city.groundAt(x, z), g = new THREE.Group(); g.position.set(x, y, z);
    const metal = new THREE.MeshStandardMaterial({ color: '#b8c0cc', metalness: 0.7, roughness: 0.3 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 11, 3, 24), metal); base.position.y = 1.5; g.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 2, 24), metal); top.position.y = 17; g.add(top);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 13, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#38d8ff', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    glass.position.y = 9.5; g.add(glass);
    const rings = [];
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.35, 8, 32), new THREE.MeshBasicMaterial({ color: '#38d8ff' })); r.rotation.x = Math.PI / 2; r.position.y = 4 + i * 5; g.add(r); rings.push(r); }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(10, 2.2, 0.4), new THREE.MeshBasicMaterial({ color: '#ffd23a' })); sign.position.set(0, 20, 0); g.add(sign);
    this.scene.add(g);
    this.lifebridge = { g, x, z, y, rings, glass, power: 0, t: 0 };
    return this.lifebridge;
  }

  // the old pilot: a soldier in a blue suit with a gold star on his helmet
  makeOldPilot(x, z) {
    const g = new THREE.Group(), y = this.city.groundAt(x, z);
    const suit = new THREE.MeshStandardMaterial({ color: '#2a5ad8', roughness: 0.6 }), gold = new THREE.MeshStandardMaterial({ color: '#ffd23a', metalness: 0.6, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 2.4, 4, 8), suit); body.position.y = 2.3; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshStandardMaterial({ color: '#c8f0ff', roughness: 0.2 })); head.position.y = 4.7; g.add(head);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), gold); star.position.set(0, 5.9, 0); g.add(star);
    g.scale.setScalar(1.5); g.position.set(x, y, z); this.scene.add(g);
    return g;
  }

  updateLifebridge(dt) {
    const L = this.lifebridge; L.t += dt;
    const k = L.power;
    for (let i = 0; i < L.rings.length; i++) { L.rings[i].position.y = 4 + i * 5 + Math.sin(L.t * (1 + k) + i) * k * 1.5; L.rings[i].material.color.set(i < k ? '#7aff8a' : '#38d8ff'); }
    L.glass.material.opacity = 0.2 + 0.1 * k + (L.wake ? 0.4 * Math.abs(Math.sin(L.t * 8)) : 0);
  }

  // PLANET 4547B: "a lot of lava". Glowing lava pools on flat ground. Walking in one hurts!
  placeLava(n, avoid) {
    const col = new THREE.Color(PLANET_4547B.lavaColor || '#ff5a1a'), mat = new THREE.MeshBasicMaterial({ color: col });
    const crust = new THREE.MeshBasicMaterial({ color: '#2a1a14' });
    this.lava = { pools: [], t: 0, col };
    for (let tries = 0; tries < n * 30 && this.lava.pools.length < n; tries++) {
      const x = (Math.random() - 0.5) * 3400, z = (Math.random() - 0.5) * 3400, r = 25 + Math.random() * 45;
      if (avoid.some((a) => Math.hypot(a.x - x, a.z - z) < a.r + r)) continue;
      const hs = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dz]) => this.city.groundAt(x + dx, z + dz));
      const y = Math.max(...hs); if (y - Math.min(...hs) > 6 || y < 1) continue; // only on flat dry land
      const g = new THREE.Group(); g.position.set(x, y + 0.4, z);
      const ring = new THREE.Mesh(new THREE.CircleGeometry(r + 5, 20), crust); ring.rotation.x = -Math.PI / 2; g.add(ring);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 20), mat); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.3; g.add(pool);
      this.scene.add(g); this.lava.pools.push({ x, z, y, r, g });
    }
  }

  updateLava(dt) {
    const L = this.lava; L.t += dt;
    if (Math.random() < 0.6 && L.pools.length) { const q = L.pools[(Math.random() * L.pools.length) | 0]; this.fx.glow(new THREE.Vector3(q.x + (Math.random() - 0.5) * q.r, q.y + 4, q.z + (Math.random() - 0.5) * q.r), L.col, 22, 0.8); }
    const p = this.pilot; if (!p || p.dead) return;
    for (const q of L.pools) if (Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < q.r && p.pos.y < q.y + 6) {
      p.takeDamage(Math.max(5, Math.min(100, +PLANET_4547B.lavaHurt || 20)) * dt);
      if (!L.warned) { L.warned = true; this.nav.say('lavaHot', 'HOT HOT HOT! That is LAVA! Get out of it!', 3, 0); }
      break;
    }
  }

  // a crash survivor: a little soldier in an orange suit. Hurt ones lie on the ground with a red light over them.
  makeSurvivor(x, z, hurt) {
    const g = new THREE.Group(), y = this.city.groundAt(x, z);
    const suit = new THREE.MeshStandardMaterial({ color: '#e87a2a', roughness: 0.6 }), skin = new THREE.MeshStandardMaterial({ color: '#f0d0b0', roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 2.4, 4, 8), suit); body.position.y = 2.3; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), skin); head.position.y = 4.6; g.add(head);
    g.scale.setScalar(1.5); g.position.set(x, y, z);
    if (hurt) { g.rotation.z = Math.PI / 2; g.position.y = y + 1.6; }
    this.scene.add(g);
    return { g, x, z, hurt, helped: false, met: false, beacon: hurt ? this.addBeacon(x, z, '#ff3a5a') : null, holdT: 0 };
  }

  // PART 4, before you have built a new mech: you are on foot. The old mech is smashed and hidden.
  goOnFoot() {
    const m = this.mech; if (!m || this.pilot) return;
    if (this.nav.clear) this.nav.clear();
    const at = m.pos.clone();
    m.root.visible = false; m.piloted = false; m.wrecked = true; m.takeDamage = () => {}; m.vel.set(0, 0, 0);
    m.setPosition(1900, this.city.groundAt(1900, 1500), 1500);
    this.pilot = new Pilot(this, this.cfg, at.setY(at.y + 4));
  }

  // Ring Moon aliens that chase the pilot. Returns the list, so a mission can count them.
  spawnHunters(n, near, list = []) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, at = new THREE.Vector3(near.x + Math.sin(a) * 75, 0, near.z + Math.cos(a) * 75);
      this.aliens.spawnAlien(at); const al = this.aliens.list[this.aliens.list.length - 1]; al.hunter = true; list.push(al);
    }
    return list;
  }

  updateCrashScene(dt) {
    const s = this.crashScene; if (!s) return;
    if (s.crashed && Math.random() < 0.5) { // a tall column of fire and smoke over the wreck, so you can always find it
      const h = 100 + Math.random() * 900;
      this.fx.glow(s.wreckAt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 300, h, (Math.random() - 0.5) * 300)), new THREE.Color(h > 500 ? '#5a5a6a' : '#ff8a3a'), 260, 1.5);
    }
    if (s.done) return;
    s.t += dt;
    // first: Unkhon, defeated (Patrick: "at the start of the cut scene"). He is a dead planet in the sky now.
    if (s.t < 4) {
      if (this.unkhonPlanet) this.debugCam.look.copy(this.unkhonPlanet.getWorldPosition(new THREE.Vector3()));
      if (!s.intro) { s.intro = true; this.hud.alert('UNKHON IS DEFEATED!', 4, true); this.nav.say('unkhonDead', 'Look. That dark planet is UNKHON. We beat him! Earth is a TYPE 100 CIVILIZATION now. Now we explore his Ring Moon...', 3, 0); }
      return;
    }
    const t = s.t - 4;
    const fire = new THREE.Color('#ff7a1a');
    if (t < 5) { // the ship falls, on fire
      if (!s.mayday) { s.mayday = true; this.nav.say('crash1', 'MAYDAY! MAYDAY! The capital ship is going down! Get to the escape pods!', 3, 0); }
      const k = t / 5; s.ship.position.lerpVectors(s.shipFrom, s.wreckAt.clone().setY(s.wreckAt.y + 30), k * k);
      s.ship.rotation.z += dt * 0.3;
      for (let i = 0; i < 3; i++) this.fx.glow(s.ship.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 200, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 300)), fire, 120, 0.6);
      this.debugCam.look.lerp(s.ship.position, 0.2);
    } else if (!s.crashed) { // BOOM, far far away
      s.crashed = true;
      s.ship.position.copy(s.wreckAt).setY(s.wreckAt.y + 350); s.ship.lookAt(s.wreckAt.x - 250, s.wreckAt.y - 300, s.wreckAt.z - 250); s.ship.rotateZ(0.5); // nose stuck in the ground, tail sticking up high: you can see it from far away
      for (let i = 0; i < 4; i++) this.fx.ring(s.wreckAt.clone().setY(s.wreckAt.y + 5), 20, 600 + i * 200, 1.5 + i * 0.3, '#ff9a3a', 0.9);
      this.fx.flash(s.wreckAt.clone().setY(s.wreckAt.y + 100), '#ffb03a', 80000, 1.5); this.fx.explosion(s.wreckAt.clone().setY(s.wreckAt.y + 60), 4);
      audio.play('explosion', null, 1.5); this.shake(1.5);
      // a GIANT fireball (Patrick: "you see it explode and stay there")
      s.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffb03a', transparent: true, opacity: 0.9, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.ball.position.copy(s.wreckAt).setY(s.wreckAt.y + 100); this.scene.add(s.ball); s.ballT = 0;
      this.hud.alert('THE CAPITAL SHIP CRASHED!', 4, true);
      this.nav.say('crash2', 'The ship crashed... way, way over there. Your mech was still inside it!', 3, 0);
      s.pod.visible = true;
    }
    if (s.ball) { // the fireball swells up and fades away
      s.ballT += dt; const k = s.ballT / 2.2;
      s.ball.scale.setScalar(80 + 700 * Math.sqrt(Math.min(1, k))); s.ball.material.opacity = 0.9 * Math.max(0, 1 - k);
      s.ball.material.color.set(k < 0.4 ? '#fff2a8' : '#ff7a1a');
      if (k >= 1) { this.scene.remove(s.ball); s.ball = null; }
    }
    if (t >= 5 && t < 7) this.debugCam.look.lerp(s.wreckAt.clone().setY(s.wreckAt.y + 150), 0.2); // look at the crash for a bit
    if (t >= 7 && t < 10) { // the escape pod comes down toward the beach
      const k = (t - 7) / 3; s.pod.position.lerpVectors(s.podFrom, s.podAt, k); s.pod.rotation.x += dt * 3;
      this.fx.glow(s.pod.position.clone(), fire, 30, 0.4);
      this.debugCam.look.lerp(s.pod.position, 0.25);
    } else if (t >= 10 && !s.landed) {
      s.landed = true; s.pod.position.copy(s.podAt).setY(s.podAt.y + 4); s.pod.rotation.set(1.2, 0.4, 0);
      this.fx.ring(s.podAt.clone().setY(s.podAt.y + 2), 6, 120, 1, '#e8dcc0', 0.9); this.fx.dust(s.podAt, 1.5, 12); audio.play('stomp', s.podAt, 1.2); this.shake(1);
      this.hud.alert('YOUR ESCAPE POD CRASHED ON THE BEACH!', 4, true);
    }
    if (t >= 11.5 && !s.out) { // you climb out
      s.out = true;
      this.pilot = new Pilot(this, this.cfg, s.podAt.clone().setY(s.podAt.y + 6));
      this.pilot.vel.set(6, 12, 6);
      this.nav.say('crash3', `You made it! You are on ${String(RING_MOON.name || 'the Ring Moon')}. No mech. Just you. SURVIVAL RISING!`, 3, 0);
    }
    if (s.out && this.pilot) this.debugCam.look.lerp(this.pilot.pos.clone().setY(this.pilot.pos.y + 2), 0.2);
    if (t >= 14.5) { s.done = true; this.debugCam = null; this.input.enabled = true; if (this.hud.cross) this.hud.cross.style.visibility = ''; }
  }

  // the very end of part 2 (Patrick: "his head gets ripped off"): a capital ship's tractor beam grabs one of the God
  // Dragon's heads and yanks it off. It flies up into the ship. Cartoon style: a pop, sparks, and no more head.
  ripHead(k) {
    const xh = k && k.model.j.extraHeads && k.model.j.extraHeads[0];
    if (!xh) return;
    const head = xh.head, wp = head.getWorldPosition(new THREE.Vector3()), ws = head.getWorldScale(new THREE.Vector3()), wq = head.getWorldQuaternion(new THREE.Quaternion());
    head.parent.remove(head); head.position.copy(wp); head.scale.copy(ws); head.quaternion.copy(wq); this.scene.add(head);
    xh.neck.scale.y = 0.5;
    this.fx.explosion(wp, 2.5); this.fx.sparks(wp, 40); audio.play('explosion', wp, 1.5); this.shake(2, wp);
    let to = wp.clone().add(new THREE.Vector3(0, 1400, 0));
    if (this.capShips && this.capShips[0]) to = this.capShips[0].g.getWorldPosition(new THREE.Vector3());
    this.flyingHead = { g: head, from: wp, to, t: 0 };
    this.hud.alert('THE TRACTOR BEAM RIPPED OFF ONE OF ITS HEADS!', 6, true);
  }

  // a Kree-Lin rider and titan on OUR side (blue halo). They fight the Void Kaiju with you.
  spawnKreeFriend() {
    const m = this.mech, a = Math.random() * 6.28, d = 150 + Math.random() * 90, B = this.city.bound - 150;
    let rc = '#2a7aff'; try { rc = '#' + new THREE.Color(KREE_LIN.color).getHexString(); } catch (e) { /* keep blue */ }
    const k = new Kaiju(this, { cat: 4, x: THREE.MathUtils.clamp(m.pos.x + Math.cos(a) * d, -B, B), z: THREE.MathUtils.clamp(m.pos.z + Math.sin(a) * d, this.city.waterEdge + 120, B), from: 'ground', friendly: true, titan: { name: 'Pandora', color: '#3ac8b0', rider: rc } });
    k.name = 'Kree-Lin Friend';
    this.kaijus.push(k);
    this.hud.alert('A KREE-LIN RIDER IS ON YOUR SIDE', 4);
    return k;
  }

  // Hundun's own monster: a sand worm bursts up out of the sand near you
  spawnSandWorm(cat = 3) {
    const m = this.mech, a = this.view.yaw + (Math.random() - 0.5) * 2.4, d = 300 + Math.random() * 180, B = this.city.bound - 150;
    const k = new Kaiju(this, { cat, x: THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z: THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, this.city.waterEdge + 120, B), from: 'ground', worm: true });
    this.kaijus.push(k);
    this.hud.alert(`SAND WORM: ${k.name.replace('Sand Worm ', '').toUpperCase()}`, 4, true);
    this.nav.say('sandWorm', `A sand worm! It came straight up out of the sand. Watch that mouth! Category ${cat}.`, 3, 25);
    this.shake(1.6, k.pos);
    return k;
  }

  // things that fall out of the black hole
  spawnVoidKaiju(cat = 3) {
    let col = '#7a2aff'; try { col = '#' + new THREE.Color(BLACK_HOLE.voidColor).getHexString(); } catch (e) { /* keep purple */ }
    const k = this.spawnStarKaiju(cat, col, 'Void');
    return k;
  }

  blackHolePos() { return this.blackHole.g.getWorldPosition(new THREE.Vector3()); }

  // things on the ground get pulled up toward the black hole (call every frame)
  blackHolePull() {
    if (!this.blackHole) return;
    const m = this.mech.pos, dir = this.blackHolePos().sub(m).normalize();
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * 6.28, d = 20 + Math.random() * 320, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d;
      this.fx.glow(new THREE.Vector3(x, this.city.groundAt(x, z) + 3, z), new THREE.Color(Math.random() < 0.5 ? '#c4c4d0' : '#ffb04a'), 8 + Math.random() * 10, 1.6, dir.clone().multiplyScalar(160 + Math.random() * 120));
    }
    this.shake(0.35, m);
  }

  // "then arrive at Pandora": the same ground you are standing on becomes another world. An ORIGINAL planet:
  // green-blue air, two suns, a ringed giant in the sky and glowing crystal trees.
  enterPandora(air = '#1f8a7a', quiet = false) {
    let col = '#1f8a7a'; try { col = '#' + new THREE.Color(air).getHexString(); } catch (e) { /* keep teal */ }
    const c = new THREE.Color(col);
    this.scene.fog = new THREE.Fog(col, 380, 3600);
    this.scene.background = c.clone().multiplyScalar(0.55);
    if (this.city.sky) this.city.sky.visible = false;
    if (this.city.sun) this.city.sun.color.set('#fff0c8');
    this.scene.add(new THREE.HemisphereLight('#c8fff0', '#3a2a5a', 0.9));
    this.starEyes = null; this.galaxyDisc = null; this.blackHole = null; this.planets = null; this.moonBits = null; this.moonEye = null;
    const sky = this.sky || (this.sky = new THREE.Group()); if (!sky.parent) this.scene.add(sky); sky.clear();
    const noFog = { fog: false, depthWrite: false };
    sky.add(new THREE.Mesh(new THREE.SphereGeometry(8000, 24, 16), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(0.7), side: THREE.BackSide, ...noFog })));
    const sun1 = new THREE.Mesh(new THREE.SphereGeometry(300, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff2a8', ...noFog })); sun1.position.set(2800, 2600, -3600); sky.add(sun1);
    const sun2 = new THREE.Mesh(new THREE.SphereGeometry(170, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff8ad8', ...noFog })); sun2.position.set(3500, 2100, -2900); sky.add(sun2);
    const giant = new THREE.Group(); giant.position.set(-2900, 2900, -3500);
    giant.add(new THREE.Mesh(new THREE.SphereGeometry(900, 28, 20), new THREE.MeshBasicMaterial({ color: '#7a5ad8', ...noFog })));
    const rg = new THREE.Mesh(new THREE.RingGeometry(1150, 1800, 48), new THREE.MeshBasicMaterial({ color: '#d8c8ff', side: THREE.DoubleSide, transparent: true, opacity: 0.7, ...noFog })); rg.rotation.x = 1.2; giant.add(rg);
    sky.add(giant);
    if (this.city.theme === 'ringmoon') { // the Ring Moon: a huge ring across the whole sky, and the big planet it goes round
      let rc = '#f0d8a8'; try { rc = '#' + new THREE.Color(RING_MOON.ringColor).getHexString(); } catch (e) { /* sand */ }
      sun2.visible = false;
      for (const [r0, r1, op] of [[5200, 5900, 0.75], [6000, 6500, 0.5], [6600, 6800, 0.35]]) {
        const band = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 96), new THREE.MeshBasicMaterial({ color: rc, side: THREE.DoubleSide, transparent: true, opacity: op, ...noFog }));
        band.rotation.x = -1.25; band.rotation.y = 0.3; band.position.y = -1200; sky.add(band);
      }
      giant.position.set(2600, 2200, -3800); giant.scale.setScalar(1.6);
      // Patrick: "Unkhon is a planet, he was defeated." The big planet in the sky is Unkhon: dark, cracked and dead now.
      giant.children[0].material.color.set('#2a2630'); giant.children[1].visible = false; this.unkhonPlanet = giant;
      const crack = new THREE.MeshBasicMaterial({ color: '#ff5a1a', ...noFog });
      for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(18, 18, 520 + Math.random() * 500), crack); const a = Math.random() * 6.28, b = (Math.random() - 0.5) * 2; c.position.set(Math.cos(a) * Math.cos(b) * 905, Math.sin(b) * 905, Math.sin(a) * Math.cos(b) * 905); c.lookAt(0, 0, 0); c.rotateY(Math.PI / 2); giant.add(c); }
    }
    if (this.city.theme === 'p4547' || this.city.theme === 'gzero') { sun2.visible = false; giant.visible = false; } // Planet 4547B: one sun, like Earth
    if (this.city.theme === 'hundun') { // Hundun has one sun and its own moons, and no ringed giant
      sun2.visible = false; giant.visible = false;
      const nM = Math.max(0, Math.min(6, Math.round(Number.isFinite(+HUNDUN.moons) ? +HUNDUN.moons : 2)));
      for (let i = 0; i < nM; i++) { const mn = new THREE.Mesh(new THREE.SphereGeometry(260 + (i % 3) * 110, 20, 14), new THREE.MeshBasicMaterial({ color: i % 2 ? '#e8e0d0' : '#c4c4d0', ...noFog })); const a = -2.2 + i * 0.75; mn.position.set(Math.cos(a) * 4200, 2300 + (i % 2) * 700, Math.sin(a) * 4200); sky.add(mn); }
    }
    this.skyShips = new THREE.Group(); this.skyWreck = new THREE.Group();
    // crystal trees all around you
    const m = this.mech.pos, cols = ['#5affc8', '#8ad8ff', '#ff8ad8', '#fff2a8'];
    for (let i = 0; i < (this.city.kind === 'pandora' ? 0 : this.lowPower ? 24 : 48); i++) { // the Pandora map grows its own crystal trees
      const a = Math.random() * 6.28, d = 90 + Math.random() * 700, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d, h = 70 + Math.random() * 170;
      const t = new THREE.Mesh(new THREE.ConeGeometry(h * 0.16, h, 5), new THREE.MeshBasicMaterial({ color: cols[i % 4], transparent: true, opacity: 0.85 }));
      t.position.set(x, this.city.groundAt(x, z) + h / 2 - 2, z); t.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * 6, (Math.random() - 0.5) * 0.3);
      this.scene.add(t);
    }
    if (!quiet) { this.fx.flash(new THREE.Vector3(m.x, m.y + 60, m.z), '#ffffff', 80000, 1.5); this.hud.alert('WELCOME TO PANDORA', 7, true); }
  }

  // ---- Chapter 5: PANDORA (Patrick, 2026-11-28): "Rest of the campaign is on Pandora. Make space buildings."
  // kind: 'dome' | 'tower' | 'pad' | 'solar'. They pop up out of the ground. You can walk through them.
  addSpaceBuilding(kind, x, z) {
    const col = (v, d) => { try { return new THREE.Color(v); } catch (e) { return new THREE.Color(d); } };
    const white = new THREE.MeshStandardMaterial({ color: '#e6ecf4', metalness: 0.4, roughness: 0.5 });
    const dark = new THREE.MeshStandardMaterial({ color: '#39404e', metalness: 0.6, roughness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: col(SPACE_BASE.domeColor, '#8ad8ff'), transparent: true, opacity: 0.55, metalness: 0.2, roughness: 0.1, emissive: col(SPACE_BASE.domeColor, '#8ad8ff'), emissiveIntensity: 0.35 });
    const lamp = new THREE.MeshBasicMaterial({ color: col(SPACE_BASE.lightColor, '#ff3a3a') });
    const g = new THREE.Group(); let light = null;
    if (kind === 'dome') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(46, 50, 10, 24), white); base.position.y = 5; g.add(base);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(44, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.y = 10; g.add(dome);
      for (let i = 0; i < 6; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(44, 1.2, 5, 16, Math.PI), white); rib.position.y = 10; rib.rotation.y = i * Math.PI / 6; g.add(rib); }
      const door = new THREE.Mesh(new THREE.BoxGeometry(14, 16, 12), dark); door.position.set(0, 8, 48); g.add(door);
      light = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 6), lamp); light.position.y = 56; g.add(light);
    } else if (kind === 'tower') {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(6, 12, 150, 10), white); leg.position.y = 75; g.add(leg);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(20, 14, 18, 12), dark); pod.position.y = 150; g.add(pod);
      const win = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 20.5, 6, 12), glass); win.position.y = 152; g.add(win);
      const dish = new THREE.Mesh(new THREE.SphereGeometry(16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), white); dish.position.set(0, 168, 0); dish.rotation.x = Math.PI + 0.7; g.add(dish);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 50, 5), dark); mast.position.y = 185; g.add(mast);
      light = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6), lamp); light.position.y = 212; g.add(light);
    } else if (kind === 'pad') {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(70, 74, 6, 28), dark); pad.position.y = 3; g.add(pad);
      const ring = new THREE.Mesh(new THREE.RingGeometry(52, 58, 32), new THREE.MeshBasicMaterial({ color: '#ffd23a', side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 6.3; g.add(ring);
      // a small shuttle from the Venture Stars, parked
      const hull = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 64), white); hull.position.y = 20; g.add(hull);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(10, 22, 4), white); nose.rotation.x = Math.PI / 2; nose.rotation.z = Math.PI / 4; nose.position.set(0, 20, 43); g.add(nose);
      for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(26, 2, 26), white); w.position.set(sx * 20, 18, -18); g.add(w); const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 14, 5), dark); leg.position.set(sx * 9, 9, 10); g.add(leg); }
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(18.4, 2.4, 44), new THREE.MeshBasicMaterial({ color: '#5ac8ff' })); stripe.position.y = 22; g.add(stripe);
      light = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 6), lamp); light.position.set(0, 9, 66); g.add(light);
    } else {
      for (let i = 0; i < 3; i++) { const post = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 22, 6), dark); post.position.set((i - 1) * 40, 11, 0); g.add(post); const panel = new THREE.Mesh(new THREE.BoxGeometry(34, 1.5, 22), new THREE.MeshStandardMaterial({ color: '#1a2a6a', metalness: 0.8, roughness: 0.2, emissive: '#0a1a4a', emissiveIntensity: 0.6 })); panel.position.set((i - 1) * 40, 23, 0); panel.rotation.x = -0.5; g.add(panel); }
    }
    if (kind === 'dome' || kind === 'pad') {
      // the people who live here. Pandora's air is toxic to humans (Patrick), so every one of them wears a space helmet.
      const suit = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.6 }), bubble = new THREE.MeshStandardMaterial({ color: '#c8f0ff', transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3 });
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.6, d = kind === 'dome' ? 62 : 84, person = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 2.2, 4, 8), i === 1 ? new THREE.MeshStandardMaterial({ color: '#ff8a2a', roughness: 0.6 }) : suit); body.position.y = 2.4; person.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), new THREE.MeshStandardMaterial({ color: '#e8b890', roughness: 0.8 })); head.position.y = 4.6; person.add(head);
        const helmet = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 10), bubble); helmet.position.y = 4.7; person.add(helmet);
        const tank = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.7), dark); tank.position.set(0, 2.9, -1.1); person.add(tank);
        person.position.set(Math.cos(a) * d, 1, Math.sin(a) * d); person.rotation.y = a;
        g.add(person);
      }
    }
    g.position.set(x, this.city.groundAt(x, z) - 1, z); g.rotation.y = Math.random() * 6.28; g.scale.setScalar(0.01);
    this.scene.add(g);
    this.spaceB.push({ g, t: 0, light, kind });
    this.fx.ring(new THREE.Vector3(x, g.position.y + 3, z), 6, 80, 0.8, '#8ad8ff', 0.8);
    audio.play('uiBig', g.position, 0.6);
    return g;
  }

  // the whole base at once, around a point: as many domes and towers as Patrick's file says, a landing pad, solar panels
  buildSpaceBase(cx, cz, skip = 0) {
    const domes = Math.max(1, Math.min(6, Math.round(+SPACE_BASE.domes) || 2)), towers = Math.max(1, Math.min(4, Math.round(+SPACE_BASE.towers) || 1));
    const list = ['pad', ...Array(domes).fill('dome'), ...Array(towers).fill('tower'), 'solar'];
    list.forEach((kind, i) => {
      if (i < skip) return;
      const a = i * 2.4, d = i === 0 ? 0 : 130 + (i % 3) * 70;
      this.addSpaceBuilding(kind, cx + Math.cos(a) * d, cz + Math.sin(a) * d);
    });
    this.baseAt = { x: cx, z: cz };
  }

  // a Pandora titan with a Kree-Lin rider on its back
  spawnTamedTitan(chief = false) {
    const m = this.mech, v = this.city.places.village, d = 380 + Math.random() * 160, B = this.city.bound - 150;
    const a = (v ? Math.atan2(v.x - m.pos.x, v.z - m.pos.z) : this.view.yaw) + (Math.random() - 0.5) * 1.2; // they ride in from their village
    let rc = '#2a7aff'; try { rc = '#' + new THREE.Color(KREE_LIN.color).getHexString(); } catch (e) { /* keep blue */ }
    const k = new Kaiju(this, { cat: chief ? 5 : 4, x: THREE.MathUtils.clamp(m.pos.x + Math.sin(a) * d, -B, B), z: THREE.MathUtils.clamp(m.pos.z + Math.cos(a) * d, this.city.waterEdge + 120, B), from: 'ground', titan: { name: 'Pandora', color: '#3ac8b0', rider: rc, chief } });
    this.kaijus.push(k);
    this.hud.alert(chief ? 'THE KREE-LIN CHIEF!' : `KREE-LIN RIDER: ${k.name.toUpperCase()}`, 5, true);
    this.shake(1.6, k.pos);
    return k;
  }

  // Part 6: the Earth has been corrupted. A sick green haze, purple growths all over the land, glowing nests.
  enterCorruption() {
    this.scene.fog = new THREE.Fog('#2f4a33', 320, 3000);
    this.scene.background = new THREE.Color('#16241a');
    if (this.city.sky) this.city.sky.visible = false;
    if (this.city.sun) { this.city.sun.color.set('#c8ffb0'); this.city.sun.intensity *= 0.8; }
    this.scene.add(new THREE.HemisphereLight('#8aff9a', '#3a1a4a', 0.8));
    const sky = this.sky = new THREE.Group();
    const noFog = { fog: false, depthWrite: false };
    sky.add(new THREE.Mesh(new THREE.SphereGeometry(8000, 24, 16), new THREE.MeshBasicMaterial({ color: '#1c3020', side: THREE.BackSide, ...noFog })));
    this.skyShips = new THREE.Group(); this.skyWreck = new THREE.Group();
    // far-off hive towers on the horizon
    const tower = new THREE.MeshBasicMaterial({ color: '#6a2a8a', ...noFog });
    for (let i = 0; i < 14; i++) { const a = i * 0.45 + 0.2, h = 900 + (i % 4) * 400; const t = new THREE.Mesh(new THREE.ConeGeometry(160 + (i % 3) * 80, h, 6), tower); t.position.set(Math.cos(a) * 5200, h / 2 - 100, Math.sin(a) * 5200); this.skyWreck.add(t); }
    sky.add(this.skyShips, this.skyWreck);
    this.scene.add(sky);
    // growths across the land near where you are
    const vine = new THREE.MeshStandardMaterial({ color: '#5a1f7a', roughness: 0.7, emissive: '#2a0a3a', emissiveIntensity: 1 });
    const bulb = new THREE.MeshBasicMaterial({ color: '#7dffb0' });
    const m = this.mech.pos, N = this.lowPower ? 55 : 110;
    const vines = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), vine, N), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), bulb, N);
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler();
    for (let i = 0; i < N; i++) {
      const a = Math.random() * 6.28, r = 120 + Math.random() * 1900, x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r, h = 30 + Math.random() * 130;
      const gy = this.city.groundAt(x, z);
      q.setFromEuler(e.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5));
      vines.setMatrixAt(i, mat.compose(p.set(x, gy + h / 2 - 3, z), q, sc.set(6 + Math.random() * 9, h, 6 + Math.random() * 9)));
      bulbs.setMatrixAt(i, mat.compose(p.set(x, gy + h + 2, z), q, sc.setScalar(4 + Math.random() * 5)));
    }
    vines.frustumCulled = bulbs.frustumCulled = false;
    this.scene.add(vines, bulbs);
  }

  // Part 7: the tripods are tearing open a new dimension. A purple rift in the sky with new planets inside it.
  // this.riftK (0 to 1) is how far open it is.
enterRift(count = 1, unstable = false) {
    const noFog = { fog: false, depthWrite: false };
    const spots = [[1500, 3600, -4200], [-3200, 3000, -3000], [3600, 2800, 1200], [-1200, 4200, 3600], [-4200, 2600, 600]];
    this.riftList = []; this.riftUnstable = unstable;
    const all = this.rift = new THREE.Group();
    for (let n = 0; n < count; n++) {
      const rift = new THREE.Group();
      rift.add(new THREE.Mesh(new THREE.CircleGeometry(1000, 40), new THREE.MeshBasicMaterial({ color: '#12041f', side: THREE.DoubleSide, ...noFog })));
      rift.add(new THREE.Mesh(new THREE.RingGeometry(980, 1120, 48), new THREE.MeshBasicMaterial({ color: n % 2 ? '#ff7d5a' : '#c07dff', side: THREE.DoubleSide, transparent: true, opacity: 0.9, ...noFog })));
      rift.add(new THREE.Mesh(new THREE.RingGeometry(1100, 1500, 48), new THREE.MeshBasicMaterial({ color: '#7d3aff', side: THREE.DoubleSide, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, ...noFog })));
      const planets = [];
      for (const [c, r, x, y] of [['#5ac8ff', 230, -380, 160], ['#ffb04a', 150, 330, 300], ['#7dffb0', 190, 260, -330], ['#ff7df0', 110, -300, -380], ['#e8e0ff', 70, 20, 30]]) {
        const pl = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: c, ...noFog })); pl.position.set(x, y, 40); rift.add(pl); planets.push(pl);
      }
      rift.position.set(...spots[n % spots.length]);
      rift.lookAt(0, 300, 0);
      rift.userData = { planets, size: n === 0 ? 1 : 0.55 + (n % 3) * 0.12, phase: n * 1.7 };
      all.add(rift); this.riftList.push(rift);
    }
    this.riftK = 0.35;
    (this.sky || this.scene).add(all);
  }

  // Parts 8 and 9: the rifts are not stable. Purple lightning comes down near you, out of the rifts.
  updateRiftStorm(dt) {
    this.stormT = (this.stormT ?? 4) - dt;
    if (this.stormT > 0 || !this.mech) return;
    this.stormT = 3 + Math.random() * 4;
    const a = Math.random() * 6.28, d = 150 + Math.random() * 380;
    lightningStrike(this, this.mech.pos.x + Math.cos(a) * d, this.mech.pos.z + Math.sin(a) * d, Math.random() < 0.3);
  }

  // Part 5: "hundreds of mechs... and they are all on the planet". The army that the Venture Stars dropped
  // stands in ranks behind you. (The ones that actually fight are your allies; these hold the landing zone.)
  addArmy(x, z, yaw) {
    const N = this.lowPower ? 150 : 300;
    const geos = [new THREE.BoxGeometry(11, 22, 8), new THREE.BoxGeometry(8, 17, 6), new THREE.BoxGeometry(12, 7, 12)];
    const cols = ['#2c5aa0', '#c9d3df', '#f2c230'];
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    for (let kind = 0; kind < 3; kind++) {
      const mesh = new THREE.InstancedMesh(geos[kind], new THREE.MeshStandardMaterial({ color: cols[kind], roughness: 0.6, metalness: 0.3 }), N / 3);
      const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(kind === 2 ? 14 : 7, kind === 2 ? 26 : 16, 3), new THREE.MeshStandardMaterial({ color: '#39404e' }), N / 3);
      for (let i = 0; i < N / 3; i++) {
        const row = Math.floor(i / 10) * 3 + kind, col = i % 10;
        const back = 120 + row * 34, side = (col - 4.5) * 30 + (row % 2) * 12;
        const px = x - fx * back + fz * side, pz = z - fz * back - fx * side, gy = this.city.groundAt(px, pz);
        const legH = kind === 2 ? 26 : 16;
        legs.setMatrixAt(i, m.compose(p.set(px, gy + legH / 2, pz), q, sc));
        mesh.setMatrixAt(i, m.compose(p.set(px, gy + legH + (kind === 2 ? 3.5 : kind === 0 ? 11 : 8.5), pz), q, sc));
      }
      mesh.castShadow = false; mesh.frustumCulled = false; legs.frustumCulled = false;
      this.scene.add(mesh, legs);
    }
  }

  // a tall beam of light that marks a place to go
  addBeacon(x, z, color = '#ff3a3a') {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 900, 10, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    b.position.set(x, this.city.groundAt(x, z) + 450, z);
    this.scene.add(b);
    return b;
  }

  // a tripod that is already awake and walking (part 3: nothing is asleep underground any more)
  spawnAwake(type, x, z, ally = false) {
    const t = new Tripod(this, { type, x, z, awake: true, ally });
    this.kaijus.push(t);
    return t;
  }

  clouds() {
    for (let i = 0; i < 160; i++) {
      const p = new THREE.Vector3(LAND.x + (Math.random() - 0.5) * 1400, 820 + Math.random() * 120, LAND.z + (Math.random() - 0.5) * 1400);
      this.fx.alpha.spawn(p, new THREE.Vector3(Math.random() * 3, 0, Math.random() * 3), 14, 160, 220, new THREE.Color('#d8c8d8'), new THREE.Color('#b8a8c0'), 0.55, 0, 0);
    }
  }

  waveLabel() {
    if (this.mode === 'smash') return 'FREE SMASH';
    if (this.mode === 'freeplay') return 'FREE PLAY';
    if (this.mode === 'campaign' && this.infinityWar) return this.ms.started ? `INFINITY WAR · ${this.mission.goal(this, this.ms.s)}` : 'INFINITY WAR';
    if (this.mode === 'campaign') return this.ms.started ? `M${this.missionIdx + 1} · ${this.mission.goal(this, this.ms.s)}` : `MISSION ${this.missionIdx + 1}: ${this.mission.title.toUpperCase()}`;
    if (this.waveIdx < 0) return 'GET READY';
    if (this.mode === 'endless') return `WAVE ${this.waveIdx + 1}`;
    if (this.mode === 'invasion') return `INVASION WAVE ${this.waveIdx + 1}`;
    return `WAVE ${this.waveIdx + 1} / ${WAVES.length}`;
  }

  waveList(i) {
    if (this.mode === 'mission') return WAVES[i];
    if (this.mode === 'invasion') {
      // the table first, then it keeps growing forever
      if (i < INVASION_WAVES.length) return INVASION_WAVES[i];
      const extra = i - INVASION_WAVES.length;
      const out = [Math.min(5, 3 + Math.floor(extra / 2))];
      for (let k = 0; k < 2 + Math.floor(extra / 2); k++) out.push('T');
      return out;
    }
    const n = 1 + Math.floor(i / 3);
    const out = [];
    for (let k = 0; k < n; k++) out.push(Math.min(5, 1 + Math.floor(i / 2) - k));
    return out.map((c) => Math.max(1, c));
  }

  startWave(i) {
    this.waveIdx = i;
    const list = this.waveList(i);
    this.spawnQueue = list.map((cat, k) => ({ cat, delay: k * (this.mode === 'invasion' ? 14 : 20) + 1 }));
    this.waveState = 'fighting';
    this.hud.alert(`WAVE ${i + 1}`, 3);
    audio.play('uiBig');
    audio.intensity = Math.min(1, 0.4 + i * 0.1);
  }

  // On the huge map enemies can come up anywhere around you.
  pickWildSpawn() {
    const ref = this.pilot && !this.pilot.dead ? this.pilot.pos : (this.mech ? this.mech.pos : new THREE.Vector3());
    const B = this.city.bound - 150;
    const a = Math.random() * Math.PI * 2, d = 800 + Math.random() * 600; // far away, so you get to hunt it down
    const x = THREE.MathUtils.clamp(ref.x + Math.cos(a) * d, -B, B);
    const z = THREE.MathUtils.clamp(ref.z + Math.sin(a) * d, -B, B);
    const wet = this.city.groundAt(x, z) < -2;
    return { x, z, from: wet ? 'water' : 'ground', sector: this.city.nearestPlace(x, z).name };
  }

  pickSpawn() {
    if (this.city.hasTerrain) return this.pickWildSpawn();
    const ref = this.mech ? this.mech.pos : new THREE.Vector3();
    const r = Math.random();
    let x, z, from = 'ground', sector;
    if (r < 0.38) {
      x = (Math.random() - 0.5) * 1300;
      z = this.city.waterEdge - 90 - Math.random() * 180;
      from = 'water';
      sector = 'THE BAY';
    } else if (r < 0.68) {
      let tries = 0;
      do {
        const a = Math.random() * Math.PI * 2;
        const d = 880 + Math.random() * 150;
        x = Math.cos(a) * d; z = Math.sin(a) * d;
        tries++;
      } while ((z < this.city.waterEdge + 40 || Math.hypot(x - ref.x, z - ref.z) < 350) && tries < 20);
      sector = null;
    } else {
      // burst up from under the city streets
      const alive = this.city.buildings.filter((b) => b.alive && !b.plant);
      let b = null;
      for (let t = 0; t < 30 && alive.length; t++) {
        const c = alive[Math.floor(Math.random() * alive.length)];
        if (Math.hypot(c.x - ref.x, c.z - ref.z) > 380 && Math.hypot(c.x - this.city.plantCenter.x, c.z - this.city.plantCenter.z) > 280) { b = c; break; }
      }
      if (b) { x = b.x; z = b.z; } else { x = -600; z = 600; }
      sector = null;
    }
    if (!sector) {
      const a = Math.atan2(x, -z); // 0 = north
      const dirs = ['NORTH', 'NORTHEAST', 'EAST', 'SOUTHEAST', 'SOUTH', 'SOUTHWEST', 'WEST', 'NORTHWEST'];
      const idx = Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
      sector = Math.hypot(x, z) < 420 ? 'DOWNTOWN' : `THE ${dirs[idx]} SIDE`;
    }
    return { x, z, from, sector };
  }

  queueKaiju(cat, spot = null) {
    const s = spot || this.pickSpawn();
    const off = new THREE.Vector3((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2).normalize().multiplyScalar(Math.random() * 240);
    this.warnings.push({ t: 7 + Math.random() * 2, cat, ...s, zone: new THREE.Vector3(s.x, 0, s.z).add(off), radius: 380 });
    audio.play('alarm');
    this.hud.alert('SEISMIC ACTIVITY DETECTED', 5, true);
    const lines = [
      `Seismic activity! A category ${cat} signature somewhere near ${s.sector}. I can't pin it down!`,
      `Kaiju signature detected near ${s.sector}! It could come up anywhere around there.`,
      `Something big is moving under ${s.sector}. Category ${cat}. Get ready!`,
    ];
    this.nav.say('warn', lines[Math.floor(Math.random() * lines.length)], 3, 0);
  }

  // ---- tripods (chapter 2): lightning keeps hitting one spot ahead of you, then a tripod climbs out
  queueTripod(type = 'attacker', near = false) {
    const ref = this.pilot && !this.pilot.dead ? this.pilot.pos : (this.mech ? this.mech.pos : new THREE.Vector3());
    const B = this.city.bound - 120;
    let x = 0, z = 0;
    for (let tries = 0; tries < 12; tries++) {
      const a = this.view.yaw + (Math.random() - 0.5) * (0.9 + tries * 0.4);
      const d = this.city.hasTerrain && !near ? 650 + Math.random() * 450 : 330 + Math.random() * 200; // far off on the big map
      x = THREE.MathUtils.clamp(ref.x + Math.sin(a) * d, -B, B);
      z = THREE.MathUtils.clamp(ref.z + Math.cos(a) * d, this.city.waterEdge + 120, B);
      const farFromMe = Math.hypot(x - ref.x, z - ref.z) > 220;
      const farFromPlant = this.city.noPlant || Math.hypot(x - this.city.plantCenter.x, z - this.city.plantCenter.z) > 230;
      if (farFromMe && farFromPlant) break;
    }
    // the Uber Pod gets the full 20 lightning strikes
    this.warnings.push({ tripod: true, type, t: type === 'emperor' || TRIPODS[type].boss ? 15 : type === 'uber' ? 13 : 8.5, quick: type === 'uber' || type === 'emperor' || !!TRIPODS[type].boss, strikeT: 0.2, strikes: 0, x, z, zone: new THREE.Vector3(x, 0, z), radius: 90 });
    audio.play('alarm');
    this.hud.alert('LIGHTNING STORM AHEAD', 5, true);
    this.nav.say('tripodWarn', 'Lightning keeps hitting the same spot ahead of you! Something is coming up out of the ground. Hide behind a building so its scanner light cannot find you!', 3, 0);
  }

  spawnTripod(w) {
    lightningStrike(this, w.x, w.z, true);
    const t = new Tripod(this, { type: w.type, x: w.x, z: w.z });
    this.kaijus.push(t);
    this.hud.alert(`${TRIPODS[w.type].name.toUpperCase()} RISING`, 4, true);
    if (w.type === 'harvester') this.nav.say('harvRise', `That is a Harvester! It is going after the survivor camps and the animals. Catch it before it gets there, and watch out for its legs: it stomps!`, 3, 0);
    else if (w.type === 'emperor') this.nav.say('emperorRise', `The Emperor Pod! It is taller than every other tripod. It has the Uber Pod's lasers AND the Harvester's cage, and it stomps. Only your Energy Sword or Laser Blaster can hurt it!`, 3, 0);
    else if (w.type === 'uber') this.nav.say('uberRise', this.future ? `An Uber Pod! Look at the size of it. Stacked lasers and long legs. Good thing your weapons are from the future: they all hurt it now!` : `An Uber Pod! Look at the size of it. Stacked lasers and long legs. Remember: only your Energy Sword or Laser Blaster can hurt it!`, 3, 0);
    else if (TRIPODS[w.type].intro) this.nav.say('rise_' + w.type, TRIPODS[w.type].intro, 3, 0);
    else this.nav.say('tripodRise', `A tripod! Legs first, then it pushes itself up. That is ${t.name}. It can only attack if its scanner light finds you. Its weak spot is the glowing core underneath.`, 3, 0);
    return t;
  }

  onTripodKilled(t) {
    if (t.friendly) { this.hud.alert(`OUR ${t.name.toUpperCase()} WAS DESTROYED`, 3); this.nav.say('walkerDown', t.ally ? `We lost ${t.name}! It fought on our side to the end.` : `We lost ${t.name}! The crew got out safely.`, 2, 10); return; }
    this.stats.kills++;
    this.stats.tripods++;
    this.stats.byType[t.type] = (this.stats.byType[t.type] || 0) + 1;
    this.fieldRepair();
    this.hud.alert(`${t.name.toUpperCase()} DESTROYED`, 3);
    this.nav.say('tripodKill', [`${t.name} is down! Great work, pilot!`, 'Tripod destroyed! Its lights are out for good.', `Timber! ${t.name} is scrap metal now.`][Math.floor(Math.random() * 3)], 3, 0);
    this.hitstop(0.35);
    audio.play('uiBig');
  }

  spawnKaiju(w) {
    const k = new Kaiju(this, { cat: w.cat, x: w.x, z: w.z, from: w.from, type: w.type });
    this.kaijus.push(k);
    this.hud.alert(`KAIJU BREACH: ${k.name.toUpperCase()}`, 4, true);
    this.nav.say('breach', `There it is! ${k.name}, category ${w.cat}. Get close so I can scan for weak spots.`, 3, 0);
    this.shake(1.2, k.pos);
  }

  // ---------------------------------------------------------------- update
  update(rawDt) {
    let dt = rawDt;
    if (this.hitstopT > 0) { this.hitstopT -= rawDt; dt = rawDt * 0.15; }
    this.time += dt;
    const input = this.input;
    const playing = this.state === 'play';

    if (this.state === 'title') {
      this.updateTitle(dt);
    } else if (this.state === 'landing') {
      this.updateLanding(dt);
    }

    if (playing) {
      const look = input.look(rawDt);
      this.view.yaw -= look.x;
      const pmin = this.pilot ? -1.2 : -0.75, pmax = this.pilot ? 1.2 : 0.85;
      this.view.pitch = THREE.MathUtils.clamp(this.view.pitch - look.y, pmin, pmax);
      this.handleKeys();
    }

    if (this.mech && (playing || this.state === 'over')) {
      const usable = playing && this.mech.piloted && !this.over;
      this.mech.update(dt, usable ? input : null, this.view);
      if (!this.mech.piloted && !this.mech.dead) this.mech.vel.multiplyScalar(0.9);
    }
    if (this.pilot && (playing || this.state === 'over')) this.pilot.update(dt, playing ? input : { down: () => false, pressed: () => false, mouse: () => false }, this.view);

    if (this.state === 'play' || this.state === 'over' || this.state === 'landing') {
      for (const k of this.kaijus) {
        // one broken enemy must not freeze the whole game: report it and take it off the map
        try { k.update(dt); } catch (e) { this.app.reportError(e, k.type || 'kaiju'); k.dead = true; k.removeMe = true; }
      }
      { // fallen tripods stay on the map; keep the newest 14 wrecks
        const wrecks = this.kaijus.filter((k) => k.isTripod && k.dead && k.landed);
        if (wrecks.length > (this.lowPower ? 5 : 14)) wrecks[0].removeMe = true; // fewer on iPads and phones, to save memory
      }
      for (let i = this.kaijus.length - 1; i >= 0; i--) if (this.kaijus[i].removeMe) { this.kaijus[i].remove(); this.kaijus.splice(i, 1); }
      this.projectiles.update(dt);
      this.military.update(dt);
      this.aliens.update(dt);
      this.scouts.update(dt);
      if (this.camps) this.camps.update(dt);
      this.drones.update(dt, this.mech && this.state !== 'landing' ? this.mech.pos : null);
    }
    if (playing) {
      this.updateWaves(dt);
      this.updateReveal(dt);
      this.updateNavigatorHints(dt);
      for (const k in this.cooldowns) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    this.physics.update(dt);
    this.city.update(dt, this.time);
    this.fx.update(dt);
    this.updateCamera(rawDt);
    if (this.sky) { // the fleet and the broken planet stay far away, and the ships circle slowly
      this.sky.position.set(this.camera.position.x, 0, this.camera.position.z);
      this.skyShips.rotation.y += rawDt * (this.shieldDome ? 0.004 : 0.012);
      if (!this.moonEye) this.skyWreck.rotation.y += rawDt * (this.shieldDome ? 0.001 : 0.01); // (the Moon stays put)
      for (const b of this.spaceB) { if (b.t < 1) { b.t = Math.min(1, b.t + rawDt * 1.2); const k = b.t; b.g.scale.setScalar(k * (2 - k)); } if (b.light) b.light.visible = Math.sin(this.time * 4 + b.g.position.x) > 0; }
      if (this.starEyes) for (const e of this.starEyes) { e.t += rawDt; e.g.scale.set(1, THREE.MathUtils.clamp(e.t / 0.8, 0.02, 1), 1); }
      if (this.newEarthG) { const e = this.newEarthG; e.t += rawDt; const k = Math.min(1, e.t / 5); e.g.scale.setScalar(Math.max(0.001, k * k * (3 - 2 * k))); e.g.rotation.y += rawDt * 0.15; }
      if (this.giant) {
        const gi = this.giant; gi.t += rawDt;
        const k = Math.min(1, gi.t / 9), e = k * k * (3 - 2 * k);
        gi.g.position.y = gi.y0 + (gi.y1 - gi.y0) * e;                        // it rises up over the edge of the world
        gi.jaw.scale.y = 0.15 + 0.85 * Math.min(1, Math.max(0, (gi.t - 5) / 3));   // and its mouth opens
        gi.hand.position.y = gi.handY - 2600 * (1 - Math.min(1, Math.max(0, (gi.t - 2) / 6)));
        if (gi.t < 10) this.shake(0.6, this.mech.pos);
        if (gi.leave) { gi.down = (gi.down || 0) + rawDt; gi.g.position.y -= gi.down * 500; if (gi.down > 8) gi.g.visible = false; }
      }
      if (this.portal) { const p = this.portal; p.t += rawDt; p.g.scale.setScalar(Math.min(1, p.t / 3)); p.ring.rotation.z += rawDt * 0.6; }
      for (const k of this.kaijus) if (k.growAt !== undefined && !k.dead) this.growHeads(k, rawDt); // King Storm grows its heads
      if (this.iceScene) this.updateIceScene(rawDt);
      if (this.eyeScene) this.updateEyeScene(rawDt); // mission 96: Starzilla opens an eye
      if (this.crashScene) this.updateCrashScene(rawDt);
      if (this.manilaScene) this.updateManilaScene(rawDt);
      if (this.fleetFall) this.updateFleetFall(rawDt);
      if (this.lifebridge) this.updateLifebridge(rawDt);
      if (this.orionWreck) this.updateOrionWreck(rawDt);
      if (this.liveEvent) this.updateLiveEvent(rawDt);
      if (this.bigWall) this.updateGiantWall(rawDt);
      if (this.oldMech && Math.random() < 0.3) this.fx.glow(new THREE.Vector3(this.oldMech.x + (Math.random() - 0.5) * 30, this.city.groundAt(this.oldMech.x, this.oldMech.z) + 10 + Math.random() * 60, this.oldMech.z + (Math.random() - 0.5) * 30), new THREE.Color('#5a5a62'), 30, 1.2); // smoke
      if (this.talk && this.mission && this.mission.p4547 && this.input.pressed('KeyT')) this.talk.toggle(); // part 5: the SS Manila crash
      if (this.lava) this.updateLava(rawDt); // part 4: the escape pod crash
      if (this.breakout) this.updateBreakout(rawDt); // mission 97: Starzilla breaks out of the ice
      for (const k of this.kaijus) if (k.spider && !k.dead) this.walkSpider(k, rawDt); // the alien spider's legs // the ice mech movie at the end of mission 91
      if (this.flyingHead) { const h = this.flyingHead; h.t += rawDt; const k = Math.min(1, h.t / 4); h.g.position.lerpVectors(h.from, h.to, k * k); h.g.rotation.x += rawDt * 6; for (let i = 0; i <= 10; i++) this.fx.glow(h.g.position.clone().lerp(h.to, i / 10), new THREE.Color('#7dffea'), 40, 0.08); if (k >= 1) { this.scene.remove(h.g); this.flyingHead = null; } }
      if (this.capShips) for (const c of this.capShips) {
        c.t += rawDt; const k = Math.min(1, Math.max(0, c.t / 7)), e = k * k * (3 - 2 * k);
        if (c.t >= 0) { c.g.position.lerpVectors(c.from, c.at, e); c.g.scale.setScalar(0.2 + 0.8 * e); c.g.visible = true; } else c.g.visible = false;
        if (k >= 1) c.g.position.y = c.at.y + Math.sin(this.time * 0.6 + c.at.x) * 20; // floating
      }
      if (this.nova) { const n = this.nova; n.t += rawDt; n.g.scale.setScalar(n.k0 * (0.3 + n.t * 1.5)); n.g.rotation.z += rawDt * 0.2; for (const p of n.parts) p.material.opacity = Math.max(0, 0.9 * (1 - n.t / 9)); if (n.t > 9) { this.sky.remove(n.g); this.nova = null; } else if (n.t < 5) this.shake(0.5, this.mech.pos); }
      if (this.galaxyDisc) this.galaxyDisc.rotation.z += rawDt * 0.05;
      if (this.blackHole) { const b = this.blackHole; b.g.scale.setScalar(Math.max(0.01, b.k)); b.ring.rotation.z += rawDt * 0.8; }
      if (this.planets) for (const q of this.planets) {
        q.t += rawDt;
        if (q.gone && !q.hand) continue;
        const big = THREE.MathUtils.clamp(q.t / 1.5, 0.001, 1) * (1 + q.near * 0.9);       // grows into the sky; a hungry planet comes closer and looks bigger
        q.p.scale.setScalar(big * q.squash);
        q.p.position.copy(q.base).multiplyScalar(1 - 0.3 * q.near);
        q.mouth.scale.y = Math.max(0.02, q.near * 0.55);
        if (q.hand) this.updateHand(q, big, rawDt);
        q.eye.scale.y = THREE.MathUtils.clamp((q.t - 2.5) / 1.2, 0.02, 1);               // then its eye opens
        q.pupil.position.x = Math.sin(this.time * 0.8 + q.R) * q.R * 0.12;
      }
      if (this.moonBits) for (const b of this.moonBits) { b.position.addScaledVector(b.userData.v, rawDt); b.rotateOnAxis(b.userData.s, rawDt * 0.4); }
      if (this.moonEye) { const w = this.moonAwake || 0; this.moonEye.scale.set(1, Math.max(0.02, w), 1); this.moonPupil.position.x = Math.sin(this.time * 0.7) * 70 * w; }
      if (this.rift) for (const r of this.riftList) {
        const u = r.userData, wob = this.riftUnstable ? Math.sin(this.time * 7 + u.phase) * 0.06 + (Math.random() < 0.04 ? 0.12 : 0) : Math.sin(this.time * 2) * 0.015;
        const k = Math.max(0.01, (0.25 + this.riftK * 0.85) * u.size + wob);
        r.scale.set(k, k, 1);
        u.planets.forEach((p, i) => { p.position.z = 40 + Math.sin(this.time * 0.6 + i + u.phase) * 30; if (this.riftUnstable) p.position.x += Math.sin(this.time * 1.3 + i * 2 + u.phase) * 0.9; }); // the planets drift toward each other
      }
      if (this.shieldDome) { this.shieldDome.rotation.y += rawDt * 0.006; this.shieldDome.material.opacity += ((this.shieldDown ? 0 : 0.3 + Math.sin(this.time * 1.5) * 0.08) - this.shieldDome.material.opacity) * Math.min(1, rawDt * 1.5); }
    }
    if (playing || this.state === 'over') this.computeAim();
    if (playing || this.state === 'over') this.hud.update(rawDt, this);
    audio.setListener(this.camera.position);
  }

  handleKeys() {
    const input = this.input;
    // spawn menu: B opens it, then a number picks (the numbers do not call air support while it is open)
    if (input.pressed('KeyB')) this.spawnMenu.toggle();
    if (this.spawnMenu.open) {
      for (let i = 1; i <= 9; i++) if (input.pressed(`Digit${i}`)) { this.spawnMenu.pickKey(i - 1); break; }
      return;
    }
    if (input.pressed('KeyQ') && this.cooldowns.drones <= 0) {
      if (this.drones.launchSwarm()) this.cooldowns.drones = BACKUP.drones.cooldown;
    }
    if (input.pressed('Digit1') && this.cooldowns.apache <= 0) {
      this.military.callApaches();
      this.cooldowns.apache = BACKUP.apache.cooldown;
      this.nav.say('apache', 'Apache helicopters inbound! They will hit the kaiju with missiles.', 2, 0);
    }
    if (input.pressed('Digit2') && this.cooldowns.gunship <= 0) {
      this.military.callGunship();
      this.cooldowns.gunship = BACKUP.gunship.cooldown;
      this.nav.say('gunship', 'Gunship on station! It will circle high and rain fire on the kaiju.', 2, 0);
    }
    if (input.pressed('Digit3') && this.cooldowns.jets <= 0) {
      this.military.callJets();
      this.cooldowns.jets = BACKUP.jets.cooldown;
      this.nav.say('jets', 'Airstrike incoming! Stay clear of the bombs!', 2, 0);
    }
    const tapped = this.hud.tapped; this.hud.tapped = null;
    if ((input.pressed('Digit5') || tapped === 'lightning') && this.cooldowns.lightning <= 0) this.zap();
    if (input.pressed('KeyE') && this.cooldowns.missiles <= 0 && this.mech && this.mech.model.bay && this.mech.launchMissiles()) {
      this.cooldowns.missiles = BACKUP.missiles.cooldown;
      this.nav.say('missiles', 'Missile bay open! Fox two!', 1, 20);
    }
    if (this.camps && input.pressed('KeyR')) this.camps.repair();
    if (this.camps && input.pressed('Digit4')) this.camps.callTruck();
    if (input.pressed('KeyF')) this.toggleEject();
    if (input.pressed('KeyV')) {
      this.app.settings.voice = !this.app.settings.voice;
      this.app.applySettings(this.app.settings);
      this.hud.alert(this.app.settings.voice ? 'NAVIGATOR VOICE ON' : 'NAVIGATOR VOICE OFF', 1.5);
    }
    if (input.pressed('KeyK') && this.mode === 'smash') {
      const cat = 1 + Math.floor(Math.random() * 4);
      this.queueKaiju(cat);
    }
    if (input.pressed('KeyT') && this.mode === 'smash' && !this.warnings.some((w) => w.tripod)) this.queueTripod();
    if (input.pressed('KeyY') && this.mode === 'smash' && !this.warnings.some((w) => w.tripod)) this.queueTripod('emperor');
  }

  toggleEject() {
    const m = this.mech;
    if (!m || m.dead) return;
    if (m.piloted) {
      m.root.updateMatrixWorld(true);
      const from = m.model.j.cockpit.getWorldPosition(new THREE.Vector3());
      this.pilot = new Pilot(this, this.cfg, from);
      const f = new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw));
      this.pilot.vel.copy(f.multiplyScalar(18)).setY(32);
      m.piloted = false;
      m.vel.set(0, 0, 0);
      this.nav.say('eject', 'You ejected?! Your blaster will barely tickle a kaiju. Walk back to the Jaeger and press F to climb in.', 3, 0);
      this.hud.alert('PILOT EJECTED', 2);
    } else if (this.pilot) {
      if (m.wrecked) { this.nav.say('wrecked', 'Your mech was smashed in the crash. You have to survive on foot!', 2, 5); return; }
      const d = Math.hypot(this.pilot.pos.x - m.pos.x, this.pilot.pos.z - m.pos.z);
      if (d < 32 * m.scale && this.pilot.pos.y < m.pos.y + 40) {
        this.pilot.remove();
        this.pilot = null;
        m.piloted = true;
        this.view.pitch = 0;
        this.nav.say('board', 'Welcome back, pilot! Systems online.', 2, 0);
        audio.play('uiBig');
      } else {
        this.hud.alert('GET CLOSER TO YOUR JAEGER', 1.5);
      }
    }
  }

  updateTitle(dt) {
    const a = this.time * 0.05;
    this.camPos.set(Math.sin(a) * 820, 300 + Math.sin(a * 2) * 40, Math.cos(a) * 820);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(0, 40, 100);
    this.city.followShadow(new THREE.Vector3(0, 0, 0));
  }

  updateLanding(dt) {
    const L = this.landing;
    L.t += dt;
    const c = this.carrier;
    const m = this.mech;
    const skip = this.input.pressed('Space') || this.input.pressed('Enter');
    if (!L.released) {
      const k = Math.min(1, L.t / 6);
      const e = 1 - (1 - k) ** 2;
      c.g.position.set(LAND.x, 1600 - e * 1180, LAND.z + 600 * (1 - e));
      c.g.rotation.x = (1 - e) * 0.2;
      m.setPosition(c.g.position.x, c.g.position.y - 63 * m.scale, c.g.position.z);
      m.yaw = Math.PI; m.root.rotation.y = Math.PI;
      // legs dangle
      m.model.j.legL.rotation.x = 0.15 + Math.sin(L.t * 2) * 0.05;
      m.model.j.legR.rotation.x = 0.1 - Math.sin(L.t * 2) * 0.05;
      m.model.j.kneeL.rotation.x = 0.3; m.model.j.kneeR.rotation.x = 0.2;
      for (const f of c.fans) f.rotation.y += dt * 30;
      audio.setLoop('wind', 0.12);
      if (L.t < 0.1) this.nav.say('land1', `Over the city now. Releasing ${this.cfg.name} in 3... 2... 1...`, 3, 0);
      // camera: side view of the drop
      this.camPos.lerp(new THREE.Vector3(c.g.position.x + 170, c.g.position.y + 70, c.g.position.z - 170), Math.min(1, dt * 3));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(c.g.position.x, c.g.position.y - 140, c.g.position.z);
      if (L.t > 6 || skip) {
        L.released = true;
        L.vy = -10;
        for (const cl of c.clamps) cl.rotation.z = 0.6 * Math.sign(cl.position.x);
        audio.play('punch', c.g.position, 1);
        this.nav.say('land2', 'Jaeger released! Brace for impact!', 3, 0);
        if (skip) { m.setPosition(LAND.x, 120, LAND.z); L.vy = -120; }
      }
    } else if (!L.landed) {
      L.vy -= 80 * dt;
      m.pos.y += L.vy * dt;
      m.setPosition(LAND.x, m.pos.y, LAND.z);
      m.model.j.legL.rotation.x = -0.3; m.model.j.legR.rotation.x = 0.1;
      m.model.j.kneeL.rotation.x = 0.6; m.model.j.kneeR.rotation.x = 0.4;
      m.model.j.shoulderL.rotation.z = 0.5; m.model.j.shoulderR.rotation.z = -0.5;
      if (Math.random() < 0.6) this.fx.trail(m.chestPos().add(new THREE.Vector3(0, 10, 0)), '#ffffff', 30);
      c.g.position.y += dt * 60;
      this.camPos.lerp(new THREE.Vector3(m.pos.x + 140, Math.max(40, m.pos.y + 60), m.pos.z - 140), Math.min(1, dt * 4));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(m.pos.x, m.pos.y + 20, m.pos.z);
      if (m.pos.y <= 0) {
        L.landed = true;
        L.landT = L.t;
        m.setPosition(LAND.x, 0, LAND.z);
        audio.setLoop('wind', 0);
        audio.play('explosion', m.pos, 1.3);
        audio.play('stomp', m.pos, 1.5);
        this.fx.groundDust(m.pos, 120, 40);
        this.fx.ring(m.pos, 10, 200, 1.0, '#ffe8c0', 0.7);
        this.fx.dust(m.pos.clone().setY(5), 1.8, 10);
        this.city.damageArea(new THREE.Vector3(LAND.x, 5, LAND.z), 75, 1400, { source: 'landing', force: 2.2 });
        this.city.crushCars(LAND.x, LAND.z, 70);
        this.shake(2.5);
      }
    } else {
      const k = L.t - L.landT;
      // crouch then stand
      const crouch = Math.max(0, 1 - k / 1.2);
      m.model.j.hips.position.y = 27 - crouch * 10;
      m.model.j.legL.rotation.x = -0.9 * crouch; m.model.j.legR.rotation.x = -0.9 * crouch;
      m.model.j.kneeL.rotation.x = 1.8 * crouch; m.model.j.kneeR.rotation.x = 1.8 * crouch;
      m.model.j.ankleL.rotation.x = -0.9 * crouch; m.model.j.ankleR.rotation.x = -0.9 * crouch;
      m.model.j.shoulderL.rotation.z = 0.5 * crouch; m.model.j.shoulderR.rotation.z = -0.5 * crouch;
      m.model.j.torso.rotation.x = 0.4 * crouch;
      const target = this.thirdPersonCam(m.pos.clone().add(new THREE.Vector3(0, CAM.height * m.scale, 0)), CAM.dist * m.scale, CAM.side * m.scale);
      this.camPos.lerp(target, Math.min(1, dt * 2));
      this.camera.position.copy(this.camPos);
      const dir = this.viewDir();
      this.camera.lookAt(this.camPos.clone().addScaledVector(dir, 1000));
      this.camPivot.copy(m.pos).add(new THREE.Vector3(0, CAM.height * m.scale, 0));
      if (k > 1.6) this.beginPlay();
    }
  }

  beginPlay() {
    this.state = 'play';
    this.hud.show(true);
    this.app.onPlayStart();
    // Patrick: "It shows the mech before you get it." On the Ring Moon you have no mech until mission 133.
    const noMech = this.mode === 'campaign' && this.mission && (this.mission.ringmoon || this.mission.p4547 || this.mission.j186) && !this.mission.needsMech && !this.mission.mechHere;
    // Part 5: the new navigator, ATLES, that you can talk to (Patrick). Everywhere else it is still Nova.
    const p5 = this.mode === 'campaign' && this.mission && this.mission.p4547;
    { const nn = document.getElementById('nav-name'); if (nn) nn.textContent = p5 ? `NAVIGATOR ${String(PLANET_4547B.navigator || 'Atles').toUpperCase()}` : 'NAVIGATOR NOVA'; }
    this.nav.pitch = p5 ? 0.8 : 1.1;
    if (!this.talk) this.talk = new TalkMenu(this);
    this.talk.setVisible(!!p5);
    if (noMech) this.mech.root.visible = false;
    else if (!p5 && !(this.mission && this.mission.infinite)) this.nav.say('touchdown', `Touchdown! ${this.cfg.name} is in the city. Move with W A S D and look with the mouse.`, 3, 0);
    this.stats.start = this.time;
    if (this.app.settings.music) audio.startMusic();
    // scout Jaegers help out everywhere except the story modes
    this.placeDragonHead(); // Patrick's trophy, once mission 91 is won
    if (this.mission && this.mission.scouts) this.scouts.deploy(this.mission.scouts, this.mission.scoutPower || 1, this.mission.allyFrames || ['scout'], this.mission.reality || null); // some missions bring a squadron
    if (this.mission && this.mission.legion) this.enterLegionSky();
    if (this.mission && this.mission.corrupt) this.enterCorruption();
    if (this.mission && this.mission.rift) this.enterRift(this.mission.rift === true ? 1 : this.mission.rift, !!this.mission.storm);
    if (this.megaOn && this.scene.fog) { this.scene.fog.near = 1100; this.scene.fog.far = 7000; } // you are 5 times bigger, so you see 5 times farther
    if (this.mission && this.mission.pandora) this.enterPandora(this.mission.pander ? (PANDER.skyColor || '#5a3a7a') : this.mission.j186 ? (GALAXY_186.skyColor || '#4a1a3a') : this.mission.gzero ? (NEW_GALAXY.skyColor || '#140a30') : this.mission.p4547 ? (PLANET_4547B.skyColor || '#6aa8e8') : this.mission.ringmoon ? (RING_MOON.skyColor || '#2a3a5a') : this.mission.hundun ? HUNDUN_MAP.skyColor : GALAXY.pandoraColor, true);
    if (this.mission && this.mission.hole) this.showBlackHole(this.mission.hole);
    if (this.mission && this.mission.unkhon) this.unkhonSky(); // chapter 8: Unkhon and the new Earth are in the sky
    if (this.mission && this.mission.ships) this.capitalShips(this.mission.ships, true); // chapter 6: it is in Pandora's sky, bigger every mission
    if (this.mission && this.mission.alien) { this.enterAlienPlanet(); this.addArmy(this.mech.pos.x, this.mech.pos.z, this.mech.yaw); }
    if (this.mission) { for (let i = 0; i < (this.mission.friends || 0); i++) this.spawnFriend(); for (let i = 0; i < (this.mission.walkers || 0); i++) this.spawnWalker(); for (const ty of (this.mission.allies || [])) this.spawnAllyPod(ty); }
    if (!['campaign', 'mission'].includes(this.mode)) {
      this.scouts.deploy(this.mode === 'freeplay' ? 3 : 2);
      setTimeout(() => this.nav.say('scouts', 'Scout Jaegers are patrolling with you. They are the small colored arrows on your radar, and they shoot at any bad guy they find.', 2, 0), 38000);
    }
    if (this.mode === 'freeplay') {
      setTimeout(() => this.nav.say('freePlay', 'Free Play! This is the big map. The giant hill is east, the beach and the storm are north, the forest is northwest and the crater is southwest. Kaiju and tripods can show up anywhere.', 3, 0), 6000);
      setTimeout(() => this.nav.say('freePlay2', 'Look for green flags: those are survivor camps. Get out with F to collect supplies, or stand your Jaeger next to a camp to pick up survivors and carry them to a bunker.', 2, 0), 22000);
    }
    if (this.mode === 'smash') {
      setTimeout(() => this.nav.say('smashMode', 'Free Smash mode! Smash anything you want. Press K whenever you want a kaiju to show up, or T for a tripod.', 3, 0), 6000);
    }
  }

  updateWaves(dt) {
    // warnings counting down to a breach
    for (let i = this.warnings.length - 1; i >= 0; i--) {
      const w = this.warnings[i];
      w.t -= dt;
      if (w.tripod) {
        // lightning hits the same spot over and over, faster and faster
        w.strikeT -= dt;
        if (w.strikeT <= 0 && w.t > 0.4) {
          w.strikes++;
          w.strikeT = w.quick ? 0.3 + Math.random() * 0.35 + w.t * 0.03 : 0.3 + Math.random() * 0.5 + w.t * 0.08;
          lightningStrike(this, w.x + (Math.random() - 0.5) * 50, w.z + (Math.random() - 0.5) * 50);
        }
        if (w.t <= 0) { this.warnings.splice(i, 1); this.spawnTripod(w); }
        continue;
      }
      if (w.t < 3 && Math.random() < dt * 4) this.shake(0.3, new THREE.Vector3(w.x, 0, w.z));
      if (w.t <= 0) { this.warnings.splice(i, 1); this.spawnKaiju(w); }
    }
    if (this.mode === 'smash') return;
    if (this.mode === 'freeplay') { this.updateFreePlay(dt); return; }
    if (this.mode === 'campaign') { this.updateCampaign(dt); return; }
    for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
      const s = this.spawnQueue[i];
      s.delay -= dt;
      if (s.delay <= 0) { this.spawnQueue.splice(i, 1); if (s.cat === 'T') this.queueTripod(); else this.queueKaiju(s.cat); }
    }
    const living = this.kaijus.filter((k) => !k.dead && !k.friendly).length;
    if (this.waveState === 'pre') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.startWave(0);
    } else if (this.waveState === 'fighting') {
      if (!living && !this.spawnQueue.length && !this.warnings.length) {
        const last = this.mode === 'mission' && this.waveIdx >= WAVES.length - 1;
        if (last) { this.victory(); return; }
        this.waveState = 'cleared';
        this.waveTimer = 12;
        const heal = this.mech.maxHp * 0.4;
        this.mech.hp = Math.min(this.mech.maxHp, this.mech.hp + heal);
        this.hud.alert('WAVE CLEARED', 3);
        this.nav.say('cleared', this.mode === 'invasion' ? 'Wave cleared! Repair crews patched up your armor. Watch the sky for more lightning.' : 'Wave cleared! Repair crews patched up your armor. More kaiju are coming.', 3, 0);
        audio.intensity = 0.25;
      }
    } else if (this.waveState === 'cleared') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.startWave(this.waveIdx + 1);
    }
  }

  // Free play: kaiju and tripods keep turning up around the huge map.
  updateFreePlay(dt) {
    const fp = this.fp;
    fp.t -= dt;
    const busy = this.kaijus.filter((k) => !k.dead && !k.friendly).length + this.warnings.length;
    if (fp.t <= 0) {
      if (busy < (this.lowPower ? 4 : 5)) { // it is a war now: more at once, and sooner
        fp.count++;
        fp.t = 24 + Math.random() * 18;
        if (Math.random() < 0.5) this.queueTripod(fp.count > 9 && Math.random() < 0.15 && !this.kaijus.some((k) => k.type === 'emperor' && !k.dead) ? 'emperor' : fp.count > 6 && Math.random() < 0.25 ? 'uber' : fp.count > 2 && Math.random() < 0.5 ? ['sprinter', 'shield', 'mortar', 'ghost', 'splitter', 'titan', 'sniper', 'repair', 'flame', 'thunder', 'tank', 'gatling', 'blink', 'boom', 'magnet', 'leech', 'commander', 'acid', 'shadow', 'baby', 'factory'][Math.floor(Math.random() * 21)] : 'attacker'); // an Uber Pod now and then, later on; the Emperor Pod is rare
        else this.queueKaiju(Math.min(5, 1 + Math.floor(fp.count / 3) + (Math.random() < 0.3 ? 1 : 0)));
        audio.intensity = Math.min(1, 0.4 + fp.count * 0.04);
      } else fp.t = 10;
    }
    this.checkCrater(dt);
  }

  // Campaign: run the current mission and watch for a win or a loss.
  updateCampaign(dt) {
    const ms = this.ms, M = this.mission;
    if (M.storm && ms.started) this.updateRiftStorm(dt);
    ms.t += dt;
    if (!ms.started) {
      if (ms.t < ((M.ringmoon || M.p4547 || M.j186) && !M.needsMech && !M.mechHere ? 0.2 : 5)) return; // no mech on the Ring Moon, so start right away
      ms.started = true;
      this.hud.alert(this.infinityWar ? 'INFINITY WAR' : `MISSION ${this.missionIdx + 1}: ${M.title.toUpperCase()}`, 4);
      if (ms.gaveLaser) this.nav.say('gaveLaser', 'I bolted a Laser Blaster onto your right arm for this mission. You are going to need it!', 3, 0);
      M.start(this, ms.s);
      return;
    }
    if (M.tick) M.tick(this, ms.s, dt);
    if (ms.t < 10 || this.over) return;
    const why = M.failed(this, ms.s);
    if (why) { this.nav.say('mFail', why, 3, 0); this.defeat('MISSION FAILED', why); return; }
    if (M.done(this, ms.s)) {
      unlockMission(this.missionIdx + 1);
      this.victory();
    }
  }

  // The crater: get too close to the wrecked tripod head and monsters come out.
  checkCrater(dt) {
    const fp = this.fp;
    fp.craterCd -= dt;
    const c = this.city.places.crater;
    const ref = this.pilot && !this.pilot.dead ? this.pilot.pos : this.mech.pos;
    if (fp.craterCd <= 0 && Math.hypot(ref.x - c.x, ref.z - c.z) < 330) {
      fp.craterCd = 150;
      this.hud.alert('SOMETHING IS MOVING IN THE CRATER', 4, true);
      this.nav.say('crater', 'You got too close to the wrecked tripod! Something is crawling out of the crater. Two of them!', 3, 0);
      for (const s of [-1, 1]) this.warnings.push({ t: 2.5 + (s > 0 ? 1.5 : 0), cat: 1, type: 'stalker', x: c.x + s * 70, z: c.z + 40, from: 'ground', sector: c.name, zone: new THREE.Vector3(c.x, 0, c.z), radius: 120 });
      audio.play('alarm');
    }
  }

  // A win patches up a little armor. Real repairs come from scrap and energy found at survivor camps (R).
  fieldRepair() {
    if (!this.camps || !this.mech || this.mech.dead) return;
    this.mech.hp = Math.min(this.mech.maxHp, this.mech.hp + this.mech.maxHp * 0.1);
  }

  updateReveal(dt) {
    const ref = this.pilot ? this.pilot.pos : this.mech.pos;
    for (const k of this.kaijus) {
      if (k.dead || k.emerging || k.revealed || k.isTripod || k.friendly) continue; // the scan is for kaiju; tripods and ships have no weak-spot list
      const d = k.pos.distanceTo(ref);
      const onScreen = (() => {
        const p = k.pos.clone().setY(k.height * 0.5).project(this.camera);
        return p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1;
      })();
      if (d < 650 && onScreen) k.seenT += dt;
      if (k.seenT > 1.5) {
        k.revealed = true;
        const labels = k.model.weakSpots.map((w) => w.label);
        const where = labels.length > 1 ? `${labels[0]} and ${labels[1]}` : labels[0];
        const tips = {
          BACK: 'Get behind it!', TAIL: 'Hit it near the base of the tail!', CHEST: 'Hit it right in the chest!', THROAT: 'Aim up at its throat!',
          NECK: 'Go for the neck!', SIDE: 'Circle around to its side!', HEAD: 'Aim high at its head!',
        };
        this.nav.say('weak-' + k.name, `Scan complete! ${k.name}'s weak spot${labels.length > 1 ? 's are' : ' is'} on its ${where}. ${tips[labels[0]] || ''} Glowing blue spots take triple damage!`, 3, 0);
        audio.play('uiBig');
      }
    }
  }

  updateNavigatorHints(dt) {
    const m = this.mech;
    const t = this.time - this.stats.start;
    if (this.input.down('KeyW') || this.input.down('KeyA') || this.input.down('KeyS') || this.input.down('KeyD')) this.moved = true;
    if (this.input.mouse(0) || this.input.mouse(2)) this.attacked = true;
    if (t > 7 && this.tutorial === 0) { this.tutorial = 1; this.nav.say('tut1', 'Left click and right click use your arm weapons. Try smashing a building!', 1, 0); }
    if (t > 16 && this.tutorial === 1) { this.tutorial = 2; this.nav.say('tut2', 'Hold SHIFT to sprint and press SPACE to jump. Landing makes a big stomp!', 1, 0); }
    if (t > 40 && this.tutorial === 2) { this.tutorial = 3; this.nav.say('tut3', 'Need help? Press 1 for Apache helicopters, 2 for a gunship, 3 for an airstrike, or Q for drones.', 1, 0); }
    if (m && m.hp / m.maxHp < 0.3 && this.time - this.lastLowArmor > 25 && !m.dead) {
      this.lastLowArmor = this.time;
      this.nav.say('lowArmor', 'Armor critical! Back off and call in backup!', 3, 0);
      this.hud.alert('ARMOR CRITICAL', 3, true);
    }
  }

  // ---------------------------------------------------------------- combat helpers
  hitKaiju(point, radius, dmg, dir, opts = {}) {
    let result = null;
    for (const k of this.kaijus) {
      if (k.dead || k.emerging || k.friendly) continue;
      if (k.pos.distanceTo(point) > k.height * 1.6 + radius) continue;
      let best = null;
      for (const h of k.hitCache) {
        // weak spots need a more precise hit than the body
        const d = h.p.distanceTo(point) - h.r - (h.weak ? radius * 0.5 : radius);
        if (d < 0 && (!best || (h.weak && !best.weak) || (h.weak === best.weak && d < best.d))) best = { ...h, d };
      }
      if (best) {
        const weak = best.weak;
        const total = dmg * (weak ? 3 : 1);
        const hp = best.p.clone().lerp(point, 0.4);
        k.takeDamage(total, hp, dir, { ...opts, weak });
        this.onDamageDealt(k, total, weak, hp, opts.source);
        if (!result) result = { kaiju: k, weak, point: hp };
      }
    }
    return result;
  }

  computeAim() {
    const origin = this.camera.position;
    const dir = this.viewDir();
    let best = 2500, info = null;
    for (const k of this.kaijus) {
      if (k.dead || k.emerging || k.friendly) continue;
      for (const h of k.hitCache) {
        // ray-sphere
        const oc = origin.clone().sub(h.p);
        const b = oc.dot(dir);
        const c = oc.lengthSq() - h.r * h.r;
        const disc = b * b - c;
        if (disc < 0) continue;
        const t = -b - Math.sqrt(disc);
        if (t > 20 && (t < best - (h.weak ? 15 : 0))) { best = t; info = { kaiju: k, weak: h.weak }; }
      }
    }
    // little aliens (so the pilot's blaster aims right at them)
    for (const al of this.aliens.list) {
      if (al.state !== 'run' && al.state !== 'on') continue;
      const oc = origin.clone().sub(al.center);
      const b = oc.dot(dir);
      const disc = b * b - (oc.lengthSq() - 16);
      if (disc < 0) continue;
      const t = -b - Math.sqrt(disc);
      if (t > 2 && t < best) { best = t; info = { alien: al, weak: false }; }
    }
    const far = origin.clone().addScaledVector(dir, best);
    const bh = this.city.raycast(origin.clone().addScaledVector(dir, 30), far);
    if (bh) { best = 30 + (best - 30) * bh.t; info = null; }
    if (this.city.hasTerrain) {
      const tg = this.city.rayGround(origin, dir, best);
      if (tg !== null && tg < best) { best = tg; info = null; }
    } else if (dir.y < 0) {
      const tg = -origin.y / dir.y;
      if (tg < best) { best = tg; info = null; }
    }
    this.aimPoint.copy(origin).addScaledVector(dir, best);
    this.aimInfo = info;
  }

  viewDir() {
    const { yaw, pitch } = this.view;
    return new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  }

  thirdPersonCam(pivot, dist, side) {
    const dir = this.viewDir();
    const right = new THREE.Vector3(-Math.cos(this.view.yaw), 0, Math.sin(this.view.yaw));
    const p = pivot.clone().addScaledVector(dir, -dist).addScaledVector(right, side);
    p.y = Math.max(p.y, this.city.groundAt(p.x, p.z) + 4);
    return p;
  }

  updateCamera(dt) {
    const cam = this.camera;
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
    if (this.debugCam) {
      if (this.pilot && this.pilot.root) this.pilot.root.visible = !this.debugCam.fp; // cut scenes show Cooper (not when we see through his eyes)
      // used by automated screenshot tests
      cam.position.copy(this.debugCam.pos);
      cam.lookAt(this.debugCam.look);
      this.city.followShadow(this.debugCam.look);
      return;
    }
    if (this.state === 'play' || this.state === 'over') {
      let pivot, dist, side;
      if (this.pilot && !this.pilot.dead) {
        pivot = this.pilot.pos.clone().add(new THREE.Vector3(0, 3.2, 0));
        dist = 9; side = 1.6;
      } else if (this.mech) {
        const s = this.mech.scale;
        pivot = this.mech.pos.clone().add(new THREE.Vector3(0, CAM.height * s, 0));
        dist = CAM.dist * s; side = CAM.side * s;
        if (this.mech.dead) { dist = 160; this.view.yaw += dt * 0.2; }
      }
      // Patrick: "Part 5 is first person." On Planet 4547B you see through Cooper's own eyes.
      const fp = !!(this.pilot && !this.pilot.dead && this.mode === 'campaign' && this.mission && this.mission.p4547);
      if (this.pilot && this.pilot.root) this.pilot.root.visible = !fp;
      this.showVisor(fp && this.hasOldHelmet());
      if (fp) {
        this.camPivot.copy(this.pilot.pos).add(new THREE.Vector3(0, 3.6, 0));
        this.camPos.copy(this.camPivot); cam.position.copy(this.camPos);
        cam.lookAt(this.camPos.clone().addScaledVector(this.viewDir(), 1000));
        this.city.followShadow(this.camPivot);
      } else {
      this.camPivot.lerp(pivot, Math.min(1, dt * 12));
      const target = this.thirdPersonCam(this.camPivot, dist, side);
      // buildings between the camera and the player turn see-through
      this.ghostT = (this.ghostT || 0) - dt;
      if (this.ghostT <= 0) {
        this.ghostT = 0.1;
        const look = this.pilot && !this.pilot.dead ? this.pilot.pos.clone().setY(this.pilot.pos.y + 1.5) : this.mech.pos.clone().setY(this.mech.pos.y + 30 * this.mech.scale);
        this.city.setGhosts(this.city.occluders(look, target));
      }
      this.camPos.copy(target);
      cam.position.copy(this.camPos);
      cam.lookAt(this.camPos.clone().addScaledVector(this.viewDir(), 1000));
      this.city.followShadow(this.camPivot);
      }
    } else if (this.state === 'landing') {
      this.city.followShadow(this.mech.pos);
    }
    // screen shake
    if (this.shakeAmt > 0.001) {
      const s = this.shakeAmt * 2.2;
      cam.position.x += (Math.random() - 0.5) * s;
      cam.position.y += (Math.random() - 0.5) * s;
      cam.position.z += (Math.random() - 0.5) * s;
      cam.rotation.z += (Math.random() - 0.5) * this.shakeAmt * 0.01;
      this.shakeAmt *= Math.max(0, 1 - dt * 5);
    }
  }

  shake(amount, pos) {
    let a = amount;
    if (pos) a *= Math.max(0, 1 - pos.distanceTo(this.camera.position) / 900);
    this.shakeAmt = Math.min(4, this.shakeAmt + a);
  }

  hitstop(t) { this.hitstopT = Math.max(this.hitstopT, t); }

  // ---------------------------------------------------------------- events
  onDamageDealt(k, dmg, weak, pt, src) {
    if (!this.stats) return;
    if (src === 'mech' || src === 'player' || src === 'pilot' || src === 'drone') {
      this.stats.damage += dmg;
      if (src !== 'pilot' || Math.random() < 0.15) this.hud.damageNumber(pt, weak ? `WEAK! ${Math.round(dmg)}` : `${dmg < 1 ? dmg.toFixed(1) : Math.round(dmg)}`, weak, this.camera);
    }
    if (weak) {
      this.stats.weakHits++;
      if (this.stats.weakHits === 1) this.nav.say('firstWeak', 'Direct hit on the weak spot! Triple damage! Keep hitting it!', 2, 0);
      else if (this.stats.weakHits % 6 === 0) this.nav.say('weakAgain', ['Nice shot!', 'Right on the weak spot!', 'It felt that one!', 'Keep it up, pilot!'][Math.floor(Math.random() * 4)], 1, 4);
    }
  }

  onKaijuKilled(k) {
    if (k.corrupt) this.stats.moonKaiju = (this.stats.moonKaiju || 0) + 1;
    if (k.titan) this.stats.titans = (this.stats.titans || 0) + 1;
    if (k.star) this.stats.stars = (this.stats.stars || 0) + 1;
    if (k.friendly) { this.hud.alert(`${k.name.toUpperCase()} IS DOWN`, 3); this.nav.say('friendDown', `${k.name} cannot fight any more. It fought bravely for its home.`, 2, 0); return; }
    this.stats.kills++;
    this.fieldRepair();
    this.hud.alert(`${k.name.toUpperCase()} DEFEATED`, 3);
    this.nav.say('kill', [`${k.name} is down! Great work, pilot!`, `Kaiju defeated! The city is safer thanks to you.`, `That's how a Jaeger does it! ${k.name} is finished.`][Math.floor(Math.random() * 3)], 3, 0);
    this.hitstop(0.35);
    audio.play('uiBig');
  }

  onMechHit(amount) {
    this.hud.hurt(Math.min(0.8, amount / 120));
    this.shake(Math.min(2, amount / 50));
    audio.play('hurt');
  }

  onMechDestroyed() {
    const m = this.mech;
    if (this.pilot) { this.nav.say('mechDead', 'Your Jaeger has been destroyed!', 3, 0); }
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        const p = m.chestPos().add(new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 30));
        this.fx.explosion(p, 1.2);
        audio.play('explosion', p, 1);
      }, i * 280);
    }
    m.piloted = false;
    this.fallMech = true;
    this.defeat('JAEGER DESTROYED', `${this.cfg.name} took too much damage.`);
  }

  onPilotHit(amount) {
    this.hud.hurt(Math.min(1, amount / 40));
    audio.play('hurt');
  }

  onPilotDown() {
    this.defeat('PILOT DOWN', 'Walking around next to a kaiju is dangerous!');
  }

  onPlantDamaged(b, amount, src) {
    if (b.bunker) {
      if (b.hp <= 0) { if (this.camps) this.camps.bunkerLost(b); return; }
      this.nav.say('bunkerHit', `${b.name} is under attack! Survivors are hiding in there. Get that kaiju away from it!`, 3, 15);
      this.hud.alert(`${b.name.toUpperCase()} UNDER ATTACK`, 2, true);
      return;
    }
    if (src === 'mech' || src === 'player' || src === 'landing') {
      this.nav.say('plantOops', 'Hey! Careful! That is the power plant we are protecting!', 2, 10);
    } else if (src === 'kaiju') {
      this.nav.say('plantHit', 'The power plant is under attack! Get over there and stop that kaiju!', 3, 15);
      this.hud.alert('POWER PLANT UNDER ATTACK', 2, true);
    }
    if (this.state === 'play' && this.city.plantIntegrity() <= 0.02) {
      this.defeat('POWER PLANT LOST', 'The kaiju destroyed the power plant.');
    }
  }

  onBuildingDestroyed(b, src) {
    if (b.plant) return;
    const n = this.city.destroyed;
    if (src === 'mech' && (n === 10 || n === 50 || n === 100 || n === 200)) {
      const lines = {
        10: 'Ten buildings down. Try not to smash too much of the city, pilot!',
        50: 'Fifty buildings?! The mayor is going to send us a bill.',
        100: 'One hundred buildings! Are you fighting kaiju or helping them?',
        200: 'Two hundred buildings. I think you might BE the kaiju now.',
      };
      this.nav.say('smash' + n, lines[n], 1, 0);
    }
  }

  victory() {
    if (this.over) return;
    this.over = true;
    this.state = 'over';
    this.nav.say('victory', this.mission ? this.mission.win : `Mission complete! ${this.cfg.name} saved the city! You are a real Jaeger pilot!`, 3, 0);
    audio.play('uiBig');
    setTimeout(() => { if (this.state === 'over') this.app.showEnd(true, this.summary()); }, 3500);
  }

  defeat(title, sub) {
    if (this.over) return;
    this.over = true;
    this.state = 'over';
    audio.intensity = 0.1;
    setTimeout(() => { if (this.state === 'over') this.app.showEnd(false, { ...this.summary(), title, sub }); }, 3500);
  }

  continueEndless() {
    this.mode = 'endless';
    this.over = false;
    this.state = 'play';
    this.waveState = 'cleared';
    this.waveTimer = 5;
    this.mech.hp = this.mech.maxHp;
  }

  summary() {
    const secs = Math.max(0, this.time - (this.stats.start || 0));
    return {
      kills: this.stats.kills,
      tripods: this.stats.tripods,
      saved: this.camps ? this.camps.saved : null,
      campaign: this.mission ? { n: this.missionIdx + 1, title: this.mission.title, last: this.missionIdx >= MISSIONS.length - 1, ending: this.mission.ending, endTitle: this.mission.endTitle } : null,
      weak: this.stats.weakHits,
      buildings: this.city.destroyed,
      damage: Math.round(this.stats.damage),
      wave: this.waveIdx + 1,
      time: `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`,
      plant: Math.round(this.city.plantIntegrity() * 100),
    };
  }

  stop() {
    if (this.talk) this.talk.setVisible(false);
    this.showVisor(false);
    this.spawnMenu.close();
    this.hud.show(false);
    this.hud.clearTransient();
    audio.stopMusic();
    audio.stopLoops();
    this.state = 'idle';
  }
}

export { KAIJU_CATS, WORLD };
