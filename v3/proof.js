/* Live Quiz · Proofreading (Error Detectives) question type: shared by teacher.html and join.html.
   Paste format (one numbered line per text line, a blank line ends the passage):
     Proof: The bilby (P6)
     The bilby is a small animal with large pointy {ear => ears}
     and a banded {tale => tail}. They have long pointed snouts
     {tale => tail}   change a word       {^ => a}   a missing word (add 'a' here)
     {was => }        an extra word        {learn => learning / to learn}   more than one answer
   A line with no braces has no mistake. Each passage line becomes one question.
   Student answer {k:'c', i, w} change token i | {k:'a', g, w} add w before token g | {k:'d', i} delete token i | {k:'n'} no mistake */

export const clean = w => String(w ?? '').toLowerCase().replace(/[’‘ʼ]/g, "'").replace(/[^a-z0-9'\-]+/g, '');

export function parseLine(s) {
  const groups = [];
  const marked = s.replace(/\{([^}]*)\}/g, (m, g) => {
    const i = g.indexOf('=>');
    const a = i < 0 ? g : g.slice(0, i), b = i < 0 ? null : g.slice(i + 2);
    groups.push({ from: a.trim(), to: b == null ? null : b.split('/').map(x => x.trim()) });
    return ` \u0001${groups.length - 1}\u0001 `;
  });
  if (groups.length > 1) return { err: 'only one mistake per line' };
  if (groups.some(g => g.to == null)) return { err: 'write the mistake as {wrong => right}' };
  const toks = []; let mk = null;
  for (const piece of marked.split(/\s+/).filter(Boolean)) {
    const m = piece.match(/^\u0001(\d+)\u0001$/);
    if (m) {
      const gp = groups[+m[1]], words = gp.from === '^' || gp.from === '' ? [] : gp.from.split(/\s+/);
      mk = { at: toks.length, n: words.length, to: gp.to }; words.forEach(w => toks.push(w)); continue;
    }
    if (/^[.,!?;:'")]+$/.test(piece) && toks.length) { toks[toks.length - 1] += piece; continue; }
    toks.push(piece);
  }
  if (!toks.length) return { err: 'empty line' };
  if (mk && mk.n === 0 && !mk.to.some(Boolean)) return { err: '{^ => } needs the missing word after =>' };
  const base = toks.map(clean);
  const good = mk
    ? [...new Set(mk.to.map(t => [...base.slice(0, mk.at), ...t.split(/\s+/).filter(Boolean).map(clean), ...base.slice(mk.at + mk.n)].filter(Boolean).join(' ')))]
    : [base.join(' ')];
  return { toks, good, key: mk ? keyText(toks, mk) : '✓ no mistake', mk: !!mk };
}
function keyText(toks, m) {
  const to = m.to.filter(Boolean);
  if (m.n === 0) return `add '${to.join(' / ')}' ${toks[m.at - 1] ? 'after ' + clean(toks[m.at - 1]) : 'before ' + clean(toks[m.at])}`;
  if (!to.length) return `delete '${clean(toks.slice(m.at, m.at + m.n).join(' '))}'`;
  return `${clean(toks.slice(m.at, m.at + m.n).join(' '))} → ${to.join(' / ')}`;
}

/* the line as the student corrected it (compared with the accepted versions) */
export function apply(toks, a) {
  const t = toks.map(clean);
  if (!a || a.k === 'n') return t.join(' ');
  const w = String(a.w || '').trim().split(/\s+/).map(clean).filter(Boolean);
  if (a.k === 'c') t.splice(a.i, 1, ...w);
  else if (a.k === 'a') t.splice(a.g, 0, ...w);
  else if (a.k === 'd') t.splice(a.i, 1);
  return t.filter(Boolean).join(' ');
}
/* short text for reports: 'tale → tail', "add 'a' after is", "delete 'to'", '✓ no mistake' */
export function label(toks, a) {
  if (!a) return '';
  if (a.k === 'n') return '✓ no mistake';
  const w = String(a.w || '').trim();
  if (a.k === 'c') return `${clean(toks[a.i])} → ${w}`;
  if (a.k === 'd') return `delete '${clean(toks[a.i])}'`;
  return `add '${w}' ${a.g > 0 ? 'after ' + clean(toks[a.g - 1]) : 'before ' + clean(toks[0])}`;
}

/* 'How sure are you?': right = +1 / +2 / +3, wrong = 0 (no minus points) */
export const SURE = [50, 80, 100];
export const MAX = 3;
export const pts = (ok, s) => ok ? ({ 50: 1, 80: 2, 100: 3 }[s] || 1) : 0;

/* one passage card -> one question per line */
export function toQuestions(title, rows, gid) {
  const lines = [], errs = [];
  rows.forEach((r, i) => { const L = parseLine(r); if (L.err) errs.push(`passage line ${i + 1}: ${L.err}`); else lines.push(L); });
  if (errs.length) return { err: errs[0] };
  if (!lines.length) return { err: 'the passage has no lines' };
  const P = lines.map(L => L.toks), none = lines.some(L => !L.mk), t = title || 'Proofreading';
  const qs = lines.map((L, i) => ({ t: 'proof', p: t, g: gid, P, li: i, nm: none, kt: L.key, tpl: L.toks.join(' '), n: 1, b: [{ t: 'f' }] }));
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
