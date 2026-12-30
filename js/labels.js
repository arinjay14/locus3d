// Labels tied to a point in the scene. Each is a dot; the text opens on hover, on keyboard focus or on tap. A click pins it open.
// Open labels keep clear of each other, of the buttons on top and of the view cube.
import { Vector3 } from 'three';

export const GRADE = { stated: 'In the papers', calculated: 'Calculated', assumed: 'Assumed', changed: 'Changed by you' };
const SPOTS = [[34, -46], [34, -86], [44, -8], [34, 28], [60, -124], [-1, -46], [44, 64], [-1, -92], [-1, 14], [80, -160], [-1, 58], [70, 100]];          // -1: on the other side of the point
const svg = n => document.createElementNS('http://www.w3.org/2000/svg', n), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Labels {
  // changed: called when something has to be drawn again. ceiling: height in px taken by the buttons on top
  constructor(host, changed = () => { }, ceiling = () => 0) {
    this.box = document.createElement('div'); this.box.className = 'labels'; this.svg = svg('svg'); this.box.appendChild(this.svg); host.appendChild(this.box);
    this.L = []; this.all = false; this.changed = changed; this.ceiling = ceiling;
    addEventListener('keydown', e => { if (e.key === 'Escape' && this.L.some(l => l.pin)) { this.L.forEach(l => l.pin = false); this.changed(); } });
  }
  drop(l) { clearTimeout(l.timer); l.el.remove(); l.line.remove(); l.pt?.remove(); }
  clear() { this.L.forEach(l => this.drop(l)); this.L = []; }
  remove(id) { const many = id.endsWith('*'), key = many ? id.slice(0, -1) : id; this.L = this.L.filter(l => { const hit = many ? String(l.id).startsWith(key) : l.id === id; if (hit) this.drop(l); return !hit; }); }
  openAll(on) { this.all = on; this.changed(); }

  add(l) {
    const el = l.el = document.createElement('div'); el.className = `tag ${l.plain ? 'plain' : 'g-' + l.grade}${l.party ? ' party-' + l.party : ''}`; el.append(document.createElement('b'), document.createElement('span')); el.children[0].textContent = l.title; el.children[1].textContent = l.sub || ''; if (l.grade && !l.plain) el.title = GRADE[l.grade];
    l.line = svg('polyline'); if (l.party) l.line.classList.add('party-' + l.party); this.svg.appendChild(l.line); this.box.appendChild(el); l.x = l.y = null;
    if (!l.plain) {
      const p = l.pt = document.createElement('button'), hot = (on, wait = 0) => { clearTimeout(l.timer); l.timer = setTimeout(() => { l.hot = on; p.setAttribute('aria-expanded', !!(l.hot || l.pin)); this.changed(); }, wait); };
      p.className = 'pt' + (l.party ? ' party-' + l.party : ''); p.setAttribute('aria-label', [l.title, l.sub].filter(Boolean).join(', ')); p.setAttribute('aria-expanded', 'false');
      for (const x of [p, el]) { x.onpointerenter = e => { if (e.pointerType !== 'touch') hot(true); }; x.onpointerleave = e => { if (e.pointerType !== 'touch') hot(false, 160); }; }
      p.onfocus = () => { if (p.matches(':focus-visible')) hot(true); }; p.onblur = () => hot(false); p.onclick = () => { l.pin = !l.pin; p.setAttribute('aria-expanded', l.pin); this.changed(); if (l.pin) l.click?.(); }; if (l.click) { el.classList.add('go'); el.onclick = () => l.click(); }
      this.box.appendChild(p);
    }
    this.L.push(l); this.L.sort((a, b) => b.pri - a.pri); return l;
  }

  // puts every dot on its point and every open label beside it. True while a label is still gliding into place
  layout(cam, w, h, t) {
    if (!cam) { this.box.style.visibility = 'hidden'; return false; }
    this.box.style.visibility = ''; const v = new Vector3(), used = [], top = this.ceiling() + 6; let moving = false;
    for (const l of this.L) {
      let ok = (l.from == null || t >= l.from) && (!l.when || l.when()) && (!this.few || this.all || l.plain || l.pin || this.few(l)); if (ok) { v.copy(l.at()).project(cam); ok = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02; }
      const ax = (v.x + 1) / 2 * w, ay = (1 - v.y) / 2 * h, open = ok && (l.plain || this.all || l.hot || l.pin); if (l.pt) { l.pt.style.display = ok ? '' : 'none'; if (ok) l.pt.style.transform = `translate(${ax.toFixed(1)}px,${ay.toFixed(1)}px)`; }
      l.el.style.display = open ? '' : 'none'; l.line.style.display = open && !l.plain ? '' : 'none'; if (!open) { l.x = null; continue; }
      if (l.live) { const s = l.live(t); if (s !== l.last) { l.el.children[1].textContent = l.last = s; l.bw = 0; } } const bw = l.bw ||= l.el.offsetWidth, bh = l.bh ||= l.el.offsetHeight;
      if (l.plain) { l.el.style.transform = `translate(${ax - bw / 2}px,${ay - bh / 2}px)`; continue; }
      const right = ax > w * .62 ? true : ax < w * .38 ? false : l.right ??= ax > w / 2; l.right = right; let best = null;
      for (const [sx, dy] of SPOTS) { const dx = sx < 0 ? -34 - bw : sx, x = right ? ax + dx : ax - dx - bw, y = ay + dy, bad = x < 6 || x + bw > w - 6 || y < top || y + bh > h - 6 || (x + bw > w - 96 && y < 96), over = used.filter(u => x < u.x + u.w + 5 && x + bw + 5 > u.x && y < u.y + u.h + 4 && y + bh + 4 > u.y).length, far = l.x == null ? 0 : Math.hypot(x - ax - l.ox, y - ay - l.oy) / 260, c = over * 5 + (bad ? 4 : 0) + far + Math.hypot(dx, dy) / 900; if (!best || c < best.c) best = { x, y, c }; }
      best.x = clamp(best.x, 6, Math.max(6, w - bw - 6)); best.y = clamp(best.y, top, Math.max(top, h - bh - 6));
      if (l.x == null) { l.x = best.x; l.y = best.y; } else { l.x += (best.x - l.x) * .28; l.y += (best.y - l.y) * .28; if (Math.abs(best.x - l.x) + Math.abs(best.y - l.y) > .6) moving = true; }
      l.ox = best.x - ax; l.oy = best.y - ay; used.push({ x: best.x, y: best.y, w: bw, h: bh }); l.el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`;
      const ex = l.x > ax ? l.x : l.x + bw < ax ? l.x + bw : clamp(ax, l.x, l.x + bw), ey = l.y + bh / 2, kx = l.x > ax ? ex - 12 : l.x + bw < ax ? ex + 12 : ex; l.line.setAttribute('points', `${ax.toFixed(1)},${ay.toFixed(1)} ${kx.toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`);
    }
    return moving;
  }
}
