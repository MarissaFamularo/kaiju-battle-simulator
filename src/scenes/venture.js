// The opening of campaign part 5 (Patrick, 2026-11-27): "Venture Stars deliver hundreds of mechs like
// Titans, Rangers and the walking Guardians, hundreds, and they are all on the planet."
import * as THREE from 'three';
import { audio } from '../audio.js';
import { GALAXY, HUNDUN } from '../patrick.js';

const $ = (id) => document.getElementById(id);
const T = { ARRIVE: 0, OPEN: 6, DROP: 9, END: 19 };
const MECHS = 420;
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

export class VentureScene {
  constructor(app) {
    this.app = app; this.active = false;
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#05030a');
    this.camera = new THREE.PerspectiveCamera(46, 1, 1, 40000);
    s.add(new THREE.AmbientLight('#667799', 1.2));
    const sun = new THREE.DirectionalLight('#fff0e0', 2.2); sun.position.set(-500, 400, 800); s.add(sun);
    const n = 2500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(30000); pos.set([v.x, v.y, v.z], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    s.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 2, sizeAttenuation: false })));
    // the alien planet and its shield, below
    const planet = new THREE.Mesh(new THREE.SphereGeometry(2600, 64, 40), new THREE.MeshStandardMaterial({ color: '#3a2a5a', roughness: 0.85, emissive: '#1a0a2a', emissiveIntensity: 0.9 }));
    planet.position.set(600, -3300, -900); s.add(planet);
    const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(2780, 3), new THREE.MeshBasicMaterial({ color: '#5affc0', wireframe: true, transparent: true, opacity: 0.25 }));
    shield.position.copy(planet.position); s.add(shield); this.shield = shield; this.alienPlanet = planet;
    // Chapter 4's ending (Patrick, 2026-11-28): "the ISV Venture Stars used to stop the tripods will get the
    // people to Pandora". The same three ships; the Earth and the black hole behind them, Pandora ahead.
    const col = (v, d) => { try { return new THREE.Color(v); } catch (e) { return new THREE.Color(d); } };
    const trip = this.trip = new THREE.Group(); trip.visible = false; s.add(trip);
    const earth = this.earth = new THREE.Group();
    earth.add(new THREE.Mesh(new THREE.SphereGeometry(900, 40, 28), new THREE.MeshStandardMaterial({ color: '#2a6ad8', roughness: 0.8, emissive: '#0a1a4a', emissiveIntensity: 0.8 })));
    const land = new THREE.MeshStandardMaterial({ color: '#3aa85a', roughness: 0.9, emissive: '#0a2a12', emissiveIntensity: 0.8 });
    for (let i = 0; i < 9; i++) { const d = new THREE.Vector3().randomDirection(); const l = new THREE.Mesh(new THREE.SphereGeometry(180 + Math.random() * 220, 12, 8), land); l.position.copy(d).multiplyScalar(790); l.scale.setScalar(0.9); earth.add(l); }
    trip.add(earth);
    const hole = this.hole = new THREE.Group();
    hole.add(new THREE.Mesh(new THREE.SphereGeometry(520, 32, 22), new THREE.MeshBasicMaterial({ color: '#000' })));
    const hr = this.holeRing = new THREE.Mesh(new THREE.RingGeometry(600, 1250, 56), new THREE.MeshBasicMaterial({ color: col(GALAXY.blackHoleColor, '#ff9a3a'), side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); hr.rotation.x = 1.15; hole.add(hr);
    const hrim = new THREE.Mesh(new THREE.RingGeometry(530, 610, 56), new THREE.MeshBasicMaterial({ color: '#fff2c8', side: THREE.DoubleSide })); hrim.rotation.x = 1.15; hole.add(hrim);
    trip.add(hole);
    const pan = this.pandora = new THREE.Group();
    const air = col(GALAXY.pandoraColor, '#1f8a7a');
    pan.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), new THREE.MeshStandardMaterial({ color: air, roughness: 0.8, emissive: air.clone().multiplyScalar(0.35), emissiveIntensity: 1 })));
    const cry = ['#5affc8', '#8ad8ff', '#ff8ad8', '#fff2a8'];
    for (let i = 0; i < 26; i++) { const d = new THREE.Vector3().randomDirection(); const c = new THREE.Mesh(new THREE.SphereGeometry(60 + Math.random() * 130, 8, 6), new THREE.MeshBasicMaterial({ color: cry[i % 4] })); c.position.copy(d).multiplyScalar(1460); c.scale.setScalar(0.6); pan.add(c); } // glowing crystal forests
    const sun1 = new THREE.Mesh(new THREE.SphereGeometry(420, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff2a8' })); sun1.position.set(5200, 2600, 6000); pan.add(sun1);
    const sun2 = new THREE.Mesh(new THREE.SphereGeometry(240, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff8ad8' })); sun2.position.set(6100, 1900, 5200); pan.add(sun2);
    const giant = new THREE.Group(); giant.position.set(-5200, 2400, 5600);
    giant.add(new THREE.Mesh(new THREE.SphereGeometry(1300, 28, 20), new THREE.MeshStandardMaterial({ color: '#7a5ad8', roughness: 0.9, emissive: '#2a1a5a', emissiveIntensity: 0.9 })));
    const grg = new THREE.Mesh(new THREE.RingGeometry(1650, 2600, 48), new THREE.MeshBasicMaterial({ color: '#d8c8ff', side: THREE.DoubleSide, transparent: true, opacity: 0.7 })); grg.rotation.x = 1.2; giant.add(grg);
    pan.add(giant);
    trip.add(pan);
    // chapter 6's ending: nobody knows where the new home is yet. Just one bright star, far ahead.
    // HUNDUN, the new home (Patrick named it). A striped world with moons.
    const ns = this.newStar = new THREE.Group(); ns.visible = false; trip.add(ns);
    const hc = col(HUNDUN.color, '#e8a23a'), hs = col(HUNDUN.stripeColor, '#fff2c8');
    ns.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), new THREE.MeshStandardMaterial({ color: hc, roughness: 0.85, emissive: hc.clone().multiplyScalar(0.3), emissiveIntensity: 1 })));
    for (const y of [-0.55, -0.15, 0.3, 0.65]) { const band = new THREE.Mesh(new THREE.TorusGeometry(1500 * Math.sqrt(1 - y * y) * 1.003, 70, 6, 48), new THREE.MeshBasicMaterial({ color: hs })); band.rotation.x = Math.PI / 2; band.position.y = y * 1500; ns.add(band); }
    const nMoons = Math.max(0, Math.min(6, Math.round(Number.isFinite(+HUNDUN.moons) ? +HUNDUN.moons : 2)));
    for (let i = 0; i < nMoons; i++) { const mn = new THREE.Mesh(new THREE.SphereGeometry(170 + (i % 3) * 60, 16, 12), new THREE.MeshStandardMaterial({ color: '#c4c4d0', roughness: 0.9, emissive: '#3a3a4a', emissiveIntensity: 0.8 })); const a = i * 2.2 + 0.6; mn.position.set(Math.cos(a) * 2500, 500 - i * 380, Math.sin(a) * 900 - 600); ns.add(mn); }
    // three Venture Stars: long white carriers with blue engines and a glowing drop bay underneath
    const white = new THREE.MeshStandardMaterial({ color: '#dfe6f0', metalness: 0.5, roughness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: '#39404e', metalness: 0.6, roughness: 0.5 });
    const blue = new THREE.MeshBasicMaterial({ color: '#5ac8ff' });
    this.bayMat = new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: 0 });
    this.stars = [];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(90, 46, 420), white); g.add(hull);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(46, 130, 4), white); nose.rotation.x = Math.PI / 2; nose.rotation.z = Math.PI / 4; nose.position.z = 270; g.add(nose);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(50, 30, 70), dark); bridge.position.set(0, 36, -110); g.add(bridge);
      for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(110, 8, 150), white); w.position.set(sx * 95, -6, -120); g.add(w); const e = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 30, 12), blue); e.rotation.x = Math.PI / 2; e.position.set(sx * 70, 0, -222); g.add(e); }
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(92, 8, 300), blue); stripe.position.y = 10; g.add(stripe);
      const bay = new THREE.Mesh(new THREE.BoxGeometry(60, 4, 220), this.bayMat); bay.position.y = -25; g.add(bay);
      g.userData.home = new THREE.Vector3(-330 + i * 330, 120 - i * 70, -200 - i * 260);
      s.add(g); this.stars.push(g);
    }
    // hundreds of mechs: three kinds, drawn as simple shapes
    const box = new THREE.BoxGeometry(1, 1, 1);
    this.mechs = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.3 }), MECHS);
    this.mechData = [];
    const colors = [new THREE.Color('#2c5aa0'), new THREE.Color('#c9d3df'), new THREE.Color('#f2c230')]; // Titans, Rangers, Guardian Walkers
    for (let i = 0; i < MECHS; i++) {
      const kind = i % 3, ship = i % 3 === 0 ? Math.floor(Math.random() * 3) : (i + 1) % 3;
      this.mechData.push({ ship, kind, ox: (Math.random() - 0.5) * 50, oz: (Math.random() - 0.5) * 200, delay: Math.random() * 6.5, sp: 150 + Math.random() * 120, spin: Math.random() * 6 });
      this.mechs.setColorAt(i, colors[kind]);
    }
    this.mechs.frustumCulled = false;
    s.add(this.mechs);
  }

  start(onDone, mode = 'drop') {
    this.mode = mode === 'pandora' || mode === 'search' ? mode : 'drop';
    const go = this.mode !== 'drop';
    this.earth.visible = this.mode === 'pandora'; this.newStar.visible = this.mode === 'search';
    this.trip.visible = go; this.alienPlanet.visible = !go; this.shield.visible = !go; this.mechs.visible = !go;
    this.onDone = onDone; this.t = 0; this.beat = ''; this.active = true;
    this.app.nav.clear(); this.app.nav.show(false); this.app.game.hud.show(false); audio.stopLoops();
    $('cine').classList.add('show');
    this.update(0);
  }
  say(big, small) { const el = $('cine-title'); el.innerHTML = `${big}<small>${small || ''}</small>`; el.style.opacity = big ? 1 : 0; }
  enter(b) { if (this.beat === b) return false; this.beat = b; return true; }
  skip() { if (this.active) this.finish(); }
  finish() {
    if (!this.active) return;
    this.active = false;
    $('cine').classList.remove('show'); $('cine-title').style.opacity = 0;
    const done = this.onDone; this.onDone = null;
    if (done) done();
  }

  update(dt) {
    if (!this.active) return;
    const t = this.t += dt, cam = this.camera;
    cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix();
    if (this.mode !== 'drop') { this.updateTrip(t); return; }
    this.shield.rotation.y = t * 0.02;
    const k = Math.min(1, t / T.OPEN), e = 1 - (1 - k) ** 3;
    this.stars.forEach((g, i) => { g.position.copy(g.userData.home).add(_p.set(0, 0, -2600 * (1 - e))); g.position.y += Math.sin(t * 0.7 + i) * 4; });
    cam.position.set(520 - t * 6, 60 - t * 9, 760 - t * 4);
    cam.lookAt(0, -60 - t * 8, -300);
    if (t < T.OPEN) { if (this.enter('arrive')) { this.say('THE VENTURE STARS', 'carrying every mech the Earth has built'); audio.play('rumble'); audio.play('jet'); } }
    else if (t < T.DROP) { if (this.enter('open')) { this.say('HUNDREDS OF TITANS, RANGERS AND GUARDIAN WALKERS', 'bay doors opening'); audio.play('alarm'); } }
    else if (this.enter('drop')) { this.say('DROP!', 'all of them, onto the alien planet'); audio.play('eject'); audio.play('uiBig'); }
    this.bayMat.opacity = Math.min(1, Math.max(0, (t - T.OPEN) / 2));
    const de = t - T.DROP;
    for (let i = 0; i < MECHS; i++) {
      const d = this.mechData[i], le = de - d.delay, ship = this.stars[d.ship].position;
      if (le <= 0) { this.mechs.setMatrixAt(i, _m.compose(_p.set(0, -99999, 0), _q.identity(), _s.setScalar(0.001))); continue; }
      _p.set(ship.x + d.ox + 80 * le * 0.15, ship.y - 30 - d.sp * le - 20 * le * le, ship.z + d.oz - 40 * le);
      _q.setFromAxisAngle(_s.set(1, 0, 0), 0.3 + Math.sin(d.spin + le) * 0.2);
      // Titans are big and wide, Rangers medium, Guardian Walkers flat with long legs
      _s.set(d.kind === 0 ? 13 : d.kind === 1 ? 9 : 14, d.kind === 0 ? 24 : d.kind === 1 ? 19 : 9, d.kind === 0 ? 10 : d.kind === 1 ? 7 : 14);
      this.mechs.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    this.mechs.instanceMatrix.needsUpdate = true;
    if (this.mechs.instanceColor) this.mechs.instanceColor.needsUpdate = true;
    if (t >= T.END) this.finish();
  }

  // leaving the Earth (0-9 s), then arriving at Pandora (9-21 s)
  updateTrip(t) {
    const cam = this.camera;
    this.bayMat.opacity = 0;
    this.stars.forEach((g, i) => { g.position.copy(g.userData.home); g.position.y += Math.sin(t * 0.7 + i) * 4; });
    this.holeRing.rotation.z = t * 0.6;
    // behind the ships: the Earth gets pulled into the black hole
    const pull = Math.min(1, Math.max(0, (t - 3) / 5)), back = -3400 - t * 220;
    this.hole.position.set(900, 350, back - 900);
    this.earth.position.set(-700, -450, back).lerp(this.hole.position, pull * pull);
    this.earth.scale.setScalar(Math.max(0.02, 1 - pull * 0.98));
    this.earth.rotation.y = t * 0.1;
    if (this.mode === 'search') { this.updateSearch(t, pull, back); return; }
    // ahead of them: Pandora gets closer
    this.pandora.scale.setScalar(1);
    this.pandora.position.set(300, -700, Math.max(4200, 15000 - Math.max(0, t - 9) * 1000));
    this.pandora.rotation.y = t * 0.03;
    if (t < 9) {
      cam.position.set(560 - t * 10, 150, 880 + t * 12); cam.lookAt(0, -40, -500);
      if (t < 4) { if (this.enter('leave')) { this.say('LEAVING EARTH', 'nobody could stop the black hole'); audio.play('rumble'); audio.play('jet'); } }
      else if (this.enter('ships')) { this.say('THE VENTURE STARS', 'the ships that carried our mechs are carrying everyone now'); audio.play('uiBig'); }
    } else {
      const u = t - 9;
      cam.position.set(-430 + u * 8, 210, -1350 + u * 20); cam.lookAt(150, -200, 2600);
      if (u < 6) { if (this.enter('fly')) { this.say('A NEW HOME', 'people, Jaegers, tripods and friendly kaiju, all together'); audio.play('jet'); } }
      else if (this.enter('pandora')) { this.say('PANDORA', 'two suns, crystal forests, and no black hole'); audio.play('uiBig'); }
    }
    if (t >= 21) this.finish();
  }

  // chapter 6: this time it is Pandora that falls into the black hole, and the ships fly on to look for a new home
  updateSearch(t, pull, back) {
    const cam = this.camera;
    this.pandora.position.set(-700, -450, back).lerp(this.hole.position, pull * pull);
    this.pandora.scale.setScalar(Math.max(0.02, 0.6 * (1 - pull * 0.98)));
    this.pandora.rotation.y = t * 0.1;
    this.newStar.position.set(300, -700, Math.max(4200, 15000 - Math.max(0, t - 9) * 1000));
    this.newStar.rotation.y = t * 0.04;
    if (t < 9) {
      cam.position.set(560 - t * 10, 150, 880 + t * 12); cam.lookAt(0, -40, -500);
      if (t < 4) { if (this.enter('leave')) { this.say('LEAVING PANDORA', 'the black hole has come for this world too'); audio.play('rumble'); audio.play('jet'); } }
      else if (this.enter('ships')) { this.say('THE VENTURE STARS', 'humans and Kree-Lin and their titans, all on board together'); audio.play('uiBig'); }
    } else {
      const u = t - 9;
      cam.position.set(-430 + u * 8, 210, -1350 + u * 20); cam.lookAt(150, -200, 2600);
      if (u < 6) { if (this.enter('fly')) { this.say('THE SEARCH', 'the star stones point the way'); audio.play('jet'); } }
      else if (this.enter('home')) { this.say('HUNDUN', 'a new home for humans and Kree-Lin, together'); audio.play('uiBig'); }
    }
    if (t >= 21) this.finish();
  }
}
