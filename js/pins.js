// The numbered pointers on the crash scene. Each one is a sentence of the case papers, put at the place it speaks of.
// A pointer is made only when its sentence is found in the papers, so nothing here can say more than they do. The page comes from the paper too.
import { REG, regions } from './filemap.js';
const V = (id, x, y, z) => ({ v: id, x, y, z }), G = (along, side) => ({ g: [along, side] });          // on a vehicle (left, up, front, as shares of its size) or on the road (metres along, metres to the side)
const LIST = {
  1: [['hit', 'impact impact2', 'Point of Impact: 0.6 m From the Edge', 0], [V('A', 0, .8, -.4), 'left', 'Motorcycle on Its Left Side', -1], [V('B', 0, 1, 0), 'oppo', 'Car Came From the Opposite Side', -1], [V('B', 0, .5, .5), 'hit', 'Car Hit the Motorcycle', 0], [G(-9, 0), 'width width2', 'Road: 12.2 m (40 Feet) Wide', -1], ['ditch', 'ditch ditch2', 'Both Went Into the Ditch', 3], [V('B', -.5, .4, -.3), 'brakes', 'Brakes Were Good', -1],
    [V('A', 0, .8, .34), 'bLamp', 'Headlight, Indicators, Mirrors Broken', -.45, 'Motorcycle'], [V('A', .1, .28, .4), 'bWheel', 'Front Wheel Broken Off', -.45, 'Motorcycle'], [V('A', .35, .95, .22), 'bHandle', 'Handle Bent', -.45, 'Motorcycle'], [V('A', .12, .5, .34), 'bShock', 'Front Shock Absorbers Broken', -.45, 'Motorcycle'], [V('A', 0, .82, .06), 'bTank', 'Petrol Tank Dented on Both Sides', -.45, 'Motorcycle'], [V('A', -.25, .24, .02), 'bBrake', 'Foot Brake Lever Bent', -.45, 'Motorcycle'], [V('A', -.25, .3, -.32), 'bPipe', 'Silencer Pipe Damaged', -.45, 'Motorcycle'],
    [V('B', 0, .3, .5), 'cBump', 'Bumper and Radiator Damaged', -.45, 'Car'], [V('B', .38, .46, .46), 'cLamp', 'Headlights and Indicators Broken', -.45, 'Car'], [V('B', .5, .42, .33), 'cGuard', 'Front Mudguards Damaged', -.45, 'Car'], [V('B', -.5, .2, .31), 'cTyre', 'Right Front Tyre Burst', -.45, 'Car'], [V('B', 0, .82, .14), 'cGlass', 'Front Glass Damaged', -.45, 'Car'], [V('B', 0, .62, .34), 'cBonnet', 'Bonnet Damaged', -.45, 'Car'], [V('B', .5, .3, -.05), 'cDoor', 'Left Doors Scraped', -.45, 'Car'], [V('B', 0, .7, .05), 'cBags', 'Both Front Airbags Open', -.45, 'Car']],
  2: [['hit', /^the car went to the left and climbed/i, () => 'Climbed the Footpath', 0], ['skid', /^skid marks of the car, ([\d.]+) m/i, m => `Skid Marks: ${m[1]} m`, -.4], ['person', /was sleeping on the footpath/i, () => 'Asleep on the Footpath', 0], [V('A', 0, .5, .5), /^the front of the car hit/i, () => 'Hit by the Front of the Car', 0], [G(-10, 0), /speed limit board shows (\d+)/i, m => `Speed Limit: ${m[1]} km/h`, -1], [V('A', 0, 1, 0), /^no mechanical defect/i, () => 'No Defect in the Car', -1], [V('A', -.5, .2, .33), /^the right front wheel was off/i, () => 'Right Front Wheel Off', 3]],
  3: [['hit', /^the front of the car hit/i, () => 'Hit by the Front of the Car', 0], ['rest', /was found (\d+) m \w+ of the point/i, m => `Body Found ${m[1]} m Away`, 9], [V('A', 0, .75, .1), /^the windscreen, the bumper and one mirror/i, () => 'Windscreen, Bumper, Mirror Broken', .3], ['debris', /between (\d+) m and (\d+) m from the point/i, m => `Car Parts at ${m[1]} to ${m[2]} m`, 9], [G(-10, 0), /speed limit board shows (\d+)/i, m => `Speed Limit: ${m[1]} km/h`, -1], [V('A', .5, .4, -.3), /^the brakes and the steering were working/i, () => 'Brakes Were Working', -1], [G(-14, 0), /^the road is ([\d.]+) m wide/i, m => `Road: ${m[1]} m Wide`, -1]],
  4: [['hit', /^the suv struck the end/i, () => 'Struck the End of the Bridge Wall', 0], [V('A', 0, .5, .5), /maximum depth of (\d+) cm/i, m => `Front Pushed In: ${m[1]} cm`, .2], [V('A', 0, 1, 0), /at the impact was (\d+) km\/h/i, m => `Speed at the Impact: ${m[1]} km/h`, 0], ['brake', /applied ([\d.]+) seconds before/i, m => `Brakes: ${m[1]} s Before`, -3.4], [G(-12, 0), /^the speed limit is (\d+)/i, m => `Speed Limit: ${m[1]} km/h`, -1.5], [V('A', .5, .7, -.2), /were not wearing seat belts/i, () => 'No Seat Belts at the Back', 0], [G(-7, 3), /no warning board/i, () => 'No Warning Board', -.6]],
  5: [['hit', /^the front of the hatchback hit/i, () => 'Hit on the Left Side, at the Rear', 0], [V('A', 0, 1, 0), /hatchback was travelling from east/i, () => 'Hatchback Going West', -1], [V('B', 0, 1, 0), /sedan was travelling from north/i, () => 'Sedan Going South', -1], [V('A', 0, .5, .5), /bonnet and bumper fully damaged, maximum depth (\d+) cm/i, m => `Front Pushed In: ${m[1]} cm`, .3], [V('B', .5, .6, -.25), /passenger p1 was sitting on that side/i, () => 'The Passenger Sat Here', 0], ['path:A', /hatchback moved ([\d.]+) m/i, m => `Moved ${m[1]} m After the Impact`, 9], [G(-9, 0), /speed limit board shows (\d+)/i, m => `Speed Limit: ${m[1]} km/h`, -1]],
  6: [['hit', /^the car hit the scooter from behind/i, () => 'Hit From Behind', 0], [V('B', 0, .5, .5), /^bonnet dented, bumper broken/i, () => 'Bonnet Dented, Bumper Broken', .2], [V('A', 0, .5, -.5), /^rear mudguard and rear wheel bent/i, () => 'Rear Wheel Bent', .2], [G(-10, 0), /^no skid mark/i, () => 'No Skid Mark Before the Impact', -1], [V('B', 0, .75, .2), /dragged by the car for about ([\d.]+) km/i, m => `Dragged About ${m[1]} km`, 1.2], [G(-14, 0), /surface was wet/i, () => 'Road Was Wet After Rain', -1], [G(-18, 0), /speed limit board shows (\d+)/i, m => `Speed Limit: ${m[1]} km/h`, -1.5]] };

const strip = x => x.replace(/\s*\[[\d, to]+\]/g, ''), REF = /\[([\d, to]+)\]/;
// the pages of the police file behind a sentence. The English reading writes them after the last sentence of each line or table
export function filePages(k, q) {
  if (!q) return []; const T = k.text, want = strip(q.quote || q.t || ''); let i = T.findIndex(x => x.page === q.page && x.doc === (q.doc ?? 0) && strip(x.t) === want); if (i < 0) i = T.findIndex(x => x.page === q.page && x.doc === (q.doc ?? 0) && want.length > 8 && (strip(x.t).includes(want) || want.includes(strip(x.t)) && x.t.length > 12)); if (i < 0) return [];
  for (let j = i; j < T.length && T[j].page === T[i].page && j < i + 24; j++) { const m = T[j].t.match(REF); if (m) return m[1].includes('to') ? (([a, b]) => Array.from({ length: b - a + 1 }, (_, n) => a + n))(m[1].split('to').map(Number)) : m[1].split(',').map(Number).filter(Boolean); } return [];
}
// every English sentence that is taken from one page of the police file
export const onPage = (k, p) => k.text.filter(x => x.t.length > 14 && !/^(english reading|names, places|the number after|check it with)/i.test(x.t) && filePages(k, { quote: x.t, page: x.page, doc: x.doc }).includes(p)).map(x => strip(x.t));

export const linesOf = (k, q) => regions(q.quote || '', filePages(k, q));
export function pins(i, k, s) {
  const n = {}, clip = t => Math.max(s.t0, Math.min(s.t1, t));
  return (LIST[i] || []).map(([at, re, title, t, group = 'Crash']) => {
    if (typeof re === 'string') { const L = re.split(' ').map(id => REG[id]); return { at, t: clip(t), title, group, quote: L[0].en, lines: L, file: L.map(r => r.p) }; }          // from a line of the police file
    for (const x of k.text) { const m = x.t.match(re); if (m) return { at, t: clip(t), title: title(m), group, quote: strip(x.t), doc: x.doc, page: x.page, file: [] }; } return null; }).filter(Boolean).map(p => ({ ...p, n: n[p.group] = (n[p.group] || 0) + 1 }));
}
// where a pointer stands now, in the scene's own axes
export function place(p, scene, s, t) {
  const v = scene.cam.position.clone(), C = s.contact, on = (x, y, h) => v.set(x, h, -y), a = p.at, R = s.road, r = R.axis * Math.PI / 180, d = [Math.sin(r), Math.cos(r)], n = [-d[1], d[0]];
  if (a.v) { const B = scene.bodies[a.v]; if (!B) return null; const b = B.b, H = b.kind === 'bike' ? 1.15 : b.kind === 'suv' ? 1.75 : 1.5; return B.g.localToWorld(v.set(a.x * b.w, a.y * H, a.z * b.l)); }
  if (a.g) { const o = R.origin, u = (C[0] - o[0]) * d[0] + (C[1] - o[1]) * d[1] + a.g[0]; return on(o[0] + d[0] * u + n[0] * a.g[1], o[1] + d[1] * u + n[1] * a.g[1], .05); }
  if (a === 'skid') return s.skidMid && on(...s.skidMid, .05);
  if (a === 'person') { const q = scene.people.find(x => x.f.mode !== 'rider' && x.v?.[3]) ; return q ? v.copy(q.v[3]) : on(...C, .4); }
  if (a === 'rest') { const f = s.flyers.find(x => x.rest); return f && on(f.rest[0], f.rest[1], .3); }
  if (a === 'debris') { const h = s.hi.A * Math.PI / 180; return on(C[0] + Math.sin(h) * 38, C[1] + Math.cos(h) * 38, .05); }
  if (a === 'brake') { const q = s.pose('A', -3.5); return on(q.x, q.y, .05); }
  if (a === 'ditch') { const q = s.pose('B', s.t1); return on(q.x, q.y, .1); }
  if (a.startsWith?.('path:')) { const q = s.pose(a[5], s.t1); return on((q.x + C[0]) / 2, (q.y + C[1]) / 2, .05); }
  return on(...C, .05);
}
