// TALK TO ATLES (Patrick, 2026-12-06, Part 5): "a new nav, and this one you could talk to". Press T (or tap TALK) and
// pick a question. Atles answers out loud, using what is really happening in the game right now.
import { PLANET_4547B } from '../patrick.js';

const JOKES = [
  'Why did the tripod go to school? To get a little taller. It only has three legs to stand on!',
  'What do you call a lava pool that tells jokes? A hot-head!',
  'Why do spaceships never get lost? They always take the star-cut!',
  'What is a kaiju\'s favorite snack? Sky-scrapers with extra cheese!',
  'Why did the robot cross the road? It was programmed by a chicken!',
];

export class TalkMenu {
  constructor(game) {
    this.game = game;
    const el = this.el = document.createElement('div');
    el.id = 'talk';
    el.style.cssText = 'position:fixed;left:18px;bottom:160px;display:none;flex-direction:column;gap:6px;z-index:40;';
    document.body.appendChild(el);
    const btn = this.btn = document.createElement('button');
    btn.textContent = 'TALK (T)';
    btn.style.cssText = 'position:fixed;left:18px;bottom:112px;z-index:40;padding:10px 16px;font:600 13px sans-serif;letter-spacing:0.15em;color:#fff;background:rgba(20,40,60,0.85);border:1px solid #38d8ff;border-radius:8px;display:none;';
    btn.onclick = (e) => { e.stopPropagation(); this.toggle(); };
    document.body.appendChild(btn);
  }

  name() { return String(PLANET_4547B.navigator || 'Atles'); }

  setVisible(on) { this.btn.style.display = on ? 'block' : 'none'; if (!on) this.close(); }

  toggle() { if (this.el.style.display === 'flex') this.close(); else this.open(); }

  close() { this.el.style.display = 'none'; }

  open() {
    const g = this.game;
    if (g.app && g.app.input && g.app.input.unlock) g.app.input.unlock(); else if (document.pointerLockElement) document.exitPointerLock();
    this.el.innerHTML = '';
    const qs = [['Where am I?', () => this.where()], ['What do I do?', () => this.what()], ['Is it safe here?', () => this.safe()], [`Who are you, ${this.name()}?`, () => this.who()], ['Tell me a joke!', () => JOKES[(Math.random() * JOKES.length) | 0]]];
    for (const [q, answer] of qs) {
      const b = document.createElement('button');
      b.textContent = q;
      b.style.cssText = 'text-align:left;padding:9px 14px;font:600 14px sans-serif;color:#fff;background:rgba(20,40,60,0.9);border:1px solid #38d8ff;border-radius:8px;cursor:pointer;';
      b.onclick = (e) => { e.stopPropagation(); this.close(); g.nav.start({ key: 'talk', text: answer(), priority: 5, at: performance.now() / 1000 }); };
      this.el.appendChild(b);
    }
    this.el.style.display = 'flex';
  }

  where() {
    const g = this.game, p = g.pilot, W = g.manilaScene && g.manilaScene.wreckAt;
    let s = `We are on ${String(PLANET_4547B.name || 'Planet 4547B')}. It is a lot like Earth: grass, trees and a blue sea. But it has a LOT of lava.`;
    if (p && W) s += ` The wreck of the ${String(PLANET_4547B.shipName || 'SS Manila')} is ${Math.round(Math.hypot(W.x - p.pos.x, W.z - p.pos.z))} steps away. Look for the smoke.`;
    return s;
  }

  what() {
    const g = this.game, M = g.mission;
    let goal = ''; try { goal = M && M.goal ? M.goal(g, g.ms.s) : ''; } catch (e) { goal = ''; }
    return goal ? `Right now: ${goal}. You can do it, ${String(PLANET_4547B.soldier || 'Cooper')}!` : 'Stay alive, and stay close to me!';
  }

  safe() {
    const g = this.game, p = g.pilot;
    if (!p) return 'Hold on, we are still crashing!';
    const L = g.lava && g.lava.pools.length ? Math.min(...g.lava.pools.map((q) => Math.hypot(q.x - p.pos.x, q.z - p.pos.z) - q.r)) : Infinity;
    if (L < 15) return 'NO! You are right next to lava! Move away from the glowing orange ground!';
    if (L < 80) return `Careful. There is lava only ${Math.round(L)} steps away.`;
    return `It is safe right here. The closest lava is ${Number.isFinite(L) ? Math.round(L) : 'far'} steps away.`;
  }

  who() {
    return `I am ${this.name().toUpperCase()}, the navigator of the ${String(PLANET_4547B.shipName || 'SS Manila')}. I came out of the crash in your helmet. You can talk to me any time: just press T, or tap TALK. Oh, and you have a JUMP KIT from the escape pod: jump, then press jump again in the air to rocket up!`;
  }
}
