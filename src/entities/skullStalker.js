// SKULL STALKERS (Patrick, 2026-12-06, chapter 10 "Galaxy Zero Part 2"): "A tail, 2 legs and no arms. It stands up
// short. Its mouth opens wide to eat mech pilots. Not all will make it home." Our own Galaxy Zero monster: a purple
// body, a bony skull head with glowing eyes and crystal spikes, a long swinging tail, two big legs and no arms at all.
// It has the same public shape as an Outcast mech (pos, hitCache, takeDamage, dead...), so every weapon can hit it.
import * as THREE from 'three';
import { audio } from '../audio.js';

const _a = new THREE.Vector3();

export class SkullStalker {
  constructor(game, { x = 0, z = 0, hp = 700, size = 1, speed = 34, body = '#4a2a7a', bone = '#e8e2d0', eye = '#3affff', name = 'Skull Stalker' }) {
    this.game = game;
    this.isTripod = true; this.isStalker = true; this.type = 'skullStalker';
    this.spec = { name }; this.name = name; this.cat = 2;
    this.sc = size; this.speed = speed;
    this.maxHp = this.hp = hp;
    this.radius = 8 * size; this.height = 36 * size; this.scale = 1;
    this.pos = new THREE.Vector3(x, game.city.groundAt(x, z), z);
    this.vel = new THREE.Vector3(); this.yaw = Math.random() * 6.28; this.phase = Math.random() * 6; this.t = 0;
    this.dead = false; this.emerging = false; this.removeMe = false; this.revealed = true; this.friendly = false; this.fall = 0;
    this.deadT = 0; this.biteCd = 2; this.chomp = 0; this.prey = null;
    this.build(body, bone, eye);
    game.scene.add(this.root);
    this.hitCache = [
      { p: new THREE.Vector3(), r: 9 * size, weak: false },                 // body
      { p: new THREE.Vector3(), r: 5 * size, weak: true, name: 'SKULL' },   // the skull: its weak spot
      { p: new THREE.Vector3(), r: 6 * size, weak: false },                 // legs
    ];
    this.place();
  }

  build(body, bone, eye) {
    const root = this.root = new THREE.Group(), s = this.sc;
    const skin = new THREE.MeshStandardMaterial({ color: body, roughness: 0.6 }), boneM = new THREE.MeshStandardMaterial({ color: bone, roughness: 0.5 });
    const glow = new THREE.MeshStandardMaterial({ color: '#000', emissive: eye, emissiveIntensity: 3 }), crystal = new THREE.MeshStandardMaterial({ color: eye, emissive: eye, emissiveIntensity: 0.8, roughness: 0.2 });
    const j = this.j = {};
    j.hips = new THREE.Group(); j.hips.position.y = 18; root.add(j.hips);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(7, 14, 10), skin); torso.scale.set(0.9, 1, 1.5); torso.rotation.x = -0.5; torso.position.set(0, 4, 2); j.hips.add(torso);
    // neck and the SKULL head
    j.neck = new THREE.Group(); j.neck.position.set(0, 10, 7); j.hips.add(j.neck);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 7, 10), skin); neck.rotation.x = 0.7; neck.position.set(0, 2, 2); j.neck.add(neck);
    j.head = new THREE.Group(); j.head.position.set(0, 5, 5); j.neck.add(j.head);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 8), boneM); skull.position.set(0, 1, 2); j.head.add(skull);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.4, 2), boneM); brow.position.set(0, 3.3, 4.6); j.head.add(brow);
    for (const x of [-1.6, 1.6]) {
      const hole = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 0.4), new THREE.MeshBasicMaterial({ color: '#000' })); hole.position.set(x, 2, 6.1); j.head.add(hole);
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), glow); e.position.set(x, 2, 6.2); j.head.add(e);
    }
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4, 5), crystal); sp.position.set(0, 3.8, 2.5 - i * 1.8); sp.rotation.x = -0.6; j.head.add(sp); } // crystal spikes
    const tooth = new THREE.MeshStandardMaterial({ color: '#fffaf0' });
    for (let i = 0; i < 5; i++) for (const x of [-2.4, 2.4]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.6, 4), tooth); t.rotation.x = Math.PI; t.position.set(x, -1.8, 1.5 + i * 1.2); j.head.add(t); }
    j.jaw = new THREE.Group(); j.jaw.position.set(0, -1.3, -1); j.head.add(j.jaw); // the mouth opens WIDE
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.4, 7.5), boneM); jaw.position.set(0, -0.8, 3.8); j.jaw.add(jaw);
    for (let i = 0; i < 5; i++) for (const x of [-2.2, 2.2]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.6, 4), tooth); t.position.set(x, 0.5, 1.6 + i * 1.2); j.jaw.add(t); }
    // two big legs, no arms
    for (const [k, sd] of [['L', 1], ['R', -1]]) {
      const leg = new THREE.Group(); leg.position.set(sd * 4.5, 0, 0); j.hips.add(leg);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.6, 10, 8), skin); thigh.position.y = -5; leg.add(thigh);
      const knee = new THREE.Group(); knee.position.y = -10; leg.add(knee);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 9, 8), skin); shin.position.set(0, -4.5, 0); knee.add(shin);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 5), boneM); foot.position.set(0, -8.6, 1.2); knee.add(foot);
      j['leg' + k] = leg; j['knee' + k] = knee;
    }
    // the long tail: segments that get smaller and swing
    j.tail = []; let parent = j.hips, r = 3;
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Group(); seg.position.set(0, i ? 0 : 2, i ? -4 : -6); parent.add(seg);
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), skin); m.scale.set(1, 0.9, 1.6); seg.add(m);
      if (i % 2 === 0) { const sp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.35, r * 1.4, 5), crystal); sp.position.y = r * 0.9; seg.add(sp); }
      j.tail.push(seg); parent = seg; r *= 0.82;
    }
    // Patrick, 2026-12-07: "Skull Stalkers now have sharp tails." A bone blade on the tip.
    { const blade = new THREE.Mesh(new THREE.ConeGeometry(1.2, 7, 4), boneM); blade.rotation.x = -Math.PI / 2; blade.position.z = -4; blade.scale.x = 0.4; j.tail[j.tail.length - 1].add(blade); }
    root.scale.setScalar(s);
  }

  get alive() { return !this.dead; }

  update(dt) {
    const g = this.game, c = g.city;
    if (this.dead) { this.updateDead(dt); return; }
    this.t += dt; this.biteCd -= dt; this.chomp = Math.max(0, this.chomp - dt);
    // who it is hunting: a pilot on foot it was told to chase (prey), else your pilot, else your mech
    let T = this.prey && !this.prey.gone ? this.prey : null;
    if (!T) T = g.pilot && !g.pilot.dead && !(g.mech && g.mech.piloted) ? g.pilot : g.mech && !g.mech.dead ? g.mech : null;
    if (T) {
      const d = Math.hypot(T.pos.x - this.pos.x, T.pos.z - this.pos.z), want = Math.atan2(T.pos.x - this.pos.x, T.pos.z - this.pos.z);
      let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += THREE.MathUtils.clamp(dy, -dt * 3, dt * 3);
      const reach = this.reach && T !== g.mech ? this.reach : (T === g.mech ? 16 : 8) * this.sc, pad = this.reach && T !== g.mech ? 1.5 : 6;
      if (d > reach) _a.set(Math.sin(this.yaw) * this.speed, 0, Math.cos(this.yaw) * this.speed); else _a.set(0, 0, 0);
      if (d < reach + pad && this.biteCd <= 0) { this.biteCd = 1.8; this.chomp = 0.5; this.bite(T); }
    } else _a.set(0, 0, 0);
    if (c.groundAt(this.pos.x + _a.x * 0.5, this.pos.z + _a.z * 0.5) < -3) _a.set(0, 0, 0);
    this.vel.lerp(_a, Math.min(1, dt * 5));
    this.pos.addScaledVector(this.vel, dt);
    this.pos.y = c.groundAt(this.pos.x, this.pos.z);
    this.animate(dt); this.place();
  }

  bite(T) { // SNAP. it hurts a mech; a pilot on foot it catches (the mission decides what that means)
    const g = this.game; audio.play('stomp', this.pos, 0.6);
    if (T === g.mech) { if (g.mech.takeDamage) g.mech.takeDamage(this.biteDamage || 30, this.pos.clone()); }
    else if (this.onCatch) this.onCatch(this, T);
  }

  animate(dt) {
    const j = this.j, sp = this.vel.length(), A = Math.min(1.2, sp / this.speed);
    this.phase += dt * (2 + sp * 0.12);
    const ph = this.phase, sw = Math.sin(ph) * 0.6 * A;
    j.legL.rotation.x = sw; j.legR.rotation.x = -sw;
    j.kneeL.rotation.x = Math.max(0, -Math.cos(ph)) * 0.9 * A; j.kneeR.rotation.x = Math.max(0, Math.cos(ph)) * 0.9 * A;
    j.hips.position.y = 18 - Math.abs(Math.sin(ph)) * 1.2 * A;
    j.hips.rotation.x = 0.15 * A; // leans forward when it runs
    for (let i = 0; i < j.tail.length; i++) { j.tail[i].rotation.y = Math.sin(this.t * 3 - i * 0.6) * 0.18; j.tail[i].rotation.x = 0.05; }
    j.neck.rotation.x = -0.2 + Math.sin(this.t * 2) * 0.05;
    const open = this.chomp > 0 ? Math.sin((0.5 - this.chomp) / 0.5 * Math.PI) * 1.1 : 0.12 + Math.max(0, Math.sin(this.t * 1.3)) * 0.25;
    j.jaw.rotation.x = open;
  }

  takeDamage(amount, point) {
    if (this.dead) return;
    this.hp -= amount;
    if (point && amount > 0) this.game.fx.sparks(point, 10);
    if (this.hp <= 0) this.die();
  }

  die() {
    const g = this.game; this.dead = true; this.hp = 0;
    g.fx.explosion(this.hitCache[0].p.clone(), 0.8); audio.play('explosion', this.pos, 0.7);
    g.stats.kills++; if (g.fieldRepair) g.fieldRepair();
    g.hud.alert(`${this.name.toUpperCase()} DOWN`, 2);
  }

  updateDead(dt) {
    this.deadT += dt; const k = Math.min(1.5, this.deadT * 2);
    this.root.rotation.z = k; this.root.position.set(this.pos.x, this.pos.y + Math.sin(k) * 3, this.pos.z);
    if (this.deadT > 8) this.root.position.y -= (this.deadT - 8) * 6;
    if (this.deadT > 12) this.removeMe = true;
  }

  place() {
    this.root.position.set(this.pos.x, this.pos.y, this.pos.z); this.root.rotation.y = this.yaw;
    const s = this.sc, y = this.pos.y, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    this.hitCache[0].p.set(this.pos.x, y + 22 * s, this.pos.z);
    this.hitCache[1].p.set(this.pos.x + fx * 14 * s, y + 34 * s, this.pos.z + fz * 14 * s);
    this.hitCache[2].p.set(this.pos.x, y + 9 * s, this.pos.z);
  }

  remove() {
    this.game.scene.remove(this.root);
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
}
