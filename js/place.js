// Where the crash happened: coordinates if the papers give them, else the words to search for.
// An FIR gives the place twice, as an address and as a distance and direction from the police station. The two are kept apart so that they can be compared.
const DIRS = { north: [0, 1], south: [0, -1], east: [1, 0], west: [-1, 0], 'north-east': [.7071, .7071], 'north-west': [-.7071, .7071], 'south-east': [.7071, -.7071], 'south-west': [-.7071, -.7071] };
const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Puducherry', 'Chandigarh', 'Andaman and Nicobar Islands', 'Lakshadweep'];
const DIR = '(north|south|east|west)(?:[ -]?(east|west))?(?:ern|wards?)?', FAR = '(\\d+(?:\\.\\d+)?)\\s*(km|kms|kilomet\\w+|m|mtrs?|met\\w+)\\b', PS = '(?:the\\s+)?(?:police\\s+station|P\\.?\\s?S\\b\\.?)';
const inIndia = (a, b) => a > 6 && a < 38 && b > 68 && b < 98;

export const metres = (a, b) => Math.hypot((b.lat - a.lat) * 111320, (b.lng - a.lng) * 111320 * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180));
export const shift = (p, x, y) => ({ lat: p.lat + y / 111320, lng: p.lng + x / (111320 * Math.cos(p.lat * Math.PI / 180)) });          // x metres east, y metres north

// "12.9716, 77.5946", "12.9716 N 77.5946 E", 12°58'18"N 77°35'41"E, or a Google Maps link
export function readLatLng(s) {
  const t = String(s), ok = (a, b) => Math.abs(a) <= 90 && Math.abs(b) <= 180 && (a || b) ? { lat: +a.toFixed(6), lng: +b.toFixed(6) } : null; let m;
  if ((m = t.match(/(\d{1,2})\s*°\s*(\d{1,2})\s*['′’]\s*(\d{1,2}(?:\.\d+)?)?\s*["″”]?\s*([NS])[\s,;]+(\d{1,3})\s*°\s*(\d{1,2})\s*['′’]\s*(\d{1,2}(?:\.\d+)?)?\s*["″”]?\s*([EW])/i))) return ok((+m[1] + m[2] / 60 + (m[3] || 0) / 3600) * (/s/i.test(m[4]) ? -1 : 1), (+m[5] + m[6] / 60 + (m[7] || 0) / 3600) * (/w/i.test(m[8]) ? -1 : 1));
  if ((m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || t.match(/[?&](?:q|query|ll)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i))) return ok(+m[1], +m[2]);
  if ((m = t.match(/(-?\d{1,2}\.\d{3,})\s*°?\s*([NS])?\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})\s*°?\s*([EW])?/i))) return ok(+m[1] * (/s/i.test(m[2] || '') ? -1 : 1), +m[3] * (/w/i.test(m[4] || '') ? -1 : 1)); return null;
}

// lines: [{t, doc, page}] of the FIR and the scene papers, in order
export function findPlace(lines, station) {
  let head = -99; const out = {}, at = (l, v, q) => ({ v, doc: l.doc, page: l.page, quote: q || l.t, grade: 'stated' });
  lines.forEach((l, i) => {
    const t = l.t, m = t.match(/\b(?:lat(?:itude)?|long(?:itude)?|GPS|co-?ordinates?)\b/i), two = `${t} ${lines[i + 1]?.t || ''}`; let c;
    if (!out.coords && m) { const a = two.match(/lat(?:itude)?\W{0,4}(-?\d{1,2}\.\d{3,})/i), b = two.match(/long?(?:itude)?\W{0,4}(-?\d{1,3}\.\d{3,})/i); c = a && b ? { lat: +a[1], lng: +b[1] } : readLatLng(two); if (c && inIndia(c.lat, c.lng)) out.coords = at(l, c); }
    if (!out.district && (c = t.match(/\bDistrict\s*:\s*([^.,:;]{3,40}?)(?=[.,;]|\s{2,}|\s+(?:Police|P\.S|State|Year)|$)/i))) out.district = at(l, c[1].trim()); if (!out.state) { const s = STATES.find(s => new RegExp(`\\b${s}\\b`, 'i').test(t)); if (s && !/High Court|registered at/i.test(t)) out.state = at(l, s); }
    if (!out.place && (c = t.match(/Place\s+of\s+(?:occurrence|accident|incident|offence)\s*:?\s*(.*)$/i))) { head = i; let v = c[1], j = i; while (!/\.\s*$/.test(v) && lines[j + 1] && lines[j + 1].doc === l.doc && !/^\s*(?:\d{1,2}\.|\([a-z]\)|[A-Z][\w ]{2,30}:)/.test(lines[j + 1].t) && j - i < 3) v += ' ' + lines[++j].t; const ad = v.match(/Address\s*:?\s*(.*)$/i); v = (ad ? ad[1] : v).replace(/\.\s*$/, '').trim(); if (v.length > 4) out.place = at(l, v, lines.slice(i, j + 1).map(x => x.t).join(' ')); }
    if (!out.address && i - head <= 6 && i > head && (c = t.match(/^\s*(?:\([a-z]\)\s*)?Address\s*:?\s*(.{5,})$/i))) out.address = at(l, c[1].replace(/\.\s*$/, '').trim());
    if (!out.from) { const x = two.match(new RegExp(`${FAR}\\s*(?:to\\s+the\\s+|towards\\s+(?:the\\s+)?)?${DIR}\\s*(?:of|from)\\s*${PS}`, 'i')), y = /distance[^.]{0,30}from\s*P/i.test(two) && (two.match(new RegExp(`${FAR}[\\s,;:-]*${DIR}`, 'i')) || (m2 => m2 && [m2[0], m2[3], m2[4], m2[1], m2[2]])(two.match(new RegExp(`${DIR}[\\s,;:-]*(?:about\\s*)?${FAR}`, 'i')))); const z = x || y; if (z) out.from = at(l, { m: +z[1] * (/^k/i.test(z[2]) ? 1000 : 1), dir: [z[3], z[4]].filter(Boolean).join('-').toLowerCase() }, z[0]); }
  });
  if (out.address) out.place = out.address; const said = x => x && new RegExp(`\\b${x}\\b`, 'i').test(out.place?.v || ''), tail = [out.district?.v && !said(out.district.v) && `${out.district.v}${/district/i.test(out.district.v) ? '' : ' district'}`, !said(out.state?.v) && out.state?.v, 'India'].filter(Boolean).join(', '), full = [out.district?.v && `${out.district.v}${/district/i.test(out.district.v) ? '' : ' district'}`, out.state?.v, 'India'].filter(Boolean).join(', '), words = [out.place?.v, out.district?.v, station?.v].filter(Boolean).join(' ');
  out.madeUp = /\bspecimen\b|\bfictional\b/i.test(words); if (out.place) out.ask = `${out.place.v.replace(new RegExp(`[, ]*${FAR}\\s*(?:to\\s+the\\s+)?${DIR}\\s*(?:of|from)\\s*${PS}`, 'i'), '').trim()}, ${tail}`; if (station && out.from && DIRS[out.from.v.dir]) { const [x, y] = DIRS[out.from.v.dir]; out.askStation = `${station.v.replace(/\bP\.?\s?S\b\.?/i, '').trim()} Police Station, ${full}`; out.offset = { x: x * out.from.v.m, y: y * out.from.v.m }; }
  return out;
}

// the vehicles' paths as metres from the point of impact, east and north, so that they can be laid on a map at true scale
export function shape(k, s) {
  const P = {}, r = n => Math.round(n * 10) / 10, [cx, cy] = s.contact; for (const v of k.vehicles) { const L = []; for (let t = s.t0; t <= s.t1; t += .1) { const p = s.pose(v.id, t); L.push([r(p.x - cx), r(p.y - cy)]); } const p = s.pose(v.id, 0), b = s.bodies[v.id], h = p.h * Math.PI / 180, f = [Math.sin(h), Math.cos(h)]; P[v.id] = { path: L, foot: [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, c]) => [r(p.x - cx + f[0] * a * b.l / 2 - f[1] * c * b.w / 2), r(p.y - cy + f[1] * a * b.l / 2 + f[0] * c * b.w / 2)]) }; } return P;
}
