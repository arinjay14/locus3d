// The laws of motion that the engine uses, one function each, so that each can be tested alone. No facts of a case are in here.
// Metres, seconds, kilograms, radians unless a name says otherwise. x = east, y = north, headings clockwise from north in degrees, left = positive sideways.
export const G = 9.81, RAD = Math.PI / 180;
export const dirv = h => [Math.sin(h * RAD), Math.cos(h * RAD)], leftv = h => { const [x, y] = dirv(h); return [-y, x]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1], cross = (a, b) => a[0] * b[1] - a[1] * b[0], clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---- how much two vehicles spring apart. It falls as the closing speed rises: slow bumps bounce, hard ones do not
// front and side: found from both recorders in 144 real US crashes of 2024, and judged on 166 others. rear: that set, with 20 staged bumps for the slow end
export const BOUNCE = { front: [.4, .12], rear: [.6, .2], side: [.6, .25], person: [.05, .1] };          // value at rest, and how fast it falls for each m/s
export const HOLD = { front: 4, rear: 4, side: 4 };          // two vehicles that are pressed into each other also hinder each other from turning: how much harder they are to turn during the blow
export const GRIP = { front: 1, rear: 1, side: .7 };          // how well the two hold each other sideways, from the same crashes
export const bounce = (closing, face = 'front') => { const [a, b] = BOUNCE[face === 'left' || face === 'right' ? 'side' : face] || BOUNCE.front; return clamp(a * Math.exp(-b * Math.max(0, closing)), .02, .5); };

// ---- damage. The US agency's figures by class (WinSMASH, 2010): the root of twice the energy for each metre of width grows evenly with the depth in cm. front, rear, side: [start, for each cm]
// truck, bus, three-wheeler and two-wheeler have no such figures: these are estimates, and are shown as assumed
export const DENT = { hatch: [[95.9, 7.23], [95.1, 5.95], [63.3, 8.08]], car: [[101.3, 8.15], [96.4, 5.82], [63.3, 8.44]], suv: [[116.5, 9.7], [101.6, 9.1], [63.3, 10.8]], pickup: [[108.4, 7.97], [98.9, 6.85], [63.3, 7.96]], van: [[113.7, 9.54], [98.6, 9.08], [63.3, 8.98]], ambulance: [[117.3, 9.89], [98.6, 9.08], [63.3, 8.98]],
  truck: [[170, 14], [150, 13], [120, 14]], bus: [[140, 12], [120, 11], [90, 11]], auto: [[45, 4.5], [40, 4.5], [30, 4.5]], bike: [[45, 7.5], [60, 9], [50, 9]], bicycle: [[15, 3], [15, 3], [15, 3]] };
// measured against 743 recorders, those figures give a change of speed that is too low. The energy is raised by this much, learned on half of the crashes and judged on the other half
export const LOW = { front: 1.82, side: 1.28, rear: 1.44, fixed: 1.69 }, SCATTER = { front: .32, side: .42, rear: .3, fixed: .55 };          // SCATTER: how far one crash is from the rule, as a share of the speed
const slot = face => face === 'front' ? 0 : face === 'rear' ? 1 : 2, dentOf = (kind, face) => (DENT[kind] || DENT.car)[slot(face)];
// energy that bent a face: depths in cm from one end to the other, width in m
export const bent = (kind, face, C, width, low = 1) => { const [d0, d1] = dentOf(kind, face); let e = 0; for (let i = 0; i < C.length - 1; i++) { if (!C[i] && !C[i + 1]) continue; const x = d0 + d1 * C[i], y = d0 + d1 * C[i + 1]; e += (x * x + x * y + y * y) / 3; } return e / (C.length - 1) * width / 2 * low; };
// how deep each side goes in, in m, from the energy that the blow took: both push with the same force. b null: something that does not give
export function depths(energy, a, b, width = 1.5, low = 1) { const A = dentOf(a, 'front'), B = b ? dentOf(b.kind, b.face) : null, x = (d, F) => Math.max(0, (F / (100 * d[1] * low) - d[0]) / d[1]), E = (d, c) => c > 0 ? ((d[0] + d[1] * c) ** 2 - d[0] ** 2) / 2 * width * low : 0; let lo = 0, hi = 6e6; for (let i = 0; i < 26; i++) { const F = (lo + hi) / 2, e = E(A, x(A, F)) + (B ? E(B, x(B, F)) : 0); if (e > energy) hi = F; else lo = F; } return [x(A, lo) / 100, B ? x(B, lo) / 100 : 0]; }
// ---- one blow between two bodies, or a body and something that cannot move (b null)
// a, b: {m, I, v: [x, y], w, r: from its centre to the contact}. n: straight out of the face of b that is struck. Answer: the change of each, and what was lost
export function blow(a, b, n, { e = null, grip = .5, face = 'front', hold = 1 } = {}) {
  const t = [-n[1], n[0]], still = { m: Infinity, I: Infinity, v: [0, 0], w: 0, r: [0, 0] }, B = b || still, at = q => [q.v[0] - q.w * q.r[1], q.v[1] + q.w * q.r[0]], pa = at(a), pb = at(B), rel = [pa[0] - pb[0], pa[1] - pb[1]], un = dot(rel, n), ut = dot(rel, t); if (un >= -1e-6) return { a: { v: [...a.v], w: a.w, dv: [0, 0] }, b: { v: [...B.v], w: B.w, dv: [0, 0] }, closing: Math.max(0, -un), apart: un > .3, energy: 0, slid: false };
  const ee = e ?? bounce(-un, face), K = (p, q) => (p === q ? 1 / a.m + 1 / B.m : 0) + cross(a.r, p) * cross(a.r, q) / (a.I * hold) + (B.I === Infinity ? 0 : cross(B.r, p) * cross(B.r, q) / (B.I * hold)), nn = K(n, n), tt = K(t, t), nt = K(n, t), D = nn * tt - nt * nt, rn = -(1 + ee) * un, rt = -ut; let jn = (rn * tt - rt * nt) / D, jt = (rt * nn - rn * nt) / D, slid = false;
  if (jn < 0 || Math.abs(jt) > grip * jn) { slid = true; const s = -Math.sign(ut || 1); let d = nn + s * grip * nt; if (d < nn * .15) d = nn * .15; jn = rn / d; jt = s * grip * jn; const after = ut + jn * nt + jt * tt; if (Math.sign(after) === -Math.sign(ut) && Math.abs(ut) > 1e-9) { jn = Math.max(0, (rn * tt - rt * nt) / D); jt = clamp((rt - jn * nt) / tt, -grip * jn, grip * jn); } }
  const J = [n[0] * jn + t[0] * jt, n[1] * jn + t[1] * jt], step = (q, s) => q.m === Infinity ? { v: [0, 0], w: 0, dv: [0, 0] } : { v: [q.v[0] + s * J[0] / q.m, q.v[1] + s * J[1] / q.m], w: q.w + s * cross(q.r, J) / q.I, dv: [s * J[0] / q.m, s * J[1] / q.m] }, A2 = step(a, 1), B2 = step(B, -1), E = (q, z) => q.m === Infinity ? 0 : q.m * dot(z.v, z.v) / 2 + q.I * z.w * z.w / 2; let energy = E(a, a) + E(B, B) - E(a, A2) - E(B, B2);
  if (energy < 0 && hold > 1) { for (const [q, z] of [[a, A2], [B, B2]]) z.w = q.w + (z.w - q.w) / hold; energy = E(a, a) + E(B, B) - E(a, A2) - E(B, B2); }          // the turn may not take more than the blow gives
  if (energy < 0 && grip > .021) { return blow(a, b, n, { e: 0, grip: Math.min(grip, .02), face }); }          // friction at a corner can seem to make energy: then the blow is taken without it
  return { a: A2, b: B2, closing: -un, apart: false, energy, slid, jn, jt, e: ee };
}
// where along two faces the blow is centred: the middle of the part they share. Offsets from the middle of each face
export const shared = (halfA, offB, halfB) => { const lo = Math.max(-halfB, offB - halfA), hi = Math.min(halfB, offB + halfA); return hi <= lo ? clamp(offB, -halfB, halfB) : (lo + hi) / 2; };

// ---- four tyres after the blow. Braking and side grip share one limit, and weight moves to the wheels that are pressed
// held: how hard the wheels are held, 0 rolls free, 1 locked. steer: degrees. Path: [x, y, heading, speed] fifty times a second
export function runOut(p0, h0, v0, w0, b, o = {}) { return runAll([{ ...b, p: p0, h: h0, v: v0, w0, ...o }], o)[0]; }
// a two-wheeler on its side: plain sliding friction, and a turn that dies out with it
export function slideOut(p0, h0, v0, w0, b, o = {}) { return runAll([{ ...b, p: p0, h: h0, v: v0, w0, down: true, ...o }], o)[0]; }

// all vehicles move together, step by step, until everything stands still. They are solid: when two meet again they push each other, and no one slides through
// L: [{kind, l, w (or wide), load, p, h, v, w0, mu, held, steer, down: on its side, cut: metres of damage in front}]. Path of each: [x, y, heading, speed]
export function runAll(L, { slope = 0, uphill = 0, limit = 14, dt = .005, every = 4, meet = true } = {}) {
  const Z = L.map(q => ({ q, x: q.p[0], y: q.p[1], h: q.h, vx: q.v[0], vy: q.v[1], w: q.down ? clamp(q.w0, -7, 7) * .5 : q.w0, ax: 0, ay: 0, I: inertia(q), a: q.l * .29, s: q.w * .42, hc: q.hcg || .55, W: q.load * G / 4, front: Math.min(1, (q.held ?? .35) * 1.3), back: (q.held ?? .35) * .75, done: 0, path: [[q.p[0], q.p[1], q.h, Math.hypot(...q.v)]] })), up = slope ? dirv(uphill) : null; let t = 0, n = 0;
  while (t < limit) { let moving = false; for (const z of Z) { const { q } = z, sp0 = Math.hypot(z.vx, z.vy); if (sp0 < .07 && Math.abs(z.w) < .05) { z.vx = z.vy = z.w = z.ax = z.ay = 0; continue; } moving = true;
      if (q.down) { const f = Math.min(sp0, q.mu * G * dt) / (sp0 || 1); z.vx *= 1 - f; z.vy *= 1 - f; z.w -= Math.sign(z.w) * Math.min(Math.abs(z.w), 2 * q.mu * G / q.l * dt); }
      else { const d = dirv(z.h), l = leftv(z.h), ds = q.steer ? dirv(z.h + q.steer) : d, ls = q.steer ? leftv(z.h + q.steer) : l, al = z.ax * d[0] + z.ay * d[1], as = z.ax * l[0] + z.ay * l[1]; let Fx = 0, Fy = 0, M = 0;
        for (let i = 0; i < 4; i++) { const f = i < 2 ? z.a : -z.a, g = i % 2 ? -z.s : z.s, N = Math.max(0, z.W * (1 - Math.sign(f) * al * z.hc / (G * z.a) - Math.sign(g) * as * z.hc / (G * z.s) * .5)), rx = d[0] * f + l[0] * g, ry = d[1] * f + l[1] * g, ux = z.vx - z.w * ry, uy = z.vy + z.w * rx, D = i < 2 ? ds : d, S = i < 2 ? ls : l, ul = ux * D[0] + uy * D[1], us = ux * S[0] + uy * S[1], sp = Math.hypot(ul, us); if (sp < 1e-4) continue; const cap = q.mu * N, k = i < 2 ? z.front : z.back; let fl = -Math.sign(ul) * cap * Math.max(k, .02) * Math.min(1, Math.abs(ul) / .4), fs = -Math.sign(us) * cap * Math.min(1, 6 * Math.abs(us) / (Math.abs(ul) + .4)) * Math.min(1, sp / .5); const e = Math.hypot(fl, fs); if (e > cap) { fl *= cap / e; fs *= cap / e; } const fx = D[0] * fl + S[0] * fs, fy = D[1] * fl + S[1] * fs; Fx += fx; Fy += fy; M += rx * fy - ry * fx; }
        if (up) { if (sp0 < .3 && Math.abs(slope) < q.mu * Math.max(.05, q.held ?? .35)) { z.vx = z.vy = z.w = 0; continue; } Fx -= q.load * G * slope * up[0]; Fy -= q.load * G * slope * up[1]; } z.ax = Fx / q.load; z.ay = Fy / q.load; z.vx += z.ax * dt; z.vy += z.ay * dt; z.w += M / z.I * dt; }
      z.x += z.vx * dt; z.y += z.vy * dt; z.h -= z.w * dt / RAD; }
    if (meet && Z.length > 1 && t > .04) for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) touch(Z[i], Z[j], dt);
    t += dt; n++; if (n % every === 0) for (const z of Z) z.path.push([z.x, z.y, z.h, Math.hypot(z.vx, z.vy)]); if (!moving) break; }
  return Z.map(z => { const P = z.path; let last = P.length - 1; while (last > 1 && P[last][3] < .07 && P[last - 1][3] < .07) last--; P.length = last + 1; P[last] = [...P[last].slice(0, 3), 0]; return { path: P, step: dt * every, T: (P.length - 1) * dt * every, end: P[P.length - 1] }; });
}
const corners = z => { const d = dirv(z.h), l = leftv(z.h), f = z.q.l / 2 - (z.q.cut || 0), r = -z.q.l / 2, s = z.q.w / 2 * (z.q.down ? .8 : 1); return [[f, s], [f, -s], [r, s], [r, -s]].map(([a, b]) => [z.x + d[0] * a + l[0] * b, z.y + d[1] * a + l[1] * b]); };
function touch(A, B, dt) { const gx = A.x - B.x, gy = A.y - B.y; if (gx * gx + gy * gy > ((A.q.l + A.q.w + B.q.l + B.q.w) / 2) ** 2) return; const ca = corners(A), cb = corners(B); let best = 1e9, nx = 0, ny = 0; for (const h of [A.h, B.h]) for (const a of [dirv(h), leftv(h)]) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of ca) { const v = p[0] * a[0] + p[1] * a[1]; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const p of cb) { const v = p[0] * a[0] + p[1] * a[1]; b0 = Math.min(b0, v); b1 = Math.max(b1, v); } const o = Math.min(a1 - b0, b1 - a0); if (o <= 0) return; if (o < best) { best = o; const s = a1 - b0 < b1 - a0 ? -1 : 1; nx = a[0] * s; ny = a[1] * s; } }
  const inside = (P, z) => { const d = dirv(z.h), l = leftv(z.h), f = z.q.l / 2 - (z.q.cut || 0); return P.filter(p => { const x = p[0] - z.x, y = p[1] - z.y, u = x * d[0] + y * d[1], v = x * l[0] + y * l[1]; return u < f + .02 && u > -z.q.l / 2 - .02 && Math.abs(v) < z.q.w / 2 + .02; }); }, I = inside(ca, B).concat(inside(cb, A)), c = I.length ? I.reduce((s, p) => [s[0] + p[0] / I.length, s[1] + p[1] / I.length], [0, 0]) : [(A.x + B.x) / 2, (A.y + B.y) / 2], m = A.q.load + B.q.load, move = Math.min(best * .3, 2.5 * dt); A.x += nx * move * B.q.load / m; A.y += ny * move * B.q.load / m; B.x -= nx * move * A.q.load / m; B.y -= ny * move * A.q.load / m;
  const ra = [c[0] - A.x, c[1] - A.y], rb = [c[0] - B.x, c[1] - B.y], z = blow({ m: A.q.load, I: A.I, v: [A.vx, A.vy], w: A.w, r: ra }, { m: B.q.load, I: B.I, v: [B.vx, B.vy], w: B.w, r: rb }, [nx, ny], { e: .05, grip: .35 }); if (!z.closing || z.apart || !z.jn) return; [A.vx, A.vy] = z.a.v; A.w = z.a.w; [B.vx, B.vy] = z.b.v; B.w = z.b.w; }
export const inertia = b => b.load * (b.l * b.l + b.w * b.w) / 12;

// ---- braking
export const beforeSkid = (v, mu, d, slope = 0) => Math.sqrt(v * v + 2 * Math.max(.02, mu + slope) * G * d);
