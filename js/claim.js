// Deadlines and arithmetic for a compensation claim. Every rule here is a rule of the Supreme Court or the Act, quoted in law.json; the test file reads the numbers back out of those quotes.
// This is arithmetic on figures the user types. It is not a forecast of what a tribunal will award.
const iso = d => d.toISOString().slice(0, 10), addM = (s, m) => { const d = new Date(s + 'T00:00:00Z'), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + m); d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return iso(d); };
export const MULT = [[25, 18], [30, 17], [35, 16], [40, 15], [45, 14], [50, 13], [55, 11], [60, 9], [65, 7], [70, 5]];                    // Sarla Verma, paragraph 21
export const PROSPECT = { perm: [[40, 50], [50, 30], [60, 15]], self: [[40, 40], [50, 25], [60, 10]] };                          // Pranay Sethi, paragraphs 59.3 and 59.4
export const HEADS = [['2017-10-31', 15000, 40000], ['2020-10-31', 16500, 44000], ['2023-10-31', 18150, 48400], ['2026-10-31', 19965, 53240], ['2029-10-31', 21961.5, 58564], ['2032-10-31', 24157.65, 64420.4]];          // Hasina Yasmin, the tables: from, estate and funeral each, spouse
export const LOVE = [15000, 40000];                               // Hasina Yasmin, paragraph 12: each other claimant, no 10% rise

export function deadlines(date) { return date ? [
  { what: 'Claim under section 166', by: addM(date, 6), law: ['mva166_3'], say: 'Six months from the crash.' },
  { what: 'The same claim, late, with good reason shown', by: addM(date, 18), law: ['mva166_3', 'sc_lim'], say: 'Twelve more months, if the tribunal agrees that there was sufficient cause. At this time, the Supreme Court does not let tribunals refuse a claim because it is late.' }] : []; }

export function multiplier(age) { if (!(age >= 15)) return null; return (MULT.find(([a]) => age <= a) || [0, 5])[1]; }
export function prospects(age, job) { const L = PROSPECT[job]; return age < 40 ? L[0][1] : age <= 50 ? L[1][1] : age <= 60 ? L[2][1] : 0; }
export function personal(married, dep) { if (!married) return [1, 2]; return dep > 6 ? [1, 5] : dep >= 4 ? [1, 4] : dep >= 2 ? [1, 3] : null; }

// x: { age, month: income after tax, job: 'perm' | 'self', married, dep: dependants, spouse, others: other claimants, on: date of the award }
export function work(x) {
  const m = multiplier(x.age), p = personal(x.married, x.dep), h = HEADS.filter(r => r[0] <= x.on).pop(), miss = []; if (m == null) miss.push('The table of multipliers starts at 15 years.'); if (!p) miss.push('The rule on personal spending starts at two dependants. With one, an advocate has to argue the share.'); if (!(x.month > 0)) miss.push('Type the monthly income.'); if (miss.length) return { miss };
  const year = x.month * 12, f = prospects(x.age, x.job), grown = year * (1 + f / 100), left = grown * (1 - p[0] / p[1]), loss = left * m, spouse = x.spouse ? h[2] : 0, love = LOVE.map(v => v * x.others), sum = [0, 1].map(i => loss + 2 * h[1] + spouse + love[i]);
  return { miss, rows: [['Income in a year', year, `${x.month} × 12`], [`Future prospects, ${f}%`, grown, `age ${x.age}, ${x.job === 'perm' ? 'permanent job' : 'self-employed or fixed salary'}`, 'sethi_fp'], [`Less own spending, ${p[0]}/${p[1]}`, left, x.married ? `${x.dep} dependants` : 'unmarried', 'sarla_d'], [`Times ${m}`, loss, `age ${x.age}`, 'sarla_m'], ['Loss of estate', h[1], `award from ${h[0]}`, 'hasina'], ['Funeral', h[1], '', 'hasina'], ...(spouse ? [['Loss of the spouse', spouse, '', 'hasina']] : []), ...(x.others ? [[`Love and affection, ${x.others} other claimant${x.others > 1 ? 's' : ''}`, love, '15,000 to 40,000 each', 'hasina_12']] : [])], sum };
}
