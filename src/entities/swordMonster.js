// SWORD MONSTERS (Patrick, 2026-12-06, chapter 11): "The other Planet Ship crashes there too, but it's filled with
// monsters with energy swords." Our own monster: a hunched, scaly creature on two bent legs, a horned head with three
// glowing eyes, and a long glowing energy sword in one hand. Patrick: "same size as Jack" (size 0.14).
// It is a SkullStalker underneath (same chasing and the same public shape), with its own body and a sword swing
// instead of a bite. Its head is its weak spot.
import * as THREE from 'three';
import { audio } from '../audio.js';
import { SkullStalker } from './skullStalker.js';

export class SwordMonster extends SkullStalker {
  constructor(game, o) {
    super(game, { ...o, size: o.size || 1 });
    this.isSwordMonster = true; this.type = 'swordMonster'; this.damage = o.damage || 15; this.biteCd = 1;
    this.radius = 4 * this.sc; this.height = 22 * this.sc; this.reach = Math.max(1.2, 9 * this.sc); // how close it gets before it swings
    this.hitCache[0].r = Math.max(0.7, 3.5 * this.sc); this.hitCache[1].r = Math.max(0.45, 2.2 * this.sc); this.hitCache[1].name = 'HEAD'; this.hitCache[2].r = 2.5 * this.sc;
    this.place();
  }

  build(body, bone, eye) {
    const root = this.root = new THREE.Group(), s = this.sc, j = this.j = {};
    const skin = new THREE.MeshStandardMaterial({ color: body, roughness: 0.7 }), horn = new THREE.MeshStandardMaterial({ color: bone, roughness: 0.5 });
    const glow = new THREE.MeshStandardMaterial({ color: '#000', emissive: eye, emissiveIntensity: 3 });
    const swordC = this.swordColor || '#ff2a2a', blade = new THREE.MeshStandardMaterial({ color: swordC, emissive: swordC, emissiveIntensity: 2.5, transparent: true, opacity: 0.9 });
    j.hips = new THREE.Group(); j.hips.position.y = 9; root.add(j.hips);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 3.5), skin); torso.position.set(0, 4.5, 0.8); torso.rotation.x = 0.35; j.hips.add(torso);
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2, 5), horn); sp.position.set(0, 3 + i * 1.5, -1.3 + i * 0.5); sp.rotation.x = -1; j.hips.add(sp); } // back spikes
    j.neck = new THREE.Group(); j.neck.position.set(0, 8.5, 2.2); j.hips.add(j.neck);
    j.head = new THREE.Group(); j.head.position.set(0, 1.2, 0.8); j.neck.add(j.head);
    const head = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 3.4), skin); j.head.add(head);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 2.6), horn); jaw.position.set(0, -1.4, 0.6); j.head.add(jaw);
    for (const x of [-1, 0, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), glow); e.position.set(x * 0.8, 0.5 + (x === 0 ? 0.5 : 0), 1.75); j.head.add(e); } // three eyes
    for (const x of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3, 6), horn); h.position.set(x * 1.2, 2, -0.6); h.rotation.set(-0.7, 0, -x * 0.4); j.head.add(h); }
    // arms: the right one holds the energy sword
    for (const [k, sd] of [['L', 1], ['R', -1]]) {
      const sh = new THREE.Group(); sh.position.set(sd * 3.2, 7.5, 1); j.hips.add(sh);
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.6, 4.5, 8), skin); up.position.y = -2.2; sh.add(up);
      const el = new THREE.Group(); el.position.y = -4.4; sh.add(el);
      const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 4, 8), skin); lo.position.y = -2; el.add(lo);
      j['sh' + k] = sh; j['el' + k] = el;
      if (k === 'R') {
        const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 2), horn); hilt.position.set(0, -4.2, 0.4); el.add(hilt);
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 11), blade); b.position.set(0, -4.2, 6.5); el.add(b); j.blade = b;
      }
    }
    // two bent legs
    for (const [k, sd] of [['L', 1], ['R', -1]]) {
      const leg = new THREE.Group(); leg.position.set(sd * 1.8, 0, 0); j.hips.add(leg);
      const th = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.8, 5, 8), skin); th.position.set(0, -2.3, 0.8); th.rotation.x = -0.4; leg.add(th);
      const knee = new THREE.Group(); knee.position.set(0, -4.6, 1.6); leg.add(knee);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.5, 4.6, 8), skin); sh.position.set(0, -2.2, -0.6); sh.rotation.x = 0.3; knee.add(sh);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2.6), horn); foot.position.set(0, -4.3, 0.2); knee.add(foot);
      j['leg' + k] = leg; j['knee' + k] = knee;
    }
    j.tail = []; j.jaw = new THREE.Group(); // no tail; animate() in SkullStalker needs these to exist
    root.scale.setScalar(s);
  }

  bite(T) { // SWING. the energy sword hurts Jack (or a mech)
    const g = this.game; audio.play('laser', this.pos, 0.5);
    if (T === g.mech) { if (g.mech.takeDamage) g.mech.takeDamage(this.damage, this.pos.clone()); }
    else if (T && T.takeDamage) T.takeDamage(this.damage);
    if (this.onCatch) this.onCatch(this, T);
  }

  animate(dt) {
    const j = this.j, sp = this.vel.length(), A = Math.min(1.2, sp / this.speed);
    this.phase += dt * (2 + sp * 0.25);
    const ph = this.phase, sw = Math.sin(ph) * 0.6 * A;
    j.legL.rotation.x = sw; j.legR.rotation.x = -sw;
    j.hips.position.y = 9 - Math.abs(Math.sin(ph)) * 0.6 * A;
    j.shL.rotation.x = -sw * 0.6;
    const swing = this.chomp > 0 ? Math.sin((0.5 - this.chomp) / 0.5 * Math.PI) : 0; // the sword comes up and down
    j.shR.rotation.x = -0.6 - swing * 1.8; j.shR.rotation.z = swing * 0.5; j.elR.rotation.x = -0.6 + swing * 0.4;
    j.neck.rotation.x = Math.sin(this.t * 2) * 0.08;
    if (j.blade) j.blade.material.emissiveIntensity = 2.2 + Math.sin(this.t * 20) * 0.5; // it hums
  }

  place() {
    this.root.position.set(this.pos.x, this.pos.y, this.pos.z); this.root.rotation.y = this.yaw;
    if (!this.hitCache) return;
    const s = this.sc, y = this.pos.y, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    this.hitCache[0].p.set(this.pos.x, y + 13 * s, this.pos.z);
    this.hitCache[1].p.set(this.pos.x + fx * 3 * s, y + 19 * s, this.pos.z + fz * 3 * s);
    this.hitCache[2].p.set(this.pos.x, y + 5 * s, this.pos.z);
  }
}
