// The Chapter 2 campaign (docs/chapter-2-design.md). Patrick asked for "a campaign with
// a bunch of missions" and left the list to Claude, so these are built from his pieces:
// tripods, hiding, camps, survivors, bunkers, the Harvester, the crater and the Uber Pod.
// Mission 8, the Emperor Pod, is Patrick's own idea (added 2026-11-27).
//
// Each mission:
//   title, brief     shown in the hangar and read by the navigator
//   start(g, s)      runs a few seconds after touchdown (s is this mission's scratch state)
//   tick(g, s, dt)   optional, runs every frame
//   goal(g, s)       the short line shown at the top of the screen
//   done(g, s)       true when you have won
//   failed(g, s)     a reason string if you have lost, else null
//   win              what the navigator says when you win

import { CoreReactor } from './entities/ship.js';
import { TRIPODS } from './config.js';

const s0 = { Reactor: CoreReactor };
import * as THREE from 'three';
import { audio } from './audio.js';
import { Kaiju } from './entities/kaiju.js';
import { OutcastMech } from './entities/outcastMech.js';
import { SkullStalker } from './entities/skullStalker.js';
import { SwordMonster } from './entities/swordMonster.js';
import { Pilot } from './entities/pilot.js';
import { MOON_SHOT, HUNGRY, GALAXY, KREE_LIN, BLACK_HOLE, NEW_PLANET, BREAKOUT, EXPLORE, RING_MOON, PLANET_4547B, OUTCAST, KNIFE_HEAD, GIPSY_ORION, LIVE_EVENT, INFINITE_WALL, HARDIN, PELICAN, PRACTICE, ENERGY_SWORD, FINAL, CHAPTER9, KAIJU_MECH, CRYO, NEW_GALAXY, SKULL_STALKERS, STALKER_QUEEN, PART3, GALAXY_186, SWORD_MONSTERS, SURVIVORS, SATELLITE, LIFE_PORTAL } from './patrick.js';
const STORE = 'kbs.campaign.v1';
export function campaignProgress() {
  try {
    // Part 2 was added after Patrick had already finished mission 8: open mission 9 for anyone who had reached the old end
    if (!localStorage.getItem('kbs.campaign.part2')) {
      localStorage.setItem('kbs.campaign.part2', '1');
      if ((parseInt(localStorage.getItem(STORE) || '0', 10) || 0) >= 7) localStorage.setItem(STORE, '8');
    }
    // BUG FIX (2026-12-05, Patrick: "can't see the new missions"): winning the LAST mission used to save "you are on the last
    // mission" instead of "you beat it", so when new missions were added, the next one stayed locked. Winning mission 91 leaves
    // the dragon-head trophy behind, so anyone who has it has beaten 91: open mission 92 for them.
    const have = parseInt(localStorage.getItem(STORE) || '0', 10) || 0;
    if (localStorage.getItem('kbs.trophy.dragonHead') && have < 91) localStorage.setItem(STORE, '91');
    // Patrick (2026-12-06): "I don't want to start from the start." A link like ?mission=206 opens every mission up to 206.
    // It only ever moves your progress forward, never back.
    const want = parseInt(new URLSearchParams(location.search).get('mission') || '0', 10) || 0;
    if (want > 0 && want - 1 > (parseInt(localStorage.getItem(STORE) || '0', 10) || 0)) localStorage.setItem(STORE, String(want - 1));
  } catch (e) { /* storage blocked */ }
  try { return Math.max(0, Math.min(MISSIONS.length - 1, parseInt(localStorage.getItem(STORE) || '0', 10) || 0)); } catch (e) { return 0; }
}
// PART 4 (Patrick, 2026-12-06): "Still missions, just you don't need to follow them, and the goal is to get off the ring."
// Once you reach Part 4, every Part 4 mission is open, in any order.
// "Making the mech is far from the first mission": the last missions need your new mech, so they open once it is built.
export function missionOpen(i) {
  const open = campaignProgress();
  if (i <= open) return true;
  const first = MISSIONS.findIndex((m) => m.part === 21), m = MISSIONS[i];
  if (!m || m.part !== 21 || first < 0 || open < first) return false;
  if (m.needsMech) { try { return !!localStorage.getItem('kbs.p4.mech'); } catch (e) { return false; } }
  return true;
}
// Patrick, 2026-12-06: "I want it to be a surprise." Part 4 missions you have not played yet show as ??? in the
// list. You can still pick any of them; you find out what it is when you pick it.
const PLAYED = 'kbs.p4.played';
export function missionPlayed(i) { try { return (JSON.parse(localStorage.getItem(PLAYED) || '[]')).includes(i); } catch (e) { return false; } }
export function markPlayed(i) { try { const l = JSON.parse(localStorage.getItem(PLAYED) || '[]'); if (!l.includes(i)) { l.push(i); localStorage.setItem(PLAYED, JSON.stringify(l)); } } catch (e) { /* storage blocked */ } }
export function missionSurprise(i) { const m = MISSIONS[i]; return !!m && m.part === 21 && i > campaignProgress() && !missionPlayed(i); }
// the saved number can be one past the last mission, so when new missions are added the next one is already open
export function unlockMission(i) {
  try { if (i > campaignProgress()) localStorage.setItem(STORE, String(Math.min(MISSIONS.length, i))); } catch (e) { /* storage blocked */ }
}

const living = (g, pred = () => true) => g.kaijus.filter((k) => !k.dead && !k.friendly && pred(k)); // friends do not count as enemies
const noneComing = (g) => !g.warnings.length && !living(g).length;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const beaten = (g, type) => g.stats.byType[type] || 0;                     // how many of this tripod type are destroyed
const around = (g, type) => living(g, (k) => k.type === type).length + g.warnings.filter((w) => w.type === type).length;

// Adds a boss fight to the end of a mission: when the mission's own goal is done, the boss version
// of that pod rises, and the mission is won when the boss and everything it made are destroyed.
function withBoss(m, boss, bossName) {
  return {
    ...m,
    brief: `${m.brief} Then its Boss Pod shows up!`,
    start(g, s) { s.bossSent = false; m.start(g, s); },
    tick(g, s, dt) {
      if (m.tick && !s.bossSent) m.tick(g, s, dt);
      if (!s.bossSent && m.done(g, s)) {
        s.bossSent = true;
        g.hud.alert('A BOSS POD IS COMING!', 5, true);
        g.queueTripod(boss, true);
      }
    },
    goal: (g, s) => (s.bossSent ? (beaten(g, boss) ? 'Destroy everything that came out of it' : `Destroy the Boss Pod: ${bossName}`) : m.goal(g, s)),
    done: (g, s) => s.bossSent && beaten(g, boss) >= 1 && noneComing(g),
  };
}


// ---- Chapter 7's mission kinds. Each one returns a whole mission, so 15 missions do not need 15 copies of the same code.
import { ANTI_RING } from './patrick.js';
import { ALIVE, WAR, SCOUT_TRIPODS, UNKHON_EGG, INFINITY, INFINITY_WAR, MECHA_STARZILLA } from './patrick.js';
import { BEAM_CLASH, CORE_BASE, PANDER, THE_SEVEN, EMPIRE, STARZILLA as STARZILLA_P } from './patrick.js';
function HUN(allies = ['tank', 'gatling'], scouts = 3) {
  return { startAt: (g) => { const c = g.city.places.base; return { x: c.x + 60, z: c.z + 170 }; }, part: 17, pandora: true, hundun: true, truce: true, scouts, walkers: 1, allies, allyFrames: ['titan', 'ranger', 'titan', 'scout'].slice(0, scouts) };
}
const killed = (g, s) => (g.stats.stars || 0) - (s.b0 || 0);
function clearVoid(g) { for (const k of g.kaijus) if (k.star && !k.dead && !k.emerging) k.takeDamage(1e7, k.pos.clone(), null); }
// what every Hundun mission sets up: the town, Kree-Lin friends, the ring (how much of it), the lab
function hCommon(g, s, o) {
  const c = g.city.places.base;
  if (o.town !== false) g.buildSpaceBase(c.x, c.z);
  if (o.friends) { const n = Math.max(1, Math.min(4, Math.round(+BLACK_HOLE.kreeFriends) || 2)); for (let i = 0; i < n; i++) g.spawnKreeFriend(); }
  if (o.ring != null) g.buildRing(o.ring);
  if (o.lab) g.buildLab();
  s.b0 = g.stats.stars || 0; s.w = 8; s.sent = 0; s.rock = 9; s.at = null;
}
// enemies arrive one after another: wild beasts before the black hole shows up, Void Kaiju after
function hWave(g, s, dt, o = {}) {
  if (g.blackHole) g.blackHolePull();
  if (o.rocks) {
    if (s.at) { s.at.t -= dt; if (Math.random() < 0.6) g.fx.ring({ x: s.at.x, y: g.city.groundAt(s.at.x, s.at.z) + 1.5, z: s.at.z }, 38, 42, 0.25, '#ffd28a', 0.85); if (s.at.t <= 0) { g.moonStrike(s.at.x, s.at.z); s.at = null; } }
    else { s.rock -= dt; if (s.rock <= 0) { s.rock = 9; s.at = { x: g.mech.pos.x, z: g.mech.pos.z, t: 2 }; g.hud.alert('SPACE ROCK COMING! MOVE!', 2.5, true); } }
  }
  s.w -= dt;
  if (s.w > 0 || living(g).length >= (o.alive || 1) || (o.total && s.sent >= o.total)) return;
  s.w = o.every || 9; s.sent++;
  const cat = o.cat ? o.cat(s.sent) : 3;
  if (o.kind === 'wild') g.spawnSandWorm(cat); else g.spawnVoidKaiju(cat);
}
function hHunt(o) {
  return { title: o.title, ...HUN(o.allies), hole: o.hole, brief: o.brief, win: o.win,
    start(g, s) { hCommon(g, s, o); },
    tick(g, s, dt) { hWave(g, s, dt, { total: o.n, kind: o.kind, alive: o.alive, cat: o.cat, rocks: o.rocks }); },
    goal: (g, s) => `${o.goalText} (${Math.min(o.n, killed(g, s))}/${o.n})`,
    done: (g, s) => s.sent >= o.n && killed(g, s) >= o.n && noneComing(g),
    failed: () => null };
}
// the ring gets built from `from` to `to` (0 to 1) while you protect the builders
function hRing(o) {
  return { title: o.title, ...HUN(o.allies), hole: o.hole, brief: o.brief, win: o.win,
    start(g, s) { hCommon(g, s, { friends: true, ring: o.from }); s.p = o.from; s.fin = false; },
    tick(g, s, dt) {
      if (s.fin) return;
      hWave(g, s, dt, { kind: o.kind, alive: o.alive });
      s.p = Math.min(o.to, s.p + dt * (o.to - o.from) / o.secs); g.buildRing(s.p);
      if (s.p >= o.to) { s.fin = true; clearVoid(g); g.hud.alert(o.to >= 1 ? 'THE RING IS COMPLETE!' : 'THIS PIECE OF THE RING IS DONE!', 5, true); audio.play('uiBig'); }
    },
    goal: (g, s) => (s.fin ? 'Finished!' : `Protect the builders: the ring is ${Math.floor((s.p || 0) * 100)}% built`),
    done: (g, s) => s.fin && noneComing(g),
    failed: () => null };
}
// walk to lights; something happens at each one
function hWalk(o) {
  return { title: o.title, ...HUN(o.allies), hole: o.hole, brief: o.brief, win: o.win,
    start(g, s) { hCommon(g, s, o); s.sites = o.sites(g).map((site) => ({ site, beacon: g.addBeacon(site[0], site[1], o.color), done: false })); s.found = 0; s.after = false; },
    tick(g, s, dt) {
      if (g.blackHole) g.blackHolePull();
      const who = g.pilot && !g.pilot.dead ? g.pilot.pos : g.mech.pos;
      for (const st of s.sites) if (!st.done && Math.hypot(who.x - st.site[0], who.z - st.site[1]) < 70) {
        st.done = true; s.found++; g.scene.remove(st.beacon); audio.play('uiBig');
        g.fx.ring({ x: st.site[0], y: g.city.groundAt(st.site[0], st.site[1]) + 2, z: st.site[1] }, 6, 110, 1, '#fff2a8', 0.9);
        o.arrive(g, s, st.site);
        if (o.each && s.found < s.sites.length) { s.sent++; if (o.enemy === 'wild') g.spawnSandWorm(3); else g.spawnVoidKaiju(3); }
      }
      if (s.found >= s.sites.length && !s.after) { s.after = true; if (o.after) o.after(g, s); if (o.tail) { s.sent++; if (o.enemy === 'wild') g.spawnSandWorm(3); else g.spawnVoidKaiju(3); } }
    },
    goal: (g, s) => (s.found < (s.sites ? s.sites.length : 3) ? `${o.goalText} (${s.found || 0}/${s.sites ? s.sites.length : 3})` : 'Beat what is left'),
    done: (g, s) => s.after && noneComing(g),
    failed: () => null };
}
// lab (pink light) to ring (blue light), n times
function hCarry(o) {
  return { title: o.title, ...HUN(o.allies), hole: o.hole, brief: o.brief, win: o.win,
    start(g, s) { hCommon(g, s, { friends: true, ring: o.ring, lab: true }); s.cans = 0; s.has = false; s.beacon = g.addBeacon(g.labAt.x, g.labAt.z, '#ff5af0'); g.ringCharge(0); },
    tick(g, s, dt) {
      hWave(g, s, dt, { alive: o.alive, every: 14 });
      if (s.cans >= o.n) return;
      const who = g.pilot && !g.pilot.dead ? g.pilot.pos : g.mech.pos, to = s.has ? g.ring : g.labAt;
      if (Math.hypot(who.x - to.x, who.z - to.z) < 80) {
        g.scene.remove(s.beacon); audio.play('uiBig');
        if (!s.has) { s.has = true; s.beacon = g.addBeacon(g.ring.x, g.ring.z, '#38a8ff'); g.hud.alert('ANTIMATTER PICKED UP! CARRY IT TO THE RING', 4, true); }
        else { s.has = false; s.cans++; g.hud.alert(`ANTIMATTER LOADED (${s.cans}/${o.n})`, 4); g.fx.ring({ x: g.ring.x, y: g.ring.y, z: g.ring.z }, 10, 170, 1, ANTI_RING.beamColor || '#ff5af0', 0.9); if (s.cans < o.n) s.beacon = g.addBeacon(g.labAt.x, g.labAt.z, '#ff5af0'); else clearVoid(g); }
      }
    },
    goal: (g, s) => (s.cans >= o.n ? 'All loaded!' : s.has ? `Carry the antimatter to the ring: blue light (${s.cans}/${o.n} loaded)` : `Pick up antimatter at the lab: pink light (${s.cans}/${o.n} loaded)`),
    done: (g, s) => s.cans >= o.n && noneComing(g),
    failed: () => null };
}
// protect something while a number climbs to 100%: the lab making antimatter, or (charge: true) the ring charging
function hPercent(o) {
  const secs = () => (o.charge ? Math.max(20, Math.min(180, +ANTI_RING.chargeSeconds || 60)) : o.secs);
  return { title: o.title, ...HUN(o.allies), hole: o.hole, brief: o.brief, win: o.win,
    start(g, s) { hCommon(g, s, { friends: true, ring: o.ring, lab: o.lab }); s.p = 0; s.fin = false; },
    tick(g, s, dt) {
      if (s.fin) return;
      hWave(g, s, dt, { alive: o.alive });
      s.p = Math.min(1, s.p + dt / secs());
      if (o.charge) g.ringCharge(s.p);
      if (s.p >= 1) { s.fin = true; clearVoid(g); audio.play('uiBig'); g.hud.alert(o.charge ? 'THE RING IS FULLY CHARGED!' : 'THE ANTIMATTER IS READY!', 5, true); }
    },
    goal: (g, s) => (s.fin ? 'Finished!' : `${o.goalText} (${Math.floor((s.p || 0) * 100)}%)`),
    done: (g, s) => s.fin && noneComing(g),
    failed: () => null };
}

// ---- Chapter 8's mission kinds: REALITY'S CALLING, Part 1 (Patrick, 2026-12-05). Hundun is still the map. Unkhon is
// in the sky, and so is the new Earth. Patrick's numbers for this chapter are REALITY in src/patrick.js.
import { REALITY } from './patrick.js';
const helpers = () => Math.max(1, Math.min(8, Math.round(+REALITY.helpers) || 4));
const smalls = () => Math.max(0, Math.min(8, Math.round(+REALITY.smallMechs) || 0));
// what every Part 1 mission sets up. called: how many reality mechs come along (0 before the call is answered).
function RC(o = {}) {
  const base = HUN(o.allies || ['uber', 'tank']);
  const n = o.called === false ? 0 : helpers();
  return { ...base, part: o.part || 18, unkhon: true, ships: o.ships || 0, scouts: n, scoutPower: 1, allyFrames: ['titan', 'ranger', 'scout'],
    reality: n ? { total: n, small: o.allSmall ? 99 : smalls() } : null };
}
function rCommon(g, s) { hCommon(g, s, { friends: true }); s.rock = 7; }
// Unkhon's monsters come one after another. fist: Unkhon's fist punches down where you are standing.
function rWave(g, s, dt, o = {}) {
  if (o.fist) {
    if (s.at) { s.at.t -= dt; if (Math.random() < 0.6) g.fx.ring({ x: s.at.x, y: g.city.groundAt(s.at.x, s.at.z) + 1.5, z: s.at.z }, 38, 42, 0.25, '#ff3a3a', 0.85); if (s.at.t <= 0) { g.moonStrike(s.at.x, s.at.z); s.at = null; } }
    else { s.rock -= dt; if (s.rock <= 0) { s.rock = 8; s.at = { x: g.mech.pos.x, z: g.mech.pos.z, t: 2.2 }; g.hud.alert("UNKHON'S FIST IS COMING DOWN! MOVE!", 2.5, true); } }
  }
  if (o.bolt) { // part 2: the dragon's lightning storm strikes where you stand (blue rings)
    if (s.bt) { s.bt.t -= dt; if (Math.random() < 0.6) g.fx.ring({ x: s.bt.x, y: g.city.groundAt(s.bt.x, s.bt.z) + 1.5, z: s.bt.z }, 36, 40, 0.25, '#8ad8ff', 0.85); if (s.bt.t <= 0) { g.dragonBolt(s.bt.x, s.bt.z); s.bt = null; } }
    else { s.bolt = (s.bolt == null ? 6 : s.bolt) - dt; if (s.bolt <= 0) { s.bolt = 7; s.bt = { x: g.mech.pos.x, z: g.mech.pos.z, t: 2 }; g.hud.alert('LIGHTNING! MOVE!', 2, true); } }
  }
  if (o.fire) g.shipsFire();
  s.w -= dt;
  if (s.w > 0 || living(g).length >= (o.alive || 1) || (o.total && s.sent >= o.total)) return;
  s.w = o.every || 9; s.sent++;
  g.spawnGulper(o.cat ? o.cat(s.sent) : 3);
}
function rHunt(o) {
  return { title: o.title, ...RC(o), brief: o.brief, win: o.win,
    start(g, s) { rCommon(g, s); },
    tick(g, s, dt) { rWave(g, s, dt, { total: o.n, alive: o.alive, cat: o.cat, fist: o.fist, bolt: o.bolt }); },
    goal: (g, s) => `${o.goalText} (${Math.min(o.n, killed(g, s))}/${o.n})`,
    done: (g, s) => s.sent >= o.n && killed(g, s) >= o.n && noneComing(g),
    failed: () => null };
}
// protect something while a number climbs to 100%. at(g): where the thing is. every frame: o.each(g, s, p)
function rPercent(o) {
  return { title: o.title, ...RC(o), brief: o.brief, win: o.win,
    start(g, s) { rCommon(g, s); s.p = 0; s.fin = false; const c = g.city.places.base; s.beacon = g.addBeacon(c.x + 120, c.z - 60, o.color || '#c07dff'); if (o.begin) o.begin(g, s); },
    tick(g, s, dt) {
      if (s.fin) return;
      rWave(g, s, dt, { alive: o.alive, fire: o.fire, fist: o.fist, bolt: o.bolt });
      s.p = Math.min(1, s.p + dt / o.secs);
      if (o.each) o.each(g, s, s.p);
      if (s.p >= 1) { s.fin = true; g.scene.remove(s.beacon); audio.play('uiBig'); g.hud.alert(o.doneText, 5, true); if (o.end) o.end(g, s); }
    },
    goal: (g, s) => (s.fin ? 'Beat what is left' : `${o.goalText} (${Math.floor((s.p || 0) * 100)}%)`),
    done: (g, s) => s.fin && noneComing(g),
    failed: () => null };
}
// walk to the lights. at each one: o.arrive(g, s), and a Gulper lands
function rWalk(o) {
  return { title: o.title, ...RC(o), brief: o.brief, win: o.win,
    start(g, s) { rCommon(g, s); const c = g.city.places.base; if (o.begin) o.begin(g, s); s.sites = o.sites.map(([dx, dz]) => ({ x: c.x + dx, z: c.z + dz, beacon: g.addBeacon(c.x + dx, c.z + dz, o.color), done: false })); s.found = 0; },
    tick(g, s, dt) {
      const who = g.pilot && !g.pilot.dead ? g.pilot.pos : g.mech.pos;
      for (const st of s.sites) if (!st.done && Math.hypot(who.x - st.x, who.z - st.z) < 70) {
        st.done = true; s.found++; g.scene.remove(st.beacon); audio.play('uiBig');
        g.fx.ring({ x: st.x, y: g.city.groundAt(st.x, st.z) + 2, z: st.z }, 6, 110, 1, '#fff2a8', 0.9);
        o.arrive(g, s); s.sent++; g.spawnGulper(3);
      }
      if (o.bolt) rWave(g, s, dt, { bolt: true, total: 0.5 });
    },
    goal: (g, s) => (s.found < s.sites.length ? `${o.goalText} (${s.found}/${s.sites.length})` : 'Beat what is left'),
    done: (g, s) => s.found >= s.sites.length && noneComing(g),
    failed: () => null };
}

export const MISSIONS = [
  {
    title: 'First Contact',
    brief: 'Lightning is hitting the same spot in the ruined city. Something is coming up. Find out what it is, and destroy it.',
    start(g) { g.queueTripod('attacker'); },
    goal: () => 'Destroy the tripod',
    done: (g) => g.stats.tripods >= 1,
    failed: () => null,
    win: 'You beat the first tripod! But there will be more. A lot more.',
  },
  {
    title: 'Supply Run',
    brief: 'Your Jaeger needs supplies. Find two survivor camps (green flags), get out with F, and collect their crates. Watch for tripods.',
    start(g, s) { s.next = 45; g.nav.say('m2', 'Camps are the green triangles on your radar. Walk your Jaeger there, press F to get out, and walk into the glowing crates.', 3, 0); },
    tick(g, s, dt) { s.next -= dt; if (s.next <= 0 && living(g).length < 1 && !g.warnings.length) { s.next = 70; g.queueTripod('attacker'); } },
    goal: (g) => `Collect supplies at 2 camps (${Math.min(2, g.camps.visits)}/2)`,
    done: (g) => g.camps.visits >= 2,
    failed: () => null,
    win: 'Supplies collected! Remember: R repairs your armor with scrap and energy.',
  },
  {
    title: 'Rescue',
    brief: 'Tripods are stepping on the camps. Save 6 survivors: stand your Jaeger next to a camp so they climb aboard, then carry them to a bunker. Or press 4 to call a rescue truck.',
    start(g, s) { s.next = 30; },
    tick(g, s, dt) { s.next -= dt; if (s.next <= 0 && living(g).length < 2 && !g.warnings.length) { s.next = 60; g.queueTripod('attacker'); } },
    goal: (g) => `Save 6 survivors (${Math.min(6, g.camps.saved)}/6)`,
    done: (g) => g.camps.saved >= 6,
    failed: (g) => (g.camps.saved + g.camps.aboard + g.camps.camps.reduce((n, c) => n + c.people.length, 0) + g.camps.runners.length + g.camps.trucks.reduce((n, t) => n + t.load, 0) < 6 ? 'There are not enough survivors left to save.' : null),
    win: 'Six people are safe underground because of you. That is what a Jaeger pilot is for.',
  },
  {
    title: 'The Harvester',
    brief: 'A new kind of tripod: the Harvester. It takes survivors and animals, and once it has them we cannot get them back. Destroy it before it takes 8 survivors. It fights by stomping, and it can grab you on foot, so stay in your Jaeger!',
    start(g, s) { g.queueTripod('harvester'); s.sent = true; },
    goal: (g) => `Destroy the Harvester (it has taken ${g.camps.harvested}/8)`,
    done: (g, s) => s.sent && !g.warnings.length && g.kaijus.some((k) => k.type === 'harvester' && k.dead) && !living(g, (k) => k.type === 'harvester').length,
    failed: (g) => (g.camps.harvested >= 8 ? 'The Harvester filled its cage with survivors.' : null),
    win: 'The Harvester is scrap! Everyone still in the camps is safe.',
  },
  {
    title: 'Hold the Bunker',
    brief: 'Kaiju have found the Hill Bunker, southeast of the giant hill. Get there and protect the hatch through three attacks. Only kaiju can break a bunker.',
    start(g, s) { s.bunker = g.camps.bunkers[0]; s.wave = 0; s.wait = 0; g.nav.say('m5', `Head for ${s.bunker.name}. It is a blue B on your radar, to the southeast. The attack starts when you get there.`, 3, 0); },
    tick(g, s, dt) {
      if (!s.bunker) return;
      const there = dist(g.mech.pos, s.bunker) < 320;
      if (s.wave === 0 && !there) return;
      if (s.wave > 0 && !noneComing(g)) return;
      s.wait -= dt;
      if (s.wait > 0 || s.wave >= 3) return;
      s.wave++;
      s.wait = 8;
      const waves = [[2], [2, 2], [3, 'T']];
      waves[s.wave - 1].forEach((c, i) => {
        if (c === 'T') { g.queueTripod('attacker'); return; }
        const a = Math.random() * 6.28;
        g.queueKaiju(c, { x: s.bunker.x + Math.cos(a) * (330 + i * 60), z: s.bunker.z + Math.sin(a) * (330 + i * 60), from: 'ground', sector: s.bunker.name.toUpperCase() });
      });
      g.hud.alert(`ATTACK ${s.wave} OF 3`, 3);
    },
    goal: (g, s) => (s.wave ? `Protect ${s.bunker.name}: attack ${s.wave}/3` : 'Go to the Hill Bunker (blue B, southeast)'),
    done: (g, s) => s.wave >= 3 && s.wait <= 0 && noneComing(g),
    failed: (g, s) => (s.bunker && !s.bunker.b.alive ? `The kaiju broke the hatch of ${s.bunker.name}.` : null),
    win: 'The bunker held! Everyone inside is cheering for you.',
  },
  {
    title: 'Monsters of the Crater',
    brief: 'Something lives in the crater with the wrecked tripod head, far to the southwest. Go there, wake it up, and beat everything that crawls out.',
    start(g, s) { s.stage = 0; g.fp.craterCd = 0; g.nav.say('m6', 'The crater is southwest. Look for CRATER on your radar and the green glow.', 3, 0); },
    tick(g, s, dt) {
      g.checkCrater(dt);
      if (s.stage === 0 && g.fp.craterCd > 0) { s.stage = 1; s.t = 18; }
      if (s.stage === 1) {
        s.t -= dt;
        if (s.t <= 0) {
          s.stage = 2;
          const c = g.city.places.crater;
          g.queueKaiju(4, { x: c.x, z: c.z - 60, from: 'ground', sector: c.name });
          g.nav.say('m6b', 'Something much bigger is coming out of the crater. That must be the mother!', 3, 0);
        }
      }
      g.fp.craterCd = Math.max(g.fp.craterCd, s.stage ? 9999 : 0); // it only wakes up once
    },
    goal: (g, s) => (s.stage ? 'Defeat everything from the crater' : 'Go to the crater (southwest)'),
    done: (g, s) => s.stage === 2 && noneComing(g),
    failed: () => null,
    win: 'The crater is quiet now. Nothing else is coming out of there.',
  },
  {
    title: 'The Uber Pod',
    brief: 'The war machine is here: the Uber Pod. Taller, with laser mini guns and big lasers, and it sees you from far away. Normal weapons only leave a red mark. You need an Energy Sword or a Laser Blaster.',
    start(g, s) { g.queueTripod('uber'); s.sent = true; s.next = 80; },
    tick(g, s, dt) { s.next -= dt; if (s.next <= 0 && living(g).length < 2 && !g.warnings.length) { s.next = 80; g.queueTripod('attacker'); } },
    goal: () => 'Destroy the Uber Pod (Energy Sword or Laser Blaster only)',
    done: (g, s) => s.sent && g.kaijus.some((k) => k.type === 'uber' && k.dead),
    failed: () => null,
    win: 'You destroyed the Uber Pod! But the lightning is not stopping. Something even bigger is coming.',
    needsSpecial: true,
  },
  {
    title: 'The Emperor Pod',
    brief: 'The leader of the invasion: the Emperor Pod. It is taller than every other tripod. It shoots like an Uber Pod, harvests like a Harvester, and stomps. Destroy it before it takes 10 survivors. Only an Energy Sword or a Laser Blaster can hurt it.',
    start(g, s) { g.queueTripod('emperor'); s.sent = true; },
    goal: (g) => `Destroy the Emperor Pod (it has taken ${g.camps.harvested}/10)`,
    done: (g, s) => s.sent && g.kaijus.some((k) => k.type === 'emperor' && k.dead),
    failed: (g) => (g.camps.harvested >= 10 ? 'The Emperor Pod filled its cage with survivors.' : null),
    win: 'You destroyed the Emperor Pod! But the scouts are reporting new kinds of tripods, and something they call Boss Pods.',
    needsSpecial: true, needsLaser: true,
  },
  // ------------------------------------------------------------------ PART 2: THE BOSS PODS
  // Patrick finished part 1 on 2026-11-27 and asked for new missions with five new tripods and boss
  // pods, starting with a mission where the other mechs destroy tripods until the boss pods come.
  {
    title: 'Scout Squadron',
    brief: 'Part 2! Four Scout Jaegers are fighting tripods in the ruined city. Help them destroy 4 tripods. But be ready: the scouts say a Boss Pod is on its way.',
    scouts: 4, scoutPower: 3,   // a veteran squadron, so you really see them win
    start(g, s) { s.sent = 0; s.boss = false; g.nav.say('m9', 'Your Scout Squadron is here: Comet, Falcon, Nova and Blaze. Watch them work, and help them out!', 3, 0); },
    tick(g, s) {
      if (!s.boss && s.sent < 4 && around(g, 'attacker') < 2 && g.ms.t > 7) { s.sent++; g.queueTripod('attacker', true); }
      if (!s.boss && beaten(g, 'attacker') >= 4) {
        s.boss = true;
        g.hud.alert('THE BOSS POD IS COMING!', 5, true);
        g.queueTripod('stormking', true);
      }
    },
    goal: (g, s) => (s.boss ? 'Destroy the Boss Pod: Storm King' : `Help the scouts destroy 4 tripods (${Math.min(4, beaten(g, 'attacker'))}/4)`),
    done: (g, s) => s.boss && beaten(g, 'stormking') >= 1,
    failed: () => null,
    win: 'The Storm King is down! Your squadron is cheering. But that was only the first Boss Pod.',
  },
  withBoss({
    title: 'Catch the Sprinters',
    brief: 'A new tripod: the Sprinter Pod. Small, fast and hard to catch. Three of them are racing around. Destroy all 3.',
    start(g, s) { s.sent = 0; },
    tick(g, s) { if (s.sent < 3 && around(g, 'sprinter') < 2) { s.sent++; g.queueTripod('sprinter', s.sent === 1); } },
    goal: (g) => `Destroy 3 Sprinter Pods (${Math.min(3, beaten(g, 'sprinter'))}/3)`,
    done: (g) => beaten(g, 'sprinter') >= 3,
    failed: () => null,
    win: 'All the Sprinters and the Boss Sprinter are caught! Nothing outruns you.',
  }, 'sprinterBoss', 'Boss Sprinter'),
  withBoss({
    title: 'Break the Shield',
    brief: 'A new tripod: the Shield Pod. A blue bubble soaks up your shots. Keep hitting until the bubble pops, then finish it before the bubble grows back. Destroy 2.',
    start(g, s) { s.sent = 1; g.queueTripod('shield', true); },
    tick(g, s) { if (s.sent < 2 && beaten(g, 'shield') >= 1 && around(g, 'shield') < 1) { s.sent++; g.queueTripod('shield'); } },
    goal: (g) => `Destroy 2 Shield Pods (${Math.min(2, beaten(g, 'shield'))}/2)`,
    done: (g) => beaten(g, 'shield') >= 2,
    failed: () => null,
    win: 'Every shield popped, even the giant one. Great shooting!',
  }, 'shieldBoss', 'Boss Shield'),
  withBoss({
    title: 'Fire From the Sky',
    brief: 'A new tripod: the Mortar Pod. It stays far away and lobs slow fire bombs in a high arc. Watch the sky, keep moving, and get in close. Destroy 2.',
    start(g, s) { g.queueTripod('mortar'); g.queueTripod('mortar'); },
    goal: (g) => `Destroy 2 Mortar Pods (${Math.min(2, beaten(g, 'mortar'))}/2)`,
    done: (g) => beaten(g, 'mortar') >= 2,
    failed: () => null,
    win: 'No more fire bombs! Even the Boss Mortar could not hit you.',
  }, 'mortarBoss', 'Boss Mortar'),
  withBoss({
    title: 'Ghost Hunt',
    brief: 'A new tripod: the Ghost Pod. It is almost invisible and it hides from your radar. Look for its scanner light moving on the ground. Find and destroy 2.',
    start(g, s) { g.queueTripod('ghost', true); g.queueTripod('ghost', true); },
    goal: (g) => `Find and destroy 2 Ghost Pods (${Math.min(2, beaten(g, 'ghost'))}/2)`,
    done: (g) => beaten(g, 'ghost') >= 2,
    failed: () => null,
    win: 'You found every ghost, even the Boss Ghost. They cannot hide from you.',
  }, 'ghostBoss', 'Boss Ghost'),
  withBoss({
    title: 'Double Trouble',
    brief: 'A new tripod: the Splitter Pod. When you destroy it, two Sprinter Pods climb out of the wreck! Destroy the Splitter and both Sprinters.',
    start(g, s) { g.queueTripod('splitter', true); },
    goal: (g) => (beaten(g, 'splitter') ? `Destroy the Sprinters that came out (${Math.min(2, beaten(g, 'sprinter'))}/2)` : 'Destroy the Splitter Pod'),
    done: (g) => beaten(g, 'splitter') >= 1 && beaten(g, 'sprinter') >= 2,
    failed: () => null,
    win: 'One Boss Pod turned into seven pods, and you beat every one of them!',
  }, 'splitterBoss', 'Boss Splitter'),
  {
    title: 'The Overlord',
    brief: 'The last and biggest Boss Pod: the Overlord. It has a shield, it stomps, it fires a big laser, and it calls Sprinter Pods to help. Your Scout Squadron is coming with you. Pop the shield and bring it down!',
    scouts: 3,
    start(g, s) { g.queueTripod('overlord', true); },
    goal: () => 'Destroy the Boss Pod: Overlord',
    done: (g) => beaten(g, 'overlord') >= 1,
    failed: () => null,
    win: 'THE OVERLORD IS DESTROYED! Every Boss Pod is beaten. Now the Earth Cannon is ready to fire at the enemy planet!',
    ending: 'planet',   // plays the ending scene: the laser, the planet, the fleet
  },
  // ------------------------------------------------------------------ PART 3: THE FLEET
  // Patrick, 2026-11-27: "All the tripods used to be asleep but now they are awake, so the ships are in
  // orbit and are entering the atmosphere and are sending more and more ships. But it took years for the
  // ships to get to Earth, so humans are now a type three race, so more weapons. Now all weapons are from
  // the future, so all weapons can hurt tripods." The missions themselves are Claude's calls.
  {
    title: 'Years Later',
    part: 3,
    brief: 'Part 3! The fleet took years to reach the Earth. In that time humans became a Type Three civilization and invented weapons from the future: every weapon can hurt every tripod now, and there are three new ones in the hangar. The ships are in orbit. The first ones are coming down. Each ship drops its tripods and flies away. Shoot it down before it finishes if you can, and destroy every tripod it drops.',
    start(g, s) { s.sent = 1; g.queueShip(['attacker', 'attacker']); },
    tick(g, s) { if (s.sent < 2 && g.stats.shipsGone >= 1) { s.sent++; g.queueShip(['flame', 'thunder']); } },
    goal: (g) => (g.stats.shipsGone >= 2 ? 'Destroy the tripods they dropped' : `Stop 2 alien ships and their tripods (ship ${Math.min(2, g.stats.shipsGone + 1)}/2)`),
    done: (g) => g.stats.shipsGone >= 2 && noneComing(g),
    failed: () => null,
    win: 'Two ships dealt with! But look up: the sky is full of them, and you can see what is left of their planet.',
  },
  {
    title: 'They Are All Awake',
    part: 3, scouts: 3, scoutPower: 2,
    brief: 'The tripods that were asleep underground have ALL woken up. No more lightning: six of them are already walking around the map, and five are new kinds from the fleet: Sniper, Repair, Flame, Thunder and Titan. Hunt them down with your Scout Squadron. Destroy all 6.',
    start(g, s) {
      const types = ['attacker', 'sniper', 'repair', 'flame', 'thunder', 'titan'];
      const B = g.city.bound - 200;
      types.forEach((type, i) => {
        const a = (i / types.length) * 6.28 + Math.random() * 0.6, d = 550 + Math.random() * 500;
        const x = Math.max(-B, Math.min(B, g.mech.pos.x + Math.cos(a) * d)), z = Math.max(g.city.waterEdge + 150, Math.min(B, g.mech.pos.z + Math.sin(a) * d));
        g.spawnAwake(type, x, z);
      });
      s.sent = true;
      g.hud.alert('6 TRIPODS ARE AWAKE', 4, true);
    },
    goal: (g) => `Hunt down the awake tripods (${Math.min(6, g.stats.tripods)}/6)`,
    done: (g, s) => s.sent && g.stats.tripods >= 6 && noneComing(g),
    failed: () => null,
    win: 'All six hunted down. Nothing is asleep any more, and nothing got past you.',
  },
  {
    title: 'More and More Ships',
    part: 3, scouts: 2,
    brief: 'They are sending more and more ships. First one, then two, then three at once. They drop their tripods and leave. Shoot down the ones you can, and destroy everything they drop.',
    start(g, s) { s.wave = 0; s.wait = 0; },
    tick(g, s, dt) {
      if (s.wave >= 3 || !noneComing(g)) return;
      s.wait -= dt;
      if (s.wait > 0) return;
      s.wave++; s.wait = 6;
      const cargo = [['attacker', 'flame'], ['sniper', 'repair'], ['thunder', 'sprinter']];
      for (let i = 0; i < s.wave; i++) g.queueShip(cargo[i]);
      g.hud.alert(`WAVE ${s.wave} OF 3: ${s.wave} SHIP${s.wave > 1 ? 'S' : ''}`, 4, true);
    },
    goal: (g, s) => `Wave ${Math.max(1, s.wave || 1)}/3: destroy everything the ships drop (${beaten(g, 'ship')} shot down)`,
    done: (g, s) => s.wave >= 3 && g.stats.shipsGone >= 6 && noneComing(g),
    failed: () => null,
    win: 'Three waves beaten! But something huge just moved in front of the moon.',
  },
  {
    title: 'The Mothership',
    part: 3, scouts: 3,   // normal-strength scouts, so the Mothership is yours to shoot down
    brief: 'The Mothership is coming down. It is the biggest ship in the fleet and it is full of tripods. This one does NOT leave. Aim for the glowing core underneath it. Bring it down, and destroy everything it drops!',
    start(g, s) { g.queueShip(['attacker', 'flame', 'repair', 'thunder', 'sniper', 'titan'], 'mothership'); s.sent = true; },
    goal: (g) => (beaten(g, 'mothership') ? 'Destroy everything it dropped' : 'Shoot down the Mothership'),
    done: (g, s) => s.sent && beaten(g, 'mothership') >= 1 && noneComing(g),
    failed: () => null,
    win: 'THE MOTHERSHIP IS DOWN! The fleet is pulling back. But the kaiju are watching us, and they do not look angry any more...',
  },
  // ------------------------------------------------------------------ PART 4: THE WAR
  // Patrick, 2026-11-27: "The people link with the kaiju to make friends and save their home. But ten new
  // tripods, and now it's a war, so more campaign, more tripods spawn faster. Humans made their own tripods,
  // looks very different. And one of the missions has us sneak into the tripods' base under the earth in its
  // core. Could you make, when they sneak in, a funny animation?" The missions are Claude's calls.
  {
    title: 'The Link',
    part: 4, friends: 1,
    brief: 'Part 4: THE WAR. The aliens are wrecking the kaiju\'s home too. So a pilot tried something new: linking minds with a kaiju. It worked! A kaiju with a blue halo is your friend now. Fight three waves of brand new tripods together.',
    start(g, s) { s.wave = 0; s.wait = 4; },
    tick(g, s, dt) {
      if (s.wave >= 3 || !noneComing(g)) return;
      s.wait -= dt;
      if (s.wait > 0) return;
      s.wave++; s.wait = 5;
      const cargo = [['tank', 'gatling'], ['blink', 'boom', 'boom'], ['magnet', 'leech']];
      g.queueShip(cargo[s.wave - 1]);
      g.hud.alert(`WAVE ${s.wave} OF 3`, 4, true);
      if (!g.kaijus.some((k) => k.friendly && !k.dead && !k.isTripod)) g.spawnFriend(); // a new friend links in if the last one fell
    },
    goal: (g, s) => `Fight beside your kaiju friend: wave ${Math.max(1, s.wave || 1)}/3`,
    done: (g, s) => s.wave >= 3 && g.stats.shipsGone >= 3 && noneComing(g),
    failed: () => null,
    win: 'You and your kaiju friend beat them all! More kaiju are linking with pilots every day.',
  },
  {
    title: 'Our Own Walkers',
    part: 4, walkers: 3,
    brief: 'Humans have built their own walkers! They look nothing like the alien ones: white and yellow, with a square cabin and blue lights. Three Guardian Walkers are with you. Together, destroy the Commander Pod and its army.',
    start(g, s) {
      const types = ['commander', 'shadow', 'acid', 'attacker', 'gatling'];
      const B = g.city.bound - 200;
      types.forEach((type, i) => {
        const a = g.view.yaw + (i - 2) * 0.5, d = 480 + Math.random() * 260;
        g.spawnAwake(type, Math.max(-B, Math.min(B, g.mech.pos.x + Math.sin(a) * d)), Math.max(g.city.waterEdge + 150, Math.min(B, g.mech.pos.z + Math.cos(a) * d)));
      });
      s.sent = true;
      g.hud.alert('THE COMMANDER AND ITS ARMY ARE AHEAD', 4, true);
    },
    goal: (g) => (beaten(g, 'commander') ? 'Destroy the rest of its army' : 'Destroy the Commander Pod and its army'),
    done: (g, s) => s.sent && beaten(g, 'commander') >= 1 && noneComing(g),
    failed: () => null,
    win: 'The Commander is scrap! Our walkers work. The factories are building hundreds more.',
  },
  {
    title: 'All-Out War',
    part: 4, friends: 1, walkers: 2, scouts: 2,
    brief: 'This is war. Tripods are coming faster than ever, and they are all different. You have a kaiju friend, two Guardian Walkers and two Scout Jaegers. Destroy 14 tripods!',
    start(g, s) { s.sent = 0; s.wait = 3; },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.sent >= 14 || s.wait > 0) return;
      if (living(g).length + g.warnings.length >= (g.lowPower ? 4 : 5)) return;
      s.wait = 6;
      const types = ['tank', 'gatling', 'blink', 'boom', 'magnet', 'leech', 'acid', 'shadow', 'attacker', 'sprinter', 'flame', 'thunder'];
      s.sent++;
      g.queueTripod(types[Math.floor(Math.random() * types.length)], Math.random() < 0.7);
    },
    goal: (g) => `Destroy 14 tripods (${Math.min(14, g.stats.tripods)}/14)`,
    done: (g, s) => s.sent >= 14 && g.stats.tripods >= 14 && noneComing(g),
    failed: () => null,
    win: 'Fourteen down! We are winning the war on the surface. Now we know where they are coming from: a base, deep under the Earth.',
  },
  {
    title: 'Into the Core',
    part: 4, core: true, cutscene: 'sneak',
    brief: 'The tripods have a base under the Earth, in its core. You are going to sneak in through the crater, wearing a tripod costume. (It is not a very good costume.) Get past the guards, destroy the Core Reactor, then run back out before the cave falls in!',
    startAt: (g) => { const c = g.city.places.crater; return { x: c.x + 330, z: c.z + 250 }; },
    start(g, s) {
      const c = g.city.places.crater;
      s.exit = { x: g.mech.pos.x, z: g.mech.pos.z };
      s.reactor = g.enterCore(c.x, c.z);
      g.fp.craterCd = 99999; // the crater monsters are not home
      for (const [type, a] of [['attacker', 0.6], ['gatling', 2.4], ['tank', 4.2]]) g.spawnAwake(type, c.x + Math.cos(a) * 190, c.z + Math.sin(a) * 190);
      g.nav.say('core', 'You are in! This is the tripods\' base. The glowing ball in the middle is the Core Reactor. Stay out of the guards\' lights for as long as you can, then destroy it!', 3, 0);
    },
    tick(g, s, dt) {
      if (!s.reactor || !s.reactor.dead) return;
      if (s.escape === undefined) {
        s.escape = 80;
        g.hud.alert('THE CORE IS COLLAPSING! RUN BACK TO THE TUNNEL', 6, true);
        g.nav.say('coreRun', 'The reactor is destroyed and the whole cave is coming down! Run back to where you came in. Go, go, go!', 3, 0);
      }
      s.escape -= dt;
      if (Math.random() < 0.25) g.shake(0.5);
      if (Math.random() < 0.3) { const a = Math.random() * 6.28, d = Math.random() * 500; g.fx.groundDust(g.mech.pos.clone().add({ x: Math.cos(a) * d, y: 4, z: Math.sin(a) * d }), 60, 20); }
    },
    goal: (g, s) => (s.escape === undefined ? 'Destroy the Core Reactor' : `RUN back to the tunnel! ${Math.max(0, Math.ceil(s.escape))} seconds  (${Math.round(dist(g.mech.pos, s.exit))} away)`),
    done: (g, s) => s.escape !== undefined && s.escape < 76 && dist(g.mech.pos, s.exit) < 90, // (a few seconds in, so the collapse always gets to start)
    failed: (g, s) => (s.escape !== undefined && s.escape <= 0 ? 'The core collapsed before you got out.' : null),
    win: 'You made it out! The base under the Earth is gone. No more tripods will ever wake up down there.',
  },
  {
    title: 'The Colossus',
    part: 4, friends: 1, walkers: 2, scouts: 2,
    brief: 'The aliens have one machine left: the Colossus Pod, the biggest walker ever built. Everyone is here for this one: your kaiju friend, the Guardian Walkers and the Scout Jaegers. Bring it down and save the home we all share!',
    start(g, s) { g.queueTripod('colossus', true); g.queueTripod('gatling', true); s.sent = true; s.next = 30; },
    tick(g, s, dt) { s.next -= dt; if (s.next <= 0 && beaten(g, 'colossus') < 1 && living(g).length < 3 && !g.warnings.length) { s.next = 30; g.queueTripod(['boom', 'blink', 'tank'][Math.floor(Math.random() * 3)], true); } },
    goal: (g) => (beaten(g, 'colossus') ? 'Destroy the last tripods' : 'Bring down the Colossus Pod'),
    done: (g, s) => s.sent && beaten(g, 'colossus') >= 1 && noneComing(g),
    failed: () => null,
    win: 'THE COLOSSUS HAS FALLEN! Humans and kaiju saved their home together, and you led the way, pilot! Wait... we are picking up a signal.',
    ending: 'message',   // plays the message from the aliens
  },
  // ------------------------------------------------------------------ PART 5: THE ALIEN PLANET
  // Patrick, 2026-11-27: "In part five the Venture Stars deliver hundreds of mechs like Titans, Rangers and
  // the walking Guardians, hundreds, and they are all on the planet. Then we plant a bomb and the planet
  // goes boom." The missions are Claude's calls.
  {
    title: 'The Venture Stars',
    part: 5, alien: true, cutscene: 'venture', scouts: 4, walkers: 2, allyFrames: ['titan', 'ranger', 'scout'], scoutPower: 2,
    brief: 'Part 5! Giant ships called Venture Stars have carried hundreds of mechs to the alien planet: Titans, Rangers and Guardian Walkers. The whole army is down. But the planet has a shield, and the bomb cannot come through it. Destroy the 3 Shield Generators!',
    startAt: (g) => { const c = g.city.places.forest; return { x: c.x + 250, z: c.z + 250 }; },
    start(g, s) {
      s.gens = [];
      const m = g.mech.pos, B = g.city.bound - 250;
      for (let i = 0; i < 3; i++) {
        const a = g.mech.yaw + (i - 1) * 0.9, d = 600 + i * 160;
        const x = Math.max(-B, Math.min(B, m.x + Math.sin(a) * d)), z = Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.cos(a) * d));
        const gen = new s0.Reactor(g, { x, z, generator: true });
        g.kaijus.push(gen); s.gens.push(gen);
        g.spawnAwake(['attacker', 'gatling', 'tank'][i], x + 90, z + 60);
      }
      g.hud.alert('DESTROY THE 3 SHIELD GENERATORS', 5, true);
      g.nav.say('p5', 'We are on their planet. Look at the green grid in the sky: that is the shield. The three Shield Generators are the green glowing balls ahead, with beams going up. Your army is right behind you!', 3, 0);
    },
    tick(g, s) {
      if (s.gens && !g.shieldDown && beaten(g, 'generator') >= 3) {
        g.shieldDown = true;
        g.hud.alert('THE SHIELD IS DOWN!', 5, true);
        g.nav.say('shieldDown', 'The shield is gone! Look up, the sky is clear. Now the bomb can come down.', 3, 0);
      }
    },
    goal: (g) => (beaten(g, 'generator') >= 3 ? 'Destroy the last guards' : `Destroy the Shield Generators (${Math.min(3, beaten(g, 'generator'))}/3)`),
    done: (g, s) => !!s.gens && beaten(g, 'generator') >= 3 && noneComing(g),
    failed: () => null,
    win: 'The shield is down! The Venture Stars are bringing the bomb.',
  },
  {
    title: 'Hold the Landing Zone',
    part: 5, alien: true, scouts: 4, walkers: 2, friends: 1, allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'The aliens know we are here, and they are throwing everything at the landing zone while the bomb is unloaded. You have Titans, Rangers, Guardian Walkers and a kaiju friend. Destroy 16 tripods and hold the line!',
    startAt: (g) => { const c = g.city.places.forest; return { x: c.x + 250, z: c.z + 250 }; },
    start(g, s) { s.sent = 0; s.wait = 3; g.shieldDown = true; },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.sent >= 16 || s.wait > 0) return;
      if (living(g).length + g.warnings.length >= (g.lowPower ? 4 : 5)) return;
      s.wait = 5;
      const types = ['tank', 'gatling', 'blink', 'boom', 'magnet', 'leech', 'acid', 'attacker', 'sprinter', 'flame', 'thunder', 'shield', 'commander'];
      s.sent++;
      g.queueTripod(types[Math.floor(Math.random() * types.length)], true);
    },
    goal: (g) => `Hold the landing zone: destroy 16 tripods (${Math.min(16, g.stats.tripods)}/16)`,
    done: (g, s) => s.sent >= 16 && g.stats.tripods >= 16 && noneComing(g),
    failed: () => null,
    win: 'The landing zone held! The bomb is ready. It is the size of a house, and only a Jaeger can carry it.',
  },
  {
    title: 'Plant the Bomb',
    part: 5, alien: true, scouts: 3, walkers: 2, allyFrames: ['titan', 'ranger', 'scout'], ending: 'bomb',
    brief: 'This is it. Carry the bomb to the red beam of light, hold still for 6 seconds to plant it, then RUN back to the blue beam where the Venture Star will pick you up. You get 90 seconds. Then the planet goes boom.',
    startAt: (g) => { const c = g.city.places.forest; return { x: c.x + 250, z: c.z + 250 }; },
    start(g, s) {
      g.shieldDown = true;
      const m = g.mech.pos, B = g.city.bound - 250;
      s.exit = { x: m.x, z: m.z };
      s.site = { x: Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 820)), z: Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.cos(g.mech.yaw) * 820)) };
      g.addBeacon(s.site.x, s.site.z, '#ff3a3a');
      g.addBeacon(s.exit.x, s.exit.z, '#38a8ff');
      s.stage = 0; s.plant = 0; s.next = 8;
      g.nav.say('bomb', 'You are carrying the bomb. Walk to the RED beam of light straight ahead. Your army will keep the tripods busy.', 3, 0);
    },
    tick(g, s, dt) {
      s.next -= dt;
      if (s.next <= 0 && living(g).length + g.warnings.length < 3) { s.next = 12; g.queueTripod(['attacker', 'gatling', 'boom', 'blink', 'tank', 'flame'][Math.floor(Math.random() * 6)], true); }
      if (s.stage === 0 && dist(g.mech.pos, s.site) < 85) { s.stage = 1; g.hud.alert('HOLD STILL: PLANTING THE BOMB', 4, true); }
      if (s.stage === 1) {
        if (dist(g.mech.pos, s.site) < 120) s.plant += dt;
        if (s.plant >= 6) {
          s.stage = 2; s.timer = 90;
          g.hud.alert('BOMB PLANTED! RUN TO THE BLUE BEAM', 6, true);
          g.nav.say('bombRun', 'The bomb is planted and it is counting down! Run back to the BLUE beam. The Venture Star is waiting. Go, go, go!', 3, 0);
        }
      }
      if (s.stage === 2) s.timer -= dt;
    },
    goal: (g, s) => (s.stage === 2 ? `RUN to the blue beam! ${Math.max(0, Math.ceil(s.timer))} seconds  (${Math.round(dist(g.mech.pos, s.exit))} away)`
      : s.stage === 1 ? `Planting the bomb: hold still ${Math.max(0, Math.ceil(6 - s.plant))}`
        : `Carry the bomb to the red beam (${s.site ? Math.round(dist(g.mech.pos, s.site)) : '?'} away)`),
    done: (g, s) => s.stage === 2 && dist(g.mech.pos, s.exit) < 100,
    failed: (g, s) => (s.stage === 2 && s.timer <= 0 ? 'The bomb went off before you reached the Venture Star.' : null),
    win: 'You are aboard the Venture Star! Everyone is clear. Three... two... one...',
  },
  // ------------------------------------------------------------------ PART 6: THE CORRUPTED EARTH
  // Patrick, 2026-11-27: "After that I don't want the war to end. Some baby tripods, then they make more
  // tripods, and when the humans get back they see Earth was corrupted." The war ends in part 10, not before.
  {
    title: 'Home?',
    part: 6, corrupt: true, cutscene: 'corrupted', scouts: 2, allyFrames: ['ranger', 'scout'],
    brief: 'Part 6! You are home. But some Baby Tripods escaped the explosion and got to the Earth first. They grew up, they built more, and now the whole Earth is corrupted. The city is crawling with Baby Tripods. Destroy 14 of them, and be quick: a baby left alone grows up into an Attacker!',
    start(g, s) { s.sent = 0; s.wait = 2; },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.sent >= 14 || s.wait > 0 || living(g).length >= (g.lowPower ? 5 : 7)) return;
      s.wait = 7;
      const a = Math.random() * 6.28, d = 240 + Math.random() * 200, B = g.city.bound - 200;
      for (let i = 0; i < 3 && s.sent < 14; i++, s.sent++) g.spawnAwake('baby', Math.max(-B, Math.min(B, g.mech.pos.x + Math.cos(a) * d + i * 35)), Math.max(g.city.waterEdge + 150, Math.min(B, g.mech.pos.z + Math.sin(a) * d + (i % 2) * 35)));
      g.hud.alert('BABY TRIPODS!', 2.5, true);
      if (s.sent === 3) g.nav.say('rise_baby', 'Baby Tripods! They are tiny and quick, and they do not hit hard. But leave one alone for long and it grows up into a full Attacker Tripod. Get them while they are small!', 3, 0);
    },
    goal: (g) => `Destroy the Baby Tripods before they grow up (${Math.min(14, beaten(g, 'baby'))}/14 babies, ${beaten(g, 'attacker')} grown-ups)`,
    done: (g, s) => s.sent >= 14 && noneComing(g),
    failed: () => null,
    win: 'The babies are gone from this street. But where are they all coming from?',
  },
  {
    title: 'The Factory Pods',
    part: 6, corrupt: true, scouts: 2, walkers: 1, allyFrames: ['titan', 'ranger'],
    brief: 'Now we know how they make more tripods: Factory Pods. Each one is a slow walking factory that keeps building Baby Tripods. There are 3 of them. Destroy all 3, and every baby they built.',
    start(g, s) {
      const B = g.city.bound - 250, m = g.mech.pos;
      for (let i = 0; i < 3; i++) { const a = g.mech.yaw + (i - 1) * 1.1, d = 520 + i * 170; g.spawnAwake('factory', Math.max(-B, Math.min(B, m.x + Math.sin(a) * d)), Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.cos(a) * d))); }
      s.sent = true;
      g.hud.alert('3 FACTORY PODS ARE BUILDING BABIES', 5, true);
      g.nav.say('rise_factory', 'Factory Pods! That is how they make more tripods. Each one keeps building Baby Tripods until you destroy it. They are the big brown ones on your radar.', 3, 0);
    },
    goal: (g) => (beaten(g, 'factory') >= 3 ? 'Destroy the last babies and grown-ups' : `Destroy the Factory Pods (${Math.min(3, beaten(g, 'factory'))}/3)`),
    done: (g, s) => s.sent && beaten(g, 'factory') >= 3 && noneComing(g),
    failed: () => null,
    win: 'All three factories are scrap! No more babies from them. Now for the purple stuff growing everywhere.',
  },
  {
    title: 'Hearts of the Corruption',
    part: 6, corrupt: true, scouts: 2, walkers: 2, friends: 1, allyFrames: ['titan', 'ranger'],
    brief: 'The purple growths are fed by Corruption Hearts: glowing purple balls hidden around the city. Destroy all 5 to clean this part of the Earth. Tripods are guarding them, and your kaiju friend and the Guardian Walkers are back to help.',
    start(g, s) {
      s.hearts = [];
      const B = g.city.bound - 250, m = g.mech.pos;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 6.28 + 0.4, d = 480 + (i % 2) * 260;
        const x = Math.max(-B, Math.min(B, m.x + Math.cos(a) * d)), z = Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.sin(a) * d));
        const h = new s0.Reactor(g, { x, z, heart: true });
        g.kaijus.push(h); s.hearts.push(h);
        g.spawnAwake(['attacker', 'gatling', 'baby', 'flame', 'tank'][i], x + 80, z + 50);
      }
      s.next = 25;
      g.hud.alert('DESTROY THE 5 CORRUPTION HEARTS', 5, true);
    },
    tick(g, s, dt) { s.next -= dt; if (s.next <= 0 && beaten(g, 'heart') < 5 && living(g, (k) => !k.isShip).length < 3) { s.next = 25; for (let i = 0; i < 2; i++) g.spawnAwake('baby', g.mech.pos.x + 200 + i * 40, g.mech.pos.z + 180); } },
    goal: (g) => (beaten(g, 'heart') >= 5 ? 'Destroy the last guards' : `Destroy the Corruption Hearts (${Math.min(5, beaten(g, 'heart'))}/5)`),
    done: (g, s) => !!s.hearts && beaten(g, 'heart') >= 5 && noneComing(g),
    failed: () => null,
    win: 'The city is clean again! But this was only one city. The whole Earth is still corrupted, and the war is far from over.',
  },
  // ------------------------------------------------------------------ PART 7: THE NEW DIMENSION
  // Patrick, 2026-11-27: "This time the tripods got an advantage. They learn how to make ultra pods that
  // have the power of all of the tripods combined and is as tall as five mechs, and are trying to make a new
  // dimension with planets, and the mechs are trying to stop them."
  {
    title: 'The Ultra Pod',
    part: 7, corrupt: true, rift: true, scouts: 4, walkers: 2, friends: 1, allyFrames: ['titan', 'ranger', 'titan', 'scout'],
    brief: 'Part 7! The tripods have the advantage now. They have learned to build an ULTRA POD: as tall as five Jaegers, with the power of every tripod combined. And look at the sky: they are tearing open a new dimension. Every mech we have is here. Bring the Ultra Pod down!',
    start(g, s) {
      const m = g.mech.pos, B = g.city.bound - 300;
      g.spawnAwake('ultra', Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 520)), Math.max(g.city.waterEdge + 250, Math.min(B, m.z + Math.cos(g.mech.yaw) * 520)));
      s.sent = true;
      g.hud.alert('ULTRA POD!', 5, true);
      g.nav.say('rise_ultra', 'An ULTRA POD! It is as tall as five Jaegers and it has the power of every tripod at once: a shield, lasers, fire bombs, lightning, a magnet and giant feet. Pop the shield, stay out of the blue rings, and do NOT stand under it!', 3, 0);
    },
    goal: (g) => (beaten(g, 'ultra') ? 'Destroy the tripods it called' : 'Bring down the ULTRA POD'),
    done: (g, s) => s.sent && beaten(g, 'ultra') >= 1 && noneComing(g),
    failed: () => null,
    win: 'The Ultra Pod is down! It took all of us. And they are building more.',
  },
  {
    title: 'The Pylons',
    part: 7, corrupt: true, rift: true, scouts: 3, walkers: 2, allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'The rift in the sky is growing. Four blue Gate Pylons on the ground are feeding it. Destroy all 4 before the new dimension opens all the way! Each pylon you destroy slows it down.',
    start(g, s) {
      s.pylons = []; s.charge = 0;
      const m = g.mech.pos, B = g.city.bound - 250;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * 6.28 + 0.6, d = 520 + (i % 2) * 220;
        const x = Math.max(-B, Math.min(B, m.x + Math.cos(a) * d)), z = Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.sin(a) * d));
        const p = new s0.Reactor(g, { x, z, pylon: true });
        g.kaijus.push(p); s.pylons.push(p);
        g.addBeacon(x, z, '#38a8ff');
        g.spawnAwake(['gatling', 'tank', 'shield', 'flame'][i], x + 80, z + 60);
      }
      g.hud.alert('DESTROY THE 4 GATE PYLONS', 5, true);
    },
    tick(g, s, dt) {
      if (!s.pylons) return;
      const left = 4 - Math.min(4, beaten(g, 'pylon'));
      s.charge = Math.min(100, s.charge + dt * left * 0.085);   // about 5 minutes with all four standing
      g.riftK = 0.35 + s.charge / 100 * 0.65;
    },
    goal: (g, s) => `Destroy the Gate Pylons (${Math.min(4, beaten(g, 'pylon'))}/4)   new dimension: ${Math.floor(s.charge || 0)}% open`,
    done: (g, s) => !!s.pylons && beaten(g, 'pylon') >= 4,
    failed: (g, s) => ((s.charge || 0) >= 100 ? 'The new dimension opened all the way.' : null),
    win: 'All four pylons are down and the rift has stopped growing! Now we can reach the Gate itself.',
  },
  {
    title: 'Stop the New Dimension',
    part: 7, corrupt: true, rift: true, scouts: 4, walkers: 2, friends: 1, allyFrames: ['titan', 'ranger', 'titan', 'scout'],
    brief: 'This is the Dimension Gate: a giant glowing ball with new planets already spinning inside it. Two blue pylons protect it and an Ultra Pod guards it. Destroy the 2 pylons, then destroy the Gate before the tripods can walk through to their new dimension!',
    start(g, s) {
      const m = g.mech.pos, B = g.city.bound - 300;
      const gx = Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 700)), gz = Math.max(g.city.waterEdge + 250, Math.min(B, m.z + Math.cos(g.mech.yaw) * 700));
      s.gate = new s0.Reactor(g, { x: gx, z: gz, gate: true }); s.gate.locked = true; g.kaijus.push(s.gate);
      for (const sx of [-1, 1]) { const p = new s0.Reactor(g, { x: gx + sx * 230, z: gz + 60, pylon: true }); g.kaijus.push(p); g.addBeacon(gx + sx * 230, gz + 60, '#38a8ff'); }
      g.spawnAwake('ultra', gx - 60, gz - 260);
      g.riftK = 0.8;
      g.hud.alert('THE DIMENSION GATE', 5, true);
      g.nav.say('gate', 'There it is: the Dimension Gate. You cannot hurt it while the two blue pylons are standing. Pylons first, then the Gate. And watch out for the Ultra Pod!', 3, 0);
    },
    tick(g, s) {
      if (s.gate && s.gate.locked && beaten(g, 'pylon') >= 2) { s.gate.locked = false; g.hud.alert('THE GATE IS OPEN TO ATTACK!', 4, true); g.nav.say('gateOpen', 'Both pylons are down! The Gate can be hurt now. Hit it with everything!', 3, 0); }
      if (s.gate && s.gate.dead) g.riftK = Math.max(0, g.riftK - 0.01);
    },
    goal: (g, s) => (s.gate && s.gate.locked ? `Destroy the 2 pylons protecting the Gate (${Math.min(2, beaten(g, 'pylon'))}/2)` : 'Destroy the Dimension Gate!'),
    done: (g) => beaten(g, 'gate') >= 1,
    failed: () => null,
    win: 'The Gate is destroyed and the rift is closing! But the scouts saw one Ultra Pod walk through just before it closed, and the rift did not close all the way...',
  },
  // ------------------------------------------------------------------ PARTS 8 AND 9: THE COLLIDING REALITIES
  // Patrick, 2026-11-27: "Part 8, the colliding realities. The rift is not stable. More are here. And part 9
  // and part 8 are in the same part." So this block is both parts.
  {
    title: 'The Rift Is Not Stable',
    part: 8, corrupt: true, rift: 3, storm: true, scouts: 3, walkers: 2, allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'Parts 8 and 9: THE COLLIDING REALITIES. The Ultra Pod that got through broke something. The rift is not stable, and now there are three of them. Other realities are crashing into ours: purple lightning, kaiju from somewhere else, and Glitch Pods whose colors keep changing. Destroy 14 of whatever falls out!',
    start(g, s) { s.sent = 0; s.wait = 3; },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.sent >= 14 || s.wait > 0 || living(g).length + g.warnings.length >= (g.lowPower ? 4 : 5)) return;
      s.wait = 6; s.sent++;
      const a = Math.random() * 6.28, d = 260 + Math.random() * 260, B = g.city.bound - 200;
      const x = Math.max(-B, Math.min(B, g.mech.pos.x + Math.cos(a) * d)), z = Math.max(g.city.waterEdge + 150, Math.min(B, g.mech.pos.z + Math.sin(a) * d));
      if (s.sent % 5 === 0) { g.queueKaiju(4); return; } // a kaiju from another reality: not a friend
      const type = ['glitch', 'glitch', 'blink', 'shadow', 'gatling', 'boom', 'thunder', 'baby'][Math.floor(Math.random() * 8)];
      g.fx.flash({ x, y: g.city.groundAt(x, z) + 60, z }, '#c07dff', 9000, 0.4);
      g.spawnAwake(type, x, z);
      g.hud.alert('SOMETHING FELL OUT OF THE RIFT', 2.5, true);
    },
    goal: (g) => `Destroy what falls out of the rifts (${Math.min(14, g.stats.kills)}/14)`,
    done: (g, s) => s.sent >= 14 && g.stats.kills >= 14 && noneComing(g),
    failed: () => null,
    win: 'That is everything that fell out... for now. The rifts are getting bigger.',
  },
  {
    title: 'More Are Here',
    part: 8, corrupt: true, rift: 4, storm: true, scouts: 4, walkers: 2, friends: 1, allyFrames: ['titan', 'ranger', 'titan', 'scout'],
    brief: 'More are here. Two ULTRA PODS just stepped out of two different rifts at the same time, and they brought Glitch Pods with them. Every mech, every walker and every kaiju friend is on the field. Bring them both down!',
    start(g, s) {
      const m = g.mech.pos, B = g.city.bound - 300;
      for (const sgn of [-1, 1]) g.spawnAwake('ultra', Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw + sgn * 0.7) * 620)), Math.max(g.city.waterEdge + 250, Math.min(B, m.z + Math.cos(g.mech.yaw + sgn * 0.7) * 620)));
      g.spawnAwake('glitch', m.x + 200, m.z + 240); g.spawnAwake('glitch', m.x - 220, m.z + 220);
      s.sent = true;
      g.hud.alert('TWO ULTRA PODS!', 5, true);
    },
    goal: (g) => `Bring down both Ultra Pods (${Math.min(2, beaten(g, 'ultra'))}/2)`,
    done: (g, s) => s.sent && beaten(g, 'ultra') >= 2 && noneComing(g),
    failed: () => null,
    win: 'Both Ultra Pods are down! But the realities are still crashing together. We have to pin them apart.',
  },
  {
    title: 'Realities Collide',
    part: 8, corrupt: true, rift: 5, storm: true, scouts: 3, walkers: 2, friends: 1, allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'Five rifts now, and the planets inside them are drifting into each other. Three Rift Anchors on the ground are holding the realities together. Destroy all 3 so the realities come apart again, while everything from the other side tries to stop you.',
    start(g, s) {
      s.anchors = true;
      const m = g.mech.pos, B = g.city.bound - 250;
      for (let i = 0; i < 3; i++) {
        const a = g.mech.yaw + (i - 1) * 1.2, d = 560 + (i % 2) * 200;
        const x = Math.max(-B, Math.min(B, m.x + Math.sin(a) * d)), z = Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.cos(a) * d));
        g.kaijus.push(new s0.Reactor(g, { x, z, pylon: true }));
        g.addBeacon(x, z, '#c07dff');
        g.spawnAwake(['glitch', 'tank', 'shield'][i], x + 80, z + 60);
      }
      g.riftK = 1; s.next = 14;
      g.hud.alert('DESTROY THE 3 RIFT ANCHORS', 5, true);
    },
    tick(g, s, dt) {
      g.riftK = 1 - Math.min(3, beaten(g, 'pylon')) * 0.28;
      s.next -= dt;
      if (s.next <= 0 && beaten(g, 'pylon') < 3 && living(g, (k) => !k.isShip).length < 3) { s.next = 14; g.spawnAwake(['glitch', 'blink', 'boom'][Math.floor(Math.random() * 3)], g.mech.pos.x + 240, g.mech.pos.z + 200); }
    },
    goal: (g) => (beaten(g, 'pylon') >= 3 ? 'Destroy what is left' : `Destroy the Rift Anchors (${Math.min(3, beaten(g, 'pylon'))}/3)`),
    done: (g, s) => !!s.anchors && beaten(g, 'pylon') >= 3 && noneComing(g),
    failed: () => null,
    win: 'The realities are coming apart again! But three Ultra Pods are still on our side of the rift. Good thing we built something too: THE MEGA MECH.',
  },
  // ------------------------------------------------------------------ PART 10: THE END OF THE WAR
  // Patrick: "The end of the war. The mega mech vs ultra pods. Mega mech is as tall as an ultra pod."
  {
    title: 'The Mega Mech',
    part: 10, corrupt: true, rift: 2, mega: true, scouts: 3, allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'Part 10: THE END OF THE WAR. Climb into the MEGA MECH. It is as tall as an Ultra Pod, five times the size of your Jaeger, and it hits five times as hard. Ordinary tripods are so small now that you can step on them. Destroy the Ultra Pod and everything around it!',
    startAt: () => ({ x: -200, z: 1250 }),
    start(g, s) {
      const m = g.mech.pos, B = g.city.bound - 300, f = { x: Math.sin(g.mech.yaw), z: Math.cos(g.mech.yaw) };
      g.spawnAwake('ultra', Math.max(-B, Math.min(B, m.x + f.x * 900)), Math.max(g.city.waterEdge + 250, Math.min(B, m.z + f.z * 900)));
      for (let i = 0; i < 6; i++) g.spawnAwake(['attacker', 'gatling', 'tank', 'baby', 'flame', 'attacker'][i], m.x + f.x * 420 + (i - 2.5) * 110, m.z + f.z * 420 + (i % 2) * 90);
      s.sent = true;
      g.nav.say('mega', 'You are in the MEGA MECH! Look how small everything is. You can step right on the little tripods. The Ultra Pod is the same size as you now. Go get it!', 3, 0);
    },
    goal: (g) => (beaten(g, 'ultra') ? 'Stomp the rest!' : 'MEGA MECH vs ULTRA POD'),
    done: (g, s) => s.sent && beaten(g, 'ultra') >= 1 && noneComing(g),
    failed: () => null,
    win: 'The Mega Mech works! One Ultra Pod down. Two more, and their leader, are all that is left.',
  },
  {
    title: 'The End of the War',
    part: 10, corrupt: true, rift: 1, mega: true, scouts: 3, friends: 1, allyFrames: ['titan', 'ranger', 'scout'], ending: 'peace',
    brief: 'This is the last battle of the whole war. Two Ultra Pods, and then ULTRA POD PRIME, the strongest machine the tripods ever built. You are in the Mega Mech. Everyone on Earth is watching. Finish it, pilot!',
    startAt: () => ({ x: -200, z: 1250 }),
    start(g, s) {
      const m = g.mech.pos, B = g.city.bound - 300;
      for (const sgn of [-1, 1]) g.spawnAwake('ultra', Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw + sgn * 0.6) * 950)), Math.max(g.city.waterEdge + 250, Math.min(B, m.z + Math.cos(g.mech.yaw + sgn * 0.6) * 950)));
      s.prime = false;
      g.hud.alert('THE LAST BATTLE', 5, true);
    },
    tick(g, s) {
      if (!s.prime && beaten(g, 'ultra') >= 2) {
        s.prime = true;
        const m = g.mech.pos, B = g.city.bound - 300;
        g.spawnAwake('ultraPrime', Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 800)), Math.max(g.city.waterEdge + 250, Math.min(B, m.z + Math.cos(g.mech.yaw) * 800)));
        g.hud.alert('ULTRA POD PRIME!', 6, true);
        g.nav.say('rise_ultraPrime', 'ULTRA POD PRIME! The last and strongest one. This is the final battle of the whole war. You can do it, pilot!', 3, 0);
      }
    },
    goal: (g, s) => (s.prime ? 'Destroy ULTRA POD PRIME and end the war!' : `Destroy the Ultra Pods (${Math.min(2, beaten(g, 'ultra'))}/2)`),
    done: (g, s) => s.prime && beaten(g, 'ultraPrime') >= 1,
    failed: () => null,
    win: 'ULTRA POD PRIME HAS FALLEN! It is over. The war is over!',
  },
  // ================================================================== CHAPTER 2: THE TRI LEGION
  // Patrick, 2026-11-27: "Now a new threat. Now is chapter 2. The tripods team up with the new threat."
  // "A new alien, and in this chapter the moon wakes up." "The Tri Legion. They make tripods and have star
  // destroyers." The missions are Claude's calls. Patrick says the Moon is an ENEMY.
  {
    title: 'The Tri Legion',
    part: 11, legion: true, cutscene: 'legion', scouts: 3, walkers: 1, allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'CHAPTER 2: THE TRI LEGION. A new alien has come: the Tri Legion. They are the ones who MADE the tripods, and the tripods that are left have teamed up with them. Their Star Destroyers are in the sky. And something very strange is happening to the Moon. Destroy the first 12 machines they send down!',
    start(g, s) { s.sent = 0; s.wait = 3; },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.sent >= 12 || s.wait > 0 || living(g).length + g.warnings.length >= (g.lowPower ? 4 : 5)) return;
      s.wait = 6; s.sent++;
      const type = s.sent % 3 === 0 ? 'legionTrooper' : ['attacker', 'gatling', 'tank', 'flame', 'blink', 'sprinter'][Math.floor(Math.random() * 6)];
      const a = g.view.yaw + (Math.random() - 0.5) * 2.4, d = 280 + Math.random() * 240, B = g.city.bound - 200;
      g.spawnAwake(type, Math.max(-B, Math.min(B, g.mech.pos.x + Math.sin(a) * d)), Math.max(g.city.waterEdge + 150, Math.min(B, g.mech.pos.z + Math.cos(a) * d)));
      if (type === 'legionTrooper' && s.sent === 3) g.nav.say('rise_legionTrooper', 'A Legion Trooper! This is what the Tri Legion builds for itself: black and gold, with a shield and four lasers at a time.', 3, 0);
    },
    goal: (g) => `Destroy the Tri Legion's first wave (${Math.min(12, g.stats.tripods)}/12)`,
    done: (g, s) => s.sent >= 12 && g.stats.tripods >= 12 && noneComing(g),
    failed: () => null,
    win: 'The first wave is beaten. Did you see the Moon? There is a crack in it. A glowing one.',
  },
  {
    title: 'Star Destroyer',
    part: 11, legion: true, scouts: 4, walkers: 2, friends: 1, allyFrames: ['titan', 'ranger', 'titan', 'scout'],
    brief: 'A Star Destroyer is coming down: three giant prongs around a burning core. It fires a huge beam (get out of the red ring!) and it drops Legion Troopers. Shoot the glowing blue core underneath it and bring it down. Then a Legion Forge shows up to build more.',
    start(g, s) { g.queueShip(['legionTrooper', 'legionTrooper', 'legionTrooper'], 'destroyer'); s.sent = true; s.forge = false; g.moonAwake = 0.25; },
    tick(g, s) {
      if (!s.forge && beaten(g, 'destroyer') >= 1) {
        s.forge = true;
        const m = g.mech.pos, B = g.city.bound - 250;
        g.spawnAwake('legionForge', Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 420)), Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.cos(g.mech.yaw) * 420)));
        g.hud.alert('A LEGION FORGE!', 4, true);
        g.nav.say('rise_legionForge', 'A Legion Forge! The Tri Legion MAKE the tripods, and this is how. It can build any kind. Destroy it!', 3, 0);
      }
    },
    goal: (g, s) => (!beaten(g, 'destroyer') ? 'Shoot down the Star Destroyer' : !beaten(g, 'legionForge') ? 'Destroy the Legion Forge' : 'Destroy everything it built'),
    done: (g, s) => s.forge && beaten(g, 'legionForge') >= 1 && noneComing(g),
    failed: () => null,
    win: 'One Star Destroyer down, and no more Forge. Look up. The Moon has opened one eye.',
  },
  {
    title: 'The Moon Wakes Up',
    part: 11, legion: true, scouts: 4, walkers: 2, friends: 1, allyFrames: ['titan', 'ranger', 'titan', 'scout'],
    brief: 'The LEGION GENERAL is here with two Star Destroyers. And it gets worse: the Moon is awake, it was never just a rock, and it is an ENEMY. Its eye is opening. When it is wide open it fires Moon Beams down at you. Watch for the orange ring on the ground and get out of it. Defeat the General!',
    start(g, s) {
      const m = g.mech.pos, B = g.city.bound - 300;
      g.spawnAwake('legionGeneral', Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 560)), Math.max(g.city.waterEdge + 250, Math.min(B, m.z + Math.cos(g.mech.yaw) * 560)));
      g.queueShip(['legionTrooper'], 'destroyer'); g.queueShip(['legionTrooper'], 'destroyer');
      s.sent = true; s.beam = 10; s.at = null; g.moonAwake = 0.3;
      g.hud.alert('THE LEGION GENERAL', 5, true);
      g.nav.say('rise_legionGeneral', 'The LEGION GENERAL! The leader of the Tri Legion on Earth. Shield, lasers, lightning, and it calls Troopers. Everything we have, right now!', 3, 0);
    },
    tick(g, s, dt) {
      g.moonAwake = Math.min(1, (g.moonAwake || 0) + dt * 0.05);
      if (g.moonAwake < 0.95) return;
      if (!s.said) { s.said = true; g.hud.alert('THE MOON IS AWAKE!', 5, true); g.nav.say('moonAwake', 'Look at the Moon! Its eye is wide open, and it is looking right at us. It is on THEIR side. Watch out for its beam!', 3, 0); }
      if (s.at) {
        // the warning ring, then the beam
        s.at.t -= dt;
        if (Math.random() < 0.6) g.fx.ring({ x: s.at.x, y: g.city.groundAt(s.at.x, s.at.z) + 1.5, z: s.at.z }, 34, 38, 0.25, '#ffb04a', 0.85);
        if (s.at.t <= 0) { g.moonBeam(s.at.x, s.at.z); s.at = null; }
        return;
      }
      s.beam -= dt;
      if (s.beam > 0) return;
      s.beam = 11;
      s.at = { x: g.mech.pos.x, z: g.mech.pos.z, t: 2 };
      g.hud.alert('MOON BEAM COMING! MOVE!', 2.5, true);
      g.nav.say('moonBeam', 'The Moon is aiming at you! Get out of the orange ring!', 2, 14);
    },
    goal: (g) => (beaten(g, 'legionGeneral') ? 'Destroy the last of the Legion here' : 'Defeat the LEGION GENERAL (and dodge the Moon Beams)'),
    done: (g, s) => s.sent && beaten(g, 'legionGeneral') >= 1 && noneComing(g),
    failed: () => null,
    win: 'The General has fallen! But the Moon is awake, it is angry, and it is still staring down at the Earth. To be continued...',
  },
  // ================================================================== CHAPTER 2, PART 2: THE TRUCE
  // Patrick, 2026-11-28: "More campaign. This time moon [loiter] kaiju have been hurting the tripods, so we team
  // up with them to destroy the Tri Legion. Kaiju are corrupted so they are stronger." Asked who "them" is: THE
  // TRIPODS. So the tripods are on our side here; the corrupted Moon kaiju and the Tri Legion are the enemies.
  {
    title: 'The Truce',
    part: 12, legion: true, truce: true, scouts: 3, allies: ['attacker', 'tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'CHAPTER 2, PART 2: THE TRUCE. The Moon has corrupted the kaiju. They glow orange, they are bigger and stronger, and they have been smashing the tripods. So the tripods want to team up with US. The tripods with blue lights are on your side now. Together, beat 5 Moon Kaiju!',
    start(g, s) { s.sent = 0; s.wait = 4; g.moonAwake = 1; },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.sent >= 5 || s.wait > 0 || living(g).length >= 2) return;
      s.wait = 9; s.sent++;
      g.spawnMoonKaiju(s.sent >= 5 ? 4 : s.sent >= 3 ? 3 : 2);
    },
    goal: (g) => `Beat the Moon Kaiju with your tripod allies (${Math.min(5, g.stats.moonKaiju || 0)}/5)`,
    done: (g, s) => s.sent >= 5 && (g.stats.moonKaiju || 0) >= 5 && noneComing(g),
    failed: () => null,
    win: 'Five Moon Kaiju beaten, and the tripods fought right beside you. The truce is real. Now for the Tri Legion.',
  },
  {
    title: 'Side by Side',
    part: 12, legion: true, truce: true, scouts: 3, allies: ['uber', 'flame', 'tank', 'sprinter'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'The Tri Legion is furious that the tripods changed sides. A Star Destroyer is coming down with Legion Troopers, then a Legion Forge to build more Troopers. And the Moon keeps sending its kaiju. Fight side by side with the tripods!',
    start(g, s) { g.queueShip(['legionTrooper', 'legionTrooper'], 'destroyer'); s.sent = true; s.forge = false; s.k = 20; s.kn = 0; g.moonAwake = 1; },
    tick(g, s, dt) {
      s.k -= dt;
      if (s.k <= 0 && s.kn < 3 && living(g, (k) => k.corrupt).length < 1) { s.k = 35; s.kn++; g.spawnMoonKaiju(3); }
      if (!s.forge && beaten(g, 'destroyer') >= 1) {
        s.forge = true;
        const m = g.mech.pos, B = g.city.bound - 250;
        g.spawnAwake('legionForge', Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 420)), Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.cos(g.mech.yaw) * 420)));
        g.hud.alert('A LEGION FORGE!', 4, true);
        g.nav.say('rise_legionForge2', 'A Legion Forge! The tripods will not listen to it any more, so it is building Legion Troopers. Destroy it!', 3, 0);
      }
    },
    goal: (g, s) => (!beaten(g, 'destroyer') ? 'Shoot down the Star Destroyer' : !beaten(g, 'legionForge') ? 'Destroy the Legion Forge' : 'Beat everything that is left'),
    done: (g, s) => s.forge && beaten(g, 'legionForge') >= 1 && noneComing(g),
    failed: () => null,
    win: 'The Star Destroyer and the Forge are gone. There is only one thing left: the Legion Warlord, and the last of the fleet.',
  },
  {
    title: 'Destroy the Tri Legion',
    part: 12, legion: true, truce: true, scouts: 4, walkers: 1, allies: ['uber', 'titan', 'gatling', 'tank'], allyFrames: ['titan', 'ranger', 'titan', 'scout'],
    brief: 'This is it. The LEGION WARLORD, the boss of the whole Tri Legion, is here with its last two Star Destroyers and the biggest Moon Kaiju yet. Humans, Jaegers and tripods, all on one team. Destroy the Tri Legion!',
    start(g, s) {
      const m = g.mech.pos, B = g.city.bound - 300;
      g.spawnAwake('legionWarlord', Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 600)), Math.max(g.city.waterEdge + 250, Math.min(B, m.z + Math.cos(g.mech.yaw) * 600)));
      g.queueShip(['legionTrooper'], 'destroyer');
      s.sent = true; s.k = 25; s.kn = 0; s.second = false; g.moonAwake = 1;
      g.hud.alert('THE LEGION WARLORD', 5, true);
      g.nav.say('rise_legionWarlord', 'The LEGION WARLORD! The boss of the whole Tri Legion. It is even bigger than the General. All of us together, tripods too. Attack!', 3, 0);
    },
    tick(g, s, dt) {
      if (!s.second && beaten(g, 'destroyer') >= 1) { s.second = true; g.queueShip(['legionTrooper'], 'destroyer'); } // the second Star Destroyer waits for the first to fall
      s.k -= dt;
      if (s.k <= 0 && s.kn < 3 && living(g, (k) => k.corrupt).length < 1 && !beaten(g, 'legionWarlord')) { s.k = 40; s.kn++; g.spawnMoonKaiju(s.kn === 3 ? 5 : 4); }
    },
    goal: (g) => (beaten(g, 'legionWarlord') ? 'Beat the last of the Legion and the Moon Kaiju' : 'Destroy the LEGION WARLORD'),
    done: (g, s) => s.sent && beaten(g, 'legionWarlord') >= 1 && beaten(g, 'destroyer') >= 2 && noneComing(g),
    failed: () => null,
    win: 'THE TRI LEGION IS DESTROYED! Humans and tripods did it together. But the Moon is still up there, still awake, still making Moon Kaiju...',
  },
  // Patrick, 2026-11-28: "Last campaign of this part: the tripods shoot all their lasers at the Moon and destroy it."
  // How many tripods, how long they charge, the laser colour and the number of Moon pieces are HIS: src/patrick.js.
  {
    title: 'Shoot the Moon',
    part: 12, legion: true, truce: true, scouts: 3, walkers: 1, allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'The last mission of this part. The Tri Legion is gone, but the Moon is still awake and still making Moon Kaiju. The tripods have a plan: charge up ALL their lasers and fire at the Moon together. Keep them safe while they charge. Watch out for Moon Beams and Moon Kaiju!',
    start(g, s) {
      const n = Math.max(1, Math.min(g.lowPower ? 5 : 8, Math.round(+MOON_SHOT.tripods) || 4));
      const kinds = ['uber', 'attacker', 'tank', 'gatling', 'titan', 'flame', 'sprinter', 'sniper'];
      for (let i = 0; i < n; i++) g.spawnAllyPod(kinds[i % kinds.length]);
      s.secs = Math.max(10, Math.min(300, +MOON_SHOT.chargeSeconds || 60));
      if (g.skyShips) g.skyShips.visible = false; // the Tri Legion's Star Destroyers are gone from the sky
      s.charge = 0; s.fire = 0; s.boom = false; s.after = 26; s.beam = 12; s.at = null; s.k = 15; g.moonAwake = 1;
    },
    tick(g, s, dt) {
      if (s.boom) {
        s.after -= dt;
        // the end: 5 seconds of Moon pieces, then the planets show up and wake, then the Earth itself wakes up
        if (s.after < 21 && !s.planets) { s.planets = true; g.wakePlanets(MOON_SHOT.planetEyeColor); g.nav.say('planets', 'Wait. Look up! Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune... every planet is in the sky. And they are opening their EYES. The planets are waking up!', 3, 0); }
        if (s.after < 8 && !s.earth) { s.earth = true; g.hud.alert('THE EARTH IS WAKING UP!', 7, true); g.nav.say('earthWakes', 'The ground is shaking! It is not an earthquake. It is the EARTH. The Earth is waking up too!', 3, 0); audio.play('thunder', g.mech.pos, 1.4); }
        if (s.earth) {
          g.shake(0.7, g.mech.pos);
          if (Math.random() < 0.35) { const a = Math.random() * 6.28, d = 30 + Math.random() * 260, x = g.mech.pos.x + Math.cos(a) * d, z = g.mech.pos.z + Math.sin(a) * d; g.fx.ring({ x, y: g.city.groundAt(x, z) + 1.5, z }, 6, 60, 0.9, '#5affc8', 0.8); }
        }
        return;
      }
      if (s.fire > 0) {
        s.fire -= dt;
        g.moonLasers(MOON_SHOT.laserColor);
        if (s.fire <= 0) {
          s.boom = true;
          g.destroyMoon(MOON_SHOT.moonPieces);
          for (const k of g.kaijus) if (k.corrupt && !k.dead) k.takeDamage(1e7, k.pos, 'laser'); // no Moon, no Moon Kaiju
          g.nav.say('moonGone', 'THEY DID IT! The Moon is in pieces! And look: without the Moon, the Moon Kaiju cannot fight any more!', 3, 0);
        }
        return;
      }
      const allies = g.kaijus.filter((k) => k.ally && !k.dead).length;
      if (!allies) { g.spawnAllyPod('attacker'); g.spawnAllyPod('tank'); g.hud.alert('MORE TRIPODS HAVE COME TO HELP', 3); }
      else s.charge = Math.min(1, s.charge + dt / s.secs);
      if (s.charge >= 1) {
        s.fire = 5; s.at = null;
        g.hud.alert('ALL TRIPODS: FIRE AT THE MOON!', 5, true);
        g.nav.say('moonFire', 'The lasers are charged! Every tripod is aiming at the Moon. FIRE!', 3, 0);
        return;
      }
      s.k -= dt;
      if (s.k <= 0 && living(g, (k) => k.corrupt).length < 1) { s.k = 30; g.spawnMoonKaiju(2); }
      if (s.at) {
        s.at.t -= dt;
        if (Math.random() < 0.6) g.fx.ring({ x: s.at.x, y: g.city.groundAt(s.at.x, s.at.z) + 1.5, z: s.at.z }, 34, 38, 0.25, '#ffb04a', 0.85);
        if (s.at.t <= 0) { g.moonBeam(s.at.x, s.at.z); s.at = null; }
        return;
      }
      s.beam -= dt;
      if (s.beam > 0) return;
      s.beam = 13;
      s.at = { x: g.mech.pos.x, z: g.mech.pos.z, t: 2 };
      g.hud.alert('MOON BEAM COMING! MOVE!', 2.5, true);
    },
    goal: (g, s) => (s.earth ? 'THE EARTH IS WAKING UP!' : s.planets ? 'The planets are waking up!' : s.boom ? 'The Moon is destroyed!' : s.fire > 0 ? 'ALL TRIPODS ARE FIRING AT THE MOON!' : `Protect the tripods while they charge their lasers (${Math.floor((s.charge || 0) * 100)}%)`),
    done: (g, s) => s.boom && s.after <= 0,
    failed: () => null,
    win: 'THE MOON IS DESTROYED! The tripods fired every laser they had, all at once. No more Moon Beams. No more Moon Kaiju. But now every planet has opened an eye. And the Earth is awake too...',
  },
  // ================================================================== CHAPTER 3: THE HUNGRY PLANETS
  // Patrick, 2026-11-28: "Make the planets get closer to eat the Earth in the new campaign." "For the gas giants
  // a hand comes and grabs it then destroys it, and some moons hit the Earth. For the rocky planets they get
  // destroyed by a nuke, and planet titans come." Order, timing and whose hand it is are Claude's calls.
  {
    title: 'The Rocky Planets',
    part: 13, legion: true, truce: true, scouts: 3, walkers: 1, allies: ['uber', 'tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'CHAPTER 3: THE HUNGRY PLANETS. The planets are awake, and they are HUNGRY. They are coming closer to eat the Earth! First the rocky ones: Mercury, Venus and Mars. We have a nuke for each of them. But when a rocky planet blows up, a Planet Titan climbs out of the pieces. Beat all three!',
    start(g, s) { planetSky(g); s.list = [['Mercury', '#9a8f86'], ['Venus', '#e8c98a'], ['Mars', '#c8522e']]; s.i = 0; s.phase = 'come'; s.t = 0; },
    tick(g, s, dt) {
      if (s.i >= s.list.length) return;
      const [name, col] = s.list[s.i], q = g.planetByName(name);
      s.t += dt;
      if (s.phase === 'come') {
        if (s.t < dt * 1.5) { g.hud.alert(`${name.toUpperCase()} IS COMING TO EAT THE EARTH!`, 5, true); g.nav.say('come_' + name, `${name} is getting closer, and its mouth is opening! The nuke is counting down. Hold on!`, 3, 0); }
        q.near = Math.min(1, s.t / 16);
        if (s.t >= 16) { s.phase = 'nuke'; s.t = 0; g.nukeTrail(q); }
      } else if (s.phase === 'nuke') {
        if (s.t >= 1.4) { g.shatterPlanet(q); g.hud.alert(`${name.toUpperCase()} IS DESTROYED!`, 4, true); s.phase = 'titan'; s.t = 0; s.need = (g.stats.titans || 0) + 1; g.spawnPlanetTitan(name, col); }
      } else if (s.phase === 'titan') {
        if ((g.stats.titans || 0) >= s.need) { s.i++; s.phase = 'come'; s.t = 0; }
      }
    },
    goal: (g, s) => (s.i >= 3 ? 'All three rocky planets are gone!' : s.phase === 'come' ? `${s.list[s.i][0]} is coming! Nuke launches in ${Math.max(0, Math.ceil(16 - s.t))}` : s.phase === 'nuke' ? 'NUKE AWAY!' : `Beat the ${s.list[s.i][0]} Titan (${s.i}/3 planets done)`),
    done: (g, s) => s.i >= 3 && noneComing(g),
    failed: () => null,
    win: 'Mercury, Venus and Mars are gone, and so are their Planet Titans. But the four biggest planets are still coming...',
  },
  {
    title: 'The Gas Giants',
    part: 13, legion: true, truce: true, scouts: 3, walkers: 1, allies: ['uber', 'tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'Jupiter, Saturn, Uranus and Neptune are too big for a nuke. But something is helping us: a GIANT HAND comes out of space, grabs each gas giant, and crushes it! Then that planet\'s moons fall on the Earth. Watch for the rings on the ground and get out of the way!',
    start(g, s) {
      planetSky(g);
      for (const n of ['Mercury', 'Venus', 'Mars']) { const q = g.planetByName(n); q.gone = true; q.p.visible = false; } // already nuked
      s.list = ['Jupiter', 'Saturn', 'Uranus', 'Neptune']; s.i = 0; s.phase = 'come'; s.t = 0; s.at = null;
      s.moons = Math.max(1, Math.min(12, Math.round(+HUNGRY.moonsPerGiant) || 5));
    },
    tick(g, s, dt) {
      if (s.i >= s.list.length) return;
      const name = s.list[s.i], q = g.planetByName(name);
      s.t += dt;
      if (s.phase === 'come') {
        if (s.t < dt * 1.5) { g.hud.alert(`${name.toUpperCase()} IS COMING TO EAT THE EARTH!`, 5, true); g.nav.say('come_' + name, `${name} is coming, and it is enormous! No nuke is big enough for that. Wait... what is THAT behind it?`, 3, 0); }
        q.near = Math.min(1, s.t / 12);
        if (s.t >= 12) { s.phase = 'hand'; s.t = 0; g.handGrab(q, HUNGRY.handColor); }
      } else if (s.phase === 'hand') {
        if (s.t >= 5) { s.phase = 'moons'; s.t = 0; s.left = s.moons; s.wait = 1; g.hud.alert(`${name.toUpperCase()} IS CRUSHED! ITS MOONS ARE FALLING!`, 5, true); g.nav.say('moonsFall', 'The hand crushed it! But its moons are falling on us. Watch the rings on the ground and MOVE!', 3, 20); }
      } else if (s.phase === 'moons') {
        if (s.at) {
          s.at.t -= dt;
          if (Math.random() < 0.6) g.fx.ring({ x: s.at.x, y: g.city.groundAt(s.at.x, s.at.z) + 1.5, z: s.at.z }, 38, 42, 0.25, '#ffd28a', 0.85);
          if (s.at.t <= 0) { g.moonStrike(s.at.x, s.at.z); s.at = null; s.left--; s.wait = 1.6; }
        } else if (s.left <= 0) { s.i++; s.phase = 'come'; s.t = 0; }
        else { s.wait -= dt; if (s.wait <= 0) s.at = { x: g.mech.pos.x, z: g.mech.pos.z, t: 2 }; }
      }
    },
    goal: (g, s) => (s.i >= 4 ? 'All the planets are gone!' : s.phase === 'come' ? `${s.list[s.i]} is coming to eat the Earth!` : s.phase === 'hand' ? `A giant hand is crushing ${s.list[s.i]}!` : `Dodge the falling moons! (${s.left} left) · ${s.i}/4 gas giants done`),
    done: (g, s) => s.i >= 4,
    failed: () => null,
    win: 'Every planet that tried to eat the Earth is gone. The Earth is safe. But whose giant hand was that?',
  },
  // ================================================================== CHAPTER 4: THE GALAXY WAKES UP
  // Patrick, 2026-11-28: "More campaign. This time the galaxy wakes up and everything in it. Last mission the
  // black hole comes and everyone leaves Earth, then arrive at Pandora when they find they can't stop the black
  // hole." Star Kaiju, comets, what we try against the black hole, and what Pandora looks like are Claude's calls.
  {
    title: 'The Galaxy Wakes Up',
    part: 14, legion: true, truce: true, scouts: 3, walkers: 1, allies: ['uber', 'tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'CHAPTER 4: THE GALAXY WAKES UP. The planets are gone, but now the whole GALAXY is awake, and everything in it. Every star is opening an eye. Comets are falling (watch for the rings!) and Star Kaiju made of starlight are dropping out of the sky. Beat them all!',
    start(g, s) {
      if (g.skyShips) g.skyShips.visible = false;
      if (g.moonBall) g.moonBall.visible = false;
      g.wakeGalaxy(GALAXY.stars, GALAXY.starColor);
      s.need = Math.max(1, Math.min(8, Math.round(+GALAXY.starKaiju) || 4)); s.sent = 0; s.wait = 8; s.comet = 12; s.at = null;
      g.nav.say('galaxy', 'Look at the sky! Every single star is opening an eye. And that giant spiral... that is the galaxy itself. It is ALL awake!', 3, 0);
    },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.sent < s.need && s.wait <= 0 && living(g).length < 1) { s.sent++; s.wait = 8; g.spawnStarKaiju(s.sent >= s.need ? 5 : s.sent > 2 ? 4 : 3, GALAXY.starColor); }
      if (s.at) {
        s.at.t -= dt;
        if (Math.random() < 0.6) g.fx.ring({ x: s.at.x, y: g.city.groundAt(s.at.x, s.at.z) + 1.5, z: s.at.z }, 38, 42, 0.25, '#8ad8ff', 0.85);
        if (s.at.t <= 0) { g.moonStrike(s.at.x, s.at.z); s.at = null; }
        return;
      }
      s.comet -= dt;
      if (s.comet <= 0) { s.comet = 10; s.at = { x: g.mech.pos.x, z: g.mech.pos.z, t: 2 }; g.hud.alert('COMET COMING! MOVE!', 2.5, true); }
    },
    goal: (g, s) => `Beat the Star Kaiju (${Math.min(s.need || 0, g.stats.stars || 0)}/${s.need || 0}) and dodge the comets`,
    done: (g, s) => s.sent >= s.need && (g.stats.stars || 0) >= s.need && noneComing(g),
    failed: () => null,
    win: 'The Star Kaiju are beaten. But something is wrong with the sky. One spot has no stars in it at all. And it is getting bigger.',
  },
  {
    title: 'The Black Hole',
    part: 14, legion: true, truce: true, scouts: 3, walkers: 1, allies: ['uber', 'tank', 'gatling', 'titan'], allyFrames: ['titan', 'ranger', 'scout'], ending: 'pandora', // the Venture Stars fly everyone to Pandora
    brief: 'A BLACK HOLE is coming, and it swallows everything. We will try everything we have: every tripod laser, then a nuke. If nothing works, there is only one thing left to do: get everyone to the Venture Stars and leave the Earth.',
    start(g, s) {
      if (g.skyShips) g.skyShips.visible = false;
      if (g.moonBall) g.moonBall.visible = false;
      g.wakeGalaxy(GALAXY.stars, GALAXY.starColor);
      if (g.starEyes) for (const e of g.starEyes) e.t = 2;
      g.blackHoleStart(GALAXY.blackHoleColor);
      s.phase = 'come'; s.t = 0; s.at = null; s.comet = 6;
      g.hud.alert('A BLACK HOLE IS COMING!', 6, true);
      g.nav.say('bhCome', 'That is a black hole! Nothing gets out of one, not even light. It is pulling the stars in. And it is coming this way!', 3, 0);
    },
    tick(g, s, dt) {
      s.t += dt;
      const b = g.blackHole;
      if (s.phase === 'gone') return;
      if (b) { b.k = Math.min(2.2, b.k + dt * (s.phase === 'run' ? 0.012 : 0.03)); g.blackHolePull(); }
      if (s.phase === 'come') {
        if (s.t >= 10) { s.phase = 'lasers'; s.t = 0; g.hud.alert('ALL TRIPODS: FIRE AT THE BLACK HOLE!', 4, true); g.nav.say('bhLasers', 'Every tripod, fire your lasers at it! It worked on the Moon!', 3, 0); }
      } else if (s.phase === 'lasers') {
        g.moonLasers(MOON_SHOT.laserColor, g.blackHolePos());
        if (s.t >= 6) { s.phase = 'nuke'; s.t = 0; g.nukeTrail({ p: b.g, name: 'the black hole' }); g.nav.say('bhNuke', 'The lasers went in and never came out. It just ate them! Launch the nuke!', 3, 0); }
      } else if (s.phase === 'nuke') {
        if (s.t >= 5) {
          s.phase = 'run'; s.t = 0;
          const m = g.mech.pos, B = g.city.bound - 250;
          s.ship = { x: Math.max(-B, Math.min(B, m.x + Math.sin(g.mech.yaw) * 520)), z: Math.max(g.city.waterEdge + 200, Math.min(B, m.z + Math.cos(g.mech.yaw) * 520)) };
          s.beacon = g.addBeacon(s.ship.x, s.ship.z, '#38a8ff');
          g.hud.alert('WE CANNOT STOP IT. EVERYONE TO THE SHIPS!', 7, true);
          g.nav.say('bhRun', 'It ate the nuke too. Pilot... we cannot stop a black hole. Nobody can. Everyone is leaving the Earth. Get to the blue light. The Venture Stars are waiting there, the same ships that carried our mechs to stop the tripods!', 3, 0);
        }
      } else if (s.phase === 'run') {
        if (s.at) {
          s.at.t -= dt;
          if (Math.random() < 0.6) g.fx.ring({ x: s.at.x, y: g.city.groundAt(s.at.x, s.at.z) + 1.5, z: s.at.z }, 38, 42, 0.25, '#ffd28a', 0.85);
          if (s.at.t <= 0) { g.moonStrike(s.at.x, s.at.z); s.at = null; }
        } else { s.comet -= dt; if (s.comet <= 0) { s.comet = 8; s.at = { x: g.mech.pos.x, z: g.mech.pos.z, t: 2 }; } }
        const who = g.pilot && !g.pilot.dead ? g.pilot.pos : g.mech.pos;
        if (Math.hypot(who.x - s.ship.x, who.z - s.ship.z) < 70) { s.phase = 'leave'; s.t = 0; g.hud.alert('LEAVING EARTH...', 4, true); g.nav.say('bhLeave', 'You made it! Hold on. Every ship is lifting off. Goodbye, Earth.', 3, 0); audio.play('uiBig'); }
      } else if (s.phase === 'leave') {
        g.shake(1, g.mech.pos);
        if (Math.random() < 0.5) g.fx.glow(g.mech.pos.clone().add({ x: (Math.random() - 0.5) * 200, y: 20 + Math.random() * 200, z: (Math.random() - 0.5) * 200 }), new THREE.Color('#ffffff'), 60, 0.5);
        if (s.t >= 4) { s.phase = 'gone'; s.t = 0; }
      }
    },
    goal: (g, s) => (s.phase === 'come' ? 'A black hole is coming!' : s.phase === 'lasers' ? 'The tripods are firing at the black hole!' : s.phase === 'nuke' ? 'Nuke away! Will it work?' : s.phase === 'run' ? `Get to the Venture Stars at the blue light! (${Math.round(Math.hypot(g.mech.pos.x - s.ship.x, g.mech.pos.z - s.ship.z))} m)` : 'Leaving Earth...'),
    done: (g, s) => s.phase === 'gone',
    failed: () => null,
    win: 'Nobody could stop the black hole. But everybody got away: people, Jaegers, tripods and friendly kaiju, all together. Welcome to Pandora.',
  },
  // ================================================================== CHAPTER 5: PANDORA
  // Patrick, 2026-11-28: "Rest of the campaign is on Pandora. Make space buildings." Bad guys: he first said the
  // Na'vi from the Avatar films, which we cannot copy, so he invented his own people instead: THE KREE-LIN, blue,
  // who "have tamed Pandora's titans". The missions, the building-by-walking and the Chief are Claude's calls.
  {
    title: 'A New Home',
    startAt: (g) => { const c = g.city.places.base; return { x: c.x + 60, z: c.z + 170 }; }, // the flat ground on the Pandora map
    part: 15, pandora: true, truce: true, scouts: 3, walkers: 1, allies: ['tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'CHAPTER 5: PANDORA. We made it. Two suns, crystal trees, and a whole new planet. First we need somewhere to live: walk to each blue light and a space building will go up there. Keep your space helmet on: humans cannot breathe the air here. And be careful. We might not be the only ones on Pandora...',
    start(g, s) {
      const m = g.mech.pos, B = g.city.bound - 250;
      const c = g.city.places.base;
      s.sites = ['pad', 'dome', 'dome'].map((kind, i) => { const a = i * 2.4, d = i === 0 ? 0 : 130 + (i % 3) * 70; const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; return { kind, x, z, beacon: g.addBeacon(x, z, '#38a8ff'), done: false }; });
      s.built = 0; s.phase = 'build'; s.t = 0;
      g.hud.alert('WELCOME TO PANDORA', 6, true);
      g.nav.say('pandoraHome', 'Welcome to Pandora, pilot. Walk to each blue light and the builders will put up a space building there.', 3, 0);
    },
    tick(g, s, dt) {
      s.t += dt;
      if (s.phase === 'build') {
        const who = g.pilot && !g.pilot.dead ? g.pilot.pos : g.mech.pos;
        for (const site of s.sites) if (!site.done && Math.hypot(who.x - site.x, who.z - site.z) < 70) {
          site.done = true; s.built++; g.scene.remove(site.beacon); g.addSpaceBuilding(site.kind, site.x, site.z);
          g.hud.alert(site.kind === 'pad' ? 'LANDING PAD BUILT' : site.kind === 'dome' ? 'GLASS DOME BUILT' : 'RADIO TOWER BUILT', 3);
        }
        if (s.built >= 3) { s.phase = 'rest'; s.t = 0; g.buildSpaceBase(g.city.places.base.x, g.city.places.base.z, 3); g.nav.say('baseDone', 'The builders are putting up the rest of the base. It is starting to look like home!', 3, 0); }
      } else if (s.phase === 'rest') {
        if (s.t >= 8) { s.phase = 'rider'; s.t = 0; s.need = (g.stats.titans || 0) + 1; g.spawnTamedTitan(); g.nav.say('kreeFirst', 'Something huge is coming, and there is somebody RIDING it! A blue rider with a crystal helmet. They are called the Kree-Lin. They have tamed the titans of Pandora, and they do not want us here!', 3, 0); }
      }
    },
    goal: (g, s) => (s.phase === 'build' ? `Walk to the blue lights to build the base (${s.built}/3)` : s.phase === 'rest' ? 'The base is going up!' : 'Beat the Kree-Lin rider and its titan'),
    done: (g, s) => s.phase === 'rider' && (g.stats.titans || 0) >= s.need && noneComing(g),
    failed: () => null,
    win: 'The base is built, and the first rider is beaten. But that was only a scout. The Kree-Lin know we are here now.',
  },
  {
    title: 'The Kree-Lin',
    startAt: (g) => { const c = g.city.places.base; return { x: c.x + 60, z: c.z + 170 }; }, // the flat ground on the Pandora map
    part: 15, pandora: true, truce: true, scouts: 3, walkers: 1, allies: ['uber', 'tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'The Kree-Lin are coming for our base, riding their tamed Pandora Titans. Stay near the space buildings and beat every rider they send!',
    start(g, s) {
      const c = g.city.places.base; g.buildSpaceBase(c.x, c.z);
      s.need = Math.max(1, Math.min(6, Math.round(+KREE_LIN.titans) || 3)); s.sent = 0; s.wait = 6; s.base = (g.stats.titans || 0);
    },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.sent < s.need && s.wait <= 0 && living(g).length < 1) { s.sent++; s.wait = 8; g.spawnTamedTitan(); }
    },
    goal: (g, s) => `Defend the base! Beat the Kree-Lin riders (${Math.min(s.need || 0, (g.stats.titans || 0) - (s.base || 0))}/${s.need || 0})`,
    done: (g, s) => s.sent >= s.need && (g.stats.titans || 0) - s.base >= s.need && noneComing(g),
    failed: () => null,
    win: 'The base is safe. But the riders are not finished. Their Chief is coming, on the biggest titan on Pandora.',
  },
  {
    title: 'The Titan Tamers',
    startAt: (g) => { const c = g.city.places.base; return { x: c.x + 60, z: c.z + 170 }; }, // the flat ground on the Pandora map
    part: 15, pandora: true, truce: true, scouts: 4, walkers: 1, allies: ['uber', 'titan', 'tank', 'gatling'], allyFrames: ['titan', 'ranger', 'titan', 'scout'],
    brief: 'The Kree-Lin Chief is here, riding the biggest titan on Pandora, with two more riders beside it. Beat the Chief and the Kree-Lin will have to let us stay!',
    start(g, s) {
      const c = g.city.places.base; g.buildSpaceBase(c.x, c.z);
      s.phase = 0; s.wait = 5; s.base = (g.stats.titans || 0);
    },
    tick(g, s, dt) {
      s.wait -= dt;
      if (s.wait > 0 || living(g).length >= 1) return;
      if (s.phase < 2) { s.phase++; s.wait = 8; g.spawnTamedTitan(); }
      else if (s.phase === 2) { s.phase = 3; s.chief = g.spawnTamedTitan(true); g.nav.say('kreeChief', 'The Kree-Lin Chief! That is the biggest titan on Pandora. Everybody together: Jaegers, tripods, all of us!', 3, 0); }
    },
    goal: (g, s) => (s.phase < 3 ? `Beat the Chief's riders (${Math.min(2, (g.stats.titans || 0) - (s.base || 0))}/2)` : 'Beat the KREE-LIN CHIEF'),
    done: (g, s) => s.phase === 3 && s.chief && s.chief.dead && noneComing(g),
    failed: () => null,
    win: 'The Chief has been beaten! The great titan sits down, and the Chief climbs off and looks at you for a long time. Pandora is big enough for everyone... is it not?',
  },
  // ================================================================== CHAPTER 6: THE BLACK HOLE COMES BACK
  // Patrick, 2026-11-28: "The black hole comes closer each mission. At mission 2 it gets revealed, so Kree-Lin
  // team up to search for a new home." Scared wild titans, Void Kaiju, the star stones and the 4 missions are
  // Claude's calls. The new home, reached at the end of the last mission, is HUNDUN: Patrick named it.
  {
    title: 'Something Is Wrong',
    startAt: (g) => { const c = g.city.places.base; return { x: c.x + 60, z: c.z + 170 }; },
    part: 16, pandora: true, truce: true, scouts: 3, walkers: 1, allies: ['tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'CHAPTER 6. Something is wrong on Pandora. The ground keeps shaking, and the wild titans are running in a panic, straight at our base. Stop three of them. What could scare a titan that much?',
    start(g, s) { const c = g.city.places.base; g.buildSpaceBase(c.x, c.z); s.sent = 0; s.wait = 6; s.base = g.stats.titans || 0; s.q = 9; },
    tick(g, s, dt) {
      s.q -= dt; if (s.q <= 0) { s.q = 7 + Math.random() * 5; g.shake(1.1, g.mech.pos); audio.play('rumble'); }
      s.wait -= dt;
      if (s.sent < 3 && s.wait <= 0 && living(g).length < 1) { s.sent++; s.wait = 8; const k = g.spawnPlanetTitan('Pandora', '#3ac8b0'); k.name = 'Scared Titan'; }
    },
    goal: (g, s) => `Stop the scared wild titans (${Math.min(3, (g.stats.titans || 0) - (s.base || 0))}/3)`,
    done: (g, s) => s.sent >= 3 && (g.stats.titans || 0) - s.base >= 3 && noneComing(g),
    failed: () => null,
    win: 'The titans are calm again. But they were not attacking us. They were running AWAY from something. Even the Kree-Lin are staring up at the sky.',
  },
  {
    title: 'The Black Hole Returns',
    startAt: (g) => { const c = g.city.places.base; return { x: c.x + 60, z: c.z + 170 }; },
    part: 16, pandora: true, truce: true, scouts: 3, walkers: 1, allies: ['uber', 'tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'Two Kree-Lin riders are charging the base again. Beat them... and then look up. Something is happening to the stars.',
    start(g, s) { const c = g.city.places.base; g.buildSpaceBase(c.x, c.z); s.phase = 'riders'; s.sent = 0; s.wait = 5; s.base = g.stats.titans || 0; s.t = 0; s.vbase = g.stats.stars || 0; },
    tick(g, s, dt) {
      s.t += dt; s.wait -= dt;
      if (s.phase === 'riders') {
        if (s.sent < 2 && s.wait <= 0 && living(g).length < 1) { s.sent++; s.wait = 8; g.spawnTamedTitan(); }
        if (s.sent >= 2 && (g.stats.titans || 0) - s.base >= 2 && noneComing(g)) {
          s.phase = 'reveal'; s.t = 0;
          g.showBlackHole(1); g.blackHole.k = 0.02;
          g.hud.alert('THE BLACK HOLE! IT FOLLOWED US!', 7, true);
          g.nav.say('bhBack', 'Oh no. Look at the sky. The black hole. It followed us all the way to Pandora! THAT is what scared the titans.', 3, 0);
        }
      } else if (s.phase === 'reveal') {
        g.blackHole.k = Math.min(0.5, 0.02 + s.t * 0.08); g.shake(0.4, g.mech.pos);
        if (s.t >= 8) {
          s.phase = 'team'; s.t = 0; s.wait = 6; s.sent = 0;
          const n = Math.max(1, Math.min(4, Math.round(+BLACK_HOLE.kreeFriends) || 2));
          for (let i = 0; i < n; i++) g.spawnKreeFriend();
          g.hud.alert('THE KREE-LIN ARE TEAMING UP WITH US!', 6, true);
          g.nav.say('kreeTeam', 'The Kree-Lin Chief is riding up... and not attacking. The black hole will eat their home too. They want to team up! The riders with the blue halo are on our side now.', 3, 0);
        }
      } else if (s.phase === 'team') {
        g.blackHolePull();
        if (s.sent < 3 && s.wait <= 0 && living(g).length < 1) { s.sent++; s.wait = 8; g.spawnVoidKaiju(s.sent === 3 ? 4 : 3); }
      }
    },
    goal: (g, s) => (s.phase === 'riders' ? `Beat the Kree-Lin riders (${Math.min(2, (g.stats.titans || 0) - (s.base || 0))}/2)` : s.phase === 'reveal' ? 'LOOK AT THE SKY!' : `Fight the Void Kaiju WITH the Kree-Lin (${Math.min(3, (g.stats.stars || 0) - (s.vbase || 0))}/3)`),
    done: (g, s) => s.phase === 'team' && s.sent >= 3 && (g.stats.stars || 0) - s.vbase >= 3 && noneComing(g),
    failed: () => null,
    win: 'Humans and Kree-Lin, on the same side. The Chief says there are old star stones on Pandora that show the way to other worlds. We have to find them before the black hole gets here.',
  },
  {
    title: 'The Star Stones',
    startAt: (g) => { const c = g.city.places.base; return { x: c.x + 60, z: c.z + 170 }; },
    part: 16, pandora: true, truce: true, scouts: 3, walkers: 1, hole: 2, allies: ['uber', 'tank'], allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'The black hole is closer. The Kree-Lin know of three old star stones near the Blue Lake. Walk to each purple light with your Kree-Lin friends and wake the stone up. Together the stones will show the way to a new home. Watch out: Void Kaiju are falling out of the black hole.',
    start(g, s) {
      const c = g.city.places.base, L = g.city.places.lake; g.buildSpaceBase(c.x, c.z);
      const n = Math.max(1, Math.min(4, Math.round(+BLACK_HOLE.kreeFriends) || 2)); for (let i = 0; i < n; i++) g.spawnKreeFriend();
      s.stones = [[c.x - 360, c.z - 280], [L.x + 200, L.z + 640], [c.x + 600, c.z - 400]].map(([x, z]) => ({ x, z, beacon: g.addBeacon(x, z, '#c07dff'), done: false }));
      s.found = 0; s.wait = 12;
    },
    tick(g, s, dt) {
      g.blackHolePull();
      const who = g.pilot && !g.pilot.dead ? g.pilot.pos : g.mech.pos;
      for (const st of s.stones) if (!st.done && Math.hypot(who.x - st.x, who.z - st.z) < 70) {
        st.done = true; s.found++; g.scene.remove(st.beacon); g.addBeacon(st.x, st.z, '#fff2a8');
        g.fx.ring({ x: st.x, y: g.city.groundAt(st.x, st.z) + 2, z: st.z }, 6, 120, 1.2, '#fff2a8', 0.9); audio.play('uiBig');
        g.hud.alert(`STAR STONE ${s.found} OF 3 IS AWAKE`, 4);
        if (s.found < 3) g.spawnVoidKaiju(3);
      }
      s.wait -= dt;
      if (s.found < 3 && s.wait <= 0 && living(g).length < 1) { s.wait = 30; g.spawnVoidKaiju(3); }
    },
    goal: (g, s) => (s.found < 3 ? `Walk to the purple lights and wake the star stones (${s.found}/3)` : 'Beat the last Void Kaiju'),
    done: (g, s) => s.found >= 3 && noneComing(g),
    failed: () => null,
    win: 'All three star stones are glowing, and their light is drawing a map across the sky. There IS another world out there. Now we have to get everyone onto the ships.',
  },
  {
    title: 'Leaving Pandora',
    startAt: (g) => { const c = g.city.places.base; return { x: c.x + 60, z: c.z + 170 }; },
    part: 16, pandora: true, truce: true, scouts: 3, walkers: 1, hole: 4, allies: ['uber', 'titan', 'tank', 'gatling'], allyFrames: ['titan', 'ranger', 'scout'], ending: 'search',
    brief: 'The black hole is almost here. Everybody is getting on the Venture Stars: humans, Kree-Lin, and all the titans too. Protect the landing pad until everyone is on board. Void Kaiju are pouring out of the black hole!',
    start(g, s) {
      const c = g.city.places.base; g.buildSpaceBase(c.x, c.z);
      const n = Math.max(1, Math.min(4, Math.round(+BLACK_HOLE.kreeFriends) || 2)); for (let i = 0; i < n; i++) g.spawnKreeFriend();
      s.load = 0; s.wait = 8; s.sent = 0; s.gone = false;
    },
    tick(g, s, dt) {
      g.blackHolePull();
      if (g.blackHole) g.blackHole.k = Math.min(3.4, g.blackHole.k + dt * 0.012);
      if (s.load < 1) s.load = Math.min(1, s.load + dt / 80);
      s.wait -= dt;
      if (s.load < 1 && s.wait <= 0 && living(g).length < 2) { s.sent++; s.wait = 11; g.spawnVoidKaiju(s.sent % 3 === 0 ? 4 : 3); }
      if (s.load >= 1 && !s.gone) { s.gone = true; g.hud.alert('EVERYONE IS ON BOARD! GO!', 5, true); for (const k of g.kaijus) if (k.star && !k.dead) k.takeDamage(1e7, k.pos.clone(), null); }
    },
    goal: (g, s) => (s.load >= 1 ? 'Everyone is on board!' : `Protect the landing pad while everyone gets on the ships (${Math.floor((s.load || 0) * 100)}%)`),
    done: (g, s) => s.gone && noneComing(g),
    failed: () => null,
    win: 'Everyone got out: humans, Kree-Lin, titans, tripods and Jaegers, all on the Venture Stars together. And the star stones were right: there is a new home. Its name is Hundun.',
  },
  // ================================================================== CHAPTER 7: HUNDUN (15 missions)
  // Patrick, 2026-11-28: "More campaign for Hundun. Humans took one year to make anti black hole ring. Humans
  // made antimatter to shoot the black hole." "Make 15 missions." The 15 missions and their order are Claude's
  // calls. They are built from a few kinds (hRing, hHunt, hWalk, hCarry, hPercent) at the bottom of this file.
  hWalk({ title: 'Landing on Hundun', town: false, allies: ['tank', 'gatling'],
    brief: 'CHAPTER 7: HUNDUN. A world of golden sand, with a golden lake. This is home now, for humans AND Kree-Lin. Walk to the three blue lights to put up New Hope Town. Keep your space helmet on until the scientists have tested the air!',
    sites: (g) => { const c = g.city.places.base; return [[c.x, c.z, 'pad'], [c.x + 170, c.z + 110, 'dome'], [c.x - 150, c.z + 150, 'dome']]; },
    color: '#38a8ff', arrive(g, s, site) { g.addSpaceBuilding(site[2], site[0], site[1]); g.hud.alert(site[2] === 'pad' ? 'LANDING PAD BUILT' : 'GLASS DOME BUILT', 3); },
    after(g) { const c = g.city.places.base; g.buildSpaceBase(c.x, c.z, 3); }, enemy: 'wild', each: false, tail: 1,
    goalText: 'Walk to the blue lights to build New Hope Town', win: 'New Hope Town is standing. Humans and Kree-Lin, one town, on a brand new world.' }),
  hHunt({ title: 'Sand Worms', friends: true, n: 3, kind: 'wild', cat: (i) => (i === 3 ? 4 : 3), allies: ['tank', 'gatling'],
    brief: 'Hundun is a sand planet, and something lives IN the sand: giant sand worms. They burst up out of the ground with their mouths wide open. The Kree-Lin riders will help you. Beat three of them.',
    goalText: 'Beat the sand worms', win: 'The worms have gone back under the sand. The Kree-Lin say they could tame these too, one day.' }),
  hWalk({ title: 'A Year of Work', friends: true, allies: ['tank', 'gatling'],
    brief: 'The black hole ate the Earth and Pandora. It WILL come here too. The scientists have a plan: an Anti Black Hole Ring. It will take a whole year to build. First, find three places with the right metal. Walk to the purple lights.',
    sites: (g) => { const c = g.city.places.base, L = g.city.places.lake; return [[c.x + 420, c.z - 330], [L.x - 100, L.z - 620], [c.x - 560, c.z - 300]]; },
    color: '#c07dff', arrive(g, s) { g.hud.alert(`RING METAL FOUND (${s.found}/3)`, 3); }, enemy: 'wild', each: true,
    goalText: 'Walk to the purple lights to find ring metal', win: 'Enough metal for the whole ring. The building starts tomorrow, and it will take a year.' }),
  hRing({ title: 'Ring: The First Quarter', from: 0, to: 0.25, secs: 55, kind: 'wild', allies: ['tank', 'gatling'],
    brief: 'Three months later. The Anti Black Hole Ring is going up beside the town, one piece at a time. Sand worms keep coming up under the builders. Protect them until the first quarter is finished!',
    win: 'One quarter of the ring is standing. Nine months to go.' }),
  hRing({ title: 'Ring: Halfway', from: 0.25, to: 0.5, secs: 60, kind: 'wild', allies: ['uber', 'tank'],
    brief: 'Six months in. Half a ring. The sand worms are getting braver, and the Kree-Lin have noticed something: the stars in one part of the sky are going out.',
    win: 'Half the ring is built. But the Kree-Lin keep pointing at that dark patch of sky.' }),
  {
    title: 'It Found Us', ...HUN(['uber', 'tank', 'gatling']),
    brief: 'The dark patch in the sky is getting bigger. Two sand worms are attacking, but keep one eye on the sky...',
    start(g, s) { hCommon(g, s, { friends: true, ring: 0.5 }); s.phase = 'wild'; s.t = 0; },
    tick(g, s, dt) {
      s.t += dt;
      if (s.phase === 'wild') {
        hWave(g, s, dt, { total: 2, kind: 'wild' });
        if (s.sent >= 2 && killed(g, s) >= 2 && noneComing(g)) { s.phase = 'reveal'; s.t = 0; g.showBlackHole(1); g.blackHole.k = 0.02; g.hud.alert('THE BLACK HOLE HAS FOUND HUNDUN!', 7, true); g.nav.say('bhHundun', 'There it is. The black hole. It has found us again, and the ring is only half built. We have to hurry!', 3, 0); }
      } else if (s.phase === 'reveal') {
        g.blackHole.k = Math.min(0.5, 0.02 + s.t * 0.08); g.shake(0.4, g.mech.pos);
        if (s.t >= 7) { s.phase = 'void'; s.b0 = g.stats.stars || 0; s.sent = 0; s.w = 4; }
      } else hWave(g, s, dt, { total: 3 });
    },
    goal: (g, s) => (s.phase === 'wild' ? `Beat the sand worms (${Math.min(2, killed(g, s))}/2)` : s.phase === 'reveal' ? 'LOOK AT THE SKY!' : `Beat the Void Kaiju (${Math.min(3, killed(g, s))}/3)`),
    done: (g, s) => s.phase === 'void' && s.sent >= 3 && killed(g, s) >= 3 && noneComing(g),
    failed: () => null,
    win: 'The black hole is here, and Void Kaiju are falling out of it. Half a ring will not stop it. Build faster!',
  },
  hRing({ title: 'Ring: Three Quarters', from: 0.5, to: 0.75, secs: 60, hole: 1.6, allies: ['uber', 'tank', 'gatling'],
    brief: 'Nine months in, and the black hole is closer. Void Kaiju keep falling near the ring. Protect the builders!',
    win: 'Three quarters of the ring. One more piece.' }),
  hRing({ title: 'The Ring Is Finished', from: 0.75, to: 1, secs: 65, hole: 2.1, alive: 2, allies: ['uber', 'titan', 'tank'],
    brief: 'One whole year. The last piece of the Anti Black Hole Ring is going up today. The black hole knows it. Hold them off until the circle is closed!',
    win: 'THE RING IS FINISHED! One year of work. But a ring is no use with nothing to shoot through it.' }),
  hPercent({ title: 'The Antimatter Lab', ring: 1, hole: 2.4, lab: true, secs: 70, allies: ['uber', 'tank', 'gatling'],
    brief: 'The ring needs antimatter: the only thing a black hole cannot swallow. The scientists have built an Antimatter Lab beside the town. Protect it while it makes the very first batch.',
    goalText: 'Protect the lab while it makes antimatter', win: 'The first antimatter is ready, glowing pink in its tanks. Now somebody has to carry it to the ring. Very, very carefully.' }),
  hCarry({ title: 'Carry the Antimatter', ring: 1, hole: 2.7, n: 2, allies: ['uber', 'tank', 'gatling'],
    brief: 'Antimatter goes BOOM if you drop it. Walk to the lab (pink light), pick up a tank, and carry it to the ring (blue light). Do it twice. Void Kaiju will try to stop you.',
    win: 'Two tanks loaded. The scientists say the ring needs five.' }),
  hHunt({ title: 'Void Storm', friends: true, ring: 1, lab: true, hole: 3.1, n: 5, alive: 2, cat: (i) => (i % 2 ? 3 : 4), rocks: true, allies: ['uber', 'titan', 'tank', 'gatling'],
    brief: 'The black hole is throwing everything at us: five Void Kaiju and a rain of space rocks. Watch for the rings on the ground, and keep them away from the ring and the lab!',
    goalText: 'Beat the Void Kaiju and dodge the space rocks', win: 'The storm is over. The ring and the lab are both still standing.' }),
  hCarry({ title: 'More Antimatter', ring: 1, hole: 3.5, n: 3, alive: 2, allies: ['uber', 'titan', 'tank'],
    brief: 'Three more tanks and the ring is fully loaded. The black hole is so close now that the ground shakes all the time. Lab to ring, three times. Go!',
    win: 'Five tanks of antimatter. The ring is loaded. All it needs now is time to charge.' }),
  {
    title: 'The Void Titan', ...HUN(['uber', 'titan', 'tank', 'gatling'], 4), hole: 3.9,
    brief: 'Something enormous is climbing out of the black hole: the VOID TITAN, the biggest thing it has ever made. If it reaches the ring, a year of work is gone. Everybody together!',
    start(g, s) { hCommon(g, s, { friends: true, ring: 1, lab: true }); s.t = 0; s.boss = null; },
    tick(g, s, dt) {
      s.t += dt; g.blackHolePull();
      if (!s.boss && s.t >= 6) {
        const k = s.boss = g.spawnVoidKaiju(5);
        k.name = 'VOID TITAN'; k.maxHp = k.hp = Math.round(k.hp * 2.2); k.dmg *= 1.3; k.scale *= 1.6; k.root.scale.setScalar(k.scale); k.radius = k.model.radius * k.scale; k.height = k.model.height * k.scale;
        g.hud.alert('THE VOID TITAN!', 6, true); g.nav.say('voidTitan', 'The VOID TITAN! Look at the size of it. Do not let it reach the ring!', 3, 0);
      }
    },
    goal: (g, s) => (s.boss ? 'Beat the VOID TITAN' : 'Something is coming out of the black hole...'),
    done: (g, s) => s.boss && s.boss.dead && noneComing(g),
    failed: () => null,
    win: 'The Void Titan is down! Nothing bigger is coming. It is time to switch the ring on.',
  },
  hPercent({ title: 'Charge the Ring', ring: 1, lab: true, hole: 4.4, secs: 0, charge: true, alive: 2, allies: ['uber', 'titan', 'tank', 'gatling'],
    brief: 'The Anti Black Hole Ring is charging up. Watch the inside of the ring fill with pink light. The black hole is sending everything it has left. Protect the ring until it reaches 100%!',
    goalText: 'Protect the ring while it charges', win: 'The ring is fully charged, and it is humming so loudly you can feel it in your teeth. One more job: FIRE.' }),
  {
    title: 'Fire the Ring!', ...HUN(['uber', 'titan', 'tank', 'gatling'], 4), hole: 5,
    brief: 'This is the moment a whole year was for. The black hole fills the sky. Hold on for a few more seconds while the scientists aim... and then the Anti Black Hole Ring fires its antimatter straight into it.',
    start(g, s) { hCommon(g, s, { friends: true, ring: 1, lab: true }); g.ringCharge(1); s.phase = 'aim'; s.t = 0; },
    tick(g, s, dt) {
      s.t += dt;
      if (s.phase === 'aim') {
        hWave(g, s, dt, { alive: 2, cat: () => 4 });
        if (s.t >= 25) { s.phase = 'fire'; s.t = 0; s.k0 = g.blackHole.k; g.hud.alert('FIRE THE RING!', 5, true); g.nav.say('ringFire', 'Antimatter away! Straight through the ring and into the black hole. GO GO GO!', 3, 0); }
      } else if (s.phase === 'gone') {
        // after the supernova: the core makes a new Earth, and then the owner of the giant hand arrives
        if (s.step === 0 && s.t >= 8) { s.step = 1; g.newEarth(); g.nav.say('newEarth', 'Wait. Look where the black hole was. Its core is glowing blue and green. It is turning into... a NEW EARTH! The Earth is back!', 3, 0); }
        if (s.step === 1 && s.t >= 17) { s.step = 2; const name = g.giantComes(); g.nav.say('giant', `Oh no. Something is rising over the edge of the world. That hand... it is the hand that crushed the planets! ${name} has come, and it wants to EAT Hundun!`, 3, 0); }
      } else if (s.phase === 'fire') {
        g.ringFire(); g.blackHolePull();
        g.blackHole.k = Math.max(0.03, s.k0 * (1 - s.t / 8)); // it shrinks, and shrinks...
        if (s.t >= 8) { s.phase = 'gone'; s.t = 0; g.blackHoleGone(); s.step = 0; g.ringCharge(0); clearVoid(g); g.nav.say('bhGone', 'SUPERNOVA! The antimatter made the black hole blow up like a giant star! Look at the sky! It is GONE. You did it. Humans, Kree-Lin, titans, tripods and Jaegers, all together. Hundun is safe!', 3, 0); }
      }
    },
    goal: (g, s) => (s.phase === 'aim' ? `Hold on while they aim the ring (${Math.max(0, Math.ceil(25 - s.t))})` : s.phase === 'fire' ? 'THE RING IS FIRING!' : s.step === 2 ? 'IT HAS COME TO EAT HUNDUN!' : s.step === 1 ? 'A NEW EARTH!' : 'SUPERNOVA!'),
    done: (g, s) => s.phase === 'gone' && s.step === 2 && s.t >= 30,
    failed: () => null,
    win: 'The black hole went supernova, and its core made a NEW EARTH. But Unkhon, the giant with the hand, is here now, and it is hungry. It has come to eat Hundun...',
  },
  // ================================================================== CHAPTER 8: REALITY'S CALLING, PART 1 (10 missions)
  // Patrick, 2026-12-05: "A desperate call to other realities to help defeat the titan, so titanfall and capital ships
  // with other ships will transport the other realities." Who comes: "custom mechs and smaller mechs." Unkhon's
  // monsters: "wait and see" (so they are a surprise: Gulpers). The chapter is 9 parts of 10 missions, and Unkhon
  // is beaten at the end of part 9. This is part 1. The order of these missions is Claude's call.
  rPercent({ title: 'The Desperate Call', called: false, secs: 60, color: '#c07dff', allies: ['uber', 'tank'],
    brief: "CHAPTER 8: REALITY'S CALLING. Unkhon fills the sky, and he is hungry. Nobody in this reality is big enough to stop him. The scientists have one idea: a desperate call, sent out to OTHER realities. Protect the Call Tower (purple light) while it sends the message!",
    goalText: 'Protect the Call Tower while it sends the call', doneText: 'THE CALL HAS BEEN SENT!',
    win: 'The call went out into every reality there is. Now we wait, and hope somebody answers.' }),
  rWalk({ title: 'Is Anyone Out There?', called: false, color: '#38a8ff', sites: [[420, -330], [-560, -300], [-150, 520]], allies: ['uber', 'tank'],
    brief: 'No answer yet. The call needs to be louder. Walk to the three blue lights and switch on the big antennas. Unkhon will spit Gulpers at you!',
    arrive(g, s) { g.hud.alert(`ANTENNA ON (${s.found}/3)`, 3); },
    goalText: 'Walk to the blue lights to switch on the antennas', win: 'All three antennas are on. And listen... something is answering!' }),
  {
    title: 'Titanfall', ...RC({ called: false, allies: ['uber', 'tank', 'gatling'] }),
    brief: 'SOMEBODY ANSWERED! Look up: mechs from other realities are falling out of the sky. TITANFALL! Keep the Gulpers busy while they land.',
    start(g, s) { rCommon(g, s); g.scouts.deploy(0, 1, ['scout'], { total: helpers(), small: smalls() }); s.drop = 4; s.dropped = 0; },
    tick(g, s, dt) {
      rWave(g, s, dt, { total: 4, alive: 1 });
      s.drop -= dt;
      if (s.drop <= 0 && s.dropped < helpers()) {
        s.drop = 7; s.dropped++; g.scouts.want++;
        const m = g.scouts.add(200);
        g.hud.alert(`TITANFALL: ${m.name.toUpperCase()}`, 3, true); audio.play('uiBig');
        if (s.dropped === 1) g.nav.say('titanfall', `TITANFALL! That is ${m.name}. A mech from a whole other reality. Every one of them is built differently!`, 3, 0);
      }
    },
    goal: (g, s) => `Beat the Gulpers while the reality mechs land (${Math.min(4, killed(g, s))}/4) · mechs landed: ${s.dropped || 0}/${helpers()}`,
    done: (g, s) => s.sent >= 4 && killed(g, s) >= 4 && s.dropped >= helpers() && noneComing(g),
    failed: () => null,
    win: 'The reality mechs are here! Big ones, strange ones, and little ones. They came because we called.',
  },
  rHunt({ title: 'Small But Mighty', allSmall: true, n: 4, allies: ['tank', 'gatling'],
    brief: 'Some realities build their mechs SMALL. Little, fast and brave. Today the small mechs are with you. Beat four Gulpers together!',
    goalText: 'Beat the Gulpers with the small mechs', win: 'Small but mighty! The Gulpers never saw them coming.' }),
  rPercent({ title: 'The Portal Opens', secs: 50, color: '#7dffea', allies: ['uber', 'tank'],
    brief: 'The scientists of another reality are opening a PORTAL in the sky. Something big is coming through it. Protect the Portal Machine (light blue light) while it opens!',
    begin(g) { g.openPortal(); }, goalText: 'Protect the Portal Machine', doneText: 'THE CAPITAL SHIPS ARE COMING THROUGH!',
    end(g) { g.capitalShips(3); },
    win: 'Three CAPITAL SHIPS from three other realities, hanging in the sky over Hundun. And they are full of mechs.' }),
  rPercent({ title: 'Unload the Ships', ships: 3, secs: 55, color: '#ffe14a', allies: ['uber', 'tank', 'gatling'],
    brief: 'The capital ships are dropping their mechs at the landing pad (yellow light). Protect the pad while they unload. Unkhon is NOT happy about this.',
    each(g, s, p) { if (p > (s.nd || 0) + 0.25 && (s.nd = (s.nd || 0) + 0.25)) { g.scouts.want++; const m = g.scouts.add(160); g.hud.alert(`TITANFALL: ${m.name.toUpperCase()}`, 3); } },
    goalText: 'Protect the landing pad while the ships unload', doneText: 'EVERY MECH IS UNLOADED!',
    win: 'The army of realities is getting bigger. Unkhon is watching us.' }),
  rHunt({ title: "Unkhon's Fist", ships: 3, n: 4, fist: true, allies: ['uber', 'tank'],
    brief: "Unkhon is angry. He is punching down at Hundun with his giant fist! Watch for the RED rings on the ground and MOVE. Beat four Gulpers too.",
    goalText: "Dodge Unkhon's fist and beat the Gulpers", win: "Unkhon's fist missed every time. He is starting to look worried." }),
  rHunt({ title: 'Gulper Storm', ships: 3, n: 6, alive: 2, cat: (i) => (i % 2 ? 3 : 4), allies: ['uber', 'titan', 'tank', 'gatling'],
    brief: 'Unkhon opens his mouth WIDE, and Gulpers pour out. Six of them! Every reality fights together. Go!',
    goalText: 'Beat the Gulper storm', win: 'Six Gulpers down. Mechs from five realities cheering on the sand.' }),
  rPercent({ title: 'Ships Open Fire', ships: 3, secs: 45, fire: true, color: '#7dffea', allies: ['uber', 'titan', 'tank'],
    brief: 'The capital ships are turning their giant guns toward Unkhon! Keep the Gulpers off the Ship Control Station (light blue light) while they FIRE.',
    goalText: 'Protect the Ship Control Station while the ships fire at Unkhon', doneText: 'DIRECT HITS ON UNKHON!',
    win: 'Unkhon roared so loud the sand jumped. He is hurt. But he is not beaten. Not even close.' }),
  // Patrick: "The Godzilla realities sneak in." "Starzilla has a catonic breath ... to cause trouble." Starzilla is
  // Patrick's own giant star lizard. His numbers are STARZILLA in src/patrick.js.
  {
    title: 'Starzilla Sneaks In', ...RC({ ships: 3, allies: ['uber', 'titan', 'tank'] }),
    brief: 'The capital ships keep firing at Unkhon. Keep the Gulpers away... and keep an eye on the portal. Something is flickering in there that nobody invited.',
    start(g, s) { rCommon(g, s); s.phase = 'gulp'; s.t = 0; s.boss = null; },
    tick(g, s, dt) {
      s.t += dt;
      if (s.phase === 'gulp') {
        rWave(g, s, dt, { total: 3, fire: true });
        if (s.sent >= 3 && killed(g, s) >= 3 && noneComing(g)) { s.phase = 'flicker'; s.t = 0; g.hud.alert('THE PORTAL IS FLICKERING...', 5, true); g.nav.say('flicker', 'Wait. The portal is flickering. Something just snuck through behind the capital ships. Something BIG.', 3, 0); }
      } else if (s.phase === 'flicker') {
        if (g.portal) g.portal.ring.rotation.z += dt * 6;
        if (s.t >= 6) { s.phase = 'zilla'; s.t = 0; s.boss = g.spawnStarzilla(false); g.nav.say('starzilla', `It is ${s.boss.name}! A giant star lizard from his own reality, and he is here to cause TROUBLE. Watch out for his ${s.boss.breathName}!`, 3, 0); }
      } else {
        g.shipsFire();
        if (s.boss.unstoppable && s.t >= 8 && !s.said) { s.said = true; g.nav.say('unstoppable', `${s.boss.name} is UNSTOPPABLE! Nothing can beat him. Just stay alive until the scientists turn the portal around and pull him back. Keep moving!`, 3, 0); }
        if (s.boss.unstoppable && !s.boss.dead && s.t >= 60) g.starzillaGone(s.boss);
      }
    },
    goal: (g, s) => (s.phase === 'gulp' ? `Beat the Gulpers (${Math.min(3, killed(g, s))}/3)` : s.phase === 'flicker' ? 'LOOK AT THE PORTAL!' : s.boss.unstoppable && !s.boss.dead ? `${s.boss.name} IS UNSTOPPABLE! Stay alive until the portal pulls him back (${Math.max(0, Math.ceil(60 - s.t))})` : s.boss.unstoppable ? 'The portal pulled him back!' : `Stop ${s.boss.name}!`),
    done: (g, s) => s.phase === 'zilla' && s.boss && s.boss.dead && noneComing(g),
    failed: () => null,
    win: 'Starzilla is down, for now. But the portal is still open, and in Starzilla\'s reality there are MORE of them. Unkhon is still in the sky. END OF PART 1.',
  },
  // ================================================================== REALITY'S CALLING, PART 2: KING STORM
  // Patrick, 2026-12-05: "make 10 more missions with the three head dragon." It works for Unkhon. "All lightning."
  // "At mission five" King Storm takes Starzilla's DNA and becomes the God Dragon (Patrick: "they don't mix"). "At the start of the chapter we
  // don't even know Starzilla is there, only a destroyed mech with a claw mark." The end: "his head gets ripped off."
  // His numbers are DRAGON in src/patrick.js. The other missions and their order are Claude's call.
  rWalk({ title: 'The Claw Mark', part: 19, ships: 3, color: '#ff8a3a', sites: [[300, -250], [520, -60], [640, 220]], allies: ['uber', 'tank'],
    brief: "REALITY'S CALLING, PART 2. A reality mech did not come back from patrol last night. Walk to the orange light and find out what happened to it.",
    begin(g) { const c = g.city.places.base; g.addWreckedMech(c.x + 300, c.z - 250); },
    arrive(g, s) {
      if (s.found === 1) { g.hud.alert('IT IS SMASHED... WITH GIANT CLAW MARKS', 5, true); g.nav.say('clawMark', 'Look at it. Three giant claw marks, right through the armor. Nothing on Hundun has claws that big. Follow the footprints!', 3, 0); }
      else g.hud.alert(`GIANT FOOTPRINT (${s.found - 1}/2)`, 3);
    },
    goalText: 'Follow the orange lights', win: 'The footprints just... stop. Whatever made them is hiding. The scientists say: keep your eyes open.' }),
  rHunt({ title: 'Storm Clouds', part: 19, ships: 3, n: 4, bolt: true, allies: ['uber', 'tank'],
    brief: 'Dark clouds are rolling in over Hundun, and the lightning is hitting in the SAME place over and over. That is not a normal storm. Watch for the blue rings and move!',
    goalText: 'Dodge the lightning and beat the Gulpers', win: 'Did anyone else hear that? Thunder... with THREE roars in it.' }),
  {
    title: 'Three Heads', ...RC({ part: 19, ships: 3, allies: ['uber', 'titan', 'tank'] }),
    brief: 'Something is coming down out of the storm. It has wings, one head, and it shoots lightning. Unkhon has sent his dragon. Strike it with your LIGHTNING (press 5, or tap the Lightning button) and see what happens... Hurt it enough and it will fly away!',
    start(g, s) { rCommon(g, s); s.t = 0; s.boss = null; },
    tick(g, s, dt) {
      s.t += dt; rWave(g, s, dt, { bolt: true, total: 0.5 });
      if (!s.boss && s.t >= 5) { s.boss = g.spawnDragon(false, null, true); g.nav.say('dragon', `It is ${s.boss.name}! It only has one head... for now. Hit it with your lightning: press 5!`, 3, 0); }
      if (s.boss && !s.boss.dead && s.boss.hp < s.boss.maxHp * 0.5) { g.flyAway(s.boss, `THE ${s.boss.name} FLEW BACK UP TO UNKHON!`); s.gone = true; }
      if (s.boss && s.boss.dead) s.gone = true; // (one giant hit can skip past half)
    },
    goal: (g, s) => (!s.boss ? 'Something is coming out of the storm...' : s.gone ? 'It flew away!' : `Hurt the ${s.boss.name} until it flies away (${Math.max(0, Math.round((1 - (s.boss.hp / s.boss.maxHp)) * 200))}%)`),
    done: (g, s) => s.gone && noneComing(g),
    failed: () => null,
    win: 'The dragon flew back up to Unkhon. It will be back. Dragons always come back.',
  },
  rHunt({ title: 'Dragon Weather', part: 19, ships: 3, n: 5, alive: 2, bolt: true, allies: ['uber', 'tank', 'gatling'],
    brief: 'The dragon is hiding in the clouds, throwing lightning down while Unkhon spits Gulpers. Five Gulpers. Keep moving!',
    goalText: 'Beat the Gulpers in the lightning storm', win: 'The storm stopped. Too quiet. Way too quiet.' }),
  {
    title: 'The God Dragon', ...RC({ part: 19, ships: 3, allies: ['uber', 'titan', 'tank', 'gatling'] }),
    brief: 'The dragon is back. But wait. Who is that walking next to it? Golden spikes. Starlight breath. It is STARZILLA! He was here all along. HE made the claw marks!',
    start(g, s) { rCommon(g, s); s.t = 0; s.phase = 'two'; },
    tick(g, s, dt) {
      s.t += dt; g.shipsFire();
      if (s.phase === 'two') {
        if (!s.d && s.t >= 4) {
          s.d = g.spawnDragon(false); s.z = g.spawnStarzilla(false);
          g.nav.say('reveal', 'It is STARZILLA! He never went home. He made the claw marks! Look, he and the dragon are fighting each other, and they shoot at whatever mech is closest!', 3, 0);
        }
        // Patrick: "they don't mix. King Storm gets Starzilla's DNA."
        if (s.d && s.t >= 22) { s.phase = 'dna'; s.t = 0; g.hud.alert(`${s.d.name} IS TAKING STARZILLA'S DNA!`, 5, true); g.nav.say('dna', `${s.d.name} bit Starzilla! It is sucking out his DNA, the starlight that makes him Starzilla! Get back!`, 3, 0); }
      } else if (s.phase === 'dna') {
        g.takeDNA(s.d, s.z, s.t);
        if (s.t >= 5 || !s.d || s.d.dead) {
          const src = s.d && !s.d.dead ? s.d : s.z, at = { x: src.pos.x, z: src.pos.z };
          if (s.d && !s.d.dead) { s.d.dead = true; s.d.removeMe = true; } // King Storm turns into...
          if (s.z && !s.z.dead) g.flyAway(s.z, 'STARZILLA RAN OFF INTO THE STORM, WEAK AND HURT!');
          s.god = g.spawnDragon(true, at); s.phase = 'god'; s.t = 0;
          g.nav.say('godDragon', `King Storm with Starzilla's DNA is the ${s.god.name}! It is too strong. Just survive until it flies back to Unkhon!`, 3, 0);
        }
      } else if (s.phase === 'god') {
        if (!s.god.dead && s.t >= 45) { g.flyAway(s.god, `THE ${s.god.name} FLEW UP TO UNKHON!`); s.gone = true; }
        if (s.god.dead) s.gone = true; // a super player beat it early: that counts too
      }
    },
    goal: (g, s) => (s.phase === 'two' ? (s.d ? 'Fight Starzilla and the dragon!' : 'Something is coming...') : s.phase === 'dna' ? 'It is taking Starzilla\'s DNA!' : s.gone ? 'It flew away!' : `SURVIVE the ${s.god.name} (${Math.max(0, Math.ceil(45 - s.t))})`),
    done: (g, s) => s.gone && noneComing(g),
    failed: () => null,
    win: 'The God Dragon is sitting on Unkhon\'s shoulder now, glowing gold and blue. Nothing in any reality has ever been this strong. We need a plan.',
  },
  rPercent({ title: 'Ships Down', part: 19, ships: 3, secs: 55, bolt: true, color: '#ffe14a', allies: ['uber', 'tank'],
    brief: 'The God Dragon blasted the capital ships with lightning on its way up. Their engineers are fixing them at the landing pad (yellow light). Protect them!',
    goalText: 'Protect the engineers fixing the ships', doneText: 'THE CAPITAL SHIPS ARE FIXED!',
    win: 'The ships are flying again. And the engineers have an idea: TRACTOR BEAMS.' }),
  {
    title: 'More Realities Answer', ...RC({ part: 19, ships: 3, allies: ['uber', 'titan', 'tank'] }),
    brief: 'The call is still going out, and MORE realities are answering. Titanfall! Beat the Gulpers while the new mechs land.',
    start(g, s) { rCommon(g, s); s.drop = 3; s.dropped = 0; },
    tick(g, s, dt) {
      rWave(g, s, dt, { total: 5, alive: 2 });
      s.drop -= dt;
      if (s.drop <= 0 && s.dropped < 3) { s.drop = 8; s.dropped++; g.scouts.want++; const m = g.scouts.add(200); g.hud.alert(`TITANFALL: ${m.name.toUpperCase()}`, 3, true); audio.play('uiBig'); }
    },
    goal: (g, s) => `Beat the Gulpers (${Math.min(5, killed(g, s))}/5) · new mechs: ${s.dropped || 0}/3`,
    done: (g, s) => s.sent >= 5 && killed(g, s) >= 5 && s.dropped >= 3 && noneComing(g),
    failed: () => null,
    win: 'The army of realities is the biggest it has ever been.',
  },
  rHunt({ title: 'Lightning and Fists', part: 19, ships: 3, n: 6, alive: 2, bolt: true, fist: true, cat: (i) => (i % 2 ? 3 : 4), allies: ['uber', 'titan', 'tank', 'gatling'],
    brief: "Unkhon is punching AND the God Dragon is throwing lightning from up on his shoulder. Red rings are fists, blue rings are lightning. Move, move, MOVE!",
    goalText: 'Dodge everything and beat the Gulpers', win: 'You dodged every single fist and every single bolt. The realities are cheering for you.' }),
  rPercent({ title: 'Tractor Beams', part: 19, ships: 3, secs: 50, fire: true, color: '#7dffea', allies: ['uber', 'titan', 'tank'],
    brief: 'The capital ships are charging their TRACTOR BEAMS. They can grab anything, even a dragon head. Protect the Ship Control Station (light blue light) while they charge!',
    goalText: 'Protect the station while the tractor beams charge', doneText: 'TRACTOR BEAMS READY!',
    win: 'The tractor beams are ready. Now the God Dragon has to come down here.' }),
  {
    title: 'Rip!', ...RC({ part: 19, ships: 3, allies: ['uber', 'titan', 'tank', 'gatling'] }),
    brief: 'Here it comes: the GOD DRAGON, down to the sand to finish us off. Hurt it, and when it is weak the capital ships will grab one of its heads with the tractor beams. Then finish it!',
    start(g, s) { rCommon(g, s); s.t = 0; s.god = null; s.ripped = false; },
    tick(g, s, dt) {
      s.t += dt; rWave(g, s, dt, { bolt: true, total: 0.5 });
      if (!s.god && s.t >= 5) s.god = g.spawnDragon(true);
      if (s.god && !s.ripped && !s.god.dead && s.god.hp < s.god.maxHp * 0.5) { s.ripped = true; g.ripHead(s.god); g.nav.say('rip', 'NOW! Tractor beams... PULL! It ripped one of its heads right off! It is weak now. Finish it!', 3, 0); }
      // Patrick: "at the end Starzilla gets frozen in ice. It's a cut scene: Starzilla gets grabbed by an ice mech, and then he turns to ice."
      if (s.god && s.god.dead && !s.down) { s.down = s.t; s.at = { x: s.god.pos.x, z: s.god.pos.z }; }
      if (s.down && !s.scene && s.t - s.down >= 3) { s.scene = true; g.startIceScene(s.at.x + 120, s.at.z + 80); }
      if (s.scene && !s.frozen && g.iceScene && g.iceScene.done) { s.frozen = s.t; try { localStorage.setItem('kbs.trophy.dragonHead', '1'); } catch (e) { /* storage blocked */ } g.hud.alert('TROPHY: THE DRAGON HEAD NOW SITS NEXT TO YOUR SPAWN ON EVERY MAP!', 6); }
    },
    goal: (g, s) => (!s.god ? 'The God Dragon is coming down...' : s.frozen ? 'Starzilla is frozen in ice!' : s.scene ? 'Watch!' : s.god.dead ? 'You did it! Wait... who is that?' : s.ripped ? `Finish the ${s.god.name}!` : `Hurt the ${s.god.name} so the tractor beams can grab a head`),
    done: (g, s) => s.frozen && s.t - s.frozen >= 4 && noneComing(g),
    failed: () => null,
    win: 'The God Dragon is down! One head is in a capital ship, and an ice mech froze Starzilla in a block of ice. Unkhon is ROARING. END OF PART 2.',
  },
  // ================================================================== REALITY'S CALLING, PART 3: BACK TO EARTH
  // Patrick, 2026-12-05: "They return to Earth." Later: "in mission 96 they find that Starzilla is still alive".
  // Only the first mission is built so far. Patrick decides what happens next.
  {
    title: 'Back to Earth', part: 20, scouts: helpers(), scoutPower: 1, allyFrames: ['titan', 'ranger', 'scout'], allies: ['uber', 'tank'],
    reality: { total: helpers(), small: smalls() },
    brief: "REALITY'S CALLING, PART 3. The capital ships fly back through the portal, and you are home: EARTH! The frozen Starzilla is in the cargo hold. But kaiju are waiting at the landing zone. Clear them out!",
    start(g, s) { s.k0 = g.stats.kills; s.sent = 0; s.w = 3; },
    tick(g, s, dt) {
      s.w -= dt;
      if (s.sent < 5 && s.w <= 0 && living(g).length < 2) { s.w = 8; s.sent++; g.queueKaiju(Math.min(4, 1 + s.sent)); }
    },
    goal: (g, s) => `Clear the landing zone (${Math.min(5, g.stats.kills - s.k0)}/5)`,
    done: (g, s) => s.sent >= 5 && g.stats.kills - s.k0 >= 5 && noneComing(g),
    failed: () => null,
    win: 'The landing zone is safe. Welcome home! The ice block with Starzilla in it is unloaded into a big lab. What happens next? Patrick decides...',
  },
  {
    // Patrick, 2026-12-05: "We piss off Unkhon so he's gone for now."
    title: 'Make Unkhon Mad', part: 20, unkhon: true, scouts: helpers(), scoutPower: 1, allyFrames: ['titan', 'ranger', 'scout'], allies: ['uber', 'tank'],
    reality: { total: helpers(), small: smalls() },
    brief: "Unkhon followed us! His giant face is in Earth's sky, and he is spitting Gulpers at us. Beat his Gulpers and make him SO mad that he leaves. Watch out for his fist!",
    start(g, s) { s.b0 = g.stats.stars || 0; s.w = 6; s.sent = 0; s.rock = 9; s.at = null; s.mad = 0; },
    tick(g, s, dt) {
      if (s.gone) return;
      rWave(g, s, dt, { fist: true, total: 4, alive: 2 });
      const mad = Math.min(4, killed(g, s));
      if (mad > s.mad) { s.mad = mad; g.shake(0.8 + mad * 0.3); audio.play('rumble'); g.hud.alert(mad < 4 ? `UNKHON IS GETTING MAD! ${mad * 25}%` : 'UNKHON IS FURIOUS!', 3, true); }
      if (s.mad >= 4 && !s.gone) {
        s.gone = true; s.at = null;
        if (g.giant) g.giant.leave = true; // his head sinks away out of the sky
        g.shake(3); audio.play('thunder'); audio.play('rumble');
        g.nav.say('unkhonGone', 'Unkhon is SO mad he is ROARING... and he is leaving! He is going to hide in a DIFFERENT GALAXY!', 3, 0);
      }
    },
    goal: (g, s) => (s.gone ? 'Unkhon fled to another galaxy!' : `Make Unkhon mad: beat his Gulpers (${Math.min(4, killed(g, s))}/4)`),
    done: (g, s) => s.gone && noneComing(g),
    failed: () => null,
    win: 'You made Unkhon so mad that he left! He is hiding in a different galaxy now. But he will be back. What happens next? Patrick decides...',
  },
  {
    // Patrick, 2026-12-05: "A giant alien spider comes to attack."
    title: 'Alien Spider', part: 20, scouts: helpers(), scoutPower: 1, allyFrames: ['titan', 'ranger', 'scout'], allies: ['uber', 'tank'],
    reality: { total: helpers(), small: smalls() },
    brief: 'Unkhon is gone. Earth is quiet... too quiet. Then the sand starts to shake. Something with a LOT of legs is rising up out of the desert. A giant ALIEN SPIDER! It is looking for STARZILLA. Do not let it find him!',
    start(g, s) { s.t = 0; s.boss = null; },
    tick(g, s, dt) {
      s.t += dt;
      // Patrick gave it 2225 health: UNSTOPPABLE. Then you just have to survive 60 seconds until it digs away.
      if (s.boss && s.boss.unstoppable && !s.boss.dead && s.t >= 65) { g.spiderDigs(s.boss); s.dug = true; }
      if (s.boss && s.boss.unstoppable && s.t >= 12 && !s.said) { s.said = true; g.nav.say('spiderUnstoppable', `The ${s.boss.name} is UNSTOPPABLE! Nothing can hurt it. Just stay alive until it gives up!`, 3, 0); }
      if (!s.boss && s.t >= 5) { s.boss = g.spawnSpider(); g.nav.say('spider', `A giant alien spider just rose up out of the desert sand! It has ${s.boss.spider.legs.length} legs, and it is hunting for Starzilla! Zap it with lightning, press 5!`, 3, 0); }
    },
    goal: (g, s) => (!s.boss ? 'The sand is shaking...' : s.dug ? 'It dug back down!' : s.boss.dead ? 'You beat it!' : s.boss.unstoppable ? `It is UNSTOPPABLE! Survive (${Math.max(0, Math.ceil(65 - s.t))})` : `Beat the ${s.boss.name}`),
    done: (g, s) => s.boss && s.boss.dead && noneComing(g),
    failed: () => null,
    win: 'The giant alien spider is gone! It never found Starzilla. But why was it looking for him? What happens next? Patrick decides...',
  },
  {
    // Patrick, 2026-12-05: "A new planet forms in the sky."
    title: 'A New Planet', part: 20, scouts: helpers(), scoutPower: 1, allyFrames: ['titan', 'ranger', 'scout'], allies: ['uber', 'tank'],
    reality: { total: helpers(), small: smalls() },
    brief: 'Look up! Rocks are spinning around in the sky, and they are pulling together. A brand NEW PLANET is being born, right above Earth! Kaiju are coming to see it. Keep them back until the planet is finished.',
    start(g, s) { s.p = 0; s.w = 6; s.sent = 0; g.newPlanet(0); },
    tick(g, s, dt) {
      const secs = Math.max(20, Math.min(180, +NEW_PLANET.seconds || 60));
      if (s.p < 1) {
        s.p = Math.min(1, s.p + dt / secs); g.newPlanet(s.p);
        s.w -= dt; if (s.w <= 0 && living(g).length < 2) { s.w = 12; s.sent++; g.queueKaiju(2 + (s.sent % 3)); }
        if (s.p >= 0.5 && !s.half) { s.half = true; g.nav.say('planetHalf', 'The planet is half done! The rocks are crashing together in the middle!', 2, 0); }
        if (s.p >= 1) { audio.play('uiBig'); g.shake(1.5); g.hud.alert(`${String(NEW_PLANET.name || 'THE NEW PLANET').toUpperCase()} IS BORN!`, 6, true); g.nav.say('planetDone', `It is finished! A whole new planet in the sky: ${NEW_PLANET.name || 'the new planet'}!`, 3, 0); }
      } else g.newPlanet(1);
    },
    goal: (g, s) => (s.p < 1 ? `Protect Earth while the new planet forms (${Math.floor(s.p * 100)}%)` : 'Beat what is left'),
    done: (g, s) => s.p >= 1 && noneComing(g),
    failed: () => null,
    win: 'A brand new planet is in the sky! Where did it come from? Is anybody living on it? What happens next? Patrick decides...',
  },
  {
    // Patrick, 2026-12-05: "At 96 it's a cut scene, it shows Starzilla opens an eye."
    title: 'Still Alive?', part: 20, scouts: helpers(), scoutPower: 1, allyFrames: ['titan', 'ranger', 'scout'],
    brief: 'Starzilla is still frozen in his block of ice. Everybody thinks he is finished. But go and take a close look at him...',
    start(g, s) { s.t = 0; },
    tick(g, s, dt) { s.t += dt; if (!s.on && s.t > 1.5) { s.on = true; g.startEyeScene(); } },
    goal: (g, s) => (g.eyeScene && g.eyeScene.open ? 'He is still alive!' : 'Watch Starzilla...'),
    done: (g, s) => !!(g.eyeScene && g.eyeScene.done),
    failed: () => null,
    win: 'Starzilla opened an eye. He is STILL ALIVE inside the ice! What will he do when he breaks out? Patrick decides...',
  },
  {
    // Patrick, 2026-12-05: "97 Starzilla breaks out." (then 19 more missions after this one)
    title: 'Breakout', part: 20, scouts: helpers(), scoutPower: 1, allyFrames: ['titan', 'ranger', 'scout'], allies: ['uber', 'tank'],
    reality: { total: helpers(), small: smalls() },
    brief: 'Starzilla opened his eye. Now the ice is shaking... He is going to BREAK OUT! Get ready to fight him. Hurt him enough and he will run away.',
    start(g, s) { s.t = 0; s.f = 0; },
    tick(g, s, dt) {
      s.t += dt;
      if (!s.on && s.t > 1.5) { s.on = true; g.startBreakout(); }
      const z = g.breakout && g.breakout.out; if (!z || s.gone) return;
      s.f += dt;
      const secs = Math.max(20, Math.min(180, +BREAKOUT.fightSeconds || 60));
      const runAt = Math.max(10, Math.min(90, +BREAKOUT.runAt || 50)) / 100;
      // he runs away when the time is up OR when his health is low enough
      if (!z.dead && (s.f >= secs || z.hp <= z.maxHp * runAt)) { g.flyAway(z, `${z.name} RAN AWAY! HE IS FREE...`); s.gone = true; g.nav.say('zillaGone', 'He got away. Starzilla is loose somewhere out there now.', 3, 0); }
      if (z.dead && !s.gone) s.gone = true;
    },
    goal: (g, s) => { const z = g.breakout && g.breakout.out; if (!z) return 'Watch the ice...'; if (s.gone) return 'He got away!'; return `Fight ${z.name} (${Math.max(0, Math.ceil(Math.max(20, Math.min(180, +BREAKOUT.fightSeconds || 60)) - s.f))}s)`; },
    done: (g, s) => !!s.gone && noneComing(g),
    failed: () => null,
    win: 'Starzilla broke out of the ice and ran away! He is free now. Where will he go? 19 more missions to find out...',
  },
  {
    // Patrick, 2026-12-05: "The mech gets damaged so you stop the neural link for the first time and explore out of the mech."
    title: 'Out of the Mech', part: 20, scouts: 0,
    brief: 'Starzilla hurt your mech badly in the fight. It is too damaged to fight right now. For the first time ever, you stop the NEURAL LINK and climb out. Explore on foot! Walk to each glowing spot, then go back to your mech and press F to climb in.',
    start(g, s) {
      s.t = 0; s.found = 0;
      const m = g.mech; m.hp = Math.max(1, Math.round(m.maxHp * 0.25)); // badly damaged
      // CUT SCENE (Patrick: "with a cut scene"): the camera looks at the sparking mech, the neural link switches off, and the pilot jumps out
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      if (g.hud.cross) g.hud.cross.style.visibility = 'hidden';
      m.root.updateMatrixWorld(true);
      const cp = m.model.j.cockpit.getWorldPosition(new THREE.Vector3()), side = new THREE.Vector3(Math.cos(m.yaw), 0, -Math.sin(m.yaw)), fwd = new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw));
      g.debugCam = { pos: cp.clone().addScaledVector(fwd, 45 * m.scale).addScaledVector(side, 30 * m.scale).setY(cp.y + 5 * m.scale), look: cp.clone() };
      s.cine = true;
      g.hud.alert('CUT SCENE', 3);
      g.nav.say('mechHurt', 'Warning! The mech is badly damaged. Systems failing...', 3, 0);
      s.spots = g.exploreSpots(Math.max(1, Math.min(8, Math.round(+EXPLORE.spots || 3))), EXPLORE.color);
    },
    tick(g, s, dt) {
      s.t += dt;
      const m = g.mech;
      if (s.cine) {
        if (s.t >= 2 && !s.off) { s.off = true; g.hud.alert('NEURAL LINK OFF', 4, true); audio.play('uiBig'); g.shake(0.6); g.nav.say('linkOff', 'Stopping the neural link... for the first time ever! Your mind is back in your own body.', 3, 0); }
        if (s.t >= 4 && !s.out) { s.out = true; g.toggleEject(); g.nav.say('climbOut', 'The hatch opens and you jump out! Go explore!', 3, 0); }
        if (s.out && g.pilot) g.debugCam.look.lerp(g.pilot.pos.clone().setY(g.pilot.pos.y + 2), 0.1); // the camera watches you jump
        if (s.t >= 7) { s.cine = false; g.debugCam = null; g.input.enabled = true; if (g.hud.cross) g.hud.cross.style.visibility = ''; }
      }
      if (Math.random() < 0.3) g.fx.sparks(m.pos.clone().setY(m.pos.y + 40 * m.scale), 3); // the damaged mech is sparking
      const p = g.pilot;
      for (const sp of s.spots) {
        sp.ring.rotation.z += dt * 2;
        if (!sp.found && p && !p.dead && Math.hypot(p.pos.x - sp.x, p.pos.z - sp.z) < 14) {
          sp.found = true; s.found++; sp.g.visible = false; audio.play('uiBig');
          g.hud.alert(`EXPLORED ${s.found} OF ${s.spots.length}!`, 3, true);
          if (s.found === s.spots.length) g.nav.say('explored', 'You explored everything! Now walk back to your mech and press F to climb in.', 3, 0);
        }
      }
    },
    goal: (g, s) => (s.found < s.spots.length ? `Explore on foot (${s.found}/${s.spots.length})` : 'Go back to your mech and press F'),
    done: (g, s) => s.found >= s.spots.length && g.mech.piloted,
    failed: () => null,
    win: 'You explored outside the mech for the first time! Your mech is still hurt. What happens next? Patrick decides...',
  },
  // ---------------- missions 99 to 116: Patrick said "other missions random", so these are surprise missions made up for him.
  // He can change any of them. Built with the little mission makers p3Hunt, p3Survive, p3Walk and p3Boss (bottom of this file).
  p3Survive({ title: 'Fix the Mech', secs: 60, color: '#5affc8', goalText: 'Repairs',
    brief: 'Your mech is still hurt from the Starzilla fight. The repair crew needs 60 seconds to fix it. Keep the kaiju away from them!',
    begin(g) { g.mech.hp = Math.max(1, Math.round(g.mech.maxHp * 0.3)); },
    each(g, s, p) { g.mech.hp = Math.max(g.mech.hp, Math.round(g.mech.maxHp * (0.3 + 0.7 * p))); },
    doneText: 'MECH REPAIRED! GOOD AS NEW!',
    win: 'Your mech is fixed and stronger than ever. Now, where did Starzilla go?' }),
  p3Walk({ title: "Starzilla's Footprints", color: '#ffe14a', sites: 4, goalText: 'Follow the giant footprints',
    brief: 'Starzilla left GIANT footprints when he ran away. Follow them! Kaiju are hiding along the way.',
    win: 'The footprints go into the ocean. Starzilla swam away... for now.' }),
  p3Hunt({ title: 'Kaiju Stampede', n: 10, alive: 3, goalText: 'Stop the stampede',
    brief: 'The ground is shaking. TEN kaiju are running at the city all at once. A stampede! Stop them all!',
    win: 'The stampede is over! Something scared all those kaiju... but what?' }),
  p3Boss({ title: 'The Spider Comes Back', make: (g) => g.spawnSpider(), survive: 60,
    brief: 'That is what scared them. The giant ALIEN SPIDER is back, and it is still hunting for Starzilla!',
    bossLine: 'The spider is back! Press 5 for lightning!',
    win: 'The spider is gone again. It really wants Starzilla. Why?' }),
  p3Hunt({ title: 'Lightning Storm', n: 6, alive: 2, bolt: true, goalText: 'Beat the kaiju in the storm',
    brief: 'A huge lightning storm rolls in from the sea. The lightning keeps hitting where you stand. MOVE, and beat the kaiju!',
    win: 'The storm is over. The air smells like burnt metal.' }),
  p3Survive({ title: 'Rocks From the Sky', secs: 60, meteors: true, goalText: 'Survive the rock rain',
    brief: 'Bits of the NEW PLANET are falling down to Earth! Big rocks are crashing everywhere. Stay alive while kaiju attack too!',
    doneText: 'THE ROCK RAIN STOPPED!',
    win: 'The rocks stopped falling. One of them is glowing... and it has a STARZILLA footprint on it!' }),
  p3Boss({ title: 'Starzilla Found!', make: (g) => g.spawnStarzilla(false), flee: 70,
    brief: 'The glowing rock leads you right to STARZILLA! He is hungry and mad. Fight him until he runs away again!',
    bossLine: 'There he is! STARZILLA!',
    fleeText: 'STARZILLA RAN AWAY AGAIN!',
    win: 'Starzilla got away again. But he dropped something: a shiny purple crystal plate from his back.' }),
  p3Boss({ title: 'Baby Dragon', make: (g) => g.spawnDragon(false, null, true),
    brief: 'The crystal plate is glowing. It wakes up something sleeping under the city: a baby dragon with only one head! Zap it with lightning (5) and it grows MORE heads, so be careful!',
    bossLine: 'A baby dragon! It only has one head... for now.',
    win: 'You beat the baby dragon! Was it the last of King Storm\'s family?' }),
  p3Walk({ title: 'Secret Lab', color: '#c07dff', sites: 3, onFoot: true, goalText: 'Find the secret lab (on foot)',
    brief: 'There is a secret lab under the city. Mechs are too big to go in! Press F to get out and walk to the 3 doors.',
    win: 'The lab scientists say the purple crystal can CALL Starzilla. Uh oh.' }),
  p3Survive({ title: 'Protect the Lab', secs: 70, goalText: 'Protect the lab',
    brief: 'Kaiju can smell the purple crystal! They are all coming to the lab. Hold them back while the scientists hide it.',
    doneText: 'THE CRYSTAL IS HIDDEN!',
    win: 'The crystal is safe in a steel box. Now nobody can find it... right?' }),
  p3Hunt({ title: 'Kaiju Army', n: 15, alive: 3, goalText: 'Beat the kaiju army',
    brief: 'Somebody opened the steel box! The crystal is calling EVERY kaiju on Earth. Here comes a whole army: 15 kaiju!',
    win: 'The army is beaten! Who opened the box? The cameras show... six legs.' }),
  p3Boss({ title: 'Spider Thief', make: (g) => g.spawnSpider(), survive: 75,
    brief: 'The ALIEN SPIDER stole the crystal! It is using it to call Starzilla. Stop it!',
    bossLine: 'It has the crystal! Get it back!',
    win: 'The spider dropped the crystal and dug away. But it already called Starzilla...' }),
  p3Boss({ title: 'Starzilla vs Spider', make: (g) => { const z = g.spawnStarzilla(false); const sp = g.spawnSpider(); sp.picky = true; return z; }, flee: 60,
    brief: 'Starzilla answered the call! And the spider is waiting for him. They are going to fight, and you are right in the middle!',
    bossLine: 'STARZILLA and the SPIDER! Stay out of the way and shoot both!',
    fleeText: 'STARZILLA BEAT THE SPIDER AND FLEW AWAY!',
    win: 'Starzilla beat the spider and flew off. Was he... protecting us?' }),
  p3Survive({ title: 'Friend or Foe?', secs: 60, friendZilla: true, goalText: 'Fight with Starzilla',
    brief: 'Kaiju are attacking, and STARZILLA lands right next to you. He is not attacking you. He is on YOUR side today!',
    doneText: 'STARZILLA IS OUR FRIEND!',
    win: 'Starzilla helped you! He roars at you, friendly this time, and stomps away into the sunset.' }),
  p3Hunt({ title: 'Big Ones', n: 4, alive: 1, cat: 5, goalText: 'Beat the Category 5 kaiju',
    brief: 'FOUR Category 5 kaiju, the biggest there are! One at a time. Take your time and aim for the weak spots.',
    win: 'Four giants down! You are the best pilot on Earth.' }),
  p3Walk({ title: 'The Portal Opens Again', color: '#7dffea', sites: 3, goalText: 'Close the portal pieces',
    brief: 'A strange portal is opening in the sky. Three glowing pieces are holding it open. Go to each one and smash it!',
    win: 'The portal closed... but not before a giant eye looked through it. UNKHON.' }),
  p3Hunt({ title: 'Unkhon Is Back', n: 6, alive: 2, unkhon: true, fist: true, gulpers: true, goalText: 'Beat his Gulpers',
    brief: 'UNKHON came back from the other galaxy! His face is in the sky again, and he is spitting Gulpers. Watch out for his fist!',
    win: 'Unkhon is angry, but you are ready. Time for the final battle of Part 3!' }),
  p3Hunt({ title: 'Final Battle of Part 3', n: 10, alive: 3, unkhon: true, fist: true, gulpers: true, friendZilla: true, goalText: 'Final battle',
    brief: 'THE FINAL BATTLE! Unkhon sends everything he has. But look who came to help: STARZILLA, on your side! Beat 10 Gulpers and Unkhon will have to run away!',
    end(g) { if (g.giant) g.giant.leave = true; g.nav.say('p3end', 'Unkhon is running away AGAIN! Part 3 is complete!', 3, 0); },
    win: 'YOU WON PART 3! Unkhon ran away again, and Starzilla is your friend now. What happens in Part 4? Patrick decides...' }),
  // ---------------- REALITY'S CALLING PART 4: SURVIVAL RISING (Patrick, 2026-12-06). 20 missions on the Ring Moon.
  // "We upgrade to a type 100 civilization and our mech gets destroyed, so the next part is Survival Rising."
  // "The map is a ring moon with aliens and new mechs. You could make mechs. Crash sites."
  // "At the start it shows you in an escape pod when the capital ship is crashing, and your escape pod crashes on the beach,
  // and you could see your capital ship crashed." "The ship is very far away." Only mission 117 is built so far.
  {
    title: 'Crash Landing', part: 21, pandora: true, ringmoon: true, scouts: 0,
    startAt: (g) => g.city.places.base,
    brief: "REALITY'S CALLING, PART 4: SURVIVAL RISING. Earth is now a TYPE 100 CIVILIZATION, the most powerful there is! UNKHON IS DEFEATED. He was a living planet, and now he is just a dark, dead planet. Your capital ship flies out to explore the Ring Moon that goes round him... and something shoots it down. GET TO THE ESCAPE POD!",
    start(g, s) { s.t = 0; s.sent = 0; s.hunters = []; g.startCrashScene(); },
    tick(g, s, dt) {
      s.t += dt;
      if (!g.crashScene || !g.crashScene.done || !g.pilot) return;
      const n = Math.max(0, Math.min(20, Math.round(+RING_MOON.aliens) || 0));
      s.w = (s.w == null ? 3 : s.w) - dt;
      if (s.sent < n && s.w <= 0) { // aliens come crawling over the sand, two at a time
        s.w = 6; const p = g.pilot.pos;
        for (let i = 0; i < 2 && s.sent < n; i++, s.sent++) {
          const a = Math.random() * 6.28, at = new THREE.Vector3(p.x + Math.sin(a) * 70, 0, p.z + Math.cos(a) * 70);
          g.aliens.spawnAlien(at); const al = g.aliens.list[g.aliens.list.length - 1]; al.hunter = true; s.hunters.push(al);
        }
        if (s.sent <= 2) g.nav.say('ringAliens', 'ALIENS! They live here, and they do not like visitors. Shoot them with your blaster!', 3, 0);
      }
    },
    goal: (g, s) => { if (!g.crashScene || !g.crashScene.done) return 'Survive the crash...'; const n = Math.max(0, Math.min(20, Math.round(+RING_MOON.aliens) || 0)); const k = s.hunters.filter((a) => a.state !== 'run').length; return `Survive on foot: beat the aliens (${k}/${n})`; },
    done: (g, s) => { const n = Math.max(0, Math.min(20, Math.round(+RING_MOON.aliens) || 0)); return !!(g.crashScene && g.crashScene.done && g.pilot && s.sent >= n && s.hunters.every((a) => a.state !== 'run')); },
    failed: () => null,
    win: 'You survived the crash! Far, far away you can see your capital ship, smoking. Your mech is in there somewhere. What happens next? Patrick decides...',
  },
  // Patrick: "Find who shot the ship, and the rest random." "Making the mech is far from the first mission."
  // So 118 is his, 119-136 are surprise missions. On foot until you BUILD YOUR MECH in 133; 134-136 need the mech.
  p4Foot({ title: 'Who Shot the Ship?', kind: 'walk', sites: 3, per: 2, color: '#ff5a5a', goalText: 'Follow the clues',
    brief: 'Somebody SHOT DOWN your capital ship. Who? Follow the glowing clues: burnt marks, alien footprints, a smoking crater...',
    reveal: 'The last clue is a giant burn mark pointing at the ALIEN HIVE. The aliens have a huge CANNON. THEY shot down the ship!',
    win: 'Now you know: the ALIENS shot down your ship with their giant hive cannon. You need to get off this moon!' }),
  p4Foot({ title: 'Alien Night', kind: 'survive', secs: 60, every: 6, per: 2, goalText: 'Survive the night',
    brief: 'It is night on the Ring Moon. The aliens come out in the dark. Stay alive until the sun comes up!',
    win: 'The sun is up. The aliens hide from the light. You made it through your first night.' }),
  p4Foot({ title: 'Scrap Hunt', kind: 'walk', sites: 4, per: 1, color: '#ffe14a', goalText: 'Collect scrap metal',
    brief: 'Bits of the capital ship fell all over the beach. Collect the scrap metal. One day you will build something with it...',
    win: 'You have a big pile of scrap. Not enough for a mech yet, but it is a start!' }),
  p4Foot({ title: 'Beach Camp', kind: 'survive', secs: 70, every: 7, per: 2, goalText: 'Build your camp',
    brief: 'You need a safe place to sleep. Build a camp on the beach while you keep the aliens away from it.',
    win: 'Your camp is built: a tent, a fire, and your escape pod as a wall.' }),
  p4Foot({ title: 'Hive Scouts', kind: 'hunt', n: 10, alive: 3, goalText: 'Beat the alien scouts',
    brief: 'The hive sent scouts to find your camp. Beat all TEN of them before they tell the others!',
    win: 'The scouts are gone. Your camp is still a secret... for now.' }),
  p4Foot({ title: 'The Glass Forest', kind: 'walk', sites: 3, per: 2, color: '#8ad8ff', goalText: 'Explore the Glass Forest',
    brief: 'The Glass Forest is full of crystal trees. Explore it. Maybe there is something useful in there!',
    win: 'Inside the forest you found glowing crystals. They are full of ENERGY. A mech could run on these!' }),
  p4Foot({ title: 'Egg Nest', kind: 'walk', sites: 4, per: 2, color: '#7aff5a', goalText: 'Smash the alien eggs',
    brief: 'You found an alien NEST full of eggs. If they hatch, there will be hundreds of aliens. Smash the eggs!',
    win: 'Every egg is smashed. That was close.' }),
  p4Foot({ title: 'Rocks From the Ring', kind: 'survive', secs: 60, every: 9, per: 1, meteors: true, goalText: 'Survive the rock rain',
    brief: 'Rocks from the giant ring are falling out of the sky! Dodge them and stay alive!',
    win: 'The rock rain is over. One rock broke open, and inside is shiny METAL. Mech armor!' }),
  p4Foot({ title: 'The Hive Cannon', kind: 'walk', sites: 3, per: 3, color: '#ff3a3a', goalText: 'Sneak up on the cannon',
    brief: 'The giant hive cannon shot down your ship. Sneak close and break its 3 power crystals, so it can never shoot again!',
    win: 'The hive cannon is broken! Now a rescue ship could land here one day.' }),
  p4Foot({ title: 'Starzilla Arrives', kind: 'survive', secs: 60, every: 5, per: 3, friendZilla: true, goalText: 'Fight next to Starzilla',
    brief: 'A HUGE roar! STARZILLA followed you all the way to the Ring Moon! He is your friend now. Fight the aliens with him!',
    win: 'Starzilla stomped half of the aliens flat. Then he lay down next to your camp, like a giant guard dog.' }),
  p4Foot({ title: 'Engine Parts', kind: 'walk', sites: 4, per: 1, color: '#ffb03a', goalText: 'Find engine parts',
    brief: 'Your new mech will need an engine. Engine parts are lying around the little crash sites. Go get them!',
    win: 'You have all the engine parts!' }),
  p4Foot({ title: 'Alien Swarm', kind: 'hunt', n: 14, alive: 4, goalText: 'Beat the swarm',
    brief: 'The hive is ANGRY about its cannon. Here comes a whole swarm of aliens! 14 of them!',
    win: 'The swarm is beaten! The aliens are scared of you now.' }),
  p4Foot({ title: 'Crash Site', kind: 'trek', per: 2, color: '#ffffff', goalText: 'Walk to the capital ship',
    brief: 'It is time. Walk ALL the way to the crashed capital ship. It is very far away. Follow the smoke!',
    win: 'You made it to the capital ship! Inside, under all the smoke, are the mech factory parts.' }),
  p4Foot({ title: 'Fix the Radio', kind: 'survive', secs: 60, every: 6, per: 2, goalText: 'Fix the radio',
    brief: 'The capital ship radio is broken. Fix it so you can call home, while the aliens try to stop you!',
    win: 'The radio works! "This is Earth. We hear you. Build a mech and get to the launch pad!"' }),
  p4Foot({ title: 'The Mech Brain', kind: 'walk', sites: 3, per: 2, color: '#c07dff', goalText: 'Find the mech brain chips',
    brief: 'A mech needs a BRAIN: the computer for the neural link. Find the 3 brain chips in the wreck.',
    win: 'You have the brain chips. You have EVERYTHING. Time to build!' }),
  p4Foot({ title: 'Build Your Mech', kind: 'survive', secs: () => Math.max(20, Math.min(180, +RING_MOON.buildSeconds || 60)), every: 6, per: 2, build: true, goalText: 'Building your new mech',
    brief: 'Scrap, crystals, armor, engine, brain chips. BUILD YOUR NEW MECH! Keep the aliens away while it gets built. Then press F to climb in!',
    win: 'YOUR NEW MECH IS BUILT! The neural link turns on. You are a mech pilot again!' }),
  { ...p3Hunt({ title: 'First Steps', n: 4, alive: 1, goalText: 'Beat the moon kaiju',
    brief: 'Your NEW MECH! Take it for a walk. Uh oh: the Ring Moon has kaiju too. Show them what your mech can do!',
    win: 'Your new mech is AWESOME. Now get to the launch pad!' }), ...P4(true) },
  { ...p3Boss({ title: 'The Alien Queen', make: (g) => { const k = g.spawnStarKaiju(5, '#9a3aff', 'Queen'); k.name = 'ALIEN QUEEN'; return k; },
    brief: 'The ALIEN QUEEN herself climbs out of the hive. She is as big as a kaiju, and she is very, very angry. Beat her!',
    bossLine: 'THE ALIEN QUEEN! Beat her!',
    win: 'The Alien Queen is beaten! The aliens run back into their hive. The way to the launch pad is open!' }), ...P4(true) },
  { ...p3Survive({ title: 'Escape the Ring Moon', secs: 60, goalText: 'Launch countdown', doneText: 'LIFT OFF! WE ARE OFF THE RING MOON!',
    brief: 'THE LAST MISSION OF PART 4! Earth sent a rescue rocket to the launch pad. The countdown is 60 seconds. Protect the rocket until it launches!',
    win: 'LIFT OFF! You, your mech and Starzilla blast off the Ring Moon and fly home. YOU BEAT PART 4: SURVIVAL RISING!' }), ...P4(true) },
  // ---------------- REALITY'S CALLING PART 5 (Patrick, 2026-12-06): 21 missions, 137 to 157. "A fleet crashes. The Outcast.
  // Now you are a soldier on the SS Manila." "An Outcast ship crashes into the SS Manila." It comes down on PLANET 4547B,
  // "an Earth-like planet with a lot of lava". "Other survivors: some are dead, others are hurt, and others are alive."
  // "It shows you running in the cut scene." Only mission 137 is built so far.
  {
    title: 'The Manila Falls', part: 22, pandora: true, p4547: true, scouts: 0, startAt: (g) => g.city.places.base,
    brief: "REALITY'S CALLING, PART 5! You are not a mech pilot any more. You are COOPER, a soldier on the SS MANILA. TEAM MANILA has been fighting THE OUTCAST for a long time. The Manila fleet is flying past an Earth-like planet called 4547B... and something is very wrong.",
    start(g, s) {
      g.startManilaScene();
      const B = g.city.places.base, W = g.manilaScene.wreckAt;
      g.placeLava(Math.max(0, Math.min(40, Math.round(+PLANET_4547B.lavaPools) || 0)), [{ x: B.x, z: B.z, r: 200 }, { x: W.x, z: W.z, r: 260 }]);
      s.list = []; s.helped = 0;
    },
    tick(g, s, dt) {
      const p = g.pilot; if (!g.manilaScene || !g.manilaScene.done || !p || p.dead) return;
      if (!s.list.length) { // the other survivors are scattered around the crash
        const N = Math.max(2, Math.min(20, Math.round(+PLANET_4547B.survivors) || 8)); s.hurt = Math.max(1, Math.min(N, Math.round(+PLANET_4547B.hurt) || 4));
        const W = g.manilaScene.wreckAt;
        for (let i = 0, tries = 0; i < N && tries < 400; tries++) {
          const a = Math.random() * 6.28, d = 140 + Math.random() * 360, x = (W.x + p.pos.x) / 2 + Math.sin(a) * d, z = (W.z + p.pos.z) / 2 + Math.cos(a) * d;
          if (g.lava && g.lava.pools.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 12)) continue;
          if (g.city.groundAt(x, z) < 1) continue; // not in the sea
          s.list.push(g.makeSurvivor(x, z, i < s.hurt)); i++;
        }
        s.hurt = s.list.filter((v) => v.hurt).length;
        g.nav.say('p5lost', 'Not everybody made it out of the crash. But some of the crew did. The ones under the red lights are hurt. Stand next to them to help them!', 3, 0);
      }
      for (const v of s.list) {
        const d = Math.hypot(p.pos.x - v.x, p.pos.z - v.z);
        if (v.hurt && !v.helped) {
          if (d < 14) { v.holdT += dt; if (v.holdT < dt * 1.5) g.hud.alert('HELPING... STAY CLOSE', 2); } else v.holdT = 0;
          if (v.holdT > 2) {
            v.helped = true; s.helped++; v.g.rotation.z = 0; v.g.position.y = g.city.groundAt(v.x, v.z);
            if (v.beacon) { g.scene.remove(v.beacon); v.beacon = null; }
            g.fx.ring(new THREE.Vector3(v.x, v.g.position.y + 1, v.z), 3, 30, 0.6, '#7aff8a', 0.8);
            g.hud.alert(`YOU HELPED A HURT SOLDIER! (${s.helped}/${s.hurt})`, 3, true);
          }
        } else if (!v.met && d < 20) { v.met = true; g.hud.alert('FOUND A SURVIVOR! THEY ARE OK!', 3); }
      }
    },
    goal: (g, s) => (!s.list || !s.list.length ? 'Survive the crash' : `Help the hurt survivors (${s.helped}/${s.hurt})`),
    done: (g, s) => !!(s.list && s.list.length && s.helped >= s.hurt),
    failed: () => null,
    win: 'You helped every hurt soldier from the SS Manila. You are all stuck on Planet 4547B together now.',
  },
  // 138, Patrick: "He sees the rest of the fleet crash, and the Outcast ship above him."
  {
    title: 'The Fleet Falls', ...P5(),
    brief: 'The SS Manila was not the only ship. The whole Team Manila fleet was flying past 4547B. Look up, Cooper...',
    start(g, s) {
      p5Start(g);
      g.startFleetFall(Math.max(1, Math.min(8, Math.round(+PLANET_4547B.fleetShips) || 4)));
      s.sites = null; s.found = 0;
    },
    tick(g, s, dt) {
      const p = g.pilot; if (!g.fleetFall || !g.fleetFall.done || !p || p.dead) return;
      if (!s.sites) s.sites = g.fleetFall.ships.slice(0, 3).map((q) => { const d = q.to.clone().sub(p.pos).setY(0); const at = q.to.clone().addScaledVector(d.normalize(), -160); return { x: at.x, z: at.z, beacon: g.addBeacon(at.x, at.z, '#ffb03a'), done: false }; });
      for (const c of s.sites) if (!c.done && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 25) {
        c.done = true; s.found++; g.scene.remove(c.beacon);
        g.hud.alert(`CRASH SITE CHECKED (${s.found}/${s.sites.length})`, 3, true);
        g.nav.say('site' + s.found, s.found === 1 ? 'Two Team Manila soldiers made it out of this one! They are coming with us.' : s.found === 2 ? 'Nobody here... just broken metal and fire.' : 'One more survivor! And look: these crash sites are full of parts. We could build something with them...', 3, 0);
      }
    },
    goal: (g, s) => (!s.sites ? 'Watch the sky' : `Check the crash sites (${s.found}/${s.sites.length})`),
    done: (g, s) => !!(s.sites && s.found >= s.sites.length),
    win: 'The whole Team Manila fleet is down on 4547B. And that red Outcast ship is still hanging in the sky above you.',
  },
  // 139, Patrick: "He finds a destroyed mech and finds two dead survivors, then it was the old pilot's, the one who stopped
  // the tripods and defeated the Ultra Pod and piloted the Mega Mech." "He didn't make it." One of the two stone markers
  // is the old pilot's, with a gold star: a hero's goodbye, kept gentle. Nothing sad is shown, only the markers.
  {
    title: "The Old Pilot's Mech", ...P5(),
    brief: 'Atles picked up a signal. It is very old and very weak... and it sounds like a mech. Go and find it, Cooper.',
    start(g, s) {
      p5Start(g);
      const p = g.pilot.pos, W = g.manilaScene.wreckAt, R = g.city.bound - 150;
      let x = p.x, z = p.z;
      for (let i = 0; i < 200; i++) { // find dry land, away from the Manila wreck and the lava
        const a = Math.random() * 6.28, dd = 420 + Math.random() * 250, tx = THREE.MathUtils.clamp(p.x + Math.sin(a) * dd, -R, R), tz = THREE.MathUtils.clamp(p.z + Math.cos(a) * dd, -R, R);
        if (g.city.groundAt(tx, tz) < 4 || Math.hypot(tx - W.x, tz - W.z) < 450) continue;
        if (g.lava && g.lava.pools.some((q) => Math.hypot(q.x - tx, q.z - tz) < q.r + 60)) continue;
        if ([[40, 0], [-40, 0], [0, 40], [0, -40]].some(([ox, oz]) => g.city.groundAt(tx + ox, tz + oz) < 4)) continue;
        x = tx; z = tz; break;
      }
      g.placeOldMech(x, z);
      s.step = 0; s.beacon = g.addBeacon(x, z, '#8ad8ff');
    },
    tick(g, s) {
      const p = g.pilot, M = g.oldMech; if (!p || p.dead || !M) return;
      const d = Math.hypot(p.pos.x - M.x, p.pos.z - M.z);
      if (s.step === 0 && d < 70) {
        s.step = 1; g.hud.alert('A DESTROYED MECH!', 4, true);
        g.nav.say('old1', 'A mech... smashed flat. And over there, two stone markers. Two of our crew made it this far, but they did not make it any farther. Rest easy, friends. Now go look at the cockpit.', 3, 0);
      }
      if (s.step === 1 && d < 25) {
        s.step = 2; g.scene.remove(s.beacon);
        const nm = String((g.cfg && g.cfg.name) || 'STORM TITAN').toUpperCase();
        g.hud.alert(`IT IS ${nm}!`, 6, true);
        g.nav.say('old2', `Cooper... I know this mech. It is ${nm}! It belonged to the old pilot: the one who stopped the tripods, beat the Ultra Pod, and piloted the MEGA MECH. A real legend. The marker with the gold star is his. He did not make it, Cooper. He was a hero all the way to the end. I think he would want someone to keep fighting.`, 3, 0);
      }
    },
    goal: (g, s) => (s.step === 0 ? 'Follow the old signal' : s.step === 1 ? 'Look at the cockpit' : 'Done'),
    done: (g, s) => s.step === 2,
    win: 'Goodbye, old pilot. You stopped the tripods, beat the Ultra Pod and flew the Mega Mech. Cooper will remember you.',
  },
  // 140, Patrick: "40 is claiming his helmet." Cooper takes the old pilot's helmet from the gold-star marker and wears it.
  {
    title: 'The Hero\'s Helmet', ...P5(),
    brief: 'Go back to the gold-star marker, Cooper. The old pilot\'s helmet is still there. He would want someone to wear it.',
    start(g, s) {
      p5Start(g);
      const p = g.pilot.pos, W = g.manilaScene.wreckAt, R = g.city.bound - 150;
      let x = p.x + 300, z = p.z - 300;
      for (let i = 0; i < 200; i++) {
        const a = Math.random() * 6.28, dd = 300 + Math.random() * 200, tx = THREE.MathUtils.clamp(p.x + Math.sin(a) * dd, -R, R), tz = THREE.MathUtils.clamp(p.z + Math.cos(a) * dd, -R, R);
        if (g.city.groundAt(tx, tz) < 4 || Math.hypot(tx - W.x, tz - W.z) < 450) continue;
        if (g.lava && g.lava.pools.some((q) => Math.hypot(q.x - tx, q.z - tz) < q.r + 60)) continue;
        if ([[40, 0], [-40, 0], [0, 40], [0, -40]].some(([ox, oz]) => g.city.groundAt(tx + ox, tz + oz) < 4)) continue;
        x = tx; z = tz; break;
      }
      g.placeOldMech(x, z);
      s.star = { x: x - 18, z: z + 30 }; s.beacon = g.addBeacon(s.star.x, s.star.z, '#ffd23a'); s.hold = 0; s.got = false;
    },
    tick(g, s, dt) {
      const p = g.pilot; if (!p || p.dead || s.got) return;
      const d = Math.hypot(p.pos.x - s.star.x, p.pos.z - s.star.z);
      if (d < 12) { s.hold += dt; if (s.hold < dt * 1.5) g.nav.say('helm1', 'This is his marker. Take the helmet, Cooper. Stay here a moment...', 3, 0); } else s.hold = 0;
      if (s.hold > 2.5) {
        s.got = true; g.scene.remove(s.beacon); if (g.oldMech && g.oldMech.starHelm) g.oldMech.starHelm.visible = false;
        try { localStorage.setItem('kbs.p5.helmet', '1'); } catch (e) { /* storage blocked */ }
        g.hud.alert('YOU CLAIMED THE HERO\'S HELMET!', 5, true);
        g.nav.say('helm2', 'You put it on. A gold visor, and a gold star on top. Now you see the world the way he did. Wear it well, Cooper.', 3, 0);
      }
    },
    goal: (g, s) => (s.got ? 'Done' : 'Go to the gold-star marker'),
    done: (g, s) => !!s.got,
    win: 'Cooper wears the hero\'s helmet now.',
  },
  // 141, Patrick: "Patrick will come back to life in the Lifebridge 3000." (He picked mission 141.) The old pilot's
  // helmet remembers him, so the Lifebridge 3000 from the SS Manila's medical bay can bring him back.
  {
    title: 'The Lifebridge 3000', ...P5(),
    brief: 'Atles found something in the wreck of the SS Manila: the LIFEBRIDGE 3000, a machine from the medical bay. It has no power. But Atles says the hero\'s helmet REMEMBERS the old pilot... Find power cells and bring the Lifebridge back online!',
    start(g, s) {
      p5Start(g);
      const p = g.pilot.pos, W = g.manilaScene.wreckAt, d = new THREE.Vector3(p.x - W.x, 0, p.z - W.z).normalize();
      const bx = W.x + d.x * 330, bz = W.z + d.z * 330;
      g.placeLifebridge(bx, bz);
      const n = Math.max(1, Math.min(6, Math.round(+PLANET_4547B.powerCells) || 3));
      s.cells = [...Array(n)].map((_, i) => { const a = i * (6.28 / n) + 0.5, r = 170 + i * 40; let x = bx + Math.sin(a) * r, z = bz + Math.cos(a) * r;
        if (g.lava) for (const q of g.lava.pools) if (Math.hypot(q.x - x, q.z - z) < q.r + 10) { x += q.r + 20; }
        return { x, z, beacon: g.addBeacon(x, z, '#ffe14a'), done: false }; });
      s.got = 0; s.n = n; s.step = 0;
    },
    tick(g, s, dt) {
      const p = g.pilot, L = g.lifebridge; if (!p || p.dead || !L) return;
      const name = String(PLANET_4547B.oldPilot || 'Patrick');
      if (s.step === 0) {
        for (const c of s.cells) if (!c.done && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 14) {
          c.done = true; s.got++; g.scene.remove(c.beacon); L.power = s.got;
          g.hud.alert(`POWER CELL ${s.got}/${s.n}`, 3, true);
          if (s.got >= s.n) { s.step = 1; s.lb = g.addBeacon(L.x, L.z, '#7aff8a'); g.nav.say('lb1', 'All the power cells are in! The Lifebridge 3000 is ONLINE. Go stand next to it, Cooper. The helmet has to be close.', 3, 0); }
        }
      } else if (s.step === 1 && Math.hypot(p.pos.x - L.x, p.pos.z - L.z) < 20) {
        s.step = 2; s.t = 0; g.scene.remove(s.lb); L.wake = true;
        g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
        const V = THREE.Vector3; g.debugCam = { pos: new V(L.x + 30, L.y + 14, L.z + 30), look: new V(L.x, L.y + 9, L.z) };
        g.hud.alert('THE LIFEBRIDGE 3000 IS READING THE HELMET...', 4, true);
        g.nav.say('lb2', `Scanning the helmet... I found him. I found ${name}! Bringing him back... NOW!`, 3, 0);
      } else if (s.step === 2) {
        s.t += dt;
        if (Math.random() < 0.6) g.fx.glow(new THREE.Vector3(L.x + (Math.random() - 0.5) * 10, L.y + Math.random() * 16, L.z + (Math.random() - 0.5) * 10), new THREE.Color('#7aff8a'), 10, 0.6);
        if (s.t > 3 && !s.back) {
          s.back = true; L.wake = false;
          g.fx.flash(new THREE.Vector3(L.x, L.y + 9, L.z), '#c8fff0', 20000, 1); g.fx.ring(new THREE.Vector3(L.x, L.y + 2, L.z), 4, 90, 1, '#7aff8a', 0.9); audio.play('explosion', null, 0.6);
          s.hero = g.makeOldPilot(L.x, L.z); s.hero.position.y = L.y + 3;
          g.hud.alert(`${name.toUpperCase()} IS BACK!`, 6, true);
        }
        if (s.back && s.t < 5.5) s.hero.position.lerp(new THREE.Vector3(L.x + 14, g.city.groundAt(L.x + 14, L.z + 14), L.z + 14), 0.05); // he steps out
        if (s.t > 5.5 && !s.talked) {
          s.talked = true; g.debugCam = null; g.input.enabled = true;
          g.nav.say('lb3', `${name}: "Whoa... where am I? Is that my helmet? You must be Cooper. Thanks for bringing me back, soldier. Keep the helmet. It looks good on you."`, 3, 0);
        }
      }
    },
    goal: (g, s) => (s.step === 0 ? `Find power cells for the Lifebridge (${s.got}/${s.n})` : s.step === 1 ? 'Stand next to the Lifebridge 3000' : 'Watch!'),
    done: (g, s) => !!s.talked,
    win: 'The old pilot is ALIVE again, thanks to the Lifebridge 3000! Cooper and the hero, together. What happens next? Patrick decides...',
  },
  // 142, Patrick: "Random. He gets a signal for the mech." So 142 is the signal, 143-146 are surprise missions on the
  // way to it, and in 147 Cooper finds the hurt mech and claims it.
  p5Foot({ title: 'A Signal!', kind: 'walk', sites: 3, per: 1, color: '#5affc8', goalText: 'Climb to high spots to hear the signal',
    brief: 'BEEP... BEEP... Atles hears something! A signal, very weak. Climb to three high spots so Atles can hear it better.',
    reveal: 'Got it! The signal is a MECH, Cooper! It is hurt, but it is still alive and calling for a pilot. It is far away, past Fire Mountain. Patrick says: "That is not my old mech. That one is new. Go get it, soldier!"',
    win: 'A hurt mech is calling for a pilot. Cooper is going to find it!' }),
  p5Foot({ title: 'Lava Jump', kind: 'walk', sites: 4, per: 1, color: '#ff8a3a', far: true, goalText: 'Jump across the lava fields',
    brief: 'The way to the signal goes right through the lava fields. Use your JUMP KIT: press Space in the air to boost!',
    win: 'You made it over the lava. The signal is getting louder!' }),
  p5Foot({ title: 'Crawler Night', kind: 'survive', secs: 60, every: 6, per: 2, goalText: 'Survive the night',
    brief: 'Night falls on 4547B, and the lava crawlers come out. Stay alive until morning!',
    win: 'Morning! The crawlers went back into the rocks.' }),
  p5Foot({ title: 'The Red Ship Attacks', kind: 'survive', secs: 50, every: 9, per: 1, bombs: true, goalText: 'Survive the red ship',
    brief: 'The red Outcast ship in the sky has spotted you! It is dropping bombs. Keep running and stay alive!',
    win: 'The red ship flew away. For now...' }),
  p5Foot({ title: 'Clear the Path', kind: 'hunt', n: 8, alive: 3, goalText: 'Clear the path to the signal',
    brief: 'The signal is RIGHT past these rocks. But a crawler nest is in the way. Beat them!',
    win: 'The path is clear. The hurt mech is just ahead...' }),
  // 147, Patrick: "Cooper goes from a soldier to a pilot." "After he finds a hurt mech, he claims it."
  {
    title: 'Claim the Hurt Mech', ...P5(),
    brief: 'This is it, Cooper. The signal is coming from right over there. Find the hurt mech, fix it up, and make it YOURS.',
    start(g, s) {
      p5Start(g);
      const p = g.pilot.pos, W = g.manilaScene.wreckAt, R = g.city.bound - 150;
      let x = p.x + 300, z = p.z + 300;
      for (let i = 0; i < 200; i++) {
        const a = Math.random() * 6.28, dd = 350 + Math.random() * 200, tx = THREE.MathUtils.clamp(p.x + Math.sin(a) * dd, -R, R), tz = THREE.MathUtils.clamp(p.z + Math.cos(a) * dd, -R, R);
        if (g.city.groundAt(tx, tz) < 4 || Math.hypot(tx - W.x, tz - W.z) < 450) continue;
        if (g.lava && g.lava.pools.some((q) => Math.hypot(q.x - tx, q.z - tz) < q.r + 80)) continue;
        if ([[50, 0], [-50, 0], [0, 50], [0, -50]].some(([ox, oz]) => g.city.groundAt(tx + ox, tz + oz) < 4)) continue;
        x = tx; z = tz; break;
      }
      const m = g.mech; m.setPosition(x, g.city.groundAt(x, z), z); m.root.visible = true;
      s.at = { x, z }; s.beacon = g.addBeacon(x, z, '#5affc8'); s.step = 0; s.p = 0; s.w = 4; s.list = [];
    },
    tick(g, s, dt) {
      const p = g.pilot, m = g.mech;
      if (s.step < 2 && Math.random() < 0.5) g.fx.glow(new THREE.Vector3(s.at.x + (Math.random() - 0.5) * 20, m.pos.y + 20 + Math.random() * 40, s.at.z + (Math.random() - 0.5) * 20), new THREE.Color(Math.random() < 0.3 ? '#ffb03a' : '#5a5a6a'), 30, 1); // it is hurt: smoke and sparks
      if (!p || p.dead) return;
      const d = Math.hypot(p.pos.x - s.at.x, p.pos.z - s.at.z);
      if (s.step === 0 && d < 70) {
        s.step = 1; g.scene.remove(s.beacon);
        g.hud.alert('THE HURT MECH!', 4, true);
        g.nav.say('hm1', 'There it is! Its armor is cracked and it is smoking, but it is ALIVE. Stay close to it so you can fix it. Watch out for crawlers!', 3, 0);
      }
      if (s.step === 1) {
        const secs = Math.max(10, Math.min(180, +PLANET_4547B.mechFixSeconds || 45));
        if (d < 60) s.p = Math.min(1, s.p + dt / secs);
        s.w -= dt; if (s.w <= 0) { s.w = 8; g.spawnHunters(2, p.pos, s.list); }
        if (s.p >= 1) {
          s.step = 2; audio.play('uiBig');
          try { localStorage.setItem('kbs.p5.mech', '1'); } catch (e) { /* storage blocked */ }
          delete m.takeDamage; m.wrecked = false; m.dead = false; m.hp = Math.round(m.maxHp * 0.6); // still a little hurt
          g.fx.flash(m.pos.clone().setY(m.pos.y + 40), '#5affc8', 30000, 1); g.fx.ring(m.pos.clone().setY(m.pos.y + 2), 10, 200, 1, '#5affc8', 0.9);
          g.hud.alert('THE MECH IS FIXED! PRESS F TO CLIMB IN!', 6, true);
          g.nav.say('hm2', 'It is working! It is calling you, Cooper. Climb in. From now on you are not just a soldier... you are a PILOT!', 3, 0);
        }
      }
    },
    goal: (g, s) => (s.step === 0 ? 'Follow the signal to the hurt mech' : s.step === 1 ? `Stay close and fix the mech (${Math.floor(s.p * 100)}%)` : 'Press F to climb in!'),
    done: (g, s) => s.step === 2 && !!g.mech.piloted,
    win: 'COOPER IS A PILOT NOW! The hurt mech is his, and it is getting stronger. Part 5 keeps going...',
  },
  // 148, Patrick: "I want the enemy to be the Outcast." Cooper is on Team Manila, which has always fought the Outcast.
  // "They fight with mechs, ships, and the last of the Tri League." Your first real fight in your new mech.
  {
    title: 'The Outcast Attack', ...P5(), needsMech: true,
    brief: 'The Outcast saw your mech wake up, Cooper. Now they are coming: Outcast MECHS, an Outcast SHIP, and the last of the Tri Legion. Team Manila has fought them for a long time. Show them what a new pilot can do!',
    start(g, s) {
      g.placeManilaWreck();
      const B = g.city.places.base, W = g.manilaScene.wreckAt;
      g.placeLava(Math.max(0, Math.min(40, Math.round(+PLANET_4547B.lavaPools) || 0)), [{ x: B.x, z: B.z, r: 260 }, { x: W.x, z: W.z, r: 260 }]);
      s.n = Math.max(1, Math.min(10, Math.round(+OUTCAST.mechs) || 3)); s.hp = Math.max(200, Math.min(5000, +OUTCAST.mechHp || 900));
      s.ships = Math.max(0, Math.min(3, Math.round(+OUTCAST.ships) || 0)); s.per = Math.max(0, Math.min(4, Math.round(+OUTCAST.tripodsPerShip) || 0));
      s.sent = 0; s.shipsSent = 0; s.w = 4; s.t = 0;
      g.nav.say('oc1', 'Here they come! Outcast mechs are dropping out of the sky. Their weak spot is the COCKPIT, up in the head!', 3, 0);
    },
    tick(g, s, dt) {
      s.t += dt; s.w -= dt;
      for (const k of g.kaijus) if (k.isOutcast && k.dead && !k.counted) { k.counted = true; s.down = (s.down || 0) + 1; }
      const live = g.kaijus.filter((k) => k.isOutcast && !k.dead).length;
      if (s.sent < s.n && s.w <= 0 && live < 2) { s.sent++; s.w = 5; g.spawnOutcastMech(s.hp, OUTCAST.mechColor || '#b8202a'); }
      if (s.shipsSent < s.ships && s.t > 20 + s.shipsSent * 25) { s.shipsSent++; g.queueOutcastShip(s.per); }
    },
    goal: (g, s) => {
      const left = g.kaijus.filter((k) => !k.dead && !k.friendly && !k.gone).length;
      return s.sent < s.n || s.shipsSent < s.ships ? `Fight the Outcast (${s.down || 0}/${s.n} mechs down)` : `Beat the Outcast that are left (${left})`;
    },
    done: (g, s) => s.sent >= s.n && s.shipsSent >= s.ships && s.t > 25 && !g.kaijus.some((k) => !k.dead && !k.friendly),
    win: 'The Outcast ran away! Cooper and his mech won their very first fight. Team Manila is back! THE END OF PART 5. Part 6 is coming...',
  },
  // ---------------- PART 6: GROUND ZERO (Patrick, 2026-12-06). "It starts as Cooper in his base when he hears an unknown
  // roar, and he sees a new kaiju and the wreck of the Mark 3 Gipsy Orion." The kaiju is KNIFE HEAD. Numbers in patrick.js.
  {
    title: 'Ground Zero', part: 23, pandora: true, p4547: true, needsMech: true, scouts: 0, startAt: (g) => g.city.places.base,
    brief: 'PART 6: GROUND ZERO. Long ago the Mark 3 Gipsy Orion sealed the Breach, and the last kaiju were wiped out. Cooper is at the Team Manila base on 4547B. Everything is quiet... until a ROAR shakes the ground. Nobody has ever heard that roar before.',
    start(g, s) {
      g.placeManilaWreck();
      const B = g.city.places.base, W = g.manilaScene.wreckAt, R = g.city.bound - 150, m = g.mech.pos;
      g.placeLava(Math.max(0, Math.min(40, Math.round(+PLANET_4547B.lavaPools) || 0)), [{ x: B.x, z: B.z, r: 260 }, { x: W.x, z: W.z, r: 260 }]);
      let x = m.x + 450, z = m.z + 200;
      for (let i = 0; i < 200; i++) { // dry land for the wreck
        const a = Math.random() * 6.28, dd = 450 + Math.random() * 150, tx = THREE.MathUtils.clamp(m.x + Math.sin(a) * dd, -R, R), tz = THREE.MathUtils.clamp(m.z + Math.cos(a) * dd, -R, R);
        if (g.city.groundAt(tx, tz) < 4 || Math.hypot(tx - W.x, tz - W.z) < 400) continue;
        if (g.lava && g.lava.pools.some((q) => Math.hypot(q.x - tx, q.z - tz) < q.r + 90)) continue;
        if ([[70, 0], [-70, 0], [0, 70], [0, -70]].some(([ox, oz]) => g.city.groundAt(tx + ox, tz + oz) < 4)) continue;
        x = tx; z = tz; break;
      }
      const w = g.placeOrionWreck(x, z);
      s.t = 0; s.step = 0; s.w = w;
      // the cut scene: the roar, then look over at the wreck... and something climbs out next to it
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const V = THREE.Vector3; g.debugCam = { pos: new V(m.x, m.y + 70, m.z), look: new V(x, w.y + 40, z) };
      audio.play('roar', null, 1.2); g.shake(1.2);
      g.hud.alert('?!?!', 2, true);
      g.nav.say('gz1', 'What WAS that? I have never heard that roar before, Cooper. It came from over there...', 3, 0);
    },
    tick(g, s, dt) {
      s.t += dt; const w = s.w;
      if (s.step === 0) {
        if (!g.debugCam) g.debugCam = { pos: g.mech.pos.clone().setY(g.mech.pos.y + 70), look: new THREE.Vector3(w.x, w.y + 40, w.z) };
        g.debugCam.pos.lerp(new THREE.Vector3(w.x - 160, w.y + 90, w.z - 160).lerp(g.mech.pos, 0.3), dt * 0.6);
        if (s.t > 2.5 && !s.k) {
          const a = Math.random() * 6.28; s.k = g.spawnKnifeHead(w.x + Math.sin(a) * 90, w.z + Math.cos(a) * 90);
          g.hud.alert(`A NEW KAIJU: ${s.k.name}!`, 5, true);
          g.nav.say('gz2', `A new kaiju! Look at its head... it is a giant KNIFE! I am calling it ${s.k.name}. And next to it... that is a wrecked mech!`, 3, 0);
        }
        if (s.k) g.debugCam.look.lerp(s.k.pos.clone().setY(s.k.pos.y + s.k.height * 0.7), dt * 2);
        if (s.t > 8) { s.step = 1; g.debugCam = null; g.input.enabled = true; s.beacon = g.addBeacon(w.x, w.z, '#38d8ff'); }
        return;
      }
      const m = g.mech; if (!m || m.dead) return;
      if (s.step === 1 && Math.hypot(m.pos.x - w.x, m.pos.z - w.z) < 110) {
        s.step = 2; g.scene.remove(s.beacon);
        g.hud.alert(String(GIPSY_ORION.name || 'MARK 3 GIPSY ORION').toUpperCase(), 5, true);
        g.nav.say('gz3', `This wreck is the ${String(GIPSY_ORION.name || 'Mark 3 Gipsy Orion')}! The legend! It is the mech that sealed THE BREACH, back before the last kaiju were gone. Everyone thought the kaiju were finished... Its reactor ring is still spinning a little. Now get that Knife Head!`, 3, 0);
      }
    },
    goal: (g, s) => (s.step === 0 ? 'Watch!' : s.k && !s.k.dead ? (s.step === 1 ? `Check the wrecked mech, and beat ${s.k.name}` : `Beat ${s.k.name}!`) : 'Done'),
    done: (g, s) => !!(s.k && s.k.dead && s.step >= 1),
    failed: () => null,
    win: 'KNIFE HEAD IS DOWN! But where did it come from... and who piloted the Mark 3 Gipsy Orion? Part 6 has only just begun.',
  },
  // 150, THE LIVE EVENT (Patrick): "A portal opens and the Earth was scattered across different realities, so KBS
  // Infinite: new stuff, new worlds, that starts with a live event. Everything we have done goes to this moment."
  // "We get sucked in and Titan X fights us, and at the end all the friendly aliens go into the Zero Point, a particle
  // that is an infinite, and then KBS INFINITE."
  {
    title: 'The Live Event', part: 23, pandora: true, p4547: true, needsMech: true, scouts: 0, startAt: (g) => g.city.places.base,
    brief: 'LIVE EVENT! Everything you have done (the kaiju, the tripods, Starzilla, King Storm, Unkhon, the Outcast, Knife Head) has led to THIS moment. Something is happening to the sky over the base...',
    start(g, s) {
      g.placeManilaWreck();
      s.step = 0; s.t = 0;
      g.startLiveEvent();
    },
    tick(g, s, dt) {
      s.t += dt; const L = g.liveEvent;
      if (s.step === 0 && L && L.phase === 'inside' && L.t > 4) { s.step = 1; s.titan = g.spawnTitanX(); }
      if (s.step === 1 && s.titan && s.titan.dead) { // THE ZERO POINT
        s.step = 2; s.t = 0;
        const m = g.mech.pos, a = g.view.yaw;
        s.zp = new THREE.Vector3(m.x + Math.sin(a) * 350, 0, m.z + Math.cos(a) * 350); s.zp.y = g.city.groundAt(s.zp.x, s.zp.z) + 60;
        s.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }));
        s.ball.position.copy(s.zp); s.ball.scale.setScalar(1); g.scene.add(s.ball);
        s.halo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#c8f0ff', transparent: true, opacity: 0.35, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
        s.halo.position.copy(s.zp); g.scene.add(s.halo);
        const n = Math.max(1, Math.min(6, Math.round(+LIVE_EVENT.friends) || 3));
        s.friends = []; for (let i = 0; i < n; i++) s.friends.push(g.spawnKreeFriend());
        g.hud.alert('THE ZERO POINT!', 5, true);
        g.nav.say('zp1', 'Titan X is beaten! Look... a tiny bright light: the ZERO POINT. It is a particle that holds INFINITY inside it. And our friends, the Kree-Lin, are walking toward it...', 3, 0);
        g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
        g.debugCam = { pos: g.mech.pos.clone().add(new THREE.Vector3(-Math.sin(a) * 120, 110, -Math.cos(a) * 120)), look: s.zp.clone() };
      }
      if (s.step === 2) {
        const pulse = 18 + Math.sin(s.t * 6) * 4 + s.t * 3; s.ball.scale.setScalar(pulse); s.halo.scale.setScalar(pulse * 2.4);
        if (Math.random() < 0.6) g.fx.glow(s.zp.clone().add(new THREE.Vector3((Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120)), new THREE.Color('#c8f0ff'), 14, 0.5);
        if (s.t > 2) for (const f of s.friends) { // they walk into the Zero Point and are gone in a flash
          if (f.removeMe || f.emerging) continue;
          const d = Math.hypot(s.zp.x - f.pos.x, s.zp.z - f.pos.z);
          f.pos.x += (s.zp.x - f.pos.x) / Math.max(1, d) * 70 * dt; f.pos.z += (s.zp.z - f.pos.z) / Math.max(1, d) * 70 * dt; f.vel && f.vel.set(0, 0, 0);
          if (d < 40) { f.removeMe = true; f.dead = true; g.fx.flash(s.zp, '#ffffff', 20000, 0.6); g.fx.ring(s.zp, 10, 160, 0.8, '#c8f0ff', 0.9); audio.play('uiBig'); }
        }
        if (!s.allIn && s.t > 2 && s.friends.every((f) => f.removeMe)) { s.allIn = true; s.tEnd = s.t; g.nav.say('zp2', 'They are all inside... and the Zero Point is OPENING. Everything, forever. Welcome to...', 3, 0); }
        if (s.t > 30 && !s.allIn) { s.allIn = true; s.tEnd = s.t; for (const f of s.friends) { f.removeMe = true; f.dead = true; } }
        if (s.allIn && s.t > s.tEnd + 3 && !s.infinite) {
          s.infinite = true; s.ball.scale.setScalar(4000); s.ball.material.color.set('#ffffff');
          g.fx.flash(s.zp, '#ffffff', 200000, 2); audio.play('explosion', null, 1.6); g.shake(2);
          g.hud.alert('KBS INFINITE', 8, true);
        }
      }
    },
    goal: (g, s) => (s.step === 0 ? 'Live event!' : s.step === 1 ? `Beat ${s.titan ? s.titan.name : 'TITAN X'}!` : 'The Zero Point...'),
    done: (g, s) => !!(s.infinite && s.t > s.tEnd + 5),
    failed: () => null,
    win: 'K B S   I N F I N I T E. The Zero Point opened, and every reality is connected now. New worlds, new stuff... and it never ends. Patrick decides what comes next.',
  },
  // 151, KBS INFINITE WORLD 1 (Patrick): "Very great graphics, and a giant wall that keeps the kaiju out. But in the
  // cut scene it shows Knife Head break the wall." And: "Knife Head is going to kill Cooper by making the mech fall,
  // and the knife goes right through the head." So Knife Head cannot be beaten here. Stop the other kaiju, and then...
  {
    title: 'The Giant Wall', part: 24, infinite: true, scouts: 0, endTitle: 'COOPER...',
    brief: 'KBS INFINITE, WORLD 1. A whole city in a new reality, safe behind a GIANT WALL that keeps the kaiju out. The people here have never seen a kaiju get in. Until today...',
    start(g, s) {
      g.placeGiantWall(-900);
      s.step = 0; s.t = 0; s.bx = 40 + g.mech.pos.x * 0.2; s.sent = 0; s.next = 0;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      g.debugCam = { pos: new THREE.Vector3(s.bx - 260, 140, -560), look: new THREE.Vector3(s.bx, 120, -900) };
      g.hud.alert('KBS INFINITE: WORLD 1', 4, true);
    },
    tick(g, s, dt) {
      s.t += dt;
      if (s.k && !s.k.dead && s.step < 2) s.k.hp = Math.max(s.k.hp, s.k.maxHp * 0.4); // too tough to beat... this time
      if (s.step === 0) {
        if (!g.debugCam) g.debugCam = { pos: new THREE.Vector3(s.bx - 260, 140, -560), look: new THREE.Vector3(s.bx, 120, -900) };
        if (!s.k && s.t > 0.3) { s.k = g.spawnKnifeHead(s.bx, -1060); audio.play('roar'); }
        if (s.t > 2.5 && !s.thud) { s.thud = 1; g.shake(1); audio.play('stomp'); g.hud.alert('BOOM... BOOM...', 2, true); }
        if (s.t > 4 && !s.thud2) { s.thud2 = 1; g.shake(1.4); audio.play('stomp'); }
        if (s.t > 5.2 && s.k && !s.k.dead) { // KNIFE HEAD CHARGES THE WALL
          const k = Math.min(1, (s.t - 5.2) / 1.6); s.k.pos.z = -1060 + k * 220; s.k.pos.x = s.bx; s.k.emerging = false;
          if (s.k.root) s.k.root.position.set(s.k.pos.x, s.k.pos.y, s.k.pos.z);
          if (!s.broke && s.k.pos.z > -960) { s.broke = true; g.breakGiantWall(s.bx); audio.play('roar'); g.hud.alert('KNIFE HEAD BROKE THE WALL!', 4, true); }
        }
        if (s.t > 6.5) { const c = g.debugCam; c.pos.lerp(new THREE.Vector3(s.bx - 120, 70, -700), dt * 1.5); }
        if (s.t > 9.5) {
          s.step = 1; g.debugCam = null; g.input.enabled = true;
          // Knife Head backs off through the hole and waits (it cannot be beaten, so it must not fight you yet)
          s.k.emerging = true; s.kUpd = s.k.update; s.k.update = () => {}; s.kBack = 0;
          g.nav.say('wall1', 'Nobody ever got through that wall... until now. Knife Head went back out, but it made a HOLE, and more kaiju are coming through it! Stop them, Cooper!', 3, 0);
        }
      } else if (s.step === 1) {
        if (s.kBack < 1) { s.kBack = Math.min(1, s.kBack + dt / 3); s.k.pos.z = -840 - s.kBack * 260; s.k.root.position.copy(s.k.pos); s.k.root.rotation.y = Math.PI; if (s.kBack >= 1) s.k.root.visible = false; }
        const n = Math.max(0, Math.min(10, Math.round(+INFINITE_WALL.kaijuThrough) || 0));
        s.next -= dt;
        if (s.sent < n && s.next <= 0 && s.t > 14) {
          s.sent++; s.next = 9;
          const k = new Kaiju(g, { cat: 2, x: s.bx + (Math.random() - 0.5) * 80, z: -1000, from: 'ground' }); g.kaijus.push(k);
          g.hud.alert('ANOTHER KAIJU THROUGH THE WALL!', 2);
        }
        if (s.sent >= n && s.t > 16 && !g.kaijus.some((k) => !k.dead && !k.friendly && k !== s.k)) { s.step = 2; s.c = 0; }
      } else if (s.step === 2) { // COOPER'S LAST FIGHT (Patrick's cut scene)
        const m = g.mech, k = s.k; s.c += dt;
        if (!s.setup) {
          s.setup = true;
          g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
          m.update = () => {}; m.root.rotation.order = 'YXZ'; m.vel && m.vel.set(0, 0, 0);
          k.update = () => {}; k.root.rotation.order = 'YXZ'; k.emerging = false; k.takeDamage = () => {}; k.root.visible = true; // Knife Head comes back
          m.pos.set(s.bx, 0, -830); m.pos.y = g.city.groundAt(m.pos.x, m.pos.z); s.yaw = Math.PI; m.root.rotation.set(0, s.yaw, 0); m.root.position.copy(m.pos); // by the hole in the wall
          s.fw = new THREE.Vector3(Math.sin(s.yaw), 0, Math.cos(s.yaw));
          s.kFrom = m.pos.clone().addScaledVector(s.fw, 140); s.kFrom.y = g.city.groundAt(s.kFrom.x, s.kFrom.z);
          k.pos.copy(s.kFrom); k.yaw = s.yaw + Math.PI; k.root.rotation.set(0, k.yaw, 0); k.root.position.copy(k.pos);
          const side = new THREE.Vector3(s.fw.z, 0, -s.fw.x);
          g.debugCam = { pos: m.pos.clone().addScaledVector(s.fw, -150).addScaledVector(side, -110).setY(m.pos.y + 150), look: m.pos.clone().addScaledVector(s.fw, 10).setY(m.pos.y + 20) }; // from the city side
          g.hud.alert('KNIFE HEAD IS BACK!', 3, true); audio.play('roar');
          g.nav.say('kh1', 'Cooper, look out! KNIFE HEAD!', 3, 0);
        }
        // 0 to 1.2: Knife Head charges
        const run = Math.min(1, s.c / 1.2);
        const step2 = THREE.MathUtils.clamp((s.c - 2.6) / 1.6, 0, 1); // steps up over the fallen mech
        k.pos.copy(s.kFrom).addScaledVector(s.fw, -run * 70 - step2 * 45); k.root.position.copy(k.pos).setY(k.pos.y + Math.abs(Math.sin(s.c * 9)) * 3 * (1 - (run >= 1)));
        if (s.c > 1.2 && !s.hit) { s.hit = true; g.shake(2); audio.play('explosion', null, 1.2); g.fx.sparks(m.pos.clone().setY(m.pos.y + 40), 40); g.hud.alert('THE MECH IS FALLING!', 3, true); }
        // 1.2 to 2.4: the mech falls on its back
        const fall = THREE.MathUtils.clamp((s.c - 1.2) / 1.2, 0, 1), fe = fall * fall;
        m.root.rotation.x = -1.45 * fe; m.root.position.set(m.pos.x, m.pos.y + Math.sin(fe * 1.45) * 4, m.pos.z);
        if (fall >= 1 && !s.thump) { s.thump = true; g.shake(1.6); g.fx.groundDust(m.pos.clone(), 90, 40); audio.play('stomp'); }
        // 2.6 to 4.2: Knife Head leans over and lifts its knife... then STRIKES
        const lean = THREE.MathUtils.clamp((s.c - 2.6) / 1.6, 0, 1), strike = THREE.MathUtils.clamp((s.c - 4.2) / 0.25, 0, 1);
        const rip = THREE.MathUtils.clamp((s.c - 5.0) / 0.5, 0, 1); // Patrick: "He rips the head off"
        k.root.rotation.x = -0.25 * lean + 0.6 * strike - 0.75 * rip;
        if (s.c > 4.45 && !s.stab) {
          s.stab = true;
          const h = m.model.j.head.getWorldPosition(new THREE.Vector3());
          g.fx.flash(h, '#ffffff', 15000, 0.3); g.fx.sparks(h, 60); g.shake(1.6); audio.play('explosion', null, 1.2);
        }
        if (s.c > 5.05 && !s.ripped) { // KNIFE HEAD RIPS THE MECH'S HEAD OFF
          s.ripped = true;
          const hd = m.model.j.head; s.neck = hd.getWorldPosition(new THREE.Vector3());
          g.scene.attach(hd); s.hd = hd; s.hv = new THREE.Vector3(s.fw.z, 0, -s.fw.x).multiplyScalar(60).addScaledVector(s.fw, -20).setY(140); s.hs = new THREE.Vector3(4, 2, 3); // the head is thrown to the side, high in the air
          g.fx.sparks(s.neck, 120); g.fx.explosion(s.neck, 1); g.shake(2.4); audio.play('explosion', null, 1.6); audio.play('roar');
          g.hud.alert('KNIFE HEAD RIPPED OFF THE HEAD!', 3, true);
          const sd = new THREE.Vector3(s.fw.z, 0, -s.fw.x); g.debugCam = { pos: s.neck.clone().addScaledVector(sd, -90).addScaledVector(s.fw, -90).setY(s.neck.y + 80), look: s.neck.clone().addScaledVector(sd, 40).setY(s.neck.y + 40) }; // a closer look
        }
        if (s.hd && !s.hdDown) { // the head flies through the air and lands
          s.hv.y -= 160 * dt; s.hd.position.addScaledVector(s.hv, dt); s.hd.rotation.x += s.hs.x * dt; s.hd.rotation.z += s.hs.z * dt;
          if (Math.random() < 0.5) g.fx.fire(s.hd.position.clone(), 0.4);
          const gy = g.city.groundAt(s.hd.position.x, s.hd.position.z) + 3;
          if (s.hd.position.y < gy && s.hv.y < 0) { s.hd.position.y = gy; s.hdDown = true; g.fx.dust(s.hd.position, 1.5, 3); audio.play('stomp'); }
        }
        if (s.neck && s.c < 9 && Math.random() < 0.4) g.fx.sparks(s.neck, 4);
        if (s.c > 6.6 && !s.static) { // the cockpit camera cuts out
          s.static = true;
          const d = document.createElement('div'); d.id = 'kbs-static';
          d.style.cssText = 'position:fixed;inset:0;z-index:50;pointer-events:none;background:#111;display:flex;align-items:center;justify-content:center;font:700 34px system-ui;color:#9fe;letter-spacing:6px';
          const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;opacity:.55';
          const t = document.createElement('div'); t.textContent = 'SIGNAL LOST'; t.style.position = 'relative';
          d.append(cv, t); document.body.append(d); s.cv = cv;
          g.nav.say('kh2', 'Cooper? Cooper, can you hear me?', 3, 0);
        }
        if (s.cv) { const x = s.cv.getContext('2d'), im = x.createImageData(160, 120); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); }
        if (s.c > 9.2 && !s.say3) { s.say3 = true; g.nav.say('kh3', 'Cooper... please answer... ... ...', 3, 0); }
        if (s.c > 12.2 && s.cv) { const d = document.getElementById('kbs-static'); if (d) d.remove(); s.cv = null; s.gone = true; k.root.rotation.x = 0; }
        if (s.gone) { // Knife Head walks back out through the hole
          const to = new THREE.Vector3(s.bx - k.pos.x, 0, -1100 - k.pos.z); const dd = to.length();
          if (dd > 5) { to.normalize(); k.pos.addScaledVector(to, 45 * dt); k.yaw = Math.atan2(to.x, to.z); k.root.rotation.y = k.yaw; }
          k.root.position.copy(k.pos).setY(k.pos.y + Math.abs(Math.sin(s.c * 5)) * 2);
          g.debugCam.look.lerp(k.pos.clone().setY(k.pos.y + 50), dt);
        }
      }
    },
    goal: (g, s) => (s.step === 0 ? 'Watch the wall...' : s.step === 1 ? 'Stop the kaiju coming through the hole!' : '...'),
    done: (g, s) => s.step === 2 && s.c > 15.5,
    failed: () => null,
    win: 'Cooper fought to the very end. He kept the city safe from every kaiju that came through the wall... except one. Knife Head is still out there. Somebody has to stop it.',
  },
  // 152, HARDIN WALKER, TRAINING 1: THE NEURAL LINK (Patrick: "to handle the neural link")
  // The pilot's brain is linked to the mech. Stay calm and the link grows. Let it fade and the mech freezes.
  {
    title: 'Training 1: The Neural Link', part: 25, infinite: true, sim: true, scouts: 0,
    brief: 'You are HARDIN WALKER, a soldier in the city behind the Giant Wall. After what happened to Cooper, the city needs a new pilot. All training happens in the SIMULATOR. First lesson: the NEURAL LINK. Your brain and the mech think together. Stay calm, keep the link strong, and walk through the sync rings.',
    start(g, s) {
      const H = HARDIN, n = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d));
      s.cfg = { drain: n(H.linkDrain, 1, 20, 5), refill: n(H.ringRefill, 10, 100, 45), calm: n(H.calmSpeed, 5, 50, 20), stall: n(H.stallSeconds, 1, 10, 3), rings: Math.round(n(H.rings, 2, 10, 5)) };
      g.placeGiantWall(-900);
      g.simLook(); // training is a simulation
      s.link = 0; s.step = 0; s.stall = 0; s.pin = g.mech.pos.clone(); s.got = 0;
      const road = [[0, -110], [0, -330], [220, -330], [220, -550], [0, -550], [-220, -550], [-220, -330], [-220, -110], [-440, -110], [-440, 110]];
      s.rings = road.slice(0, s.cfg.rings).map(([x, z]) => ({ x, z, done: false, b: g.addBeacon(x, z, '#38d8ff') }));
      const d = document.createElement('div'); d.id = 'kbs-link';
      d.style.cssText = 'position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:20;width:300px;font:700 13px system-ui;color:#bff;text-align:center;letter-spacing:2px;pointer-events:none;text-shadow:0 1px 3px #000';
      d.innerHTML = '<div>NEURAL LINK <span id="kbs-link-n">0</span>%</div><div style="height:12px;margin-top:4px;border:2px solid #7ef;border-radius:7px;background:#0a1a24;overflow:hidden"><div id="kbs-link-bar" style="height:100%;width:0;background:linear-gradient(90deg,#38d8ff,#b8ffff)"></div></div>';
      document.body.append(d);
      g.hud.alert('NEURAL LINK: STARTING UP', 4, true);
      g.nav.say('hw1', 'Hardin, this is Atles. Welcome to the simulator. You are linked to the mech now. Do not touch ANYTHING. Just stay calm and let the link fill up.', 3, 0);
    },
    tick(g, s, dt) {
      const m = g.mech, c = s.cfg;
      if (s.step === 0) { // stay calm: no keys
        m.pos.copy(s.pin); m.vel && m.vel.set(0, 0, 0);
        if (g.input.keys.size === 0) s.link = Math.min(100, s.link + c.calm * dt);
        else if (!s.warned || s.t - s.warned > 3) { s.link = Math.max(0, s.link - 15); s.warned = s.t || 0; g.hud.alert('TOO JUMPY! STAY CALM...', 2); }
        if (s.link >= 100) { s.step = 1; g.hud.alert('LINK 100%! YOU CAN MOVE!', 3, true); audio.play('uiBig'); g.nav.say('hw2', 'You did it! Now the link will fade a little as you move. Walk through the blue sync rings to keep it strong.', 3, 0); }
      } else if (s.step === 1) {
        if (s.stall > 0) { // the link dropped: the mech freezes
          s.stall -= dt; m.pos.copy(s.pin); m.vel && m.vel.set(0, 0, 0);
          if (s.stall <= 0) { s.link = 40; g.hud.alert('LINK BACK ONLINE', 2); }
        } else {
          s.link = Math.max(0, s.link - c.drain * dt); s.pin.copy(m.pos);
          if (s.link <= 0) { s.stall = c.stall; g.shake(0.8); audio.play('thunder', null, 0.4); g.hud.alert('LINK LOST! THE MECH IS FROZEN!', c.stall, true); }
        }
        for (const r of s.rings) if (!r.done && Math.hypot(m.pos.x - r.x, m.pos.z - r.z) < 30) {
          r.done = true; s.got++; g.scene.remove(r.b); s.link = Math.min(100, s.link + c.refill); audio.play('uiBig');
          g.fx.ring({ x: r.x, y: m.pos.y + 3, z: r.z }, 4, 80, 0.8, '#38d8ff', 0.9);
          g.hud.alert(`SYNC RING ${s.got} / ${s.rings.length}`, 2);
        }
        if (s.got >= s.rings.length) { s.step = 2; s.t2 = 0; g.nav.say('hw3', 'Perfect sync, Hardin. You can handle the neural link. That is training 1 done!', 3, 0); }
      } else { s.t2 += dt; if (s.t2 > 2.5) { const d = document.getElementById('kbs-link'); if (d) d.remove(); } }
      s.t = (s.t || 0) + dt;
      const n = document.getElementById('kbs-link-n'), bar = document.getElementById('kbs-link-bar');
      if (n) n.textContent = Math.round(s.link); if (bar) { bar.style.width = s.link + '%'; bar.style.background = s.link < 25 ? '#ff5a5a' : 'linear-gradient(90deg,#38d8ff,#b8ffff)'; }
    },
    goal: (g, s) => (s.step === 0 ? 'Stay calm: do not touch anything' : s.step === 1 ? `Sync rings ${s.got} / ${s.rings.length}` : 'Training done!'),
    done: (g, s) => s.step === 2 && s.t2 > 3,
    failed: () => null,
    win: 'TRAINING 1 COMPLETE! Hardin Walker can handle the neural link. Four more lessons to go before Hardin is a real pilot.',
  },
  // 153, TRAINING 2: RUNNING ON WALLS (Patrick: "wall tuning... running on walls")
  // In the simulator, the floor next to the Giant Wall turns into a deep red pit. The only way across is to RUN ON THE
  // WALLS: the Giant Wall on one side and a hologram wall on the other. Stay close to a wall and keep moving!
  {
    title: 'Training 2: Running on Walls', part: 25, infinite: true, sim: true, scouts: 0,
    brief: 'Training 2, in the simulator. The floor has turned into a deep PIT. To cross it you must RUN ON THE WALLS. Get close to a wall and keep moving fast, and the mech will run right along it.',
    start(g, s) {
      const H = HARDIN, n = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d));
      s.h = n(H.wallRunHeight, 10, 80, 40); s.v = n(H.wallRunSpeed, 5, 30, 12);
      g.placeGiantWall(-900);
      // the hologram wall on the other side, and the pits between the walls
      const Z1 = -800, Z0 = -882; s.Z0 = Z0; s.Z1 = Z1;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(760, 160, 8), new THREE.MeshStandardMaterial({ color: '#06121c' }));
      wall.position.set(0, g.city.groundAt(0, Z1) + 70, Z1 - 4); g.scene.add(wall);
      s.pits = [[-320, -140], [-80, 110], [170, 330]];
      const red = new THREE.MeshBasicMaterial({ color: '#ff2a4a', transparent: true, opacity: 0.55, depthWrite: false, fog: false });
      for (const [a, b] of s.pits) { const p = new THREE.Mesh(new THREE.PlaneGeometry(b - a, Z1 - Z0 - 8), red); p.rotation.x = -Math.PI / 2; p.position.set((a + b) / 2, g.city.groundAt((a + b) / 2, -840) + 0.8, (Z0 + Z1) / 2 - 4); g.scene.add(p); }
      g.simLook();
      s.start = new THREE.Vector3(-380, 0, -840); s.start.y = g.city.groundAt(s.start.x, s.start.z);
      s.finish = g.addBeacon(390, -840, '#7dff7a');
      s.safe = s.start.clone();
      const m = g.mech; m.pos.copy(s.start); m.yaw = Math.PI / 2; g.view.yaw = Math.PI / 2;
      s.falls = 0; s.step = 0;
      g.nav.say('wr1', 'Hardin, see the red pits? Fall in and the simulator puts you back. Get right next to a wall and RUN. Your mech will run along the wall!', 3, 0);
    },
    tick(g, s, dt) {
      if (s.step !== 0) { s.t2 = (s.t2 || 0) + dt; return; }
      const m = g.mech, p = m.pos, sp = Math.hypot(m.vel.x, m.vel.z), gy = g.city.groundAt(p.x, p.z);
      const inPit = p.z > s.Z0 && p.z < s.Z1 && s.pits.some(([a, b]) => p.x > a && p.x < b);
      const nearWall = p.z < s.Z0 + 24 ? -1 : p.z > s.Z1 - 24 ? 1 : 0; // -1: the Giant Wall, 1: the hologram wall
      const running = nearWall !== 0 && sp > s.v && inPit;
      s.lift = THREE.MathUtils.lerp(s.lift || 0, running ? s.h : 0, Math.min(1, dt * 8));
      if (s.lift > 0.5) { p.y = gy + s.lift; m.root.position.y = p.y; m.root.rotation.z = nearWall * -0.55 * (s.lift / s.h); if (Math.random() < 0.4) g.fx.sparks(new THREE.Vector3(p.x, p.y + 5, nearWall < 0 ? s.Z0 : s.Z1), 3); }
      else m.root.rotation.z = 0;
      if (running && !s.told) { s.told = true; g.hud.alert('WALL RUN!', 2, true); audio.play('uiBig'); }
      if (!inPit && m.onGround && !s.pits.some(([a]) => p.x > a - 45 && p.x <= a)) s.safe.copy(p); // a run-up spot, not right at the edge
      if (inPit && !running && s.lift < 4 && m.onGround) { // fell into the pit
        s.falls++; g.hud.alert('YOU FELL! THE SIMULATOR PUT YOU BACK', 2, true); audio.play('thunder', null, 0.3);
        p.copy(s.safe); m.vel.set(0, 0, 0); s.lift = 0; m.root.rotation.z = 0;
        if (s.falls === 3) g.nav.say('wr2', 'Tip: hold SHIFT to sprint. You need speed to stick to the wall!', 3, 0);
      }
      if (p.x > 370 && Math.abs(p.z + 840) < 60) { s.step = 1; g.scene.remove(s.finish); m.root.rotation.z = 0; g.hud.alert('COURSE COMPLETE!', 3, true); audio.play('uiBig'); g.nav.say('wr3', 'You ran on the walls, Hardin! That is training 2 done.', 3, 0); }
    },
    goal: (g, s) => (s.step === 0 ? 'Run on the walls to cross the pits. Reach the green light!' : 'Training done!'),
    done: (g, s) => s.step === 1 && s.t2 > 3,
    failed: () => null,
    win: 'TRAINING 2 COMPLETE! Hardin Walker can run on walls. Three more lessons to go.',
  },
  // 154, TRAINING 3: WEAPONS (Patrick: "weapons"). Hologram targets pop up around you. Some are close (good for the
  // sword), some are far and high (good for the cannon). Hit the red bullseye for triple damage.
  {
    title: 'Training 3: Weapons', part: 25, infinite: true, sim: true, scouts: 0,
    brief: 'Training 3, in the simulator: WEAPONS. Hologram targets will pop up all around you. Use your sword on the close ones and your cannon on the far ones. Hit the red bullseye for triple damage!',
    start(g, s) {
      g.placeGiantWall(-900); g.simLook();
      s.n = Math.round(Math.max(3, Math.min(20, +HARDIN.targets || 8))); s.made = 0; s.next = 0; s.list = []; s.step = 0;
      g.nav.say('tw1', 'Weapons training, Hardin. Targets are coming up. Close ones: sword. Far ones: cannon. Aim for the red bullseye!', 3, 0);
    },
    tick(g, s, dt) {
      if (s.step === 1) { s.t2 += dt; return; }
      s.next -= dt;
      if (s.made < s.n && s.next <= 0 && s.list.filter((t) => !t.dead).length < 3) {
        const m = g.mech.pos, far = s.made % 2 === 1, a = g.view.yaw + (Math.random() - 0.5) * 1.6, d = far ? 260 + Math.random() * 120 : 60 + Math.random() * 30;
        s.list.push(g.spawnHoloTarget(m.x + Math.sin(a) * d, m.z + Math.cos(a) * d, far)); s.made++; s.next = 1.5;
        g.hud.alert(far ? 'FAR TARGET: USE THE CANNON' : 'CLOSE TARGET: USE THE SWORD', 2);
      }
      const hit = s.list.filter((t) => t.dead).length;
      if (hit >= s.n) { s.step = 1; s.t2 = 0; g.hud.alert('ALL TARGETS HIT!', 3, true); g.nav.say('tw2', 'Every target down! You know your weapons, Hardin.', 3, 0); }
    },
    goal: (g, s) => (s.step === 0 ? `Targets hit ${s.list.filter((t) => t.dead).length} / ${s.n}` : 'Training done!'),
    done: (g, s) => s.step === 1 && s.t2 > 3,
    failed: () => null,
    win: 'TRAINING 3 COMPLETE! Hardin Walker knows how to use every weapon. Two more lessons to go.',
  },
  // 155, TRAINING 4: MOVEMENT (Patrick: "movement"). Run through glowing gates, one after another, and JUMP over the
  // red hologram barriers (Space). The clock shows how fast you did it.
  {
    title: 'Training 4: Movement', part: 25, infinite: true, sim: true, scouts: 0,
    brief: 'Training 4, in the simulator: MOVEMENT. Run through the glowing gates in order. Red barriers block the road: JUMP over them with Space. Sprint with Shift to go faster!',
    start(g, s) {
      g.placeGiantWall(-900); g.simLook();
      const n = Math.round(Math.max(3, Math.min(15, +HARDIN.gates || 8)));
      const path = [[0, -110], [0, -330], [220, -330], [440, -330], [440, -110], [440, 110], [220, 110], [0, 110], [-220, 110], [-220, -110], [-220, -330], [-440, -330], [-440, -550], [-220, -550], [0, -550]];
      const gm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#7dff7a', emissiveIntensity: 1.8 });
      s.gates = path.slice(0, n).map(([x, z], i) => {
        const r = new THREE.Mesh(new THREE.TorusGeometry(26, 2.5, 8, 32), i === 0 ? gm : gm.clone());
        const [px, pz] = i ? path[i - 1] : [0, 60]; r.rotation.y = Math.atan2(x - px, z - pz);
        r.position.set(x, g.city.groundAt(x, z) + 28, z); g.scene.add(r); return { x, z, r };
      });
      for (const gt of s.gates.slice(1)) gt.r.material.emissiveIntensity = 0.3;
      // red barriers you must jump: half-way between some gates
      const bm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff3a5a', emissiveIntensity: 1.6, transparent: true, opacity: 0.8 });
      s.bars = [];
      for (let i = 1; i < s.gates.length; i += 2) {
        const A = i ? s.gates[i - 1] : { x: 0, z: 60 }, B = s.gates[i], x = (A.x + B.x) / 2, z = (A.z + B.z) / 2;
        const along = Math.abs(B.x - A.x) > Math.abs(B.z - A.z) ? 'x' : 'z';
        const b = new THREE.Mesh(new THREE.BoxGeometry(along === 'x' ? 4 : 40, 9, along === 'x' ? 40 : 4), bm);
        b.position.set(x, g.city.groundAt(x, z) + 4.5, z); g.scene.add(b); s.bars.push({ x, z, along, b });
      }
      s.i = 0; s.time = 0; s.step = 0;
      g.nav.say('tm1', 'Movement training! Run through the bright green gate. Jump the red barriers with Space. Go, go, go!', 3, 0);
    },
    tick(g, s, dt) {
      if (s.step === 1) { s.t2 += dt; return; }
      s.time += dt;
      const m = g.mech, p = m.pos, gt = s.gates[s.i];
      for (const b of s.bars) { // a barrier pushes you back unless you jump over it
        const d = b.along === 'x' ? p.x - b.x : p.z - b.z, side = b.along === 'x' ? Math.abs(p.z - b.z) : Math.abs(p.x - b.x);
        if (Math.abs(d) < 8 && side < 22 && p.y < g.city.groundAt(p.x, p.z) + 4) {
          if (b.along === 'x') p.x = b.x + Math.sign(d || -1) * 8; else p.z = b.z + Math.sign(d || 1) * 8;
          m.vel.multiplyScalar(0.2); if (!s.bump || s.time - s.bump > 2) { s.bump = s.time; g.hud.alert('JUMP! (Space)', 1.5, true); }
        }
      }
      if (Math.hypot(p.x - gt.x, p.z - gt.z) < 28) {
        gt.r.material.emissive.set('#38d8ff'); gt.r.material.emissiveIntensity = 0.5; audio.play('uiBig');
        g.fx.ring({ x: gt.x, y: gt.r.position.y, z: gt.z }, 4, 50, 0.5, '#7dff7a', 0.9);
        s.i++;
        if (s.i >= s.gates.length) { s.step = 1; s.t2 = 0; g.hud.alert(`COURSE DONE IN ${Math.round(s.time)} SECONDS!`, 4, true); g.nav.say('tm2', `${Math.round(s.time)} seconds! Great moves, Hardin.`, 3, 0); }
        else { s.gates[s.i].r.material.emissiveIntensity = 1.8; g.hud.alert(`GATE ${s.i} / ${s.gates.length}`, 1.5); }
      }
    },
    goal: (g, s) => (s.step === 0 ? `Gate ${s.i + 1} of ${s.gates.length} · ${Math.round(s.time)}s` : 'Training done!'),
    done: (g, s) => s.step === 1 && s.t2 > 3.5,
    failed: () => null,
    win: 'TRAINING 4 COMPLETE! Hardin Walker can run, sprint and jump like a real pilot. One more lesson to go: battling kaiju!',
  },
  // 156, TRAINING 5: BATTLING KAIJU (Patrick: "battling kaiju"). The last test. Hologram kaiju made of light, but they
  // fight like real ones. Beat them all and Hardin is a PILOT.
  {
    title: 'Training 5: Battling Kaiju', part: 25, infinite: true, sim: true, scouts: 0, endTitle: 'HARDIN IS A PILOT!',
    brief: 'Training 5, the FINAL TEST: BATTLING KAIJU. The simulator makes kaiju out of light, and they fight like the real thing. If your armor runs out, the simulator stops and you try again. Beat them all and you will be a real pilot.',
    start(g, s) {
      g.placeGiantWall(-900); g.simLook();
      s.n = Math.round(Math.max(1, Math.min(10, +HARDIN.holoKaiju || 4))); s.sent = 0; s.next = 2; s.list = []; s.step = 0;
      g.nav.say('tk1', 'Final test, Hardin. Hologram kaiju, one at a time. They get bigger each time. Remember everything you learned!', 3, 0);
    },
    tick(g, s, dt) {
      if (s.step === 1) { s.t2 += dt; return; }
      s.next -= dt;
      if (s.sent < s.n && s.next <= 0 && !s.list.some((k) => !k.dead)) {
        const m = g.mech.pos, a = g.view.yaw + (Math.random() - 0.5), d = 260;
        const cat = Math.min(4, 1 + Math.floor(s.sent * 3 / Math.max(1, s.n - 1)));
        const k = g.holoKaiju(new Kaiju(g, { cat, x: m.x + Math.sin(a) * d, z: m.z + Math.cos(a) * d, from: 'ground' }));
        g.kaijus.push(k); s.list.push(k); s.sent++; s.next = 2.5;
        g.hud.alert(`HOLOGRAM KAIJU ${s.sent} / ${s.n}: CATEGORY ${cat}`, 3, true);
      }
      if (s.sent >= s.n && s.list.every((k) => k.dead)) { s.step = 1; s.t2 = 0; g.hud.alert('SIMULATION COMPLETE', 3, true); g.nav.say('tk2', 'You did it, Hardin. You are not a soldier in training any more. You are a PILOT. Cooper would be proud.', 3, 0); }
    },
    goal: (g, s) => (s.step === 0 ? `Hologram kaiju ${s.list.filter((k) => k.dead).length} / ${s.n}` : 'Training done!'),
    done: (g, s) => s.step === 1 && s.t2 > 4,
    failed: () => null,
    win: 'TRAINING COMPLETE! Hardin Walker passed every test: the neural link, running on walls, weapons, movement and battling kaiju. Hardin is a real PILOT now.',
  },
  // 157, HARDIN'S FIRST REAL MISSION (Patrick: "He fights a category 1 kaiju to assist Infinite")
  // No more simulator. A real Category 1 kaiju comes through the hole Knife Head made in the Giant Wall.
  {
    title: 'First Real Fight', part: 26, infinite: true, scouts: 0, startAt: () => new THREE.Vector3(0, 0, -660), // on the road near the wall
    brief: 'No more simulator, Hardin. This is REAL. A small Category 1 kaiju just came through the hole Knife Head made in the Giant Wall. Help protect the city of KBS Infinite!',
    start(g, s) {
      g.placeGiantWall(-900); s.bx = 40; g.breakGiantWall(s.bx); // the hole is still there
      const k = new Kaiju(g, { cat: 1, x: s.bx, z: -960, from: 'ground' }); g.kaijus.push(k); s.k = k; s.step = 0;
      g.hud.alert('REAL KAIJU! CATEGORY 1', 4, true);
      g.nav.say('h157a', 'Hardin, this is not a simulation. A real Category 1 kaiju is coming through the hole in the wall. It is small... but it is real. You can do this.', 3, 0);
    },
    tick(g, s, dt) {
      if (s.step === 0 && s.k.dead) { s.step = 1; s.t2 = 0; g.nav.say('h157b', 'Kaiju down! Your first real win, Hardin. The people of KBS Infinite are cheering for you!', 3, 0); }
      if (s.step === 1) s.t2 += dt;
    },
    goal: (g, s) => (s.step === 0 ? 'Beat the Category 1 kaiju!' : 'You did it!'),
    done: (g, s) => s.step === 1 && s.t2 > 3,
    failed: () => null,
    win: 'FIRST REAL WIN! Hardin Walker beat a real Category 1 kaiju and helped protect KBS Infinite. The city has a new pilot.',
  },
  // MISSION 158 (Patrick, 2026-12-06): "rider is on a pelican, he drops and he runs to the escape pod to get away."
  // "Hardin is actually Cooper." "He landed the escape pod on another ship."
  {
    title: 'The Pelican', part: 26, infinite: true, scouts: 0, endTitle: 'HARDIN IS COOPER!',
    startAt: () => new THREE.Vector3(0, 0, -120),
    brief: 'Hardin rides the PELICAN, a flying dropship, out to the hole in the Giant Wall. But something big is waiting behind that wall...',
    start(g, s) {
      g.placeGiantWall(-900); s.bx = 40; g.breakGiantWall(s.bx);
      g.goOnFoot(); const p = g.pilot; p.root.visible = false; // Hardin is inside the Pelican
      s.ship = g.makeDropship(); s.ship.rotation.y = Math.PI; // it flies toward the wall
      s.step = 0; s.t = 0; s.pieces = []; s.ft = 3;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      g.debugCam = { pos: new THREE.Vector3(60, 190, -45), look: new THREE.Vector3(0, 150, -120) };
      g.hud.alert(`${String(PELICAN.name || 'PELICAN').toUpperCase()}: TAKING OFF`, 3, true);
      g.nav.say('pel1', `${PELICAN.name || 'Pelican'}, take Hardin out to the hole in the Giant Wall. Fly low and fast.`, 3, 0);
    },
    tick(g, s, dt) {
      s.t += dt; const p = g.pilot, sh = s.ship;
      const num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, Number.isFinite(+v) ? +v : d));
      if (s.step === 0) {
        // the flight: straight at the wall, then a kaiju blast from behind the wall hits it at 3.2 seconds
        const hitT = 3.2, z0 = -120 - 60 * Math.min(s.t, hitT), u = Math.max(0, s.t - hitT);
        const crashT = 3.3, w = Math.min(u, crashT) / crashT;
        sh.position.set(Math.sin(u * 2) * 8 * (1 - w), 150 - 145 * w * w, z0 - 45 * Math.min(u, crashT));
        sh.position.y = Math.max(sh.position.y, g.city.groundAt(sh.position.x, sh.position.z) + 3);
        sh.rotation.set(-0.35 * w, Math.PI, u > 0 && !s.crashed ? Math.sin(u * 5) * 0.5 : 0.25);
        if (s.t > 2 && !s.k) { // the kaiju that shot it down
          s.k = new Kaiju(g, { cat: 1, x: s.bx, z: -980, from: 'ground' }); g.kaijus.push(s.k);
          s.k.chasePilot = true; s.k.speed = num(PELICAN.kaijuSpeed, 5, 40, 15); s.k.dmg = 20;
        }
        if (s.t > 2.6 && s.t < hitT) { // the blast flies at the Pelican
          const from = new THREE.Vector3(s.bx, 60, -900), k = (s.t - 2.6) / (hitT - 2.6);
          g.fx.glow(from.lerp(sh.position, k), new THREE.Color('#5dff8a'), 30, 0.25);
        }
        if (s.t >= hitT && !s.hit) {
          s.hit = true; g.fx.explosion(sh.position.clone(), 1.4); g.shake(1.4); audio.play('explosion', null, 1);
          g.hud.alert(`${String(PELICAN.name || 'PELICAN').toUpperCase()} IS HIT!`, 3, true);
          g.nav.say('pel2', 'We are hit! We are going down! Hardin, JUMP!', 3, 0);
        }
        if (s.hit && !s.crashed) { g.fx.smokeTrail(sh.position.clone(), 2); if (Math.random() < 0.5) g.fx.fire(sh.position.clone(), 1.2); }
        if (s.t > 4 && !s.dropped) { // HARDIN DROPS out of the back ramp
          s.dropped = true; p.root.visible = true;
          p.pos.copy(sh.position).add(new THREE.Vector3(0, -6, 12)); p.vel.set(0, 0, 4); p.chuteOpen = false; p.onGround = false;
          g.hud.alert('HARDIN JUMPS!', 2, true);
        }
        if (!s.dropped) { p.pos.copy(sh.position); p.vel.set(0, 0, 0); } // still riding inside
        else if (!p.onGround && p.pos.y - p.groundHeight() > 25) p.chuteOpen = false; // free fall, then the chute pops
        if (u >= crashT && !s.crashed) { // THE PELICAN CRASHES
          s.crashed = true; s.crashAt = sh.position.clone();
          g.fx.explosion(sh.position.clone(), 2.6); g.fx.flash(sh.position.clone(), '#ffb43a', 14000, 0.5); g.shake(2, sh.position);
          g.fx.groundDust(sh.position.clone(), 60, 40); audio.play('explosion', null, 1.3);
          g.city.damageArea(sh.position.clone(), 30, 600, { source: 'tripod', force: 1 });
        }
        // camera: watch the Pelican, then follow Hardin down
        const c = g.debugCam;
        if (!s.dropped) { c.pos.copy(sh.position).add(new THREE.Vector3(60, 40, 75)); c.look.copy(sh.position); }
        else { c.pos.lerp(p.pos.clone().add(new THREE.Vector3(26, 16, 40)), Math.min(1, dt * 3)); c.look.lerp(p.pos.clone().add(new THREE.Vector3(0, 2, -30)), Math.min(1, dt * 3)); }
        if (s.dropped && s.crashed && p.onGround && s.t > 7.5) {
          s.step = 1; g.debugCam = null; g.input.enabled = true; g.view.yaw = 0;
          const d = num(PELICAN.podDistance, 150, 800, 400), B = g.city.bound - 60;
          s.pod = g.makeEscapePod(0, Math.min(B, p.pos.z + d)); s.beacon = g.addBeacon(s.pod.x, s.pod.z, '#38d8ff');
          g.hud.alert('RUN TO THE ESCAPE POD!', 4, true);
          g.nav.say('pel3', 'Hardin, you made it down! But that kaiju is coming through the wall, and it is after YOU. Run to the escape pod! Hold SHIFT to sprint!', 3, 0);
        }
      } else if (s.step === 1) {
        if (s.crashAt && Math.random() < 0.3) g.fx.fire(s.crashAt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 20, 2, (Math.random() - 0.5) * 30)), 1.4);
        s.pod.ring.rotation.z += dt * 3;
        // burning pieces of the Pelican rain down. A red ring shows where one will land: get out of the ring!
        const n = num(PELICAN.fallingPieces, 0, 8, 3);
        s.ft -= dt;
        if (n > 0 && s.ft <= 0) {
          s.ft = 6 / n; const a = Math.random() * 6.28, r = 6 + Math.random() * 40;
          const x = p.pos.x + Math.sin(a) * r, z = p.pos.z + Math.cos(a) * r + 15, y = g.city.groundAt(x, z);
          s.pieces.push({ x, z, y, t: 1.3 }); g.fx.ring({ x, y: y + 1, z }, 12, 12, 1.3, '#ff3a3a', 0.9);
        }
        for (const q of s.pieces) {
          q.t -= dt;
          if (q.t > 0 && q.t < 0.6) g.fx.glow(new THREE.Vector3(q.x, q.y + q.t * 160, q.z), new THREE.Color('#ff9a3a'), 14, 0.3);
          if (q.t <= 0 && !q.hit) {
            q.hit = true; const at = new THREE.Vector3(q.x, q.y + 2, q.z);
            g.fx.explosion(at, 0.8); g.fx.fire(at, 1); audio.play('explosion', at, 0.6); g.shake(0.6, at);
            if (Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < 12) p.takeDamage(15, at);
          }
        }
        s.pieces = s.pieces.filter((q) => !q.hit);
        if (Math.hypot(p.pos.x - s.pod.x, p.pos.z - s.pod.z) < 10) { s.step = 2; s.c = 0; }
      } else if (s.step === 2) { // THE ESCAPE POD BLASTS OFF... AND LANDS ON ANOTHER SHIP
        s.c += dt; const pod = s.pod;
        if (!s.setup) {
          s.setup = true; g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
          p.takeDamage = () => {}; p.root.visible = false; p.update = () => {}; g.scene.remove(s.beacon);
          if (s.k) s.k.chasePilot = false;
          s.from = pod.g.position.clone(); s.top = s.from.clone().add(new THREE.Vector3(0, 420, 60));
          s.sky = g.makeSkyShip(pod.x + 300, pod.y + 700, pod.z + 1500); s.land = s.sky.land;
          g.debugCam = { pos: s.from.clone().add(new THREE.Vector3(40, 12, 40)), look: s.from.clone().add(new THREE.Vector3(0, 12, 0)) };
          g.hud.alert('POD DOOR CLOSED. LAUNCH IN 3...', 1, true);
        }
        if (s.c > 1 && !s.l2) { s.l2 = 1; g.hud.alert('2...', 0.8, true); }
        if (s.c > 1.8 && !s.l1) { s.l1 = 1; g.hud.alert('1...', 0.8, true); }
        if (s.c > 2.6 && !s.go) { s.go = 1; g.hud.alert('BLAST OFF!', 2, true); audio.play('thunder', pod.g.position, 1); g.fx.groundDust(s.from.clone(), 40, 30); g.shake(1); }
        const up = THREE.MathUtils.clamp((s.c - 2.6) / 2.4, 0, 1), over = THREE.MathUtils.clamp((s.c - 5) / 3, 0, 1);
        if (over <= 0) pod.g.position.lerpVectors(s.from, s.top, up * up);
        else { pod.g.position.lerpVectors(s.top, s.land, 1 - (1 - over) * (1 - over)); pod.g.position.y += Math.sin(over * Math.PI) * 60; }
        if (up > 0 && over < 1) g.fx.glow(pod.g.position.clone(), new THREE.Color('#ffb03a'), 16, 0.35); // rocket flame
        if (over >= 1 && !s.landed) {
          s.landed = true; g.shake(0.8); audio.play('stomp'); g.fx.dust(pod.g.position, 2, 30);
          g.hud.alert('THE POD LANDED ON ANOTHER SHIP!', 4, true);
        }
        if (up >= 1 && !s.saw) { s.saw = 1; g.hud.alert(`${String(PELICAN.bigShipName || 'THE PLANET SHIP').toUpperCase()}!`, 3, true); g.nav.say('pel5', 'What is THAT? A ship as big as a planet! It was built to fight Unkhon... because Unkhon has WOKEN UP.', 3, 0); }
        const cam = g.debugCam;
        if (!s.landed && up > 0 && over <= 0) { cam.pos.lerp(pod.g.position.clone().add(new THREE.Vector3(70, 15, -70)), Math.min(1, dt * 2)); cam.look.copy(pod.g.position); }
        if (over > 0 && !s.landed) { cam.pos.lerp(pod.g.position.clone().add(new THREE.Vector3(-120, 40, -160)), Math.min(1, dt * 2)); cam.look.lerp(pod.g.position, Math.min(1, dt * 4)); }
        if (s.landed) { cam.pos.lerp(s.land.clone().add(new THREE.Vector3(-70, 40, -90)), Math.min(1, dt * 2)); cam.look.lerp(s.land.clone().add(new THREE.Vector3(0, 10, 0)), Math.min(1, dt * 3)); }
        if (s.c > 9.5 && !s.scan) { s.scan = 1; g.hud.alert('SCANNING PILOT... HARDIN WALKER', 3, true); }
        if (s.c > 12 && !s.scan2) {
          s.scan2 = 1; audio.play('uiBig'); g.hud.alert('ERROR! REAL NAME: COOPER', 5, true);
          g.nav.say('pel4', 'Wait... COOPER?! It IS you! You lived! Your escape pod landed on this giant ship, and everyone started calling you Hardin Walker. Hardin Walker was never real. No more Hardin. You are COOPER again, and Unkhon is awake. We need you!', 3, 0);
        }
      }
    },
    goal: (g, s) => {
      if (s.step === 0) return 'Ride the Pelican...';
      if (s.step === 1) { const p = g.pilot; return `Run to the escape pod! (${Math.round(Math.hypot(p.pos.x - s.pod.x, p.pos.z - s.pod.z))} m)`; }
      return 'Escape!';
    },
    done: (g, s) => s.step === 2 && s.c > 17,
    failed: () => null,
    win: 'HARDIN IS COOPER! The kaiju shot down the Pelican, but he jumped out, ran to the escape pod, and landed on a ship as big as a planet, built to fight Unkhon. There is no more Hardin. Cooper is back!',
  },
  // MISSION 159 (Patrick, 2026-12-06): "Cooper preps for Knife Head." "Target practice."
  // The Planet Ship floats over the city and gives Cooper a new mech. Hit every target, then beat a Knife Head DUMMY.
  {
    title: 'Target Practice', part: 26, infinite: true, scouts: 0,
    startAt: () => new THREE.Vector3(0, 0, -300),
    brief: 'Cooper is back, and the Planet Ship gave him a brand new mech. Knife Head is still out there. Time to get ready: TARGET PRACTICE!',
    start(g, s) {
      g.placeGiantWall(-900); s.bx = 40; g.breakGiantWall(s.bx);
      s.sky = g.makeSkyShip(250, 700, 600); // the Planet Ship, high above
      const num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, Number.isFinite(+v) ? +v : d));
      s.n = Math.round(num(PRACTICE.targets, 3, 25, 10)); s.every = Math.round(num(PRACTICE.moveEvery, 0, 25, 3)); s.spd = num(PRACTICE.targetSpeed, 5, 60, 25);
      s.made = 0; s.next = 2; s.list = []; s.step = 0; s.t = 0;
      g.hud.alert('TARGET PRACTICE', 3, true);
      g.nav.say('tp1', 'Welcome back, Cooper. The Planet Ship gave you a new mech. Knife Head is out there, so let us get you ready. Hit every target!', 3, 0);
    },
    tick(g, s, dt) {
      s.t += dt;
      for (const t of s.list) if (t.slide && !t.dead) { // sliding targets go side to side
        t.ph += dt * s.spd / 40; const dx = Math.sin(t.ph) * 40;
        t.root.position.x = t.x0 + dx; t.pos.x = t.x0 + dx; for (const h of t.hitCache) h.p.x = t.x0 + dx;
      }
      if (s.step === 0) {
        s.next -= dt;
        if (s.made < s.n && s.next <= 0 && s.list.filter((t) => !t.dead).length < 3) {
          const m = g.mech.pos, far = s.made % 2 === 1, a = g.view.yaw + (Math.random() - 0.5) * 1.4, d = far ? 240 + Math.random() * 120 : 70 + Math.random() * 40;
          const t = g.spawnHoloTarget(m.x + Math.sin(a) * d, m.z + Math.cos(a) * d, far); s.made++; s.next = 1.4;
          // every "moveEvery"-th target slides. % means "the remainder": 3 % 3 is 0, so target 3, 6, 9... slide
          if (s.every > 0 && s.made % s.every === 0) { t.slide = true; t.x0 = t.pos.x; t.ph = 0; g.hud.alert('MOVING TARGET!', 2); }
          s.list.push(t);
        }
        if (s.list.filter((t) => t.dead).length >= s.n) {
          s.step = 1; s.t1 = 0; g.hud.alert('ALL TARGETS HIT!', 3, true);
          g.nav.say('tp2', 'Every target down! Now the big one: a practice dummy that looks just like Knife Head, on the big road by the wall. Follow the yellow light and hit it in the head!', 3, 0);
        }
      } else if (s.step === 1) {
        s.t1 += dt;
        if (!s.dummy && s.t1 > 2) {
          const k = g.spawnKnifeHead(0, -660); s.dummy = k; s.dBeacon = g.addBeacon(0, -660, '#ffd23a'); // on the big road by the wall
          k.name = 'KNIFE HEAD DUMMY'; k.speed = 0.01; // not 0: the walk animation divides by speed, and dividing by 0 breaks it k.dmg = 0; k.maxHp = k.hp = Math.round(Math.max(500, Math.min(10000, +PRACTICE.dummyHealth || 2500)));
          try { k.model.mats.skin.color.set(PRACTICE.dummyColor || '#e0b43a'); k.model.mats.skin.emissive.set('#000000'); } catch (e) { /* keep its color */ }
          g.hud.alert('KNIFE HEAD DUMMY', 3, true);
        }
        if (s.dummy && s.dummy.dead) { s.step = 2; g.scene.remove(s.dBeacon); s.t2 = 0; audio.play('uiBig'); g.hud.alert('DUMMY DESTROYED!', 3, true); g.nav.say('tp3', 'That is how you beat Knife Head. You are ready, Cooper. Next time, it is the REAL one.', 3, 0); }
      } else s.t2 += dt;
    },
    goal: (g, s) => (s.step === 0 ? `Targets hit ${s.list.filter((t) => t.dead).length} / ${s.n}` : s.step === 1 ? 'Beat the Knife Head dummy!' : 'You are ready!'),
    done: (g, s) => s.step === 2 && s.t2 > 4,
    failed: () => null,
    win: 'TARGET PRACTICE COMPLETE! Cooper hit every target and smashed the Knife Head dummy. He is ready for the real Knife Head.',
  },  p26({ title: 'Back Through the Wall', kaiju: [1, 1, 2],
    brief: 'Knife Head left a hole in the Giant Wall, and kaiju keep sneaking through it. Cooper is back in a mech. Stop them!',
    say: 'Three kaiju are heading for the hole, Cooper. Stop every one of them!', win: 'The hole is quiet again. The city knows Cooper is back!' }),
  p26({ title: 'Outcast Drop', outcast: 2, goalText: 'Beat the Outcast mechs',
    brief: 'The Outcast found out Cooper is alive. They are dropping mechs into KBS Infinite to get him!',
    say: 'Outcast mechs are falling out of the sky! Aim for the head, that is the cockpit.', win: 'Two Outcast mechs, gone. The Outcast will not stop looking for Cooper...' }),
  p26({ title: 'Night Patrol', secs: 60, streamCat: 1, gap: 7, kaiju: [1],
    brief: 'Night patrol on the wall. Small kaiju keep coming through the hole. Hold on until the sun comes up!',
    say: 'Night patrol, Cooper. Hold the hole for 60 seconds!', win: 'The sun is up and the city is safe. Good patrol, Cooper.' }),
  p26({ title: 'Planet Ship Supply Run', sites: [[0, -110], [220, -440], [-220, -660]], siteName: 'SUPPLIES', goalText: 'Grab the supply drops', kaiju: [1, 1], gap: 10,
    brief: 'The Planet Ship dropped supply boxes into the city. Grab them all before the kaiju smash them!',
    say: 'Three supply drops from the Planet Ship. Walk your mech to each yellow light!', win: 'All the supplies are safe. The Planet Ship sends its thanks!' }),
  p26({ title: 'Two Kaiju, One Hole', kaiju: [2, 2], gap: 1,
    brief: 'TWO Category 2 kaiju came through the hole at the same time. Double trouble!',
    say: 'Two at once, Cooper! Keep moving so they cannot both hit you.', win: 'Double trouble, double win!' }),
  p26({ title: 'Outcast Ambush', outcast: 3, kaiju: [2], mixUp: true, alive: 3, gap: 4,
    brief: 'It is a trap! The Outcast and a kaiju are coming from every side!',
    say: 'Ambush! Outcast mechs AND a kaiju! Find cover behind the buildings.', win: 'The ambush failed. The Outcast are running out of mechs!' }),
  p26({ title: 'Hold the Hole', secs: 75, streamCat: 2, gap: 9, kaiju: [1, 2],
    brief: 'The builders are fixing the Giant Wall. Keep the kaiju away from them until the job is done!',
    say: 'The builders need 75 seconds. Do not let anything through!', win: 'The builders made the hole smaller. The wall is getting stronger!' }),
  p26({ title: "Unkhon's Signal", sites: [[-330, -220], [330, -220], [330, 220], [-330, 220]], siteName: 'SIGNAL', goalText: 'Find the strange signals', kaiju: [2], outcast: 1, gap: 12,
    brief: 'The Planet Ship picked up strange signals in the city. They might be from Unkhon. Find them!',
    say: 'Four signals, Cooper. The Planet Ship thinks they come from UNKHON. Be careful.', win: 'The signals were Unkhon, waking up and looking for the city. The Planet Ship is getting ready.' }),
  p26({ title: 'Category 3', kaiju: [3],
    brief: 'The biggest kaiju yet to come through the hole: a CATEGORY 3!',
    say: 'Category 3! It is big and strong. Hit it, then back away. Hit it, then back away.', win: 'A Category 3, beaten! Cooper is getting stronger.' }),
  p26({ title: 'The Outcast Captain', outcast: 1, captain: true, gap: 4,
    brief: 'The leader of the Outcast mechs in KBS Infinite is here: the OUTCAST CAPTAIN. It is bigger, tougher, and angry.',
    say: 'That is the Outcast Captain! Beat its guard first, then go for the big one.', win: 'The Outcast Captain is down! Only one thing left to face: Knife Head.' }),
  // 170, KNIFE HEAD REMATCH: this time Cooper is ready (that is what all the practice was for)
  {
    title: 'Knife Head Rematch', part: 27, infinite: true, scouts: 0, startAt: () => new THREE.Vector3(0, 0, -300),
    brief: 'Knife Head is back at the Giant Wall. Last time it beat Cooper. This time Cooper has practiced. REMATCH!',
    start(g, s) {
      g.placeGiantWall(-900); s.bx = 40; g.breakGiantWall(s.bx);
      s.k = g.spawnKnifeHead(s.bx, -760); s.k.maxHp = s.k.hp = Math.round(s.k.hp * Math.max(1, Math.min(5, +ENERGY_SWORD.knifeHeadHealth || 1))); s.t = 0;
      audio.play('roar'); g.hud.alert('KNIFE HEAD IS BACK!', 4, true);
      g.nav.say('kh170', 'Knife Head. You know how to beat it now, Cooper: hit it in the head, then get out of the way!', 3, 0);
    },
    tick(g, s, dt) { if (s.k.dead) s.t += dt; },
    goal: () => 'Beat Knife Head!',
    done: (g, s) => s.k.dead && s.t > 4,
    failed: () => null,
    win: 'KNIFE HEAD IS BEATEN! The kaiju that broke the Giant Wall is gone for good. KBS Infinite is cheering for Cooper!',
  },
  // 171, THE ENERGY SWORD (Patrick): "at the end of the part Cooper gets killed by an energy sword", swung by "an Outcast mech".
  // Kept gentle, like Cooper's fight with Knife Head: a bright flash, the mech falls, and the screen turns to static.
  {
    title: 'The Energy Sword', part: 27, infinite: true, scouts: 0, endTitle: 'COOPER...', startAt: () => new THREE.Vector3(0, 0, -300),
    brief: 'Knife Head is gone and the city is celebrating. But the Outcast have one more mech hiding in the city, and it carries something new...',
    start(g, s) {
      g.placeGiantWall(-900); s.bx = 40; g.breakGiantWall(s.bx);
      s.step = 0; s.foes = []; s.w = 2; s.t = 0;
      g.nav.say('es1', 'Two Outcast mechs, Cooper! Probably the last ones in the city. Then we can all go home.', 3, 0);
    },
    tick(g, s, dt) {
      s.t += dt;
      if (s.step === 0) {
        s.w -= dt;
        if (s.foes.length < 2 && s.w <= 0) { s.w = 4; s.foes.push(g.spawnOutcastMech(900, OUTCAST.mechColor || '#b8202a')); g.hud.alert('OUTCAST MECH!', 2); }
        if (s.foes.length === 2 && s.foes.every((f) => f.dead)) { s.step = 1; s.c = 0; }
      } else if (s.step === 1) { // THE OUTCAST BLADE (cut scene)
        const m = g.mech, E = ENERGY_SWORD; s.c += dt;
        if (!s.setup) {
          s.setup = true; g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
          m.update = () => {}; m.vel && m.vel.set(0, 0, 0); m.root.rotation.order = 'YXZ';
          m.pos.set(0, g.city.groundAt(0, -380), -380); s.yaw = Math.PI; m.root.rotation.set(0, s.yaw, 0); m.root.position.copy(m.pos); // on the big road, facing the wall
          s.fw = new THREE.Vector3(Math.sin(s.yaw), 0, Math.cos(s.yaw));
          const from = m.pos.clone().addScaledVector(s.fw, 170);
          const b = new OutcastMech(g, { x: from.x, z: from.z, hp: 99999, fall: false, frame: 'ranger', size: 1, boss: true, glow: E.swordColor || '#ff2a4a', color: E.bladeMechColor || '#2a0a12', name: String(E.bladeMechName || 'THE OUTCAST BLADE').slice(0, 30) });
          b.update = () => {}; b.takeDamage = () => {}; b.yaw = s.yaw + Math.PI; b.place(); g.scene.add(b.root); s.b = b;
          const len = Math.max(10, Math.min(60, +E.swordLength || 34));
          const sw = new THREE.Mesh(new THREE.BoxGeometry(1.6, len, 3.2).translate(0, -len / 2, 0), new THREE.MeshStandardMaterial({ color: '#000', emissive: E.swordColor || '#ff2a4a', emissiveIntensity: 4 }));
          sw.position.set(0, -15, 1); b.model.j.elbowR.add(sw); s.sword = sw; sw.scale.y = 0.01; // the blade switches on
          s.side = new THREE.Vector3(s.fw.z, 0, -s.fw.x);
          g.debugCam = { pos: m.pos.clone().addScaledVector(s.fw, -120).addScaledVector(s.side, 8).setY(m.pos.y + 75), look: m.pos.clone().addScaledVector(s.fw, 90).setY(m.pos.y + 35) }; // behind Cooper, down the road
          g.hud.alert(`${b.name}!`, 3, true); audio.play('laser');
          g.nav.say('es2', 'Wait... one more Outcast mech? Cooper, it has a SWORD made of energy!', 3, 0);
        }
        const b = s.b, j = b.model.j;
        s.sword.scale.y = Math.min(1, s.sword.scale.y + dt * 2);
        const run = THREE.MathUtils.clamp((s.c - 1.5) / 1.5, 0, 1); // it runs at Cooper
        if (!s.out) { b.pos.copy(m.pos).addScaledVector(s.fw, 170 - run * 132); b.pos.y = g.city.groundAt(b.pos.x, b.pos.z); b.vel.copy(s.fw).multiplyScalar(run > 0 && run < 1 ? -26 : 0); b.animate(dt); b.place(); }
        const lift = THREE.MathUtils.clamp((s.c - 2.2) / 0.6, 0, 1), swing = THREE.MathUtils.clamp((s.c - 3.1) / 0.18, 0, 1);
        if (!s.caught) j.shoulderR.rotation.x = s.out ? 0.6 : -2.8 * lift + 1.23 * swing; // up high... then a straight STAB forward j.elbowR.rotation.x = -0.2;
        if (s.c > 3.2 && !s.hit) { // THE SWING
          s.hit = true; const at = m.pos.clone().setY(m.pos.y + 40);
          g.fx.flash(at, E.swordColor || '#ff2a4a', 6000, 0.3); g.fx.sparks(at, 90); g.shake(2.2); audio.play('explosion', null, 1.3);
          g.hud.alert('THE SWORD WENT RIGHT THROUGH THE MECH!', 3, true);
          // Patrick: "I want the blade to go through the mech and leave a hole". A glowing hole, front and back.
          const holeM = new THREE.MeshBasicMaterial({ color: '#050203' }), rimM = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff6a2a', emissiveIntensity: 3 });
          for (const z of [6.7, -6.7]) {
            const hole = new THREE.Mesh(new THREE.CircleGeometry(4.2, 20), holeM); hole.position.set(0, 7, z); if (z < 0) hole.rotation.y = Math.PI; m.model.j.chest.add(hole);
            const rim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.7, 8, 24), rimM); rim.position.set(0, 7, z * 1.01); m.model.j.chest.add(rim);
          }
          s.hole = m.model.j.chest;
          // the tip of the sword sticks out of Cooper's back for a moment
          s.tip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.2, 26), new THREE.MeshStandardMaterial({ color: '#000', emissive: E.swordColor || '#ff2a4a', emissiveIntensity: 4 }));
          s.tip.position.set(0, 7, -6.7 - 13); m.model.j.chest.add(s.tip);
        }
        if (s.tip && s.c > 4.1) { s.tip.parent.remove(s.tip); s.tip = null; }
        if (s.hole && Math.random() < 0.4) { const hp = s.hole.localToWorld(new THREE.Vector3(0, 7, 6.7)); g.fx.sparks(hp, 3); if (Math.random() < 0.3) g.fx.smokeTrail(hp, 0.6); } // the hole glows and smokes
        const fall = THREE.MathUtils.clamp((s.c - 3.4) / 1.3, 0, 1), fe = fall * fall;
        m.root.rotation.x = -1.45 * fe; m.root.position.set(m.pos.x, m.pos.y + Math.sin(fe * 1.45) * 4, m.pos.z);
        if (fall >= 1 && !s.thump) { s.thump = true; g.shake(1.4); g.fx.groundDust(m.pos.clone(), 90, 40); audio.play('stomp'); }
        // Patrick: "make the last part a cut scene while Cooper is trying to escape, then it shows Cooper dead"
        if (s.c > 5.2 && !s.out) { // COOPER EJECTS AND RUNS
          s.out = true; m.piloted = false;
          const from = m.model.j.cockpit ? m.model.j.cockpit.getWorldPosition(new THREE.Vector3()) : m.pos.clone().setY(m.pos.y + 20);
          const p = new Pilot(g, g.cfg, from); g.pilot = p; s.p = p; p.takeDamage = () => {}; p.vel.set(0, 18, 0);
          p.autoRun = s.yaw + Math.PI; // he runs back toward the city, away from the Blade
          g.hud.alert('COOPER EJECTS!', 2, true);
          g.nav.say('es5', 'Cooper, get out of there! RUN!', 3, 0);
        }
        const p = s.p;
        if (p && !s.caught) {
          p.autoRun = s.yaw + Math.PI;
          const cam = g.debugCam; // the camera is in front of Cooper, looking back at him and the Blade behind him
          cam.pos.lerp(p.pos.clone().addScaledVector(s.fw, -32).addScaledVector(s.side, 7).setY(p.pos.y + 9), Math.min(1, dt * 3));
          cam.look.lerp(p.pos.clone().addScaledVector(s.fw, 30).setY(p.pos.y + 16), Math.min(1, dt * 3));
          if (s.c > 6.2) { // the Blade steps past the fallen mech and chases him
            const to = new THREE.Vector3(p.pos.x - b.pos.x, 0, p.pos.z - b.pos.z), d = to.length();
            if (d > 26) { to.normalize(); b.pos.addScaledVector(to, 48 * dt); b.vel.copy(to).multiplyScalar(48); b.yaw = Math.atan2(to.x, to.z); }
            else { s.caught = true; s.cc = 0; p.autoRun = null; p.update = () => {}; p.vel.set(0, 0, 0); b.vel.set(0, 0, 0); g.hud.alert('THE BLADE CAUGHT HIM!', 2, true); }
            b.pos.y = g.city.groundAt(b.pos.x, b.pos.z); b.animate(dt); b.place();
          }
        }
        if (s.caught) {
          s.cc += dt;
          const up2 = THREE.MathUtils.clamp(s.cc / 0.5, 0, 1), down = THREE.MathUtils.clamp((s.cc - 0.8) / 0.15, 0, 1);
          j.shoulderR.rotation.x = -2.8 * up2 + 3.0 * down;
          if (s.cc > 0.9 && !s.hit2) { // the last swing: a bright flash
            s.hit2 = true; const at = p.pos.clone().setY(p.pos.y + 3);
            g.fx.flash(at, E.swordColor || '#ff2a4a', 20000, 0.6); g.fx.ring(at, 2, 60, 0.7, E.swordColor || '#ff2a4a', 0.9); g.shake(1.6); audio.play('explosion', null, 1);
          }
          if (s.hit2) { // Cooper lies still on the road
            const k2 = Math.min(1, (s.cc - 0.9) / 0.6); p.root.rotation.set(-1.5 * k2, p.root.rotation.y, 0); p.root.position.set(p.pos.x, p.pos.y + 0.6 * k2, p.pos.z);
            s.sword.scale.y = Math.max(0.01, 1 - (s.cc - 2.5) * 0.8); // the sword switches off
            const cam = g.debugCam; cam.pos.lerp(p.pos.clone().addScaledVector(s.side, 9).addScaledVector(s.fw, -6).setY(p.pos.y + 9), Math.min(1, dt * 1.2)); cam.look.lerp(p.pos.clone(), Math.min(1, dt * 2));
          }
          if (s.cc > 3.5) { // the Blade walks away into the city
            b.yaw = s.yaw; b.vel.copy(s.fw).multiplyScalar(30); b.pos.addScaledVector(s.fw, 30 * dt); b.pos.y = g.city.groundAt(b.pos.x, b.pos.z); b.animate(dt); b.place();
          }
          if (s.cc > 3 && !s.say6) { s.say6 = true; g.nav.say('es6', 'Cooper? ... Cooper, please answer...', 3, 0); }
          if (s.cc > 6 && !s.gone) { s.gone = true; g.hud.alert('COOPER IS GONE', 5, true); g.nav.say('es7', 'He saved KBS Infinite. We will never forget you, Cooper.', 3, 0); }
        }
      }
    },
    goal: (g, s) => (s.step === 0 ? `Beat the last Outcast mechs (${s.foes.filter((f) => f.dead).length}/2)` : '...'),
    done: (g, s) => s.step === 1 && s.caught && s.cc > 10,
    failed: () => null,
    win: 'Cooper beat Knife Head and saved KBS Infinite. When the Outcast Blade came with its energy sword, he tried to escape... but it caught him. Cooper is gone. To be continued...',
  },  // ================= THE FINAL PART: UNKHON'S DEATH (Patrick: "Part 7, 8, 9 all together") =================
  fin(rPercent({ title: 'The Planet Ships Launch', secs: 45, alive: 2, ships: 0, color: '#7dffea', goalText: 'Load the mechs onto the Planet Ships', doneText: 'ALL MECHS LOADED!',
    brief: `Cooper is gone, but the fight is not over. ${String(FINAL.pilot || 'PATRICK')}, the old pilot who came back to life in the Lifebridge, is BACK to save KBS Infinite. The Planet Ships are flying to UNKHON to end this forever. Load the mechs!`,
    win: 'Every mech is on board. The Planet Ships are flying to Unkhon!' }), { say: 'Keep Unkhon\'s monsters away while the mechs load onto the Planet Ships!' }),
  fin(rHunt({ title: "Unkhon's Galaxy", n: 4, alive: 2, goalText: 'Beat the Gulpers', ships: 2,
    brief: 'The Planet Ships came out of hyperspace in Unkhon\'s own galaxy, over the world of Hundun. Unkhon is right there in the sky. His Gulpers attack first!',
    win: 'The landing zone is safe. Unkhon is watching...' }), { say: 'There he is. UNKHON. Clear the landing zone, mechs!' }),
  fin(rHunt({ title: "Unkhon's Giant Fist", n: 5, alive: 2, fist: true, goalText: 'Beat the Gulpers', ships: 2,
    brief: 'Unkhon is angry. His giant fist punches down out of the sky! Watch for the red ring and MOVE.',
    win: 'His fist missed every time. Unkhon is getting tired.' }), { say: 'Red ring on the ground means his fist is coming. Move!' }),
  fin(rHunt({ title: 'The Last Gulper Storm', n: 8, alive: 3, goalText: 'Beat the Gulper storm', ships: 3, cat: (i) => (i < 4 ? 3 : 4),
    brief: 'Unkhon spits out a whole STORM of Gulpers. The reality mechs are with you. Fight together!',
    win: 'The Gulper storm is over. Unkhon is running out of monsters!' }), { say: 'A Gulper storm! Stay close to the other mechs!' }),
  fin(rWalk({ title: "Unkhon's Weak Spot", sites: [[300, -200], [-300, -250], [0, 380]], color: '#ffd23a', goalText: 'Scan the glowing cracks', ships: 3,
    arrive: (g) => g.hud.alert('CRACK SCANNED!', 2, true),
    brief: 'The Planet Ships found glowing cracks in the ground where Unkhon\'s power comes from. Scan them all to find his WEAK SPOT.',
    win: 'Found it! Unkhon\'s weak spot is his HEAD, where the cracks lead. Now the ships know where to shoot.' }), { say: 'Walk your mech to each yellow light and scan it.' }),
  fin(rPercent({ title: 'Planet Ships Open Fire', secs: 60, alive: 2, fire: true, ships: 3, color: '#ff5a5a', goalText: 'Protect the targeting beacon', doneText: 'UNKHON IS HURT!',
    brief: 'The Planet Ships are charging their biggest guns. Protect the targeting beacon so every shot hits Unkhon!',
    win: 'Boom! Every shot hit. Unkhon is hurt, and he is coming DOWN to fight.' }), { beams: true, say: 'The beacon tells the Planet Ships where to aim. Keep it safe!' }),
  fin(rHunt({ title: 'Last of the Gulpers', n: 6, alive: 3, fist: true, goalText: 'Beat the last Gulpers', ships: 3, cat: () => 4,
    brief: 'Unkhon throws everything he has left. Category 4 Gulpers and his fist at the same time!',
    win: 'There are no Gulpers left. Only Unkhon.' }), { beams: true, say: 'These are his last monsters. Then it is just HIM.' }),
  // Patrick: "back in the ULTRA MECH, as big as Unkhon. They destroyed a planet for the ultra mech."
  // An empty dead planet in the sky is broken into pieces, and the pieces fly up to the Planet Ships to build it.
  fin(rPercent({ title: 'Building the Ultra Mech', secs: Math.max(10, Math.min(120, +FINAL.buildSeconds || 40)), alive: 2, ships: 3, color: '#ffd23a',
    goalText: 'Protect the builders', doneText: `THE ${String(FINAL.ultraMechName || 'ULTRA MECH').toUpperCase()} IS READY!`,
    begin(g, s) {
      const c = g.city.places.base;
      s.dead = new THREE.Mesh(new THREE.IcosahedronGeometry(420, 2), new THREE.MeshStandardMaterial({ color: '#6a5a50', emissive: '#2a1a12', roughness: 1, flatShading: true, fog: false }));
      s.dead.position.set(c.x + 1600, 1900, c.z - 2600); g.scene.add(s.dead);
    },
    each(g, s, p) { // the planet gets smaller as its pieces fly away to build the Ultra Mech
      s.dead.scale.setScalar(Math.max(0.05, 1 - p * 0.95)); s.dead.rotation.y += 0.01;
      if (s.pships && Math.random() < 0.5) {
        const from = s.dead.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 500, (Math.random() - 0.5) * 500, 0).multiplyScalar(s.dead.scale.x));
        const to = s.pships[0].position; for (let i = 0; i <= 10; i++) g.fx.glow(from.clone().lerp(to, i / 10), new THREE.Color(i % 2 ? '#ffb43a' : '#c9a07a'), 40, 0.25);
      }
      if (p > 0.5 && !s.half) { s.half = true; g.hud.alert('HALF THE PLANET IS GONE!', 3, true); }
    },
    end(g, s) { g.scene.remove(s.dead); g.hud.alert(`${String(FINAL.coPilot || 'COOPER 2.0').toUpperCase()} IS HERE!`, 5, true); g.nav.say('ultraReady', `The ${String(FINAL.ultraMechName || 'Ultra Mech')} is built from a whole planet! And look who is in the second seat: ${String(FINAL.coPilot || 'COOPER 2.0')}, a copy of Cooper made from his memories. He is your co-pilot, Patrick.`, 3, 0); },
    brief: `To beat something as big as Unkhon, you need a mech as big as Unkhon. The Planet Ships are breaking up an empty, dead planet to build the ${String(FINAL.ultraMechName || 'ULTRA MECH').toUpperCase()}! Keep the Gulpers away from the builders.`,
    win: 'The Ultra Mech is finished. It is as tall as Unkhon. Time to end this.' }), { say: 'Look up! They are breaking that dead planet into pieces to build the Ultra Mech!' }),
  // THE LAST BATTLE: Unkhon comes down to fight, and the Planet Ships help you finish him
  {
    title: "Unkhon's Death", ...RC({ ships: 3 }), part: 28, endTitle: 'CHAPTER 8 COMPLETE!', mega: true, megaName: String(FINAL.ultraMechName || 'ULTRA MECH').toUpperCase(), // Patrick pilots the ULTRA MECH, as big as Unkhon
    brief: 'This is it. The last battle. Patrick climbs into the ULTRA MECH, as big as Unkhon himself, with COOPER 2.0, a copy of Cooper, as his co-pilot. Unkhon comes down out of the sky to fight. Hit him with everything, and the Planet Ships will finish him!',
    start(g, s) {
      rCommon(g, s); planetShips(g, s); s.t = 0;
      s.k = g.spawnUnkhon(); s.k.maxHp = s.k.hp = Math.round(s.k.hp / Math.max(1, Math.min(10, +REALITY.unkhonHealth || 3)) * Math.max(1, Math.min(10, +FINAL.unkhonHealth || 4)));
      g.nav.say('finU', 'Patrick, you are in the ULTRA MECH! You are as big as Unkhon now. He is coming down. This is the last fight. Find his weak spot!', 3, 0);
      s.cp = String(FINAL.coPilot || 'COOPER 2.0'); s.line = 0; s.talk = 6; g.hud.alert(`CO-PILOT: ${s.cp.toUpperCase()}`, 4, true);
    },
    tick(g, s, dt) {
      const k = s.k;
      // CO-PILOT: Cooper 2.0 talks every few seconds. The % (remainder) sign makes the list start again at the top.
      const lines = Array.isArray(FINAL.coPilotLines) && FINAL.coPilotLines.length ? FINAL.coPilotLines : ['Cooper 2.0 here!'];
      if (!k.dead && (s.talk -= dt) <= 0) { s.talk = Math.max(3, Math.min(60, +FINAL.coPilotTalkEvery || 10)); g.nav.say('cp' + s.line, `${s.cp}: ${lines[s.line % lines.length]}`, 3, 0); s.line++; }
      if (!k.dead) { if (!k.emerging) shipBeams(g, s, k.pos.clone().setY(k.pos.y + k.height * 0.8)); return; }
      s.t += dt; // UNKHON FALLS: the Planet Ships fire one last time and the sky lights up
      if (!s.boom) { s.boom = true; g.hud.alert('UNKHON IS DEAD!', 6, true); audio.play('uiBig'); g.nav.say('finD', 'He is gone. UNKHON IS DEAD! Patrick, you saved KBS Infinite. And Cooper 2.0 says: that one was for the real Cooper.', 3, 0); }
      if (s.t < 5 && Math.random() < 0.5) { const at = k.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 120, Math.random() * 120, (Math.random() - 0.5) * 120)); g.fx.explosion(at, 2); shipBeams(g, s, at); }
      if (s.t < 5 && Math.random() < 0.1) g.shake(1.2, k.pos);
    },
    goal: (g, s) => (s.k.dead ? 'UNKHON IS DEAD!' : 'Beat Unkhon!'),
    done: (g, s) => s.k.dead && s.t > 7,
    failed: () => null,
    win: 'UNKHON IS DEAD! The Planet Ships and the mechs from every reality beat him together, with Patrick and his co-pilot Cooper 2.0 leading the way. Cooper would be proud. END OF CHAPTER 8: REALITY\'S CALLING!',
  },
  // ================= CHAPTER 9 (Patrick: "A vision. They find that Cooper is on 4547B, and the Planet Ships head there.") =================
  {
    title: 'The Vision', ...RC({ ships: 3 }), unkhon: false, part: 29, endTitle: 'COOPER IS ALIVE!',
    brief: 'Chapter 9! Unkhon is dead, and his body made a giant crater. Cooper 2.0 says he can feel something strange down there. Walk to the crater and find out what it is.',
    start(g, s) {
      rCommon(g, s); planetShips(g, s); const c = g.city.places.base;
      const d = Math.max(150, Math.min(1500, +CHAPTER9.craterDistance || 500));
      s.site = { x: c.x + d * 0.6, z: c.z - d * 0.8 }; s.beacon = g.addBeacon(s.site.x, s.site.z, '#b07dff'); s.step = 0; s.v = 0; s.sent = 0;
      g.hud.alert('CHAPTER 9', 4, true);
      g.nav.say('v0', 'COOPER 2.0: Patrick... I feel something at the crater where Unkhon fell. Something about... me. Let us go look.', 3, 0);
    },
    tick(g, s, dt) {
      if (s.step === 0) { // walk to the crater, Unkhon's last Gulpers try to stop you
        rWave(g, s, dt, { alive: 1, total: 3 });
        if (Math.hypot(g.mech.pos.x - s.site.x, g.mech.pos.z - s.site.z) < 90) { s.step = 1; g.scene.remove(s.beacon); audio.play('uiBig'); visionOn(); }
        return;
      }
      if (s.step === 1) { // THE VISION: a picture shows up in Cooper 2.0's mind
        s.v += dt; const T = Math.max(5, Math.min(30, +CHAPTER9.visionSeconds || 12));
        const lines = ['COOPER 2.0 IS HAVING A VISION...', 'A planet of fire and lava... PLANET 4547B', 'A crashed ship. Someone is waving next to it...', 'IT IS COOPER! THE REAL COOPER IS ALIVE!'];
        const n = Math.min(lines.length - 1, Math.floor(s.v / (T / lines.length)));
        const el = document.getElementById('kbs-vision-text'); if (el && el.textContent !== lines[n]) el.textContent = lines[n];
        const man = document.getElementById('kbs-vision-cooper'); if (man) man.style.opacity = n >= 2 ? '1' : '0';
        if (s.v > T) { const d = document.getElementById('kbs-vision'); if (d) d.remove(); s.step = 2; s.c = 0; g.hud.alert('COOPER IS ALIVE!', 5, true); g.nav.say('v1', 'COOPER 2.0: He is alive, Patrick! The real Cooper is on Planet 4547B. Planet Ships... set course for 4547B!', 3, 0); }
        return;
      }
      s.c += dt; // the Planet Ships turn and fly off to 4547B
      if (s.pships) for (const sh of s.pships) { sh.position.y += dt * 60 * Math.min(1, s.c / 2); sh.position.x += dt * 260 * Math.max(0, s.c - 1.5); }
    },
    goal: (g, s) => (s.step === 0 ? 'Walk to the crater where Unkhon fell' : s.step === 1 ? '...' : 'The Planet Ships are leaving for 4547B!'),
    done: (g, s) => s.step === 2 && s.c > 5 && noneComing(g),
    failed: () => null,
    win: 'Cooper is ALIVE, on Planet 4547B! The Planet Ships are on their way. Hang on, Cooper. We are coming.',
  },
  // Patrick: "They find where Cooper is and head there."
  {
    title: 'Planet 4547B', ...C9(), brief: 'The Planet Ships are over Planet 4547B, the planet of fire and lava. Cooper is down here somewhere! Scan the glowing spots to pick up his signal. Watch out: the Outcast still guards this planet.',
    start(g, s) {
      c9Start(g, s); const c = g.city.places.base, n = Math.max(1, Math.min(6, Math.round(+CHAPTER9.scanSpots) || 3));
      s.sites = [...Array(n)].map((_, i) => { const a = i * (Math.PI * 2 / n) + 0.5, d = 320 + i * 60; const p = safeSpot(g, c.x + Math.sin(a) * d, c.z + Math.cos(a) * d); return { ...p, b: g.addBeacon(p.x, p.z, '#7dffea'), done: false }; });
      s.found = 0; s.foes = [];
      g.nav.say('c9a', 'COOPER 2.0: We made it to 4547B! Walk to each glowing spot and the scanner will listen for Cooper.', 3, 0);
    },
    tick(g, s, dt) {
      for (const st of s.sites) if (!st.done && Math.hypot(g.mech.pos.x - st.x, g.mech.pos.z - st.z) < 70) {
        st.done = true; s.found++; g.scene.remove(st.b); audio.play('uiBig');
        g.fx.ring({ x: st.x, y: g.city.groundAt(st.x, st.z) + 2, z: st.z }, 6, 110, 1, '#7dffea', 0.9);
        if (s.found < s.sites.length) { g.hud.alert(`SCANNING... ${s.found}/${s.sites.length}`, 3); s.foes.push(g.spawnOutcastMech(900, OUTCAST.mechColor || '#b8202a')); g.hud.alert('OUTCAST MECH!', 2); }
        else { g.hud.alert("COOPER'S SIGNAL FOUND!", 5, true); g.nav.say('c9b', 'COOPER 2.0: I hear him! The signal is coming from far away, past the lava. Beat these Outcasts and we will head there.', 3, 0); s.foes.push(g.spawnOutcastMech(900, OUTCAST.mechColor || '#b8202a')); }
      }
    },
    goal: (g, s) => (s.found < s.sites.length ? `Scan for Cooper's signal (${s.found}/${s.sites.length})` : 'Beat the Outcast mechs'),
    done: (g, s) => s.found >= s.sites.length && noneComing(g),
    win: "We found Cooper's signal! He is far away, on the other side of the lava. Next: head there.",
  },
  {
    title: 'Heading to Cooper', ...C9(), brief: "Cooper's signal is far away across Planet 4547B. Follow the green light to find him. The Outcast will keep dropping mechs to stop you. Keep going!",
    start(g, s) {
      c9Start(g, s); const c = g.city.places.base, d = Math.max(500, Math.min(2500, +CHAPTER9.cooperDistance || 1400)), R = g.city.bound - 200;
      const p = safeSpot(g, THREE.MathUtils.clamp(c.x - d * 0.7, -R, R), THREE.MathUtils.clamp(c.z - d * 0.7, -R, R));
      let col = '#3aff7a'; try { col = new THREE.Color(CHAPTER9.signalColor).getStyle(); } catch (e) { /* keep */ }
      s.to = p; s.b = g.addBeacon(p.x, p.z, col); s.w = 6; s.got = false; s.start = Math.hypot(g.mech.pos.x - p.x, g.mech.pos.z - p.z);
      g.nav.say('c9c', "COOPER 2.0: Follow the green light. That is Cooper's signal. Do not stop!", 3, 0);
    },
    tick(g, s, dt) {
      if (s.got) return;
      s.w -= dt; if (s.w <= 0 && living(g).length < 2) { s.w = Math.max(4, Math.min(60, +CHAPTER9.outcastEvery || 12)); g.spawnOutcastMech(900, OUTCAST.mechColor || '#b8202a'); g.hud.alert('OUTCAST MECH DROPPING IN!', 2); }
      const d = Math.hypot(g.mech.pos.x - s.to.x, g.mech.pos.z - s.to.z); s.left = d;
      if (d < 80) { s.got = true; g.scene.remove(s.b); audio.play('uiBig'); g.hud.alert('WE ARE HERE!', 5, true); g.nav.say('c9d', 'COOPER 2.0: This is it. The signal is right here. Cooper... are you here?', 3, 0); }
    },
    goal: (g, s) => (s.got ? 'Beat what is left' : `Follow Cooper's signal (${Math.round(s.left || s.start || 0)} m to go)`),
    done: (g, s) => s.got && noneComing(g),
    win: "You made it to Cooper's signal! It is coming from right here...",
  },
  // Patrick: "A kaiju mech, bigger than you, that can open its mouth to eat Cooper. At the end a cut scene: Cooper's mech
  // gets ripped open and he can't eject, so he gets eaten. And then you eject to the bunker."
  {
    title: 'The Kaiju Mech', ...C9(), endTitle: 'INTO THE BUNKER', brief: "At the end of the signal... it's COOPER, in his mech! He is alive! But something big is coming up out of the ground. Something with a mouth.",
    start(g, s) {
      c9Start(g, s); const K = KAIJU_MECH, m = g.mech.pos;
      const cp = safeSpot(g, m.x + 160, m.z - 160);
      const cm = new OutcastMech(g, { x: cp.x, z: cp.z, hp: 1, fall: false, frame: 'ranger', size: 0.85, color: K.cooperMechColor || '#4a7ab8', glow: '#7dd8ff', name: 'COOPER' });
      cm.update = () => {}; cm.takeDamage = () => {}; cm.friendly = true; cm.yaw = Math.atan2(m.x - cp.x, m.z - cp.z); cm.place(); s.cm = cm;
      s.step = 0; s.t = 0; s.c = 0; s.shoot = 2;
      g.hud.alert('COOPER IS ALIVE!', 4, true);
      g.nav.say('km0', "COOPER: Patrick?! And... a copy of ME? Ha! I knew somebody would come. Wait... do you feel that shaking?", 3, 0);
    },
    tick(g, s, dt) {
      const K = KAIJU_MECH; s.t += dt;
      if (s.step === 0) { // it climbs out of the ground
        if (s.t > 5 && !s.km) {
          const at = safeSpot(g, s.cm.pos.x + 260, s.cm.pos.z + 120);
          const km = new OutcastMech(g, { x: at.x, z: at.z, hp: Math.max(500, +K.health || 6000), fall: true, frame: 'titan', size: Math.max(1.1, Math.min(4, +K.size || 1.8)), boss: true, color: K.color || '#2f5a2a', glow: K.eyeColor || '#ff3a1a', name: String(K.name || 'KAIJU MECH').slice(0, 30) });
          kaijuHead(km, K); g.kaijus.push(km); s.km = km;
          const takeDamage = km.takeDamage.bind(km); km.takeDamage = (amt, pt) => { if (s.step === 0) takeDamage(Math.min(amt, km.hp - km.maxHp * 0.3), pt); }; // it never dies: it gets hurt down to 30%
          g.hud.alert(`${String(K.name || 'KAIJU MECH').toUpperCase()}!`, 5, true); audio.play('roar', null, 1.2); g.shake(1.4);
          g.nav.say('km1', 'COOPER: A KAIJU MECH! Half kaiju, half machine, and it is bigger than us. Watch its MOUTH!', 3, 0);
        }
        if (s.km) {
          s.km.jaw.rotation.x = 0.15 + Math.max(0, Math.sin(s.t * 1.7)) * 0.7; // the mouth opens and shuts
          s.shoot -= dt; if (s.shoot <= 0 && !s.km.fall) { s.shoot = 1.6; const from = s.cm.hitCache[0].p, to = s.km.hitCache[0].p; for (let i = 0; i <= 10; i++) g.fx.glow(from.clone().lerp(to, i / 10), new THREE.Color('#7dd8ff'), 14, 0.12); s.km.takeDamage(40, to); } // Cooper helps
          if (s.km.hp <= s.km.maxHp * 0.3 + 1) { s.step = 1; s.c = 0; }
        }
        return;
      }
      // THE CUT SCENE
      const km = s.km, cm = s.cm, m = g.mech; s.c += dt; const c = s.c;
      if (!s.setup) {
        s.setup = true; g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
        km.update = () => {}; m.update = () => {}; m.vel && m.vel.set(0, 0, 0);
        for (const k of g.kaijus) if (k !== km && !k.dead && !k.friendly) k.takeDamage(99999, k.pos);
        s.from = km.pos.clone(); s.dir = cm.pos.clone().sub(km.pos).setY(0).normalize();
        const side = new THREE.Vector3(s.dir.z, 0, -s.dir.x);
        g.debugCam = { pos: cm.pos.clone().addScaledVector(side, 230).addScaledVector(s.dir, 40).setY(cm.pos.y + 95), look: cm.pos.clone().addScaledVector(s.dir, -20).setY(cm.pos.y + 75) };
        g.hud.alert('COOPER!', 2, true);
      }
      const reach = cm.pos.clone().addScaledVector(s.dir, -17 * km.sc);
      if (c < 2) { km.pos.lerpVectors(s.from, reach, c / 2); km.yaw = Math.atan2(s.dir.x, s.dir.z); km.walkPhase += dt * 6; km.vel.copy(s.dir).multiplyScalar(26); km.animate(dt); km.place(); }
      if (c > 2 && !s.rip) { // it grabs Cooper's mech and rips the front open
        s.rip = true; km.vel.set(0, 0, 0); audio.play('explosion', cm.pos, 1); g.shake(1.2, cm.pos);
        s.bits = []; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(7, 9, 3), new THREE.MeshStandardMaterial({ color: K.cooperMechColor || '#4a7ab8', metalness: 0.6, roughness: 0.4 })); b.position.copy(cm.hitCache[0].p); g.scene.add(b); s.bits.push({ b, v: new THREE.Vector3((Math.random() - 0.5) * 50, 30 + Math.random() * 30, (Math.random() - 0.5) * 50).addScaledVector(s.dir, -30) }); }
        for (let i = 0; i < 4; i++) g.fx.sparks(cm.hitCache[0].p, 16);
        const face = cm.model.j.head; if (face) { g.scene.attach(face); s.bits.push({ b: face, v: new THREE.Vector3(0, 45, 0).addScaledVector(s.dir, -40) }); } // it rips the FACE off Cooper's mech
        // and there is COOPER, sitting in the open cockpit (Patrick: "it should show Cooper")
        const man = new THREE.Group(), suit = new THREE.MeshStandardMaterial({ color: '#e8e8e0' }), vis = new THREE.MeshStandardMaterial({ color: '#111', emissive: '#3a8aff', emissiveIntensity: 0.8 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 1.8), suit); body.position.y = 1.6; man.add(body);
        const helm = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), new THREE.MeshStandardMaterial({ color: '#ff8a2a' })); helm.position.y = 4.1; man.add(helm);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.4), vis); visor.position.set(0, 4.2, 1.1); man.add(visor);
        s.arms = [-1, 1].map((sd) => { const arm = new THREE.Group(); arm.position.set(sd * 1.6, 3, 0); const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.8, 0.7).translate(0, 1.2, 0), suit); arm.add(m2); man.add(arm); return arm; });
        man.position.set(0, 12.5, 1); man.scale.setScalar(1.7); cm.model.j.chest.add(man); man.updateMatrixWorld(true); s.cooper = man;
        g.debugCam.pos.copy(cm.pos).addScaledVector(s.dir, 38).add(new THREE.Vector3(s.dir.z * 16, 66, -s.dir.x * 16)); g.debugCam.look.copy(man.getWorldPosition(new THREE.Vector3())); man.lookAt(g.debugCam.pos.x, man.getWorldPosition(new THREE.Vector3()).y, g.debugCam.pos.z); // Cooper looks at us // close up on Cooper
        g.hud.alert("IT RIPPED THE FACE OFF COOPER'S MECH!", 3, true);
      }
      if (km.model.j.shoulderL) { const up = c > 1.6 && c < 7 ? -1.3 : 0.1; for (const k of ['L', 'R']) km.model.j['shoulder' + k].rotation.x += (up - km.model.j['shoulder' + k].rotation.x) * Math.min(1, dt * 6); }
      if (s.bits) for (const q of s.bits) { q.v.y -= 60 * dt; q.b.position.addScaledVector(q.v, dt); q.b.rotation.x += dt * 4; const gy = g.city.groundAt(q.b.position.x, q.b.position.z) + 1; if (q.b.position.y < gy) { q.b.position.y = gy; q.v.set(0, 0, 0); } }
      if (c > 2.2 && c < 6 && Math.random() < 0.3) g.fx.sparks(cm.hitCache[0].p, 6);
      if (s.bits && c > 2 && c < 4) g.fx.glow(s.bits[s.bits.length - 1].b.getWorldPosition(new THREE.Vector3()), new THREE.Color('#ffd23a'), 10, 0.2);
      if (s.arms) s.arms.forEach((arm, k) => { arm.rotation.z = (k ? -1 : 1) * (2.4 + Math.sin(c * 12 + k) * 0.5); }); // Cooper waves for help
      if (c > 4.8 && !s.wide) { s.wide = true; const side = new THREE.Vector3(s.dir.z, 0, -s.dir.x); g.debugCam.pos.copy(cm.pos).addScaledVector(side, 230).addScaledVector(s.dir, 40).setY(cm.pos.y + 95); g.debugCam.look.copy(cm.pos).addScaledVector(s.dir, -20).setY(cm.pos.y + 75); }
      if (c > 3.2 && !s.jam) { s.jam = true; g.hud.alert('EJECT IS JAMMED!', 3, true); g.nav.say('km2', 'COOPER: My eject is stuck! It will not open! HELP ME AND NOVA! Somebody HELP!', 3, 0); }
      if (c > 5 && c < 6.6) { km.jaw.rotation.x = Math.min(1.1, km.jaw.rotation.x + dt * 2); km.model.j.torso.rotation.x = Math.min(0.85, km.model.j.torso.rotation.x + dt * 0.8); } // the mouth opens wide
      if (c > 6.6 && !s.snap) { // CHOMP. the jaws snap shut, the screen goes dark, and Cooper is gone
        s.snap = true; km.jaw.rotation.x = 0.05; cm.root.visible = false; audio.play('stomp'); g.shake(1.6, cm.pos);
        const f = document.createElement('div'); f.id = 'kbs-static'; f.style.cssText = 'position:fixed;inset:0;z-index:50;pointer-events:none;background:#000;transition:opacity 1s;opacity:0'; document.body.append(f); setTimeout(() => { f.style.opacity = '1'; }, 30); setTimeout(() => { f.style.opacity = '0'; }, 1600); setTimeout(() => f.remove(), 2700); // CHOMP, and the screen goes dark
        g.hud.alert('COOPER...', 4, true); g.nav.say('km3', 'COOPER 2.0: No... COOPER! ... Patrick, we have to go. EJECT! EJECT NOW!', 3, 0);
      }
      if (c > 6.6 && c < 9) km.model.j.torso.rotation.x = Math.max(0, km.model.j.torso.rotation.x - dt * 0.6);
      if (c > 9 && !s.ej) { // YOU EJECT to the bunker
        s.ej = true; audio.play('uiBig'); g.hud.alert('EJECT!', 2, true);
        const d = Math.max(150, Math.min(900, +K.bunkerDistance || 320)), away = m.pos.clone().sub(km.pos).setY(0).normalize();
        const bp = safeSpot(g, m.pos.x + away.x * d, m.pos.z + away.z * d); s.bunker = makeBunker(g, bp.x, bp.z);
        s.seat = new THREE.Group(); const seat = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 3), new THREE.MeshStandardMaterial({ color: '#d8d8d8', emissive: '#331a00' })); s.seat.add(seat);
        s.s0 = m.pos.clone().setY(m.pos.y + 56 * (m.scale || 1)); s.seat.position.copy(s.s0); g.scene.add(s.seat);
      }
      if (s.seat) { // fly in an arc and drop into the bunker
        const k = Math.min(1, (c - 9) / 3.5), to = new THREE.Vector3(s.bunker.x, s.bunker.y + 4, s.bunker.z);
        s.seat.position.lerpVectors(s.s0, to, k); s.seat.position.y += Math.sin(k * Math.PI) * 140; s.seat.rotation.x += dt * 3;
        if (k < 1) g.fx.glow(s.seat.position, new THREE.Color('#ffb43a'), 18, 0.3);
        g.debugCam.pos.lerp(s.seat.position.clone().add(new THREE.Vector3(0, 60, 0)).addScaledVector(s.dir, -120), Math.min(1, dt * 2)); g.debugCam.look.lerp(s.seat.position, Math.min(1, dt * 4));
        if (k >= 1 && !s.safe) { s.safe = true; s.seat.visible = false; s.bunker.light.material.color.set('#3aff7a'); g.hud.alert('SAFE IN THE BUNKER', 5, true); g.nav.say('km4', 'COOPER 2.0: We are in. The bunker door is shut. The Kaiju Mech cannot get us here... for now.', 3, 0); }
      }
    },
    goal: (g, s) => (s.step === 0 ? (s.km ? `Fight the ${String(KAIJU_MECH.name || 'Kaiju Mech')}!` : 'Cooper is here!') : '...'),
    done: (g, s) => !!s.safe && s.c > 16,
    win: 'Cooper is gone... again. The Kaiju Mech is still out there. You and Cooper 2.0 made it into the bunker. Now what?',
  },
  // Patrick: "Another cut scene where he is in cryo on the Planet Ship."
  {
    title: 'Cryo', ...C9(), endTitle: 'CRYO SLEEP', brief: 'A Planet Ship picks you up from the bunker. Deep inside the ship there is a cold, quiet room full of cryo pods...',
    start(g, s) {
      c9Start(g, s); const B = g.city.places.base, who = String(CRYO.who || 'PATRICK').toUpperCase().slice(0, 30);
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      s.room = makeCryoRoom(g, B.x, 2600, B.z); s.who = who; s.c = 0;
      const R = s.room; g.debugCam = { pos: R.at.clone().add(new THREE.Vector3(0, 14, 70)), look: R.at.clone().add(new THREE.Vector3(0, 8, 0)) };
      g.hud.alert('THE PLANET SHIP: CRYO BAY', 4, true);
    },
    tick(g, s, dt) {
      const R = s.room, c = (s.c += dt);
      const mid = R.mid.clone().add(new THREE.Vector3(0, 9, 0));
      if (c < 9) { const k = Math.min(1, c / 7), e = k * k * (3 - 2 * k); g.debugCam.pos.lerpVectors(R.at.clone().add(new THREE.Vector3(0, 14, 70)), mid.clone().add(new THREE.Vector3(0, 2, 24)), e); g.debugCam.look.lerp(mid, Math.min(1, dt * 2)); }
      for (const p of R.pods) p.glass.material.opacity = 0.35 + Math.sin(c * 2 + p.i) * 0.08; // frost breathing
      R.beat.material.color.set(Math.sin(c * 6) > 0.6 ? '#3aff7a' : '#0a3a1a'); // a heartbeat light: he is alive, just asleep
      if (c > 4 && !s.a) { s.a = true; g.hud.alert(`${s.who} AND ALL THE PILOTS ARE IN CRYO SLEEP`, 5, true); }
      if (c > 7 && !s.b) { s.b = true; g.nav.say('cryo1', `COOPER 2.0: Sleep well, ${s.who}. Sleep well, every pilot. The cold keeps you safe while we fly. I will wake you all up when it is time.`, 3, 0); }
    },
    goal: () => '...',
    done: (g, s) => s.c > 13,
    win: 'Deep inside the Planet Ship, the cryo pod hums. Sleep tight. The Kaiju Mech is still out there.',
  },
  // Patrick: "They wake up one by one, and they are at the new galaxy."
  {
    title: 'Wake Up', ...C9(), endTitle: String(NEW_GALAXY.name || 'THE NEW GALAXY').toUpperCase().slice(0, 30), brief: 'Beep. Beep. The cryo pods are opening. The Planet Ship has stopped flying. Where are we?',
    start(g, s) {
      c9Start(g, s); const B = g.city.places.base;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const R = s.room = makeCryoRoom(g, B.x, 2600, B.z); s.c = 0; s.woke = 0;
      s.order = R.pods.map((p, i) => i).sort((a, b) => Math.abs(b - (R.pods.length - 1) / 2) - Math.abs(a - (R.pods.length - 1) / 2)); // the outside pods first, Patrick in the middle last
      s.every = Math.max(0.5, Math.min(5, +NEW_GALAXY.wakeEvery || 1.5));
      g.debugCam = { pos: R.at.clone().add(new THREE.Vector3(0, 16, 62)), look: R.at.clone().add(new THREE.Vector3(0, 10, 0)) };
      g.hud.alert('WAKE UP...', 3, true);
    },
    tick(g, s, dt) {
      const R = s.room, c = (s.c += dt);
      R.beat.material.color.set(Math.sin(c * 6) > 0.6 ? '#3aff7a' : '#0a3a1a');
      const want = Math.min(R.pods.length, Math.floor((c - 1.5) / s.every) + 1);
      while (c > 1.5 && s.woke < want) { // the next pod opens
        const p = R.pods[s.order[s.woke++]]; p.open = 0; audio.play('uiBig');
        g.hud.alert(s.woke === R.pods.length ? `${String(CRYO.who || 'PATRICK').toUpperCase()} IS AWAKE!` : `PILOT ${s.woke} IS AWAKE`, 2);
      }
      for (const p of R.pods) if (p.open != null) { // the glass slides up and the pilot steps out
        p.open = Math.min(1, p.open + dt * 0.8);
        p.glass.position.y = 12.5 + p.open * 20; p.glass.material.opacity = 0.38 * (1 - p.open);
        p.man.position.z = p.open * 7; p.man.rotation.x = 0.25 * p.open; // stand up straight, step forward
      }
      const all = s.woke >= R.pods.length && c > 1.5 + R.pods.length * s.every + 1;
      if (all && !s.win) { // the back wall slides away: a window, and outside... a NEW GALAXY
        s.win = true; s.w0 = c; s.gal = makeGalaxy(g, R.at.clone().add(new THREE.Vector3(0, 30, -1000)));
        g.nav.say('wake1', `COOPER 2.0: Good morning, pilots. Look out the window. We made it. Welcome to ${String(NEW_GALAXY.name || 'the new galaxy')}!`, 3, 0);
      }
      if (s.win) {
        const k = Math.min(1, (c - s.w0) / 3); R.back.position.y = 24 + k * 52; s.gal.rotation.z += dt * 0.05;
        R.panel.visible = R.beat.visible = false; for (const p of R.pods) { p.cap.position.y = 23 + k * 30; p.man.rotation.y += (Math.PI - p.man.rotation.y) * Math.min(1, dt * 2); } // the pilots turn around to look out the window
        g.debugCam.pos.lerp(R.at.clone().add(new THREE.Vector3(0, 27, 34)), Math.min(1, dt)); g.debugCam.look.lerp(s.gal.position, Math.min(1, dt * 0.8));
        if (k >= 1 && !s.named) { s.named = true; g.hud.alert(String(NEW_GALAXY.name || 'THE NEW GALAXY').toUpperCase(), 5, true); }
      }
    },
    goal: () => '...',
    done: (g, s) => !!s.named && s.c - s.w0 > 8,
    win: `Every pilot is awake, and the Planet Ship has reached ${String(NEW_GALAXY.name || 'the new galaxy')}. Nobody has ever been here before.`,
  },
  // MISSIONS 187-190 (Patrick: "more missions"): exploring the new galaxy, and the Kaiju Mech comes back
  ng(rWalk({ title: 'A Brand New World', ships: 2, color: '#c07dff', sites: [[300, -200], [-250, -420], [420, 380], [-460, 260]], goalText: 'Explore the new planet',
    arrive(g, s) { g.hud.alert(['STRANGE CRYSTALS!', 'ALIEN FOOTPRINTS...', 'A BROKEN SHIP!', 'SOMETHING IS WATCHING US'][Math.min(3, s.found - 1)], 3, true); },
    brief: `The first planet in ${String(NEW_GALAXY.name || 'the new galaxy')}! Nobody has ever stood here before. Walk to the purple lights and find out what lives here. It is not empty...`,
    win: 'This planet has monsters too. And those footprints were big. Very big.' }), 'COOPER 2.0: First mech on a brand new planet! Walk to the purple lights. Careful, something lives here.'),
  ng(rPercent({ title: 'Build a Base', secs: 50, alive: 2, ships: 2, color: '#7dffea', goalText: 'Protect the builders', doneText: 'THE BASE IS BUILT!',
    brief: 'The Planet Ships are landing builders to make a base on the new planet. The planet\'s monsters do not like it. Keep them away until the base is done!',
    win: 'The first base in the new galaxy is done. The pilots name it CAMP COOPER.' }), 'COOPER 2.0: The builders need time. Keep the monsters off them!'),
  ng(rHunt({ title: 'Big Footprints', n: 6, alive: 2, cat: (i) => (i >= 5 ? 5 : 3), ships: 2, goalText: 'Follow the footprints and beat the monsters',
    brief: 'Those big footprints from the first day lead into the hills. Follow them. Whatever made them is the biggest thing on this planet... or is it?',
    win: 'You beat them all. But at the end of the footprints there was a long, deep scratch. Like teeth. The Kaiju Mech followed us here.' }), 'COOPER 2.0: These footprints... I have seen these before. Stay sharp, Patrick.'),
  // THE CHAPTER 9 FINALE: the Kaiju Mech followed them to the new galaxy. This time you can beat it.
  {
    title: 'Kaiju Mech Rematch', ...RC({ ships: 3 }), unkhon: false, part: 29, endTitle: 'CHAPTER 9 COMPLETE!',
    brief: 'The KAIJU MECH followed the Planet Ships all the way to the new galaxy. It is the one that took Cooper. Every pilot is awake now, and they are all with you. This time, it goes down. For Cooper!',
    start(g, s) {
      rCommon(g, s); planetShips(g, s); const K = KAIJU_MECH, c = g.city.places.base;
      const km = new OutcastMech(g, { x: c.x + 320, z: c.z - 320, hp: Math.max(500, +K.health || 6000) * 1.5, fall: true, frame: 'titan', size: Math.max(1.1, Math.min(4, +K.size || 1.8)), boss: true, color: K.color || '#2f5a2a', glow: K.eyeColor || '#ff3a1a', name: String(K.name || 'KAIJU MECH').slice(0, 30) });
      kaijuHead(km, K); g.kaijus.push(km); s.km = km; s.t = 0; s.bite = 6; s.w = 10; s.sent = 0;
      g.hud.alert(`${String(K.name || 'KAIJU MECH').toUpperCase()} IS BACK!`, 5, true); audio.play('roar', null, 1.2); g.shake(1.4);
      g.nav.say('kmr0', 'COOPER 2.0: There it is. The one that took Cooper. Every pilot is with you, Patrick. Hit it where it hurts: its head!', 3, 0);
    },
    tick(g, s, dt) {
      const km = s.km; s.t += dt;
      if (!km.dead) {
        km.jaw.rotation.x = 0.15 + Math.max(0, Math.sin(s.t * 1.7)) * 0.7;
        s.bite -= dt; // when you get close, it BITES (a red ring warns you first)
        if (s.bite <= 0 && Math.hypot(g.mech.pos.x - km.pos.x, g.mech.pos.z - km.pos.z) < 140) { s.bite = 7; s.bt = { x: g.mech.pos.x, z: g.mech.pos.z, t: 1.6 }; g.hud.alert('IT IS GOING TO BITE! MOVE!', 2, true); }
        if (s.bt) { s.bt.t -= dt; if (Math.random() < 0.6) g.fx.ring({ x: s.bt.x, y: g.city.groundAt(s.bt.x, s.bt.z) + 1.5, z: s.bt.z }, 30, 34, 0.25, '#ff3a3a', 0.85); if (s.bt.t <= 0) { km.jaw.rotation.x = 1.1; if (Math.hypot(g.mech.pos.x - s.bt.x, g.mech.pos.z - s.bt.z) < 34) g.mech.takeDamage ? g.mech.takeDamage(120, g.mech.pos.clone()) : null; g.shake(1, km.pos); audio.play('stomp'); s.bt = null; } }
        if (s.t > 8) rWave(g, s, dt, { alive: 2, every: 14 }); // its little monsters come too
        return;
      }
      if (!s.won) { s.won = true; s.wt = 0; g.hud.alert(`THE ${String(KAIJU_MECH.name || 'KAIJU MECH').toUpperCase()} IS DOWN!`, 6, true); audio.play('uiBig'); g.nav.say('kmr1', 'COOPER 2.0: It is over. That one was for Cooper. ... Cooper, we got it. Rest easy.', 3, 0); }
      s.wt += dt; if (s.wt < 4 && Math.random() < 0.4) g.fx.explosion(km.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 60, 30 + Math.random() * 60, (Math.random() - 0.5) * 60)), 1.5);
    },
    goal: (g, s) => (s.km.dead ? 'YOU DID IT!' : `Beat the ${String(KAIJU_MECH.name || 'Kaiju Mech')} (${Math.max(0, Math.round(s.km.hp / s.km.maxHp * 100))}%)`),
    done: (g, s) => s.km.dead && s.wt > 6 && noneComing(g),
    failed: () => null,
    win: 'The Kaiju Mech is gone for good. Camp Cooper is safe, every pilot is awake, and a whole new galaxy is waiting. END OF CHAPTER 9!',
  },
  // ================= CHAPTER 10: GALAXY ZERO PART 2 (Patrick: "a new map, a new threat") =================
  {
    title: 'Zero Landing', ...GZ(), brief: 'CHAPTER 10: GALAXY ZERO PART 2. The Planet Ships found a new planet deep in Galaxy Zero: dark purple ground, glowing crystal trees, and a violet sea. Nobody lives here... right? Scout the three landing spots.',
    start(g, s) {
      gzStart(g, s); const c = g.city.places.base;
      s.sites = [[380, -260], [-420, -380], [120, 520]].map(([dx, dz]) => { const p = safeSpot(g, c.x + dx, c.z + dz); return { ...p, b: g.addBeacon(p.x, p.z, '#3affff'), done: false }; }); s.found = 0;
      g.hud.alert('CHAPTER 10: GALAXY ZERO PART 2', 5, true);
      g.nav.say('gz0', 'COOPER 2.0: A whole new planet in Galaxy Zero. Look at that sky! Let us check the landing spots.', 3, 0);
    },
    tick(g, s, dt) {
      for (const st of s.sites) if (!st.done && Math.hypot(g.mech.pos.x - st.x, g.mech.pos.z - st.z) < 70) {
        st.done = true; s.found++; g.scene.remove(st.b); audio.play('uiBig'); g.fx.ring({ x: st.x, y: g.city.groundAt(st.x, st.z) + 2, z: st.z }, 6, 110, 1, '#3affff', 0.9);
        g.hud.alert(`LANDING SPOT ${s.found} IS SAFE`, 3);
      }
    },
    goal: (g, s) => `Scout the landing spots (${s.found}/${s.sites.length})`,
    done: (g, s) => s.found >= s.sites.length,
    win: 'All three landing spots are safe. But the scanners just picked up something big. Something new...',
  },
  // Patrick: "Skull Stalkers. A tail with 2 legs and no arms. Its mouth opens wide to eat mech pilots. Not all will make it home."
  {
    title: 'Skull Stalkers', ...GZ(), endTitle: 'SKULL STALKERS', brief: 'The scanners were right. Something lives in the Glow Woods: SKULL STALKERS. They have no arms, a long tail, and a mouth that opens WIDE. They hunt pilots. Our pilots are on foot at the outpost. Get them to the Planet Ship!',
    start(g, s) {
      gzStart(g, s); const S = SKULL_STALKERS, c = g.city.places.base;
      s.pad = safeSpot(g, c.x - 520, c.z - 380); s.padB = g.addBeacon(s.pad.x, s.pad.z, '#7dffea');
      const n = Math.max(2, Math.min(20, Math.round(+S.pilots) || 8));
      s.run = [...Array(n)].map((_, i) => { const m = sleeper(['#ff8a2a', '#3a8aff', '#ffd23a', '#7ae07a', '#c07dff', '#e04a4a'][i % 6]); m.scale.setScalar(0.32); const at = safeSpot(g, c.x + 90 + (i % 4) * 14, c.z + 60 + Math.floor(i / 4) * 14); const p = new THREE.Vector3(at.x, g.city.groundAt(at.x, at.z), at.z); m.position.copy(p); g.scene.add(m); return { m, pos: p, gone: false, home: false, wait: i * 0.7, ph: Math.random() * 6 }; });
      s.left = Math.max(1, Math.min(20, Math.round(+S.howMany) || 6)); s.w = 3; s.list = []; s.saved = 0; s.lost = 0; s.t = 0;
      g.hud.alert('SKULL STALKERS!', 4, true); audio.play('roar', null, 1);
      g.nav.say('ss0', 'COOPER 2.0: Skull Stalkers! They eat pilots. Our pilots are running for the Planet Ship. Stay close to them and blast every Stalker that comes near!', 3, 0);
    },
    tick(g, s, dt) {
      const S = SKULL_STALKERS; s.t += dt;
      for (const r of s.run) { // the pilots run to the Planet Ship
        if (r.gone || r.home) continue;
        if ((r.wait -= dt) > 0) continue;
        const dx = s.pad.x - r.pos.x, dz = s.pad.z - r.pos.z, d = Math.hypot(dx, dz);
        if (d < 25) { r.home = true; s.saved++; g.scene.remove(r.m); g.hud.alert(`PILOT SAFE! (${s.saved})`, 2); audio.play('uiBig'); continue; }
        r.pos.x += dx / d * 14 * dt; r.pos.z += dz / d * 14 * dt; r.pos.y = g.city.groundAt(r.pos.x, r.pos.z); r.ph += dt * 12;
        r.m.position.set(r.pos.x, r.pos.y + Math.abs(Math.sin(r.ph)) * 0.6, r.pos.z); r.m.rotation.y = Math.atan2(dx, dz);
      }
      s.w -= dt;
      const alive = s.list.filter((k) => !k.dead).length;
      if (s.left > 0 && s.w <= 0 && alive < 3) { // a Stalker runs out of the Glow Woods, hunting the pilots
        s.left--; s.w = 6;
        const runners = s.run.filter((r) => !r.gone && !r.home);
        const near = runners.length ? runners[Math.floor(Math.random() * runners.length)].pos : g.mech.pos;
        const a = Math.random() * 6.28, at = safeSpot(g, near.x + Math.sin(a) * 260, near.z + Math.cos(a) * 260);
        const k = new SkullStalker(g, { x: at.x, z: at.z, hp: Math.max(100, +S.health || 700), size: Math.max(0.5, Math.min(3, +S.size || 1)), speed: Math.max(10, Math.min(80, +S.speed || 34)), body: S.bodyColor || '#4a2a7a', bone: S.boneColor || '#e8e2d0', eye: S.eyeColor || '#3affff', name: String(S.name || 'SKULL STALKER').slice(0, 30) });
        if (runners.length) k.prey = runners[Math.floor(Math.random() * runners.length)];
        k.onCatch = (st, r) => { // CHOMP. the pilot is gone (no blood: a snap, a puff, and a name on the screen)
          if (r.gone || r.home) return; r.gone = true; s.lost++; g.scene.remove(r.m); g.fx.dust(r.pos, 0.6, 2);
          g.hud.alert('A PILOT DID NOT MAKE IT...', 3, true);
          const next = s.run.filter((q) => !q.gone && !q.home); st.prey = next.length ? next[Math.floor(Math.random() * next.length)] : null;
        };
        g.kaijus.push(k); s.list.push(k); g.hud.alert(`${String(S.name || 'SKULL STALKER').toUpperCase()}!`, 2);
      }
      if (!s.told && s.run.every((r) => r.gone || r.home)) { s.told = true; g.hud.alert(`${s.saved} OF ${s.run.length} PILOTS MADE IT HOME`, 6, true); g.nav.say('ss1', s.lost ? `COOPER 2.0: ${s.saved} pilots made it. ${s.lost} did not. We will remember them.` : 'COOPER 2.0: Every pilot made it home! That never happens. Great flying, Patrick!', 3, 0); }
      for (const k of s.list) if (!k.dead && k.prey && (k.prey.gone || k.prey.home)) { const next = s.run.filter((q) => !q.gone && !q.home); k.prey = next.length ? next[0] : null; }
    },
    goal: (g, s) => { const out = s.run.filter((r) => !r.gone && !r.home).length; return out ? `Get the pilots to the Planet Ship (${s.saved} safe, ${out} running)` : 'Beat the last Skull Stalkers'; },
    done: (g, s) => s.run.every((r) => r.gone || r.home) && s.left <= 0 && s.list.every((k) => k.dead),
    win: 'The pilots who made it are safe on the Planet Ship. Not all of them made it home. The Skull Stalkers are still out there in the Glow Woods...',
  },
  // Patrick: "Only 2 pilots will make it back. 1 pilot gets eaten."
  {
    title: 'Only Two Make It', ...GZ(), endTitle: 'ONLY TWO MADE IT', brief: 'Five pilots are lost in the Glow Woods after the Skull Stalker attack. Find them and walk them back to the Planet Ship. Stay close. The Stalkers are hiding in the dark...',
    start(g, s) {
      gzStart(g, s); const c = g.city.places.base;
      s.pad = safeSpot(g, c.x - 450, c.z - 300); s.padB = g.addBeacon(s.pad.x, s.pad.z, '#7dffea');
      s.run = ['#ff8a2a', '#3a8aff', '#ffd23a', '#7ae07a', '#c07dff'].map((col, i) => { const m = sleeper(col); m.scale.setScalar(0.32); const at = safeSpot(g, c.x + 250 + (i % 3) * 16, c.z + 200 + Math.floor(i / 3) * 16); const p = new THREE.Vector3(at.x, g.city.groundAt(at.x, at.z), at.z); m.position.copy(p); g.scene.add(m); return { m, pos: p, gone: false, home: false, ph: i }; });
      s.found = false; s.t = 0; s.list = []; s.left = 4; s.w = 8; s.saved = 0;
      s.lostB = g.addBeacon(s.run[1].pos.x, s.run[1].pos.z, '#ffd23a');
      g.nav.say('two0', 'COOPER 2.0: Five pilots are out there in the dark. Walk to the yellow light to find them. Then they will follow you home.', 3, 0);
    },
    tick(g, s, dt) {
      const S = SKULL_STALKERS; s.t += dt;
      if (!s.found) { if (Math.hypot(g.mech.pos.x - s.run[1].pos.x, g.mech.pos.z - s.run[1].pos.z) < 80) { s.found = true; s.ft = 0; g.scene.remove(s.lostB); g.hud.alert('FOUND THEM! WALK THEM HOME', 3, true); } return; }
      s.ft += dt;
      for (const r of s.run) { // the pilots follow you, then run for the ship when it is close
        if (r.gone || r.home) continue;
        const dPad = Math.hypot(s.pad.x - r.pos.x, s.pad.z - r.pos.z), goal = dPad < 250 && (s.eaten >= 3 || r.marked) ? s.pad : g.mech.pos; // the story: three get eaten before the last two can reach the ship
        const dx = goal.x - r.pos.x, dz = goal.z - r.pos.z, d = Math.hypot(dx, dz);
        if (dPad < 25 && goal === s.pad) { r.home = true; s.saved++; g.scene.remove(r.m); g.hud.alert(`PILOT SAFE! (${s.saved})`, 2); audio.play('uiBig'); continue; }
        if (d > 30 || goal === s.pad) { r.pos.x += dx / d * 16 * dt; r.pos.z += dz / d * 16 * dt; r.ph += dt * 12; }
        r.pos.y = g.city.groundAt(r.pos.x, r.pos.z); r.m.position.set(r.pos.x, r.pos.y + Math.abs(Math.sin(r.ph)) * 0.6, r.pos.z); r.m.rotation.y = Math.atan2(dx, dz);
      }
      const mk = (at, prey) => { const k = new SkullStalker(g, { x: at.x, z: at.z, hp: Math.max(100, +S.health || 700), size: Math.max(0.5, Math.min(3, +S.size || 1)), speed: Math.max(10, Math.min(80, +S.speed || 34)), body: S.bodyColor || '#4a2a7a', bone: S.boneColor || '#e8e2d0', eye: S.eyeColor || '#3affff', name: String(S.name || 'SKULL STALKER').slice(0, 30) }); k.prey = prey; g.kaijus.push(k); s.list.push(k); return k; };
      // THE AMBUSHES (Patrick: "some have to die, make 3 die"): three times a Stalker jumps out of the dark right behind a pilot.
      // Nobody can stop it. Then the last two pilots make it home.
      s.eaten = s.eaten || 0; s.nextAmb = s.nextAmb == null ? 9 : s.nextAmb;
      const doomed = s.run.filter((q) => !q.gone && !q.home && !q.marked).slice(-1)[0];
      if (s.ft > s.nextAmb && s.eaten + (s.amb && !s.amb.ate ? 1 : 0) < 3 && doomed && (!s.amb || s.amb.ate)) {
        s.ambush = true; s.nextAmb = s.ft + 9; doomed.marked = true; const r = doomed, a = Math.atan2(r.pos.x - g.mech.pos.x, r.pos.z - g.mech.pos.z);
        const k = mk({ x: r.pos.x + Math.sin(a) * 18, z: r.pos.z + Math.cos(a) * 18 }, r); k.biteCd = 0.6; k.takeDamage = () => {}; s.amb = k; k.ate = false; // it cannot be hurt until it bites
        g.hud.alert('BEHIND THEM!', 2, true); audio.play('roar', null, 1);
        k.onCatch = (st, q) => {
          if (q.gone) return; q.gone = true; st.ate = true; s.eaten++; g.scene.remove(q.m); g.fx.dust(q.pos, 0.6, 2); g.shake(0.6);
          g.hud.alert(`A PILOT GOT EATEN... (${s.eaten})`, 4, true); g.nav.say('two' + s.eaten, ['COOPER 2.0: NO! It got one! Keep moving!', 'COOPER 2.0: Another one... Stay close to the mech, pilots!', 'COOPER 2.0: Not again... Patrick, the last two HAVE to make it. Go!'][Math.min(2, s.eaten - 1)], 3, 0);
          st.prey = null; delete st.takeDamage; // now it can be hurt like any other Stalker
        };
      }
      s.w -= dt; // more Stalkers come for YOUR mech; the last two pilots make it (Patrick: "only 2 make it back")
      if (s.eaten >= 3 && s.left > 0 && s.w <= 0 && s.list.filter((k) => !k.dead).length < 3) { s.left--; s.w = 7; const a = Math.random() * 6.28; mk(safeSpot(g, g.mech.pos.x + Math.sin(a) * 280, g.mech.pos.z + Math.cos(a) * 280), null); g.hud.alert(`${String(S.name || 'SKULL STALKER').toUpperCase()}!`, 2); }
      if (!s.told && s.run.every((r) => r.gone || r.home)) { s.told = true; g.hud.alert('ONLY 2 PILOTS MADE IT BACK', 6, true); }
    },
    goal: (g, s) => (!s.found ? 'Find the lost pilots (yellow light)' : s.run.some((r) => !r.gone && !r.home) ? `Walk the pilots to the Planet Ship (${s.saved} safe)` : 'Beat the last Skull Stalkers'),
    done: (g, s) => !!s.told && s.left <= 0 && s.list.every((k) => k.dead),
    win: 'Only two pilots made it back to the Planet Ship. Three got eaten in the dark. The Skull Stalkers are getting bolder...',
  },
  // Patrick: "They find that there are Skull Stalkers all across the galaxy."
  {
    title: 'All Across the Galaxy', ...GZ(), endTitle: 'THEY ARE EVERYWHERE', brief: 'Where did the Skull Stalkers come from? The Planet Ship is scanning all of Galaxy Zero. The scan shows up as a giant hologram over the base. Keep the Stalkers away from the scanner until it is done!',
    start(g, s) {
      gzStart(g, s); const c = g.city.places.base, S = SKULL_STALKERS;
      s.at = new THREE.Vector3(c.x, g.city.groundAt(c.x, c.z) + 140, c.z - 120);
      s.holo = makeGalaxy(g, s.at.clone(), true); s.holo.scale.setScalar(0.22); s.holo.rotation.x = -0.35; // the galaxy, as a hologram
      s.beam = new THREE.Mesh(new THREE.CylinderGeometry(2, 30, 130, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#3affff', transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false })); s.beam.position.set(s.at.x, s.at.y - 70, s.at.z); g.scene.add(s.beam);
      s.n = Math.max(5, Math.min(300, Math.round(+S.nests) || 60)); s.dots = []; s.p = 0; s.w = 4; s.list = []; s.fin = false;
      s.secs = Math.max(10, Math.min(120, +S.scanSeconds || 45));
      g.nav.say('sc0', 'COOPER 2.0: The scan is starting. Every red dot on the hologram is a place where Skull Stalkers live. Keep them off the scanner!', 3, 0);
    },
    tick(g, s, dt) {
      const S = SKULL_STALKERS; s.holo.rotation.z += dt * 0.08;
      for (const d of s.dots) d.material.opacity = 0.6 + Math.sin(g.ms.t * 6 + d.userData.k) * 0.4; // the red dots blink
      if (s.fin) return;
      s.p = Math.min(1, s.p + dt / s.secs);
      while (s.dots.length < Math.floor(s.p * s.n)) { // a new red dot: another Skull Stalker nest, somewhere in Galaxy Zero
        const r = Math.pow(Math.random(), 0.6) * 420 * 0.22, a = Math.random() * 6.28;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a3a', transparent: true }));
        dot.position.set(Math.cos(a) * r, Math.sin(a) * r, 2); dot.userData.k = Math.random() * 6; s.holo.add(dot); dot.scale.setScalar(2 / 0.22); dot.position.multiplyScalar(1 / 0.22); s.dots.push(dot);
        if (s.dots.length === 1) g.hud.alert('A SKULL STALKER NEST!', 2);
        if (s.dots.length === Math.floor(s.n / 2)) g.nav.say('sc1', 'COOPER 2.0: More... and more... They are not just on this planet. They are on HUNDREDS of planets.', 3, 0);
      }
      s.w -= dt;
      if (s.w <= 0 && s.list.filter((k) => !k.dead).length < 3) {
        s.w = 6; const a = Math.random() * 6.28, at = safeSpot(g, s.at.x + Math.sin(a) * 380, s.at.z + Math.cos(a) * 380);
        const k = new SkullStalker(g, { x: at.x, z: at.z, hp: Math.max(100, +S.health || 700), size: Math.max(0.5, Math.min(3, +S.size || 1)), speed: Math.max(10, Math.min(80, +S.speed || 34)), body: S.bodyColor || '#4a2a7a', bone: S.boneColor || '#e8e2d0', eye: S.eyeColor || '#3affff', name: String(S.name || 'SKULL STALKER').slice(0, 30) });
        g.kaijus.push(k); s.list.push(k);
      }
      if (s.p >= 1) { s.fin = true; audio.play('uiBig'); g.hud.alert('SKULL STALKERS ARE ALL ACROSS GALAXY ZERO!', 6, true); g.nav.say('sc2', 'COOPER 2.0: The scan is done. Look at all that red. The Skull Stalkers are everywhere in Galaxy Zero. This is going to be a long fight.', 3, 0); }
    },
    goal: (g, s) => (s.fin ? 'Beat the last Skull Stalkers' : `Protect the galaxy scan (${Math.floor(s.p * 100)}%)`),
    done: (g, s) => s.fin && s.list.every((k) => k.dead),
    win: 'The scan is finished, and the hologram is covered in red dots. Skull Stalkers live all across Galaxy Zero. One planet at a time, we will have to stop them.',
  },
  // 195 to 200: surprise missions. Patrick: "and the rest is random"
  gzMission({ kind: 'walk', title: 'Nest Busters', color: '#ff3a5a', boom: true, pop: 2, goalText: 'Blow up the Skull Stalker nests',
    sites: [[-420, -300], [380, -520], [0, -950]], arrive: ['NEST 1 DESTROYED!', 'NEST 2 DESTROYED!', 'LAST NEST DESTROYED!'],
    brief: 'The scan showed three Skull Stalker nests on THIS planet. Walk to each red light and blow it up. Stalkers will come out angry.',
    say: 'COOPER 2.0: Three nests close to the base. If we blow them up, fewer Stalkers come at night.',
    win: 'All three nests are gone. This planet is a little bit safer now.' }),
  gzMission({ kind: 'hunt', title: 'Stalker Stampede', n: 12, alive: 4, every: 3, goalText: 'Stop the stampede',
    brief: 'The nests were angry. Now twelve Skull Stalkers are running at the base all at once. Stop every one of them!',
    say: 'COOPER 2.0: I hear feet. LOTS of feet. Aim for the skulls!',
    win: 'Twelve Skull Stalkers down. The stampede is over.' }),
  gzMission({ kind: 'walk', title: 'Lost in the Glow Woods', color: '#7dffb0', pop: 1, goalText: 'Find the lost pilots',
    sites: [[-650, 250], [-850, -150], [-500, -450]], arrive: ['PILOT FOUND! "I KNEW YOU WOULD COME!"', 'PILOT FOUND! "THEY ARE IN THE TREES!"', 'LAST PILOT FOUND!'],
    brief: 'Three pilots got lost in the Glow Woods. Their radios are glowing green. Find them before the Stalkers do.',
    say: 'COOPER 2.0: Follow the green lights. The glowing trees hide the Stalkers, so keep your eyes open.',
    win: 'All three pilots are safe on the Planet Ship. Nobody got eaten this time!' }),
  gzMission({ kind: 'survive', title: 'The Long Night', secs: 90, alive: 4, every: 4, goalText: 'Hold the base until morning', doneText: 'THE SUN IS COMING UP!',
    brief: 'Night on this planet lasts a long time, and Skull Stalkers hunt in the dark. Guard the base until the sun comes up.',
    say: 'COOPER 2.0: Ninety seconds until sunrise. Stay close to the base.',
    win: 'Morning came, and the base is still standing. The Stalkers ran back into the dark.' }),
  gzMission({ kind: 'walk', title: 'Tracks to the Hive', color: '#ffb03a', pop: 1, goalText: 'Follow the giant footprints',
    sites: [[200, -400], [450, -800], [250, -1200], [600, -1550]], arrive: ['BIG FOOTPRINTS...', 'BIGGER FOOTPRINTS...', 'HUGE FOOTPRINTS...', 'THE HIVE! SOMETHING GIANT LIVES HERE.'],
    brief: 'Someone found footprints three times bigger than a Skull Stalker. Follow them and find out where they go.',
    say: 'COOPER 2.0: These footprints are way too big for a normal Stalker. I do not like this.',
    win: 'The footprints led to a giant hive. Something is sleeping inside it... and it is the boss of all the Skull Stalkers.' }),
  gzMission({ kind: 'boss', title: 'The Stalker Queen', goalText: 'Beat the Stalker Queen', doneText: 'THE STALKER QUEEN IS DOWN!', endTitle: 'CHAPTER 10 COMPLETE!',
    brief: 'The STALKER QUEEN woke up, and she is coming for the base. She is HUGE. Her bite hurts a lot. Beat her and the Skull Stalkers lose their leader.',
    say: 'COOPER 2.0: Here she comes. Shoot the skull, and keep moving so she cannot bite you!',
    win: 'The Stalker Queen is down! Without her, the Skull Stalkers are scattered. END OF CHAPTER 10: GALAXY ZERO PART 2!' }),
  // ================= CHAPTER 11: GALAXY ZERO PART 3 =================
  // Patrick: "The pilots now have mechs, so the cut scene is Skull Stalkers eating mechs, and it kills you. Then it shows
  // the Planet Ship crashing, and a soldier runs to an escape pod. And then Part 3."
  {
    title: 'Mechs Down', ...GZ(), part: 31, endTitle: 'GALAXY ZERO PART 3', brief: 'CHAPTER 11. The pilots finally have mechs of their own. Five mechs against the Skull Stalkers. What could go wrong?',
    start(g, s) {
      gzStart(g, s); const P = PART3, m = g.mech.pos, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d));
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      for (const k of g.kaijus) if (!k.dead) k.takeDamage(99999, k.pos);
      g.mech.yaw = Math.PI; s.c = 0; s.act = 1; s.down = 0; s.mechs = []; s.list = [];
      const n = Math.round(num(P.pilotMechs, 1, 8, 4));
      for (let i = 0; i < n; i++) { // the pilots' mechs, in a line next to yours
        const x = m.x + (i - (n - 1) / 2) * 55 + (i >= n / 2 ? 55 : 0), z = m.z - 20 - Math.abs(i - (n - 1) / 2) * 12;
        const pm = new OutcastMech(g, { x, z, hp: 1, fall: false, frame: ['ranger', 'scout', 'titan'][i % 3], size: 0.8, color: P.mechColor || '#4a7ab8', glow: '#7dd8ff', name: `PILOT ${i + 1}` });
        pm.update = () => {}; pm.takeDamage = () => {}; pm.friendly = true; pm.yaw = Math.PI; pm.place(); s.mechs.push(pm);
      }
      const k = Math.round(num(P.stalkers, 1, 12, 6));
      for (let i = 0; i < k; i++) { // they come running out of the Glow Woods
        const st = makeStalker(g, m.x + (i - (k - 1) / 2) * 70, m.z - 520 - (i % 2) * 80, { size: num(P.stalkerSize, 0.5, 3, 1.4), speed: 46 });
        st.takeDamage = () => {}; st.prey = s.mechs[i % s.mechs.length]; st.biteCd = 0;
        st.onCatch = (who, pm) => { // CHOMP. the mech falls over. the pilot is gone.
          if (pm.gone) { who.prey = null; return; }
          pm.gone = true; pm.dead = true; pm.deadT = 0; pm.update = (dt) => pm.updateDead(dt); s.down++;
          g.fx.dust(pm.pos, 2, 24); g.shake(0.6, pm.pos); audio.play('explosion', pm.pos, 0.5);
          g.hud.alert(s.down === s.mechs.length ? 'ALL THE PILOT MECHS ARE DOWN' : `${pm.name} IS DOWN!`, 2, true);
          for (const o of s.list) if (o.prey === pm) o.prey = s.mechs.find((q) => !q.gone) || null;
        };
        s.list.push(st);
      }
      g.debugCam = { pos: new THREE.Vector3(m.x + 150, m.y + 50, m.z + 40), look: new THREE.Vector3(m.x, m.y + 30, m.z - 120) };
      g.hud.alert('CHAPTER 11: GALAXY ZERO PART 3', 4, true);
      g.nav.say('m201a', 'COOPER 2.0: Five mechs, side by side. The pilots look so proud. ...Wait. Something is running out of the woods.', 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), m = g.mech.pos, P = PART3;
      g.mech.hp = g.mech.maxHp; // the real damage happens in the cut scene, not to your save
      if (s.act === 1) {
        g.debugCam.look.lerp(new THREE.Vector3(m.x, m.y + 30, m.z - 40), Math.min(1, dt * 0.6));
        if ((s.down >= s.mechs.length && !s.t2) || (c > 26 && !s.t2)) s.t2 = c;
        if (s.t2 && c > s.t2 + 1.5) { // now they come for YOU
          s.act = 2; s.t3 = c; for (const st of s.list) st.prey = null;
          g.nav.say('m201b', 'COOPER 2.0: They are coming for you! Run! RUN!', 3, 0);
          g.debugCam = { pos: new THREE.Vector3(m.x - 60, m.y + 60, m.z + 90), look: new THREE.Vector3(m.x, m.y + 40, m.z - 60) };
        }
      } else if (s.act === 2) {
        const close = s.list.some((st) => Math.hypot(st.pos.x - m.x, st.pos.z - m.z) < 50);
        if ((close || c > s.t3 + 8) && !s.dark) { // CHOMP, and the screen goes dark
          s.dark = c; audio.play('stomp', m, 1);
          const f = document.createElement('div'); f.id = 'kbs-static'; f.style.cssText = 'position:fixed;inset:0;z-index:50;pointer-events:none;background:#000;transition:opacity .4s;opacity:0;display:flex;align-items:center;justify-content:center;font:700 34px system-ui;color:#fff;letter-spacing:4px'; f.textContent = 'SIGNAL LOST'; document.body.append(f); setTimeout(() => { f.style.opacity = '1'; }, 30);
        }
        if (s.dark && c > s.dark + 3.5) { // meanwhile, up in the sky...
          s.act = 3; s.t4 = c; for (const st of s.list) st.root.visible = false; for (const pm of s.mechs) pm.root.visible = false; g.mech.model.root.visible = false;
          const f = document.getElementById('kbs-static'); if (f) { f.style.opacity = '0'; setTimeout(() => f.remove(), 500); }
          for (const o of s.pships.slice(1)) o.visible = false; s.ship = s.pships[0]; s.ship0 = s.ship.position.clone(); s.shipEnd = new THREE.Vector3(s.ship0.x + 500, g.city.groundAt(s.ship0.x, s.ship0.z) + 60, s.ship0.z - 400);
          g.debugCam = { pos: new THREE.Vector3(s.ship0.x + 2600, s.ship0.y + 300, s.ship0.z + 3600), look: s.ship0.clone() };
          g.hud.alert('MEANWHILE, UP IN THE SKY...', 3, true);
        }
      } else if (s.act === 3) { // the Planet Ship is hit and falls out of the sky
        const k = Math.min(1, (c - s.t4) / 8), e = k * k;
        s.ship.position.lerpVectors(s.ship0, s.shipEnd, e); s.ship.rotation.z = e * 0.35; s.ship.rotation.x = -e * 0.25;
        g.debugCam.look.copy(s.ship.position);
        for (let i = 0; i < 3; i++) { const p = s.ship.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 700, 120, (Math.random() - 0.5) * 2400)); g.fx.explosion(p, 4); }
        if (c - s.t4 > 1 && !s.hitSay) { s.hitSay = true; g.hud.alert('THE PLANET SHIP IS GOING DOWN!', 3, true); audio.play('thunder', null, 1); }
        if (k >= 1 && !s.boom) {
          s.boom = c; g.shake(2, s.ship.position); audio.play('explosion', null, 1);
          for (let i = 0; i < 14; i++) g.fx.explosion(s.ship.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1200, 40, (Math.random() - 0.5) * 3000)), 9);
          g.fx.ring(s.ship.position.clone(), 100, 2600, 2, '#ffb43a', 0.8); g.hud.alert('THE PLANET SHIP CRASHED', 3, true);
        }
        if (s.boom && c > s.boom + 3) { // one soldier runs for an escape pod
          s.act = 4; s.t5 = c; const B = g.mech.pos, gx = B.x + 30, gz = B.z - 110, gy = g.city.groundAt(gx, gz);
          s.run0 = new THREE.Vector3(gx - 90, g.city.groundAt(gx - 90, gz + 40), gz + 40); s.podAt = new THREE.Vector3(gx, gy, gz);
          s.soldier = new THREE.Group(); s.man = sleeper(P.soldierHelmet || '#3aff7a'); s.soldier.add(s.man); s.soldier.position.copy(s.run0); g.scene.add(s.soldier);
          s.soldier.rotation.y = Math.atan2(s.podAt.x - s.run0.x, s.podAt.z - s.run0.z);
          let pc = '#ff8a2a'; try { pc = new THREE.Color(P.podColor).getStyle(); } catch (e) { /* keep */ }
          s.pod = new THREE.Group(); const hull = new THREE.MeshStandardMaterial({ color: '#d8dce2', roughness: 0.4, metalness: 0.4 }), lt = new THREE.MeshBasicMaterial({ color: pc });
          const body = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 16, 16), hull); body.position.y = 8; s.pod.add(body);
          const nose = new THREE.Mesh(new THREE.ConeGeometry(6, 8, 16), hull); nose.position.y = 20; s.pod.add(nose);
          for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), lt); l.position.set(Math.sin(i * 1.57) * 6.3, 13, Math.cos(i * 1.57) * 6.3); s.pod.add(l); }
          const door = new THREE.Mesh(new THREE.BoxGeometry(5, 9, 0.6), new THREE.MeshBasicMaterial({ color: '#0a1a2a' })); door.position.set(0, 6, 6.6); s.pod.add(door);
          s.pod.position.copy(s.podAt); s.pod.rotation.y = Math.atan2(s.run0.x - s.podAt.x, s.run0.z - s.podAt.z); g.scene.add(s.pod);
          g.debugCam = { pos: new THREE.Vector3(gx + 70, gy + 38, gz + 110), look: new THREE.Vector3(gx - 45, gy + 10, gz + 20) };
          s.jack = String(P.soldier || 'JACK').toUpperCase().slice(0, 20); g.hud.alert(`${s.jack}, COOPER'S BROTHER, IS STILL ALIVE`, 3, true);
          g.nav.say('m201c', `COOPER 2.0: Over there! It is ${s.jack[0] + s.jack.slice(1).toLowerCase()}, Cooper's brother! He got out of the crash! Get to the escape pod!`, 3, 0);
        }
      } else if (s.act === 4) {
        const k = Math.min(1, (c - s.t5) / 5); // running
        if (k < 1) { s.soldier.position.lerpVectors(s.run0, s.podAt, k * 0.93); s.soldier.position.y = g.city.groundAt(s.soldier.position.x, s.soldier.position.z) + Math.abs(Math.sin(c * 12)) * 1.2; s.man.rotation.x = 0.25; }
        else if (s.soldier.visible) { s.soldier.visible = false; audio.play('uiBig'); g.hud.alert(`${s.jack} IS IN THE POD!`, 2, true); s.t6 = c; }
        if (s.t6 && c > s.t6 + 1) { // LAUNCH
          const u = c - s.t6 - 1; s.pod.position.y = s.podAt.y + u * u * 40;
          g.fx.glow(s.pod.position.clone().setY(s.pod.position.y - 2), new THREE.Color('#ffb43a'), 26, 0.4); g.fx.dust(s.podAt, 0.6, 3);
          g.debugCam.look.lerp(s.pod.position, Math.min(1, dt * 3)); g.debugCam.pos.y += dt * u * 25; g.debugCam.pos.z += dt * 30;
          if (u > 0.3 && !s.up) { s.up = true; audio.play('thunder', null, 0.6); g.hud.alert('ESCAPE POD AWAY!', 3, true); }
        }
      }
    },
    goal: () => '...',
    done: (g, s) => s.t6 && s.c > s.t6 + 6,
    win: 'The pilot mechs are gone. Your mech is gone. The Planet Ship crashed. But Jack, Cooper\'s brother, made it into an escape pod... GALAXY ZERO PART 3 BEGINS!',
  },
  // Patrick: "It lands at the galaxy 186465P. It used all the fuel, so it didn't slow down, and it crash landed on a new map."
  {
    title: 'Out of Fuel', part: 31, pandora: true, j186: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null,
    endTitle: `GALAXY ${String(GALAXY_186.name || '186465P').toUpperCase().slice(0, 20)}`,
    brief: `Jack's escape pod flew all the way to galaxy ${GALAXY_186.name || '186465P'}. Then the fuel ran out. No fuel means no brakes...`,
    start(g, s) {
      const B = g.city.places.base, P = PART3; g.goOnFoot();
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      s.c = 0; s.secs = Math.max(2, Math.min(10, +GALAXY_186.crashSeconds || 4)); s.jack = String(P.soldier || 'JACK').toUpperCase().slice(0, 20);
      s.hit = new THREE.Vector3(B.x + 60, g.city.groundAt(B.x + 60, B.z - 60), B.z - 60); s.from = new THREE.Vector3(B.x + 1400, 1400, B.z - 1600);
      let pc = '#ff8a2a'; try { pc = new THREE.Color(P.podColor).getStyle(); } catch (e) { /* keep */ }
      s.pod = new THREE.Group(); const hull = new THREE.MeshStandardMaterial({ color: '#d8dce2', roughness: 0.4, metalness: 0.4 }), lt = new THREE.MeshBasicMaterial({ color: pc });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 16, 16), hull); s.pod.add(body);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(6, 8, 16), hull); nose.position.y = 12; s.pod.add(nose);
      for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), lt); l.position.set(Math.sin(i * 1.57) * 6.3, 5, Math.cos(i * 1.57) * 6.3); s.pod.add(l); }
      s.pod.position.copy(s.from); s.pod.lookAt(s.hit); s.pod.rotateX(Math.PI / 2); g.scene.add(s.pod);
      g.pilot.pos.set(B.x - 400, g.city.groundAt(B.x - 400, B.z + 400), B.z + 400); // Jack is inside the pod for now
      if (g.pilot.root) g.pilot.root.visible = false;
      g.debugCam = { pos: new THREE.Vector3(B.x - 160, s.hit.y + 40, B.z + 160), look: s.from.clone() };
      g.hud.alert('FUEL: 0%', 3, true);
      g.nav.say('m202a', `${s.jack}: No fuel! No brakes! Hold on, hold on, HOLD ON!`, 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), B = g.city.places.base;
      if (!s.down) { // falling way too fast, on fire
        const k = Math.min(1, c / s.secs), e = k * k;
        s.pod.position.lerpVectors(s.from, s.hit, e);
        g.fx.glow(s.pod.position, new THREE.Color('#ffb43a'), 30, 0.5); if (Math.random() < 0.6) g.fx.fire(s.pod.position.clone(), 1.2);
        g.debugCam.look.copy(s.pod.position);
        if (c > 1.2 && !s.a) { s.a = true; g.hud.alert(`GALAXY ${String(GALAXY_186.name || '186465P').toUpperCase()}`, 3, true); }
        if (k >= 1) { // CRASH
          s.down = c; g.shake(2, s.hit); audio.play('explosion', s.hit, 1); g.fx.explosion(s.hit.clone().setY(s.hit.y + 8), 3); g.fx.dust(s.hit, 4, 40);
          g.fx.ring(s.hit.clone().setY(s.hit.y + 2), 10, 160, 1.2, '#ffb07a', 0.9);
          s.pod.position.copy(s.hit).setY(s.hit.y + 5); s.pod.rotation.set(1.2, 0.4, 0.2); // stuck in the sand, tipped over
          g.hud.alert('CRASH LANDED', 3, true);
          g.debugCam.pos.set(s.hit.x + 70, s.hit.y + 30, s.hit.z + 70); g.debugCam.look.copy(s.hit).setY(s.hit.y + 6);
        }
        return;
      }
      if (Math.random() < 0.3) g.fx.steam(s.pod.position.clone().setY(s.pod.position.y + 6), 0.8); // smoke
      if (!s.out && c > s.down + 3) { // Jack climbs out. Now you play!
        s.out = true; g.debugCam = null; g.input.enabled = true;
        g.pilot.pos.set(s.hit.x - 25, g.city.groundAt(s.hit.x - 25, s.hit.z + 25), s.hit.z + 25); if (g.pilot.root) g.pilot.root.visible = true;
        s.sites = [[-250, -200, 'NO RADIO. NOBODY CAN HEAR ME.'], [320, -380, 'STRANGE FOOTPRINTS IN THE SAND...'], [40, -700, 'A VIEW OF THE WHOLE VALLEY']].map(([dx, dz, say]) => ({ x: B.x + dx, z: B.z + dz, say, beacon: g.addBeacon(B.x + dx, B.z + dz, '#3a8aff'), done: false }));
        s.found = 0;
        g.nav.say('m202b', `${s.jack}: I'm alive. The pod is wrecked. No fuel, no radio, no Cooper. I need to look around. (Walk to the blue lights.)`, 3, 0);
      }
      if (s.out) for (const st of s.sites) if (!st.done && Math.hypot(g.pilot.pos.x - st.x, g.pilot.pos.z - st.z) < 40) {
        st.done = true; s.found++; g.scene.remove(st.beacon); audio.play('uiBig'); g.hud.alert(st.say, 3, true);
      }
    },
    goal: (g, s) => (!s.out ? '...' : `Look around the new planet (${s.found}/${s.sites.length})`),
    done: (g, s) => s.out && s.found >= s.sites.length,
    win: 'Jack is alone on a strange orange planet in galaxy 186465P. No fuel. No radio. And those footprints were not human...',
  },
  // Patrick: "And the other Planet Ship crashes there too, but it's filled with monsters with energy swords."
  {
    title: 'The Other Ship', part: 31, pandora: true, j186: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null, endTitle: 'MONSTERS WITH ENERGY SWORDS',
    brief: 'Jack is looking at the sky when he sees fire. The OTHER Planet Ship is falling too! Maybe somebody on it is still alive...',
    start(g, s) {
      const B = g.city.places.base; g.goOnFoot(); s.list = []; s.sent = 0; s.w = 0; s.phase = 'crash'; s.c = 0;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      s.jack = String(PART3.soldier || 'JACK').toUpperCase().slice(0, 20);
      s.ship = g.makeSkyShip(B.x + 300, 1600, B.z - 3800).g; s.ship0 = s.ship.position.clone();
      s.shipEnd = new THREE.Vector3(B.x + 100, g.city.groundAt(B.x + 100, B.z - 2500) + 40, B.z - 2500);
      s.door = new THREE.Vector3(B.x + 100, 0, B.z - 950); s.door.y = g.city.groundAt(s.door.x, s.door.z);
      g.debugCam = { pos: new THREE.Vector3(B.x - 40, g.city.groundAt(B.x, B.z) + 20, B.z + 60), look: s.ship0.clone() };
      g.nav.say('m203a', `${s.jack}: What is that fire in the sky? ...No. NO. It's the other Planet Ship!`, 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), S = SWORD_MONSTERS, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d));
      if (s.phase === 'crash') {
        const k = Math.min(1, c / 7), e = k * k;
        s.ship.position.lerpVectors(s.ship0, s.shipEnd, e); s.ship.rotation.x = e * 0.18; s.ship.rotation.z = -e * 0.12;
        g.debugCam.look.lerp(s.ship.position, Math.min(1, dt * 4));
        for (let i = 0; i < 2; i++) g.fx.explosion(s.ship.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 700, 80, (Math.random() - 0.5) * 2400)), 5);
        if (k >= 1 && !s.boom) { s.boom = c; g.shake(1.8, s.ship.position); audio.play('explosion', null, 1); for (let i = 0; i < 10; i++) g.fx.explosion(s.ship.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 900, 40, (Math.random() - 0.5) * 2800)), 8); g.hud.alert('THE OTHER PLANET SHIP CRASHED TOO', 3, true); }
        if (s.boom && c > s.boom + 2.5) {
          s.phase = 'walk'; g.debugCam = null; g.input.enabled = true; s.beacon = g.addBeacon(s.door.x, s.door.z, '#3a8aff');
          g.nav.say('m203b', `${s.jack}: Maybe somebody is still alive in there. I have to go look. (Walk to the blue light at the crashed ship.)`, 3, 0);
        }
        return;
      }
      if (Math.random() < 0.4) g.fx.glow(s.ship.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 600, 150 + Math.random() * 300, (Math.random() - 0.5) * 2000)), new THREE.Color('#ff8a3a'), 200, 1.2); // it is still burning
      const p = g.pilot;
      if (s.phase === 'walk' && p && Math.hypot(p.pos.x - s.door.x, p.pos.z - s.door.z) < 120) {
        s.phase = 'fight'; g.scene.remove(s.beacon); s.w = 0; audio.play('uiBig');
        g.hud.alert('THE SHIP IS FULL OF MONSTERS!', 4, true);
        g.nav.say('m203c', `${s.jack}: Those are not pilots. Those are MONSTERS... with ENERGY SWORDS! Shoot their heads!`, 3, 0);
      }
      if (s.phase === 'fight' && p) {
        s.w -= dt; const n = Math.round(num(S.howMany, 1, 30, 8));
        if (s.sent < n && s.w <= 0 && s.list.filter((k) => !k.dead).length < Math.round(num(S.atOnce, 1, 10, 3))) { // one jumps out of the wreck
          s.w = 2.5; s.sent++;
          const at = safeSpot(g, s.door.x + (Math.random() - 0.5) * 200, s.door.z - 20);
          const k = new SwordMonster(g, { x: at.x, z: at.z, hp: num(S.health, 1, 500, 12), speed: num(S.speed, 4, 60, 16), damage: num(S.damage, 1, 100, 12), size: num(S.size, 0.05, 3, 0.14), body: S.bodyColor || '#3a4a2a', bone: S.hornColor || '#d8c8a0', eye: S.eyeColor || '#ffd23a', name: String(S.name || 'SWORD MONSTER').slice(0, 30) });
          g.kaijus.push(k); s.list.push(k);
        }
      }
    },
    goal: (g, s) => {
      const n = Math.round(Math.max(1, Math.min(30, +SWORD_MONSTERS.howMany || 8)));
      return s.phase === 'crash' ? '...' : s.phase === 'walk' ? 'Go to the crashed Planet Ship' : `Beat the sword monsters (${s.list.filter((k) => k.dead).length}/${n})`;
    },
    done: (g, s) => s.phase === 'fight' && s.sent >= Math.round(Math.max(1, Math.min(30, +SWORD_MONSTERS.howMany || 8))) && s.list.every((k) => k.dead),
    win: 'Jack beat every monster that came out of the ship. But who were they? And how did they get onto a Planet Ship?',
  },
  // Patrick: "3 others survived, and they will be killed like Cooper." (gentle: a flash, they fall, they lie still)
  {
    title: 'Three Survivors', part: 31, pandora: true, j186: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null, endTitle: 'JACK IS ALONE AGAIN',
    brief: 'Jack heard voices near the wreck. Three people got out of the other Planet Ship alive! Find them and bring them back to the pod.',
    start(g, s) {
      const B = g.city.places.base, U = SURVIVORS; g.goOnFoot(); s.list = []; s.phase = 'find'; s.gone = 0; s.w = 0;
      s.jack = String(PART3.soldier || 'JACK').toUpperCase().slice(0, 20);
      const wreck = g.makeSkyShip(B.x + 100, g.city.groundAt(B.x + 100, B.z - 2500) + 40, B.z - 2500).g; wreck.rotation.set(0.18, 0, -0.12); // the crashed ship from mission 203
      const names = Array.isArray(U.names) && U.names.length >= 3 ? U.names : ['SAM', 'RIO', 'DEX'], hel = Array.isArray(U.helmets) ? U.helmets : [];
      s.people = [[-220, -300], [180, -460], [-20, -700]].map(([dx, dz], i) => {
        const x = B.x + dx, z = B.z + dz, gr = new THREE.Group(); const man = sleeper(hel[i] || '#ff5a3a'); man.scale.setScalar(0.19); gr.add(man); gr.position.set(x, g.city.groundAt(x, z), z); g.scene.add(gr);
        return { g: gr, pos: gr.position, name: String(names[i]).toUpperCase().slice(0, 20), found: false, gone: false, takeDamage: () => {}, beacon: g.addBeacon(x, z, '#7dffb0'), slot: i };
      });
      s.home = { x: B.x, z: B.z };
      g.nav.say('m204a', `${s.jack}: Voices! Somebody is alive out there! (Find the three green lights.)`, 3, 0);
    },
    tick(g, s, dt) {
      const p = g.pilot; if (!p) return; const S = SWORD_MONSTERS, U = SURVIVORS;
      for (const pe of s.people) {
        if (!pe.found && Math.hypot(p.pos.x - pe.pos.x, p.pos.z - pe.pos.z) < 30) {
          pe.found = true; g.scene.remove(pe.beacon); audio.play('uiBig'); g.hud.alert(`FOUND ${pe.name}!`, 2, true);
          g.nav.say('m204f' + pe.slot, `${pe.name}: ${['Jack? JACK! You are alive!', 'I thought nobody else made it!', 'Please get us out of here. Those things are everywhere.'][pe.slot]}`, 3, 0);
        }
        if (pe.found && !pe.gone && pe !== s.doomed) { // follow Jack
          const tx = p.pos.x - Math.sin(p.yaw || 0) * (4 + pe.slot * 2.5) + (pe.slot - 1) * 2.5, tz = p.pos.z - Math.cos(p.yaw || 0) * (4 + pe.slot * 2.5);
          const d = Math.hypot(tx - pe.pos.x, tz - pe.pos.z);
          if (d > 2) { const sp = Math.min(d, 16 * dt * (d > 40 ? 2 : 1)); pe.pos.x += (tx - pe.pos.x) / d * sp; pe.pos.z += (tz - pe.pos.z) / d * sp; pe.g.rotation.y = Math.atan2(tx - pe.pos.x, tz - pe.pos.z); }
          pe.pos.y = g.city.groundAt(pe.pos.x, pe.pos.z);
        }
      }
      if (s.phase === 'find' && s.people.every((q) => q.found)) {
        s.phase = 'home'; s.w = 4; s.beacon = g.addBeacon(s.home.x, s.home.z, '#3a8aff');
        g.nav.say('m204b', `${s.jack}: Everybody stay close to me. We are going back to the pod. (Walk to the blue light.)`, 3, 0);
      }
      if (s.phase === 'home') {
        s.w -= dt;
        if (!s.doomed && s.gone < 3 && s.w <= 0) { // an ambush: a sword monster jumps out right next to one of them
          const pe = s.people.filter((q) => !q.gone).pop(); s.doomed = pe; g.hud.alert(`${pe.name}: HELP!`, 2, true);
          const a = Math.random() * 6.28, at = safeSpot(g, pe.pos.x + Math.sin(a) * 25, pe.pos.z + Math.cos(a) * 25);
          const k = new SwordMonster(g, { x: at.x, z: at.z, hp: Math.max(1, +S.health || 12), speed: 30, damage: Math.max(1, +S.damage || 12), size: Math.max(0.05, Math.min(3, +S.size || 0.14)), body: S.bodyColor || '#3a4a2a', bone: S.hornColor || '#d8c8a0', eye: S.eyeColor || '#ffd23a', name: String(S.name || 'SWORD MONSTER').slice(0, 30) });
          k.prey = pe; k.biteCd = 0.6; k.realHit = k.takeDamage; k.takeDamage = () => {}; // too fast to stop this time
          k.onCatch = (mon, who) => { // like Cooper: one swing, a red flash, and he falls and lies still
            if (who !== pe || pe.gone) return;
            pe.gone = true; s.gone++; s.doomed = null; mon.prey = null; mon.takeDamage = mon.realHit;
            g.fx.flash(pe.pos.clone().setY(pe.pos.y + 8), '#ff2a2a', 2500, 0.4); g.fx.dust(pe.pos, 0.6, 10);
            pe.g.rotation.x = -1.5; pe.g.position.y += 0.3; // lying still
            g.hud.alert(`${pe.name} IS GONE`, 3, true); s.w = Math.max(4, Math.min(30, +U.ambushEvery || 9));
            if (s.gone >= 3) g.nav.say('m204c', `${s.jack}: No... no, no, no. All three of them. Just like Cooper. ...I am alone again.`, 3, 0);
          };
          g.kaijus.push(k); s.list.push(k);
        }
        if (s.gone >= 3 && Math.hypot(p.pos.x - s.home.x, p.pos.z - s.home.z) < 50 && !s.back) { s.back = true; g.scene.remove(s.beacon); }
      }
    },
    goal: (g, s) => {
      if (s.phase === 'find') return `Find the survivors (${s.people.filter((q) => q.found).length}/3)`;
      const left = s.list.filter((k) => !k.dead).length;
      if (s.gone < 3) return `Get everyone back to the pod (${3 - s.gone} still alive)`;
      return left ? `Beat the sword monsters (${left} left)` : 'Get back to the pod';
    },
    done: (g, s) => s.gone >= 3 && !!s.back && s.list.every((k) => k.dead),
    win: 'Three people got out of the other Planet Ship. None of them made it back. Jack is the only one left on this planet... or is he?',
  },
  // Patrick: "He finds a satellite and sends a message to the fleet of Planet Ships, and a cut scene shows Pelicans coming
  // down and Jack gets on, and the Planet Ships crash, the Pelican lands, and monsters kill every survivor, and Jack gets a
  // sword through the chest." Gentle, like Cooper and the three survivors: a red flash, they fall, they lie still.
  {
    title: 'The Satellite', part: 31, pandora: true, j186: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null, endTitle: 'JACK IS GONE',
    brief: 'Jack found an old satellite dish on a hill. If it still works, he can send a message to the rest of the Planet Ship fleet. Somebody has to come and get him!',
    start(g, s) {
      const B = g.city.places.base, T = SATELLITE; g.goOnFoot(); s.list = []; s.phase = 'find'; s.p = 0; s.w = 3; s.c = 0;
      s.jack = String(PART3.soldier || 'JACK').toUpperCase().slice(0, 20);
      s.sat = new THREE.Vector3(B.x + 300, 0, B.z - 320); s.sat.y = g.city.groundAt(s.sat.x, s.sat.z);
      const dm = new THREE.MeshStandardMaterial({ color: T.dishColor || '#d8dce2', metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide });
      s.dish = new THREE.Group(); s.dish.position.copy(s.sat); g.scene.add(s.dish);
      for (let i = 0; i < 3; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 7, 6), dm); const a = i * 2.094; leg.position.set(Math.sin(a) * 1.5, 3.3, Math.cos(a) * 1.5); leg.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25); s.dish.add(leg); }
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 10, 0, 6.29, 0, 1.1), dm); bowl.position.y = 8; bowl.rotation.x = 2.4; s.dish.add(bowl);
      s.blink = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3a3a' })); s.blink.position.y = 11; s.dish.add(s.blink);
      s.beacon = g.addBeacon(s.sat.x, s.sat.z, '#3a8aff');
      g.nav.say('m205a', `${s.jack}: Is that... a satellite dish? If it still works, I can call the fleet! (Walk to the blue light.)`, 3, 0);
    },
    tick(g, s, dt) {
      const S = SWORD_MONSTERS, T = SATELLITE, p = g.pilot, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d));
      const mon = (x, z, prey) => { const at = safeSpot(g, x, z); const k = new SwordMonster(g, { x: at.x, z: at.z, hp: num(S.health, 1, 500, 12), speed: num(S.speed, 4, 60, 16), damage: num(S.damage, 1, 100, 12), size: num(S.size, 0.05, 3, 0.14), body: S.bodyColor || '#3a4a2a', bone: S.hornColor || '#d8c8a0', eye: S.eyeColor || '#ffd23a', name: String(S.name || 'SWORD MONSTER').slice(0, 30) }); if (prey) k.prey = prey; g.kaijus.push(k); s.list.push(k); return k; };
      s.blink.material.color.set(Math.sin(g.ms.t * 6) > 0 ? '#ff3a3a' : '#3a0a0a');
      if (s.phase === 'find' && p && Math.hypot(p.pos.x - s.sat.x, p.pos.z - s.sat.z) < 20) {
        s.phase = 'send'; g.scene.remove(s.beacon); audio.play('uiBig'); g.hud.alert('IT STILL WORKS!', 3, true);
        g.nav.say('m205b', `${s.jack}: This is Jack, Cooper's brother, calling any Planet Ship! Is anybody out there? ...Uh oh. Company. Keep them away from the dish!`, 3, 0);
      }
      if (s.phase === 'send') {
        s.p = Math.min(1, s.p + dt / num(T.sendSeconds, 5, 120, 30)); s.w -= dt;
        if (s.p < 1 && s.w <= 0 && s.list.filter((k) => !k.dead).length < 2) { s.w = 5; const a = Math.random() * 6.28; mon(s.sat.x + Math.sin(a) * 90, s.sat.z + Math.cos(a) * 90); }
        if (s.p >= 1 && s.list.every((k) => k.dead)) { s.phase = 'cut'; s.t0 = g.ms.t; this.cutStart(g, s); }
        return;
      }
      if (s.phase !== 'cut') return;
      const c = g.ms.t - s.t0;
      // A: the Pelicans come down out of the sky
      for (const pl of s.pels) if (!pl.gone) {
        if (c < 8) { const k = Math.min(1, c / 6), e = 1 - (1 - k) * (1 - k); pl.g.position.lerpVectors(pl.from, pl.to, e); }
        else { const u = c - 8; pl.g.position.y = pl.to.y + u * u * 8; pl.g.position.z = pl.to.z - u * u * 10; if (c > 13) pl.g.visible = false; } // lift off and fly away
        for (const e of ['engL', 'engR']) if (pl.g[e]) pl.g[e].rotation.x = c < 7 ? Math.PI / 2 * 0.9 : 0.2;
      }
      if (c > 5.5 && !s.board) { s.board = true; g.hud.alert(`${s.jack} GETS ON THE PELICAN`, 3, true); }
      if (c > 5.5 && c < 7) { const pl = s.pels[0]; s.jfig.position.lerp(pl.g.position.clone().setY(s.jfig.position.y), Math.min(1, dt * 1.5)); }
      if (c > 7) s.jfig.visible = false;
      if (c < 8) { g.debugCam.look.lerp(s.pels[0].g.position, Math.min(1, dt * 3)); }
      else if (c < 13) g.debugCam.look.lerp(s.pels[0].g.position, Math.min(1, dt * 5));
      // B: the Planet Ships fall out of the sky
      if (c > 13 && !s.fall) {
        s.fall = c; g.hud.alert('THE PLANET SHIPS ARE CRASHING!', 3, true); audio.play('thunder', null, 1);
        const B = g.city.places.base; s.fleet = [0, 1].map((i) => { const sh = g.makeSkyShip(B.x - 1400 + i * 2600, 1700, B.z - 4200 - i * 600).g; return { g: sh, from: sh.position.clone(), to: new THREE.Vector3(sh.position.x + 400, g.city.groundAt(sh.position.x, sh.position.z) + 40, sh.position.z + 600) }; });
        g.debugCam = { pos: new THREE.Vector3(B.x, s.sat.y + 120, B.z + 1600), look: new THREE.Vector3(B.x, 900, B.z - 4000) };
      }
      if (s.fall) {
        const k = Math.min(1, (c - s.fall) / 6), e = k * k;
        for (const f of s.fleet) { f.g.position.lerpVectors(f.from, f.to, e); f.g.rotation.x = e * 0.2; f.g.rotation.z = e * 0.15; if (k < 1) g.fx.explosion(f.g.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 700, 100, (Math.random() - 0.5) * 2400)), 5); }
        if (k >= 1 && !s.boom) { s.boom = c; g.shake(1.6, s.fleet[0].g.position); audio.play('explosion', null, 1); for (const f of s.fleet) for (let i = 0; i < 6; i++) g.fx.explosion(f.g.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 800, 40, (Math.random() - 0.5) * 2600)), 9); g.hud.alert('THE WHOLE FLEET CRASHED', 3, true); }
      }
      // C: the Pelican lands somewhere else, and the monsters are waiting
      if (s.boom && c > s.boom + 2.5 && !s.landed) {
        s.landed = c; const L = s.land, pl = s.pels[0]; pl.g.visible = true; pl.g.position.set(L.x, L.y + 4, L.z); pl.g.rotation.set(0, 0, 0); pl.gone = true; // nose to +z, the back ramp to -z
        g.debugCam = { pos: new THREE.Vector3(L.x + 34, L.y + 12, L.z - 70), look: new THREE.Vector3(L.x, L.y + 3, L.z - 28) };
        g.hud.alert('THE PELICAN LANDS', 3, true);
        const n = Math.round(num(T.survivors, 1, 8, 4)); s.people = [];
        for (let i = 0; i <= n; i++) { // the survivors walk out of the back ramp, Jack last
          const isJack = i === n, gr = new THREE.Group(), man = sleeper(isJack ? (PART3.soldierHelmet || '#3aff7a') : ['#ff5a3a', '#ffd23a', '#c07dff', '#7dd8ff', '#ff8ad8', '#ffffff', '#ff3a3a', '#3a8aff'][i % 8]); man.scale.setScalar(0.19); gr.add(man);
          const x = L.x + (i - n / 2) * 3.2, z = L.z - 28 - (i % 2) * 2; gr.position.set(x, g.city.groundAt(x, z), z); g.scene.add(gr); // out of the back ramp
          s.people.push({ g: gr, pos: gr.position, gone: false, takeDamage: () => {}, jack: isJack });
        }
      }
      if (s.landed && c > s.landed + 2.5 && !s.attack) {
        s.attack = c; g.hud.alert('SWORD MONSTERS!', 2, true); s.down = 0;
        const doom = (mo, who) => { // a red flash, they fall, they lie still
          if (who.gone || !who.g) return; who.gone = true; s.down++; mo.prey = null;
          g.fx.flash(who.pos.clone().setY(who.pos.y + 2), '#ff2a2a', 2500, 0.4); who.g.rotation.x = -1.5; who.g.position.y += 0.3;
          if (who.jack) { s.jackDown = g.ms.t - s.t0; g.hud.alert(`${s.jack} IS GONE`, 4, true); return; }
          const next = s.people.find((q) => !q.gone && !q.jack && !s.list.some((k) => k.prey === q)) || (s.people.filter((q) => !q.gone && !q.jack).length ? null : s.people.find((q) => q.jack));
          if (next) mo.prey = next;
        };
        const victims = s.people.filter((q) => !q.jack);
        for (let i = 0; i < Math.min(3, victims.length); i++) { const v = victims[i]; const k = mon(v.pos.x + (i - 1) * 14, v.pos.z - 30, v); k.takeDamage = () => {}; k.onCatch = doom; k.reach = 3; }
      }
      if (s.attack && !s.jackHunt && s.people.filter((q) => !q.gone && !q.jack).length === 0) { // only Jack is left
        s.jackHunt = true; const J = s.people.find((q) => q.jack); for (const k of s.list) if (!k.dead && k.onCatch) k.prey = J;
        g.debugCam = { pos: J.pos.clone().add(new THREE.Vector3(9, 4, -11)), look: J.pos.clone().add(new THREE.Vector3(0, 1.8, 0)) };
        g.nav.say('m205c', `${s.jack}: Cooper... I am sorry. I tried.`, 3, 0);
      }
      if (s.jackDown && c > s.jackDown + 1.5 && !s.dark) {
        s.dark = true; const f = document.createElement('div'); f.id = 'kbs-static'; f.style.cssText = 'position:fixed;inset:0;z-index:50;pointer-events:none;background:#000;transition:opacity 1.5s;opacity:0;display:flex;align-items:center;justify-content:center;font:700 34px system-ui;color:#fff;letter-spacing:4px'; f.textContent = `${s.jack} IS GONE`; document.body.append(f); setTimeout(() => { f.style.opacity = '1'; }, 30);
      }
    },
    cutStart(g, s) { // everything stops, and the movie starts
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const p = g.pilot, T = SATELLITE; p.takeDamage = () => {}; if (p.root) p.root.visible = false;
      s.jfig = new THREE.Group(); const jm = sleeper(PART3.soldierHelmet || '#3aff7a'); jm.scale.setScalar(0.19); s.jfig.add(jm); s.jfig.position.copy(p.pos); g.scene.add(s.jfig);
      p.pos.set(p.pos.x - 2000, 0, p.pos.z + 2000); p.pos.y = g.city.groundAt(p.pos.x, p.pos.z);
      const J = s.jfig.position, n = Math.round(Math.max(1, Math.min(6, +T.pelicans || 3)));
      s.pels = []; for (let i = 0; i < n; i++) { const pg = g.makeDropship(); const to = new THREE.Vector3(J.x + 30 + (i ? (i % 2 ? -1 : 1) * 50 * Math.ceil(i / 2) : 0), J.y + (i ? 30 : 5), J.z - 25 - i * 20); const from = to.clone().add(new THREE.Vector3(0, 700, -600)); pg.position.copy(from); pg.rotation.y = Math.atan2(J.x - to.x, J.z - to.z); s.pels.push({ g: pg, from, to }); }
      const B = g.city.places.base; s.land = new THREE.Vector3(B.x - 300, 0, B.z + 200);
      for (let r = 300, k = 0; k < 60; k++, r += 25) { // find dry sand with room behind the Pelican for everybody to stand
        const x = B.x + Math.sin(k * 2.4) * r, z = B.z + Math.cos(k * 2.4) * r;
        if ([0, -30, -60, -90].every((dz) => [-20, 0, 20].every((dx) => g.city.groundAt(x + dx, z + dz) > 2))) { s.land.set(x, 0, z); break; }
      }
      s.land.y = g.city.groundAt(s.land.x, s.land.z);
      g.debugCam = { pos: J.clone().add(new THREE.Vector3(30, 10, 45)), look: J.clone().add(new THREE.Vector3(0, 40, -60)) };
      g.hud.alert('MESSAGE RECEIVED!', 3, true); g.nav.say('m205d', 'FLEET: Jack, we hear you! Pelicans are on the way. Hold on!', 3, 0);
    },
    goal: (g, s) => (s.phase === 'find' ? 'Find the satellite' : s.phase === 'send' ? (s.p < 1 ? `Protect the satellite while the message sends (${Math.floor(s.p * 100)}%)` : 'Beat the last sword monsters') : '...'),
    done: (g, s) => !!s.dark && g.ms.t - s.t0 > s.jackDown + 5,
    win: 'Jack called the fleet, and the Pelicans came. But the Planet Ships crashed, and the sword monsters were waiting. Jack is gone... just like his brother Cooper.',
  },
  // Patrick: "A rift in time, and everybody who died returns from a life portal, and then they get revenge."
  {
    title: 'The Life Portal', part: 31, pandora: true, j186: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null, endTitle: 'REVENGE!',
    brief: 'Something is tearing open the sky over the crash site. A RIFT IN TIME. And out of it comes a glowing green portal...',
    start(g, s) {
      const B = g.city.places.base, L = LIFE_PORTAL; g.goOnFoot(); s.list = []; s.sent = 0; s.w = 0; s.c = 0; s.phase = 'cut'; s.out = 0;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const p = g.pilot; if (p.root) p.root.visible = false;
      s.at = new THREE.Vector3(p.pos.x, 0, p.pos.z - 30); s.at.y = g.city.groundAt(s.at.x, s.at.z);
      let col = '#7dffb0'; try { col = new THREE.Color(L.color).getStyle(); } catch (e) { /* keep */ }
      s.portal = new THREE.Group(); s.portal.position.copy(s.at).setY(s.at.y + 8); g.scene.add(s.portal);
      s.ring = new THREE.Mesh(new THREE.TorusGeometry(7, 0.8, 12, 40), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.5 })); s.portal.add(s.ring);
      s.disc = new THREE.Mesh(new THREE.CircleGeometry(6.4, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); s.portal.add(s.disc);
      s.portal.scale.setScalar(0.01);
      s.names = (Array.isArray(L.returners) && L.returners.length ? L.returners : ['COOPER', 'JACK']).map((n) => String(n).toUpperCase().slice(0, 20)).slice(0, 10);
      s.people = [];
      g.debugCam = { pos: new THREE.Vector3(s.at.x + 14, s.at.y + 6, s.at.z + 26), look: new THREE.Vector3(s.at.x, s.at.y + 8, s.at.z) };
      g.hud.alert('A RIFT IN TIME', 3, true); audio.play('thunder', null, 1);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), S = SWORD_MONSTERS, L = LIFE_PORTAL, p = g.pilot, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d));
      s.portal.rotation.z += dt * 0.6; s.disc.material.opacity = 0.45 + Math.sin(c * 4) * 0.15;
      if (s.phase === 'cut') {
        if (c < 3) { s.portal.scale.setScalar(Math.max(0.01, c / 3)); if (Math.random() < 0.5) g.fx.glow(s.portal.position, new THREE.Color('#ffffff'), 20, 0.3); }
        if (c > 2 && !s.lp) { s.lp = true; g.hud.alert('A LIFE PORTAL!', 3, true); }
        const want = Math.min(s.names.length, Math.floor((c - 3) / 1.4) + 1);
        while (c > 3 && s.out < want) { // the next one steps out, alive again
          const i = s.out++, name = s.names[i], isJack = name === String(PART3.soldier || 'JACK').toUpperCase();
          const gr = new THREE.Group(), man = sleeper(isJack ? (PART3.soldierHelmet || '#3aff7a') : ['#3a8aff', '#ff5a3a', '#ffd23a', '#c07dff', '#ff8ad8', '#ffffff'][i % 6]); man.scale.setScalar(0.19); gr.add(man);
          gr.position.copy(s.at); g.scene.add(gr); s.people.push({ g: gr, name, jack: isJack, slot: i, to: new THREE.Vector3(s.at.x + (i - (s.names.length - 1) / 2) * 3.5, 0, s.at.z + 9 + (i % 2) * 2) });
          g.fx.flash(s.at.clone().setY(s.at.y + 3), '#7dffb0', 2000, 0.4); audio.play('uiBig');
          g.hud.alert(`${name} IS BACK!`, 1.4, true);
        }
        for (const pe of s.people) { pe.g.position.lerp(pe.to.clone().setY(g.city.groundAt(pe.to.x, pe.to.z)), Math.min(1, dt * 2)); pe.g.rotation.y = 0; }
        if (s.out >= s.names.length && !s.endT) s.endT = c;
        if (s.endT && c > s.endT + 2.5) { // now: REVENGE
          s.phase = 'fight'; g.debugCam = null; g.input.enabled = true; if (p.root) p.root.visible = true;
          const J = s.people.find((q) => q.jack); if (J) { p.pos.copy(J.g.position); g.scene.remove(J.g); s.people = s.people.filter((q) => q !== J); }
          g.hud.alert('NOW... REVENGE!', 3, true);
          g.nav.say('m206a', 'COOPER: Hey, little brother. Miss me? ...Let us go get those sword monsters. ALL of them.', 3, 0);
        }
        return;
      }
      // REVENGE: the whole team is back, and the sword monsters come running
      const n = Math.round(num(L.revenge, 1, 40, 12));
      for (const pe of s.people) { // your friends follow you and shoot too
        const tx = p.pos.x + Math.sin(pe.slot * 1.3) * 6, tz = p.pos.z + Math.cos(pe.slot * 1.3) * 6, d = Math.hypot(tx - pe.g.position.x, tz - pe.g.position.z);
        if (d > 1) { const sp = Math.min(d, 15 * dt * (d > 20 ? 2 : 1)); pe.g.position.x += (tx - pe.g.position.x) / d * sp; pe.g.position.z += (tz - pe.g.position.z) / d * sp; }
        pe.g.position.y = g.city.groundAt(pe.g.position.x, pe.g.position.z);
        pe.cd = (pe.cd || Math.random()) - dt;
        const k = s.list.find((m) => !m.dead && m.pos.distanceTo(pe.g.position) < 60);
        if (k && pe.cd <= 0) { pe.cd = 0.6; const from = pe.g.position.clone().setY(pe.g.position.y + 2), dir = k.hitCache[0].p.clone().sub(from).normalize(); g.projectiles.fire({ pos: from, dir, speed: 900, damage: 0.4, owner: 'pilot', kind: 'tracer', color: '#7dffb0', size: 2.5, radius: 0.8, smash: 0.6, life: 2.5 }); }
      }
      s.w -= dt;
      if (s.sent < n && s.w <= 0 && s.list.filter((k) => !k.dead).length < 4) {
        s.w = 2; s.sent++; const a = Math.random() * 6.28, at = safeSpot(g, p.pos.x + Math.sin(a) * 70, p.pos.z + Math.cos(a) * 70);
        const k = new SwordMonster(g, { x: at.x, z: at.z, hp: num(S.health, 1, 500, 12), speed: num(S.speed, 4, 60, 16), damage: num(S.damage, 1, 100, 12), size: num(S.size, 0.05, 3, 0.14), body: S.bodyColor || '#3a4a2a', bone: S.hornColor || '#d8c8a0', eye: S.eyeColor || '#ffd23a', name: String(S.name || 'SWORD MONSTER').slice(0, 30) });
        g.kaijus.push(k); s.list.push(k);
      }
    },
    goal: (g, s) => (s.phase === 'cut' ? '...' : `Revenge! Beat the sword monsters (${s.list.filter((k) => k.dead).length}/${Math.round(Math.max(1, Math.min(40, +LIFE_PORTAL.revenge || 12)))})`),
    done: (g, s) => s.phase === 'fight' && s.sent >= Math.round(Math.max(1, Math.min(40, +LIFE_PORTAL.revenge || 12))) && s.list.every((k) => k.dead),
    win: 'A rift in time opened a life portal, and everybody came back. Cooper, Jack, and all the others. Together they got their revenge on the sword monsters!',
  },
  // Patrick, 2026-12-07: "Nobody really came back through the Life Portal. They were alive all along. Cooper was stuck
  // in the Kaiju Mech's belly, and Henry had a parachute." A cut scene: a FLASHBACK.
  {
    title: 'Alive All Along', part: 31, pandora: true, j186: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null, endTitle: 'ALIVE ALL ALONG',
    brief: 'Wait. Did the Life Portal REALLY bring everybody back? Let us go back in time and see what really happened...',
    start(g, s) {
      const K = KAIJU_MECH, A = ALIVE; g.goOnFoot(); s.c = 0; s.step = 0;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const p = g.pilot; if (p.root) p.root.visible = false;
      const at = safeSpot(g, p.pos.x, p.pos.z - 140);
      const km = new OutcastMech(g, { x: at.x, z: at.z, hp: 1, fall: false, frame: 'titan', size: Math.max(1.1, Math.min(4, +K.size || 1.8)), boss: true, color: K.color || '#2f5a2a', glow: K.eyeColor || '#ff3a1a', name: String(K.name || 'KAIJU MECH').slice(0, 30) });
      kaijuHead(km, K); km.update = () => {}; km.takeDamage = () => {}; km.yaw = 0; km.place(); s.km = km; km.jaw.rotation.x = 0.4;
      s.belly = km.hitCache[0].p.clone().add(new THREE.Vector3(0, -6 * km.sc, 11 * km.sc)); // the front of its belly
      s.door = new THREE.Mesh(new THREE.BoxGeometry(9 * km.sc, 9 * km.sc, 1.5), new THREE.MeshStandardMaterial({ color: '#3a4a2a', emissive: '#ffb03a', emissiveIntensity: 0.2 }));
      s.door.position.copy(s.belly); g.scene.add(s.door);
      s.coop = sleeper('#3a8aff'); s.coop.scale.setScalar(0.6); s.coop.visible = false; g.scene.add(s.coop);
      const ls = safeSpot(g, at.x + 45, at.z + 70); s.land = new THREE.Vector3(ls.x, 0, ls.z); s.land.y = g.city.groundAt(s.land.x, s.land.z);
      s.henry = new THREE.Group(); const man = sleeper(A.henryHelmet || '#ffd23a'); man.scale.setScalar(0.6); s.henry.add(man);
      let cc = '#ff8a2a'; try { cc = new THREE.Color(A.chuteColor).getStyle(); } catch (e) { /* keep */ }
      s.chute = new THREE.Group(); s.chute.position.y = 18; s.henry.add(s.chute);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(8, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: cc, side: THREE.DoubleSide })); dome.scale.y = 0.55; s.chute.add(dome);
      for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { const line = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 13), new THREE.MeshBasicMaterial({ color: '#ffffff' })); line.position.set(x * 0.5, -6, z * 0.5); line.rotation.set(z * 0.035, 0, -x * 0.035); s.chute.add(line); }
      s.henry.position.set(s.land.x - 30, s.land.y + 160, s.land.z - 20); s.henry.visible = false; g.scene.add(s.henry);
      g.debugCam = { pos: s.belly.clone().add(new THREE.Vector3(20, -20, 75)), look: s.belly.clone() };
      g.hud.alert('FLASHBACK...', 3, true);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), A = ALIVE, fall = Math.max(3, Math.min(15, +A.fallSeconds || 7)), name = String(A.henry || 'HENRY').toUpperCase().slice(0, 20);
      if (s.step === 0) { // the belly glows and a door bursts open
        s.door.material.emissiveIntensity = Math.min(2.5, c * 0.6);
        if (Math.random() < 0.3) g.fx.glow(s.belly, new THREE.Color('#ffb03a'), 14, 0.3);
        if (c > 2.5) g.hud.alert("THE KAIJU MECH'S BELLY...", 0.2);
        if (c > 4.5) { s.step = 1; s.t1 = c; g.fx.explosion(s.belly.clone(), 0.5); audio.play('explosion', null, 0.6); s.coop.visible = true; s.coop.position.copy(s.belly); s.coop.rotation.y = 0; }
        return;
      }
      if (s.step === 1) { // the door flies off and Cooper climbs out and jumps down
        const k = c - s.t1;
        s.door.position.z += dt * 30; s.door.position.y = Math.max(g.city.groundAt(s.door.position.x, s.door.position.z), s.door.position.y - dt * 40); s.door.rotation.x += dt * 3;
        const gy = g.city.groundAt(s.belly.x, s.belly.z + 18);
        if (k < 1.5) s.coop.position.set(s.belly.x, s.belly.y, s.belly.z + k * 3);
        else s.coop.position.set(s.belly.x, Math.max(gy, s.belly.y - (k - 1.5) * (k - 1.5) * 30), s.belly.z + 4.5 + Math.min(1, (k - 1.5)) * 13);
        if (k > 1.5 && !s.said1) { s.said1 = true; g.hud.alert("COOPER WAS IN THE KAIJU MECH'S BELLY!", 4, true); g.nav.say('m207a', 'COOPER: Phew! It is dark and smelly in there. I was alive the WHOLE time!', 3, 0); }
        g.debugCam = k < 1.5 ? { pos: s.belly.clone().add(new THREE.Vector3(20, -20, 75)), look: s.coop.position.clone() } : { pos: s.coop.position.clone().add(new THREE.Vector3(14, 9, 34)), look: s.coop.position.clone().setY(s.coop.position.y + 6) };
        if (k > 6) { s.step = 2; s.t2 = c; s.henry.visible = true; g.hud.alert(`AND ${name}...`, 2.5, true); }
        return;
      }
      if (s.step === 2) { // Henry floats down under his parachute
        const k = Math.min(1, (c - s.t2) / fall), h = s.henry;
        h.position.x = s.land.x - 30 * (1 - k) + Math.sin(c * 1.3) * 3 * (1 - k); h.position.z = s.land.z - 20 * (1 - k);
        h.position.y = s.land.y + 160 * (1 - k); h.rotation.z = Math.sin(c * 1.8) * 0.12 * (1 - k);
        g.debugCam = { pos: new THREE.Vector3(s.land.x + 25, s.land.y + 10, s.land.z + 50), look: h.position.clone().setY(h.position.y + 10) };
        if (k > 0.3 && !s.said2) { s.said2 = true; g.hud.alert(`${name} HAD A PARACHUTE!`, 4, true); g.nav.say('m207b', `${name}: Whee! Good thing I packed my parachute before the Planet Ship crashed!`, 3, 0); }
        if (k >= 1) { s.step = 3; s.t3 = c; g.fx.dust(s.land, 1, 1); }
        return;
      }
      // they meet, and the parachute folds up
      const k = c - s.t3;
      s.chute.scale.setScalar(Math.max(0.01, 1 - k)); s.chute.position.y = 18 - Math.min(1, k) * 14;
      const meet = s.land.clone().add(new THREE.Vector3(-8, 0, 0));
      s.coop.position.lerp(meet.setY(g.city.groundAt(meet.x, meet.z)), Math.min(1, dt * 1.5));
      g.debugCam = { pos: new THREE.Vector3(s.land.x + 10, s.land.y + 9, s.land.z + 34), look: s.land.clone().add(new THREE.Vector3(-4, 6, 0)) };
      if (k > 1.5 && !s.said3) { s.said3 = true; g.hud.alert('THEY WERE ALIVE ALL ALONG!', 5, true); audio.play('uiBig'); }
      if (k > 6) s.fin = true;
    },
    goal: () => '...',
    done: (g, s) => !!s.fin,
    win: 'Nobody really came back through the Life Portal. They were alive all along! Cooper was stuck in the Kaiju Mech\'s belly, and Henry floated down on his parachute.',
  },
  // Patrick, 2026-12-07: "Two new people, Roses and Commander Condor, on Team Manila. Now the war. The tripods are evil
  // again, and Starzilla is acting weird, because he found out the humans killed his kaiju friend, Cuti."
  {
    ...P3({}), title: 'The Enemy War', part: 32, endTitle: 'THE WAR HAS STARTED',
    brief: 'Back on Earth, Team Manila has two new people: ROSES, a pilot, and COMMANDER CONDOR, the boss. And the tripods are EVIL again. This means war!',
    start(g, s) {
      const W = WAR, m = g.mech.pos; s.t = 0; s.w = 3; s.sent = 0; s.foes = []; s.phase = 'tripods';
      let rc = '#ff5a8a'; try { rc = '#' + new THREE.Color(W.rosesColor).getHexString(); } catch (e) { /* keep */ }
      const at = safeSpot(g, m.x + 60, m.z - 40);
      const r = new OutcastMech(g, { x: at.x, z: at.z, hp: 1, fall: true, frame: 'ranger', size: 0.85, color: '#e8e0e8', glow: rc, name: String(W.roses || 'ROSES').slice(0, 20) });
      r.friendly = true; r.takeDamage = () => {}; s.roses = r;
      r.target = () => { let best = null, bd = 600; for (const k of g.kaijus) { if (k.dead || k.friendly || k.emerging) continue; const d = k.pos.distanceTo(r.pos); if (d < bd) { bd = d; best = k; } } return best || { pos: g.mech.pos.clone().add(new THREE.Vector3(60, 0, 40)), follow: true }; };
      r.fire = (T) => { if (T.follow || !T.hitCache) return; const from = r.hitCache[1].p, to = T.hitCache[0].p; for (let i = 0; i <= 12; i++) g.fx.glow(from.clone().lerp(to, i / 12), new THREE.Color(rc), 12, 0.12); T.takeDamage(30, to.clone()); audio.play('laser', r.pos, 0.5); };
      g.hud.alert('TEAM MANILA: TWO NEW PEOPLE!', 4, true);
      g.nav.say('m208a', `${String(W.commander || 'COMMANDER CONDOR').toUpperCase()}: This is your commander. The tripods are evil again. ${String(W.roses || 'ROSES').toUpperCase()} will fight right next to you. Good luck, pilot!`, 3, 0);
    },
    tick(g, s, dt) {
      const W = WAR, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d)), n = Math.round(num(W.tripods, 1, 20, 6)), once = Math.round(num(W.atOnce, 1, 5, 2));
      s.t += dt; s.w -= dt; s.roses.update(dt);
      const CC = String(W.commander || 'COMMANDER CONDOR').toUpperCase();
      if (s.phase === 'tripods') {
        if (s.sent < n && s.w <= 0 && s.foes.filter((k) => !k.dead).length < once) {
          s.w = 6; s.sent++; const B = g.city.bound - 200, a = g.view.yaw + (Math.random() - 0.5) * 1.6, d = 420 + Math.random() * 160;
          s.foes.push(g.spawnAwake(s.sent % 3 === 0 ? 'gatling' : 'attacker', Math.max(-B, Math.min(B, g.mech.pos.x + Math.sin(a) * d)), Math.max(g.city.waterEdge + 150, Math.min(B, g.mech.pos.z + Math.cos(a) * d))));
          g.hud.alert('EVIL TRIPOD COMING!', 2);
        }
        if (s.sent >= n && s.foes.every((k) => k.dead)) {
          s.phase = 'zilla'; s.t0 = s.t; const z = g.spawnStarzilla(false); s.z = z;
          if (W.angryColor) { // only when Patrick picks an angry colour; empty means Starzilla looks normal
            let red = '#ff2a2a'; try { red = '#' + new THREE.Color(W.angryColor).getHexString(); } catch (e) { /* keep */ }
            z.root.traverse((o) => { const mt = o.material; if (mt && mt.emissive && mt.emissiveIntensity >= 1.2) { mt.color.set(red); mt.emissive.set(red); } });
            z.breath = red;
          }
          // his spikes: each one gets its own material so they can light up one by one
          s.spikes = []; z.root.traverse((o) => { if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity >= 1.2) { o.material = o.material.clone(); s.spikes.push(o); } });
          s.spikes.sort((p1, p2) => p1.getWorldPosition(new THREE.Vector3()).y - p2.getWorldPosition(new THREE.Vector3()).y); // from the bottom up
          for (const sp of s.spikes) sp.material.emissiveIntensity = 0.15; // dark at first: he looks normal
          s.lit = 0; s.st = 0; s.rad = 0;
          g.hud.alert('STARZILLA IS ACTING WEIRD...', 5, true);
          g.nav.say('m208b', `${CC}: Uh oh. Starzilla found out that humans killed his kaiju friend, ${String(W.friend || 'CUTI').toUpperCase()}. Now he is ANGRY at all of us. Stop him, but do not finish him off. He is sad!`, 3, 0);
        }
        return;
      }
      const z = s.z;
      if (s.rad > 0 && g.mech && !g.mech.dead) { s.rad -= dt; if (Math.random() < 0.4) g.fx.glow(g.mech.pos.clone().setY(g.mech.pos.y + 30 + Math.random() * 30), new THREE.Color(W.stardustColor || '#3aa8ff'), 8, 0.3); s.radT = (s.radT || 0) + dt; if (s.radT >= 0.5) { s.radT = 0; g.mech.takeDamage(2, null); } } // radiation: a little hurt every half second
      if (s.over) return;
      if (!z.dead && s.spikes && s.spikes.length) { // his spikes light up one by one... then the STARDUST BEAM
        s.st += dt; let blue = '#3aa8ff'; try { blue = '#' + new THREE.Color(W.stardustColor).getHexString(); } catch (e) { /* keep */ }
        if (s.lit < s.spikes.length && s.st >= num(W.spikeSeconds, 0.05, 3, 0.2) && !s.cool) { s.st = 0; const sp = s.spikes[s.lit++]; sp.material.color.set(blue); sp.material.emissive.set(blue); sp.material.emissiveIntensity = 4; g.fx.glow(sp.getWorldPosition(new THREE.Vector3()), new THREE.Color(blue), 10, 0.3); if (s.lit === 1) g.hud.alert('HIS SPIKES ARE LIGHTING UP!', 2.5, true); }
        if (s.lit >= s.spikes.length && !s.cool) { // FIRE
          s.cool = 4; const from = z.model.j.head.getWorldPosition(new THREE.Vector3()), to = g.mech.pos.clone().setY(g.mech.pos.y + 35 * (g.mech.scale || 1));
          for (let i = 0; i <= 30; i++) g.fx.glow(from.clone().lerp(to, i / 30), new THREE.Color(blue), 20, 0.6);
          g.fx.flash(to, blue, 20000, 0.6); audio.play('laser', null, 1.2); g.shake(1, to);
          if (g.mech && !g.mech.dead) g.mech.takeDamage(num(W.beamDamage, 0, 500, 50), z.pos.clone());
          s.rad = num(W.radiation, 0, 10, 4); g.hud.alert('RADIOACTIVE BLUE STARDUST!', 3, true);
          if (!s.toldBeam) { s.toldBeam = true; g.nav.say('m208d', `${CC}: Whoa! A beam made of BLUE STARDUST, and it is radioactive! When his spikes light up, MOVE!`, 3, 0); }
        }
        if (s.cool) { s.cool -= dt; if (s.cool <= 0) { s.cool = 0; s.lit = 0; s.st = 0; for (const sp of s.spikes) sp.material.emissiveIntensity = 0.15; } }
      }
      if (z.dead || s.t - s.t0 >= 70 || z.hp <= z.maxHp * num(W.runAt, 0.1, 0.9, 0.5)) { if (!z.dead) g.flyAway(z, 'STARZILLA RAN OFF, STILL ANGRY...'); s.over = true; g.nav.say('m208c', `${CC}: He ran away. This war is just getting started. Good work, pilot. You too, ${String(W.roses || 'ROSES').toUpperCase()}.`, 3, 0); }
    },
    goal: (g, s) => (s.phase === 'tripods' ? `Beat the evil tripods (${s.foes.filter((k) => k.dead).length}/${Math.round(Math.max(1, Math.min(20, +WAR.tripods || 6)))})` : s.over ? 'Beat what is left' : 'Starzilla is ANGRY! Hurt him until he runs away'),
    done: (g, s) => !!s.over && noneComing(g),
    win: 'The evil tripods are down, and angry Starzilla ran away. Roses and Commander Condor are on your team now. THE ENEMY WAR HAS STARTED!',
  },
  // Patrick, 2026-12-07: "The tripods don't want to, but they are being forced. Scouts: a new tripod. They shoot fire
  // and scout with no light."
  {
    ...P3({}), title: 'Scouts in the Dark', part: 32,
    brief: 'COMMANDER CONDOR: Pilot, something is sneaking around the city. A new kind of tripod, a SCOUT. No searchlight, so you will not see it coming. And it shoots FIRE.',
    start(g, s) { s.t = 0; s.w = 3; s.sent = 0; s.foes = []; },
    tick(g, s, dt) {
      const S = SCOUT_TRIPODS, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d)), n = Math.round(num(S.howMany, 1, 12, 4));
      s.t += dt; s.w -= dt;
      if (s.sent < n && s.w <= 0 && s.foes.filter((k) => !k.dead).length < Math.round(num(S.atOnce, 1, 4, 2))) {
        s.w = 7; s.sent++; const B = g.city.bound - 200, a = g.view.yaw + Math.PI + (Math.random() - 0.5) * 2, d = 300 + Math.random() * 120; // they sneak up from BEHIND
        const t = g.spawnAwake('flame', Math.max(-B, Math.min(B, g.mech.pos.x + Math.sin(a) * d)), Math.max(g.city.waterEdge + 150, Math.min(B, g.mech.pos.z + Math.cos(a) * d)));
        t.model.beam.visible = false; t.model.spot.visible = false; // NO LIGHT: that is what makes it a scout
        t.name = `${String(S.name || 'Scout').slice(0, 20)} ${t.name.split(' ').pop()}`;
        let cc = '#c07dff'; try { cc = '#' + new THREE.Color(S.collarColor).getHexString(); } catch (e) { /* keep */ }
        const collar = new THREE.Mesh(new THREE.TorusGeometry(13, 1.4, 8, 32), new THREE.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 2 })); collar.rotation.x = Math.PI / 2; t.model.hull.add(collar);
        s.foes.push(t);
        if (s.sent === 1) g.nav.say('m209a', 'COMMANDER CONDOR: There! Behind you! See that glowing purple ring on it? Something is FORCING the tripods to fight. They do not want to!', 3, 0);
      }
      if (!s.done1 && s.sent >= n && s.foes.every((k) => k.dead)) { s.done1 = true; g.nav.say('m209b', 'COMMANDER CONDOR: The rings came from the KAIJU. They are forcing the tripods to guard something. Something big. An... UNKHON EGG?!', 3, 0); }
    },
    goal: (g, s) => `Find and stop the scout tripods (${s.foes.filter((k) => k.dead).length}/${Math.round(Math.max(1, Math.min(12, +SCOUT_TRIPODS.howMany || 4)))}). Look behind you!`,
    done: (g, s) => !!s.done1 && noneComing(g),
    win: 'The scout tripods are down. They did not want to fight. The kaiju forced them with glowing rings. And the kaiju are making an UNKHON EGG!',
  },
  // Patrick, 2026-12-07: "The kaiju are trying to make an Unkhon egg. Skull Stalkers now have sharp tails, so if a human
  // gets too close too fast, they get knocked out." So: sneak. WALK slowly past them (do not hold Shift).
  {
    ...P3({}), title: 'The Unkhon Egg', part: 32, endTitle: 'NO MORE UNKHON EGG',
    brief: 'The kaiju are making an UNKHON EGG! Beat the kaiju guarding it. Then climb out and put a bomb on it. But watch out for the Skull Stalkers with SHARP TAILS.',
    start(g, s) {
      const E = UNKHON_EGG, m = g.mech.pos, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d));
      s.t = 0; s.phase = 'guards'; s.guards = []; s.stalkers = []; s.bomb = 0;
      const f = new THREE.Vector3(Math.sin(g.view.yaw), 0, Math.cos(g.view.yaw)), at = safeSpot(g, m.x + f.x * 260, m.z + f.z * 260);
      s.at = new THREE.Vector3(at.x, g.city.groundAt(at.x, at.z), at.z);
      let ec = '#5a1a7a'; try { ec = '#' + new THREE.Color(E.eggColor).getHexString(); } catch (e) { /* keep */ }
      s.egg = new THREE.Mesh(new THREE.SphereGeometry(18, 24, 18), new THREE.MeshStandardMaterial({ color: ec, emissive: '#ff3aff', emissiveIntensity: 0.3, roughness: 0.4 }));
      s.egg.scale.set(1, 1.4, 1); s.egg.position.copy(s.at).setY(s.at.y + 23); g.scene.add(s.egg);
      s.beacon = g.addBeacon(s.at.x, s.at.z, '#ff3aff');
      for (let i = 0; i < Math.round(num(E.guards, 1, 6, 3)); i++) { const a = i * 2.1, k = new Kaiju(g, { cat: 3, x: s.at.x + Math.sin(a) * 90, z: s.at.z + Math.cos(a) * 90, from: 'ground' }); g.kaijus.push(k); s.guards.push(k); }
      g.hud.alert('AN UNKHON EGG!', 4, true);
      g.nav.say('m210a', 'COMMANDER CONDOR: There it is, the Unkhon egg. If it hatches, we get a NEW Unkhon! Beat the kaiju guarding it first.', 3, 0);
    },
    tick(g, s, dt) {
      const E = UNKHON_EGG, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d)), p = g.pilot, onFoot = p && !p.dead && !(g.mech && g.mech.piloted);
      s.t += dt; s.egg.material.emissiveIntensity = 0.3 + Math.sin(s.t * 2) * 0.25; // the egg pulses, something is inside
      if (s.phase === 'guards') {
        if (s.guards.every((k) => k.dead)) {
          s.phase = 'sneak';
          for (let i = 0; i < Math.round(num(E.stalkers, 1, 8, 4)); i++) {
            const a = i / Math.round(num(E.stalkers, 1, 8, 4)) * Math.PI * 2 + 0.4, x = s.at.x + Math.sin(a) * 46, z = s.at.z + Math.cos(a) * 46;
            const k = new SkullStalker(g, { x, z, hp: 700, size: 1, speed: 1, body: SKULL_STALKERS.bodyColor || '#4a2a7a', bone: SKULL_STALKERS.boneColor || '#e8e2d0', eye: SKULL_STALKERS.eyeColor || '#3affff', name: String(SKULL_STALKERS.name || 'SKULL STALKER').slice(0, 30) });
            k.yaw = a; k.takeDamage = () => {}; k.cd = 0; // their bone armor is too thick for lasers
            k.update = (d2) => { // a GUARD: it stands still, swings its sharp tail, and whips anybody who comes TOO CLOSE TOO FAST
              if (k.dead) { k.updateDead(d2); return; }
              k.t += d2; k.cd -= d2; k.vel.set(0, 0, 0); k.animate(d2); k.place();
              const P = g.pilot; if (!P || P.dead || (g.mech && g.mech.piloted)) return;
              const dd = Math.hypot(P.pos.x - k.pos.x, P.pos.z - k.pos.z), speed = Math.hypot(P.vel.x, P.vel.z);
              if (dd < num(E.tailReach, 5, 60, 22) && speed > num(E.tooFast, 5, 30, 15) && k.cd <= 0) {
                k.cd = 2; k.yaw = Math.atan2(P.pos.x - k.pos.x, P.pos.z - k.pos.z) + Math.PI; // it spins round and whips its tail
                g.fx.ring(P.pos.clone().setY(P.pos.y + 2), 1, 10, 0.3, '#ffffff', 0.9); audio.play('stomp', P.pos, 0.8);
                P.vel.x = (P.pos.x - k.pos.x) / Math.max(1, dd) * 30; P.vel.z = (P.pos.z - k.pos.z) / Math.max(1, dd) * 30; P.vel.y = 10; P.onGround = false;
                P.takeDamage(num(E.knockout, 5, 100, 45));
                g.hud.alert('TOO CLOSE, TOO FAST! TAIL WHIP!', 2.5, true);
                if (!s.told) { s.told = true; g.nav.say('m210c', 'COMMANDER CONDOR: Ouch! WALK, do not run. Let go of Shift. They only whip you if you come in too fast!', 3, 0); }
              }
            };
            g.kaijus.push(k); s.stalkers.push(k);
          }
          g.hud.alert('SHARP TAILS!', 4, true);
          g.nav.say('m210b', 'COMMANDER CONDOR: Your lasers bounce off the egg. Press F to climb out and carry the bomb in. Skull Stalkers with SHARP TAILS are guarding it. Do NOT run near them. Walk... slowly...', 3, 0);
        }
        return;
      }
      const d = p ? Math.hypot(p.pos.x - s.at.x, p.pos.z - s.at.z) : 999;
      if (s.phase === 'sneak') {
        if (onFoot && d < 24) {
          s.bomb += dt; if (Math.random() < 0.3) g.fx.glow(p.pos.clone().setY(p.pos.y + 3), new THREE.Color('#ff3a3a'), 4, 0.2);
          if (s.bomb >= num(E.bombSeconds, 1, 10, 3)) { s.phase = 'run'; s.fuse = 10; g.hud.alert('BOMB PLANTED! RUN!', 3, true); g.nav.say('m210d', 'COMMANDER CONDOR: Bomb is on! Now you can RUN. Get away from the egg!', 3, 0); for (const k of s.stalkers) k.cd = 99; }
        } else s.bomb = Math.max(0, s.bomb - dt);
        return;
      }
      if (s.phase === 'run') {
        s.fuse -= dt; if (Math.random() < 0.5) g.fx.glow(s.egg.position, new THREE.Color('#ff3a3a'), 8, 0.2);
        if (s.fuse <= 0) {
          s.phase = 'boom'; g.fx.explosion(s.egg.position.clone(), 3); g.fx.flash(s.egg.position.clone(), '#ff3aff', 40000, 1); g.fx.ring(s.at.clone().setY(s.at.y + 2), 10, 200, 1.2, '#ff3aff', 0.9); g.shake(2, s.at); audio.play('explosion', null, 1.5);
          g.scene.remove(s.egg); g.scene.remove(s.beacon);
          for (const k of s.stalkers) { k.dead = true; k.removeMe = true; k.root.visible = false; }
          if (onFoot && d < 40) p.takeDamage(30);
          g.hud.alert('THE UNKHON EGG IS GONE!', 5, true);
        }
      }
    },
    goal: (g, s) => (s.phase === 'guards' ? `Beat the kaiju guarding the egg (${s.guards.filter((k) => k.dead).length}/${s.guards.length})` : s.phase === 'sneak' ? (s.bomb > 0 ? `Planting the bomb... ${Math.floor(s.bomb / Math.max(1, Math.min(10, +UNKHON_EGG.bombSeconds || 3)) * 100)}%` : 'Press F to climb out. WALK (no Shift) to the egg') : s.phase === 'run' ? `RUN! (${Math.max(0, Math.ceil(s.fuse))})` : 'The egg is gone!'),
    done: (g, s) => s.phase === 'boom',
    win: 'BOOM! The Unkhon egg is gone, and the sharp-tail Skull Stalkers with it. No new Unkhon. But the kaiju are still out there... What happens next? Patrick decides!',
  },
  // Patrick, 2026-12-07: "Commander Condor gets killed, then uses the Infinity to respawn as a ghost." "The Infinity is a
  // zero point that defends life." A cut scene. (Gentle: a flash, he falls, he lies still.)
  {
    ...P3({}), title: 'The Infinity', part: 32, scouts: 0, reality: null, endTitle: 'GHOST CONDOR',
    brief: 'All the pilots of Team Manila meet up inside a building. Commander Condor has a plan to win the war. Listen up... and get ready to fight.',
    start(g, s) {
      const m = g.mech, f = new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw)), sd = new THREE.Vector3(f.z, 0, -f.x); s.c = 0; s.step = 0;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const cp = m.pos.clone().addScaledVector(f, 60).addScaledVector(sd, 25); cp.y = g.city.groundAt(cp.x, cp.z); s.cp = cp; s.f = f; s.sd = sd;
      s.condor = sleeper('#ff3a3a'); s.condor.scale.setScalar(1.2); s.condor.position.copy(cp); s.condor.rotation.y = Math.atan2(-f.x, -f.z); g.scene.add(s.condor);
      s.pilots = [];
      ['#3a8aff', '#ff8ad8', '#ffd23a', '#7dffb0', '#c07dff'].forEach((hc, i) => { // the pilots listen in a half circle (Roses has the pink helmet)
        const a = (i - 2) * 0.45, man = sleeper(hc); man.scale.setScalar(1.1);
        man.position.copy(cp).addScaledVector(f, -Math.cos(a) * 26).addScaledVector(sd, Math.sin(a) * 26); man.position.y = g.city.groundAt(man.position.x, man.position.z);
        man.rotation.y = Math.atan2(cp.x - man.position.x, cp.z - man.position.z); g.scene.add(man); s.pilots.push(man);
      });
      // Patrick: "in a building the plan is". The briefing room: walls, a floor, a table and a glowing map screen (no roof, so the camera can look in)
      s.room = new THREE.Group(); s.room.position.copy(cp).addScaledVector(f, -14); s.room.rotation.y = Math.atan2(f.x, f.z); g.scene.add(s.room);
      const wallM = new THREE.MeshStandardMaterial({ color: '#5a6470', roughness: 0.8 }), floorM = new THREE.MeshStandardMaterial({ color: '#2a3038' });
      const box = (w, h, d, x, y, z, mt) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); b.position.set(x, y, z); s.room.add(b); return b; };
      box(80, 1, 70, 0, 0.5, 0, floorM);
      box(80, 24, 2, 0, 12, -35, wallM); box(2, 24, 70, -40, 12, 0, wallM); s.sideWall = box(2, 24, 70, 40, 12, 0, wallM);
      box(82, 1.5, 72, 0, 24.7, 0, wallM); // a ROOF: now it is a real building
      for (const lz of [-20, 0, 20]) { const lamp = box(10, 0.6, 3, 0, 23.6, lz, new THREE.MeshBasicMaterial({ color: '#fff6d8' })); lamp.userData.lamp = true; }
      { const L = new THREE.PointLight('#fff2d0', 3, 140, 1.2); L.position.set(0, 20, 0); s.room.add(L); }
      s.wall = [box(36, 24, 2, -22, 12, 35, wallM), box(36, 24, 2, 22, 12, 35, wallM), box(8, 24, 2, 0, 12, 35, wallM)]; // the front wall (the stalkers come through here)
      box(30, 5, 12, 0, 2.5, 4, new THREE.MeshStandardMaterial({ color: '#6a4a2a' })); // the table
      box(26, 14, 1, 0, 14, 30, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#3aa8ff', emissiveIntensity: 0.8 })); // the plan on a big screen behind Condor
      g.debugCam = { pos: cp.clone().addScaledVector(f, -44).addScaledVector(sd, 14).setY(cp.y + 14), look: cp.clone().setY(cp.y + 10) }; // INSIDE the building
      g.hud.alert('COMMANDER CONDOR IS TELLING THE PLAN', 4, true);
      g.nav.say('m211a', 'COMMANDER CONDOR: Listen up, pilots. Here is the plan to win this war. First, we...', 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), I = INFINITY, S = SKULL_STALKERS;
      if (s.st) for (const k of s.st) k.update(dt); // actors: the mission moves them
      if (s.step === 0) {
        if (c > 4 && !s.st) { // Skull Stalkers burst in!
          s.st = [1, -1].map((side) => {
            const at = s.cp.clone().addScaledVector(s.f, 140).addScaledVector(s.sd, side * 70);
            const k = new SkullStalker(g, { x: at.x, z: at.z, hp: 700, size: 1, speed: 45, body: S.bodyColor || '#4a2a7a', bone: S.boneColor || '#e8e2d0', eye: S.eyeColor || '#3affff', name: String(S.name || 'SKULL STALKER').slice(0, 30) });
            k.update = (d2) => { // it runs straight at Condor (then at the pilots)
              if (k.dead) { k.updateDead(d2); return; }
              k.t += d2;
              if (s.hunt) { const tx = s.hunt.x - k.pos.x, tz = s.hunt.z - k.pos.z; k.yaw = Math.atan2(tx, tz); const sp2 = Math.hypot(tx, tz) > 10 ? 12 : 0; k.vel.set(Math.sin(k.yaw) * sp2, 0, Math.cos(k.yaw) * sp2); k.pos.addScaledVector(k.vel, d2); k.pos.y = g.city.groundAt(k.pos.x, k.pos.z); k.animate(d2); k.place(); return; } const dx = s.cp.x - k.pos.x, dz = s.cp.z - k.pos.z, d = Math.hypot(dx, dz);
              if (!s.eaten || k.leave) { const tx = k.leave ? -dx : dx, tz = k.leave ? -dz : dz; k.yaw = Math.atan2(tx, tz); k.vel.set(Math.sin(k.yaw) * k.speed, 0, Math.cos(k.yaw) * k.speed); if (!k.leave && d < 14) k.vel.set(0, 0, 0); }
              k.pos.addScaledVector(k.vel, d2); k.pos.y = g.city.groundAt(k.pos.x, k.pos.z); k.animate(d2); k.place();
            };
            g.scene.add(k.root); return k;
          });
          g.hud.alert('SKULL STALKERS!', 3, true); audio.play('roar', null, 1);
          for (const w of s.wall) { const wp = w.getWorldPosition(new THREE.Vector3()); g.fx.explosion(wp, 0.5); g.fx.dust(wp, 1.5, 2); w.visible = false; } // CRASH, right through the wall
          g.nav.say('m211b', 'COMMANDER CONDOR: What?! Skull Stalkers! RUN, pilots!', 3, 0);
          g.debugCam = { pos: s.cp.clone().addScaledVector(s.f, -44).addScaledVector(s.sd, -30).setY(s.cp.y + 16), look: s.cp.clone().addScaledVector(s.f, 25).setY(s.cp.y + 10) };
        }
        if (s.st) for (const pm of s.pilots) pm.position.addScaledVector(s.f, -dt * 14); // the pilots back away
        if (s.st && !s.eaten && s.st.some((k) => Math.hypot(k.pos.x - s.cp.x, k.pos.z - s.cp.z) < 16)) { // CHOMP, and the screen goes dark
          s.eaten = true; s.t1 = c; s.step = 1;
          const fd = document.createElement('div'); fd.id = 'kbs-static'; fd.style.cssText = 'position:fixed;inset:0;z-index:50;pointer-events:none;background:#000;transition:opacity .3s;opacity:0'; document.body.append(fd); setTimeout(() => { fd.style.opacity = '1'; }, 30); setTimeout(() => { fd.style.opacity = '0'; }, 2000); setTimeout(() => fd.remove(), 2600);
          audio.play('stomp', null, 1);
        }
        return;
      }
      if (s.step === 1) {
        const k = c - s.t1;
        if (k > 0.6 && !s.a2) { s.a2 = true; s.condor.visible = false; s.hunt = s.cp.clone().addScaledVector(s.f, -24); g.hud.alert('THE SKULL STALKERS GOT COMMANDER CONDOR', 4, true); g.debugCam = { pos: s.cp.clone().addScaledVector(s.f, -44).addScaledVector(s.sd, -30).setY(s.cp.y + 16), look: s.cp.clone().addScaledVector(s.f, -10).addScaledVector(s.sd, 20).setY(s.cp.y + 8) }; }
        if (k > 2.8 && !s.saver) { // Patrick: "before the other pilots die, a mech comes and kills the stalkers" (in the cut scene)
          const at = safeSpot(g, s.cp.x + s.sd.x * 60 - s.f.x * 10, s.cp.z + s.sd.z * 60 - s.f.z * 10);
          s.saver = new OutcastMech(g, { x: at.x, z: at.z, hp: 1, fall: true, frame: 'titan', size: 0.9, color: '#e8e0e8', glow: '#ff5a8a', name: String(WAR.roses || 'ROSES').slice(0, 20) });
          s.saver.friendly = true; s.saver.takeDamage = () => {}; s.saver.target = () => null; s.saver.yaw = Math.atan2(s.cp.x - at.x, s.cp.z - at.z);
          g.hud.alert('A MECH IS COMING DOWN!', 3, true);
        }
        if (s.saver && s.saver.fall <= 0 && s.sideWall.visible) { const wp = s.sideWall.getWorldPosition(new THREE.Vector3()); g.fx.explosion(wp, 0.6); g.fx.dust(wp, 1.5, 2); s.sideWall.visible = false; } // Roses smashes the side wall open
        if (s.saver) {
          s.saver.update(dt);
          if (s.saver.fall <= 0) {
            s.shot = (s.shot || 0) + dt;
            for (let n = 0; n < s.st.length; n++) { const st = s.st[n]; if (!st.dead && s.shot > 0.8 + n * 1.2) { // ZAP
              const from = s.saver.hitCache[1].p.clone(), to = st.hitCache[0].p.clone(); for (let q = 0; q <= 16; q++) g.fx.glow(from.clone().lerp(to, q / 16), new THREE.Color('#ff5a8a'), 14, 0.3);
              g.fx.explosion(to, 0.7); audio.play('laser', null, 1); st.dead = true; st.hp = 0; st.deadT = 0;
              if (n === s.st.length - 1) { g.hud.alert(`${String(WAR.roses || 'ROSES').toUpperCase()} SAVED THE PILOTS!`, 4, true); g.nav.say('m211s', `${String(WAR.roses || 'ROSES').toUpperCase()}: Got them! Is everybody OK? ...Where is Commander Condor?`, 3, 0); }
            } }
          }
        }
        if (k > 9.5) { // THE INFINITY appears where he was
          for (const st of s.st) st.root.visible = false;
          s.step = 2; s.t2 = c;
          let ic = '#ffffff', rc = '#7dd8ff'; try { ic = new THREE.Color(I.color).getStyle(); rc = new THREE.Color(I.ringColor).getStyle(); } catch (e) { /* keep */ }
          s.inf = new THREE.Group(); s.inf.position.copy(s.cp).addScaledVector(s.sd, -14).setY(s.cp.y + 14); s.inf.scale.setScalar(0.6); g.scene.add(s.inf);
          s.inf.add(new THREE.Mesh(new THREE.SphereGeometry(3, 20, 14), new THREE.MeshBasicMaterial({ color: ic })));
          s.rings = [0, 1, 2].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(6 + i * 2.5, 0.35, 8, 48), new THREE.MeshBasicMaterial({ color: rc, transparent: true, opacity: 0.8 })); r.rotation.set(i * 1.1, i * 0.7, 0); s.inf.add(r); return r; });
          s.inf.scale.setScalar(0.01);
          g.debugCam = { pos: s.cp.clone().addScaledVector(s.sd, 18).addScaledVector(s.f, -38).setY(s.cp.y + 12), look: s.cp.clone().setY(s.cp.y + 11) };
          g.hud.alert('THE INFINITY: A ZERO POINT THAT DEFENDS LIFE', 4, true); audio.play('uiBig');
        }
        return;
      }
      const k = c - s.t2;
      s.inf.scale.setScalar(Math.min(0.6, k / 1.5 * 0.6)); s.rings.forEach((r, i) => { r.rotation.x += dt * (1 + i * 0.5); r.rotation.y += dt * (0.7 + i * 0.3); });
      if (Math.random() < 0.3) g.fx.glow(s.inf.position, new THREE.Color('#ffffff'), 12, 0.3);
      if (k > 3 && !s.ghost) { // Commander Condor comes back... as a GHOST
        g.fx.flash(s.cp.clone().setY(s.cp.y + 8), '#ffffff', 20000, 0.6);
        let gc = '#bff4ff'; try { gc = new THREE.Color(I.ghostColor).getStyle(); } catch (e) { /* keep */ }
        const see = Math.max(0.1, Math.min(1, +I.seeThrough || 0.45));
        s.ghost = sleeper('#ffffff'); s.ghost.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: gc, transparent: see < 1, opacity: see, depthWrite: false }); });
        s.ghost.scale.setScalar(1.2); s.ghost.position.copy(s.cp); s.ghost.rotation.y = s.condor.rotation.y; g.scene.add(s.ghost);
        g.hud.alert('COMMANDER CONDOR IS BACK... AS A GHOST!', 5, true);
        g.nav.say('m211b', 'GHOST CONDOR: The Infinity brought me back. I can see right through myself! ...This changes EVERYTHING. Pilot, the war is not over.', 3, 0);
      }
      if (s.ghost) s.ghost.position.y = s.cp.y + 1 + Math.min(1, (k - 3) / 2) * 1.5 + Math.sin(c * 2) * 0.6;
        if (k > 11 && !s.fight) { // Patrick: "the mission is not a cut scene". YOU fight the Skull Stalkers, and Roses helps
          s.fight = true; g.debugCam = null; g.input.enabled = true; s.inf.visible = false; // the cut scene is over: now YOU play
          for (const st of s.st) { st.root.visible = false; st.removeMe = true; }
          const n = Math.max(1, Math.min(12, Math.round(+INFINITY.stalkers || 5))); s.foes = [];
          for (let q = 0; q < n; q++) { const a = q / n * 6.28, sp = safeSpot(g, s.cp.x + Math.sin(a) * 160, s.cp.z + Math.cos(a) * 160);
            const kk = new SkullStalker(g, { x: sp.x, z: sp.z, hp: SKULL_STALKERS.health || 700, size: 1, speed: SKULL_STALKERS.speed || 34, body: S.bodyColor || '#4a2a7a', bone: S.boneColor || '#e8e2d0', eye: S.eyeColor || '#3affff', name: String(S.name || 'SKULL STALKER').slice(0, 30) });
            g.kaijus.push(kk); s.foes.push(kk); }
          const r = s.saver; // Roses is already here from the cut scene
          r.target = () => { let best = null, bd = 500; for (const kk of s.foes) { if (kk.dead) continue; const d = kk.pos.distanceTo(r.pos); if (d < bd) { bd = d; best = kk; } } return best || { pos: g.mech.pos.clone().add(new THREE.Vector3(50, 0, 40)), follow: true }; };
          r.fire = (T) => { if (T.follow || !T.hitCache) return; const from = r.hitCache[1].p, to = T.hitCache[0].p; for (let q = 0; q <= 12; q++) g.fx.glow(from.clone().lerp(to, q / 12), new THREE.Color('#ff5a8a'), 12, 0.12); T.takeDamage(25, to.clone()); };
          g.hud.alert('MORE SKULL STALKERS! PROTECT THE PILOTS!', 4, true);
          g.nav.say('m211c', `${String(WAR.roses || 'ROSES').toUpperCase()}: MORE Skull Stalkers are coming! Help me protect the other pilots!`, 3, 0);
        }
        if (s.saver) s.saver.update(dt);
        if (s.fight && !s.won && s.foes.every((kk) => kk.dead)) { s.won = true; s.tw = c; g.hud.alert('THE PILOTS ARE SAFE!', 3, true); }
        if (s.won && c - s.tw > 3) s.fin = true;
    },
    goal: (g, s) => (s.fight && !s.won ? `Protect the pilots! Beat the Skull Stalkers (${s.foes.filter((kk) => kk.dead).length}/${s.foes.length})` : '...'),
    done: (g, s) => !!s.fin,
    win: 'Skull Stalkers got Commander Condor while he was telling the plan. But the Infinity, a zero point that defends life, brought him back as a GHOST!',
  },
  // Patrick, 2026-12-07: "Make Mecha Starzilla. He is good in a cut scene, but then he turns, because he is made out of
  // Starzilla's family's bones. He is a robot Starzilla, and this time he shoots a LASER."
  {
    ...P3({}), title: 'Mecha Starzilla', part: 32, scouts: 0, reality: null,
    brief: 'Team Manila built a secret weapon: a giant ROBOT Starzilla, on OUR side! Let us see what it can do...',
    start(g, s) {
      const m = g.mech, f = new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw)), sd = new THREE.Vector3(f.z, 0, -f.x), B = g.city.bound - 200;
      s.c = 0; s.step = 0; s.f = f; s.laser = 4;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const z = makeMechaStarzilla(g, true); s.z = z; z.update = () => {}; z.emerging = false; // an actor in the cut scene
      const zx = THREE.MathUtils.clamp(m.pos.x + sd.x * 170 + f.x * 60, -B, B), zz = THREE.MathUtils.clamp(m.pos.z + sd.z * 170 + f.z * 60, g.city.waterEdge + 150, B);
      z.pos.set(zx, g.city.groundAt(zx, zz), zz); z.root.position.copy(z.pos); z.root.rotation.y = Math.atan2(f.x, f.z);
      const tx = THREE.MathUtils.clamp(m.pos.x + f.x * 420, -B, B), tz = THREE.MathUtils.clamp(m.pos.z + f.z * 420, g.city.waterEdge + 150, B);
      s.trip = g.spawnAwake('attacker', tx, tz); s.trip.update = () => {}; // a tripod for him to zap
      const mid = z.pos.clone().lerp(new THREE.Vector3(tx, z.pos.y, tz), 0.5);
      g.debugCam = { pos: m.pos.clone().addScaledVector(f, -120).addScaledVector(sd, -80).setY(m.pos.y + 120), look: mid.setY(mid.y + 60) };
      g.hud.alert('MECHA STARZILLA IS ON OUR SIDE!', 4, true);
      g.nav.say('m212a', 'GHOST CONDOR: Meet MECHA STARZILLA, a robot Starzilla. He is on our team! Watch his LASER!', 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), z = s.z, M = MECHA_STARZILLA;
      let glow = '#ff3a3a'; try { glow = '#' + new THREE.Color(M.glowColor).getHexString(); } catch (e) { /* keep */ }
      const zap = (to, dmg, who) => { // the LASER: a thin straight red line from his mouth
        const from = z.model.j.head.getWorldPosition(new THREE.Vector3());
        for (let q = 0; q <= 40; q++) g.fx.glow(from.clone().lerp(to, q / 40), new THREE.Color(glow), 9, 0.35);
        g.fx.flash(to, glow, 15000, 0.4); audio.play('laser', null, 1.2);
        if (who && who.takeDamage) who.takeDamage(dmg, to.clone());
      };
      if (s.step === 0) { // GOOD: he zaps an evil tripod
        if (c > 3 && !s.z1) { s.z1 = true; const to = s.trip.hitCache[0].p.clone(); zap(to, 0, null); delete s.trip.update; s.trip.takeDamage(s.trip.hp + 10, to); g.hud.alert('MECHA STARZILLA ZAPPED A TRIPOD!', 3, true); }
        if (c > 6.5) { s.step = 1; s.t1 = c; g.hud.alert('WAIT... SOMETHING IS WRONG...', 3, true); }
        return;
      }
      if (s.step === 1) { // he TURNS: his plates flash, he turns to face you
        const k = c - s.t1;
        z.root.traverse((o) => { if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity >= 1) o.material.emissiveIntensity = Math.random() < 0.5 ? 0.2 : 3; });
        const want = Math.atan2(g.mech.pos.x - z.pos.x, g.mech.pos.z - z.pos.z); z.root.rotation.y += (want - z.root.rotation.y) * Math.min(1, dt * 1.5);
        g.debugCam = { pos: z.pos.clone().addScaledVector(s.f, -260).setY(z.pos.y + 90), look: z.pos.clone().setY(z.pos.y + z.height * 0.6) };
        if (k > 1 && !s.z2) { s.z2 = true; g.nav.say('m212b', "GHOST CONDOR: Oh no. He was built from Starzilla's FAMILY'S BONES. The Starzilla in him remembers. He is turning against us!", 3, 0); }
        if (k > 2.5 && !s.z3) { s.z3 = true; g.hud.alert("HE IS MADE OF STARZILLA'S FAMILY'S BONES!", 4, true); }
        if (k > 6) { // now he is the enemy, and YOU fight
          s.step = 2; delete z.update; z.friendly = false; z.picky = true; g.debugCam = null; g.input.enabled = true;
          z.root.traverse((o) => { if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity >= 0.2 && o.material.emissiveIntensity <= 3) o.material.emissiveIntensity = 2; });
          g.hud.alert('MECHA STARZILLA TURNED EVIL!', 4, true);
        }
        return;
      }
      if (z.dead) { if (!s.done1) { s.done1 = true; g.hud.alert('MECHA STARZILLA IS SCRAP METAL!', 4, true); } return; }
      s.laser -= dt; // the LASER every few seconds (Patrick: "this time he shoots a laser")
      if (s.laser <= 0 && g.mech && !g.mech.dead) { s.laser = Math.max(1, Math.min(20, +M.laserEvery || 4)); zap(g.mech.pos.clone().setY(g.mech.pos.y + 35 * (g.mech.scale || 1)), Math.max(0, Math.min(200, +M.laserDamage || 25)), g.mech); }
    },
    goal: (g, s) => (s.step < 2 ? '...' : s.z.dead ? 'Beat what is left' : `Destroy ${s.z.name}! Watch out for his LASER`),
    done: (g, s) => s.step === 2 && s.z.dead && noneComing(g),
    win: "Mecha Starzilla is scrap metal! He was good at first, but he was built from Starzilla's family's bones... What happens next? Patrick decides!",
  },
  // Patrick, 2026-12-07: "Starzilla vs Mecha Starzilla. They both fire their beams at the same time, the beams hit each
  // other, and there is a GIANT explosion."
  {
    ...P3({}), title: 'Beam Clash', part: 33, scouts: 0, reality: null,
    brief: 'Mecha Starzilla put himself back together out of the scrap. And the REAL Starzilla is here too. Robot against kaiju! Stay back and watch...',
    start(g, s) {
      const m = g.mech, f = new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw)), sd = new THREE.Vector3(f.z, 0, -f.x), B = g.city.bound - 200;
      s.c = 0; s.step = 0; s.f = f; s.sd = sd; s.laser = 4;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const cl = (x, z) => [THREE.MathUtils.clamp(x, -B, B), THREE.MathUtils.clamp(z, g.city.waterEdge + 150, B)];
      const mid = m.pos.clone().addScaledVector(f, 430); [mid.x, mid.z] = cl(mid.x, mid.z); mid.y = g.city.groundAt(mid.x, mid.z); s.mid = mid;
      const [ax, az] = cl(mid.x - sd.x * 240, mid.z - sd.z * 240), [bx, bz] = cl(mid.x + sd.x * 240, mid.z + sd.z * 240);
      s.zl = zillaActor(g, g.spawnStarzilla(false), ax, az, bx, bz);
      s.mz = zillaActor(g, makeMechaStarzilla(g, false), bx, bz, ax, az);
      s.spikes = zillaSpikes(s.zl); s.lit = 0;
      s.mplates = []; s.mz.root.traverse((o) => { if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity >= 1 && !s.mplates.includes(o.material)) s.mplates.push(o.material); });
      s.cam = { pos: m.pos.clone().addScaledVector(f, 60).setY(m.pos.y + 290), look: mid.clone().setY(mid.y + 80) }; g.debugCam = s.cam;
      g.hud.alert('STARZILLA VS MECHA STARZILLA!', 4, true);
      g.nav.say('m213a', 'GHOST CONDOR: Mecha Starzilla is BACK, and the real Starzilla came to fight him. Stay back, pilot!', 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), C = BEAM_CLASH, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d)), zl = s.zl, mz = s.mz;
      let blue = '#3aa8ff', red = '#ff3a3a'; try { blue = '#' + new THREE.Color(WAR.stardustColor).getHexString(); red = '#' + new THREE.Color(MECHA_STARZILLA.glowColor).getHexString(); } catch (e) { /* keep */ }
      if (s.step === 0) { // CHARGE UP: Starzilla's spikes light up one by one, Mecha's plates get brighter and brighter
        const each = 3.5 / Math.max(1, s.spikes.length);
        while (s.lit < s.spikes.length && c > 1.5 + s.lit * each) { const sp = s.spikes[s.lit++]; sp.material.color.set(blue); sp.material.emissive.set(blue); sp.material.emissiveIntensity = 4; }
        for (const mt of s.mplates) mt.emissiveIntensity = 1 + Math.min(3, Math.max(0, c - 1.5)) * (0.8 + Math.random() * 0.4);
        if (c > 1.5 && !s.a1) { s.a1 = true; g.hud.alert('THEY ARE BOTH CHARGING UP!', 3, true); audio.play('roar', null, 1); }
        if (c > 5.5) { s.step = 1; s.t1 = c; g.hud.alert('FIRE!', 2, true); audio.play('laser', null, 1.5); }
        return;
      }
      if (s.step === 1) { // the two beams meet in the middle and PUSH against each other
        const k = c - s.t1, A = zl.model.j.head.getWorldPosition(new THREE.Vector3()), Bp = mz.model.j.head.getWorldPosition(new THREE.Vector3());
        const meet = A.clone().lerp(Bp, 0.5 + Math.sin(k * 3) * 0.12), grow = Math.min(1, k / 0.6); // who is winning? it goes back and forth
        beamLine(g, A, A.clone().lerp(meet, grow), blue, 20, 26); beamLine(g, Bp, Bp.clone().lerp(meet, grow), red, 14, 26);
        if (grow >= 1) {
          if (!s.ball) { s.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 })); g.scene.add(s.ball); g.hud.alert('THE BEAMS HIT EACH OTHER!', 3, true); }
          s.ball.position.copy(meet); s.ball.scale.setScalar(8 + k * 7 + Math.random() * 6); s.ball.material.color.set(Math.random() < 0.4 ? blue : Math.random() < 0.5 ? red : '#ffffff');
          if (Math.random() < 0.5) g.fx.sparks(meet, 10); if (Math.random() < 0.25) g.shake(0.6, meet);
        }
        if (k > num(C.clashSeconds, 1, 15, 4) + 0.6) { // BOOOOM
          s.step = 2; s.t2 = c; const at = meet.clone(); s.boomAt = at; if (s.ball) s.ball.visible = false;
          const big = num(C.boomSize, 1, 6, 3);
          g.fx.flash(at, '#ffffff', 90000, 1.5);
          for (let i = 0; i < 6 + big * 2; i++) g.fx.explosion(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 30 * big, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 30 * big)), big);
          for (let i = 0; i < 3; i++) g.fx.ring(at.clone().setY(s.mid.y + 4 + i * 25), 10, 110 * big * (1 + i * 0.4), 1.5 + i * 0.3, i === 1 ? blue : i === 2 ? red : '#ffffff', 0.9);
          g.shake(3, at); audio.play('explosion', null, 1.5); audio.play('thunder', null, 1.5);
          g.hud.alert('GIANT EXPLOSION!', 4, true);
          s.fire = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })); s.fire.position.copy(at); g.scene.add(s.fire); // the fireball
          for (const sp of s.spikes) sp.material.emissiveIntensity = 0.15; for (const mt of s.mplates) mt.emissiveIntensity = 1;
        }
        return;
      }
      if (s.step === 2) { // both of them get blasted backwards
        const k = c - s.t2;
        if (k < 1.2) for (const [z, side] of [[zl, -1], [mz, 1]]) { if (z.dead) continue; z.pos.addScaledVector(s.sd, side * dt * 70); z.pos.y = g.city.groundAt(z.pos.x, z.pos.z); z.root.position.copy(z.pos); }
        if (k < 3 && Math.random() < 0.4) g.fx.dust(s.boomAt.clone().setY(s.mid.y), 2, 3);
        if (s.fire) { const big = Math.max(1, Math.min(6, +C.boomSize || 3)); s.fire.scale.setScalar(20 + Math.min(1, k / 1.2) * 90 * big); s.fire.material.opacity = Math.max(0, 1 - k / 2.2); s.fire.material.color.set(k < 0.4 ? '#ffffff' : k < 1 ? blue : '#ff8a3a'); if (k > 2.2) { s.fire.visible = false; } }
        if (k > 2.5 && !s.flew) { s.flew = true; g.flyAway(zl, 'STARZILLA IS HURT. HE FLEW AWAY!'); }
        if (k > 5) {
          s.step = 3; delete mz.update; mz.friendly = false; mz.picky = true; g.debugCam = null; g.input.enabled = true;
          mz.hp = Math.max(1, Math.round(mz.maxHp * Math.max(0.05, Math.min(1, +C.mechaHealthLeft || 0.4))));
          g.hud.alert('MECHA STARZILLA IS HURT! FINISH HIM!', 4, true);
          g.nav.say('m213b', 'GHOST CONDOR: The blast hurt them both! Starzilla is gone, and Mecha Starzilla is damaged. Finish him, pilot!', 3, 0);
        }
        return;
      }
      if (mz.dead) return;
      s.laser -= dt; // the LASER, like last time
      if (s.laser <= 0 && g.mech && !g.mech.dead) { s.laser = Math.max(1, Math.min(20, +MECHA_STARZILLA.laserEvery || 4)); const to = g.mech.pos.clone().setY(g.mech.pos.y + 35 * (g.mech.scale || 1)); beamLine(g, mz.model.j.head.getWorldPosition(new THREE.Vector3()), to, red, 9, 40); g.fx.flash(to, red, 15000, 0.4); audio.play('laser', null, 1.2); g.mech.takeDamage(Math.max(0, Math.min(200, +MECHA_STARZILLA.laserDamage || 25)), to.clone()); }
    },
    goal: (g, s) => (s.step < 3 ? '...' : s.mz.dead ? 'Beat what is left' : `Finish off ${s.mz.name}! Watch out for his LASER`),
    done: (g, s) => s.step === 3 && s.mz.dead && noneComing(g),
    win: 'BEAM CLASH! Starzilla and Mecha Starzilla fired at the same time and the beams hit in the middle. GIANT explosion! Starzilla flew away, and you finished Mecha Starzilla for good.',
  },
  // Patrick, 2026-12-07: "Earth is too old and it cracks in half. The Core Base has giant pistons that try to hold it
  // together, but the gravity is like two planets colliding, and it destroys them."
  {
    ...P3({}), title: 'Earth Cracks', part: 33, scouts: 0, reality: null, endTitle: 'EARTH CRACKED IN HALF',
    brief: 'Earth is too OLD. It is starting to CRACK! The CORE BASE has giant pistons that hold the Earth together. Keep the kaiju away from the Core Base while the pistons hold!',
    start(g, s) {
      const m = g.mech, f = new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw)), sd = new THREE.Vector3(f.z, 0, -f.x), C = CORE_BASE, B = g.city.bound - 300;
      s.c = 0; s.step = 0; s.w = 8; s.sent = 0; s.f = f; s.sd = sd; s.quake = 7;
      s.hold = Math.max(10, Math.min(300, +C.holdSeconds || 60));
      const cx = THREE.MathUtils.clamp(m.pos.x + f.x * 230, -B, B), cz = THREE.MathUtils.clamp(m.pos.z + f.z * 230, g.city.waterEdge + 250, B);
      const cp = new THREE.Vector3(cx, g.city.groundAt(cx, cz), cz); s.cp = cp;
      let metal = '#c8c8d0', hot = '#ff5a1a'; try { metal = '#' + new THREE.Color(C.pistonColor).getHexString(); hot = '#' + new THREE.Color(C.crackColor).getHexString(); } catch (e) { /* keep */ } s.hot = hot;
      s.base = new THREE.Group(); s.base.position.copy(cp); s.base.scale.setScalar(1.6); g.scene.add(s.base);
      const metalM = new THREE.MeshStandardMaterial({ color: metal, metalness: 0.7, roughness: 0.35 }), darkM = new THREE.MeshStandardMaterial({ color: '#2a2e36', metalness: 0.5, roughness: 0.6 });
      const cyl = (r1, r2, h, y, mt, parent) => { const c2 = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 18), mt); c2.position.y = y; parent.add(c2); return c2; };
      cyl(175, 185, 10, 5, darkM, s.base); // the Core Base floor
      s.core = cyl(22, 22, 40, 30, new THREE.MeshStandardMaterial({ color: hot, emissive: hot, emissiveIntensity: 1.5 }), s.base); // the link down to the core
      const n = Math.round(Math.max(1, Math.min(12, +C.pistons || 6)));
      s.pistons = [];
      for (let i = 0; i < n; i++) { // a LOOP: this runs once for every piston (Patrick's number CORE_BASE.pistons)
        const a = i / n * Math.PI * 2, p = new THREE.Group(), glowM = new THREE.MeshStandardMaterial({ color: '#3a3a40', emissive: hot, emissiveIntensity: 0 });
        p.position.set(Math.sin(a) * 135, 10, Math.cos(a) * 135); s.base.add(p);
        cyl(16, 18, 60, 30, darkM, p); cyl(17, 17, 6, 58, glowM, p); // the sleeve, with a glowing band
        const rod = new THREE.Group(); rod.position.y = 60; p.add(rod); cyl(8, 8, 90, 45, metalM, rod); cyl(20, 20, 8, 92, metalM, rod); // the rod and its big foot pushing up
        s.pistons.push({ p, rod, glowM, i });
      }
      s.crack = new THREE.Mesh(new THREE.BoxGeometry(1, 8, 3200), new THREE.MeshBasicMaterial({ color: hot })); // the CRACK, right through the Core Base
      s.crack.position.copy(cp).setY(cp.y + 1); s.crack.rotation.y = Math.atan2(sd.x, sd.z); s.crack.scale.x = 3; g.scene.add(s.crack);
      g.addBeacon && g.addBeacon(cp, 'CORE BASE');
      g.hud.alert('EARTH IS CRACKING!', 4, true);
      g.nav.say('m214a', `GHOST CONDOR: Pilot, Earth is too OLD. It is cracking! The Core Base pistons are holding it together. Keep the kaiju away from them!`, 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt);
      if (s.step === 0) {
        for (const q of s.pistons) q.rod.position.y = 60 + Math.sin(c * 3 + q.i) * 6; // pumping, pushing the Earth back together
        s.crack.scale.x = 3 + (c / s.hold) * 14; s.crack.material.color.set(Math.random() < 0.1 ? '#ffffff' : s.hot);
        s.quake -= dt; if (s.quake <= 0) { s.quake = 6 + Math.random() * 4; g.shake(1.2, s.cp); audio.play('rumble'); if (!s.q1) { s.q1 = true; g.hud.alert('EARTHQUAKE!', 2.5, true); } }
        s.w -= dt; if (s.w <= 0 && c < s.hold - 12 && living(g).length + g.warnings.length < 2) { s.w = 10; s.sent++; g.queueKaiju(2 + (s.sent % 2)); }
        if (c >= s.hold) { // GRAVITY WINS
          s.step = 1; s.t1 = c; g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
          g.warnings.length = 0; for (const k of living(g)) { g.fx.dust(k.pos, 3, 4); k.dead = true; k.removeMe = true; } // the kaiju fall into the crack
          g.debugCam = { pos: s.cp.clone().addScaledVector(s.f, -560).setY(s.cp.y + 340), look: s.cp.clone().setY(s.cp.y + 60) };
          g.hud.alert('GRAVITY OVERLOAD! LIKE TWO PLANETS CRASHING TOGETHER!', 4, true); audio.play('alarm');
          g.nav.say('m214b', 'GHOST CONDOR: The gravity is too strong! The pistons cannot hold it!', 3, 0);
        }
        return;
      }
      const k = c - s.t1, n = s.pistons.length;
      for (const q of s.pistons) {
        if (q.broke) { q.ft += dt; q.p.rotation.z = Math.min(1.5, q.ft * 1.2) * q.side; q.p.position.y = 10 - Math.min(30, q.ft * 20); continue; }
        q.glowM.emissiveIntensity = Math.min(4, k * 1.5); q.rod.position.y = 60 + (Math.random() - 0.5) * 6 * Math.min(1, k); // overloading: shaking and red hot
        if (k > 2 + q.i * 0.8) { q.broke = true; q.ft = 0; q.side = q.i % 2 ? 1 : -1; const at = q.p.getWorldPosition(new THREE.Vector3()).setY(s.cp.y + 120); g.fx.explosion(at, 1.6); g.shake(1.2, at); audio.play('explosion', null, 1); if (q.i === 0) g.hud.alert('THE PISTONS ARE BREAKING!', 3, true); }
      }
      const allGone = 2 + n * 0.8;
      if (k > allGone) { s.crack.scale.x = Math.min(320, s.crack.scale.x + dt * 90); if (Math.random() < 0.5) g.fx.dust(s.cp.clone().addScaledVector(s.sd, (Math.random() - 0.5) * 800), 3, 3); if (Math.random() < 0.3) g.shake(1, s.cp); s.core.visible = false; }
      if (k > allGone + 1 && !s.half) { s.half = true; g.hud.alert('EARTH IS CRACKING IN HALF!', 4, true); audio.play('rumble'); audio.play('thunder', null, 1.5); }
      if (k > allGone + 4 && !s.white) { s.white = true; g.fx.flash(s.cp.clone().setY(s.cp.y + 60), '#ffffff', 90000, 2); }
      if (k > allGone + 6) s.fin = true;
    },
    goal: (g, s) => (s.step === 0 ? `Protect the Core Base! The pistons hold the Earth together: ${Math.max(0, Math.ceil(s.hold - s.c))}` : 'The pistons are breaking...'),
    done: (g, s) => !!s.fin,
    win: 'The pistons held for as long as they could, but the gravity was like two planets crashing together. EARTH CRACKED IN HALF...',
  },
  // Patrick, 2026-12-07: "Earth's core is a black hole. It destroys realities and pulls the pieces together into a new
  // planet called PANDER." A cut scene, out in space.
  {
    ...P3({}), title: 'Pander', part: 33, scouts: 0, reality: null, endTitle: 'WELCOME TO PANDER',
    brief: 'A CUT SCENE. Earth cracked in half... and in the middle of the Earth is something nobody knew about.',
    start(g, s) {
      s.c = 0; g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      const P = PANDER, C = g.mech.pos.clone().setY(g.mech.pos.y + 2600); s.C = C; g.scene.fog = null; // out in space: no fog
      let ring = '#ff8a1a'; try { ring = '#' + new THREE.Color(P.holeColor).getHexString(); } catch (e) { /* keep */ }
      const sp = (s.space = spaceBubble(g, C, '#0a1030', 1)), O = new THREE.Vector3(0, 0, -600); s.O = O;
      const half = (side) => { // half of the Earth: blue sea, green land, and hot orange inside
        const h = new THREE.Group(), sea = new THREE.MeshStandardMaterial({ color: '#2a6aff', roughness: 0.6, side: THREE.DoubleSide, flatShading: true }), land = new THREE.MeshStandardMaterial({ color: '#3aa84a', flatShading: true });
        h.add(new THREE.Mesh(new THREE.SphereGeometry(110, 32, 18, Math.PI / 2, Math.PI), sea));
        for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(26 + i * 3, 1), land), a = (i * 1.3) % Math.PI - Math.PI / 2, b = (i * 0.9) % 2 - 1; l.position.set(Math.cos(b) * Math.cos(a) * 100, Math.sin(b) * 100, Math.cos(b) * Math.sin(a) * 100); l.position.x = Math.abs(l.position.x) + 10; l.scale.set(1, 1, 0.5); l.lookAt(0, 0, 0); h.add(l); }
        const inside = new THREE.Mesh(new THREE.CircleGeometry(110, 32), new THREE.MeshBasicMaterial({ color: '#ff6a1a', side: THREE.DoubleSide })); inside.rotation.y = Math.PI / 2; h.add(inside);
        h.scale.x = side; h.position.copy(O); sp.add(h); return h;
      };
      s.h1 = half(1); s.h2 = half(-1);
      s.hole = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#000000' })); s.hole.position.copy(O); s.hole.scale.setScalar(0.01); sp.add(s.hole);
      s.disc = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.35, 10, 60), new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: 0.9 })); s.disc.rotation.x = 1.25; s.hole.add(s.disc);
      const cols = ['#3aff8a', '#ff5ae8', '#3aa8ff', '#ffd23a', '#b07dff', '#ff6a3a', '#8affff'];
      s.bits = []; // pieces of OTHER realities
      for (let i = 0; i < 46; i++) {
        const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(8 + Math.random() * 14, 0), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], emissive: cols[i % cols.length], emissiveIntensity: 0.35, flatShading: true }));
        const u = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        const b = { mesh, a: Math.random() * 6.28, r: 600 + Math.random() * 450, y: (Math.random() - 0.5) * 500, end: u.multiplyScalar(92), spin: 0.5 + Math.random() };
        b.r0 = b.r; mesh.visible = false; sp.add(mesh); s.bits.push(b);
      }
      const geo = new THREE.IcosahedronGeometry(1, 3), colA = []; const tmp = new THREE.Color(); // Pander: patches of every colour
      for (let i = 0; i < geo.attributes.position.count; i += 3) { tmp.set(cols[Math.floor(Math.random() * cols.length)]); for (let q = 0; q < 3; q++) colA.push(tmp.r, tmp.g, tmp.b); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
      s.planet = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7, emissive: '#222', emissiveIntensity: 0.3 })); s.planet.position.copy(O); s.planet.scale.setScalar(0.01); s.planet.visible = false; sp.add(s.planet);
      s.cam = { pos: C.clone().add(new THREE.Vector3(0, 60, 0)), look: C.clone().add(O) }; g.debugCam = s.cam;
      g.hud.alert('EARTH CRACKED IN HALF...', 4, true);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const apart = sm(c, 0, 4) * 150, pull = sm(c, 5, 9.5);
      for (const [h, side] of [[s.h1, 1], [s.h2, -1]]) { h.position.set(s.O.x + side * apart * (1 - pull), s.O.y, s.O.z); h.scale.set(side * (1 - pull * 0.99), 1 - pull * 0.99, 1 - pull * 0.99); h.rotation.z = side * pull * 2; h.visible = pull < 0.98; }
      const holeSize = c < 1.5 ? 0.01 : Math.min(45, (c - 1.5) * 18) * (1 - sm(c, 11, 13.5));
      s.hole.scale.setScalar(Math.max(0.01, holeSize)); s.disc.rotation.z += dt * 2; s.hole.visible = holeSize > 0.5;
      if (c > 2 && !s.a1) { s.a1 = true; g.hud.alert("EARTH'S CORE IS A BLACK HOLE!", 4, true); audio.play('rumble'); }
      if (c > 5.5 && !s.a2) { s.a2 = true; g.hud.alert('IT IS DESTROYING REALITIES!', 4, true); audio.play('thunder', null, 1.2); }
      if (c > 8.5 && !s.a3) { s.a3 = true; g.hud.alert("ONE PIECE IS FROM STARZILLA'S REALITY...", 4, true); }
      if (c > 11 && !s.a4) { s.a4 = true; g.hud.alert('THE PIECES ARE COMING TOGETHER!', 3.5, true); }
      const form = sm(c, 10.5, 14.5);
      for (const b of s.bits) { // the pieces spiral in... then stick together into a new planet
        if (c < 5) continue; b.mesh.visible = true;
        b.a += dt * (0.4 + (1 - b.r / b.r0) * 2); b.r = Math.max(110, b.r - dt * b.r0 / 7); b.y *= 1 - dt * 0.3;
        const swirl = new THREE.Vector3(Math.sin(b.a) * b.r, b.y, Math.cos(b.a) * b.r).add(s.O);
        b.mesh.position.copy(swirl.lerp(s.O.clone().add(b.end), form)); b.mesh.rotation.x += dt * b.spin; b.mesh.rotation.y += dt * b.spin;
      }
      if (c > 11) { s.planet.visible = true; s.planet.scale.setScalar(Math.max(0.01, form * 92)); s.planet.rotation.y += dt * 0.3; }
      if (c > 14.5 && !s.born) { s.born = true; for (const b of s.bits) b.mesh.visible = false; g.fx.flash(s.C.clone().add(s.O), '#ffffff', 90000, 1.5); audio.play('uiBig'); g.hud.alert(`A NEW PLANET: ${String(PANDER.name || 'PANDER').toUpperCase().slice(0, 20)}!`, 5, true); }
      s.cam.pos.copy(s.C).add(new THREE.Vector3(Math.sin(c * 0.05) * 60, 60 - c * 2, c * -6));
      if (c > 18.5) s.fin = true;
    },
    goal: () => '...',
    done: (g, s) => !!s.fin,
    win: "Earth's core was a BLACK HOLE. It destroyed realities and pulled all the pieces together into a brand new planet: PANDER. Part of it came from Starzilla's reality...",
  },
  // Patrick, 2026-12-07: "On Pander there is a team called The Seven. Part of Pander came from Starzilla's reality. He
  // hoped to find his family, but humans got there first, so he tries to wipe out humanity. He wipes out The Seven."
  // (Gentle: a flash, their mechs fall on their faces, they lie still.)
  {
    ...PD(), title: 'The Seven', endTitle: 'THE SEVEN ARE GONE',
    brief: `Welcome to ${'PANDER'}, a new planet made from pieces of other realities. A team of pilots lives here: THE SEVEN. Go and meet them!`,
    start(g, s) {
      const m = g.mech, f = new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw)), sd = new THREE.Vector3(f.z, 0, -f.x), T = THE_SEVEN, names = [].concat(T.names || []);
      s.c = 0; s.step = 0; s.f = f; s.sd = sd;
      g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
      let col = '#2a8a5a', glow = '#3aff8a'; try { col = '#' + new THREE.Color(T.color).getHexString(); glow = '#' + new THREE.Color(T.glow).getHexString(); } catch (e) { /* keep */ }
      s.seven = [];
      for (let i = 0; i < 7; i++) { // seven pilots, one for each name in the LIST
        const at = safeSpot(g, m.pos.x + f.x * 170 + sd.x * (i - 3) * 50, m.pos.z + f.z * 170 + sd.z * (i - 3) * 50);
        const o = new OutcastMech(g, { x: at.x, z: at.z, hp: 1, fall: true, frame: ['titan', 'ranger', 'scout'][i % 3], size: 0.8, color: col, glow, name: String(names[i] || `SEVEN ${i + 1}`).toUpperCase().slice(0, 20) });
        o.friendly = true; o.takeDamage = () => {}; o.target = () => null; o.fall = 900 + i * 140; o.yaw = Math.atan2(m.pos.x - at.x, m.pos.z - at.z); s.seven.push(o);
      }
      g.debugCam = { pos: m.pos.clone().addScaledVector(f, -70).setY(m.pos.y + 90), look: m.pos.clone().addScaledVector(f, 170).setY(m.pos.y + 30) };
      g.hud.alert(`WELCOME TO ${String(PANDER.name || 'PANDER').toUpperCase().slice(0, 20)}`, 4, true);
      g.nav.say('m216a', 'GHOST CONDOR: Welcome to Pander, pilot. This planet was made from pieces of other realities. Here come THE SEVEN, the best pilots on Pander!', 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), m = g.mech;
      for (const o of s.seven) o.update(dt);
      if (c > 5 && !s.a1) { s.a1 = true; g.hud.alert('THE SEVEN!', 3, true); g.nav.say('m216b', `${s.seven[0].name}: Hi, pilot! We are THE SEVEN. Welcome to our planet!`, 3, 0); }
      if (s.step === 0) {
        if (c > 7.5 && !s.zl) {
          const B = g.city.bound - 200, x = THREE.MathUtils.clamp(m.pos.x + s.f.x * 560, -B, B), z = THREE.MathUtils.clamp(m.pos.z + s.f.z * 560, -B, B);
          s.zl = zillaActor(g, g.spawnStarzilla(false), x, z, m.pos.x, m.pos.z); s.spikes = zillaSpikes(s.zl); s.lit = 0;
          g.debugCam = { pos: m.pos.clone().addScaledVector(s.sd, -300).addScaledVector(s.f, 120).setY(m.pos.y + 130), look: m.pos.clone().addScaledVector(s.f, 380).setY(m.pos.y + 60) };
          g.hud.alert('STARZILLA!', 3, true); audio.play('roar', null, 1.2);
          g.nav.say('m216c', "GHOST CONDOR: Starzilla! Part of Pander came from HIS reality. He came here hoping to find his family... but humans got here first.", 3, 0);
        }
        if (c > 11.5 && !s.a2) { s.a2 = true; g.hud.alert('HE WANTS TO WIPE OUT ALL HUMANS!', 4, true); g.nav.say('m216d', 'GHOST CONDOR: He thinks humans took his family. Seven, GET BACK!', 3, 0); }
        if (s.zl && c > 11.5) { const each = 2.5 / Math.max(1, s.spikes.length); while (s.lit < s.spikes.length && c > 11.5 + s.lit * each) { const sp = s.spikes[s.lit++]; sp.material.emissiveIntensity = 4; } }
        if (c > 14.5) { s.step = 1; s.t1 = c; s.hit = 0; }
        return;
      }
      if (s.step === 1) { // ONE breath, sweeping across all seven of them
        const k = c - s.t1, z = s.zl, col = z.breath || '#ffe14a';
        while (s.hit < s.seven.length && k > s.hit * 0.4) {
          const o = s.seven[s.hit++], to = o.hitCache[0].p.clone(); beamLine(g, z.model.j.head.getWorldPosition(new THREE.Vector3()), to, col, 18, 30);
          g.fx.flash(to, col, 20000, 0.5); g.fx.explosion(to, 0.8); audio.play('laser', null, 1); o.dead = true; o.deadT = 0; // the mech falls on its face and lies still
        }
        if (k > 3.6 && !s.gone) { s.gone = true; g.hud.alert('THE SEVEN ARE GONE', 4, true); for (const sp of s.spikes) sp.material.emissiveIntensity = 0.15;
          g.nav.say('m216e', 'GHOST CONDOR: He wiped out The Seven in one breath... Pilot, it is up to YOU now. Make him run!', 3, 0); }
        if (k > 7.5) { s.step = 2; delete z.update; z.picky = true; g.debugCam = null; g.input.enabled = true; g.hud.alert('MAKE STARZILLA RUN AWAY!', 4, true); }
        return;
      }
      const z = s.zl;
      if (!s.over && (z.dead || z.hp <= z.maxHp * 0.5)) { s.over = true; if (!z.dead) g.flyAway(z, 'STARZILLA FLEW AWAY... STILL ANGRY AT ALL HUMANS'); }
    },
    goal: (g, s) => (s.step < 2 ? '...' : s.over ? 'Beat what is left' : `Hurt Starzilla until he runs away (${Math.max(0, Math.round(s.zl.hp / s.zl.maxHp * 100))}%)`),
    done: (g, s) => !!s.over && noneComing(g),
    win: 'Starzilla wiped out The Seven and flew away. He wants to wipe out ALL humans, because he thinks humans took his family. We have to find out what really happened...',
  },
  // Patrick, 2026-12-07: "The team traps Starzilla and links to his memory. They see that the Empire killed his
  // family. The Empire is a group of bad humans, not your team." (Gentle: a flash, they lie down and are still.)
  {
    ...PD(), title: "Starzilla's Memory", endTitle: 'THE EMPIRE DID IT',
    brief: 'Starzilla wants to wipe out ALL humans. Team Manila has a plan: hurt him until he is weak, TRAP him, then link to his memory to find out what really happened to his family.',
    start(g, s) {
      s.c = 0; s.step = 0;
      const z = (s.zl = g.spawnStarzilla(false)), E = EMPIRE, low = Math.max(0.1, Math.min(0.9, +E.trapAt || 0.4)); s.low = low;
      const td = z.takeDamage.bind(z); z.takeDamage = (a, p) => td(Math.min(a, Math.max(0, z.hp - z.maxHp * 0.1)), p); // he can not be finished off: we need him
      const at = safeSpot(g, g.mech.pos.x + 60, g.mech.pos.z - 40);
      const r = (s.roses = new OutcastMech(g, { x: at.x, z: at.z, hp: 1, fall: true, frame: 'ranger', size: 0.85, color: '#e8e0e8', glow: '#ff5a8a', name: String(WAR.roses || 'ROSES').slice(0, 20) }));
      r.friendly = true; r.takeDamage = () => {};
      r.target = () => (!z.dead && !s.trapped ? z : { pos: g.mech.pos.clone().add(new THREE.Vector3(60, 0, 40)), follow: true });
      r.fire = (T) => { if (T.follow || !T.hitCache) return; const from = r.hitCache[1].p, to = T.hitCache[0].p; beamLine(g, from, to, '#ff5a8a', 12, 12); T.takeDamage(20, to.clone()); };
      g.nav.say('m217a', `GHOST CONDOR: Hurt Starzilla, but do NOT finish him. When he is weak, we drop the TRAPS.`, 3, 0);
    },
    tick(g, s, dt) {
      const c = (s.c += dt), z = s.zl;
      s.roses.update(dt);
      if (s.step === 0) {
        if (z.hp <= z.maxHp * s.low || z.dead) { // TRAP HIM
          s.step = 1; s.t1 = c; s.trapped = true; z.dead = false; z.update = () => {}; g.input.enabled = false; g.input.keys.clear(); if (g.input.buttons) g.input.buttons.clear();
          for (const k of living(g)) if (k !== z) { k.dead = true; k.removeMe = true; }
          s.traps = [0, 1, 2, 3].map((i) => { const a = i / 4 * 6.28 + 0.4, x = z.pos.x + Math.sin(a) * z.radius * 2.2, zz = z.pos.z + Math.cos(a) * z.radius * 2.2, t = new THREE.Group();
            t.add(placed(new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 80, 10), new THREE.MeshStandardMaterial({ color: '#c8c8d0', metalness: 0.7 })), 0, 40, 0));
            const top = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), new THREE.MeshBasicMaterial({ color: '#7dffff' })); top.position.y = 84; t.add(top);
            t.position.set(x, g.city.groundAt(x, zz) + 700 + i * 80, zz); t.userData.y = g.city.groundAt(x, zz); t.userData.top = top; g.scene.add(t); return t; });
          g.debugCam = { pos: z.pos.clone().add(new THREE.Vector3(z.radius * 5, z.height * 0.8, z.radius * 5)), look: z.pos.clone().setY(z.pos.y + z.height * 0.4) };
          g.hud.alert('DROP THE TRAPS!', 3, true); audio.play('alarm');
        }
        return;
      }
      const k = c - s.t1;
      for (const t of s.traps) { if (t.position.y > t.userData.y) { t.position.y = Math.max(t.userData.y, t.position.y - dt * 900); if (t.position.y === t.userData.y) { g.fx.dust(t.position, 1.5, 3); g.shake(0.6, t.position); } }
        else if (!s.free && Math.random() < 0.6) beamLine(g, t.userData.top.getWorldPosition(new THREE.Vector3()), z.pos.clone().setY(z.pos.y + z.height * (0.3 + Math.random() * 0.4)), '#7dffff', 8, 10); } // energy chains
      if (k > 2 && !s.a1) { s.a1 = true; g.hud.alert('STARZILLA IS TRAPPED!', 3, true); g.nav.say('m217b', 'GHOST CONDOR: He is trapped! Now... link to his MEMORY. Let us see what really happened.', 3, 0); }
      if (k > 5 && !s.mem) { s.mem = true; s.fog = g.scene.fog; g.scene.fog = null; buildMemory(g, s, z); g.hud.alert("LINKING TO STARZILLA'S MEMORY...", 3, true); audio.play('uiBig'); }
      if (s.mem && !s.back) {
        const q = k - 5, M = s.memo;
        if (q > 2 && !s.b1) { s.b1 = true; g.hud.alert('THIS IS HIS FAMILY', 3.5, true); }
        if (q > 5 && !s.b2) { s.b2 = true; g.hud.alert(`${String(EMPIRE.name || 'THE EMPIRE').toUpperCase().slice(0, 24)}: A GROUP OF BAD HUMANS`, 4, true); g.debugCam = { pos: M.C.clone().add(new THREE.Vector3(-560, 60, 90)), look: M.C.clone().add(new THREE.Vector3(0, -60, 90)) }; }
        if (q > 8) { // the Empire fires... and his family falls, one by one
          for (const tk of M.tanks) if (Math.random() < dt * 3) { const fam = M.family[Math.floor(Math.random() * M.family.length)]; beamLine(g, tk.getWorldPosition(new THREE.Vector3()).setY(M.C.y - 84), fam.getWorldPosition(new THREE.Vector3()).setY(M.C.y - 60), '#ff3a1a', 7, 14); }
          M.family.forEach((fm, i) => { if (q > 9 + i * 0.9) { if (!fm.userData.hit) { fm.userData.hit = true; g.fx.flash(fm.getWorldPosition(new THREE.Vector3()).setY(M.C.y - 40), '#ffffff', 20000, 0.5); } fm.rotation.z = Math.min(Math.PI / 2, (q - 9 - i * 0.9) * 1.4); } });
        }
        if (q > 13.5 && !s.b3) { s.b3 = true; g.hud.alert(`${String(EMPIRE.name || 'THE EMPIRE').toUpperCase().slice(0, 24)} TOOK HIS FAMILY`, 4, true); }
        if (q > 17) { s.back = true; s.tb = c; M.g.visible = false; g.scene.fog = s.fog;
          g.debugCam = { pos: z.pos.clone().add(new THREE.Vector3(z.radius * 5, z.height * 0.8, z.radius * 5)), look: z.pos.clone().setY(z.pos.y + z.height * 0.4) };
          g.hud.alert('NOW STARZILLA KNOWS WHO REALLY DID IT', 5, true);
          g.nav.say('m217c', `GHOST CONDOR: It was ${String(EMPIRE.name || 'THE EMPIRE').toUpperCase()}, a group of bad humans. Not us. Not Team Manila. And now Starzilla knows it too.`, 3, 0); }
        return;
      }
      if (s.back) { const q = c - s.tb;
        if (q > 4 && !s.free) { s.free = true; g.hud.alert('LET HIM GO...', 3, true); for (const t of s.traps) t.visible = false; }
        if (q > 6 && !s.flew) { s.flew = true; g.flyAway(z, 'STARZILLA FLEW OFF TO FIND THE EMPIRE'); }
        if (q > 9) s.fin = true;
      }
    },
    goal: (g, s) => (s.step === 0 ? `Hurt Starzilla until he is weak enough to TRAP (${Math.max(0, Math.round(s.zl.hp / s.zl.maxHp * 100))}% / ${Math.round(s.low * 100)}%)` : '...'),
    done: (g, s) => !!s.fin,
    win: 'You trapped Starzilla and linked to his memory. It was THE EMPIRE, a group of bad humans, who took his family. Not Team Manila. Now Starzilla knows who really did it... What happens next? Patrick decides!',
  },
];

// MECHA STARZILLA: a normal Starzilla, turned into metal (Patrick's numbers are MECHA_STARZILLA in src/patrick.js)
function makeMechaStarzilla(g, friendly = false) {
  const M = MECHA_STARZILLA, z = g.spawnStarzilla(friendly);
  let metal = '#9aa4b0', glow = '#ff3a3a'; try { metal = '#' + new THREE.Color(M.metalColor).getHexString(); glow = '#' + new THREE.Color(M.glowColor).getHexString(); } catch (e) { /* keep */ }
  z.root.traverse((o) => { if (!o.isMesh || !o.material) return; for (const mt of [].concat(o.material)) {
    if (mt.emissive && mt.emissiveIntensity >= 1) { mt.color.set(glow); mt.emissive.set(glow); } // the plates glow
    else if (mt.isMeshStandardMaterial) { mt.color.set(metal); mt.metalness = 0.85; mt.roughness = 0.3; if (mt.emissive) mt.emissive.set('#000'); } // everything else is METAL
  } });
  const tough = Math.max(1, Math.min(5, +M.tough || 1.5));
  z.maxHp = z.hp = Math.round(z.hp * tough); z.breath = glow; z.breathName = String(M.blaster || 'MECHA BLASTER').slice(0, 30).toUpperCase();
  z.name = String(M.name || 'MECHA STARZILLA').slice(0, 30).toUpperCase(); z.mecha = true;
  g.hud.alert(`${z.name} IS HERE!`, 5, true);
  return z;
}

// Chapter 12 helpers (missions 213 to 217)
function PD() { return { part: 33, pandora: true, pander: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null }; } // a mission on PANDER
function zillaActor(g, z, x, zz, faceX, faceZ) { // a Starzilla that only does what the cut scene says
  z.update = () => {}; z.emerging = false;
  z.pos.set(x, g.city.groundAt(x, zz), zz); z.root.position.copy(z.pos); z.root.rotation.y = Math.atan2(faceX - x, faceZ - zz);
  return z;
}
function zillaSpikes(z) { // every spike gets its own material, dark at first, so they can light up one by one (bottom first)
  const sp = []; z.root.traverse((o) => { if (o.isMesh && o.material && o.material.emissive && o.material.emissiveIntensity >= 1.2) { o.material = o.material.clone(); sp.push(o); } });
  sp.sort((a, b) => a.getWorldPosition(new THREE.Vector3()).y - b.getWorldPosition(new THREE.Vector3()).y);
  for (const p of sp) p.material.emissiveIntensity = 0.15;
  return sp;
}
function placed(m, x, y, z) { m.position.set(x, y, z); return m; }
function beamLine(g, from, to, color, size, n) { const c = new THREE.Color(color); for (let q = 0; q <= n; q++) g.fx.glow(from.clone().lerp(to, q / n), c, size, 0.3); }
function spaceBubble(g, C, color, stars) { // a big ball you are inside of, high above the map: outer space, or a memory
  const grp = new THREE.Group(); grp.position.copy(C); g.scene.add(grp);
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 16), new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: false })));
  if (stars) { const p = []; for (let i = 0; i < 900; i++) { const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1300); p.push(v.x, v.y, v.z); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); grp.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 2.5, sizeAttenuation: false, fog: false }))); }
  return grp;
}
function buildMemory(g, s, z) { // STARZILLA'S MEMORY: his family, and the Empire's tanks
  const E = EMPIRE, C = z.pos.clone().setY(z.pos.y + 2600), grp = spaceBubble(g, C, '#2a3a5a', 0);
  let red = '#8a1a1a'; try { red = '#' + new THREE.Color(E.color).getHexString(); } catch (e) { /* keep */ }
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(1200, 1200, 4, 40), new THREE.MeshStandardMaterial({ color: '#4a5a7a', roughness: 0.9 })); ground.position.y = -102; grp.add(ground);
  const family = [];
  [[0, 1], [-90, 0.9], [70, 0.5], [130, 0.45]].forEach(([x, sz], i) => { // mum, dad and two little ones
    const f = z.root.clone(true); f.scale.setScalar(z.scale * sz * 0.8); f.position.set(x, -100, -150 - i * 10); f.rotation.set(0, 0.6, 0);
    grp.add(f); family.push(f);
  });
  const tanks = [], n = Math.round(Math.max(1, Math.min(8, +E.tanks || 4)));
  for (let i = 0; i < n; i++) { // the Empire's tanks
    const t = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: '#2a2a2e', metalness: 0.5 }), mark = new THREE.MeshStandardMaterial({ color: red, emissive: red, emissiveIntensity: 0.4 });
    t.add(placed(new THREE.Mesh(new THREE.BoxGeometry(34, 12, 50), body), 0, 6, 0));
    t.add(placed(new THREE.Mesh(new THREE.BoxGeometry(22, 9, 24), mark), 0, 16, -4));
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 40, 8), body); gun.rotation.x = Math.PI / 2; gun.position.set(0, 16, -26); t.add(gun);
    t.position.set(-200 + i * 400 / Math.max(1, n - 1 || 1), -100, 330); t.scale.setScalar(2.2); t.lookAt(t.position.x, -100, -150); grp.add(t); tanks.push(t);
  }
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(90, 55), new THREE.MeshBasicMaterial({ color: red, side: THREE.DoubleSide })); flag.position.set(0, 10, 420); grp.add(flag); // the Empire's flag
  const ring = new THREE.Mesh(new THREE.RingGeometry(12, 18, 24), new THREE.MeshBasicMaterial({ color: '#111', side: THREE.DoubleSide })); ring.position.set(0, 10, 419); grp.add(ring);
  s.memo = { g: grp, C, family, tanks };
  g.debugCam = { pos: C.clone().add(new THREE.Vector3(150, -30, 80)), look: C.clone().add(new THREE.Vector3(0, -50, -150)) };
}

// INFINITY WAR is its own MODE (Patrick: "Infinity War is a mode, not a mission"), not part of the campaign list.
export const INFINITY_WAR_MISSION =
  {
    ...P3({}), title: 'Infinity War', part: 32, startAt: (g) => g.city.places.ruins || g.city.places.base, // Patrick: "on the destroyed city"
    brief: 'INFINITY WAR, in the DESTROYED CITY. A battle with NO END. Tripods, kaiju and Skull Stalkers come in waves, and every wave is bigger. How many waves can you beat?',
    start(g, s) {
      s.wave = 0; s.left = 0; s.foes = []; s.rest = 3; s.best = +(localStorage.getItem('kbs.infinityWar') || 0);
      const m = g.mech.pos, at = safeSpot(g, m.x + 60, m.z - 40);
      const r = new OutcastMech(g, { x: at.x, z: at.z, hp: 1, fall: true, frame: 'ranger', size: 0.85, color: '#e8e0e8', glow: '#ff5a8a', name: String(WAR.roses || 'ROSES').slice(0, 20) });
      r.friendly = true; r.takeDamage = () => {}; s.roses = r;
      r.target = () => { let best = null, bd = 600; for (const k of g.kaijus) { if (k.dead || k.friendly || k.emerging) continue; const d = k.pos.distanceTo(r.pos); if (d < bd) { bd = d; best = k; } } return best || { pos: g.mech.pos.clone().add(new THREE.Vector3(60, 0, 40)), follow: true }; };
      r.fire = (T) => { if (T.follow || !T.hitCache) return; const from = r.hitCache[1].p, to = T.hitCache[0].p; for (let i = 0; i <= 12; i++) g.fx.glow(from.clone().lerp(to, i / 12), new THREE.Color('#ff5a8a'), 12, 0.12); T.takeDamage(30, to.clone()); };
      g.hud.alert('INFINITY WAR: A BATTLE WITH NO END', 4, true);
      g.nav.say('m212a', `GHOST CONDOR: Pilot, this battle never ends. Your best so far: wave ${s.best}. Let us beat it!`, 3, 0);
    },
    tick(g, s, dt) {
      const W = INFINITY_WAR, num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d)), S = SKULL_STALKERS;
      s.roses.update(dt);
      const alive = s.foes.filter((k) => !k.dead).length;
      if (s.left <= 0 && alive === 0) { // wave done: rest, then the next one is BIGGER
        s.rest -= dt;
        if (s.rest <= 0) {
          s.wave++; s.left = Math.round(num(W.firstWave, 1, 20, 2) + (s.wave - 1) * num(W.moreEachWave, 0, 10, 1)); s.rest = num(W.restSeconds, 0, 30, 6); s.w = 0;
          if (s.wave - 1 > s.best) { s.best = s.wave - 1; try { localStorage.setItem('kbs.infinityWar', String(s.best)); } catch (e) { /* ok */ } }
          g.hud.alert(`WAVE ${s.wave}`, 3, true);
        }
        return;
      }
      s.w -= dt;
      if (s.left > 0 && s.w <= 0 && alive < Math.round(num(W.maxAtOnce, 1, 12, 6))) {
        s.w = 2.5; s.left--;
        const B = g.city.bound - 200, a = Math.random() * 6.28, d = 380 + Math.random() * 150, m = g.mech.pos;
        const x = Math.max(-B, Math.min(B, m.x + Math.sin(a) * d)), z = Math.max(g.city.waterEdge + 150, Math.min(B, m.z + Math.cos(a) * d)), roll = Math.random();
        let k;
        if (roll < 0.35) { k = g.spawnAwake(['attacker', 'gatling', 'flame'][Math.floor(Math.random() * 3)], x, z); if (k.type === 'flame' || k.spec?.id === 'flame') { k.model.beam.visible = false; k.model.spot.visible = false; } }
        else if (roll < 0.7) { k = new Kaiju(g, { cat: Math.min(5, 2 + Math.floor(s.wave / 3) + Math.floor(Math.random() * 2)), x, z, from: 'ground' }); g.kaijus.push(k); }
        else { const sp = safeSpot(g, x, z); k = new SkullStalker(g, { x: sp.x, z: sp.z, hp: S.health || 700, size: S.size || 1, speed: S.speed || 34, body: S.bodyColor || '#4a2a7a', bone: S.boneColor || '#e8e2d0', eye: S.eyeColor || '#3affff', name: String(S.name || 'SKULL STALKER').slice(0, 30) }); g.kaijus.push(k); }
        s.foes.push(k);
      }
    },
    goal: (g, s) => (s.wave === 0 ? 'Get ready...' : `WAVE ${s.wave} · enemies left: ${s.left + s.foes.filter((k) => !k.dead).length} · best: wave ${s.best}`),
    done: () => false, // a battle with NO END
    win: 'Infinity War never ends!',
  };

// MISSIONS 160 TO 170 (Patrick: "the rest is random"). Cooper, back in a mech, keeps KBS Infinite safe while Knife Head
// is still out there. One recipe makes them all: o.kaiju (a list of categories, they come through the hole in the wall),
// o.outcast (how many Outcast mechs drop in), o.captain (a big Outcast boss), o.secs (hold on that many seconds),
// o.sites (glowing spots to reach). Same recipe, different numbers: that is how game makers build lots of levels fast.
function p26(o) {
  return {
    title: o.title, brief: o.brief, win: o.win, part: 27, infinite: true, scouts: 0, startAt: () => new THREE.Vector3(0, 0, -300),
    start(g, s) {
      g.placeGiantWall(-900); s.bx = 40; g.breakGiantWall(s.bx);
      s.queue = [...(o.kaiju || []).map((c) => ['k', c]), ...[...Array(o.outcast || 0)].map(() => ['o', 0])];
      if (o.mixUp) s.queue.sort(() => Math.random() - 0.5);
      if (o.captain) s.queue.push(['c', 0]);
      s.foes = []; s.w = 3; s.t = 0; s.fin = false; s.got = 0;
      if (o.sites) s.sites = o.sites.map(([x, z]) => ({ x, z, b: g.addBeacon(x, z, '#ffd23a'), done: false }));
      if (o.say) g.nav.say('p26' + o.title, o.say, 3, 0);
      g.hud.alert(o.title.toUpperCase(), 3, true);
    },
    tick(g, s, dt) {
      s.t += dt; s.w -= dt;
      const alive = s.foes.filter((f) => !f.dead).length;
      if (s.queue.length && s.w <= 0 && alive < (o.alive || 2)) {
        const [kind, c] = s.queue.shift(); s.w = o.gap || 6;
        if (kind === 'k') { const k = new Kaiju(g, { cat: c, x: s.bx + (Math.random() - 0.5) * 80, z: -1000, from: 'ground' }); g.kaijus.push(k); s.foes.push(k); g.hud.alert(`CATEGORY ${c} THROUGH THE WALL!`, 2); }
        else if (kind === 'o') { s.foes.push(g.spawnOutcastMech(o.outcastHp || 900, OUTCAST.mechColor || '#b8202a')); g.hud.alert('OUTCAST MECH DROPPING IN!', 2); }
        else { // the Outcast Captain: a bigger, tougher Outcast mech
          const m = g.spawnOutcastMech(1000, '#3a3a44'); m.name = 'OUTCAST CAPTAIN'; m.boss = true;
          m.maxHp = m.hp = Math.round(Math.max(500, Math.min(10000, +ENERGY_SWORD.captainHealth || 2500)));
          m.sc *= 1.5; m.root.scale.setScalar(m.sc); m.radius *= 1.5; m.height *= 1.5; for (const h of m.hitCache) h.r *= 1.5;
          s.foes.push(m); g.hud.alert('THE OUTCAST CAPTAIN!', 4, true);
        }
        if (o.secs && !s.queue.length && !s.fin) s.queue.push(['k', o.streamCat || 1]); // keep them coming until the clock runs out
      }
      if (o.secs && !s.fin && s.t >= o.secs) { s.fin = true; s.queue = []; audio.play('uiBig'); g.hud.alert('YOU HELD ON!', 3, true); }
      if (s.sites) for (const st of s.sites) if (!st.done && Math.hypot(g.mech.pos.x - st.x, g.mech.pos.z - st.z) < 45) {
        st.done = true; s.got++; g.scene.remove(st.b); audio.play('uiBig'); g.hud.alert(`${o.siteName || 'SPOT'} ${s.got}/${s.sites.length}`, 2, true);
      }
    },
    goal: (g, s) => {
      const left = s.foes.filter((f) => !f.dead).length + s.queue.length;
      if (s.sites) return `${o.goalText || 'Reach the yellow lights'} (${s.got}/${s.sites.length})`;
      if (o.secs && !s.fin) return `Hold on! ${Math.ceil(o.secs - s.t)} seconds`;
      return `${o.goalText || 'Beat them all'} (${left} left)`;
    },
    done: (g, s) => {
      const clear = !s.queue.length && s.foes.every((f) => f.dead);
      if (s.sites) return s.got >= s.sites.length && (o.secs ? s.fin : true);
      if (o.secs) return s.fin && s.foes.every((f) => f.dead || f.cat <= 1);
      return clear && s.t > 3;
    },
    failed: () => null,
  };
}

// THE FINAL PART, UNKHON'S DEATH (Patrick: "Part 7, 8, 9 all together. The planet ships go to Unkhon and we fight
// in mechs"). It reuses the Reality's Calling mission makers (rHunt, rPercent, rWalk: Unkhon in the sky over Hundun,
// Gulpers, his fist, reality mechs on your side), and adds the Planet Ships high in the sky.
function planetShips(g, s) {
  const c = g.city.places.base, n = Math.max(1, Math.min(4, Math.round(+FINAL.planetShips) || 2));
  s.pships = [];
  for (let i = 0; i < n; i++) s.pships.push(g.makeSkyShip(c.x - 900 + i * 1200, 1100 + (i % 2) * 200, c.z - 1400 - (i % 2) * 500).g);
}
function shipBeams(g, s, at) { // the Planet Ships' giant guns fire down at Unkhon
  if (!s.pships || Math.random() > 0.25) return;
  const sh = s.pships[Math.floor(Math.random() * s.pships.length)], from = sh.position.clone().setY(sh.position.y - 120);
  let col = new THREE.Color('#7dffea'); try { col = new THREE.Color(FINAL.shipBeamColor); } catch (e) { /* keep */ }
  for (let i = 0; i <= 16; i++) g.fx.glow(from.clone().lerp(at, i / 16), col, 60, 0.15);
}
// Cooper 2.0's vision: a dreamy picture over the whole screen (planet 4547B, a crashed ship, and Cooper waving)
function visionOn() {
  const old = document.getElementById('kbs-vision'); if (old) old.remove();
  let col = '#b07dff'; try { col = new THREE.Color(CHAPTER9.visionColor).getStyle(); } catch (e) { /* keep */ }
  const d = document.createElement('div'); d.id = 'kbs-vision';
  d.style.cssText = `position:fixed;inset:0;z-index:50;pointer-events:none;background:radial-gradient(circle at 50% 45%, #2a0b06 0%, #120418 55%, ${col} 140%);display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 30px system-ui;color:#fff;letter-spacing:3px;text-shadow:0 0 12px ${col};animation:kbsv 1.5s ease-in-out infinite alternate`;
  d.innerHTML = `<style>@keyframes kbsv{from{filter:blur(1px) brightness(.9)}to{filter:blur(0) brightness(1.15)}}</style>
    <div style="position:relative;width:260px;height:260px;margin-bottom:28px">
      <div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 35% 35%, #ffb43a, #c8401a 45%, #3a0c06 80%);box-shadow:0 0 60px #ff6a2a"></div>
      <svg id="kbs-vision-cooper" viewBox="0 0 160 90" style="position:absolute;left:50px;top:120px;width:160px;height:90px;opacity:0;transition:opacity 1s">
        <polygon points="5,80 60,55 95,62 70,85" fill="#5a6470" stroke="#cfe" stroke-width="2"/><line x1="60" y1="55" x2="48" y2="38" stroke="#cfe" stroke-width="3"/>
        <circle cx="120" cy="40" r="7" fill="#ffe2b8"/><line x1="120" y1="47" x2="120" y2="68" stroke="#fff" stroke-width="4"/>
        <line x1="120" y1="68" x2="112" y2="84" stroke="#fff" stroke-width="4"/><line x1="120" y1="68" x2="128" y2="84" stroke="#fff" stroke-width="4"/>
        <line x1="120" y1="53" x2="108" y2="62" stroke="#fff" stroke-width="4"/><line x1="120" y1="53" x2="134" y2="34" stroke="#fff" stroke-width="4"><animate attributeName="x2" values="134;140;134" dur="0.6s" repeatCount="indefinite"/></line>
      </svg>
    </div>
    <div id="kbs-vision-text"></div>`;
  document.body.append(d);
}
// Chapter 9 on Planet 4547B: in your mech (mechHere), lava all around, the Planet Ships in the sky
function C9() { return { part: 29, pandora: true, p4547: true, mechHere: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null }; }
function c9Start(g, s) {
  const B = g.city.places.base;
  g.placeLava(Math.max(0, Math.min(40, Math.round(+PLANET_4547B.lavaPools) || 0)), [{ x: B.x, z: B.z, r: 260 }]);
  planetShips(g, s);
}
function safeSpot(g, x, z) { // move a spot out of the lava and onto dry land
  const lava = (g.lava && g.lava.pools) || [];
  for (let i = 0; i < 40; i++) {
    const wet = lava.find((q) => Math.hypot(q.x - x, q.z - z) < q.r + 60);
    if (!wet && g.city.groundAt(x, z) > 2) break;
    x += (Math.random() - 0.5) * 160; z += (Math.random() - 0.5) * 160;
  }
  return { x, z };
}
// THE KAIJU MECH's head: a kaiju skull with glowing eyes and a jaw that opens (km.jaw)
function kaijuHead(km, K) {
  const h = km.model.j.head; for (const ch of h.children) if (ch.isMesh || ch.isGroup) ch.visible = false;
  const skin = new THREE.MeshStandardMaterial({ color: K.jawColor || '#1a2a18', roughness: 0.7 }), tooth = new THREE.MeshStandardMaterial({ color: '#f4f0e0' });
  const eye = new THREE.MeshStandardMaterial({ color: '#000', emissive: K.eyeColor || '#ff3a1a', emissiveIntensity: 2.5 });
  const skull = new THREE.Group(); skull.position.set(0, 2, 0); skull.scale.setScalar(1.4); h.add(skull);
  const top = new THREE.Mesh(new THREE.BoxGeometry(11, 6, 15), skin); top.position.set(0, 3, 4); skull.add(top);
  for (const x of [-3.2, 3.2]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), eye); e.position.set(x, 4.5, 11.4); skull.add(e); }
  for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(1.2, 5, 6), skin); sp.position.set(0, 7 + (i % 2), 1 + i * 2.5); sp.rotation.x = -0.4; skull.add(sp); }
  const jaw = new THREE.Group(); jaw.position.set(0, 0, -2); skull.add(jaw);
  const low = new THREE.Mesh(new THREE.BoxGeometry(10, 2.5, 14), skin); low.position.set(0, -1, 7); jaw.add(low);
  for (let i = 0; i < 6; i++) for (const x of [-4, 4]) {
    const up = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.4, 5), tooth); up.position.set(x, -0.4, 2 + i * 2); up.rotation.x = Math.PI; top.add(up); up.position.y -= 3;
    const dn = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.4, 5), tooth); dn.position.set(x, 1.2, 1.5 + i * 2); jaw.add(dn);
  }
  km.jaw = jaw; jaw.rotation.x = 0.15;
}
// a small bunker: a concrete bump in the ground with a hatch and a light
function makeBunker(g, x, z) {
  const y = g.city.groundAt(x, z), grp = new THREE.Group(); grp.position.set(x, y, z);
  const con = new THREE.MeshStandardMaterial({ color: '#8a8a84', roughness: 0.9 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), con); dome.scale.y = 0.5; grp.add(dome);
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 1, 16), new THREE.MeshStandardMaterial({ color: '#4a4a50', metalness: 0.7 })); hatch.position.y = 8; grp.add(hatch);
  const light = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb43a' })); light.position.set(6, 7.4, 0); grp.add(light);
  g.scene.add(grp); return { x, y: y + 8, z, g: grp, light };
}
// the Cryo Bay inside a Planet Ship: a row of cold glowing pods, and somebody asleep in the middle one
function makeCryoRoom(g, x, y, z) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); g.scene.add(grp);
  const n = Math.max(1, Math.min(9, Math.round(+CRYO.pods) || 5));
  let ice = '#8ae8ff'; try { ice = new THREE.Color(CRYO.iceColor).getStyle(); } catch (e) { /* keep */ }
  const metal = new THREE.MeshStandardMaterial({ color: '#5a6470', metalness: 0.6, roughness: 0.5, fog: false });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(40 + n * 24, 2, 80), metal); floor.position.y = -1; grp.add(floor);
  const back = new THREE.Mesh(new THREE.BoxGeometry(40 + n * 24, 50, 2), new THREE.MeshStandardMaterial({ color: '#2a323a', fog: false })); back.position.set(0, 24, -20); grp.add(back); const backWall = back;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(40 + n * 24, 2, 80), new THREE.MeshStandardMaterial({ color: '#1a2026', fog: false })); roof.position.y = 48; grp.add(roof);
  for (let i = 0; i < 4; i++) { const strip = new THREE.Mesh(new THREE.BoxGeometry(40 + n * 24, 0.6, 1), new THREE.MeshBasicMaterial({ color: ice, fog: false })); strip.position.set(0, 46.5, -15 + i * 14); grp.add(strip); }
  const lamp = new THREE.PointLight(ice, 2.5, 200, 1.2); lamp.position.set(0, 30, 10); grp.add(lamp);
  const pods = [];
  for (let i = 0; i < n; i++) {
    const px = (i - (n - 1) / 2) * 24, pod = new THREE.Group(); pod.position.set(px, 0, -8); pod.rotation.x = -0.25; grp.add(pod);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7, 3, 20), metal); base.position.y = 1.5; pod.add(base);
    const cap = base.clone(); cap.position.y = 23; pod.add(cap);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 19, 20, 1, true), new THREE.MeshStandardMaterial({ color: ice, emissive: ice, emissiveIntensity: 0.6, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    glass.position.y = 12.5; pod.add(glass); const man = sleeper(i === Math.floor(n / 2) ? (CRYO.helmetColor || '#3a8aff') : ['#ff8a2a', '#e04a4a', '#ffd23a', '#7ae07a', '#c07dff', '#e8e8e8'][i % 6]); pod.add(man); pods.push({ glass, i, man, pod, cap }); // Patrick in the middle, and all the other pilots (Patrick: "Patrick and all the other pilots")
  }
  const mid = new THREE.Vector3(x, y, z - 8);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 0.6), new THREE.MeshStandardMaterial({ color: '#111', fog: false })); panel.position.set(0, 26.5, -1.2); grp.add(panel);
  const beat = new THREE.Mesh(new THREE.CircleGeometry(0.8, 12), new THREE.MeshBasicMaterial({ color: '#3aff7a', fog: false })); beat.position.set(0, 26.5, -0.85); grp.add(beat);
  return { g: grp, at: new THREE.Vector3(x, y, z), mid, pods, beat, back: backWall, panel };
}
function sleeper(helmetColor) { // a person standing asleep, arms crossed
  const man = new THREE.Group(), suit = new THREE.MeshStandardMaterial({ color: '#e8e8e0', fog: false });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 8, 2.2), suit); body.position.y = 8; man.add(body);
  for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(1.3, 5, 1.4), suit); leg.position.set(sd * 0.9, 2.5 + 3, 0); man.add(leg); }
  const arms = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 1.2), suit); arms.position.set(0, 9.6, 1.4); man.add(arms);
  let hc = '#3a8aff'; try { hc = new THREE.Color(helmetColor).getStyle(); } catch (e) { /* keep */ }
  const helm = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 12), new THREE.MeshStandardMaterial({ color: hc, fog: false })); helm.position.y = 14; man.add(helm);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.5), new THREE.MeshStandardMaterial({ color: '#0a1a2a', emissive: '#1a4a7a', fog: false })); visor.position.set(0, 14.2, 1.6); man.add(visor);
  man.position.y = 1.5; return man;
}
// a spiral galaxy made of thousands of little dots (THREE.Points)
function makeGalaxy(g, at, holo = false) {
  const n = Math.max(500, Math.min(12000, Math.round(+NEW_GALAXY.stars) || 4000));
  let cols = ['#c07dff', '#7dd8ff', '#ffb0e0']; if (Array.isArray(NEW_GALAXY.armColors) && NEW_GALAXY.armColors.length) cols = NEW_GALAXY.armColors;
  const arms = cols.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const arm = i % arms, r = Math.pow(Math.random(), 0.7) * 420, spin = r * 0.012, a = arm * (Math.PI * 2 / arms) + spin + (Math.random() - 0.5) * 0.5;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.sin(a) * r; pos[i * 3 + 2] = (Math.random() - 0.5) * 20 * (1 - r / 420);
    try { c.set(cols[arm]); } catch (e) { c.set('#ffffff'); } if (r < 60) c.set('#fff2c8');
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: holo ? 1.2 : 7, vertexColors: true, fog: false, transparent: true, opacity: holo ? 0.45 : 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  if (!holo) { const sky = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1600), new THREE.MeshBasicMaterial({ color: '#03030a', fog: false })); sky.position.set(at.x, at.y, at.z - 40); g.scene.add(sky); }
  pts.position.copy(at); pts.rotation.x = -0.45; g.scene.add(pts); return pts;
}
function ng(m, say) { // a mission in the new galaxy: the alien world, the Planet Ships overhead, no Unkhon in the sky
  const start = m.start; m.part = 29; m.unkhon = false;
  m.start = (g, s) => { start(g, s); planetShips(g, s); if (say) g.nav.say('ng' + m.title, say, 3, 0); g.hud.alert(m.title.toUpperCase(), 3, true); };
  return m;
}
// Chapter 10 on the Galaxy Zero planet (its own map: pandora.js theme gzero), in your mech, with Galaxy Zero in the sky
function GZ() { return { part: 30, pandora: true, gzero: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null }; }
function gzStart(g, s) {
  planetShips(g, s);
  const c = g.city.places.base; s.sky = makeGalaxy(g, new THREE.Vector3(c.x + 600, 1800, c.z - 3200)); s.sky.scale.setScalar(2.2);
}
function makeStalker(g, x, z, o = {}) { // one Skull Stalker, using Patrick's numbers unless o says something else
  const S = SKULL_STALKERS, at = safeSpot(g, x, z);
  const k = new SkullStalker(g, { x: at.x, z: at.z, hp: o.hp || Math.max(100, +S.health || 700), size: o.size || Math.max(0.5, Math.min(3, +S.size || 1)), speed: o.speed || Math.max(10, Math.min(80, +S.speed || 34)), body: o.body || S.bodyColor || '#4a2a7a', bone: S.boneColor || '#e8e2d0', eye: o.eye || S.eyeColor || '#3affff', name: String(o.name || S.name || 'SKULL STALKER').slice(0, 30) });
  g.kaijus.push(k); return k;
}
// Chapter 10 surprise missions (Patrick: "the rest is random"). o.kind is 'hunt', 'walk', 'survive' or 'boss'.
function gzMission(o) {
  const num = (v, lo, hi, d) => Math.max(lo, Math.min(hi, +v || d));
  return { title: o.title, ...GZ(), brief: o.brief, win: o.win, endTitle: o.endTitle,
    start(g, s) {
      gzStart(g, s); const c = g.city.places.base; s.list = []; s.sent = 0; s.w = 3; s.t = 0; s.fin = false;
      if (o.kind === 'walk') { s.sites = o.sites.map(([dx, dz]) => ({ x: c.x + dx, z: c.z + dz, beacon: g.addBeacon(c.x + dx, c.z + dz, o.color || '#ff3a5a'), done: false })); s.found = 0; }
      if (o.kind === 'boss') {
        const Q = STALKER_QUEEN;
        s.boss = makeStalker(g, c.x, c.z - 650, { name: String(Q.name || 'STALKER QUEEN').slice(0, 30), size: num(Q.size, 1, 6, 3), hp: num(Q.health, 500, 100000, 8000), speed: num(Q.speed, 5, 80, 24), body: Q.color || '#7a1a4a', eye: Q.eyeColor || '#ff3aff' });
        s.boss.biteDamage = num(Q.bite, 1, 500, 80); s.boss.cat = 4; s.list.push(s.boss);
      }
      if (o.say) g.nav.say('gz' + o.title, o.say, 3, 0);
      g.hud.alert(o.title.toUpperCase(), 3, true);
    },
    tick(g, s, dt) {
      s.t += dt; s.w -= dt;
      const me = g.pilot && !g.pilot.dead && !(g.mech && g.mech.piloted) ? g.pilot.pos : g.mech.pos;
      if (o.kind === 'walk') for (const st of s.sites) if (!st.done && Math.hypot(me.x - st.x, me.z - st.z) < 70) {
        st.done = true; s.found++; g.scene.remove(st.beacon); audio.play('uiBig');
        g.fx.ring({ x: st.x, y: g.city.groundAt(st.x, st.z) + 2, z: st.z }, 6, 110, 1, o.color || '#ff3a5a', 0.9);
        if (o.boom) g.fx.explosion(new THREE.Vector3(st.x, g.city.groundAt(st.x, st.z) + 6, st.z), 1.2);
        g.hud.alert(o.arrive[Math.min(s.found, o.arrive.length) - 1], 3, true);
        for (let i = 0; i < (o.pop || 2); i++) s.list.push(makeStalker(g, st.x + 150 * Math.sin(i * 3), st.z + 150 * Math.cos(i * 3)));
      }
      const alive = s.list.filter((k) => !k.dead).length;
      const more = o.kind === 'hunt' ? s.sent < o.n : o.kind === 'survive' ? s.t < o.secs : o.kind === 'walk' ? s.found < s.sites.length : !s.boss.dead;
      if (more && s.w <= 0 && alive < (o.kind === 'boss' ? 2 : o.alive || 3)) { // another Skull Stalker comes running
        s.w = o.every || 5; s.sent++; const a = Math.random() * 6.28;
        s.list.push(makeStalker(g, me.x + Math.sin(a) * 380, me.z + Math.cos(a) * 380));
      }
      if (o.kind === 'survive' && !s.fin && s.t >= o.secs) { s.fin = true; audio.play('uiBig'); g.hud.alert(o.doneText, 5, true); }
      if (o.kind === 'boss' && !s.fin && s.boss.dead) { s.fin = true; g.shake(1.6, s.boss.pos); g.hud.alert(o.doneText, 6, true); }
    },
    goal: (g, s) => {
      const dead = s.list.filter((k) => k.dead).length;
      if (o.kind === 'hunt') return `${o.goalText} (${Math.min(dead, o.n)}/${o.n})`;
      if (o.kind === 'survive') return s.t < o.secs ? `${o.goalText} (${Math.ceil(o.secs - s.t)} seconds)` : 'Beat the last Skull Stalkers';
      if (o.kind === 'walk') return s.found < s.sites.length ? `${o.goalText} (${s.found}/${s.sites.length})` : 'Beat the last Skull Stalkers';
      return s.boss.dead ? 'Beat the last Skull Stalkers' : `${o.goalText} (her weak spot is the SKULL)`;
    },
    done: (g, s) => {
      const clear = s.list.every((k) => k.dead);
      if (o.kind === 'hunt') return s.sent >= o.n && clear;
      if (o.kind === 'survive') return s.t >= o.secs && clear;
      if (o.kind === 'walk') return s.found >= s.sites.length && clear;
      return s.boss.dead && clear;
    },
    failed: () => null };
}
function fin(m, o = {}) { // add the Planet Ships to a mission
  const start = m.start, tick = m.tick;
  m.part = 28;
  m.start = (g, s) => { start(g, s); planetShips(g, s); if (o.say) g.nav.say('fin' + m.title, o.say, 3, 0); };
  m.tick = (g, s, dt) => { tick(g, s, dt); if (o.beams && g.giant && g.giant.g.visible) shipBeams(g, s, g.giant.g.getWorldPosition(new THREE.Vector3())); };
  return m;
}

// Part 5 helpers: every mission after 137 starts on foot next to the SS Manila wreck, with lava all around.
function P5() { return { part: 22, pandora: true, p4547: true, scouts: 0, startAt: (g) => g.city.places.base, failed: () => null }; }
function p5Start(g) {
  g.placeManilaWreck(); g.goOnFoot();
  const B = g.city.places.base, W = g.manilaScene.wreckAt;
  g.placeLava(Math.max(0, Math.min(40, Math.round(+PLANET_4547B.lavaPools) || 0)), [{ x: B.x, z: B.z, r: 200 }, { x: W.x, z: W.z, r: 260 }]);
}

// on-foot Part 5 missions. kind: walk (glowing spots), hunt (beat n crawlers), survive (a number climbs to 100%).
// bombs: the red Outcast ship drops bombs near you. far: the glowing spots are farther away.
function p5Foot(o) {
  const hunters = (s) => s.list.filter((a) => a.state === 'run').length;
  return { title: o.title, brief: o.brief, win: o.win, ...P5(),
    start(g, s) {
      p5Start(g);
      s.list = []; s.p = 0; s.w = 3; s.found = 0; s.fin = false;
      const p = g.pilot.pos, lava = (g.lava && g.lava.pools) || [];
      if (o.kind === 'walk') s.sites = [...Array(o.sites)].map((_, i) => {
        const a = i * (Math.PI * 2 / o.sites) + 0.4, d = (o.far ? 220 : 120) + i * 50; let x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
        for (const q of lava) if (Math.hypot(q.x - x, q.z - z) < q.r + 10) { x += q.r + 25; } // never put a spot inside the lava
        return { x, z, beacon: g.addBeacon(x, z, o.color), done: false };
      });
    },
    tick(g, s, dt) {
      const p = g.pilot; if (!p || p.dead) return;
      s.w -= dt;
      if (o.kind === 'hunt' && s.w <= 0 && s.list.length < o.n && hunters(s) < (o.alive || 3)) { s.w = 2; g.spawnHunters(1, p.pos, s.list); }
      if (o.kind === 'survive' && !s.fin) {
        if (s.w <= 0) { s.w = o.every || 6; g.spawnHunters(o.per || 2, p.pos, s.list); }
        if (o.bombs) { s.bt = (s.bt || 3) - dt; if (s.bt <= 0) { s.bt = 2.5; const a = Math.random() * 6.28, d = 25 + Math.random() * 140; g.moonStrike(p.pos.x + Math.sin(a) * d, p.pos.z + Math.cos(a) * d); } }
        s.p = Math.min(1, s.p + dt / (o.secs || 60));
        if (s.p >= 1) { s.fin = true; audio.play('uiBig'); g.hud.alert(`${o.goalText.toUpperCase()}: DONE!`, 4, true); }
      }
      if (s.sites) for (const st of s.sites) if (!st.done && Math.hypot(p.pos.x - st.x, p.pos.z - st.z) < 22) {
        st.done = true; s.found++; g.scene.remove(st.beacon); audio.play('uiBig');
        g.fx.ring({ x: st.x, y: g.city.groundAt(st.x, st.z) + 2, z: st.z }, 4, 60, 0.8, '#fff2a8', 0.9);
        g.spawnHunters(o.per || 1, p.pos, s.list);
        if (s.found === s.sites.length && o.reveal) { g.hud.alert('SIGNAL FOUND!', 4, true); g.nav.say('p5reveal', o.reveal, 3, 0); }
      }
    },
    goal: (g, s) => {
      if (o.kind === 'hunt') return `${o.goalText} (${s.list.length - hunters(s)}/${o.n})`;
      if (o.kind === 'survive') return s.fin ? 'Beat the crawlers that are left' : `${o.goalText} (${Math.floor(s.p * 100)}%)`;
      return s.found < s.sites.length ? `${o.goalText} (${s.found}/${s.sites.length})` : 'Beat the crawlers that are left';
    },
    done: (g, s) => {
      const clear = hunters(s) === 0;
      if (o.kind === 'hunt') return s.list.length >= o.n && clear;
      if (o.kind === 'survive') return s.fin && clear;
      return s.found >= s.sites.length && clear;
    } };
}

// Chapter 3's sky: the Moon is already in pieces and the Star Destroyers are gone; all seven planets are up and awake.
function planetSky(g) {
  if (g.skyShips) g.skyShips.visible = false;
  if (g.moonBall) g.moonBall.visible = false;
  g.wakePlanets(MOON_SHOT.planetEyeColor);
  if (g.planets) for (const q of g.planets) q.t = 5;
}

// ---------------- little mission makers for missions 99-116 (Reality's Calling part 3, on Earth)
function P3(o) {
  return { part: 20, unkhon: !!o.unkhon, scouts: helpers(), scoutPower: 1, allyFrames: ['titan', 'ranger', 'scout'], allies: ['uber', 'tank'],
    reality: { total: helpers(), small: smalls() }, title: o.title, brief: o.brief, win: o.win, failed: () => null };
}
function p3Start(g, s, o) {
  s.k0 = g.stats.kills; s.b0 = g.stats.stars || 0; s.w = 4; s.sent = 0; s.rock = 8; s.at = null; s.t = 0;
  if (o.friendZilla) { const z = g.spawnStarzilla(true); z.picky = false; g.hud.alert('STARZILLA IS ON OUR SIDE!', 5, true); }
}
// send kaiju (or Unkhon's Gulpers) one after another
function p3Wave(g, s, dt, o) {
  if (o.fist || o.bolt) rWave(g, s, dt, { fist: o.fist, bolt: o.bolt, total: 0.5 });
  s.w -= dt;
  if (s.w > 0 || living(g).length >= (o.alive || 2) || (o.n && s.sent >= o.n)) return;
  s.w = 8; s.sent++;
  if (o.gulpers) g.spawnGulper(o.cat || 3); else g.queueKaiju(o.cat || Math.min(4, 2 + (s.sent % 3)));
}
const p3Count = (g, s, o) => (o.gulpers ? (g.stats.stars || 0) - s.b0 : g.stats.kills - s.k0);
function p3Hunt(o) {
  return { ...P3(o),
    start(g, s) { p3Start(g, s, o); },
    tick(g, s, dt) { p3Wave(g, s, dt, o); if (!s.fin && s.sent >= o.n && p3Count(g, s, o) >= o.n) { s.fin = true; if (o.end) o.end(g, s); } },
    goal: (g, s) => `${o.goalText} (${Math.min(o.n, p3Count(g, s, o))}/${o.n})`,
    done: (g, s) => s.sent >= o.n && p3Count(g, s, o) >= o.n && noneComing(g) };
}
// stay alive (and keep kaiju back) while a number climbs to 100%
function p3Survive(o) {
  return { ...P3(o),
    start(g, s) { p3Start(g, s, o); s.p = 0; if (o.begin) o.begin(g, s); },
    tick(g, s, dt) {
      if (s.fin) return;
      p3Wave(g, s, dt, { alive: 2 });
      if (o.meteors) { s.mt = (s.mt || 3) - dt; if (s.mt <= 0) { s.mt = 2.5; const m = g.mech.pos, a = Math.random() * 6.28, d = 60 + Math.random() * 300; g.moonStrike(m.x + Math.sin(a) * d, m.z + Math.cos(a) * d); } }
      s.p = Math.min(1, s.p + dt / o.secs);
      if (o.each) o.each(g, s, s.p);
      if (s.p >= 1) { s.fin = true; audio.play('uiBig'); g.hud.alert(o.doneText, 5, true); }
    },
    goal: (g, s) => (s.fin ? 'Beat what is left' : `${o.goalText} (${Math.floor((s.p || 0) * 100)}%)`),
    done: (g, s) => s.fin && noneComing(g) };
}
// walk (or fly) to glowing beams around you. onFoot: you have to get out of the mech (press F) to count
function p3Walk(o) {
  return { ...P3(o),
    start(g, s) {
      p3Start(g, s, o); const m = g.mech.pos; s.found = 0;
      s.sites = [...Array(o.sites)].map((_, i) => { const a = i * (Math.PI * 2 / o.sites) + 0.5, d = o.onFoot ? 90 + i * 40 : 320 + i * 120; const x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d; return { x, z, beacon: g.addBeacon(x, z, o.color), done: false }; });
    },
    tick(g, s, dt) {
      const who = g.pilot && !g.pilot.dead ? g.pilot.pos : o.onFoot ? null : g.mech.pos;
      if (who) for (const st of s.sites) if (!st.done && Math.hypot(who.x - st.x, who.z - st.z) < (o.onFoot ? 20 : 70)) {
        st.done = true; s.found++; g.scene.remove(st.beacon); audio.play('uiBig');
        g.fx.ring({ x: st.x, y: g.city.groundAt(st.x, st.z) + 2, z: st.z }, 6, 110, 1, '#fff2a8', 0.9);
        if (!o.onFoot) { s.sent++; g.queueKaiju(3); }
      }
    },
    goal: (g, s) => (s.found < s.sites.length ? `${o.goalText} (${s.found}/${s.sites.length})` : (o.onFoot && !g.mech.piloted ? 'Climb back in (F)' : 'Beat what is left')),
    done: (g, s) => s.found >= s.sites.length && noneComing(g) && (!o.onFoot || g.mech.piloted) };
}
// one big boss. survive: if it cannot be hurt, stay alive this many seconds. flee: it runs away after this many seconds or at half health
function p3Boss(o) {
  return { ...P3(o),
    start(g, s) { p3Start(g, s, o); },
    tick(g, s, dt) {
      s.t += dt;
      if (!s.boss && s.t >= 4) { s.boss = o.make(g); g.nav.say('p3boss', o.bossLine || `Here comes ${s.boss.name}!`, 3, 0); }
      const b = s.boss; if (!b || s.over) return;
      if (b.dead) { s.over = true; if (!b.spider) for (const k of g.kaijus) if (k.spider && !k.dead) g.spiderDigs(k); return; }
      if (o.flee && (s.t - 4 >= o.flee || b.hp <= b.maxHp * 0.5)) { g.flyAway(b, o.fleeText || `${b.name} RAN AWAY!`); s.over = true; for (const k of g.kaijus) if (k.spider && !k.dead) g.spiderDigs(k); return; } // a spider left behind digs away too
      if (b.spider && b.unstoppable && s.t - 4 >= (o.survive || 60)) { g.spiderDigs(b); s.over = true; }
    },
    goal: (g, s) => { const b = s.boss; if (!b) return 'Something is coming...'; if (s.over) return 'Beat what is left'; if (b.unstoppable && b.spider) return `It is UNSTOPPABLE! Survive (${Math.max(0, Math.ceil((o.survive || 60) - (s.t - 4)))})`; return `Fight ${b.name}`; },
    done: (g, s) => !!s.over && noneComing(g) };
}

// ---------------- PART 4 mission makers (the Ring Moon)
const P4_MECH = 'kbs.p4.mech';
const p4Built = () => { try { return !!localStorage.getItem(P4_MECH); } catch (e) { return false; } };
// what every Part 4 mission sets up. needsMech: only open after you build your mech (mission 133)
function P4(needsMech) {
  return { part: 21, pandora: true, ringmoon: true, scouts: 0, reality: null, needsMech: !!needsMech, startAt: (g) => g.city.places.base };
}
function p4Wrap(m) { // every Part 4 mission: the crashed ship is still there
  const st = m.start; m.start = (g, s) => { g.placeWreck(); st(g, s); }; return m;
}
// on-foot missions. kind: walk (glowing spots), hunt (beat n aliens), survive (a number climbs to 100%), trek (walk to the wreck)
function p4Foot(o) {
  const secs = () => (typeof o.secs === 'function' ? o.secs() : o.secs || 60);
  const hunters = (s) => s.list.filter((a) => a.state === 'run').length;
  return { title: o.title, brief: o.brief, win: o.win, ...P4(false), failed: () => null,
    start(g, s) {
      g.placeWreck(); g.goOnFoot();
      s.list = []; s.p = 0; s.w = 3; s.found = 0; s.fin = false;
      const p = g.pilot.pos;
      if (o.friendZilla) { const z = g.spawnStarzilla(true); z.picky = false; g.hud.alert('STARZILLA IS HERE TO HELP!', 5, true); }
      // Patrick: "And evil tripods are searching for you, even not in the mech." Stay out of their search lights!
      const nT = Math.max(0, Math.min(5, Math.round(+RING_MOON.tripods) || 0));
      for (let i = 0; i < nT; i++) { const a = Math.random() * 6.28, d = 450 + i * 120; g.spawnAwake('attacker', p.x + Math.sin(a) * d, p.z + Math.cos(a) * d); }
      // Patrick: "And some tripods are giant, bigger than a mech."
      const nG = Math.max(0, Math.min(3, Math.round(+RING_MOON.giants) || 0));
      const gs = Math.max(1.5, Math.min(5, +RING_MOON.giantSize || 3));
      TRIPODS.searcher.size = gs; TRIPODS.searcher.hull = gs * 0.85;
      for (let i = 0; i < nG; i++) { const a = Math.random() * 6.28, d = 750 + i * 150; g.spawnAwake('searcher', p.x + Math.sin(a) * d, p.z + Math.cos(a) * d); }
      if (nG) setTimeout(() => g.nav.say('p4giant', 'Oh no. That is a GIANT tripod, way bigger than a mech. Its light can see really far. Stay hidden!', 3, 0), 9000);
      if (nT) setTimeout(() => g.nav.say('p4tripod', 'Careful! EVIL TRIPODS are searching for you with their lights. Do not let the light find you!', 3, 0), 4000);
      if (o.kind === 'walk') s.sites = [...Array(o.sites)].map((_, i) => { const a = i * (Math.PI * 2 / o.sites) + 0.4, d = 110 + i * 45; const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; return { x, z, beacon: g.addBeacon(x, z, o.color), done: false }; });
      if (o.kind === 'trek') { const w = g.crashScene.wreckAt; s.sites = [{ x: w.x - 300, z: w.z - 300, beacon: g.addBeacon(w.x - 300, w.z - 300, o.color), done: false }]; }
    },
    tick(g, s, dt) {
      const p = g.pilot; if (!p || p.dead) return;
      s.w -= dt;
      if (o.kind === 'hunt') { if (s.w <= 0 && s.list.length < o.n && hunters(s) < (o.alive || 3)) { s.w = 2; g.spawnHunters(1, p.pos, s.list); } }
      if (o.kind === 'survive' && !s.fin) {
        if (s.w <= 0) { s.w = o.every || 6; g.spawnHunters(o.per || 2, p.pos, s.list); }
        if (o.meteors) { s.mt = (s.mt || 3) - dt; if (s.mt <= 0) { s.mt = 3; const a = Math.random() * 6.28, d = 30 + Math.random() * 200; g.moonStrike(p.pos.x + Math.sin(a) * d, p.pos.z + Math.cos(a) * d); } }
        s.p = Math.min(1, s.p + dt / secs());
        if (s.p >= 1) {
          s.fin = true; audio.play('uiBig');
          if (o.build) { // YOUR NEW MECH (Patrick: "eventually you need to make a mech")
            try { localStorage.setItem(P4_MECH, '1'); } catch (e) { /* storage blocked */ }
            const m = g.mech; delete m.takeDamage; m.wrecked = false; m.root.visible = true; m.hp = m.maxHp;
            m.setPosition(p.pos.x + 40, g.city.groundAt(p.pos.x + 40, p.pos.z), p.pos.z);
            g.fx.flash(m.pos.clone().setY(m.pos.y + 40), '#8ad8ff', 30000, 1); g.fx.ring(m.pos.clone().setY(m.pos.y + 2), 10, 200, 1, '#8ad8ff', 0.9);
            g.hud.alert('YOUR NEW MECH IS READY! PRESS F TO CLIMB IN!', 6, true);
          } else g.hud.alert(`${o.goalText.toUpperCase()}: DONE!`, 4, true);
        }
      }
      if (s.sites) for (const st of s.sites) if (!st.done && Math.hypot(p.pos.x - st.x, p.pos.z - st.z) < (o.kind === 'trek' ? 120 : 22)) {
        st.done = true; s.found++; g.scene.remove(st.beacon); audio.play('uiBig');
        g.fx.ring({ x: st.x, y: g.city.groundAt(st.x, st.z) + 2, z: st.z }, 4, 60, 0.8, '#fff2a8', 0.9);
        g.spawnHunters(o.per || 1, p.pos, s.list);
        if (s.found === s.sites.length && o.reveal) { g.hud.alert('NOW WE KNOW!', 4, true); g.nav.say('p4reveal', o.reveal, 3, 0); }
      }
      if (o.kind === 'trek') { s.w2 = (s.w2 || 8) - dt; if (s.w2 <= 0 && !s.found) { s.w2 = 10; g.spawnHunters(o.per || 2, p.pos, s.list); } }
    },
    goal: (g, s) => {
      if (o.kind === 'hunt') return `${o.goalText} (${s.list.length - hunters(s)}/${o.n})`;
      if (o.kind === 'survive') return s.fin ? (o.build && !g.mech.piloted ? 'Press F to climb in!' : 'Beat the aliens that are left') : `${o.goalText} (${Math.floor(s.p * 100)}%)`;
      if (s.found < s.sites.length) return o.kind === 'trek' ? `${o.goalText} (follow the smoke!)` : `${o.goalText} (${s.found}/${s.sites.length})`;
      return 'Beat the aliens that are left';
    },
    done: (g, s) => {
      const clear = hunters(s) === 0;
      if (o.kind === 'hunt') return s.list.length >= o.n && clear;
      if (o.kind === 'survive') return s.fin && clear && (!o.build || g.mech.piloted);
      return s.found >= s.sites.length && clear;
    } };
}
