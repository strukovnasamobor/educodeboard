// EduCodeBoard: klase (C++ class, pseudokod klasa, C struktura _Ime s funkcijama _Ime_metoda).
// Klasa se za izvođenje i prijevod svodi na strukturu i funkcije s pokazivačem _this, a u C++-u i pseudokodu ponovno se sastavlja.
(function () {
'use strict';
const L0 = l => (l === 'ps' ? 'pseudo' : l), K = () => self.ZKonst, W = '\\p{L}\\p{N}_';
const cut = (code, E) => { E = E.map((e, k) => [...e, k]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[3] - a[3]); for (const [a, b, s] of E) code = code.slice(0, a) + s + code.slice(b); return code; };
const ACC = { private: 'private', public: 'public', protected: 'protected' };
const PACC = w => (/^javn[iao]$/i.test(w) ? 'public' : /^privatn[iao]$/i.test(w) ? 'private' : /^za[šs]ti[ćc]en[iao]$/i.test(w) ? 'protected' : null);
const PMOD = /^(?:javn[iao]|privatn[iao]|za[šs]ti[ćc]en[iao]|konstantn[iao]|stati[čc]k[iao]|virtualn[iao]|apstraktn[iao]|prijateljsk[iao])$/i;
const has = (code, lang) => { lang = L0(lang); return lang === 'cpp' ? /\bclass\s+[\p{L}_]|\bstruct\s+[\p{L}\p{N}_]+\s*\{[^}]*\)\s*(?:const\s*)?\{/u.test(code) : lang === 'pseudo' ? /(?:^|\n)[ \t]*klasa\s+[\p{L}_]/u.test(code) : lang === 'c' ? /\btypedef\s+struct\s+_([\p{L}\p{N}_]+)\s*\{[^{}]*\}\s*\1\s*;/u.test(code) : false; };
const mask = (code, lang) => { const m = code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => w.replace(/[^\n]/g, ' ')); return m; };
const near = (w, L) => { const d = (a, b) => { const r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const t = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return r[b.length]; }; let q = null, m = Math.min(4, Math.floor(w.length / 2)) + .5; for (const x of L) { const k = x.toLowerCase().startsWith(w.toLowerCase()) || w.toLowerCase().startsWith(x.toLowerCase()) ? 1 : d(w.toLowerCase(), x.toLowerCase()); if (k < m) { m = k; q = x; } } return q; };
class KErr extends Error { constructor(msg, i, e) { super(msg); this.i = i; this.e = e; } }
const clo = (T, i) => { const o = T[i].s, c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let j = i; j < T.length; j++) { if (T[j].s === o) d++; else if (T[j].s === c && !--d) return j; } return T.length - 1; };

/* ---------- model klase iz C++-a i pseudokoda ---------- */
function parse(code, lang) {
  const PS = lang === 'pseudo', T = K().toks(code, lang), S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id', C = new Map(), bad = [];
  const no = (j, what) => bad.push({ i: T[j].i, e: T[j].e, msg: (/anje$/.test(what.split(' ')[0]) ? what + ' zasad nije podržano.' : what + ': zasad nije podržano.') });
  const params = (a, z) => { // tokeni između zagrada
    const P = []; let d = 0, s = a; for (let j = a; j <= z; j++) { const t = S(j); if (j === z || t === ',' && !d) { if (j > s) { let n = -1, dm = 0, eq = false; for (let q = s; q < j; q++) { if (S(q) === '=') { eq = true; break; } if (S(q) === '[') { dm++; q = clo(T, q); } else if (id(q) && S(q + 1) !== '<') n = q; } if (n >= 0) P.push({ n: S(n), ty: code.slice(T[s].i, T[n].i).trim(), dm, txt: code.slice(T[s].i, T[j - 1].e), i: T[n].i, eq }); if (eq) no(n, 'Zadana vrijednost parametra'); } s = j + 1; } else if ('([{<'.includes(t)) d++; else if (')]}>'.includes(t)) d--; }
    return P;
  };
  let d = 0;
  for (let j = 0; j < T.length; j++) {
    const s = S(j);
    if (!d && id(j) && (PS ? /^klasa$/i.test(s) : s === 'class' || s === 'struct') && id(j + 1)) {
      let b = j + 2; while (T[b] && !/^[{;(]$/.test(S(b))) b++; if (S(b) !== '{') continue; const e = clo(T, b);
      let fn = false; for (let q = b + 1, z = 0; q < e; q++) { if (S(q) === '{') z++; else if (S(q) === '}') z--; else if (!z && S(q) === '(') fn = true; else if (!z && (ACC[S(q)] && S(q + 1) === ':')) fn = true; }
      if (s === 'struct' && !fn) { j = e; continue; }
      const c = { n: S(j + 1), kw: s, a: T[j].i, h: T[j + 1], b: T[b].i, e: T[e].i, end: S(e + 1) === ';' ? T[e + 1].e : T[e].e, F: [], M: [], ctor: null, parts: [] };
      if (S(b - 1) !== c.n) no(b - 1, 'Nasljeđivanje'); if (S(j - 1) === '>') no(j, 'Predložak klase');
      if (!PS && S(e + 1) !== ';') bad.push({ i: T[e].i, e: T[e].e, msg: 'Nedostaje „;” iza definicije klase.' });
      C.set(c.n, c); let acc = s === 'struct' ? 'public' : 'private', k = b + 1;
      // pseudokod bez „;”: član završava na kraju retka
      const nl = j => PS && j < e && !/^[,;=({[]$/.test(S(j)) && S(j - 1) !== ',' && code.slice(T[j - 1].e, T[j].i).includes('\n');
      while (k < e) {
        const m0 = k;
        if (!PS && ACC[S(k)] && S(k + 1) === ':') { acc = S(k); c.parts.push({ k: 'lab', a: T[k].i, e: T[k + 1].e }); k += 2; continue; }
        if (S(k) === ';') { k++; continue; }
        let A = acc, cm = false;
        if (PS) { A = 'private'; while (id(k) && PMOD.test(S(k))) { const w = S(k); A = PACC(w) || A; if (/^konst/i.test(w)) cm = true; else if (!PACC(w)) no(k, /^stat/i.test(w) ? 'Statički član klase' : /^prij/i.test(w) ? 'Prijateljska funkcija' : 'Virtualna metoda'); k++; } }
        else while (/^(static|virtual|friend|explicit|inline)$/.test(S(k))) { if (S(k) === 'static') no(k, 'Statički član klase'); if (S(k) === 'virtual') no(k, 'Virtualna metoda'); if (S(k) === 'friend') no(k, 'Prijateljska funkcija'); k++; }
        let q = k, z = 0; for (; q < e; q++) { const t = S(q); if (t === '<') z++; else if (t === '>') z--; else if (!z && /^[;({=]$/.test(t) || t === 'operator' || t === '~') break; if (nl(q + 1)) { q++; break; } }
        if (S(q) === 'operator') { no(q, 'Preopterećenje operatora'); while (q < e && S(q) !== '(') q++; } if (S(q) === '~') { no(q, 'Destruktor'); while (q < e && S(q) !== '(') q++; }
        if (S(q) === '(') {
          const nm = q - 1, r = clo(T, q), ct = PS ? /^konstruktor$/i.test(S(nm)) : S(nm) === c.n && nm === k; let x = r + 1; if (S(x) === 'const') { cm = true; x++; }
          if (S(x) === ':' && !PS) { no(x, 'Lista inicijalizacije'); while (x < e && S(x) !== '{') x++; } if (S(x) === '=') no(x, 'Čista virtualna metoda');
          const m = { n: ct ? '' : S(nm), acc: A, cst: cm, ct, P: params(q + 1, r), a: T[m0].i, nm: T[nm], c, ret: '' };
          m.ret = ct ? 'void' : PS ? code.slice(T[k + 1] ? T[k + 1].i : T[nm].i, T[nm].i).trim() : code.slice(T[k].i, T[nm].i).trim(); if (PS && !ct && !/^(funkcija|potprogram)$/i.test(S(k))) bad.push({ i: T[k].i, e: T[k].e, msg: 'Ispred imena metode piše se riječ funkcija.' });
          m.po = T[q].i; m.pz = T[r].e;
          if (S(x) === '{') { const y = clo(T, x); m.bo = T[x].i; m.bz = T[y].e; k = y + 1; if (S(k) === ';') k++; } else { while (x < e && S(x) !== ';' && !nl(x)) x++; m.proto = true; k = S(x) === ';' ? x + 1 : x; }
          m.e = T[k - 1].e; const old = ct ? c.ctor : c.M.find(o => o.n === m.n);
          if (old) bad.push({ i: T[nm].i, e: T[nm].e, msg: ct ? 'Više konstruktora u klasi zasad nije podržano.' : 'Metoda ' + m.n + ' već postoji u klasi ' + c.n + '.' }); else if (ct) c.ctor = m; else c.M.push(m);
          c.parts.push({ k: 'met', m, a: m.a, e: m.e });
        } else {
          // atributi: tip a, *b, c[3];
          if (S(q) === '=') no(q, 'Početna vrijednost atributa'); while (q < e && S(q) !== ';' && !nl(q)) q++; const sc = S(q) === ';' ? 1 : 0;
          let x = k, st = -1; { let y = k, z2 = 0, last = -1; for (; y < q; y++) { const t = S(y); if (t === '<') z2++; else if (t === '>') z2--; else if (!z2 && /^[,;[=]$/.test(t)) break; else if (id(y) && !z2) last = y; } st = last; }
          if (st < 0) { k = Math.max(q + sc, k + 1); continue; } let te = st; while (/^[*&]$/.test(S(te - 1))) te--;
          const ty = te > x ? code.slice(T[x].i, T[te - 1].e) : '', ty0 = { ty };
          for (let y = te; y < q;) { let p = 0; while (/^[*&]$/.test(S(y))) { p++; y++; } const n = y; let dm = 0, ds = ''; y++; while (S(y) === '[') { const r = clo(T, y); ds += code.slice(T[y].i, T[r].e); dm++; y = r + 1; } if (id(n)) { if (c.F.some(f => f.n === S(n))) bad.push({ i: T[n].i, e: T[n].e, msg: 'Atribut ' + S(n) + ' već postoji u klasi ' + c.n + '.' }); c.F.push({ n: S(n), ty, p, dm, ds, acc: A, i: T[n].i, a: T[m0].i }); } while (y < q && S(y) !== ',') y++; y++; }
          c.parts.push({ k: 'fld', a: T[m0].i, e: T[q - 1 + sc].e, ty0 }); k = q + sc;
        }
      }
      for (const f of c.F) { const o = c.M.find(m => m.n === f.n); if (o) bad.push({ i: o.nm.i, e: o.nm.e, msg: 'Metoda i atribut klase ' + c.n + ' ne mogu imati isto ime (' + f.n + ').' }); }
      j = S(e + 1) === ';' ? e + 1 : e; continue;
    }
    // definicija izvan klase: int Tocka::getX() const { … }
    if (!d && s === '::' && id(j - 1) && C.has(S(j - 1)) && (id(j + 1) || S(j + 1) === '~')) {
      const c = C.get(S(j - 1)), nm = j + 1, q = j + 2; if (S(q) === '(') {
        const ct = PS ? /^konstruktor$/i.test(S(nm)) : S(nm) === c.n, r = clo(T, q); let x = r + 1; if (S(x) === 'const') x++; if (S(x) === ':' && !PS) { no(x, 'Lista inicijalizacije'); while (T[x] && S(x) !== '{') x++; }
        const o = ct ? c.ctor : c.M.find(m => m.n === S(nm)); let h = j - 1; while (h > 0 && !/^[;}]$/.test(S(h - 1)) && !/\n\s*#[^\n]*\n\s*$/.test(code.slice(T[h - 1].e, T[h].i))) h--;
        if (!o) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Klasa ' + c.n + ' nema ' + (ct ? 'konstruktor.' : 'metodu ' + S(nm) + '.') });
        else if (S(x) === '{') { const y = clo(T, x); if (o.bo !== undefined) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Metoda ' + S(nm) + ' već je napisana.' }); Object.assign(o, { out: { a: T[h].i, e: T[y].e }, P: params(q + 1, r), po: T[q].i, pz: T[r].e, bo: T[x].i, bz: T[y].e }); o.nm = T[nm]; j = y; continue; }
      }
    }
    if (s === '{') d++; else if (s === '}') d--;
  }
  for (const c of C.values()) for (const m of [c.ctor, ...c.M]) if (m && m.bo === undefined && !bad.some(b => b.i >= m.a && b.i < m.e)) bad.push({ i: m.nm.i, e: m.nm.e, msg: (m.ct ? 'Konstruktor klase ' + c.n : 'Metoda ' + m.n) + ' nema tijelo.' });
  return { T, C, bad };
}

/* ---------- svođenje na strukturu i funkcije ---------- */
// run: retci ostaju isti, imena atributa se ne mijenjaju
function lower(code, lang, run) {
  const PS = lang === 'pseudo', P = parse(code, lang), { T, C, bad } = P; if (!C.size) return null;
  const S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id', E = [], at = new Map(T.map((t, j) => [t.i, j])), NL = run && !PS ? ' ' : '\n';
  const mf = f => (run || f.acc === 'public' ? f.n : '_' + f.acc + '_' + f.n), fnn = (c, m) => (run ? c.n + '__' + (m.ct ? 'konstruktor' : m.n) : '_' + c.n + '_' + (m.ct ? 'constructor' : (m.acc === 'public' ? '' : m.acc + '_') + m.n)), mk = c => (run ? c.n + '__novi' : '_' + c.n + '_create');
  const say = (j, msg) => bad.push({ i: T[j].i, e: T[j].e, msg });
  // tipovi varijabli po dosegu; Tocka:: i oznake pristupa ne smetaju
  let ms = code; if (!PS) for (const c of C.values()) ms = ms.replace(new RegExp('(?<![' + W + '])' + c.n + '(\\s*)::(\\s*)' + c.n + '(?=\\s*\\()', 'gu'), w => 'T' + w.slice(1, w.length - c.n.length).replace(/[^\n]/g, ' ') + c.n);
  for (const c of C.values()) ms = ms.replace(new RegExp('(?<![' + W + '])' + c.n + '(\\s*)::(?=\\s*[~' + W.slice(0) + '])', 'gu'), w => w.replace(/[^\n]/g, ' '));
  if (PS) ms = ms.replace(/(?<![\p{L}\p{N}_])(?:javn[iao]|privatn[iao]|za[šs]ti[ćc]en[iao]|konstantn[iao])(?=\s)/giu, w => ' '.repeat(w.length)).replace(/(?<![\p{L}\p{N}_])konstruktor(?=\s*\()/giu, w => 'funkcija kk'.padEnd(w.length).slice(0, w.length));
  const R = K().scan(ms, lang, true), own = new Map(); for (const d of R.D) for (const u of d.uses) own.set(u, d);
  // strukture bez metoda (za a.b.c)
  const ST = new Map(); for (const m of mask(code).matchAll(PS ? /struktura\s+([\p{L}_][\p{L}\p{N}_]*)\s*\{([^{}]*)\}/gu : /\bstruct\s+([\p{L}\p{N}_]+)\s*\{([^{}()]*)\}/gu)) if (!C.has(m[1])) ST.set(m[1], { n: m[1], F: m[2].split(';').flatMap(x => { const h = x.trim().match(/^([\s\S]*?[\p{L}\p{N}_>])\s*([*&\s]*[\p{L}_][\p{L}\p{N}_]*(?:\s*\[[^\]]*\])*(?:\s*,[\s\S]*)?)$/u); return h ? h[2].split(',').map(v => { const n = v.match(/([*&\s]*)([\p{L}_][\p{L}\p{N}_]*)((?:\s*\[[^\]]*\])*)/u); return { n: n[2], ty: h[1], p: (n[1].match(/\*/g) || []).length, dm: (n[3].match(/\[/g) || []).length, acc: 'public' }; }) : []; }), M: [] });
  const cls = n => C.get(n) || ST.get(n);
  const ty = (s, p, a) => { s = String(s || '').replace(/(?<![\p{L}\p{N}_])(?:const|konstanta|struct|static)(?![\p{L}\p{N}_])/gu, '').trim(); p = p || 0; a = a || 0; let m; while ((m = s.match(/([*&]|\[\s*\])\s*$/))) { if (m[1] === '*') p++; else if (m[1] !== '&') a++; s = s.slice(0, m.index).trim(); } if ((m = s.match(/^(?:vector|vektor|array|list)\s*<\s*([\s\S]*?)(?:,\s*\d+)?\s*>$/))) { const x = ty(m[1]); return { n: x.n, p: x.p, a: x.a + a + 1, vp: p }; } return { n: s, p, a }; };
  const dty = d => { const j = at.get(d.i); let a = 0, k = j + 1; while (S(k) === '[') { a++; k = clo(T, k) + 1; } return ty(d.ty, d.ptr ? 1 : 0, a); };
  // povratni tipovi funkcija
  const FR = new Map(); { const m = mask(ms); if (!PS) for (const x of m.matchAll(/(?:^|[;}\n])\s*((?:const\s+)?[\p{L}_][\p{L}\p{N}_:]*(?:\s*<[^;(){}]*>)?[\s*&]+)([\p{L}_][\p{L}\p{N}_]*)\s*\([^;{}]*\)\s*(?:const\s*)?\{/gu)) FR.set(x[2], ty(x[1])); }
  // u kojoj je metodi mjesto p
  const BD = []; for (const c of C.values()) for (const m of [c.ctor, ...c.M]) if (m && m.bo !== undefined) BD.push({ c, m, a: m.bo, e: m.bz });
  const inM = p => BD.find(b => p > b.a && p < b.e), refs = new Set(), made = new Set(), skip = new Set(); let sub = 0;
  const argc = (o, c, lab) => { let n = c > o + 1 ? 1 : 0, d = 0; for (let j = o + 1; j < c; j++) { if ('([{'.includes(S(j))) d++; else if (')]}'.includes(S(j))) d--; else if (S(j) === ',' && !d) n++; } return n; };
  const cnt = (n, w) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? w : w + 'a'), chk = (j, m, c, n) => { if (n !== m.P.length) say(j, (m.ct ? 'Konstruktor klase ' + c.n : 'Metoda ' + m.n) + ' prima ' + cnt(m.P.length, 'argument') + ', a poslano je ' + n + '.'); };
  const see = (j, c, m, w) => { if (m.acc !== 'public' && (!w || w.c !== c)) say(j, m.n + ' je ' + (m.acc === 'private' ? 'privatni' : 'zaštićeni') + ' član klase ' + c.n + '.'); };
  const inClass0 = j => [...C.values()].some(c => T[j].i >= c.a && T[j].i < c.end);
  const THIS = PS ? /^ovaj$/ : /^this$/;
  // tip izraza koji počinje u i (povratni tip funkcija u pseudokodu)
  const rty = (c, m) => { if (m.rt) return m.rt; m.rt = { n: '', p: 0, a: 0 }; if (m.ret && !(PS && m.ret === '')) m.rt = ty(m.ret); else if (PS && m.bo !== undefined) for (let j = at.get(m.bo); T[j] && T[j].i < m.bz; j++) if (/^vrati$/i.test(S(j)) && id(j + 1)) { const n = S(j + 1), d = own.get(T[j + 1].i), f = c && c.F && c.F.find(x => x.n === n); m.rt = C.has(n) ? { n, p: 0, a: 0 } : d ? dty(d) : f ? ty(f.ty, f.p, f.dm) : m.rt; break; } return m.rt; };
  if (PS) { const m = mask(ms); for (const x of m.matchAll(/(?:^|\n)[ \t]*(?:funkcija|potprogram)\s+(?:[\p{L}_][\p{L}\p{N}_]*\s+)?([\p{L}_][\p{L}\p{N}_]*)\s*\([^\n]*\)\s*\{/giu)) { const o = x.index + x[0].length - 1; let j = at.get(o); if (j !== undefined && !FR.has(x[1])) FR.set(x[1], rty(null, { ret: '', bo: o, bz: T[clo(T, j)].e })); } }
  // lanac: x.a[1].m(…)
  const mut = (i, k, w, f, j) => { const a = S(k), pre = /^(\+\+|--)$/.test(S(i - 1)); if (w && w.m.cst && (/^(=|\+=|-=|\*=|\/=|%=|\+\+|--)$/.test(a) || pre || PS && /^ulaz$/i.test(S(i - 1)))) say(j, 'Metoda ' + w.m.n + ' je konstantna i ne može mijenjati ' + f + '.'); };
  const chain = (i, t0, k, pre0, w, self0) => {
    let t = t0, pre = pre0, wr = [], rv = false, fld = self0, fj = i;
    for (;;) {
      const s = S(k);
      if (s === '[' && t) { k = clo(T, k) + 1; t = t.a ? { ...t, a: t.a - 1 } : { ...t, p: Math.max(0, t.p - 1) }; continue; }
      if ((s === '.' || s === '->') && id(k + 1) && t) {
        const c = !t.a && cls(t.n), n = S(k + 1); if (!c) break; const call = S(k + 2) === '(';
        if (call) {
          const m = c.M.find(x => x.n === n); if (!m) { if (C.has(c.n)) { const q = near(n, c.M.map(x => x.n)); say(k + 1, 'Klasa ' + c.n + ' nema metodu ' + n + '.' + (q ? ' Misliš li ' + q + '?' : '')); } break; }
          const z = clo(T, k + 2), n0 = argc(k + 2, z); see(k + 1, c, m, w); chk(k + 1, m, c, n0); if (PS) argz(k + 2, z, m.rf);
          if (t.rf) ; else if (s === '.' && t.p || s === '->' && !t.p) say(k, t.p ? S(k - 1) + ' je pokazivač: umjesto . piše se ->' : S(k - 1) + ' nije pokazivač: umjesto -> piše se .');
          if (rv && !t.p) say(k + 1, 'Metoda se poziva nad varijablom: rezultat funkcije najprije spremi u varijablu.');
          if (w && w.m.cst && w.c === c && !m.cst && self0 === true) say(k + 1, 'Metoda ' + w.m.n + ' je konstantna i ne može pozvati metodu ' + m.n + ', koja nije konstantna.');
          wr.push(fnn(c, m) + '(' + (t.p ? '' : '&')); E.push([T[k].i, T[k + 2].e, n0 ? ', ' : '']); t = rty(c, m); rv = true; k = z + 1; fld = null; continue;
        }
        const f = c.F.find(x => x.n === n); if (!f) { if (C.has(c.n)) { const q = near(n, c.F.map(x => x.n)); say(k + 1, c.M.some(x => x.n === n) ? 'Metoda ' + n + ' poziva se sa zagradama: ' + n + '().' : 'Klasa ' + c.n + ' nema atribut ' + n + '.' + (q ? ' Misliš li ' + q + '?' : '')); } break; }
        if (t.rf && s === '.') E.push([T[k].i, T[k].e, '->']); see(k + 1, c, f, w); if (mf(f) !== n) E.push([T[k + 1].i, T[k + 1].e, mf(f)]); if (fld === true) fld = f.n; fj = k + 1; t = ty(f.ty, f.p, f.dm); k += 2; continue;
      }
      break;
    }
    if (typeof fld === 'string') mut(i, k, w, fld, fj);
    // pseudokod: cijeli atribut prima cijeli broj
    if (run && PS && S(k) === '=' && t && !t.p && !t.a && /(?:^|\s)cijeli$/iu.test(t.n) && T[k + 1]) { const lf = code.indexOf('\n', T[k].i); let z = k; while (T[z + 1] && (lf < 0 || T[z + 1].i < lf) && !/^[;}]$/.test(S(z + 1))) z++; if (z > k && !(z === k + 1 && /^\d+$/.test(S(z)))) E.push([T[k].e, T[k].e, ' cijeli('], [T[z].e, T[z].e, ')']); }
    if (pre || wr.length) E.push([T[i].i, T[i].i, wr.reverse().join('') + pre]);
    return k;
  };
  // u pseudokodu je referenca na objekt pokazivač _ref_t
  const RFN = new Map(), refd = d => PS && d && d.prm && d.ref && C.has(ty(d.ty).n);
  const rix = P => P.map((p, x) => (C.has(ty(p.ty).n) && /&\s*$/.test(p.ty) ? x : -1)).filter(x => x >= 0);
  if (PS) { const g = (n, P) => { const L = rix(P); if (L.length) RFN.set(n, L); }; for (const c of C.values()) for (const m of [c.ctor, ...c.M]) if (m) { m.rf = rix(m.P); if (m.ct && m.rf.length) RFN.set(c.n, m.rf); } for (let j = 0; j < T.length; j++) if (/^(funkcija|potprogram)$/i.test(S(j)) && !inClass0(j)) { let q = j + 1; while (id(q)) q++; if (S(q) === '(') { const z = clo(T, q), A = []; let d = 0, a = q + 1; for (let k = a; k <= z; k++) { const t = S(k); if (k === z || t === ',' && !d) { let n = k - 1; while (n > a && !id(n)) n--; A.push({ ty: k > a ? code.slice(T[a].i, T[n].i).trim() : '' }); a = k + 1; } else if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) d--; } g(S(q - 1), A); } } }
  const argz = (o, z, L) => { if (!L || !L.length) return; let d = 0, x = 0, a = o + 1; for (let k = a; k <= z; k++) { const t = S(k); if (k === z || t === ',' && !d) { if (k > a && L.includes(x)) { const u = own.get(T[a].i); if (k === a + 1 && refd(u)) bare.add(a); else if (S(a) === '*' && k === a + 2) E.push([T[a].i, T[a].e, '']); else if (k === a + 2 && S(a) === '*' ) ; else E.push([T[a].i, T[a].i, '&']); } x++; a = k + 1; } else if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) d--; } }, bare = new Set();
  // zaglavlja i atributi obrađuju se zasebno
  const inClass = j => { for (const c of C.values()) if (T[j].i >= c.a && T[j].i < c.end) return c; return null; };
  const hdr = j => { const p = T[j].i, c = inClass(j); if (c) return !inM(p); for (const b of BD) if (b.m.out && p >= b.m.out.a && p <= b.a) return true; return false; };
  // deklaracije objekata s konstruktorom
  const G = new Map(), glob = []; for (const d of R.D) if (!d.prm && !d.cls) { const g = G.get(d.sid) || []; g.push(d); G.set(d.sid, g); }
  const mainAt = (() => { if (PS) { const j = T.findIndex(t => /^po[čc]etak$/i.test(t.s)); return j < 0 ? -1 : S(j + 1) === ';' ? T[j + 1].e : T[j].e; } const j = T.findIndex((t, k) => t.s === 'main' && S(k + 1) === '('); if (j < 0) return -1; const z = clo(T, j + 1); return S(z + 1) === '{' ? T[z + 1].e : -1; })();
  const sepOf = p => { const ind = (code.slice(code.lastIndexOf('\n', p - 1) + 1, p).match(/^\s*/) || [''])[0]; return run ? (PS ? ';\n\u0002' : '; ') : ';\n' + ind; };
  const cons = new Map();
  for (const g of G.values()) {
    const t = ty(g[0].ty), c = C.get(t.n); if (!c || hdr(at.get(g[0].i))) continue;
    if (g[0].c) { const j = at.get(g[0].ts); let q = j; while (q > 0 && !/^(const|konstanta)$/.test(S(q)) && q > j - 3) q--; if (/^(const|konstanta)$/.test(S(q))) { for (const d of g) cons.set((d.fn || '') + ' ' + d.name, 1); if (c.ctor) E.push([T[q].i, T[q + 1].i, run ? ' '.repeat(T[q + 1].i - T[q].i) : '']); } }
    const top = !g[0].fn, sep = sepOf(g[0].ts), ini = [];
    g.forEach((d, x) => {
      const j = at.get(d.i); let k = j + 1, dm = 0; while (S(k) === '[') { dm++; k = clo(T, k) + 1; }
      if (d.ptr || d.ref || t.p || t.a || dm > 1) return;
      const nx = S(k), last = x === g.length - 1; let args = null, a = T[k - 1].e, b = a, z = k;
      if (dm) { if (c.ctor && !/^[={]$/.test(nx)) { if (c.ctor.P.length) { say(j, 'Konstruktor klase ' + c.n + ' prima ' + cnt(c.ctor.P.length, 'argument') + ': polju ' + d.name + ' treba popis početnih vrijednosti.'); return; }
        if (run) made.add(c); const N = code.slice(T[j + 1].e, T[clo(T, j + 1)].i).trim(), cl = fnn(c, c.ctor) + '(&' + d.name + '[_i])', ln = run ? (PS ? '\n\u0002' : ' ') : sep.slice(1), in1 = run ? '' : '    ';
        ini.push([a, run && !PS ? '; ' + c.n + '__niz(' + d.name + ', ' + N + ');' : PS ? ';' + ln + 'za _i = 0 do ' + N + ' - 1 činiti' + ln + '{' + ln + in1 + cl + ';' + ln + '}' : ';' + ln + 'for (int _i = 0; _i < ' + N + '; _i++)' + ln + '{' + ln + in1 + cl + ';' + ln + '}', a]); } return; }
      if (nx === '(' || nx === '{') { z = clo(T, k); if (!c.ctor) { if (nx === '{') return; if (argc(k, z) === 1) { E.push([T[k].i, T[k].e, ' = '], [T[z].i, T[z].e, '']); return; } if (argc(k, z) || 1) { say(j, 'Klasa ' + c.n + ' nema konstruktor.'); return; } } args = [k, z]; }
      else if (nx === '=' && S(k + 1) === c.n && S(k + 2) === '(' && /^[;,]?$/.test(S(clo(T, k + 2) + 1))) { if (!c.ctor) { say(k + 1, 'Klasa ' + c.n + ' nema konstruktor.'); return; } args = [k + 2, clo(T, k + 2)]; skip.add(k + 1); }
      else if (nx === '=' || PS && T[k] && /^(u|iz)$/.test(nx) || nx === ':') return;
      if (!c.ctor) return;
      if (args && argc(...args) === 1 && c.ctor.P.length !== 1 && id(args[0] + 1) && own.get(T[args[0] + 1].i) && dty(own.get(T[args[0] + 1].i)).n === c.n) { E.push([T[k].i, T[args[0]].e, ' = '], [T[args[1]].i, T[args[1]].e, '']); return; } // kopija
      chk(j, c.ctor, c, args ? argc(...args) : 0); if (PS && args) argz(args[0], args[1], c.ctor.rf); const n0 = args && argc(...args);
      if (top) { glob.push(fnn(c, c.ctor) + '(&' + d.name + (n0 ? ', ' + code.slice(T[args[0]].e, T[args[1]].i) : '') + ');'); if (args) E.push([T[k].i, T[args[1]].e, '']); return; }
      if (args) { E.push([T[k].i, T[args[0]].e, sep + fnn(c, c.ctor) + '(&' + d.name + (n0 ? ', ' : '')]); if (S(args[1]) === '}') E.push([T[args[1]].i, T[args[1]].e, ')']); }
      else E.push([a, a, sep + fnn(c, c.ctor) + '(&' + d.name + ')']);
      sub++;
    });
    for (const [a, s] of ini) { const j = T.findIndex(t => t.i >= a); if (S(j) === ';') E.push([a, T[j].e, s]); else say(at.get(g[0].i), 'Polje objekata deklariraj u zasebnoj naredbi.'); }
    if (c.ctor && g.length > 1 && !top && !ini.length) g.forEach((d, x) => { if (!x) return; const j = at.get(d.i); let q = j - 1; while (q > 0 && S(q) !== ',') q--; E.push([T[q].i, T[q].e, sep + code.slice(d.ts, d.te)]); });
  }
  // izrazi
  for (let i = 0; i < T.length; i++) {
    const t = T[i], s = t.s; if (hdr(i)) continue; const w = inM(t.i), pv = S(i - 1);
    if (s === '(' && S(i + 1) === '*' && id(i + 2) && S(i + 3) === ')' && /^(\.|->)$/.test(S(i + 4))) { const d = own.get(T[i + 2].i), b = w && THIS.test(S(i + 2)) ? { n: w.c.n, p: 1, a: 0 } : d ? dty(d) : null; if (b && b.p === 1 && !b.a && cls(b.n)) { E.push([T[i].i, T[i + 2].i, ''], [T[i + 3].i, T[i + 3].e, '']); chain(i + 2, { ...b, rf: 1 }, i + 4, '', w, THIS.test(S(i + 2)) || null); } else if (b && b.p) chain(i, { ...b, p: b.p - 1 }, i + 4, '', w, THIS.test(S(i + 2)) || null); continue; }
    if (t.k !== 'id' || /^(\.|->|::)$/.test(pv) || skip.has(i)) continue;
    if (THIS.test(s)) { if (!w) { if (!PS || !own.has(t.i)) say(i, s + ' se koristi samo u metodi.'); continue; } E.push([t.i, t.e, '_this']); chain(i, { n: w.c.n, p: 1, a: 0 }, i + 1, '', w, true); continue; }
    const d = own.get(t.i), nx = S(i + 1);
    if (w && !(d && d.fn)) {
      const f = w.c.F.find(x => x.n === s), m = w.c.M.find(x => x.n === s);
      if (f && nx !== '(') { E.push([t.i, t.e, mf(f)]); chain(i, ty(f.ty, f.p, f.dm), i + 1, '_this->', w, f.n); continue; }
      if (m && nx === '(') { const z = clo(T, i + 1), n = argc(i + 1, z); chk(i, m, w.c, n); if (PS) argz(i + 1, z, m.rf); if (w.m.cst && !m.cst) say(i, 'Metoda ' + w.m.n + ' je konstantna i ne može pozvati metodu ' + m.n + ', koja nije konstantna.'); E.push([t.i, T[i + 1].e, fnn(w.c, m) + '(_this' + (n ? ', ' : '')]); const r = rty(w.c, m); if (/^(\.|->|\[)$/.test(S(z + 1)) && cls(r.n)) { if (r.p) chain(i, r, z + 1, '', w, null); else if (S(z + 1) === '.' && S(z + 3) === '(') say(z + 2, 'Metoda se poziva nad varijablom: rezultat funkcije najprije spremi u varijablu.'); else chain(i, r, z + 1, '', w, null); } continue; }
      if (m && !d && nx !== '(' && !(PS && /^(ispis|izlaz|ulaz)$/i.test(s))) { say(i, 'Metoda ' + s + ' poziva se sa zagradama: ' + s + '().'); continue; }
    }
    if (C.has(s) && nx === '(' ) { const c = C.get(s), z = clo(T, i + 1), n = argc(i + 1, z); if (!c.ctor) { if (n === 1) continue; say(i, 'Klasa ' + s + ' nema konstruktor.'); continue; } chk(i, c.ctor, c, n); if (PS) argz(i + 1, z, c.ctor.rf); made.add(c); E.push([t.i, t.e, mk(c)]); continue; }
    if (d) { if (i === d.tok || t.i === d.i) continue; if (refd(d)) { const o = S(i + 1) === '.', b = o || bare.has(i); E.push([t.i, t.e, b ? '_ref_' + s : pv === '&' ? '_ref_' + s : S(i + 1) === '=' && /^[;{}]?$/.test(pv) ? '*_ref_' + s : '(*_ref_' + s + ')']); if (pv === '&') E.push([T[i - 1].i, T[i - 1].e, '']); if (o) chain(i, { n: ty(d.ty).n, p: 1, a: 0, rf: 1 }, i + 1, '', w, null); continue; } const q = dty(d); if (d.ref && cls(q.n)) refs.add(d); if (cls(q.n)) chain(i, q, i + 1, '', w, null); continue; }
    if (nx === '(' && RFN.has(s) && !/^(funkcija|potprogram)$/i.test(S(i - 1)) && !(id(i - 1) && /^(funkcija|potprogram)$/i.test(S(i - 2)))) argz(i + 1, clo(T, i + 1), RFN.get(s));
    if (nx === '(' && FR.has(s)) { const z = clo(T, i + 1), r = FR.get(s); if (cls(r.n) && /^(\.|->)$/.test(S(z + 1))) { if (S(z + 3) === '(' && !r.p) say(z + 2, 'Metoda se poziva nad varijablom: rezultat funkcije najprije spremi u varijablu.'); else chain(i, r, z + 1, '', w, null); } }
  }
  for (const c of C.values()) for (const f of c.F) { const o = !f.p && C.get(ty(f.ty).n); if (o && o.ctor) bad.push({ i: f.i, e: f.i + f.n.length, msg: 'Atribut ' + f.n + ' klase ' + o.n + ' koja ima konstruktor zasad nije podržan.' }); }
  // referenca na objekt: _ref_t (u C-u je to pokazivač)
  if (PS) for (const d of R.D) if (refd(d)) { const j = at.get(d.i); E.push([T[j - 1].i, T[j].e, '*_ref_' + d.name]); }
  if (!run && !PS) for (const d of R.D) if (d.prm && d.ref && C.has(ty(d.ty).n)) for (const u of d.uses.concat(d.uses.includes(d.i) ? [] : [d.i])) if (!E.some(e => e[0] === u && e[1] > u)) E.push([u, u + d.name.length, '_ref_' + d.name]);
  bad.sort((a, b) => a.i - b.i);
  const mdl = [...C.values()].map(c => ({ n: c.n, kw: c.kw, F: c.F.map(f => ({ n: f.n, acc: f.acc, m: mf(f) })), M: [c.ctor, ...c.M].filter(Boolean).map(m => ({ n: m.n, ct: m.ct, acc: m.acc, cst: m.cst, f: fnn(c, m), np: m.P.length })), mk: mk(c) }));
  if (glob.length && mainAt >= 0) { const g = run ? glob.map(x => (PS ? '\n\u0002' : ' ') + x).join('') : glob.map(x => '\n    ' + x).join(''); E.push([mainAt, mainAt, g]); }
  // tijela metoda i razred
  const piece = (a, b) => cut(code.slice(a, b), E.filter(e => e[0] >= a && e[1] <= b && !(e[0] === b && e[1] === b)).map(e => [e[0] - a, e[1] - a, e[2]]));
  const prm = m => piece(m.po + 1, m.pz - 1).trim().replace(/^void$/, ''), CH = c => c.n + ' *_this';
  const head = (c, m) => { const p = prm(m), q = '(' + CH(c) + (p ? ', ' + p : '') + ')'; const rt = !PS || m.ct ? '' : m.ret || (!run && C.has(rty(c, m).n) && !m.rt.p && !m.rt.a ? m.rt.n : ''); return PS ? 'funkcija ' + (rt ? rt + ' ' : '') + fnn(c, m) + q : (m.ct ? 'void' : m.ret.replace(/^inline\s+/, '')) + ' ' + fnn(c, m) + q; };
  const dedent = (s, n) => s.replace(new RegExp('\\n[ ]{1,' + n + '}', 'g'), '\n');
  const fld = f => (PS || !run ? '    ' : '') + f.ty + ' ' + '*'.repeat(f.p) + mf(f) + f.ds + ';';
  const mkf = c => { const p = prm(c.ctor), a = c.ctor.P.map(x => x.n).join(', '), L = [c.n + ' _t;', fnn(c, c.ctor) + '(&_t' + (a ? ', ' + a : '') + ');', (PS ? 'vrati' : 'return') + ' _t;']; return PS ? 'funkcija ' + (run ? '' : c.n + ' ') + mk(c) + '(' + p + ')\n{\n    ' + L.join('\n    ') + '\n}' : c.n + ' ' + mk(c) + '(' + p + ')' + (run ? ' { ' + L.join(' ') + ' }' : '\n{\n    ' + L.join('\n    ') + '\n}'); };
  const X = [], big = [];
  for (const c of C.values()) {
    const ms2 = [c.ctor, ...c.M].filter(m => m && m.bo !== undefined).sort((a, b) => a.a - b.a);
    if (run && !PS) {
      // razred ostaje u istim retcima: struktura i najave u prvom retku
      let r = 'struct ' + c.n + ' { ' + c.F.map(fld).join(' ') + ' }; ' + ms2.map(m => head(c, m).replace(/\s+/g, ' ') + ';').join(' ') + (made.has(c) ? ' ' + mkf(c) + (c.ctor.P.length ? '' : ' void ' + c.n + '__niz(' + c.n + ' *_p, int _n) { for (int _i = 0; _i < _n; _i++) { ' + fnn(c, c.ctor) + '(&_p[_i]); } }') : ''), p = c.a; const bl = (a, b) => code.slice(a, b).replace(/[^\n]/g, '');
      for (const q of c.parts) { if (q.k !== 'met' || q.m.out) continue; r += bl(p, q.a) + head(c, q.m).replace(/\n/g, ' ') + bl(q.a, q.m.bo) + ' ' + piece(q.m.bo, q.m.bz); p = q.m.bz; }
      big.push([c.a, c.end, r + bl(p, c.end)]);
    } else if (run) {
      let r = 'struktura ' + c.n + '\n\u0002{\n' + c.F.map(f => '\u0002' + fld(f) + '\n').join('') + '\u0002}' + (made.has(c) ? '\n' + mkf(c).split('\n').map(l => '\u0002' + l).join('\n') : ''), p = c.a; const bl = (a, b) => code.slice(a, b).replace(/[^\n]/g, '');
      for (const q of c.parts) { if (q.k !== 'met' || q.m.out) continue; const g = bl(p, q.a); r += (g || '\n\u0002') + head(c, q.m) + bl(q.a, q.m.bo) + (/\n/.test(code.slice(q.a, q.m.bo)) ? '' : ' ') + piece(q.m.bo, q.m.bz); p = q.m.bz; }
      big.push([c.a, c.end, r + bl(p, c.end)]);
    } else {
      const cm = q => { const k = c.parts.indexOf(q), a = k ? c.parts[k - 1].e : c.b + 1, m = code.slice(a, q.a).match(/(?:^|\n)[ \t]*(\/\/[^\n]*(?:\n[ \t]*\/\/[^\n]*)*)\s*$/); return m ? m[1].replace(/\n[ \t]+/g, '\n') + '\n' : ''; };
      const fs = c.F.map(fld).join('\n'), a = (PS ? 'struktura ' : 'struct ') + c.n + '\n{\n' + fs + '\n}' + (PS ? '' : ';');
      const fn = m => { const q = c.parts.find(x => x.m === m), out = !!m.out; return (q && !out ? cm(q) : '') + head(c, m) + '\n' + (out ? piece(m.bo, m.bz) : dedent(piece(m.bo, m.bz), 4)); };
      big.push([c.a, c.end, a + ms2.filter(m => !m.out).map(m => '\n\n' + fn(m)).join('') + (made.has(c) && !(c.ctor.out) ? '\n\n' + mkf(c) : '')]);
      if (ms2.some(m => m.out)) c.outs = true;
    }
    for (const m of ms2) if (m.out) { const o = m.out; big.push([o.a, m.bo, head(c, m) + (code.slice(m.pz, m.bo).replace(/\s*\bconst\b/, '') || ' ')]); if (!run && m.ct && made.has(c)) big.push([o.e, o.e, '\n\n' + mkf(c)]); }
  }
  // zamjene unutar razreda već su u komadima
  const inside = e => [...C.values()].some(c => e[0] >= c.a && e[1] <= c.end) || BD.some(b => b.m.out && e[0] >= b.m.out.a && e[1] <= b.a);
  let out = cut(code, [...E.filter(e => !inside(e)), ...big]), map = null;
  if (run && PS) { map = [0]; let k = 0; out = out.split('\n').map(l => { const p = /^\u0002/.test(l); map.push(p ? k : ++k); return p ? l.slice(1) : l; }).join('\n'); }
  return { code: out, M: mdl, bad, cons, map, dl: sub, C };
}

/* ---------- sastavljanje klase iz strukture i funkcija _Ime_metoda ---------- */
function raise(code, lang, M) {
  const PS = lang === 'pseudo', T = K().toks(code, lang), S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id', at = new Map(T.map((t, j) => [t.i, j])), E = [];
  const C = new Map(M.map(c => [c.n, { ...c, fs: [], fn: [], mk: [] }])), FN = new Map(), MK = new Map(), RF = new Map(), TH = PS ? 'ovaj' : 'this';
  const lineA = p => { let a = code.lastIndexOf('\n', p - 1) + 1; return /^\s*$/.test(code.slice(a, p)) ? a : p; }, com = a => { for (;;) { const m = code.slice(0, a).match(/(?:^|\n)([ \t]*\/\/[^\n]*\n)$/); if (!m) return a; a -= m[1].length; } };
  const split = (a, z) => { const R = []; let d = 0, s = a; for (let j = a; j <= z; j++) { const t = S(j); if (j === z || t === ',' && !d) { if (j > s) R.push([s, j - 1]); s = j + 1; } else if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) d--; } return R; };
  let d = 0;
  for (let j = 0; j < T.length; j++) {
    const s = S(j);
    if (!d && (s === 'struct' || /^struktura$/i.test(s)) && C.has(S(j + 1)) && S(j + 2) === '{') { const c = C.get(S(j + 1)), z = clo(T, j + 2), e = S(z + 1) === ';' ? z + 1 : z; c.st = { a: com(lineA(T[j].i)), i: T[j].i, e: T[e].e, body: code.slice(T[j + 2].e, T[z].i) }; j = e; continue; }
    if (!d && id(j) && S(j + 1) === '(' && S(clo(T, j + 1) + 1) === '{') {
      const z = clo(T, j + 1), y = clo(T, z + 1), A = split(j + 2, z); let h = j; while (h > 0 && !/^[;})]$/.test(S(h - 1)) && !/(?:^|\n)\s*#[^\n]*\n\s*$/.test(code.slice(T[h - 1].i, T[h].i)) && !/^\n?[^\n]*\n[\s\S]*$/.test(code.slice(T[h - 1].e, T[h].i))) h--;
      const f = { n: s, j, h, po: j + 1, pz: z, bo: z + 1, bz: y, A, a: com(lineA(T[h].i)), e: T[y].e };
      const c0 = A.length && S(A[0][1]) === '_this' && C.get(S(A[0][0]) === 'const' ? S(A[0][0] + 1) : S(A[0][0])), c1 = [...C.values()].find(c => s === '_' + c.n + '_create');
      if (c0 && s.startsWith('_' + c0.n + '_')) { let n = s.slice(c0.n.length + 2), acc = 'public'; const q = n.match(/^(private|protected)_(?=.)/); if (q) { acc = q[1]; n = n.slice(q[0].length); } f.c = c0; f.m = { n, acc, ct: n === 'constructor', cst: ((c0.M || []).find(m => m.f === s) || {}).cst }; if (f.m.ct) c0.ctor = f; c0.fn.push(f); FN.set(s, f); }
      else if (c1) { c1.mk.push(f); f.mk = c1; MK.set(s, c1); }
      const rf = []; A.forEach(([p, q], x) => { if (/^_ref_./.test(S(q)) && C.has(S(S(p) === 'const' || S(p) === 'konstanta' ? p + 1 : p)) && /^[*&]$/.test(S(q - 1))) { rf.push(x); (f.ref = f.ref || new Map()).set(S(q), S(q - 1)); } }); if (rf.length) RF.set(s, rf);
      (T.fs = T.fs || []).push(f); j = y; continue;
    }
    if (s === '{') d++; else if (s === '}') d--;
  }
  const fns = T.fs || [], own = i => fns.find(f => i >= f.h && i <= f.bz), R = K().scan(code, lang, true), loc = (f, n) => R.D.some(x => x.fn === f.n && x.name === n);
  const un = n => n.replace(/^_(?:private|protected)_(?=.)/, ''), mem = new Set(); for (const c of C.values()) if (c.st) for (const m of c.st.body.matchAll(/(?<![\p{L}\p{N}_])_(?:private|protected)_[\p{L}\p{N}_]+/gu)) mem.add(m[0]);
  const gone = [], stmt = (a, z) => { let p = T[a].i, q = T[z].e; const l = code.lastIndexOf('\n', p - 1) + 1; const r = code.slice(q).match(/^[ \t]*(?=\n|$)/); if (/^[ \t]*$/.test(code.slice(l, p)) && r) { p = Math.max(0, l - 1); q += r[0].length; } gone.push([p, q]); E.push([p, q, '']); };
  const decl = new Map(), dels = (g, v) => { const o = decl.get(g[0]) || { g, names: g[2], out: new Set() }; o.out.add(v); decl.set(g[0], o); };
  // Tocka a, b; prije mjesta i (u istom bloku ili izvan funkcija)
  const findDecl = (c, v, i, f) => { let z = 0; for (let j = i - 1; j >= 0; j--) { const t = S(j); if (t === '}') z++; else if (t === '{') { z--; if (z < 0) { if (f && j === f.bo) break; return null; } } else if (!z && t === c && id(j + 1) && !/^(\.|->|const|konstanta)$/.test(S(j - 1))) { const N = []; let q = j + 1; while (id(q)) { N.push(S(q)); q++; if (S(q) === ',') q++; else break; } if (S(q) === ';' && N.includes(v)) { let u = 0; for (let y = q + 1; y < i; y++) if (S(y) === v) u++; return u ? null : [j, q, N, false]; } } }
    for (let j = 0, dd = 0; j < T.length; j++) { const t = S(j); if (t === '{') dd++; else if (t === '}') dd--; else if (!dd && t === c && S(j + 1) === v && S(j + 2) === ';' && !(f && PS && j > f.h)) return [j, j + 2, [v], true]; } return null; };
  for (let i = 0; i < T.length; i++) {
    const t = T[i], s = t.s; if (t.k !== 'id') continue; const f = own(i), pv = S(i - 1); if (f && (f.mk || i < f.bo && !(f.ref && f.ref.has(s)))) continue;
    if (/^(\.|->)$/.test(pv)) { if (mem.has(s)) E.push([t.i, t.e, un(s)]); continue; }
    if (RF.has(s) && S(i + 1) === '(') { const z = clo(T, i + 1), A = split(i + 2, z); for (const x of RF.get(s)) { const a = A[x]; if (!a) continue; if (S(a[0]) === '&') E.push([T[a[0]].i, T[a[0] + 1].i, '']); else if (a[0] === a[1] && f && f.ref && f.ref.has(S(a[0]))) E.push([T[a[0]].i, T[a[0]].e, S(a[0]).slice(5)]); else if (a[0] === a[1] && R.D.some(q => q.name === S(a[0]) && q.ptr && (!q.fn || q.fn === f.n))) E.push([T[a[0]].i, T[a[0]].i, '*']); else if (S(a[0]) === '_this' && a[0] === a[1]) E.push([T[a[0]].i, T[a[0]].i, '*']); } }
    if (FN.has(s) && S(i + 1) === '(') {
      const g = FN.get(s), z = clo(T, i + 1), A = split(i + 2, z), a0 = A[0]; if (!a0) continue; const more = A.length > 1, amp = S(a0[0]) === '&', b = amp ? a0[0] + 1 : a0[0], rest = more ? T[A[1][0]].i : T[z].i;
      if (g.m.ct) {
        const v = S(b), one = b === a0[1];
        if (amp && one) { const q = findDecl(g.c.n, v, i, f); if (q) { if (q[3]) { const args = code.slice(rest, T[z].i); if (more) E.push([T[q[0] + 1].e, T[q[0] + 1].e, '(' + args + ')']); stmt(i, z + 1); i = z; continue; } dels(q, v); E.push([t.i, rest, g.c.n + ' ' + v + (more ? '(' : '')]); if (!more) E.push([T[z].i, T[z].e, '']); if (more) { i = A[1][0] - 1; } continue; } }
        if (amp && S(b + 1) === '[' && S(b + 2) === '_i') { let q = i; while (q > 0 && !/^(for|za)$/i.test(S(q))) q--; stmt(q, S(z + 2) === '}' ? z + 2 : z + 1); i = z + 1; continue; }
        E.push([t.i, T[b].i, amp ? '' : '*'], [T[a0[1]].e, rest, ' = ' + g.c.n + '(']); continue;
      }
      const nm = g.m.n, one = b === a0[1], nx = more ? '(' : '(';
      if (!amp && one && S(b) === '_this' && f && f.c === g.c) { E.push([t.i, rest, (loc(f, nm) ? TH + '->' : '') + nm + nx]); if (more) i = A[1][0] - 1; else i = z; continue; }
      const rf = one && f && f.ref && f.ref.has(S(b)); if (rf) { E.push([t.i, rest, S(b).slice(5) + '.' + nm + nx]); i = (more ? A[1][0] : z) - 1; continue; }
      let bin = false; for (let q = b, dd = 0; q <= a0[1]; q++) { if ('([{'.includes(S(q))) dd++; else if (')]}'.includes(S(q))) dd--; else if (!dd && T[q].k !== 'id' && !/^(\.|->)$/.test(S(q))) bin = bin || /^[-+*\/%<>=!&|?:]+$/.test(S(q)); }
      E.push([t.i, T[b].i, bin ? '(' : ''], [T[a0[1]].e, rest, (bin ? ')' : '') + (amp ? '.' : '->') + nm + nx]); continue;
    }
    if (MK.has(s)) { E.push([t.i, t.e, MK.get(s).n]); continue; }
    if (s === '_this') { const n = S(i + 1) === '->' ? un(S(i + 2)) : ''; if (f && f.c && n && !loc(f, n)) E.push([t.i, T[i + 2].i, '']); else E.push([t.i, t.e, TH]); continue; }
    if (f && f.ref && f.ref.has(s) && !E.some(e => e[0] === t.i && e[1] === t.e)) { const k = f.ref.get(s), n = s.slice(5);
      if (i < f.bo) { E.push([T[i - 1].i, t.e, '&' + n]); continue; } if (k === '&') { E.push([t.i, t.e, n]); continue; }
      if (S(i + 1) === '->') E.push([t.i, T[i + 2].i, n + '.']); else if (pv === '*' && S(i - 2) === '(' && S(i + 1) === ')') E.push([T[i - 2].i, T[i + 1].e, n]); else if (pv === '*') E.push([T[i - 1].i, t.e, n]); else E.push([t.i, t.e, '&' + n]); }
  }
  // Tocka c; c = a.zbroj(b);  →  Tocka c = a.zbroj(b);
  for (let i = 1; i < T.length; i++) if (id(i) && S(i + 1) === '=' && /^[;}{]$/.test(S(i - 1)) && !/^(\.|->)$/.test(S(i - 1))) { const f = own(i); if (!f && !PS || f && f.mk) continue; const x = R.D.find(q => q.name === S(i) && q.uses.includes(T[i].i)), c = x && (PS || x.fn) && C.get(String(x.ty).trim()); if (!c || !c.ctor || x.ptr || x.i === T[i].i) continue; const q = findDecl(c.n, S(i), i, f); if (q && !q[3]) { dels(q, S(i)); E.push([T[i].i, T[i].i, c.n + ' ']); } }
  for (const { g, names, out } of decl.values()) { const L = names.filter(n => !out.has(n)); if (L.length) E.push([T[g[0] + 1].i, T[g[1]].i, L.join(', ')]); else stmt(g[0], g[1]); }
  const piece = (a, b) => cut(code.slice(a, b), E.filter(e => e[0] >= a && e[1] <= b).map(e => [e[0] - a, e[1] - a, e[2]])), ind = s => s.replace(/\n(?=[^\n])/g, '\n    ');
  const prm = f => (f.A.length > 1 ? piece(T[f.A[1][0]].i, T[f.pz].i) : ''), G = (w, m) => (PS ? w : '');
  const PA = { private: ['privatni', 'privatna'], public: ['javni', 'javna'], protected: ['zaštićeni', 'zaštićena'] };
  const big = [];
  for (const c of C.values()) {
    if (!c.st) continue; const items = [];
    for (const l of c.st.body.split('\n')) { const x = l.trim(); if (!x) continue; if (/^\/\//.test(x)) { items.push({ k: 'r', s: x }); continue; } const m = x.match(/(?<![\p{L}\p{N}_])_(private|protected)_/u); items.push({ k: 'f', acc: m ? m[1] : 'public', s: x.replace(/(?<![\p{L}\p{N}_])_(?:private|protected)_(?=[\p{L}\p{N}_])/gu, '') }); }
    // metoda koja nije uz razred ostaje izvan njega
    let end = c.st.e; const inn = [], out = [], all = [...c.fn, ...c.mk].sort((a, b) => a.a - b.a); let ok = true;
    const far = []; for (const f of all) { const gap = code.slice(end, f.a); if (ok && /\S/.test(gap) && !/[{}()]/.test(gap.replace(/\{[^{};]*\}/g, '')) && !(gap.match(/[\p{L}_][\p{L}\p{N}_]*(?=\s*(?:\[[^\]]*\]\s*)*[;,=])/gu) || []).some(n => new RegExp('(?<![\\p{L}\\p{N}_])' + n + '(?![\\p{L}\\p{N}_])', 'u').test(code.slice(T[f.h].i, f.e)))) { ok = null; } if (ok === null) { const j = all.slice(0, all.indexOf(f) + 1); if (/^\s*$/.test(code.slice(j.length > 1 ? j[j.length - 2].e : f.a, f.a))) { far.push(f); if (!f.mk) inn.push(f); continue; } ok = false; } if (ok && /^\s*$/.test(gap)) { end = f.e; if (!f.mk) inn.push(f); } else if (ok && all.some(g => g.mk && g.a === f.a)) end = f.e; else { ok = false; if (!f.mk) out.push(f); } }
    const sig = (f, q) => { const p = prm(f), r = f.m.ct ? '' : code.slice(T[f.h].i, T[f.j].i).trim(); if (PS) { const rt = r.replace(/^(?:funkcija|potprogram)\s*/i, ''); return (f.m.ct ? '' : 'funkcija ' + (rt ? rt + ' ' : '')) + q + (f.m.ct ? 'konstruktor' : f.m.n) + '(' + p + ')'; } return (f.m.ct ? '' : r + ' ') + q + (f.m.ct ? c.n : f.m.n) + '(' + p + ')' + (f.m.cst ? ' const' : ''); };
    for (const f of [...inn, ...out].sort((a, b) => a.a - b.a)) { const o = out.includes(f), cm = o ? '' : code.slice(f.a, T[f.h].i).trim(), pre = PS ? PA[f.m.acc][f.m.ct ? 0 : 1] + ' ' + (f.m.cst ? 'konstantna ' : '') : ''; items.push({ k: 'm', acc: f.m.acc, s: (cm ? cm + '\n' : '') + pre + sig(f, '') + (o ? ';' : '\n' + piece(T[f.bo].i, T[f.bz].e)) }); }
    let r = '', acc = null, pr = null; const lab = !PS && !(c.kw === 'struct' && items.every(x => !x.acc || x.acc === 'public'));
    for (const x of items) { if (lab && x.acc && x.acc !== acc) { r += (acc ? '\n' : '') + x.acc + ':\n'; acc = x.acc; } else if (pr && (x.k === 'm' || pr.k === 'm')) r += '\n'; r += '    ' + (x.k === 'f' && PS ? PA[x.acc][0] + ' ' : '') + ind(x.s) + '\n'; pr = x; }
    big.push([T[at.get(c.st.i)].i, end, (PS ? 'klasa ' : (c.kw === 'struct' ? 'struct ' : 'class ')) + c.n + '\n{\n' + r + '}' + (PS ? '' : ';')]); c.end = end;
    for (const f of out) big.push([T[f.h].i, T[f.bo].i, sig(f, c.n + '::') + code.slice(T[f.pz].e, T[f.bo].i)]);
    for (const f of [...c.mk.filter(f => !far.includes(f)), ...far]) if (f.a >= end) { let e = f.e; while (/\s/.test(code[e] || '')) e++; big.push([f.a, e, '']); }
  }
  const E2 = E.filter(e => !big.some(b => b[1] > b[0] && e[0] >= b[0] && e[1] <= b[1]));
  return cut(code, [...E2, ...big]).replace(/\n{3,}/g, '\n\n').replace(/([{])\n\n(?=[ ]{4})/g, '$1\n').replace(/((?:^|\n)početak;?)\n\n/, '$1\n');
}

/* ---------- C zapis ---------- */
// oznaka _Tocka uz strukturu, const uz konstantnu metodu, najave metoda koje se zovu prije definicije
function toC(code, M) {
  const NI = '(?<![\\p{L}\\p{N}_])', NE = '(?![\\p{L}\\p{N}_])';
  for (const c of M) code = code.replace(new RegExp('\\bstruct ' + c.n + NE, 'gu'), 'struct _' + c.n).replace(new RegExp(NI + '_string_(_' + c.n + '_)((?:private_|protected_)?)', 'gu'), '$1$2string_');
  for (const c of M) { const i = code.search(new RegExp('\\btypedef struct\\s*\\{[^{}]*\\}\\s*' + c.n + '\\s*;')); if (i >= 0) code = code.slice(0, i) + code.slice(i).replace(/typedef struct(?=\s*\{)/, 'typedef struct _' + c.n); for (const m of c.M) if (m.cst) code = code.replace(new RegExp('((?<![\\p{L}\\p{N}_])(?:' + m.f + '|' + m.f.slice(0, -m.n.length) + 'string_' + m.n + ')\\()(?=' + c.n + ' \\*_this)', 'u'), '$1const '); }
  code = code.replace(/\b_string__(private|protected)_/g, '_$1_string_');
  code = code.replace(/^char \* _/gm, 'char *_');
  const m = mask(code), pro = new Map();
  for (const c of M) { const H = [...m.matchAll(new RegExp('(?:^|\\n)([\\p{L}_*][^\\n;{}=]*?(?<![\\p{L}\\p{N}_])(_' + c.n + '_[\\p{L}\\p{N}_]+)\\([^;{}]*?\\))\\s*\\{', 'gu'))]; const L = H.filter(h => { const u = m.search(new RegExp('(?<![\\p{L}\\p{N}_])' + h[2] + '\\s*\\(', 'u')); return u < h.index; }).map(h => h[1].replace(/\s+/g, ' ') + ';'); if (L.length) pro.set(c, L); }
  for (const [c, L] of [...pro].reverse()) { const x = code.match(new RegExp('typedef struct _' + c.n + '\\s*\\{[^{}]*\\}\\s*' + c.n + ';')); if (x) { const e = x.index + x[0].length; code = code.slice(0, e) + '\n\n' + L.join('\n') + code.slice(e); } }
  return code;
}
function fromC(code) {
  const ST = (n, g) => new RegExp('(?<![\\p{L}\\p{N}_])(_' + n + '_(?:private_|protected_)?)string_', 'u' + (g || ''));
  const M = []; code = code.replace(/\b_(private|protected)_string_/g, '_string__$1_');
  const m = mask(code); for (const x of m.matchAll(/\btypedef\s+struct\s+_([\p{L}\p{N}_]+)\s*\{[^{}]*\}\s*\1\s*;/gu)) { const n = x[1], F = [...m.matchAll(new RegExp('(?<![\\p{L}\\p{N}_])(_' + n + '_([\\p{L}\\p{N}_]+))\\s*\\(\\s*(const\\s+)?(?:struct\\s+_)?' + n + '\\s*\\*\\s*_this(?![\\p{L}\\p{N}_])', 'gu'))]; M.push({ n, kw: 'class', real: !!F.length || /\b_(private|protected)_/.test(x[0]), M: F.map(f => ({ f: f[1].replace(ST(n), '$1'), n: f[2].replace(/^((?:private_|protected_)?)string_/, '$1'), cst: !!f[3] })) }); }
  for (const c of M) { code = code.replace(new RegExp('(\\btypedef\\s+struct)\\s+_' + c.n + '(?![\\p{L}\\p{N}_])', 'u'), '$1').replace(new RegExp('\\bconst\\s+(' + c.n + '\\s*\\*\\s*_this\\b)', 'g'), '$1').replace(new RegExp('\\bstruct\\s+_' + c.n + '(?![\\p{L}\\p{N}_])', 'gu'), c.n); const k = mask(code), E = [...k.matchAll(new RegExp('\\n[ \\t]*[\\p{L}_][^\\n;{}=()]*(?<![\\p{L}\\p{N}_])_' + c.n + '_[\\p{L}\\p{N}_]+\\([^;{}]*?\\)\\s*;', 'gu'))].filter(x => !/^\s*(?:return|else)\b/.test(x[0]) && !/^\n[ \t]+\S/.test(x[0])); for (const x of E.reverse()) code = code.slice(0, x.index) + code.slice(x.index + x[0].length); }
  for (const c of M) code = code.replace(ST(c.n, 'g'), '_string_$1');
  return { code: code.replace(/\n{3,}/g, '\n\n'), M };
}

/* ---------- izvođenje ---------- */
// program s klasama → struktura i funkcije u istim retcima; nazivi u koracima, tablici i porukama vraćaju se
function run(code, lang) {
  lang = L0(lang); if (!/^(cpp|pseudo)$/.test(lang) || !has(code, lang)) return null;
  let o; if (lang === 'pseudo') code = K().semi(code);
  try { o = lower(code, lang, true); } catch (e) { return null; } if (!o) return null;
  const PS = lang === 'pseudo', F = new Map(), HID = new Set(), src = code.split('\n'), dst = o.code.split('\n'), seen = new Map(); if (o.map) o.map.forEach((l, k) => { if (k && !seen.has(l)) seen.set(l, k); });
  for (const c of o.M) { for (const m of c.M) F.set(m.f, c.n + '::' + (m.ct ? (PS ? 'konstruktor' : c.n) : m.n)); HID.add(c.mk); HID.add(c.n + '__niz'); } const HL = new Set(PS ? [] : [...o.C.values()].map(c => line(code, c.a)));
  const lab = f => { const m = String(f || '').match(/^(.*?)( #\d+)?$/); return (F.get(m[1]) || m[1]) + (m[2] || ''); }, TH = PS ? 'ovaj' : 'this', ln = l => (o.map ? o.map[l] || l : l);
  const nm = s => String(s).replace(/(?<![\p{L}\p{N}_])_this(?![\p{L}\p{N}_])/gu, TH).replace(/(?<![\p{L}\p{N}_])_ref_(?=[\p{L}\p{N}_])/gu, '');
  const step = s => {
    if (HL.has(s.l) && !s.r) return null; if (s.r) { s.r = s.r.filter(x => !HL.has(x[0])); if (!s.r.length) { delete s.r; if (HL.has(s.l)) return null; } }
    if (o.map) { if (s.l) { const n = ln(s.l); if (seen.get(n) !== s.l && !s.r) return null; s.l = n; } if (s.r) s.r = s.r.map(x => [ln(x[0]), ...x.slice(1)]); }
    if (s.v) s.v = s.v.filter(x => !HID.has(String(x[2] || '').replace(/ #\d+$/, '')) && x[0] !== '_i').map(x => { const y = [...x], rf = /^\*?_ref_/.test(y[0]); y[0] = rf ? y[0].replace(/^\*?_ref_/, '') : nm(y[0]); if (typeof y[1] === 'string' && y[3]) y[1] = nm(y[1]); y[2] = lab(y[2]); return y; });
    return s;
  };
  const RF = new Map([...F].map(([k, v]) => [v, k]));
  const edit = e => { const m = String(e.f || '').match(/^(.*?)( #\d+)?$/), f = RF.get(m[1]); let n = e.n.replace(new RegExp('^(\\*?)' + TH + '$'), '$1_this'); return { ...e, n, f: f ? f + (m[2] || '') : e.f }; };
  const names = new RegExp('(?<![\\p{L}\\p{N}_])(' + [...F.keys(), ...HID].sort((a, b) => b.length - a.length).join('|') + '|_this->)' , 'gu');
  const txt = s => (typeof s === 'string' ? nm(s.replace(names, w => (w === '_this->' ? '' : HID.has(w) ? w.replace(/__novi$/, '') : F.get(w)))) : s), msg = s => (typeof s === 'string' && /^\d+:\d+ /.test(s) ? (m => { const p = pos({ l: +m[1], c: +m[2] - 1, msg: m[3] }); return p.l + ':' + (p.c + 1) + ' ' + p.msg; })(/^(\d+):(\d+) ([\s\S]*)$/.exec(s)) : typeof s === 'string' ? txt(o.map ? s.replace(/^(\d+)(?=:\d)|(?<=\b[Rr]edak )\d+/g, n => ln(+n)) : s) : s);
  // mjesto greške u izvornom retku
  const pos = e => {
    if (HL.has(e.l)) { const b = dst[e.l - 1] || '', c = [...o.C.values()].find(c => line(code, c.a) === e.l), w = (b.slice(e.c).match(/^[\p{L}_][\p{L}\p{N}_]*/u) || [''])[0]; if (c && w) { const k = code.slice(c.a, c.end).search(new RegExp('(?<![\\p{L}\\p{N}_])' + w + '(?![\\p{L}\\p{N}_])', 'u')); if (k >= 0) { const i = c.a + k, x = i - (code.lastIndexOf('\n', i - 1) + 1); return { ...e, l: line(code, i), c: x, c2: x + w.length, msg: txt(e.msg) }; } } }
    const l = ln(e.l), a = src[l - 1] || '', b = dst[e.l - 1] || ''; let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++; let q = 0; while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
    const mp = (c, en) => (c <= p ? c : b.length - c <= q ? a.length - (b.length - c) : en ? a.length - q : Math.min(p, Math.max(0, a.length - 1))); let c = mp(e.c), c2 = e.c2 === undefined ? undefined : Math.max(c + 1, mp(e.c2, true)); if (a !== b && c === p && !/\S/.test(a.slice(c, c2))) { c = (a.match(/^\s*/) || [''])[0].length; c2 = a.length; } return { ...e, l, c, ...(c2 === undefined ? {} : { c2 }), msg: txt(e.msg) }; };
  const err = o.bad.map(x => { const l = line(code, x.i), c = x.i - (code.lastIndexOf('\n', x.i - 1) + 1); return { l, c, c2: c + Math.max(1, x.e - x.i), msg: x.msg }; });
  return { code: o.code, step, edit, msg, lab, pos, err, F, HID, HL, M: o.M };
}

/* ---------- prijevod ---------- */
const NM = { js: 'JavaScript', python: 'Python', py: 'Python', java: 'Java', cs: 'C#' }, MEM = new Map(), nrm = s => String(s).replace(/\s+$/, '');
const line = (code, i) => code.slice(0, i).split('\n').length;
// metoda koja ne koristi atribute: prevoditelj bi _this prikazao kao polje
let M0 = null;
function wrap(tr0) {
  // isto ime s različitim tipovima u raznim funkcijama (int d, Tocka d): prevodi se pod drugim imenom
  const uniq = (code, F, M) => { try { const l = L0(F), R = K().scan(code, l, true), B = new Map(), E = []; let n = 0; for (const d of R.D) { const o = B.get(d.name) || []; o.push(d); B.set(d.name, o); } for (const o of B.values()) { const T = d => M.some(c => c.n === String(d.ty).replace(/(?<![\p{L}\p{N}_])(?:const|konstanta)(?![\p{L}\p{N}_])|[*&\s]/gu, '')); if (o.some(T) && !o.every(T)) for (const d of o) if (!T(d) && d.name !== '_this') { const k = 'zbq' + ++n + '_'; for (const i of new Set([d.i, ...d.uses])) E.push([i, i, k]); } } return E.length ? cut(code, E) : code; } catch (e) { return code; } };
  const tr = (code, F, G, ...a) => { const M = M0; M0 = null; let c = M ? uniq(code, F, M) : code;
    // naziv klase s dijakriticima (Žarulja)
    const D = (M || []).map(x => x.n).filter(n => /[^\x00-\x7f]/.test(n)), en = n => n.replace(/[^\x00-\x7f]/g, h => (h !== h.toLowerCase() ? 'Zq' : 'zq') + h.charCodeAt(0).toString(16).padStart(4, '0') + 'q'); for (const n of D) c = c.split(n).join(en(n));
    let s = tr0(c, F, G, ...a); if (typeof s === 'string') for (const n of D) s = s.split(en(n)).join(n); return typeof s === 'string' ? s.replace(/(?<![\p{L}\p{N}_])zbq\d+_/gu, '').replace(/(?<![\p{L}\p{N}_])([\p{L}_][\p{L}\p{N}_]*) _this\[\]/gu, '$1 *_this') : s; };
  const f = function (code, F, G, ...r) {
    const a = L0(F), b = L0(G); M0 = null; if (a === b || !has(code, a)) return tr0(code, F, G, ...r);
    const key = b + '\u0001' + a + '\u0001' + nrm(code), old = MEM.get(key); if (old !== undefined) return old;
    let out;
    if (a === 'c') { const c = fromC(code); if (!/^(cpp|pseudo)$/.test(b)) { if (c.M.some(m => m.M.length)) throw new Error('prijevod klase u ' + (NM[b] || b) + ' zasad nije podržan'); return tr(code, F, G, ...r); } M0 = c.M; out = raise(tr(c.code, F, G, ...r), b, c.M); }
    else {
      if (a === 'pseudo') code = K().semi(String(code));
      const o = lower(code, a, false); if (!o) return tr(code, F, G, ...r);
      if (o.bad.length) throw new Error('redak ' + line(code, o.bad[0].i) + ': ' + o.bad[0].msg.replace(/\.$/, ''));
      if (!/^(c|cpp|pseudo)$/.test(b)) throw new Error('prijevod klase u ' + (NM[b] || b) + ' zasad nije podržan');
      M0 = o.M; out = tr(o.code, F, G, ...r); out = b === 'c' ? toC(out, o.M) : raise(out, b, o.M);
    }
    if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(out), code); return out;
  };
  return Object.assign(f, tr0);
}
self.ZKlase = { has, parse, lower, raise, run, toC, fromC, forget: () => MEM.clear() };
if (self.ZTranslate) self.ZTranslate.translate = wrap(self.ZTranslate.translate);
})();
