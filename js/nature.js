// What nature did: sun, moon, dark, rain, fog, slope and road surface, and what each does to seeing and stopping.
// Sun: the NOAA solar equations. Moon: the short series in Meeus, good to about a degree. No network, no weather service.
const R = Math.PI / 180, G = 9.81, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), tan = d => Math.tan(d * R), wrap = d => ((d % 360) + 360) % 360;
const day2000 = (date, hours) => Date.UTC(...date.split('-').map((x, i) => +x - (i === 1 ? 1 : 0))) / 864e5 - 10957.5 + hours / 24;          // days since noon, 1 January 2000, universal time

// where a body at right ascension ra and declination dec stands in the sky
function sky(d, ra, dec, lat, lng) { const st = wrap(280.46061837 + 360.98564736629 * d + lng), H = wrap(st - ra + 180) - 180, el = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H)) / R, az = wrap(Math.atan2(sin(H), cos(H) * sin(lat) - tan(dec) * cos(lat)) / R + 180); return { az, el }; }
const bend = el => el > 85 ? 0 : el > -1 ? 1.02 / tan(el + 10.3 / (el + 5.11)) / 60 : 0;          // the air lifts what is near the horizon
function sunAt(d, lat, lng) { const g = wrap(357.529 + .98560028 * d), q = wrap(280.459 + .98564736 * d), L = q + 1.915 * sin(g) + .02 * sin(2 * g), e = 23.439 - 3.6e-7 * d, ra = Math.atan2(cos(e) * sin(L), cos(L)) / R, dec = Math.asin(sin(e) * sin(L)) / R, s = sky(d, wrap(ra), dec, lat, lng); return { az: s.az, el: s.el + bend(s.el), lon: wrap(L) }; }
function moonAt(d, lat, lng) { const L = wrap(218.316 + 13.176396 * d), M = wrap(134.963 + 13.064993 * d), F = wrap(93.272 + 13.22935 * d), D = wrap(297.85 + 12.190749 * d), Ms = wrap(357.529 + .98560028 * d), lon = L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + .658 * sin(2 * D) - .186 * sin(Ms), b = 5.128 * sin(F) + .28 * sin(M + F), e = 23.439, ra = Math.atan2(sin(lon) * cos(e) - tan(b) * sin(e), cos(lon)) / R, dec = Math.asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(lon)) / R, s = sky(d, wrap(ra), dec, lat, lng), sun = sunAt(d, lat, lng), apart = Math.acos(cos(b) * cos(lon - sun.lon)) / R; return { az: s.az, el: s.el - .95 * cos(s.el), lit: (1 - cos(apart)) / 2 }; }

// date 'YYYY-MM-DD', time 'HH:MM' on the local clock, zone in hours from universal time
export function heavens(date, time, lat, lng, zone = 5.5) { const [h, m] = time.split(':').map(Number), at = x => day2000(date, x - zone), now = h + m / 60, s = sunAt(at(now), lat, lng), up = x => sunAt(at(x), lat, lng).el + .567 + .266, find = (a, b, dir) => { let lo = a, hi = b; if (up(lo) * up(hi) > 0) return null; for (let i = 0; i < 30; i++) { const c = (lo + hi) / 2; (up(c) > 0) === dir ? hi = c : lo = c; } return lo; }, noon = 12 + zone - lng / 15, clock = x => x == null ? null : `${String(Math.floor((x + 24) % 24)).padStart(2, '0')}:${String(Math.floor(((x + 24) % 1) * 60)).padStart(2, '0')}`; return { sun: s, moon: moonAt(at(now), lat, lng), rise: clock(find(noon - 12, noon, true)), set: clock(find(noon, noon + 12, false)), light: s.el > -.833 ? 'day' : s.el > -6 ? 'dusk' : 'night' }; }

// the sun or a low moon ahead of a driver: how far it stands from straight ahead
export const off = (heading, az) => Math.abs(wrap(az - heading + 180) - 180);
export const glare = (heading, sun) => !!sun && sun.el > 0 && sun.el < 25 && off(heading, sun.az) < 30;

// seeing and stopping
export const stopping = (kmh, mu, slope = 0, react = 1.5) => { const v = kmh / 3.6, f = Math.max(.02, mu + slope); return v * react + v * v / (2 * f * G); };               // slope: up is plus
export const safeSpeed = (sight, mu, slope = 0, react = 1.5) => { const f = Math.max(.02, mu + slope) * G; return (-f * react + Math.sqrt(f * f * react * react + 2 * f * sight)) * 3.6; };          // the speed at which one can just stop within what can be seen
export const floats = kPa => 6.36 * Math.sqrt(kPa);               // tyre leaves the road on standing water, km/h: NASA's rule from the tyre pressure
export const SURFACE = { dry: [.7, .6, .8, 'dry paved road'], wet: [.5, .4, .6, 'wet paved road'], gravel: [.5, .4, .6, 'loose gravel'], mud: [.35, .25, .45, 'mud or wet earth'], snow: [.3, .2, .4, 'snow'], ice: [.1, .05, .2, 'ice'] };
// how far something dark and unlit can be seen, m: assumed figures, with their range
export const SIGHT = { day: [250, 150, 400], dusk: [90, 60, 140], lit: [70, 50, 100], night: [45, 30, 60] };

export function conditions(k, s, pin) {
  const F = k.facts, R0 = k.road, us = k.system === 'US', place = pin?.lat != null ? { lat: pin.lat, lng: pin.lng, grade: 'stated', why: 'The position on the map.' } : F.coords ? { ...F.coords.v, grade: 'stated', why: 'Coordinates in the papers.' } : us ? null : { lat: 22.5, lng: 79, grade: 'assumed', why: 'The map has no position. The tool uses the centre of India. The time of sunset can be different by one hour.' };
  let sky = null; if (place && F.date?.v && F.time?.v && !us) { sky = { ...heavens(F.date.v, F.time.v, place.lat, place.lng), grade: place.grade === 'assumed' ? 'assumed' : 'calculated', why: place.why, facts: [F.date, F.time] }; if (place.grade === 'assumed') { const L = [[8, 77], [23, 68.5], [35, 77], [27, 97], [22.5, 79]].map(([a, b]) => heavens(F.date.v, F.time.v, a, b).light); if (new Set(L).size === 1) { sky.sure = true; sky.lightWhy = `The sun was ${L[0] === 'day' ? 'up' : 'down'} at that hour everywhere in India.`; } } } else if (F.sun) sky = { sun: F.sun.v, moon: null, rise: null, set: null, light: F.sun.v.el > -.8 ? 'day' : 'dusk', grade: 'stated', why: 'The position of the sun is in the papers.', facts: [F.sun] };
  const said = R0.light?.v, light = sky ? sky.light : said || 'day', clash = sky && said && sky.grade !== 'stated' && (said === 'day') !== (sky.light === 'day') && sky.light !== 'dusk' && said !== 'dusk';
  const nat = s.nature, sight = nat.fog < 1000 ? nat.fog : SIGHT[light === 'night' ? (R0.unlit ? 'night' : nat.lamps ? 'lit' : 'night') : light][0], moving = Object.keys(s.bodies).filter(id => s.bodies[id].kind !== 'pedestrian');
  const who = moving.map(id => ({ id, v: s.u0[id], see: sight, stop: stopping(s.u0[id], s.mu, nat.slopeFor(id)), safe: safeSpeed(sight, s.mu, nat.slopeFor(id)), glare: sky && light === 'day' && nat.rain === 'none' && nat.fog >= 1000 ? glare(s.h0[id], sky.sun) : false, off: sky?.sun ? Math.round(off(s.h0[id], sky.sun.az)) : null }));
  return { place, sky, light, clash, sight, who, floats: floats(220), surface: nat.surface, rain: nat.rain, fog: nat.fog, slope: nat.slope };
}
