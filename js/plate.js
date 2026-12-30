// Number plates and vehicle records. Reads a plate, names the RTO office, and reads the result of a government lookup that the user brings back.
// The owner's name is never read or kept. Nothing here goes on the network: the lookup itself is done by the user on the government page.
export const PORTAL = 'https://vahan.parivahan.gov.in/nrservices/';
const STATE = 'AN|AP|AR|AS|BR|CG|CH|DD|DL|DN|GA|GJ|HP|HR|JH|JK|KA|KL|LA|LD|MH|ML|MN|MP|MZ|NL|OD|OR|PB|PY|RJ|SK|TG|TN|TR|TS|UA|UK|UP|WB', OLD = { TS: 'TG', UA: 'UK', OR: 'OD' };
const FIND = new RegExp(`\\b(${STATE}|XX)[ .-]{0,2}(\\d{1,2})[ .-]{0,2}([A-Z]{1,3})[ .-]{0,2}(\\d{4})\\b|\\b(\\d{2})[ .-]?BH[ .-]?(\\d{4})[ .-]?([A-Z]{1,2})\\b`, 'g');

export const plain = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function findPlates(t) { return [...String(t).toUpperCase().matchAll(FIND)].map(m => ({ text: m[0].trim(), key: plain(m[0]), i: m.index })); }

// what the plate itself says: the state, the RTO office, or the year for a BH number
export function readPlate(s, rto) {
  const k = plain(s), bh = k.match(/^(\d{2})BH(\d{4})([A-Z]{1,2})$/), m = k.match(new RegExp(`^(${STATE}|XX)(\\d{1,2})([A-Z]{0,3})(\\d{1,4})$`));
  if (bh) return { key: k, text: `${bh[1]} BH ${bh[2]} ${bh[3]}`, ok: true, place: `Bharat series, first registered in 20${bh[1]}. The number does not name a state.` };
  if (!m) return { key: k, text: String(s || '').trim(), ok: false, place: 'This is not in the form of an Indian number plate.' };
  const n = String(+m[2]).padStart(2, '0'), text = [m[1], n, m[3], m[4].padStart(4, '0')].filter(Boolean).join(' '); if (m[1] === 'XX' || n === '00') return { key: k, text, ok: true, sample: true, place: 'This number is only for a sample case. No RTO has it.' };
  const st = OLD[m[1]] || m[1], office = rto?.codes[st + n] || rto?.codes[m[1] + n], state = rto?.states[st]; return { key: k, text, ok: true, state, code: `${m[1]}-${n}`, office: office && office.length > 3 ? office : null, place: [office && office.length > 3 ? office : null, state].filter(Boolean).join(', ') || 'The office is not in the list.' };
}

// ---------- the record: a pasted result, a screenshot or the certificate itself
const LABEL = {
  plate: /(?:Vehicle|Registration|Regn\.?)\s*(?:No\.?|Number)\b/i, authority: /Register(?:ing|ed)\s*(?:Authority|RTO)|Registration\s*Authority/i, cls: /Vehicle\s*(?:Class|Category|Type)|Class\s*of\s*Vehicle/i, fuel: /Fuel(?:\s*Type)?/i, norm: /Emission\s*Norms?/i, model: /Maker'?s?\s*(?:\/|&|and)?\s*(?:Name|Model)?|Model(?:\s*Name)?/i,
  regDate: /(?:Registration|Regn\.?|Reg\.?)\s*Date|Date\s*of\s*(?:First\s*)?Regi\w*/i, insurance: /Insurance\s*(?:Company)?\s*(?:Valid(?:ity)?)?\s*(?:Up\s*-?\s*to|Till|Expiry|Validity)(?:\s*Date)?/i, pucc: /PUCC?(?:\s*Certificate)?\s*(?:Valid(?:ity)?)?\s*(?:Up\s*-?\s*to|Till|Expiry|Validity)/i, fitness: /(?:Fitness|Registration)(?:\s*\/\s*(?:REGN|Registration))?\s*(?:Valid(?:ity)?)?\s*(?:Up\s*-?\s*to|Till|Expiry|Validity)/i,
  status: /(?:RC|Vehicle|Registration)\s*Status/i, weight: /Unladen\s*Weight(?:\s*\(?kg\)?)?/i, skip: /Owner(?:'?s)?\s*(?:Name|No\.?|Number|Serial)?|Hypothecat\w+|Financ\w+|Chassis\s*(?:No\.?|Number)?|Engine\s*(?:No\.?|Number)?|Policy\s*(?:No\.?|Number)|Colou?r|Seating\s*Capacity|Address/i
};
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function readDate(s) {
  let m = String(s).match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/), y, mo, d; if (m) [, y, mo, d] = m.map(Number); else if ((m = String(s).match(/\b(\d{1,2})[-/. ]+(\d{1,2})[-/. ]+(\d{4})\b/))) [, d, mo, y] = m.map(Number); else if ((m = String(s).match(/\b(\d{1,2})[-/. ]*([A-Za-z]{3})[a-z]*[-/., ]*(\d{4})\b/))) { d = +m[1]; mo = MON.indexOf(m[2].toLowerCase()) + 1; y = +m[3]; }
  const t = y && mo >= 1 && mo <= 12 ? new Date(Date.UTC(y, mo - 1, d)) : null; return t && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}
export const showDate = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const isRecord = t => !/FIRST INFORMATION REPORT|POST.?MORTEM|PANCHNAMA|WOUND CERTIFICATE|DOT HS/i.test(t) && ['authority', 'cls', 'fuel', 'regDate', 'insurance', 'pucc', 'status', 'fitness'].filter(k => LABEL[k].test(t)).length >= 3;

// lines: [{cells: [{t}]}]. A value sits after its label, up to the next label on the line, or on the line below
export function readRecord(lines, doc, page) {
  const T = lines.map(l => l.cells.map(c => c.t).join('  ').trim()), out = {}, hits = t => { const L = []; for (const k in LABEL) { const m = t.match(LABEL[k]); if (m) L.push({ k, a: m.index, b: m.index + m[0].length }); } return L.sort((x, y) => x.a - y.a || y.b - x.b).filter((h, i, A) => !A.slice(0, i).some(p => h.a < p.b)); };
  T.forEach((t, i) => hits(t).forEach((h, n, H) => { if (h.k === 'skip' || out[h.k]) return; let v = t.slice(h.b, H[n + 1]?.a).replace(/^[\s:.\-|]+/, '').trim(), q = t; if (!v && T[i + 1] && !hits(T[i + 1]).length) { v = T[i + 1]; q = `${t} ${v}`; } if (!v) return;
    if (['regDate', 'insurance', 'pucc', 'fitness'].includes(h.k)) v = readDate(v); else if (h.k === 'weight') v = +(v.match(/\d{2,5}/) || [])[0] || null; else if (h.k === 'plate') v = findPlates(v)[0]?.key; else v = v.slice(0, 60); if (v) out[h.k] = { v, doc, page, quote: H.length > 1 ? t.slice(h.a, H[n + 1]?.a).trim() : q, grade: 'stated' }; }));
  if (!out.plate) { const p = findPlates(T.join(' '))[0]; if (p) out.plate = { v: p.key, doc, page, quote: p.text, grade: 'stated' }; } return out;
}
const KIND = [[/ambulance/i, ['ambulance', 'van']], [/m-?\s?cycle|motor\s?cycle|scooter|moped|two\s?wheeler|2W/i, ['bike']], [/three\s?wheeler|auto\s?rick|e-?rick|3W/i, ['auto']], [/bus|omni/i, ['bus', 'van']], [/goods|LGV|HGV|MGV|truck|lorry|tipper|trailer/i, ['pickup', 'truck', 'van']], [/motor\s?car|\bcar\b|LMV|jeep|cab|taxi/i, ['hatch', 'car', 'suv', 'van', 'pickup']]];
export const kindsOf = cls => (KIND.find(([r]) => r.test(cls)) || [])[1] || null;

// ---------- section 160: the right to ask the RTO or the police for the full particulars
export function request(k, v, p, side) {
  const F = k.facts, x = (f, gap) => f?.v || `[${gap}]`; return `To
The Registering Authority${p.office ? `, ${p.office} (${p.code})` : ''}
or the Officer in Charge, ${x(F.station, 'police station')}

Subject: Particulars of vehicle ${p.text} under section 160 of the Motor Vehicles Act, 1988

Sir or Madam,

I am entitled to claim compensation for an accident involving the ${v.name.toLowerCase()} with number ${p.text}.

Date of the accident: ${F.date ? showDate(F.date.v) : '[date]'}
Time: ${x(F.time, 'time')}
Place: ${x(F.place, 'place')}
FIR: ${x(F.fir, 'number')}, ${x(F.station, 'police station')}

Please give me these particulars of the vehicle:
1. Name and address of the owner
2. Name and address of the person who was driving at the time
3. Name of the insurer, policy number, and the first and last day of cover
4. Registration, fitness certificate and permit, with their dates
5. Any change of owner after the date of the accident

I will pay the prescribed fee.

Name: [your name]
I am: [the injured person / a legal heir / the advocate for the claimant]
Address and phone: [your address and phone]
Date: [date]
Signature:
`; }
