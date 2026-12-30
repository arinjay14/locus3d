// The legal side: steps, questions, the advocate's check, similar rulings and the check record.
// The advocate answers first. The answer from the recreation shows only after that, so that it cannot lead.
// A signature belongs to the figures it was given on: when they change, it lapses.
import { findings } from './findings.js';
import { stepsFor } from './steps.js';
import { wording } from './law.js';
import { deadlines, work } from './claim.js';

const ANS = { yes: 'Found', no: 'Not found', open: 'Not known' };
const KEY = 'locus3d-check:';
const STRONG = { rightturn: 3, headon: 4, ped: 3, single: 3, sudden: 3, rest: 3, rearend: 3, gear: 2, avoid: 2, dead2w: 2, nolic: 2, triple: 2 };
const when = iso => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const code = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0'); };

export class Legal {
  // c: what the page lends: S, el, add, chips, seek, look (3D drawing), body, page (switch view), lawText, cases, short, save
  constructor(c) { Object.assign(this, c); this.at = 'papers'; this.focus = null; }

  // ---------- the case
  load(fresh) {
    const { S } = this; this.r = stepsFor(S.k, S.s, S.law, S.over); this.steps = this.r.steps; this.found = findings({ k: S.k, s: S.s, law: S.law, tests: this.r.tests }); this.F = Object.fromEntries(this.found.map(f => [f.id, f]));
    this.prints = {}; for (const s of this.steps) { for (const t of s.tests) this.prints[t.id] = code(JSON.stringify([t.q, t.a, t.why, t.nums])); this.prints['step:' + s.id] = code(s.tests.map(t => this.prints[t.id]).join()); }
    if (fresh) { this.key = KEY + code(S.docs.map(d => d.hash || d.name).sort().join()); this.check = null; try { this.check = JSON.parse(localStorage.getItem(this.key) || localStorage.getItem(this.key.replace('locus3d', 'anviksha'))); } catch { } this.check ||= { v: 1, people: [], now: null, marks: {}, signs: {}, log: [] }; this.at = this.steps[0].id; this.focus = null; this.hits = this.similar(); }
    if (!this.step()) this.at = this.steps[0].id;
  }
  step(id = this.at) { return this.steps.find(s => s.id === id); }
  me() { return this.check.people.find(p => p.id === this.check.now) || null; }
  keep(what) { if (what) this.check.log.push({ at: new Date().toISOString(), by: this.check.now, what }); try { localStorage.setItem(this.key, JSON.stringify(this.check)); } catch { } }
  mark(t, p = this.check.now) { return this.check.marks[t.id]?.[p]; }
  signed(s, p) { const g = this.check.signs[s.id]?.[p]; return g ? { ...g, valid: g.print === this.prints['step:' + s.id] } : null; }
  status(s) { const G = Object.keys(this.check.signs[s.id] || {}).map(p => this.signed(s, p)); if (G.some(g => g.valid)) return 'signed'; if (G.length) return 'lapsed'; return s.tests.some(t => this.check.marks[t.id]) ? 'started' : 'none'; }
  who(id) { return this.S.k.vehicles.find(v => v.id === id)?.name; }
  sideName(s) { return s === 'N' ? 'neither side' : 'the ' + this.S.law.side[s].replace(/^(Car|Motorcycle|Pickup|Ambulance|Pedestrian|Truck|Bus|Vehicle|Other)/, x => x.toLowerCase()); }

  // ---------- left: the steps
  list(T) {
    const { el, add } = this; T.replaceChildren(el('h3', '', 'Steps of the crash'));
    const word = { signed: 'Signed', lapsed: 'Check again', started: 'Started', none: '' };
    for (const s of this.steps) { const b = el('button', 'step' + (s.id === this.at ? ' on' : '')), z = this.status(s); b.setAttribute('aria-current', s.id === this.at ? 'step' : 'false'); add(b, el('i', 'n ' + z, s.n), el('span', '', s.title), el('small', '', word[z] || `${s.tests.length}`)); b.title = s.title; b.onclick = () => this.open(s.id); T.append(b); }
    const n = this.steps.filter(s => this.status(s) === 'signed').length; T.append(el('p', 'note', n ? `${n} of ${this.steps.length} steps signed.` : 'No advocate signed a step.'));
  }
  open(id, test) { this.at = id; const s = this.step(); this.focus = (test && s.tests.find(t => t.id === test)) || s.tests.find(t => t.draw) || null; this.opened = null; this.seek(s.t); this.page('steps'); this.show(true); if (test) document.getElementById('q-' + test)?.scrollIntoView({ block: 'start' }); }
  // while the advocate has not answered, the drawing shows facts only, never which way they point
  show(cam) { const t = this.focus, me = this.me(); this.look(t?.draw ? { ...t.draw, blind: !!me && !this.mark(t) } : null, cam); }
  goTo(test) { const t = this.r.tests.find(t => t.id === test); if (t) this.open(t.step, t.id); }

  // ---------- right: one step, its questions and the check
  card(D) {
    const { el, add } = this, s = this.step(), i = this.steps.indexOf(s), nav = el('div', 'stepnav'); D.replaceChildren(); D.scrollTop = 0;
    const go = (t, x) => { const b = el('button', 'btn', t); b.disabled = !x; b.onclick = () => this.open(x.id); return b; }; add(nav, go('Previous', this.steps[i - 1]), el('span', '', `Step ${s.n} of ${this.steps.length}`), go('Next', this.steps[i + 1]));
    add(D, nav, el('h2', '', s.title), el('p', 'lead', s.say)); if (this.S.k.system === 'US') D.append(el('p', 'warn', 'This crash occurred in the United States. Indian law does not apply to it. The steps are only an example.')); D.append(this.reviewer());
    s.tests.forEach(t => D.append(this.question(t))); D.append(this.signBox(s));
  }
  reviewer() {
    const { el, add } = this, B = el('div', 'reviewer'), me = this.me();
    if (this.form) { const f = el('form'), inp = (l, n, ph) => { const w = el('label', '', l), x = el('input'); x.name = n; x.placeholder = ph || ''; x.autocomplete = 'off'; w.append(x); return w; }, sel = el('select'), w = el('label', '', 'For'); sel.name = 'side'; [['N', 'No side'], ['A', this.S.law.side.A], ['B', this.S.law.side.B]].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; sel.append(o); }); w.append(sel);
      const ok = el('button', 'btn main', 'Start'), no = el('button', 'btn', 'Cancel'); no.type = 'button'; no.onclick = () => { this.form = false; this.draw(); }; const row = el('div', 'btns'); add(row, ok, no); add(f, inp('Name', 'name'), inp('Bar Council number', 'enrol', 'for example KAR/1234/2015'), w, el('p', 'note', 'The record shows these data. This tool does not verify them. They stay in this browser until you save them.'), row);
      f.onsubmit = e => { e.preventDefault(); const d = new FormData(f), name = d.get('name').trim(), enrol = d.get('enrol').trim(); if (!name || !enrol) { f.querySelector(name ? '[name=enrol]' : '[name=name]').focus(); return; } const old = this.check.people.find(p => p.name === name && p.enrol === enrol && p.side === d.get('side')), p = old || { id: 'p' + Date.now().toString(36), name, enrol, side: d.get('side') }; if (!old) this.check.people.push(p); this.check.now = p.id; this.form = false; this.keep('started checking'); this.show(); this.draw(); }; B.append(f); return B; }
    if (me) { const b = el('button', 'link', 'Change'); b.onclick = () => { this.form = true; this.draw(); }; const x = el('button', 'link', 'Stop checking'); x.onclick = () => { this.keep('stopped checking'); this.check.now = null; this.keep(); this.show(); this.draw(); }; add(B, el('span', '', `Checking as ${me.name}, ${me.enrol}, for ${this.sideName(me.side)}.`), b, x); }
    else { const b = el('button', 'btn main', "Start the check of an advocate"); b.onclick = () => { this.form = true; this.draw(); }; add(B, el('span', '', this.check.people.length ? 'No check is in progress.' : 'No advocate did a check.'), b); }
    return B;
  }
  question(t) {
    const { el, add } = this, f = this.F?.[t.id], X = el('details', 'q-box' + (this.focus === t ? ' on' : '')), Q = el('div'), me = this.me(), mine = me && this.mark(t), hide = me && !mine; X.id = 'q-' + t.id; X.open = this.opened?.has(t.id) ?? (this.focus ? this.focus === t : this.step().tests[0] === t); X.ontoggle = () => { (this.opened ||= new Set())[X.open ? 'add' : 'delete'](t.id); };
    const h = el('summary', '', hide && f ? f.topic : f?.head || t.q); X.append(h, Q); if (t.who && this.who(t.who)) { const w = el('p', 'who party-' + t.who); add(w, el('i', 'sw'), `About the ${/^[A-Z]{2}/.test(this.who(t.who)) || this.S.k.system === 'US' ? this.who(t.who) : this.who(t.who).toLowerCase()}`); Q.append(w); }
    if (t.feeds) { const L = this.r.tests.filter(x => x !== t && x.who === t.feeds && x.a && x.step !== 'papers'); if (L.length) { const u = el('table', 'nums'); L.forEach(x => { const m = me && this.mark(x), r = el('tr'), b = el('button', 'link', me && !m ? this.F[x.id]?.topic || x.q : this.F[x.id]?.head || x.q); b.onclick = () => this.goTo(x.id); const c = el('td'); c.append(b); add(r, c, el('td', '', m ? ANS[m.ans] : me ? 'No decision' : ANS[x.a])); u.append(r); }); Q.append(u); } }
    { const V = f ? f.vals.map(v => [v.n, `${v.v} ${v.u}`.trim(), v.r]) : t.nums; if (V.length && !hide) { const Q0 = Q, box = el('details', 'calc'), Q1 = el('div'); if (!this.S.deep) Q.append(el('p', 'why', V.slice(0, 2).map(([a, b]) => `${a[0].toUpperCase() + a.slice(1)}: ${b}.`).join(' '))); box.append(el('summary', '', 'Calculation'), Q1); box.open = !!this.S.deep; const n = el('table', 'nums'); V.forEach(([a, b, c]) => { const r = el('tr'), d = el('td', '', b); if (c) d.append(el('small', '', c)); add(r, el('td', '', a[0].toUpperCase() + a.slice(1)), d); n.append(r); }); Q1.append(n); (f?.why.length ? f.why : t.why ? [t.why] : []).forEach(x => Q1.append(el('p', 'why', x))); Q0.append(box); } else if (!hide) (f?.why.length ? f.why : t.why ? [t.why] : []).forEach(x => Q.append(el('p', 'why', x))); }
    if (t.draw) { const b = el('button', 'link', this.focus === t ? 'The scene shows this' : 'Show in the scene'); b.onclick = () => { this.focus = t; this.seek(t.draw.t ?? this.step().t); this.show(true); this.draw(true); }; Q.append(b); }
    if (t.body) { const b = el('button', 'link', 'Show the injuries'); b.onclick = () => this.body(t.body); Q.append(b); }
    const ch = this.chips(t.facts); if (ch) Q.append(ch); if (t.plates) this.S.k.vehicles.filter(v => v.kind !== 'pedestrian').forEach(v => Q.append(this.plateBox(v))); Q.append(this.lawList(t));
    if (me) { const g = el('div', 'answer'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Your decision'); g.append(el('span', '', 'Your decision')); for (const a of ['yes', 'no', 'open']) { const b = el('button', 'btn', ANS[a]); b.setAttribute('aria-pressed', mine?.ans === a); b.onclick = () => this.answer(t, a); g.append(b); } Q.append(g); }
    if (t.basis === 'person') Q.append(el('p', 'tool', 'A person makes this decision. The model gives no result.'));
    else if (hide) Q.append(el('p', 'tool', 'The result of the model shows after your decision.'));
    else if (me) { const d = el('div', 'tool'); add(d, el('b', '', `${t.basis === 'stated' ? 'Papers' : 'Model'}: ${ANS[t.a]}.`)); if (t.basis === 'assumed') d.append(' One value is assumed.'); Q.append(d); }
    if (mine) { if (t.a && t.basis !== 'person' && t.a !== mine.ans) Q.append(el('p', 'differ', 'Your decision and the result are different. Write the reason in the note.')); if (mine.print !== this.prints[t.id]) Q.append(el('p', 'differ', 'The values changed after your decision. Do the check again.')); const w = el('label', 'notebox', 'Note'), x = el('textarea'); x.rows = 2; x.value = mine.note || ''; x.onchange = () => { mine.note = x.value.trim(); mine.at = new Date().toISOString(); this.keep(`note on "${this.F[t.id]?.topic || t.q}"`); }; w.append(x); Q.append(w); }
    for (const p of this.check.people) { if (p.id === this.check.now) continue; const m = this.mark(t, p.id); if (m && !hide) Q.append(el('p', 'other', `${p.name}, for ${this.sideName(p.side)}: ${ANS[m.ans]}.${m.note ? ' ' + m.note : ''}`)); }
    if (!hide) { const say = (l, x) => { if (!x) return; const p = el('p', 'say'); add(p, el('b', '', l + ' '), x); Q.append(p); }; say('Weak point.', f ? f.weak : t.but); say('Evidence to get.', f ? f.get : t.need); }
    return X;
  }
  answer(t, a) { const m = (this.check.marks[t.id] ||= {}), old = m[this.check.now]; m[this.check.now] = { ans: a, note: old?.note || '', at: new Date().toISOString(), print: this.prints[t.id], tool: t.basis === 'person' ? null : t.a }; this.keep(`decision on "${this.F[t.id]?.topic || t.q}": ${ANS[a]}`); if (this.focus === t) this.show(); this.draw(true); }
  lawList(t) {
    const { el, add } = this, W = el('div', 'lawlist'); for (const id of t.law) { const x = this.lawText()[id]; if (!x) continue; const d = el('details'), s = el('summary', '', this.short(id) + ', ' + x.title[0].toLowerCase() + x.title.slice(1)); if (x.status !== 'in force') s.append(el('span', 'off', x.status === 'draft' ? 'Draft' : 'Not in force')); const z = this.words(x), l = el('a', '', z.source); l.href = z.url; l.target = '_blank'; l.rel = 'noreferrer'; const m = el('small'); add(m, z.say ? z.say + ' ' : '', x.note ? x.note + ' ' : '', 'Text from: ', l, '.'); add(d, s, el('blockquote', '', z.quote.join(' ... ')), m); W.append(d); }
    for (const h of this.hits.filter(h => h.c.on.some(o => o === t.id || t.id === o + (t.who || '')) && h.c.quote).slice(0, 2)) { const d = el('details', 'precedent'), l = el('button', 'link', 'Compare the cases'); l.onclick = () => this.page('cases'); add(d, el('summary', '', `${h.c.name}, ${h.c.cite.split(',')[0]}`), el('blockquote', '', h.c.quote), l); W.append(d); }
    return W;
  }
  signBox(s) {
    const { el, add } = this, B = el('div', 'signbox'), me = this.me();
    for (const p of this.check.people) { const g = this.signed(s, p.id); if (g) B.append(el('p', g.valid ? 'signed' : 'differ', g.valid ? `Signed by ${p.name}, ${p.enrol}, for ${this.sideName(p.side)}, ${when(g.at)}.` : `${p.name} signed this on ${when(g.at)}. The figures have changed since, so it no longer counts.`)); }
    if (!me) return B; const left = s.tests.filter(t => !this.mark(t) || this.mark(t).print !== this.prints[t.id]).length, g = this.signed(s, me.id); if (g?.valid) { const u = el('button', 'link', 'Withdraw my signature'); u.onclick = () => { delete this.check.signs[s.id][me.id]; this.keep(`withdrew the signature on step ${s.n}, ${s.title}`); this.draw(true); }; B.append(u); return B; }
    const b = el('button', 'btn main', 'Sign this step'); b.disabled = left > 0; b.onclick = () => { (this.check.signs[s.id] ||= {})[me.id] = { at: new Date().toISOString(), print: this.prints['step:' + s.id] }; this.keep(`signed step ${s.n}, ${s.title}`); this.draw(true); }; add(B, b, left ? el('span', 'note', `${left} question${left > 1 ? 's' : ''} left to answer.`) : null); return B;
  }
  draw(stay) { const D = document.getElementById('side'), y = D.scrollTop; this.list(document.getElementById('tree')); this.card(D); if (stay) D.scrollTop = y; }

  // ---------- the law at the moment on screen
  now(t) { const L = this.r.tests.filter(x => x.from <= t + 1e-6 && t <= x.to + 1e-6 && x.a && x.law.length); const rank = x => (x.draw ? 0 : 1) + (x.a === 'yes' ? 0 : x.a === 'open' ? 1 : 2); return L.sort((a, b) => rank(a) - rank(b)).slice(0, 4); }
  strip(H, t) {
    const L = this.now(t), id = L.map(x => x.id + (this.status(this.step(x.step)))).join(); if (H.dataset.id === id) return; H.dataset.id = id; const { el, add } = this; H.hidden = !L.length; const top = el('summary', '', 'Law at this moment'); top.append(el('small', '', L.length)); H.replaceChildren(top);
    for (const x of L) { const b = el('button'), z = this.status(this.step(x.step)); add(b, el('span', '', this.F?.[x.id]?.head || x.q), el('small', '', `${x.law.slice(0, 2).map(i => this.short(i)).join('; ')}. ${z === 'signed' ? 'Signed' : 'No advocate check'}`)); if (x.who) b.classList.add('party-' + x.who); b.onclick = () => this.goTo(x.id); H.append(b); }
  }
  stepAt(t) { const L = this.steps.filter(s => s.from <= t && t <= s.to); return (L[L.length - 1] || this.steps.filter(s => s.t <= t).pop() || this.steps[0]).id; }

  words(x) { const { k } = this.S; return wording(x, k.system === 'US' ? null : k.facts.date?.v); }

  // ---------- the claim: dates, and arithmetic on figures the user types
  claimPage(D) {
    const { el, add, S } = this, k = S.k, F = k.facts, day = s => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), rs = v => '₹' + Math.round(v).toLocaleString('en-IN'), laws = ids => this.lawList({ id: '', who: '', law: ids }); D.replaceChildren(el('h2', '', 'Claim for compensation')); if (k.system === 'US') D.append(el('p', 'warn', 'This crash occurred in the United States. Indian law does not apply to it.'));
    D.append(el('h3', '', 'Dates')); const date = F.date?.v; if (date) { D.append(el('p', '', `The crash was on ${day(date)}.`)); const t = el('table', 'rec'); deadlines(date).forEach(d => { const r = el('tr'); add(r, el('td', '', d.what), el('td', '', day(d.by)), el('td', '', d.say)); t.append(r); }); add(D, t, this.chips([F.date])); } else D.append(el('p', '', 'The papers do not give the date of the crash. Thus the time limit is not known.')); D.append(laws(['mva166_3', 'sc_lim', 'mva168_4']));
    D.append(el('h3', '', 'Claim with no proof of fault')); D.append(el('p', '', k.flags.unknownVehicle ? 'The vehicle is not identified. Thus the hit and run amounts apply: 2 lakh rupees for a death and 50,000 rupees for grievous hurt.' : 'Section 164 gives 5 lakh rupees for a death and 2.5 lakh rupees for grievous hurt. Proof of fault is not necessary.')); D.append(laws(k.flags.unknownVehicle ? ['mva161'] : ['mva164', 'mva164_4']));
    const dead = k.people.find(p => p.dead); D.append(el('h3', '', 'The full claim')); if (!dead) { D.append(el('p', '', 'No person died in this crash. The tool has no formula for an injury claim. The claim uses the medical costs, the lost income and the certificate of the doctor.')); return; }
    D.append(el('p', '', `This is the calculation for ${/^[A-Z][a-z]+ (driver|rider|passenger)/.test(dead.label) ? 'the ' + dead.label.toLowerCase().replace(/ ([a-z]\d)$/, (m, a) => ' ' + a.toUpperCase()) : dead.label}. It uses the rules of the Supreme Court. The family data below are only first values. Type the correct values. The calculation does not show the result of the case. It does not include a share of the fault.`));
    const I = this.inputs ||= { age: dead.age || '', month: '', job: 'self', married: true, dep: 3, spouse: true, others: 2, on: new Date().toISOString().slice(0, 10) }, f = el('form', 'claim'), out = el('div'), num = (n, l, o = {}) => { const w = el('label', '', l), x = el('input'); Object.assign(x, { type: 'number', min: 0, inputMode: 'numeric' }, o); x.value = I[n]; x.oninput = () => { I[n] = x.type === 'date' ? x.value : x.value === '' ? '' : +x.value; show(); }; w.append(x); f.append(w); }, sel = (n, l, L) => { const w = el('label', '', l), x = el('select'); L.forEach(([v, t]) => { const o = el('option', '', t); o.value = String(v); o.selected = I[n] === v; x.append(o); }); x.onchange = () => { I[n] = L.find(([v]) => String(v) === x.value)[0]; show(); }; w.append(x); f.append(w); };
    f.onsubmit = e => e.preventDefault(); num('month', 'Monthly income after tax, ₹', { placeholder: 'not in the papers' }); num('age', dead.age ? 'Age, from the papers' : 'Age'); sel('job', 'Work', [['self', 'Self-employed or fixed salary'], ['perm', 'Permanent job with increments']]); sel('married', 'Married', [[true, 'Yes'], [false, 'No']]); num('dep', 'Dependants'); sel('spouse', 'Is the spouse claiming?', [[true, 'Yes'], [false, 'No']]); num('others', 'Other claimants, such as children'); num('on', 'Day of the award', { type: 'date', min: '2017-10-31' });
    const show = () => { const w = work({ ...I, spouse: I.married && I.spouse, age: +I.age, dep: +I.dep, others: +I.others || 0 }); out.replaceChildren(); if (w.miss.length) { w.miss.forEach(m => out.append(el('p', 'note', m))); return; } const t = el('table', 'rec sum'); w.rows.forEach(([a, v, how, id]) => { const r = el('tr'); add(r, el('td', '', a), el('td', '', Array.isArray(v) ? v.map(rs).join(' to ') : rs(v)), el('td', '', how), el('td', '', id ? this.short(id) : '')); t.append(r); }); const r = el('tr', 'total'); add(r, el('td', '', 'Total'), el('td', '', w.sum[0] === w.sum[1] ? rs(w.sum[0]) : w.sum.map(rs).join(' to ')), el('td', '', 'without interest and without a decrease for shared fault'), el('td')); t.append(r); out.append(t); };
    add(D, f, out, laws(['sarla_m', 'sarla_d', 'sethi_fp', 'hasina', 'hasina_12'])); show();
  }

  // ---------- similar rulings, matched by fixed rules on the facts
  similar() {
    const { k, s: r, law } = this.S, f = k.flags, F = k.facts, V = k.vehicles, bike = V.some(v => v.kind === 'bike'), ped = V.some(v => v.kind === 'pedestrian'), dead = k.people.some(p => p.dead), big = v => ['truck', 'bus', 'ambulance', 'pickup'].includes(v.kind), blamed = new Set(law.issues.filter(i => i.ids.includes('bns281')).map(i => i.who));
    const T = { two: bike, dead2w: bike && k.people.some(p => p.dead && /rider/.test(p.role)), ped, nofoot: false, avoid: this.r.tests.some(t => t.id === 'could'), rest: V.length > 1 && !!(F.bikeRest || F.carRest || V.some(v => v.slide)), unequal: V.length > 1 && !ped && (bike || V.filter(big).length === 1), headon: r.type === 'headon', both: blamed.size > 1, poi: !!F.poi, sudden: !!(f.suddenTurn || f.noIndicator), rightturn: V.some(v => v.turn?.v === 'right'), nolic: !!f.noLicence, triple: !!f.tripleRiding, gear: !!(f.noHelmet || f.helmetLoose || f.noBelt), single: r.type === 'fixed', dead, rearend: r.type === 'rearend', night: k.road.light?.v === 'night', fir: k.docs.some(d => d.types?.includes('fir')) };
    const U = { behind: r.type !== 'rearend', two2: bike, headon: !T.headon, rightturn: T.rightturn, oncoming: r.type === 'turn', child: ped, gear2: T.gear && !T.triple, single: !T.single, rearend: !T.rearend };
    return this.cases().map(c => { const like = Object.keys(c.like).filter(t => T[t]), n = like.reduce((a, t) => a + (STRONG[t] || 1), 0); return { c, n, like: like.map(t => c.like[t]), unlike: Object.keys(c.unlike).filter(t => U[t]).map(t => c.unlike[t]) }; }).filter(h => h.n >= 2).sort((a, b) => b.n - a.n || b.c.date.localeCompare(a.c.date)).slice(0, 5);
  }
  casesPage(D) {
    const { el, add } = this; D.replaceChildren(el('h2', '', 'Similar cases'), el('p', '', 'These rulings are about the same type of crash. The list is not complete. Read the full ruling before you use it.')); if (!this.hits.length) D.append(el('p', '', 'No ruling in the file is close to this case.'));
    for (const h of this.hits) { const { c } = h, R = el('section', 'ruling'), l = el('a', '', c.source); l.href = c.url; l.target = '_blank'; l.rel = 'noreferrer'; const f = (t, L) => { if (!L.length) return null; const p = el('p'); add(p, el('b', '', t + ' '), L.join('; ') + '.'); return p; }, m = el('p', 'src'); add(m, 'Read it: ', l, c.note ? '. ' + c.note : '.');
      const on = this.r.tests.filter(t => c.on.some(o => o === t.id || t.id === o + (t.who || ''))), o = on.length ? el('p') : null; if (o) { o.append(el('b', '', 'Related findings: ')); on.slice(0, 4).forEach((t, i) => { const b = el('button', 'link', this.F[t.id]?.topic || t.q); b.onclick = () => this.goTo(t.id); add(o, i ? ', ' : null, b); }); }
      add(R, el('h3', '', c.name), el('p', 'src', `${c.cite}. ${c.court}${c.date.length > 4 ? ', ' + new Date(c.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}.`), el('p', '', c.about), c.quote ? el('blockquote', '', c.quote) : null, f('Alike:', h.like), f('Different:', h.unlike), o, m); D.append(R); }
  }

  // ---------- what an advocate has said about a listed section
  badge(i) { const L = this.r.tests.filter(t => t.who === i.who && t.law.some(l => i.ids.includes(l))); if (!L.length) return null; const b = this.el('button', 'link', `See it step by step${L.some(t => this.check.marks[t.id]) ? '. Answered by an advocate' : '. Not checked'}`); b.onclick = () => this.goTo(L[0].id); return b; }

  // ---------- the check record: what was read, worked out and assumed, and who checked it
  record(D) {
    const { el, add, S } = this, k = S.k, P = this.check.people, tb = (h, rows, c) => { const t = el('table', 'rec ' + (c || '')), r = el('tr'); h.forEach(x => r.append(el('th', '', x))); t.append(r); rows.forEach(x => { const q = el('tr'); x.forEach(y => { const d = el('td'); d.append(y ?? ''); q.append(d); }); t.append(q); }); return t; }, h = t => D.append(el('h3', '', t)), n = this.steps.filter(s => this.status(s) === 'signed').length;
    D.replaceChildren(el('h2', '', 'Check record'), el('p', '', `${S.title}. Made on ${when(new Date().toISOString())}.`)); if (n < this.steps.length) D.append(el('p', 'warn', `Draft. ${n} of ${this.steps.length} steps are signed.`)); const bar = el('div', 'btns noprint'), sv = el('button', 'btn', 'Save the check'), op = el('label', 'btn', 'Open a check file'), fi = el('input'); fi.type = 'file'; fi.accept = '.json'; fi.hidden = true; op.append(fi); op.tabIndex = 0; op.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } }; const msg = el('span', 'note'); sv.onclick = () => this.save('check.json', this.export()); fi.onchange = async () => { msg.textContent = this.import(await fi.files[0].text()); fi.value = ''; if (!/^This|^That/.test(msg.textContent)) this.record(D); }; add(bar, sv, op, msg); D.append(bar);
    h('Files read'); D.append(tb(['File', 'Pages', 'SHA-256 fingerprint'], S.docs.map(d => [d.name, `${d.pages.length}`, el('code', '', d.hash || 'none')])));
    h('Method of the model'); const c = { stated: 0, calculated: 0, assumed: 0, changed: 0 }; S.s.params.forEach(p => c[p.grade]++); D.append(el('p', '', `The tool reads typed papers with fixed rules. It reads scans with an AI text reader (Tesseract). An AI model does not write the findings. It does not give a score to a person or a witness. It does not tell the result of the case. ${c.stated} values are from the papers, ${c.calculated} are from the model, ${c.assumed} are assumed and ${c.changed} are changed by the user. The model ran a maximum of ${this.r.runs} times across the ranges below.`));
    D.append(tb(['Value not in the papers', 'Used', 'Range tried', 'Why'], S.s.params.filter(p => p.grade !== 'stated').map(p => { const b = this.r.bands.find(b => b.key === p.key), u = p.unit && p.unit[0] !== '°' ? ' ' + p.unit : p.unit ? '°' : ''; return [`${p.label}${p.grade === 'changed' ? ' (changed by the user)' : ''}`, `${Math.round(p.v * 100) / 100}${u}`, b ? `${Math.round(Math.min(...b.set) * 10) / 10} to ${Math.round(Math.max(...b.set) * 10) / 10}${u}` : p.key[0] === 'v' ? 'follows the speed at impact' : p.key === 'mub' ? 'inside the speed range' : 'not varied', p.why || (p.src ? 'Calculated from the papers.' : '')]; })));
    h('Decisions for each step'); for (const s of this.steps) { D.append(el('h4', '', `${s.n}. ${s.title}`)); D.append(tb(['Finding', 'Law', 'Tool', ...(P.length ? P.map(p => p.name) : ['Advocate'])], s.tests.map(t => { const law = t.law.map(i => this.short(i) + (this.lawText()[i]?.status === 'draft' ? ' (draft)' : this.lawText()[i]?.status !== 'in force' ? ' (not in force)' : '')).join('; '); const cell = p => { const m = this.mark(t, p.id), d = el('span'); if (!m) return 'No decision'; add(d, el('b', '', ANS[m.ans]), t.basis !== 'person' && m.ans !== t.a ? ' (differs)' : '', m.note ? `. ${m.note}` : ''); return d; }; return [this.F[t.id]?.head || t.q, law, t.basis === 'person' ? 'For a person' : ANS[t.a], ...(P.length ? P.map(cell) : ['No decision'])]; }), 'ans')); for (const p of P) { const g = this.signed(s, p.id); if (g) D.append(el('p', 'src', g.valid ? `Signed: ${p.name}, ${when(g.at)}. Code ${g.print}.` : `${p.name}'s signature of ${when(g.at)} no longer counts: the figures changed.`)); } }
    h('Advocates'); if (P.length) D.append(tb(['Name', 'Enrolment number, as typed', 'For', 'Signature'], P.map(p => [p.name, p.enrol, this.sideName(p.side), '']), 'sig')); else D.append(el('p', '', 'No advocate did a check of this case.'));
    if (this.check.log.length) { h('Log'); D.append(tb(['When', 'Who', 'What'], this.check.log.map(l => [when(l.at), P.find(p => p.id === l.by)?.name || '', l.what]))); }
    h('Purpose of this record'); D.append(el('p', '', 'Regulation 43 of the Supreme Court\'s draft Regulations for Use of Artificial Intelligence in Courts, 2026 tells a person to declare the use of AI. A court can also get data about the system, its use and its checks. The draft is not in force. Its form, Annexure I, is not in the published copy. Thus this page is not that form. A certificate under section 63(4) of the Bharatiya Sakshya Adhiniyam is also necessary.'));
  }
  export() { return { tool: 'Locus 3D', kind: 'check', made: new Date().toISOString(), files: this.S.docs.map(d => ({ name: d.name, sha256: d.hash })), check: this.check }; }
  import(txt) {
    let d; try { d = JSON.parse(txt); } catch { return 'That is not a check file.'; } const c = d.check || d.advocate_check?.check; if (!c?.people || !Array.isArray(c.people) || !c.marks) return 'That is not a check file.';
    const a = (d.files || []).map(f => f.sha256).sort().join(), b = this.S.docs.map(x => x.hash).sort().join(); if (a !== b) return 'This check is for other papers. Open the same papers first.';
    const str = x => String(x ?? '').slice(0, 2000), ok = new Set(this.r.tests.map(t => t.id)); for (const p of c.people) if (!this.check.people.some(q => q.id === p.id)) this.check.people.push({ id: str(p.id), name: str(p.name), enrol: str(p.enrol), side: ['A', 'B', 'N'].includes(p.side) ? p.side : 'N' });
    for (const id in c.marks) if (ok.has(id)) for (const p in c.marks[id]) { const m = c.marks[id][p]; if (ANS[m.ans] && !this.check.marks[id]?.[p]) (this.check.marks[id] ||= {})[p] = { ans: m.ans, note: str(m.note), at: str(m.at), print: str(m.print), tool: m.tool }; } for (const s in c.signs || {}) for (const p in c.signs[s]) (this.check.signs[s] ||= {})[p] ||= { at: str(c.signs[s][p].at), print: str(c.signs[s][p].print) };
    const seen = new Set(this.check.log.map(l => l.at + l.by + l.what)); (c.log || []).forEach(l => { if (!seen.has(l.at + l.by + l.what)) this.check.log.push({ at: str(l.at), by: str(l.by), what: str(l.what) }); }); this.check.log.sort((x, y) => x.at.localeCompare(y.at)); this.keep(); return 'Added.';
  }
}
