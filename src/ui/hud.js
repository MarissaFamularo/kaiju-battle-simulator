import * as THREE from 'three';
import { BACKUP, WEAPONS } from '../config.js';

const $ = (id) => document.getElementById(id);
const _p = new THREE.Vector3();

export class HUD {
  constructor() {
    this.el = $('hud');
    this.hp = $('hud-hp'); this.energy = $('hud-energy'); this.pilotRow = $('hud-pilot-row'); this.pilot = $('hud-pilot');
    this.wave = $('hud-wave'); this.plant = $('hud-plant'); this.alertEl = $('hud-alert');
    this.kaiju = $('hud-kaiju'); this.kName = $('hud-kaiju-name'); this.kHp = $('hud-kaiju-hp');
    this.radar = $('radar'); this.rc = this.radar.getContext('2d');
    this.score = $('hud-score'); this.abilities = $('abilities'); this.cross = $('crosshair');
    this.markers = $('markers'); this.dmgnums = $('dmgnums'); this.vig = $('vignette'); this.hintEl = $('hud-hint');
    this.alertT = 0;
    this.vigA = 0;
    this.markerPool = [];
    this.dmgPool = [];
    this.nums = [];
    this.abEls = {};
  }

  show(on) { this.el.classList.toggle('show', on); }

  setup(cfg) {
    $('hud-name').textContent = cfg.name; this._noMech = null;
    this.abilities.innerHTML = '';
    const list = [
      { id: 'L', k: 'LMB', n: WEAPONS[cfg.left].name.split(' ').pop() },
      { id: 'R', k: 'RMB', n: WEAPONS[cfg.right].name.split(' ').pop() },
      { id: 'drones', k: 'Q', n: 'Drones' },
      { id: 'apache', k: '1', n: 'Apaches' },
      { id: 'gunship', k: '2', n: 'Gunship' },
      { id: 'jets', k: '3', n: 'Airstrike' },
      { id: 'lightning', k: '5', n: 'Lightning' },
      ...(cfg.chest === 'missiles' ? [{ id: 'missiles', k: 'E', n: 'Missiles' }] : []),
      ...(this.freePlay ? [{ id: 'repair', k: 'R', n: 'Repair' }, { id: 'rescue', k: '4', n: 'Truck' }] : []),
      { id: 'eject', k: 'F', n: 'Eject' },
    ];
    for (const a of list) {
      const d = document.createElement('div');
      d.className = 'ab';
      d.innerHTML = `<div class="k">${a.k}</div><div class="n">${a.n}</div><div class="cd"></div>`;
      this.abilities.appendChild(d);
      this.abEls[a.id] = { el: d, cd: d.querySelector('.cd'), n: d.querySelector('.n') };
      if (a.id === 'lightning') { d.style.pointerEvents = 'auto'; d.style.cursor = 'pointer'; d.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.tapped = a.id; }); } // tap it on the iPad
    }
  }

  alert(text, dur = 3, blink = false) {
    this.alertEl.textContent = text;
    this.alertEl.classList.toggle('blink', blink);
    this.alertT = dur;
  }

  hint(text) { this.hintEl.textContent = text || ''; }

  hurt(amount) { this.vigA = Math.min(1, this.vigA + amount); }

  damageNumber(pos, text, weak, camera) {
    let el = this.dmgPool.pop();
    if (!el) { el = document.createElement('div'); this.dmgnums.appendChild(el); }
    el.className = 'dmg' + (weak ? ' weak' : '');
    el.textContent = text;
    el.style.display = 'block';
    this.nums.push({ el, pos: pos.clone(), t: 0, jx: (Math.random() - 0.5) * 30 });
    if (this.nums.length > 30) { const n = this.nums.shift(); n.el.style.display = 'none'; this.dmgPool.push(n.el); }
  }

  update(dt, g) {
    const m = g.mech;
    const W = window.innerWidth, H = window.innerHeight;
    if (m) {
      this.hp.style.width = `${(m.hp / m.maxHp) * 100}%`;
      this.energy.style.width = `${m.energy}%`;
    }
    const pilotOut = g.pilot && !g.pilot.dead;
    // Ring Moon: no mech yet (Patrick: "it shows the mech before you get it"), so no armor bars and no Board button
    const noMech = !!(m && m.wrecked) || !!(g.mode === 'campaign' && g.mission && (g.mission.ringmoon || g.mission.p4547) && !g.mission.needsMech && !(m && m.piloted));
    if (this._noMech !== noMech) {
      this._noMech = noMech;
      $('hud-name').textContent = noMech ? 'ON FOOT' : g.cfg.name;
      for (const id of ['hud-hp', 'hud-energy']) $(id).parentElement.parentElement.style.display = noMech ? 'none' : '';
      if (this.abEls.eject) this.abEls.eject.el.style.display = noMech ? 'none' : '';
    }
    this.pilotRow.classList.toggle('hidden', !pilotOut);
    if (pilotOut) this.pilot.style.width = `${(g.pilot.hp / g.pilot.maxHp) * 100}%`;
    this.plant.style.width = `${g.city.plantIntegrity() * 100}%`;
    this.plant.parentElement.parentElement.style.display = g.city.noPlant ? 'none' : '';
    this.wave.textContent = g.waveLabel();
    this.alertT -= dt;
    if (this.alertT <= 0 && this.alertEl.textContent) { this.alertEl.textContent = ''; this.alertEl.classList.remove('blink'); }
    this.vigA = Math.max(0, this.vigA - dt * 1.5);
    this.vig.style.opacity = this.vigA.toFixed(2);
    if (g.camps) {
      const c = g.camps, up = c.bunkers.filter((k) => k.b.alive).length;
      this.score.innerHTML = `Survivors saved <b>${c.saved}</b>${c.aboard ? ` &nbsp;(aboard <b>${c.aboard}</b>)` : ''}<br>Scrap <b>${c.inv.scrap}</b> &nbsp;Energy <b>${c.inv.energy}</b> &nbsp;Food <b>${c.inv.food}</b><br>Bunkers <b>${up}/${c.bunkers.length}</b> &nbsp;Enemies beaten <b>${g.stats.kills}</b>`;
    } else this.score.innerHTML = `Kaiju defeated <b>${g.stats.kills}</b><br>Buildings smashed <b>${g.city.destroyed}</b>`;

    // abilities
    const setAb = (id, frac, ready, label) => {
      const a = this.abEls[id]; if (!a) return;
      a.cd.style.height = `${Math.max(0, Math.min(1, frac)) * 100}%`;
      a.el.classList.toggle('ready', ready);
      if (label) a.n.textContent = label;
    };
    if (m) {
      for (const k of ['L', 'R']) {
        const arm = m.arms[k];
        setAb(k, arm.cd / arm.w.cooldown, arm.cd <= 0 && m.piloted);
      }
    }
    for (const id of ['drones', 'apache', 'gunship', 'jets', 'missiles', 'lightning']) {
      const cd = g.cooldowns[id] || 0;
      setAb(id, cd / (id === 'lightning' ? g.lightningCooldown() : BACKUP[id].cooldown), cd <= 0);
    }
    setAb('eject', 0, true, pilotOut ? 'Board' : 'Eject');
    if (g.camps) {
      const c = g.camps;
      setAb('repair', 0, c.inv.scrap > 0 && c.inv.energy > 0 && !!m && m.hp < m.maxHp - 1);
      setAb('rescue', Math.max(0, c.truckCd) / 25, c.truckCd <= 0);
    }

    // target kaiju bar: nearest revealed living kaiju
    let tk = null, td = Infinity;
    const ref = pilotOut ? g.pilot.pos : (m ? m.pos : null);
    if (ref) for (const k of g.kaijus) {
      if (k.dead || k.emerging || k.cloaked || k.friendly) continue;
      const d = k.pos.distanceTo(ref);
      if (d < td && d < 900) { td = d; tk = k; }
    }
    this.kaiju.classList.toggle('hidden', !tk);
    if (tk) {
      this.kName.textContent = tk.isTripod ? `${tk.name.toUpperCase()}  ·  ${tk.spec.name.toUpperCase()}` : `${tk.name.toUpperCase()}  ·  CATEGORY ${tk.cat}`;
      this.kHp.style.width = `${(tk.hp / tk.maxHp) * 100}%`;
    }

    // crosshair color
    this.cross.className = g.aimInfo ? (g.aimInfo.weak ? 'on-weak' : 'on-target') : '';

    // weak spot markers
    let mi = 0;
    for (const k of g.kaijus) {
      if (k.dead || k.emerging || !k.revealed || k.cloaked || k.friendly) continue; // no weak-spot marker on a cloaked Ghost Pod
      for (const h of k.hitCache) {
        if (!h.weak) continue;
        _p.copy(h.p).project(g.camera);
        if (_p.z > 1) continue;
        let x = (_p.x * 0.5 + 0.5) * W, y = (-_p.y * 0.5 + 0.5) * H;
        const off = x < 0 || x > W || y < 0 || y > H;
        if (off && h.p.distanceTo(g.camera.position) > 900) continue;
        x = Math.max(40, Math.min(W - 40, x)); y = Math.max(60, Math.min(H - 60, y));
        let el = this.markerPool[mi];
        if (!el) {
          el = document.createElement('div');
          el.className = 'marker';
          el.innerHTML = '<div class="dia"></div><div class="t"></div>';
          this.markers.appendChild(el);
          this.markerPool.push(el);
        }
        el.style.display = 'block';
        el.classList.toggle('edge', off);
        el.style.left = `${x}px`; el.style.top = `${y}px`;
        el.querySelector('.t').textContent = `WEAK SPOT · ${h.name}`;
        mi++;
      }
    }
    for (let i = mi; i < this.markerPool.length; i++) this.markerPool[i].style.display = 'none';

    // damage numbers
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      n.t += dt;
      if (n.t > 0.9) { n.el.style.display = 'none'; this.dmgPool.push(n.el); this.nums.splice(i, 1); continue; }
      _p.copy(n.pos).project(g.camera);
      if (_p.z > 1) { n.el.style.display = 'none'; continue; }
      n.el.style.display = 'block';
      n.el.style.left = `${(_p.x * 0.5 + 0.5) * W + n.jx}px`;
      n.el.style.top = `${(-_p.y * 0.5 + 0.5) * H - n.t * 70}px`;
      n.el.style.opacity = String(1 - n.t / 0.9);
    }

    this.drawRadar(g);
  }

  drawRadar(g) {
    const c = this.rc, S = 200, R = 96, range = 1000;
    const center = g.pilot && !g.pilot.dead ? g.pilot.pos : g.mech ? g.mech.pos : new THREE.Vector3();
    const yaw = g.view.yaw;
    c.clearRect(0, 0, S, S);
    c.save();
    c.translate(S / 2, S / 2);
    c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
    // rings
    c.strokeStyle = 'rgba(56,216,255,0.18)'; c.lineWidth = 1;
    for (const r of [R / 3, (2 * R) / 3, R]) { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); }
    c.beginPath(); c.moveTo(-R, 0); c.lineTo(R, 0); c.moveTo(0, -R); c.lineTo(0, R); c.stroke();
    // sweep
    const sw = (g.time * 1.5) % (Math.PI * 2);
    const grd = c.createConicGradient ? c.createConicGradient(sw, 0, 0) : null;
    if (grd) {
      grd.addColorStop(0, 'rgba(56,216,255,0.25)'); grd.addColorStop(0.08, 'rgba(56,216,255,0)'); grd.addColorStop(1, 'rgba(56,216,255,0)');
      c.fillStyle = grd; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fill();
    }
    // world -> radar: rotate so camera forward is up
    const toR = (x, z) => {
      const dx = x - center.x, dz = z - center.z;
      // forward (sin yaw, cos yaw) maps to up (0,-1)
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      const f = dx * fx + dz * fz;
      const r = dx * -fz + dz * fx;
      return [(r / range) * R, (-f / range) * R];
    };
    // bay
    {
      const [x1, y1] = toR(-3000, g.city.waterEdge), [x2, y2] = toR(3000, g.city.waterEdge);
      c.strokeStyle = 'rgba(80,160,255,0.5)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
    // plant
    c.textAlign = 'center';
    if (!g.city.noPlant) {
      const pc = g.city.plantCenter;
      const [px, py] = toR(pc.x, pc.z);
      c.fillStyle = '#ffd23a'; c.fillRect(px - 6, py - 6, 12, 12);
      c.fillStyle = '#000'; c.font = 'bold 9px sans-serif'; c.fillText('P', px, py + 3);
    }
    // survivor camps (green tents) and bunkers (B)
    if (g.camps) {
      const pin = (x, z) => { let [a, b] = toR(x, z); const d = Math.hypot(a, b); if (d > R - 8) { a *= (R - 8) / d; b *= (R - 8) / d; } return [a, b]; };
      for (const cp of g.camps.camps) {
        if (cp.crushed) continue;
        const [x, y] = pin(cp.x, cp.z);
        c.fillStyle = cp.stocked ? '#7dff5a' : '#4d8a3e';
        c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 5, y + 4); c.lineTo(x - 5, y + 4); c.closePath(); c.fill();
        if (cp.people.length) { c.fillStyle = '#fff'; c.fillRect(x - 1, y - 1, 2, 3); }
      }
      for (const k of g.camps.bunkers) {
        if (!k.b.alive) continue;
        const [x, y] = pin(k.x, k.z);
        c.fillStyle = '#38d8ff'; c.fillRect(x - 5, y - 5, 10, 10);
        c.fillStyle = '#000'; c.font = 'bold 9px sans-serif'; c.fillText('B', x, y + 3);
      }
    }
    // places on the huge map, pinned to the rim when they are far away
    if (g.city.places) {
      c.font = 'bold 9px Orbitron, sans-serif';
      for (const key in g.city.places) {
        const pl = g.city.places[key];
        let [x, y] = toR(pl.x, pl.z);
        const d = Math.hypot(x, y);
        if (d > R - 12) { x *= (R - 12) / d; y *= (R - 12) / d; }
        c.fillStyle = 'rgba(255,225,140,0.9)';
        c.fillText(pl.name.replace('THE ', '').split(' ').pop().slice(0, 6), x, y + 3);
      }
    }
    // warnings: fuzzy zones
    for (const w of g.warnings) {
      let [wx, wy] = toR(w.zone.x, w.zone.z);
      { const d = Math.hypot(wx, wy); if (d > R - 10) { wx *= (R - 10) / d; wy *= (R - 10) / d; } } // far ones sit on the rim
      const pr = (w.radius / range) * R;
      const a = 0.25 + Math.sin(g.time * 8) * 0.15;
      c.fillStyle = w.tripod ? `rgba(190,215,255,${a})` : `rgba(255,59,59,${a})`;
      c.beginPath(); c.arc(wx, wy, pr, 0, Math.PI * 2); c.fill();
      c.fillStyle = w.tripod ? '#e6f0ff' : '#ff3b3b'; c.font = 'bold 14px sans-serif'; c.fillText(w.tripod ? '\u26A1' : '?', wx, wy + 5);
    }
    // aircraft
    c.fillStyle = '#5aff8a';
    for (const u of g.military.units) { const [x, y] = toR(u.pos.x, u.pos.z); c.fillRect(x - 2, y - 2, 4, 4); }
    // kaiju
    for (const k of g.kaijus) {
      if (k.dead || k.cloaked) continue; // a cloaked Ghost Pod is not on the radar
      let [x, y] = toR(k.pos.x, k.pos.z);
      let r = 4 + k.cat;
      { const d = Math.hypot(x, y); if (d > R - 6) { x *= (R - 6) / d; y *= (R - 6) / d; r *= 0.7; } } // far away: pinned to the rim, pointing the way
      c.fillStyle = k.friendly ? '#5aff8a' : k.isTripod ? '#c77dff' : (k.emerging ? '#ff8a3a' : '#ff3b3b'); // friends are green
      c.shadowColor = c.fillStyle; c.shadowBlur = 8;
      c.beginPath();
      if (k.isTripod) { c.moveTo(x, y - r - 2); c.lineTo(x + r + 1, y + r); c.lineTo(x - r - 1, y + r); c.closePath(); } // tripods are triangles
      else c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      c.shadowBlur = 0;
    }
    // scout Jaegers: small arrows in their own color
    if (g.scouts) for (const s of g.scouts.list) {
      if (s.dead) continue;
      let [x, y] = toR(s.pos.x, s.pos.z);
      const d = Math.hypot(x, y); if (d > R - 6) { x *= (R - 6) / d; y *= (R - 6) / d; }
      c.fillStyle = s.glow; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 4, y + 4); c.lineTo(x - 4, y + 4); c.closePath(); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke();
    }
    // mech (when pilot is outside)
    if (g.pilot && !g.pilot.dead && g.mech) {
      const [x, y] = toR(g.mech.pos.x, g.mech.pos.z);
      c.fillStyle = '#38d8ff'; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
    // player arrow
    c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(S / 2, S / 2 - 8); c.lineTo(S / 2 + 6, S / 2 + 6); c.lineTo(S / 2, S / 2 + 2); c.lineTo(S / 2 - 6, S / 2 + 6); c.closePath(); c.fill();
    c.fillStyle = 'rgba(56,216,255,0.8)'; c.font = 'bold 10px Orbitron, sans-serif'; c.textAlign = 'center';
    c.fillText('RADAR', S / 2, S - 10);
  }

  clearTransient() {
    for (const n of this.nums) { n.el.style.display = 'none'; this.dmgPool.push(n.el); }
    this.nums.length = 0;
    for (const m of this.markerPool) m.style.display = 'none';
    this.alertEl.textContent = '';
    this.hint('');
  }
}
