// A free camera for the scene. It is not tied to one point: a drag turns round the place under the pointer, the wheel moves toward it,
// a right drag, a Shift drag or two fingers slide along the ground, and the arrow or W A S D keys walk. Q and E go down and up. A double click flies to a place.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), LOW = .35, HIGH = 95, FAR = 170;
export class Roam extends THREE.EventDispatcher {
  constructor(cam, dom, hit) {          // hit(x, y): the place under a point of the picture (-1 to 1), or null
    super(); this.cam = cam; this.dom = dom; this.hit = hit; this.target = V(); this.enabled = true; this.home = V(); this.p = new Map(); this.keys = new Set(); this.spin = [0, 0]; this.pivot = null; dom.style.touchAction = 'none'; dom.tabIndex = 0;
    dom.addEventListener('contextmenu', e => e.preventDefault()); dom.addEventListener('pointerdown', e => this.down(e)); dom.addEventListener('pointermove', e => this.move(e)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) dom.addEventListener(t, e => { this.p.delete(e.pointerId); this.two = null; if (!this.p.size) dom.style.cursor = ''; });
    dom.addEventListener('wheel', e => { if (!this.enabled) return; e.preventDefault(); this.dispatchEvent({ type: 'start' }); const [x, y] = this.at(e); this.toward(x, y, Math.min(.35, Math.max(-.5, -e.deltaY * (e.deltaMode ? .03 : .0016)))); }, { passive: false });
    dom.addEventListener('dblclick', e => { if (!this.enabled) return; const h = this.hit(...this.at(e)); if (h) this.dispatchEvent({ type: 'fly', to: h }); });
    addEventListener('keydown', e => { if (!this.enabled || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || !dom.clientWidth || dom.closest('[hidden]')) return; const k = this.key(e); if (!k) return; if (!this.keys.size) this.dispatchEvent({ type: 'start' }); this.keys.add(k); e.preventDefault(); this.change(); });
    addEventListener('keyup', e => { const k = this.key(e); if (k) this.keys.delete(k); }); addEventListener('blur', () => this.keys.clear());
  }
  key(e) { return { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyQ: 'd', KeyE: 'u' }[e.code]; }
  at(e) { const r = this.dom.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; }
  change() { this.dispatchEvent({ type: 'change' }); }
  get reach() { return Math.min(60, Math.max(1.5, this.cam.position.distanceTo(this.target))); }
  down(e) { if (!this.enabled) return; this.dom.focus({ preventScroll: true }); this.dom.setPointerCapture(e.pointerId); this.p.set(e.pointerId, [e.clientX, e.clientY]); this.dispatchEvent({ type: 'start' }); this.spin = [0, 0]; this.slide = e.button === 2 || e.button === 1 || e.shiftKey; this.dom.style.cursor = this.slide ? 'move' : 'grabbing'; const h = this.hit(...this.at(e)); this.pivot = h && h.distanceTo(this.cam.position) < 80 ? h : this.ahead(Math.min(25, this.reach)); this.two = null; }
  move(e) {
    const o = this.p.get(e.pointerId); if (!o || !this.enabled) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; this.p.set(e.pointerId, [e.clientX, e.clientY]);
    if (this.p.size === 2) { const [a, b] = [...this.p.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (this.two) { this.pan(m[0] - this.two.m[0], m[1] - this.two.m[1]); const r = this.dom.getBoundingClientRect(); this.toward((m[0] - r.left) / r.width * 2 - 1, 1 - (m[1] - r.top) / r.height * 2, (d - this.two.d) / 260); } this.two = { d, m }; return; }
    if (this.slide) return this.pan(dx, dy); const k = 2.6 / Math.max(320, this.dom.clientHeight); this.spin = [-dx * k, -dy * k]; this.turn(...this.spin);
  }
  ahead(d) { return this.cam.getWorldDirection(V()).multiplyScalar(d).add(this.cam.position); }
  // turn the camera round the chosen place. What is under the pointer stays under the pointer, so the picture never jumps to a centre
  turn(yaw, pitch) { const c = this.cam, P = this.pivot || this.target, f = c.getWorldDirection(V()), up = Math.asin(Math.min(1, Math.max(-1, f.y))), side = V().crossVectors(f, UP).normalize(), want = Math.min(1.2, Math.max(-1.553, up + pitch)), q = new THREE.Quaternion().setFromAxisAngle(UP, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(side, want - up)), n = c.position.clone().sub(P).applyQuaternion(q).add(P); if (n.y < LOW) n.y = LOW; f.applyQuaternion(q).normalize(); const d = this.reach; c.position.copy(n); this.keep(); this.target.copy(c.position).addScaledVector(f, d); c.lookAt(this.target); this.change(); }
  pan(dx, dy) { const c = this.cam, d = Math.max(3, c.position.distanceTo(this.pivot || this.target)), k = 2 * d * Math.tan(c.fov * Math.PI / 360) / Math.max(1, this.dom.clientHeight), f = c.getWorldDirection(V()), side = V().crossVectors(f, UP).normalize(), go = V().crossVectors(UP, side).normalize(), tilt = Math.max(.35, Math.abs(f.y)); this.shift(side.multiplyScalar(-dx * k).add(go.multiplyScalar(dy * k / tilt))); }
  toward(x, y, k) { const c = this.cam, h = this.hit(x, y) || this.ahead(25), d = h.clone().sub(c.position), L = d.length(); if (k > 0 && L < 1.6) return; const s = d.multiplyScalar(k * Math.min(1, 30 / L)); const n = c.position.clone().add(s); if (n.y < LOW) s.y = LOW - c.position.y; this.shift(s); }
  shift(s) { const o = this.cam.position.clone(); this.cam.position.add(s); this.keep(); this.target.add(this.cam.position).sub(o); this.change(); }
  keep() { const p = this.cam.position; p.y = Math.min(HIGH, Math.max(LOW, p.y)); const d = Math.hypot(p.x - this.home.x, p.z - this.home.z); if (d > FAR) { p.x = this.home.x + (p.x - this.home.x) * FAR / d; p.z = this.home.z + (p.z - this.home.z) * FAR / d; } }
  update(dt = 0) {
    if (this.keys.size && this.enabled) { const v = Math.min(22, Math.max(3.2, this.cam.position.y * 1.5)) * Math.min(.05, dt || .016), f = this.cam.getWorldDirection(V()).setY(0).normalize(), side = V().crossVectors(f, UP), s = V(), K = this.keys; if (K.has('f')) s.add(f); if (K.has('b')) s.sub(f); if (K.has('r')) s.add(side); if (K.has('l')) s.sub(side); if (K.has('u')) s.y += 1; if (K.has('d')) s.y -= 1; if (s.lengthSq()) this.shift(s.normalize().multiplyScalar(v)); this.change(); return; }
    if (!this.p.size && this.enabled && Math.abs(this.spin[0]) + Math.abs(this.spin[1]) > 2e-4) { this.spin = this.spin.map(x => x * .86); this.turn(...this.spin); return; }          // it runs out softly after a drag
    this.cam.lookAt(this.target);
  }
}
