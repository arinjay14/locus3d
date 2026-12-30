// Do the injuries fit the crash? Published risk curves, the side that was struck, the blood that was found, the time since death.
// Nothing here says how a person was hurt. It says how often a crash of this force hurts people this badly, and what a doctor should be asked.
// NHTSA, DOT HS 813 219 (2022), tables A-3, A-6 and A-9: chance of an injury of at least this severity, by speed change in mph. People inside cars.
export const CURVE = {
  all: [[-1.3925, .0815], [-5.1331, .1479], [-6.9540, .1637], [-8.2070, .1564], [-8.7927, .1598], [-8.9819, .1603]],
  front: [[-1.4930, .0854], [-4.9429, .1425], [-6.9774, .1620], [-8.4254, .1586], [-8.8355, .1566], [-9.0422, .1571]],
  rear: [[-1.8199, .0671], [-6.1818, .1482], [-8.0329, .1793], [-11.8787, .2210], [-12.1944, .2276], [-12.1982, .2255]] };
import { bleed, footRisk, head, hic, inside, INSIDE, outside, skull } from './injury.js'; export { bleed, footRisk };
const MPH = .621371;
export const risk = (kind, level, kmh) => { const [a, b] = CURVE[kind][level - 1], x = Math.exp(a + b * Math.min(60, kmh * MPH)); return x / (1 + x); };          // level 1 to 5, 6 is death
const hours = (d, t) => { const [y, m, q] = d.split('-').map(Number), [h, n] = t.split(':').map(Number); return Date.UTC(y, m - 1, q, h, n) / 36e5; };

// the figures come from cars, SUVs, pickups and vans. No open study covers people in a three-wheeler, a truck or a bus, so they get no figure
export const ENCLOSED = /^(car|hatch|suv|pickup|van|ambulance)$/;
// people in cars: the model learned from recorders, where it covers the level; the older table for the levels in between
export function likely(k, s, v, p, face, at, dv) { const hit = s.c.on === v.id && /left|right/.test(s.c.side) ? s.c.side : null, seat = p.seatSide || (p.role === 'driver' ? (k.drive === 'left' ? 'right' : 'left') : null), side = hit ? (seat ? (seat === hit ? 'near side' : 'far side') : null) : face === 'rear' ? 'rear' : 'front', x = { dv, side, age: p.age ?? 35, female: p.sex === 'female', belt: p.belt ?? k.flags.noBelt?.about !== v.id, rolled: !!v.rolled, rear: p.seat === 'rear' }, n = at >= 6 ? 'death' : at === 3 ? 'serious' : at === 2 ? 'moderate' : null, was = risk(face, at, dv); if (!n || !INSIDE[n]) return { least: was, more: at < 5 ? risk(face, at + 1, dv) : 0 }; const z = inside(n, x); return { least: z, span: [Math.min(z, was), Math.max(z, was)], more: at === 2 ? inside('serious', x) : at === 3 ? risk(face, 4, dv) : 0, model: true, side }; }          // span: from the cars of 2024 to the older table, because cars protect people better each year
// where a thrown body struck hardest, from its motion: which joint, on what, how fast at right angles
export function blows(s, helmetOf = () => false) { const out = []; for (const f of s.flyers || []) { if (!f.sim?.hits) continue; const h = f.sim.hits, top = [0, 1].map(j => h.filter(x => x.joint === j)).flat().sort((a, b) => b.v - a.v)[0], g = helmetOf(f.person); out.push({ id: f.person.id, label: f.person.label, hits: [...h].sort((a, b) => b.v - a.v).slice(0, 6), head: top ? { ...top, helmet: g, skull: skull(hic(top.v, g)), serious: head(hic(top.v, g)) } : null }); } return out; }

// k: the papers. s: the recreation. One entry for each person with injury papers
export function biology(k, s) {
  const F = k.facts, out = [];
  for (const p of k.people) {
    const L = k.injuries.filter(i => i.person === p.id); if (!L.length) continue; const v = k.vehicles.find(v => v.id === p.vehicle), B = { id: p.id, label: p.label, dead: !!p.dead, mais: p.mais || null };
    if (v?.kind === 'pedestrian') { const o = k.vehicles.find(x => x.kind !== 'pedestrian'); if (o) { const u = s.u[o.id], g = s.range?.['u' + o.id] || [u, u], z = outside('foot', [Math.min(g[0], u), u, Math.max(g[1], u)], { age: p.age ?? 40, by: o.kind }); B.force = { kind: 'foot', kmh: u, range: g, by: o.kind, death: z.death[1], grave: z.serious[1], all: z, age: p.age >= 60 ? 'Older people are at higher risk: at 40 km/h a person of 70 runs the risk that a person of 30 runs at 56.' : '' }; } }
    else if (v && ['bike', 'bicycle'].includes(v.kind)) {          // riders: by the speed at which the two closed on each other
      const o = k.vehicles.find(x => x !== v && x.kind !== 'pedestrian'), rad = Math.PI / 180, vec = (id, u) => [Math.sin(s.hi[id] * rad) * u, Math.cos(s.hi[id] * rad) * u], close = (a, b) => { const x = vec(v.id, a), y = o ? vec(o.id, b) : [0, 0]; return Math.hypot(x[0] - y[0], x[1] - y[1]); }, r = id => s.range?.['u' + id] || [s.u[id], s.u[id]], u = close(s.u[v.id], o ? s.u[o.id] : 0), E = o ? r(v.id).flatMap(a => r(o.id).map(b => close(a, b))) : r(v.id), bare = p.helmet != null ? !p.helmet : !!k.flags.noHelmet && (!k.flags.noHelmet.about || k.flags.noHelmet.about === v.id) && (/pillion/i.test(k.flags.noHelmet.quote || '') ? /pillion/.test(p.role) : true) || p.role !== 'pillion' && !!k.flags.helmetLoose;
      const z = outside(v.kind === 'bike' ? 'ride' : 'cycle', [Math.min(u, ...E), u, Math.max(u, ...E)], { age: p.age ?? 35, by: o?.kind || 'car', helmet: !bare }); B.force = { kind: 'ride', kmh: u, range: [Math.min(u, ...E), Math.max(u, ...E)], by: o?.kind || null, helmet: !bare, death: z.death[1], grave: z.serious[1], all: z }; }
    else if (v && ENCLOSED.test(v.kind)) { const dv = v.deltaV?.v ?? s.imp[v.id]?.total; if (dv > 0) { const face = s.type === 'rearend' && s.c.on === v.id ? 'rear' : s.type === 'fixed' || s.type === 'headon' || s.c.by === v.id && s.c.face === 'front' ? 'front' : 'all'; const at = p.dead && !k.flags.dead2 ? 6 : p.mais || (L.some(i => i.kinds?.includes('fracture')) ? 2 : 1); B.force = { kind: 'car', face, kmh: dv, measured: !!v.deltaV, at, ...likely(k, s, v, p, face, at, dv), belt: k.flags.noBelt?.about === v.id, src: v.deltaV }; } }
    // which side of the body was struck
    const limb = L.filter(i => /leg|thigh|knee|tibia|fibula|femur|hip|pelvi|shin|ankle|calf/i.test(i.text)), of = i => /\bleft\b/i.test(i.text) ? 'left' : /\bright\b/i.test(i.text) ? 'right' : null, w = { left: 0, right: 0 }; for (const i of limb) { const q = of(i); if (q) w[q] += i.kinds?.includes('fracture') ? 3 : 1; }
    if (v?.kind === 'pedestrian' && w.left + w.right) { const more = w.left > w.right * 1.5 ? 'left' : w.right > w.left * 1.5 ? 'right' : null, struck = s.c.side === 'left' || s.c.side === 'right' ? s.c.side : null; B.side = { more, struck, fits: !more || !struck ? null : more === struck, facts: limb.filter(i => of(i)).slice(0, 4) }; }
    const ml = L.filter(i => i.ml && /haemo|hemo|blood|bleed|peritone|chest|pleura/i.test(i.text)); if (ml.length) { const kg = p.weight || 65, sum = ml.reduce((a, i) => a + i.ml, 0); B.blood = { ml: sum, kg, known: !!p.weight, ...bleed(sum, kg, p.height, p.sex === 'female'), facts: ml }; }
    if (p.dead && F.sinceDeath && F.pmTime && F.date && F.time) { const gone = hours(F.pmTime.v.d, F.pmTime.v.t) - hours(F.date.v, F.time.v); B.clock = { gone, lo: F.sinceDeath.v.lo, up: F.sinceDeath.v.up, fits: gone >= F.sinceDeath.v.lo - .5 && gone <= F.sinceDeath.v.up + .5, facts: [F.sinceDeath, F.pmTime, F.time] }; }
    out.push(B); }
  return out;
}
