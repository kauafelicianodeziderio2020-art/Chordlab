const L = 'CDEFGAB', S = [0,2,4,5,7,9,11];
const mod = (n, m = 12) => ((n % m) + m) % m;
export const parseNote = t => {
  const m = /^([A-Ga-g])(##|bb|#|b)?$/.exec(t.trim().replace('♯','#').replace('♭','b'));
  if (!m) return null;
  const l = L.indexOf(m[1].toUpperCase()), a = m[2] || '';
  return { name: L[l] + a, l, pc: mod(S[l] + (a[0] === '#' ? a.length : -a.length)) };
};
const spell = (l, pc, simple) => {
  l = mod(l, 7);
  const d = mod(pc - S[l] + 6) - 6;
  if (simple && Math.abs(d) > 1) return ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'][pc];
  return L[l] + (d > 0 ? '#' : 'b').repeat(Math.abs(d));
};
const semi = i => { const n = parseInt(i.replace(/[#b]/g,'')); return S[(n-1)%7] + i.split('#').length - i.split('b').length; };
export const build = (root, formula) => {
  const r = parseNote(root);
  return formula.split(' ').map(i => spell(r.l + parseInt(i.replace(/[#b]/g,'')) - 1, mod(r.pc + semi(i))));
};
export const CHORDS = {
  '':'1 3 5', m:'1 b3 5', dim:'1 b3 b5', aug:'1 3 #5', sus2:'1 2 5', sus4:'1 4 5',
  6:'1 3 5 6', m6:'1 b3 5 6', 7:'1 3 5 b7', maj7:'1 3 5 7', m7:'1 b3 5 b7', m7b5:'1 b3 b5 b7', dim7:'1 b3 b5 bb7',
  'm(maj7)':'1 b3 5 7', '7sus4':'1 4 5 b7', add9:'1 3 5 9', madd9:'1 b3 5 9', '6/9':'1 3 5 6 9',
  9:'1 3 5 b7 9', maj9:'1 3 5 7 9', m9:'1 b3 5 b7 9', 11:'1 5 b7 9 11', m11:'1 b3 5 b7 9 11',
  13:'1 3 5 b7 9 13', maj13:'1 3 5 7 9 13', m13:'1 b3 5 b7 9 13',
  '7b5':'1 3 b5 b7', '7#5':'1 3 #5 b7', '7b9':'1 3 5 b7 b9', '7#9':'1 3 5 b7 #9', '7#11':'1 3 5 b7 #11',
  '7b13':'1 3 5 b7 b13', 'maj7#11':'1 3 5 7 #11'
};
const pcs = (r, f) => new Set(f.split(' ').map(i => mod(r + semi(i))));

export function identify(names) {
  const notes = names.map(parseNote);
  if (notes.some(n => !n)) throw new Error('Nota inválida. Use A–G com # ou b, por exemplo: C Eb G.');
  const set = new Set(notes.map(n => n.pc)), bass = notes[0], out = [];
  if (set.size < 3) return out;
  for (const root of notes.filter((n, i) => notes.findIndex(x => x.pc === n.pc) === i))
    for (const [suffix, f] of Object.entries(CHORDS)) {
      const full = pcs(root.pc, f), fifth = mod(root.pc + 7);
      const omit = full.size > 3 && full.has(fifth) && !set.has(fifth) && /b?7/.test(f);
      if (set.size !== full.size - (omit ? 1 : 0) || ![...set].every(p => full.has(p))) continue;
      const tones = build(root.name, f), inv = tones.findIndex(t => parseNote(t).pc === bass.pc);
      out.push({ root: root.name, suffix, tones, formula: f, omit, inversion: inv,
        name: root.name + suffix + (inv ? '/' + bass.name : '') });
    }
  const score = c => (c.omit ? 10 : 0) + (c.inversion ? 3 : 0) + c.formula.split(' ').length / 10;
  return out.sort((a, b) => score(a) - score(b));
}

const ALIAS = { M:'', maj:'', min:'m', '-':'m', '°':'dim', 'º':'dim', '+':'aug', 'ø':'m7b5', M7:'maj7', '7M':'maj7', min7:'m7', '-7':'m7', '°7':'dim7', 'º7':'dim7', sus:'sus4', '69':'6/9' };
export function parseChord(t) {
  const m = /^([A-G](?:#|b)?)(.*?)(?:\/([A-G](?:#|b)?))?$/.exec(t);
  if (!m) return null;
  const type = ALIAS[m[2]] ?? m[2];
  return Object.hasOwn(CHORDS, type) ? { root: m[1], raw: m[2], type, bass: m[3] } : null;
}
export function transpose(text, from, to) {
  const a = parseNote(from), b = parseNote(to), bad = [];
  const move = n => { const x = parseNote(n); return spell(x.l + b.l - a.l, mod(x.pc + b.pc - a.pc), true); };
  const result = text.split(/(\s+|\||,)/).map(t => {
    if (/^(\s*|\||,|-|–)$/.test(t)) return t;
    const c = parseChord(t);
    if (!c) { bad.push(t); return t; }
    return move(c.root) + c.raw + (c.bass ? '/' + move(c.bass) : '');
  }).join('');
  return { result, bad };
}

export const SCALES = {
  'Maior':'1 2 3 4 5 6 7', 'Menor natural':'1 2 b3 4 5 b6 b7',
  'Menor harmônico':'1 2 b3 4 5 b6 7', 'Menor melódico':'1 2 b3 4 5 6 7'
};
export function field(tonic, scale, sevenths = false) {
  const notes = build(tonic, SCALES[scale]);
  return notes.map((root, i) => {
    const tones = (sevenths ? [0,2,4,6] : [0,2,4]).map(k => notes[(i + k) % 7]);
    const r = parseNote(root).pc, want = tones.map(n => mod(parseNote(n).pc - r)).sort((x,y) => x-y).join();
    const type = Object.keys(CHORDS).find(k => [...pcs(0, CHORDS[k])].sort((x,y) => x-y).join() === want);
    let roman = ['I','II','III','IV','V','VI','VII'][i];
    if (/^(m(?!aj)|dim)/.test(type)) roman = roman.toLowerCase();
    const fn = ['Tônica','Subdominante','Tônica','Subdominante','Dominante','Tônica','Dominante'][i];
    return { roman, chord: root + type, tones, fn };
  });
}

export function analyzeKey(text) {
  const chords = text.split(/[\s|,–-]+/).filter(Boolean).map(t => {
    const c = parseChord(t);
    if (!c) throw new Error(`Acorde não reconhecido: ${t}`);
    return { ...c, text: t, set: pcs(parseNote(c.root).pc, CHORDS[c.type]) };
  });
  if (!chords.length) return [];
  const keys = [];
  for (const tonic of ['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'])
    for (const mode of ['Maior','Menor natural']) {
      const notes = build(tonic, SCALES[mode]), scale = notes.map(n => parseNote(n).pc);
      const allowed = new Set(scale);
      let score = 0;
      const degrees = chords.map((c, i) => {
        const pc = parseNote(c.root).pc, d = scale.indexOf(pc);
        const dominant = mode !== 'Maior' && d === 4 && ['','7'].includes(c.type);
        const fits = d >= 0 && (dominant || [...c.set].every(p => allowed.has(p)));
        if (fits) score += 2;
        if (fits && d === 0) score += 0.5 + (i === 0 ? 1 : 0) + (i === chords.length - 1 ? 1 : 0);
        if (dominant) score += 1;
        if (!fits) return `${c.text}: fora do campo`;
        const f = field(tonic, mode)[d];
        let roman = f.roman.toUpperCase();
        if (/^(m(?!aj)|dim)/.test(c.type)) roman = roman.toLowerCase();
        return `${c.text}: ${roman} (${f.fn})`;
      });
      keys.push({ name: `${tonic} ${mode === 'Maior' ? 'maior' : 'menor'}`, score, degrees, notes });
    }
  return keys.sort((a, b) => b.score - a.score).slice(0, 3);
}
