// OUTCAST MECHS (Patrick, 2026-12-06): "I want the enemy to be the Outcast." "Mechs, ships, and the last of the Tri League."
// An Outcast mech is built just like your mech, but it is dark red and black and it is on the other side.
// It lives in game.kaijus with the same public shape as a tripod (pos, hitCache, takeDamage, dead...), so every
// weapon, the radar and the aim already know how to fight it. Its cockpit (the head) is its weak spot.
import * as THREE from 'three';
import { buildMech } from './mechModel.js';
import { FRAMES } from '../config.js';
import { audio } from '../audio.js';

const NAMES = ['Grudge', 'Rust', 'Scorch', 'Viper', 'Brute', 'Wrath', 'Cinder', 'Havoc', 'Spite', 'Rancor'];
let nameIdx = 0;
const SPEED = 26, SHOOT = 230, SEE = 2400;
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

export class OutcastMech {
  constructor(game, { x = 0, z = 0, hp = 900, color = '#b8202a', fall = true, frame: pick = null, size = 0.85, name = null, glow = '#ff3a1a', boss = false }) {
    this.game = game;
    this.isTripod = true;   // an enemy machine: the radar draws a triangle, and kaiju scans skip it
    this.isOutcast = true;
    this.type = 'outcastMech';
    this.spec = { name: 'Outcast Mech' };
    this.cat = 3;
    this.name = name || `Outcast ${NAMES[nameIdx++ % NAMES.length]}`; this.boss = boss; this.glow = glow;
    const frames = ['scout', 'ranger', 'titan'], frame = pick || frames[Math.floor(Math.random() * frames.length)];
    this.sc = size * FRAMES[frame].scale / FRAMES.scout.scale;
    this.model = buildMech({ primary: color, accent: '#1a1a1e', glow, frame, left: 'laser', right: frame === 'titan' ? 'cannon' : 'laser', head: 'visor', chest: 'standard' });
    this.model.root.scale.setScalar(this.sc);
    this.root = this.model.root;
    game.scene.add(this.root);
    this.maxHp = this.hp = boss ? hp : hp * (frame === 'titan' ? 1.4 : frame === 'ranger' ? 1.15 : 1);
    this.radius = 9 * this.sc; this.height = 56 * this.sc; this.scale = 1;
    this.pos = new THREE.Vector3(x, game.city.groundAt(x, z), z);
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.walkPhase = 0; this.moveAmt = 0; this.aim = 0;
    this.fireCd = 2 + Math.random() * 2; this.burst = 0; this.burstT = 0;
    this.dead = false; this.emerging = false; this.removeMe = false; this.revealed = true; this.friendly = false;
    this.hitFlash = 0; this.deadT = 0;
    this.fall = fall ? 900 : 0; // it drops out of the sky, like a titanfall
    this.hitCache = [
      { p: new THREE.Vector3(), r: 16 * this.sc, weak: false },                 // body
      { p: new THREE.Vector3(), r: 7 * this.sc, weak: true, name: 'COCKPIT' },  // the head: its weak spot
      { p: new THREE.Vector3(), r: 8 * this.sc, weak: false },                  // legs
    ];
    this.place();
  }

  get alive() { return !this.dead; }

  target() { // who it is after: your mech, or you on foot
    const g = this.game;
    if (g.mech && !g.mech.dead && g.mech.piloted) return g.mech;
    if (g.pilot && !g.pilot.dead) return g.pilot;
    return g.mech && !g.mech.dead ? g.mech : null;
  }

  update(dt) {
    const g = this.game, c = g.city;
    if (this.dead) { this.updateDead(dt); return; }
    if (this.fall > 0) { // dropping in
      this.fall = Math.max(0, this.fall - dt * 700);
      if (Math.random() < 0.5) g.fx.glow(_a.copy(this.pos).setY(this.pos.y + this.fall + 30 * this.sc), new THREE.Color('#ff3a1a'), 26, 0.4);
      if (this.fall <= 0) { g.fx.ring(_a.copy(this.pos).setY(this.pos.y + 2), 4, 90 * this.sc, 0.7, '#ff3a1a', 0.8); g.fx.dust(this.pos, 2, 3); g.shake(0.8, this.pos); audio.play('thunder', this.pos, 0.6); }
      this.place(); return;
    }
    this.fireCd -= dt; this.aim = Math.max(0, this.aim - dt); this.hitFlash = Math.max(0, this.hitFlash - dt * 4);
    const T = this.target();
    let goal = null, speed = SPEED;
    if (T) {
      const d = Math.hypot(T.pos.x - this.pos.x, T.pos.z - this.pos.z);
      if (d < SEE) {
        if (d > SHOOT * 0.7) goal = T.pos;
        if (d < SHOOT + 60) {
          const want = Math.atan2(T.pos.x - this.pos.x, T.pos.z - this.pos.z);
          let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          this.yaw += THREE.MathUtils.clamp(dy, -dt * 2.5, dt * 2.5);
          this.aim = 0.6;
          if (this.burst > 0) { this.burstT -= dt; if (this.burstT <= 0) { this.burstT = 0.22; this.burst--; this.fire(T); } }
          else if (this.fireCd <= 0 && Math.abs(dy) < 0.3) { this.burst = 3; this.burstT = 0; this.fireCd = 2.4 + Math.random(); }
        }
      }
    }
    if (goal) {
      const head = Math.atan2(goal.x - this.pos.x, goal.z - this.pos.z);
      if (this.aim <= 0) { let dy = head - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += THREE.MathUtils.clamp(dy, -dt * 2, dt * 2); }
      _a.set(Math.sin(head) * speed, 0, Math.cos(head) * speed);
      if (c.groundAt(this.pos.x + _a.x * 0.5, this.pos.z + _a.z * 0.5) < -3) _a.set(0, 0, 0); // stays out of deep water
    } else _a.set(0, 0, 0);
    this.vel.lerp(_a, Math.min(1, dt * 4));
    this.pos.addScaledVector(this.vel, dt);
    this.pos.y = c.groundAt(this.pos.x, this.pos.z);
    this.animate(dt);
    this.place();
  }

  fire(T) {
    const g = this.game, mz = this.model.muzzle && (this.model.muzzle.R || this.model.muzzle.L);
    const from = mz ? mz.getWorldPosition(new THREE.Vector3()) : this.pos.clone().setY(this.pos.y + 40 * this.sc);
    const aim = T === g.pilot ? T.pos.clone().setY(T.pos.y + 2) : T.pos.clone().setY(T.pos.y + 34 * (T.scale || 1));
    aim.x += (Math.random() - 0.5) * 10; aim.y += (Math.random() - 0.5) * 8; aim.z += (Math.random() - 0.5) * 10;
    g.projectiles.fire({ pos: from, dir: aim.sub(from).normalize(), speed: 520, damage: this.boss ? 22 : 14, owner: 'kaiju', src: this, color: this.glow, size: this.boss ? 14 : 9, radius: this.boss ? 5 : 3, smash: 0.3, life: 2.5 });
    g.fx.glow(from, new THREE.Color(this.glow), 22, 0.1);
    audio.play('laser', this.pos, 0.5);
  }

  takeDamage(amount, point) {
    if (this.dead || this.fall > 0) return;
    const g = this.game;
    this.hp -= amount; this.hitFlash = 1;
    if (point && amount > 0) g.fx.sparks(point, 12);
    if (this.hp <= 0) this.die();
  }

  die() {
    const g = this.game;
    this.dead = true; this.hp = 0;
    g.fx.explosion(this.hitCache[0].p.clone(), 1.2);
    audio.play('explosion', this.pos, 1);
    g.stats.kills++;
    if (g.fieldRepair) g.fieldRepair();
    g.hud.alert(`${this.name.toUpperCase()} DESTROYED`, 3);
    if (this.boss) { g.fx.explosion(this.hitCache[1].p.clone(), 2); g.shake(1.6, this.pos); return; }
    g.nav.say('outcastKill', [`${this.name} is down! The pilot ejected and ran away.`, 'One less Outcast mech!', `${this.name} is scrap metal now. Team Manila wins this one!`][Math.floor(Math.random() * 3)], 3, 0);
    audio.play('uiBig');
  }

  updateDead(dt) {
    this.deadT += dt;
    const k = Math.min(1.45, this.deadT * 1.6);
    this.root.rotation.x = k; // falls on its face
    this.root.position.set(this.pos.x, this.pos.y + Math.sin(k) * 4, this.pos.z);
    if (this.deadT < 6 && Math.random() < 0.15) this.game.fx.fire(_b.copy(this.pos).setY(this.pos.y + 6), 0.7);
    if (this.deadT > 12) this.root.position.y -= (this.deadT - 12) * 6;
    if (this.deadT > 16) this.removeMe = true;
  }

  animate(dt) {
    const j = this.model.j, sp = this.vel.length();
    const A = this.moveAmt += (Math.min(1.2, sp / SPEED) - this.moveAmt) * Math.min(1, dt * 6);
    this.walkPhase += (sp * dt / (15 * this.sc)) * Math.PI;
    const ph = this.walkPhase;
    const hip = Math.sin(ph) * 0.55 * A, kL = Math.max(0, -Math.cos(ph)) * A, kR = Math.max(0, Math.cos(ph)) * A;
    j.legL.rotation.x = -hip; j.legR.rotation.x = hip;
    j.kneeL.rotation.x = kL; j.kneeR.rotation.x = kR;
    j.ankleL.rotation.x = -(-hip + kL) * 0.6; j.ankleR.rotation.x = -(hip + kR) * 0.6;
    j.hips.position.y = 27 - Math.abs(Math.sin(ph)) * 1.4 * A;
    j.torso.rotation.x = 0.08 * A;
    for (const [k, side] of [['L', 1], ['R', -1]]) {
      const up = this.aim > 0 ? -Math.PI / 2 : 0.1 + Math.sin(ph) * 0.4 * A * side;
      const sh = j['shoulder' + k], el = j['elbow' + k];
      if (sh) sh.rotation.x += (up - sh.rotation.x) * Math.min(1, dt * 10);
      if (el) el.rotation.x += ((this.aim > 0 ? -0.05 : -0.35) - el.rotation.x) * Math.min(1, dt * 10);
    }
    for (const k of ['L', 'R']) { const b = this.model.blades && this.model.blades[k]; if (b) b.visible = false; }
  }

  place() {
    this.root.position.set(this.pos.x, this.pos.y + this.fall, this.pos.z);
    this.root.rotation.y = this.yaw;
    const y = this.pos.y + this.fall;
    this.hitCache[0].p.set(this.pos.x, y + 38 * this.sc, this.pos.z);
    this.hitCache[1].p.set(this.pos.x, y + 54 * this.sc, this.pos.z);
    this.hitCache[2].p.set(this.pos.x, y + 14 * this.sc, this.pos.z);
  }

  remove() {
    this.game.scene.remove(this.root);
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
}
