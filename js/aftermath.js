// What the papers say about the seconds after the impact: how far each vehicle went, which way it faced at rest, where it hit something else,
// who drove away, who stood still and how many people were there. Only sentences that say so are used. Nothing here is worked out.
import { DIR } from './reader.js';
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15 }, n = w => NUM[String(w).toLowerCase()] ?? +w, way = w => DIR[String(w).toLowerCase().replace(/[^a-z]/g, '')];
export function aftermath(k) {
  const T = k.text || [], V = k.vehicles.filter(v => v.kind !== 'pedestrian'), o = { slide: {}, face: {}, count: 0 }, fact = (x, v) => ({ v, quote: x.t, doc: x.doc, page: x.page, grade: 'stated' }), who = s => { const L = V.filter(v => v.words.test(s)).map(v => ({ v, i: s.search(v.words) })).sort((a, b) => a.i - b.i); return L[0]?.v || (V.length === 1 ? V[0] : null); }; let last = null, dead = 0, hurt = 0;
  for (const x of T) { const s = x.t; let m; const v = who(s) || (/^(the vehicle|it)\b/i.test(s) ? last : null); if (who(s)) last = who(s);
    if (v && (m = s.match(/travel(?:l?ed) a total distance (?:of )?(?:approximately )?(?:of )?([\d.]+) m\b.*(?:final rest|impact)/i) || s.match(/after the impact, the \w+ moved ([\d.]+) m\b/i))) o.slide[v.id] ||= fact(x, +m[1]);
    if (v && (m = s.match(/(?:final )?rest\b[^.]{0,60}?\b(?:heading|facing)\s+(north ?east|north ?west|south ?east|south ?west|north|south|east|west)/i)) && way(m[1]) != null) o.face[v.id] = fact(x, way(m[1]));          // the later sentence is the fuller one
    if (v && (m = s.match(/rebounded (?:approximately )?([\d.]+) m\b/i))) o.rebound = { ...fact(x, +m[1]), id: v.id, side: /deflected to its (left|right)/i.exec(s)?.[1] || 'left' };
    if (v && (m = s.match(/travel(?:l?ed) ([\d.]+) m(?:eters)?\b.{0,30}?(north|south|east|west)\b.{0,160}?struck an? .{0,60}?(tree|pole|post)/i))) o.second = { ...fact(x, +m[1]), id: v.id, dir: way(m[2]), what: m[3] };
    if (o.second && (m = s.match(/rotated (counter)?clockwise approximately (\d+) degrees around/i))) o.wrap = (m[1] ? -1 : 1) * +m[2];
    if (v && (m = s.match(/swerved to the (left|right)/i))) o.swerve = { ...fact(x, m[1].toLowerCase()), id: v.id }; if (/hit the (central verge|divider|median)[^.]*stopped/i.test(s)) o.verge = fact(x, true);
    if (/found in the middle of the road/i.test(s) && v) o.midroad = { ...fact(x, true), id: v.id }; if (v && /did not stop at the spot|went to the hospital with|did not stop\b|fled from the spot|fled\b/i.test(s) && !/driver .* stopped/i.test(s)) o.leaves = { ...fact(x, true), id: v.id };
    if ((m = s.match(/into the ditch on the (north|south|east|west|left|right) side/i))) o.ditch ||= fact(x, m[1].toLowerCase());
    if (/\bdragged\b/i.test(s)) o.dragged = fact(x, true); if ((m = s.match(/fell to one side/i))) o.aside = fact(x, true); if ((m = s.match(/lying near the (left|right) edge/i))) o.edge = fact(x, m[1].toLowerCase());
    if (/pedestrian.*\bwas (standing|sleeping|sitting|lying)\b/i.test(s) && !/walk|cross/i.test(s)) o.still = fact(x, /standing/i.test(s) ? 'standing' : 'lying'); if ((m = s.match(/^(\w+) persons? died/i))) dead += n(m[1]) || 0; if ((m = s.match(/^(\w+) persons? (?:was|were) injured/i))) hurt += n(m[1]) || 0; }
  o.count = dead + hurt; return o;
}
