/* Live Quiz · Proofreading (Error Detectives) question type: shared by teacher.html and join.html.
   Paste format (one line per text line, a blank line ends the passage or sentence set):
     Proof: The bilby (P6)
     The bilby is a small animal with large pointy {ear => ears}
     {tale => tail}   change a word       {^ => a}   a missing word (add 'a' here)
     {was => }        an extra word        {learn => learning / to learn}   more than one answer
     A word in the wrong place: delete it where it is and add it where it belongs, e.g.
       When I arrived home {^ => yesterday}, my mother was cooking {yesterday => }.
       The platform treats this pair as ONE mistake (move).
   A line may have several mistakes, or none. Each line becomes one question.
   ~ at the start = a line with no number (shown, not a question). || (Verb) at the end = a hint shown beside the line.
   Student fixes for one line (a list):
     {k:'c', i, w} change token i to w | {k:'a', g, w} add w before token g (g = length: at the end)
     {k:'d', i} delete token i | {k:'m', i, g} move token i to before token g | [{k:'n'}] no mistake */

export const clean = w => String(w ?? '').toLowerCase().replace(/[’‘ʼ]/g, "'").replace(/[^a-z0-9'\-]+/g, '');
const words = s => String(s || '').trim().split(/\s+/).map(clean).filter(Boolean);
const arr = v => Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : [];

export function parseLine(s) {
  const groups = [];
  const marked = s.replace(/\{([^}]*)\}/g, (m, g) => {
    const i = g.indexOf('=>');
    groups.push({ from: (i < 0 ? g : g.slice(0, i)).trim(), to: i < 0 ? null : g.slice(i + 2).split('/').map(x => x.trim()) });
    return ` \u0001${groups.length - 1}\u0001 `;
  });
  if (groups.some(g => g.to == null)) return { err: 'write each mistake as {wrong => right}' };
  if (groups.length > 6) return { err: 'too many mistakes in one line' };
  const toks = [], raw = [];
  for (const piece of marked.split(/\s+/).filter(Boolean)) {
    const m = piece.match(/^\u0001(\d+)\u0001$/);
    if (m) {
      const gp = groups[+m[1]], ws = gp.from === '^' || gp.from === '' ? [] : gp.from.split(/\s+/);
      if (!ws.length && !gp.to.some(Boolean)) return { err: '{^ => } needs the missing word after =>' };
      raw.push({ at: toks.length, n: ws.length, to: gp.to }); ws.forEach(w => toks.push(w)); continue;
    }
    if (/^[.,!?;:'")’”]+$/.test(piece) && toks.length) { toks[toks.length - 1] += piece; continue; }
    toks.push(piece);
  }
  if (!toks.length) return { err: 'empty line' };
  // a deleted word + the same word added elsewhere in the line = one 'move' mistake
  const M = [], used = new Set();
  raw.forEach((d, a) => {
    if (used.has(a) || d.n === 0 || d.to.some(Boolean)) return;
    const w = toks.slice(d.at, d.at + d.n).map(clean).join(' ');
    const b = raw.findIndex((x, j) => !used.has(j) && j !== a && x.n === 0 && x.to.some(t => words(t).join(' ') === w));
    if (b >= 0) { used.add(a); used.add(b); M.push({ mv: 1, at: d.at, n: d.n, g: raw[b].at }); }
  });
  raw.forEach((x, a) => { if (!used.has(a)) M.push({ at: x.at, n: x.n, to: x.to }); });
  M.sort((x, y) => x.at - y.at);
  const good = [...new Set(variants(toks, M).filter(v => v.k === M.length).map(v => v.s))];
  return { toks, M, good, key: M.length ? M.map(m => keyText(toks, m)).join(';  ') : '✓ no mistake', n: M.length };
}
const where = (toks, g) => g >= toks.length ? 'at the end' : g > 0 ? 'after ' + clean(toks[g - 1]) : 'before ' + clean(toks[0]);
function keyText(toks, m) {
  const span = clean(toks.slice(m.at, m.at + m.n).join(' '));
  if (m.mv) return `move '${span}' ${where(toks, m.g)}`;
  const to = m.to.filter(Boolean);
  if (m.n === 0) return `add '${to.join(' / ')}' ${where(toks, m.at)}`;
  if (!to.length) return `delete '${span}'`;
  return `${span} → ${to.join(' / ')}`;
}

/* ---------- applying changes (positions always refer to the original line) ---------- */
function run(toks, ops) {
  const t = toks.map(clean);
  ops.slice().sort((a, b) => b.p - a.p || b.d - a.d).forEach(o => t.splice(o.p, o.d, ...o.w));
  return t.filter(Boolean).join(' ');
}
const fixOps = (toks, m, alt) => m.mv
  ? [{ p: m.at, d: m.n, w: [] }, { p: m.g, d: 0, w: toks.slice(m.at, m.at + m.n).map(clean) }]
  : [{ p: m.at, d: m.n, w: words(alt) }];
/* every sentence you get by fixing some of the mistakes: {s, k = how many fixed} */
function variants(toks, M) {
  const out = [];
  const rec = (i, ops, k) => {
    if (i === M.length) { out.push({ s: run(toks, ops), k }); return; }
    rec(i + 1, ops, k);
    (M[i].mv ? [null] : M[i].to).forEach(a => rec(i + 1, ops.concat(fixOps(toks, M[i], a)), k + 1));
  };
  rec(0, [], 0);
  return out;
}
const editOps = (toks, e) => e.k === 'c' ? [{ p: e.i, d: 1, w: words(e.w) }] : e.k === 'd' ? [{ p: e.i, d: 1, w: [] }]
  : e.k === 'a' ? [{ p: e.g, d: 0, w: words(e.w) }] : e.k === 'm' ? [{ p: e.i, d: 1, w: [] }, { p: e.g, d: 0, w: [clean(toks[e.i])] }] : [];
export const fixes = x => (x && !Array.isArray(x) && x.k ? [x] : arr(x)).filter(e => e && e.k && e.k !== 'n');
export const apply = (toks, x) => run(toks, fixes(x).flatMap(e => editOps(toks, e)));

/* part of the line that is right (0..1): each mistake fixed counts; each wrong extra change cancels one */
export function grade(toks, M, x) {
  const E = fixes(x), n = M.length;
  if (!n) return E.length ? 0 : 1;
  const best = new Map();
  for (const v of variants(toks, M)) best.set(v.s, Math.max(best.get(v.s) ?? -1, v.k));
  let top = 0;
  for (let mask = 0; mask < 1 << Math.min(E.length, 8); mask++) {
    const keep = E.filter((_, i) => !(mask >> i & 1)), dropped = E.length - keep.length;
    const k = best.get(run(toks, keep.flatMap(e => editOps(toks, e))));
    if (k != null) top = Math.max(top, (k - dropped) / n);
  }
  return Math.max(0, top);
}
/* question helpers (q from the room: q.P all lines, q.li this line, q.M mistakes) */
export const qToks = q => arr(arr(q.P)[q.li]);
export const qM = q => arr(q.M).map(m => ({ ...m, to: arr(m.to) }));
export const qGrade = (q, x) => grade(qToks(q), qM(q), x);
/* rows to show, in order: {q: line index} or {c: text of a line with no number} */
export const qRows = q => q.R ? arr(q.R) : arr(q.P).map((_, i) => ({ q: i }));
export const qHint = (q, i) => q.H ? String(arr(q.H)[i] || '') : '';

/* short text for reports: 'tale → tail', "add 'a' after is", "delete 'to'", "move 'yesterday' after home" */
export function label(toks, x) {
  const E = fixes(x);
  if (!E.length) return '✓ no mistake';
  return E.map(e => {
    const w = String(e.w || '').trim();
    if (e.k === 'c') return `${clean(toks[e.i])} → ${w}`;
    if (e.k === 'd') return `delete '${clean(toks[e.i])}'`;
    if (e.k === 'm') return `move '${clean(toks[e.i])}' ${where(toks, e.g)}`;
    return `add '${w}' ${where(toks, e.g)}`;
  }).join(' + ');
}

/* 'How sure are you?': right = +1 / +2 / +3 (part of it when only some mistakes are fixed), wrong = 0 */
export const SURE = [50, 80, 100];
export const MAX = 3;
export const pts = (f, s) => Math.round((+f || 0) * ({ 50: 1, 80: 2, 100: 3 }[s] || 1) * 10) / 10;

/* one passage card -> one question per line */
export const splitRow = row => { let s = String(row || '').trim(), hint = ''; const k = s.indexOf('||'); if (k >= 0) { hint = s.slice(k + 2).trim(); s = s.slice(0, k).trim(); } return /^~/.test(s) ? { c: s.replace(/^~\s*/, ''), hint } : { s, hint }; };
export function toQuestions(title, rows) {
  const lines = [], R = [], H = []; let ctx = false;
  for (let i = 0; i < rows.length; i++) {
    const r = splitRow(rows[i]);
    if (r.c != null) { R.push({ c: r.c }); ctx = true; continue; }
    const L = parseLine(r.s); if (L.err) return { err: `line ${lines.length + 1}: ${L.err}` };
    lines.push(L); H.push(r.hint); R.push({ q: lines.length - 1 });
  }
  if (!lines.length) return { err: 'the passage has no lines' };
  const P = lines.map(L => L.toks), none = lines.some(L => !L.n), t = title || 'Proofreading';
  const qs = lines.map((L, i) => {
    const q = { t: 'proof', p: t, P, li: i, nm: none, kt: L.key, tpl: L.toks.join(' '), n: 1, b: [{ t: 'f' }], mk: L.n };
    if (ctx) q.R = R;
    if (H.some(Boolean)) q.H = H;
    if (L.n) q.M = L.M.map(m => m.mv ? { mv: 1, at: m.at, n: m.n, g: m.g } : { at: m.at, n: m.n, to: m.to.length ? m.to : [''] });
    return q;
  });
  return { qs, ks: lines.map(L => [L.good]) };
}

export const SAMPLE = `Proof: The bilby (P6)
The bilby is a small animal with large pointy {ear => ears}
and a banded {tale => tail}. They have long pointed snouts
and silky blue-grey fur. Their {bodys => bodies} range in size from
29 cm up to 55 cm. They have tails which {is => are} almost as
long as their bodies. The males are usually twice as {bigger => big}
as the females. They weigh up {too => to} 2.5 kg. They have very
strong front legs and claws which they {uses => use} for burrowing
and {diging => digging} for food. The bilby has poor vision but
{there => their} hearing is very good.`;
export const SAMPLE2 = `Proof: Peter Parker (P6)
Peter Parker lives in New York, {which => where} his aunt has a small
apartment. He is a diligent student and good {in => at} science.
One day, he {^ => was} bitten by a spider. The next morning, after he
woke up, he {finds => found} that he had incredible superhuman
power. He can {climbed => climb} walls and shoot webs from his
wrist. Since his uncle {die => died}, he decided to use his power to
help the needy. Do you know {whose => who} Peter Parker is?`;
