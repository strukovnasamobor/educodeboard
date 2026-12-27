// EduCodeBoard: klase (C++ class, pseudokod klasa, C struktura _Ime s funkcijama _Ime_metoda).
// Klasa se za izvođenje i prijevod svodi na strukturu i funkcije s pokazivačem _this, a u C++-u i pseudokodu ponovno se sastavlja.
(function () {
'use strict';
const L0 = l => (l === 'ps' ? 'pseudo' : l), K = () => self.ZKonst, W = '\\p{L}\\p{N}_';
const cut = (code, E) => { E = E.map((e, k) => [...e, k]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[3] - a[3]); for (const [a, b, s] of E) code = code.slice(0, a) + s + code.slice(b); return code; };
const ACC = { private: 'private', public: 'public', protected: 'protected' };
const PACC = w => (/^javn[iao]$/i.test(w) ? 'public' : /^privatn[iao]$/i.test(w) ? 'private' : /^za[šs]ti[ćc]en[iao]$/i.test(w) ? 'protected' : null);
const PMOD = /^(?:javn[iao]|privatn[iao]|za[šs]ti[ćc]en[iao]|konstantn[iao]|stati[čc]k[iao]|virtualn[iao]|apstraktn[iao]|prijateljsk[iao]|nadja[čc]an[iao])$/i, INH = /^naslje(?:đ|d|dj)uje$/iu;
const has = (code, lang) => { lang = L0(lang); return lang === 'cpp' ? /\bclass\s+[\p{L}_]|\bstruct\s+[\p{L}\p{N}_]+\s*\{[^}]*\)\s*(?:const\s*)?\{/u.test(code) : lang === 'pseudo' ? /(?:^|\n)[ \t]*klasa\s+[\p{L}_]/u.test(code) : lang === 'c' ? /\btypedef\s+struct\s+_([\p{L}\p{N}_]+)\s*\{[^{}]*\}\s*\1\s*;/u.test(code) : false; };
const mask = (code, lang) => { const m = code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => w.replace(/[^\n]/g, ' ')); return m; };
const near = (w, L) => { const d = (a, b) => { const r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const t = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return r[b.length]; }; let q = null, m = Math.min(4, Math.floor(w.length / 2)) + .5; for (const x of L) { const k = x.toLowerCase().startsWith(w.toLowerCase()) || w.toLowerCase().startsWith(x.toLowerCase()) ? 1 : d(w.toLowerCase(), x.toLowerCase()); if (k < m) { m = k; q = x; } } return q; };
class KErr extends Error { constructor(msg, i, e) { super(msg); this.i = i; this.e = e; } }
const clo = (T, i) => { const o = T[i].s, c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let j = i; j < T.length; j++) { if (T[j].s === o) d++; else if (T[j].s === c && !--d) return j; } return T.length - 1; };

// svi konstruktori, destruktor i metode
const ALL = c => [...c.cts, ...(c.dtor ? [c.dtor] : []), ...c.M];
// tip parametra u nazivu C funkcije: _Tocka_constructor_int_double
const PST = [[/(?<![\p{L}\p{N}_])pozitivni(?![\p{L}\p{N}_])/giu, 'unsigned'], [/(?<![\p{L}\p{N}_])veliki(\s+)cijeli(?![\p{L}\p{N}_])/giu, 'long long'], [/(?<![\p{L}\p{N}_])mali(\s+)cijeli(?![\p{L}\p{N}_])/giu, 'short'], [/(?<![\p{L}\p{N}_])cijeli(?![\p{L}\p{N}_])/giu, 'int'], [/(?<![\p{L}\p{N}_])(?:decimalni|realni)(?![\p{L}\p{N}_])/giu, 'double'], [/(?<![\p{L}\p{N}_])znakovi(?![\p{L}\p{N}_])/giu, 'string'], [/(?<![\p{L}\p{N}_])znak(?![\p{L}\p{N}_])/giu, 'char'], [/(?<![\p{L}\p{N}_])logi[čc]ki(?![\p{L}\p{N}_])/giu, 'bool'], [/(?<![\p{L}\p{N}_])vektor(?![\p{L}\p{N}_])/giu, 'vector']];
const tkey = p => { let t = String(p.ty || ''); for (const [a, b] of PST) t = t.replace(a, b); t = t.replace(/(?<![\p{L}\p{N}_])(?:const|konstanta|struct|std\s*::)(?![\p{L}\p{N}_])/gu, '').replace(/&/g, '').replace(/unsigned\s+int(?![\p{L}\p{N}_])/u, 'unsigned'); if (/^\s*double\s*$/.test(t) && /^_float_/.test(p.n || '')) t = 'float'; if (/^\s*char\s*\*\s*$/.test(t) && /^_string_/.test(p.n || '')) t = 'string'; return (t.replace(/\*/g, ' ptr ') + ' array'.repeat(p.dm || 0)).trim().replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/^_|_$/g, ''); };
// izraz (zadana ili početna vrijednost) u zapisu drugog jezika
const xl = (t, a, b) => { t = String(t).trim(); const G = L => t.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/).map((x, i) => (i % 2 ? x : L.reduce((q, [u, v]) => q.replace(u, v), x))).join(''), N = w => new RegExp('(?<![\\p{L}\\p{N}_])(?:' + w + ')(?![\\p{L}\\p{N}_])', 'giu'); if (a === b) return t; if (a === 'pseudo') return G([[N('istina'), 'true'], [N('laž|laz'), 'false'], [N('div'), '/'], [N('mod'), '%'], [N('novi'), 'new']]); if (b === 'pseudo') return G([[N('true'), 'istina'], [N('false'), 'laž'], [N('nullptr'), 'NULL'], [N('new'), 'novi'], [/%/g, 'mod']]); return b === 'c' ? G([[N('nullptr'), 'NULL']]) : t; };
/* ---------- model klase iz C++-a i pseudokoda ---------- */
// parametri između tokena a i z
function prmOf(T, code, a, z, bad) { const S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id';
    const P = []; let d = 0, s = a; for (let j = a; j <= z; j++) { const t = S(j); if (j === z || t === ',' && !d) { if (j > s) { let n = -1, dm = 0, eq = false; for (let q = s; q < j; q++) { if (S(q) === '=') { eq = true; break; } if (S(q) === '[') { dm++; q = clo(T, q); } else if (id(q) && S(q + 1) !== '<') n = q; } if (n >= 0) { let g = s; while (g < j && S(g) !== '=') g++; const o = { n: S(n), ty: code.slice(T[s].i, T[n].i).trim(), dm, txt: code.slice(T[s].i, T[g - 1].e), i: T[n].i, a: T[s].i, e: T[j - 1].e }; if (eq && g + 1 < j) { o.def = code.slice(T[g + 1].i, T[j - 1].e); o.q = T[g - 1].e; } else if (P.some(x => x.def !== undefined)) bad.push({ i: T[n].i, e: T[n].e, msg: 'Parametar ' + S(n) + ' dolazi iza parametra sa zadanom vrijednošću, pa i on mora imati zadanu vrijednost.' }); P.push(o); } } s = j + 1; } else if ('([{<'.includes(t)) d++; else if (')]}>'.includes(t)) d--; }
    return P;
}
function parse(code, lang) {
  const PS = lang === 'pseudo', T = K().toks(code, lang), S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id', C = new Map(), bad = [];
  const no = (j, what) => bad.push({ i: T[j].i, e: T[j].e, msg: (/anje$/.test(what.split(' ')[0]) ? what + ' zasad nije podržano.' : what + ': zasad nije podržano.') });
  const params = (a, z) => prmOf(T, code, a, z, bad);
  // : x(a), y(b)  → m.il; vraća mjesto iza popisa
  const ilist = (x, m) => { m.il = []; m.ia = T[x].i; x++; while (id(x) && /^[({]$/.test(S(x + 1))) { const z = clo(T, x + 1); m.il.push({ n: S(x), j: x, o: x + 1, z }); x = z + 1; if (S(x) === ',') x++; else break; } m.ie = T[x - 1].e; if (!m.ct) bad.push({ i: m.ia, e: m.ie, msg: 'Lista inicijalizacije piše se samo uz konstruktor.' }); return x; };
  const sigK = P => P.map(tkey).join(','), SPEC = PS ? /^(?:konstruktor|destruktor)$/i : /^$/;
  let d = 0;
  for (let j = 0; j < T.length; j++) {
    const s = S(j);
    if (PS && !d && /^po[čc]etak$/i.test(s)) d = 1; else if (PS && d === 1 && /^kraj$/i.test(s)) d = 0;
    if (!d && id(j) && (PS ? /^klasa$/i.test(s) : s === 'class' || s === 'struct') && id(j + 1)) {
      let b = j + 2; while (T[b] && !/^[{;(]$/.test(S(b))) b++; if (S(b) !== '{') continue; const e = clo(T, b);
      let fn = false; for (let q = b + 1, z = 0; q < e; q++) { if (S(q) === '{') z++; else if (S(q) === '}') z--; else if (!z && S(q) === '(') fn = true; else if (!z && (ACC[S(q)] && S(q + 1) === ':')) fn = true; }
      if (s === 'struct' && !fn) { j = e; continue; }
      const c = { n: S(j + 1), kw: s, a: T[j].i, h: T[j + 1], b: T[b].i, e: T[e].i, end: S(e + 1) === ';' ? T[e + 1].e : T[e].e, F: [], SF: [], M: [], cts: [], ctor: null, dtor: null, parts: [] };
      if (S(b - 1) !== c.n) { let q = j + 2; const co = S(q) === ':' || PS && INH.test(S(q)); q++; const vi = q; while (/^(virtual)$/.test(S(q))) { bad.push({ i: T[q].i, e: T[q].e, msg: 'Virtualno nasljeđivanje nije podržano.' }); q++; } let ac = s === 'struct' ? 'public' : PS ? 'public' : 'private'; if (ACC[S(q)] || PS && PACC(S(q))) { ac = ACC[S(q)] || PACC(S(q)); q++; } if (co && id(q)) { c.base = { n: S(q), acc: ac, i: T[q].i, e: T[q].e, a: T[j + 1].e, z: T[q].e }; if (S(q + 1) === ',') bad.push({ i: T[q + 1].i, e: T[q + 1].e, msg: 'Klasa može naslijediti samo jednu klasu.' }); else if (S(q + 1) !== '{') bad.push({ i: T[q + 1].i, e: T[q + 1].e, msg: 'Neočekivano „' + S(q + 1) + '” u zaglavlju klase.' }); } else bad.push({ i: T[j + 2].i, e: T[j + 2].e, msg: PS ? 'Nasljeđivanje se piše: klasa ' + c.n + ' nasljeđuje Osnovna' : 'Nasljeđivanje se piše: class ' + c.n + ' : public Osnovna' }); } if (S(j - 1) === '>') no(j, 'Predložak klase');
      if (!PS && S(e + 1) !== ';') bad.push({ i: T[e].i, e: T[e].e, msg: 'Nedostaje „;” iza definicije klase.' });
      if (PS && /^(?:ispis|izlaz|ulaz|vrati|funkcija|kraj|po[čc]etak|struktura|klasa|za|dok|ako|do)$/i.test(c.n)) bad.push({ i: T[j + 1].i, e: T[j + 1].e, msg: 'Klasa se u pseudokodu ne može zvati ' + c.n + ': to je ključna riječ.' });
      C.set(c.n, c); let acc = s === 'struct' ? 'public' : 'private', k = b + 1;
      // pseudokod bez „;”: član završava na kraju retka
      const nl = j => PS && j < e && !/^[,;=({[]$/.test(S(j)) && S(j - 1) !== ',' && code.slice(T[j - 1].e, T[j].i).includes('\n');
      while (k < e) {
        const m0 = k;
        if (!PS && ACC[S(k)] && S(k + 1) === ':') { acc = S(k); c.parts.push({ k: 'lab', a: T[k].i, e: T[k + 1].e }); k += 2; continue; }
        if (S(k) === ';') { k++; continue; }
        if (/^(?:struct|class|struktura|klasa)$/i.test(S(k)) && id(k + 1) && S(k + 2) === '{') { bad.push({ i: T[k].i, e: T[k + 1].e, msg: (/^stru/i.test(S(k)) ? 'Struktura ' : 'Klasa ') + S(k + 1) + ' unutar klase zasad nije podržana: napiši je ispred klase ' + c.n + '.' }); k = clo(T, k + 2) + 1; continue; }
        let A = acc, cm = false, sm = false, vt = false, pv = false, ov = false, fr = false;
        if (PS) { A = 'private'; while (id(k) && PMOD.test(S(k))) { const w = S(k); A = PACC(w) || A; if (/^konst/i.test(w)) cm = true; else if (/^stat/i.test(w)) sm = true; else if (/^prij/i.test(w)) fr = true; else if (/^virt/i.test(w)) vt = true; else if (/^apst/i.test(w)) pv = vt = true; else if (/^nadja/i.test(w)) ov = true; k++; } }
        else while (/^(static|virtual|friend|explicit|inline)$/.test(S(k))) { if (S(k) === 'static') sm = true; if (S(k) === 'virtual') vt = true; if (S(k) === 'friend') fr = true; k++; }
        if (fr && !PS && /^(class|struct)$/.test(S(k)) || fr && PS && /^klasa$/i.test(S(k))) { (c.frc = c.frc || []).push(S(k + 1)); let z = k; while (z < e && S(z) !== ';' && !nl(z + 1)) z++; c.parts.push({ k: 'fri', a: T[m0].i, e: T[z].e }); k = z + 1; continue; }
        let q = k, z = 0; for (; q < e; q++) { const t = S(q); if (t === '<') z++; else if (t === '>') z--; else if (!z && /^[;({=]$/.test(t) || t === 'operator' || t === '~') break; if (nl(q + 1)) { q++; break; } }
        let opn = null; if (S(q) === 'operator') { let z = q + 1; if (S(z) === '(' && S(z + 1) === ')') { no(q, 'Operator ()'); z += 2; } while (z < e && S(z) !== '(') z++; opn = { i: q, n: 'operator' + code.slice(T[q].e, T[z].i).replace(/\s+/g, ''), e: T[z - 1].e }; q = z; } const td = S(q) === '~'; if (td) while (q < e && S(q) !== '(') q++;
        if (S(q) === '(') {
          const nm = opn ? opn.i : q - 1, r = clo(T, q), ct = PS ? /^konstruktor$/i.test(S(nm)) : !td && S(nm) === c.n && nm === k, dt = PS ? /^destruktor$/i.test(S(nm)) : td; let x = r + 1; if (S(x) === 'const') { cm = true; x++; } while (/^(override|final|noexcept)$/.test(S(x))) { if (S(x) === 'override') ov = true; x++; }
          const xeq = x; if (S(x) === '=' && S(x + 1) === '0') { pv = true; x += 2; }
          const m = { n: ct || dt ? '' : opn ? opn.n : S(nm), op: opn ? opn.n.slice(8) : '', vt, pv, ov, acc: A, cst: cm, ct, dt, st: sm, P: params(q + 1, r).filter(p => !(p.n === 'void' && !p.ty)), a: T[m0].i, nm: opn ? { i: T[nm].i, e: opn.e, s: opn.n } : T[nm], c, ret: '', vx: T[r].e };
          if (S(x) === ':') x = ilist(x, m);
          if (dt && m.P.length) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Destruktor nema parametre.' }); if (td && S(nm) !== c.n) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Destruktor klase ' + c.n + ' zove se ~' + c.n + '.' });
          if (sm && (ct || dt)) bad.push({ i: T[nm].i, e: T[nm].e, msg: (ct ? 'Konstruktor' : 'Destruktor') + ' ne može biti statički.' });
          if (!PS && !ct && !dt && nm === k) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Metodi ' + S(nm) + ' nedostaje tip rezultata (npr. void).' });
          if (ct && m.P.length === 1 && !/\*/.test(m.P[0].ty) && tkey(m.P[0]) === c.n) { m.cp = true; if (!/&\s*$/.test(m.P[0].ty)) bad.push({ i: T[nm].i, e: T[r].e, msg: 'Parametar konstruktora kopije mora biti referenca: ' + (PS ? 'konstanta ' : 'const ') + c.n + ' &' + m.P[0].n + '.' }); }
          if (S(x) === '=' && /^(delete|obri[šs]i)$/i.test(S(x + 1))) { if (m.cp) c.nocp = true; else if (m.n === 'operator=') c.noas = true; else no(x, '„= ' + S(x + 1) + '” osim uz konstruktor kopije'); const z = S(x + 2) === ';' ? x + 2 : x + 1; m.po = T[q].i; m.pz = T[r].e; m.ret = ct || dt ? '' : PS ? code.slice(T[k + 1].i, T[nm].i).trim() : code.slice(T[k].i, T[nm].i).trim(); (c.del = c.del || []).push(m); c.parts.push({ k: 'fld', a: T[m0].i, e: T[z].e }); k = z + 1; continue; }
          m.ret = ct || dt ? 'void' : PS ? code.slice(T[k + 1] ? T[k + 1].i : T[nm].i, T[nm].i).trim() : code.slice(T[k].i, T[nm].i).trim(); if (PS && !ct && !dt && !/^(funkcija|potprogram)$/i.test(S(k))) bad.push({ i: T[k].i, e: T[k].e, msg: 'Ispred imena metode piše se riječ funkcija.' });
          m.po = T[q].i; m.pz = T[r].e; if (pv) { m.pv = true; if (!vt) bad.push({ i: T[nm].i, e: T[nm].e, msg: '= 0 piše se samo uz virtualnu metodu.' }); }
          if (m.op && /^(new|delete|,|->|&&|\|\||&|\||\^|~|=>)/.test(m.op)) no(nm, 'Operator ' + m.op);
          if (S(x) === '{') { const y = clo(T, x); m.bo = T[x].i; m.bz = T[y].e; k = y + 1; if (S(k) === ';') k++; } else { while (x < e && S(x) !== ';' && !nl(x)) x++; m.proto = true; k = S(x) === ';' ? x + 1 : x; }
          m.e = T[k - 1].e; if (fr) { (c.fr = c.fr || []).push(m); m.fr = true; c.parts.push({ k: 'fri', m, a: m.a, e: m.e }); continue; } const old = ct ? c.cts.find(o => sigK(o.P) === sigK(m.P)) : dt ? c.dtor : c.M.find(o => o.n === m.n && sigK(o.P) === sigK(m.P) && !!o.cst === !!m.cst);
          if (old) bad.push({ i: T[nm].i, e: T[nm].e, msg: ct ? 'Konstruktor s istim parametrima već postoji u klasi ' + c.n + '.' : dt ? 'Klasa ' + c.n + ' već ima destruktor.' : 'Metoda ' + m.n + ' s istim parametrima već postoji u klasi ' + c.n + '.' }); else if (ct) { c.cts.push(m); c.ctor = c.ctor || m; } else if (dt) c.dtor = m; else c.M.push(m);
          c.parts.push({ k: 'met', m, a: m.a, e: m.e });
        } else {
          // atributi: tip a, *b, c[3];
          while (q < e && S(q) !== ';' && !nl(q)) { if ('([{'.includes(S(q))) q = clo(T, q); q++; } const sc = S(q) === ';' ? 1 : 0;
          let x = k, st = -1; { let y = k, z2 = 0, last = -1; for (; y < q; y++) { const t = S(y); if (t === '<') z2++; else if (t === '>') z2--; else if (!z2 && /^[,;[=]$/.test(t)) break; else if (id(y) && !z2) last = y; } st = last; }
          if (st < 0) { k = Math.max(q + sc, k + 1); continue; } let te = st; while (/^[*&]$/.test(S(te - 1))) te--;
          const ty = te > x ? code.slice(T[x].i, T[te - 1].e) : '', ty0 = { ty };
          for (let y = te; y < q;) { let p = 0; while (/^[*&]$/.test(S(y))) { p++; y++; } const n = y; let dm = 0, ds = ''; y++; while (S(y) === '[') { const r = clo(T, y); ds += code.slice(T[y].i, T[r].e); dm++; y = r + 1; } let def, da; if (/^[={]$/.test(S(y)) && y < q) { const v = S(y) === '{' ? y : y + 1; let w = v; while (w < q && S(w) !== ',') { if ('([{'.includes(S(w))) w = clo(T, w); w++; } da = T[y - 1].e; def = code.slice(T[v].i, T[w - 1].e); if (S(y) === '{') def = def.slice(1, -1).trim() || '0'; y = w; if (dm && !sm) no(n, 'Početna vrijednost polja u klasi'); } if (id(n)) { if ([...c.F, ...c.SF].some(f => f.n === S(n))) bad.push({ i: T[n].i, e: T[n].e, msg: 'Atribut ' + S(n) + ' već postoji u klasi ' + c.n + '.' }); (sm ? c.SF : c.F).push({ n: S(n), ty, p, dm, ds, acc: A, i: T[n].i, a: T[m0].i, st: sm, c, def, da, de: def === undefined ? 0 : T[y - 1].e }); } while (y < q && S(y) !== ',') y++; y++; }
          c.parts.push({ k: 'fld', a: T[m0].i, e: T[q - 1 + sc].e, ty0 }); k = q + sc;
        }
      }
      for (const f of [...c.F, ...c.SF]) { const o = c.M.find(m => m.n === f.n); if (o) bad.push({ i: o.nm.i, e: o.nm.e, msg: 'Metoda i atribut klase ' + c.n + ' ne mogu imati isto ime (' + f.n + ').' }); }
      j = S(e + 1) === ';' ? e + 1 : e; continue;
    }
    // definicija izvan klase: int Tocka::getX() const { … }
    if (!d && s === '::' && id(j - 1) && C.has(S(j - 1)) && (id(j + 1) || S(j + 1) === '~') && !(d === 0 && false)) {
      const c = C.get(S(j - 1)), nm = S(j + 1) === '~' ? j + 2 : j + 1; let q = nm + 1, opn = null; if (S(nm) === 'operator') { while (T[q] && S(q) !== '(') q++; opn = { n: 'operator' + code.slice(T[nm].e, T[q] ? T[q].i : code.length).replace(/\s+/g, ''), e: T[q - 1].e }; } if (S(q) === '(') {
        const td = S(j + 1) === '~', ct = !td && (PS ? /^konstruktor$/i.test(S(nm)) : S(nm) === c.n), dt = td || PS && /^destruktor$/i.test(S(nm)), r = clo(T, q), P2 = params(q + 1, r).filter(p => !(p.n === 'void' && !p.ty)); let x = r + 1, cq = false; if (S(x) === 'const') { x++; cq = true; } if (PS) { let y = j - 1; while (y > 0 && !/^[;}]$/.test(S(y - 1))) { y--; if (/^konstantn/i.test(S(y))) cq = true; } } const m2 = { ct }, onm = opn ? opn.n : S(nm); if (S(x) === ':') x = ilist(x, m2);
        const o = ct ? c.cts.find(m => sigK(m.P) === sigK(P2)) || (c.cts.length === 1 ? c.cts[0] : null) : dt ? c.dtor : (L => (L.length < 2 ? L[0] : L.find(m => sigK(m.P) === sigK(P2) && !!m.cst === cq) || L.find(m => sigK(m.P) === sigK(P2))))(c.M.filter(m => m.n === onm)); let h = j - 1; while (h > 0 && !/^[;}]$/.test(S(h - 1)) && !/\n\s*#[^\n]*\n\s*$/.test(code.slice(T[h - 1].e, T[h].i))) h--;
        if (!o) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Klasa ' + c.n + ' nema ' + (ct ? (c.cts.length ? 'konstruktor s tim parametrima.' : 'konstruktor.') : dt ? 'destruktor.' : c.M.some(m => m.n === onm) ? 'metodu ' + onm + ' s tim parametrima.' : 'metodu ' + onm + '.') });
        else if (S(x) === '{') { const y = clo(T, x); if (o.bo !== undefined) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Metoda ' + S(nm) + ' već je napisana.' }); Object.assign(o, { out: { a: T[h].i, e: T[y].e }, P: P2.map((p, x) => ({ ...p, od: p.def, def: p.def !== undefined ? p.def : (o.P[x] || {}).def })), po: T[q].i, pz: T[r].e, bo: T[x].i, bz: T[y].e }, m2.il ? { il: m2.il, ia: m2.ia, ie: m2.ie } : {}); o.dn = o.nm; o.pd = o.P.length && !o.P[0].ty ? o.P[0].e : 0; o.nm = opn ? { i: T[nm].i, e: opn.e, s: opn.n } : T[nm]; o.oh = T[h].i; j = y; continue; }
      } else if (id(nm)) { // int Tocka::broj = 0;
        const f = c.SF.find(f => f.n === S(nm)); let h = j - 1, z = nm; while (h > 0 && !/^[;}]$/.test(S(h - 1)) && !/\n\s*#[^\n]*\n\s*$/.test(code.slice(T[h - 1].e, T[h].i))) h--; while (T[z] && S(z) !== ';') z++; let g = nm; while (g < z && S(g) !== '=') g++;
        if (!f) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Klasa ' + c.n + ' nema statički atribut ' + S(nm) + '.' }); else if (f.out) bad.push({ i: T[nm].i, e: T[nm].e, msg: 'Statički atribut ' + S(nm) + ' već je definiran.' }); else { f.out = { a: T[h].i, e: T[z] ? T[z].e : code.length }; if (g < z) f.dt = [T[g + 1].i, T[z - 1].e]; const dm = code.slice(T[nm].e, T[Math.min(g, z)].i).trim(); if (dm) f.ds = dm; }
        j = z; continue;
      }
    }
    if (s === '{') d++; else if (s === '}') d--;
  }
  for (const c of C.values()) for (const f of c.SF) if (!PS && !f.out && f.def === undefined) bad.push({ i: f.i, e: f.i + f.n.length, msg: 'Statički atribut ' + f.n + ' nije definiran izvan klase: iza klase dodaj ' + (f.ty.replace(/\b(?:static|inline)\s+/g, '') + ' ' + '*'.repeat(f.p) + c.n + '::' + f.n + f.ds) + ' = ' + (/string/.test(f.ty) ? '""' : f.p ? 'NULL' : f.dm ? '{0}' : '0') + ';' }); else if (!PS && !f.out && !/\bconst\b|\binline\b/.test(code.slice(f.a, f.i))) bad.push({ i: f.i, e: f.i + f.n.length, msg: 'Statički atribut dobiva vrijednost izvan klase: ' + f.ty + ' ' + '*'.repeat(f.p) + c.n + '::' + f.n + f.ds + ' = ' + f.def + ';' });
  for (const c of C.values()) for (const m of ALL(c)) if (m.bo === undefined && !m.pv && !bad.some(b => b.i >= m.a && b.i < m.e)) bad.push({ i: m.nm.i, e: m.nm.e, msg: (m.ct ? 'Konstruktor klase ' + c.n : m.dt ? 'Destruktor klase ' + c.n : 'Metoda ' + m.n) + ' nema tijelo.' });
  return { T, C, bad };
}

/* ---------- svođenje na strukturu i funkcije ---------- */
// run: retci ostaju isti, imena atributa se ne mijenjaju
const leak = (c, code) => !!(c.dtor && c.dtor.bo !== undefined && c.F.some(f => f.p) && /(?<![\p{L}\p{N}_])(?:delete|obri[šs]i|free)(?![\p{L}\p{N}_])/iu.test(code.slice(c.dtor.bo, c.dtor.bz)));
// obična funkcija koja vraća objekt klase ili pokazivač na objekt
const rkl = (code, N, ptr) => N.length > 0 && new RegExp('(?:^|\\n)[ \\t]*(?:(?:funkcija|potprogram|const|konstanta|struct)[ \\t]+)*(?:' + N.join('|') + ')[ \\t]*' + (ptr ? '\\*+[ \\t]*' : '(?:[ \\t]|\\*)[ \\t*]*') + '[\\p{L}_][\\p{L}\\p{N}_]*[ \\t]*\\([^;{}]*\\)\\s*\\{', 'u').test(code);
function lower(code, lang, run, dst) {
  if (!self.ZOop) return lowerA(code, lang, run); const D = self.ZOop.down(code, lang, run ? 'run' : dst || 'c', { parse, tkey, near, params: (T, c, a, z) => prmOf(T, c, a, z, []), env: (c, l) => lower0(c, l, run, Object.assign(new Set(), { env: true })) }); if (!D) return null;
  if (D.bad.length) return { code, M: [], bad: D.bad.sort((a, b) => a.i - b.i), cons: new Map(), map: null, dl: 0, C: D.P.C, warn: D.warn, info: D.info };
  if (D.code === code && !rkl(code, [...D.P.C.keys()]) && !(D.P.C.size && new RegExp('(?<![\\p{L}\\p{N}_])(?:' + [...D.P.C.keys()].join('|') + ')\\s*\\*\\s*\\*', 'u').test(code))) { const o = lowerA(code, lang, run); if (o) { o.warn = D.warn; o.info = D.info; } return o; }
  if (D.P.bad && D.P.bad.length) return { code, M: [], bad: [...D.P.bad].sort((a, b) => a.i - b.i), cons: new Map(), map: null, dl: 0, C: D.P.C, warn: D.warn, info: D.info };
  const o = lowerA(D.code, lang, run, D); if (!o) return null; for (const b of [...o.bad, ...(o.wr || [])]) { b.i = D.map(b.i); b.e = Math.max(b.i + 1, D.map(b.e)); } o.C = D.P.C; o.warn = D.warn; o.info = D.info; o.D = D;
  for (const c of o.M) { for (const m of c.M) { const d = D.info.ren[c.n + '.' + m.n]; if (d) m.on = d; } c.base = D.info.base[c.n]; } return o; }
function lowerA(code, lang, run, D) { const ag = new Set(); ag.D = D; for (;;) try { return lower0(code, lang, run, ag); } catch (e) { if (!e || !e.again || ag.has(e.again)) throw e; ag.add(e.again); } }
function lower0(code, lang, run, ag) {
  const PS = lang === 'pseudo', P = parse(code, lang), { T, C, bad } = P; if (!C.size) return null;
  const S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id', E = [], at = new Map(T.map((t, j) => [t.i, j])), NL = run && !PS ? ' ' : '\n';
  const mf = f => (run || f.acc === 'public' ? f.n : '_' + f.acc + '_' + f.n), // nastavak naziva kad klasa ima više konstruktora: _int_double (u izvođenju redni broj)
    CO = c => c.cts.filter(m => !m.cp), CP = c => c.cts.find(m => m.cp), sfx = (c, m) => { if (m.cp) return '_copy'; if (CO(c).length < 2) return ''; if (run) { const k = CO(c).indexOf(m); return k > 0 ? '_' + (k + 1) : ''; } const k = m.P.map(tkey).join('_'); return k ? '_' + k : ''; },
    fnn = (c, m) => (run ? c.n + '__' + (m.ct ? (m.cp ? 'kopija' : 'konstruktor' + sfx(c, m)) : m.dt ? 'destruktor' : m.n) : '_' + c.n + '_' + (m.ct ? (m.cp ? (c.M.some(x => x.n === 'copy') ? 'copy_constructor' : 'copy') : 'constructor' + sfx(c, m)) : m.dt ? 'destructor' : (m.acc === 'public' ? '' : m.acc + '_') + (m.st ? 'static_' : '') + m.n)), mk = (c, m) => (run ? c.n + '__novi' : '_' + c.n + '_create') + sfx(c, m),
    nw = (c, m) => (run ? c.n + '__new' : '_' + c.n + '_new') + sfx(c, m), NA = c => (run ? c.n + '__newa' : '_' + c.n + '_new_array'), DL = c => (run ? c.n + '__del' : '_' + c.n + '_delete'), DA = c => (run ? c.n + '__dela' : '_' + c.n + '_delete_array'), sf = f => (run ? f.c.n + '__s_' + f.n : '_' + f.c.n + '_' + (f.acc === 'public' ? '' : f.acc + '_') + 'static_' + f.n), AS = '_array_size';
  // klasa bez konstruktora ili destruktora dobiva zadani kad ga atributi trebaju
  const KT = t => { t = String(t || '').replace(/(?<![\p{L}\p{N}_])(?:const|konstanta)(?![\p{L}\p{N}_])/gu, '').trim(); return C.get(t); };
  for (const c of C.values()) {
    c.cpn = ag.has(c.n);
    c.mo = c.F.filter(f => !f.p && KT(f.ty)); for (const f of c.mo) { const o = KT(f.ty); if (f.dm && (o.cts.length || o.dtor)) bad.push({ i: f.i, e: f.i + f.n.length, msg: 'Polje objekata klase ' + o.n + ' kao atribut zasad nije podržano.' }); }
    if (!CO(c).length && !CP(c) && (c.F.some(f => f.def !== undefined) || c.mo.some(f => KT(f.ty).cts.length))) c.cts.push(c.ctor = { n: '', ct: true, acc: 'public', P: [], c, imp: true, a: c.a, nm: c.h, ret: 'void' });
    if (!c.dtor && c.mo.some(f => KT(f.ty).dtor)) c.dtor = { n: '', dt: true, acc: 'public', P: [], c, imp: true, a: c.a, nm: c.h, ret: 'void' };
    if (!c.nocp && !CP(c) && (c.mo.some(f => CP(KT(f.ty))) || new RegExp('(?<![' + W + '])(?:new|novi)\\s+' + c.n + '\\s*\\(', 'iu').test(code) && c.cpn)) { if (!CO(c).length) c.cts.push(c.ctor = { n: '', ct: true, acc: 'public', P: [], c, imp: true, a: c.a, nm: c.h, ret: 'void' }); c.cts.push({ n: '', ct: true, cp: true, acc: 'public', P: [{ n: 'n', ty: (PS ? 'konstanta ' : 'const ') + c.n + ' &', dm: 0 }], c, imp: true, a: c.a, nm: c.h, ret: 'void' }); }
    // objekt se stvara pozivom konstruktora: klasa samo s destruktorom dobiva zadani
    if (c.dtor && !c.cts.length) c.cts.push(c.ctor = { n: '', ct: true, acc: 'public', P: [], c, imp: true, a: c.a, nm: c.h, ret: 'void' });
    c.mks = new Set(); c.nws = new Set();
  }
  const OP = !!self.ZOop;
  const say = (j, msg) => bad.push({ i: T[j].i, e: T[j].e, msg });
  // upozorenje: plitka kopija objekta koji u destruktoru oslobađa memoriju
  const wr = [], LK = new Map([...C.values()].map(c => [c, leak(c, code)])), SHC = c => LK.get(c) && !c.cts.some(m => m.cp && !m.imp), shw = (j, c) => { if (SHC(c) && !wr.some(x => x.i === T[j].i)) wr.push({ i: T[j].i, e: T[j].e, msg: 'Klasa ' + c.n + ' oslobađa memoriju u destruktoru, a nema konstruktor kopije: original i kopija dijele istu memoriju.' }); };
  // tipovi varijabli po dosegu; zadane vrijednosti, liste inicijalizacije i definicije statičkih atributa se izostavljaju
  const src0 = code, hole = []; for (const c of C.values()) { for (const f of [...c.F, ...c.SF]) if (f.def !== undefined) hole.push([f.da, f.de]); for (const f of c.SF) if (f.out) hole.push([f.out.a, f.out.e]); for (const m of ALL(c)) { if (m.il) hole.push([m.ia, m.ie]); for (const p of m.P) if (p.q !== undefined && p.def !== undefined) hole.push([p.q, p.e]); } for (const j in T) if (T[j].s === '~' && T[j].i > c.a && T[j].i < c.end) hole.push([T[j].i, T[j].e]); }
  const holes = s => { for (const [a, b] of hole) s = s.slice(0, a) + s.slice(a, b).replace(/[^\n]/g, ' ') + s.slice(b); return s; };
  // Tocka:: i oznake pristupa ne smetaju
  let ms = holes(code); if (!PS) for (const c of C.values()) ms = ms.replace(new RegExp('(?<![' + W + '])' + c.n + '(\\s*)::(\\s*~?\\s*)' + c.n + '(?=\\s*\\()', 'gu'), w => 'T' + w.slice(1, w.length - c.n.length).replace(/[^\n]/g, ' ') + c.n);
  for (const c of C.values()) ms = ms.replace(new RegExp('(?<![' + W + '])' + c.n + '(\\s*)::(?=\\s*[~' + W.slice(0) + '])', 'gu'), w => w.replace(/[^\n]/g, ' ')); if (!PS) for (const c of C.values()) ms = ms.slice(0, c.a) + ms.slice(c.a, c.end).replace(/(?<![\p{L}\p{N}_])static(?=\s)/gu, '      ') + ms.slice(c.end);
  if (PS) ms = ms.replace(/(?<![\p{L}\p{N}_])(?:javn[iao]|privatn[iao]|za[šs]ti[ćc]en[iao]|konstantn[iao])(?=\s)/giu, w => ' '.repeat(w.length)); if (PS) for (const c of C.values()) ms = ms.slice(0, c.a) + ms.slice(c.a, c.end).replace(/(?<![\p{L}\p{N}_])stati[čc]k[iao](?=\s)/giu, w => ' '.repeat(w.length)) + ms.slice(c.end); if (PS) ms = ms.replace(/(?<![\p{L}\p{N}_])destruktor(?=\s*\()/giu, 'funkcija k').replace(/(?<![\p{L}\p{N}_])konstruktor(?=\s*\()/giu, w => 'funkcija kk'.padEnd(w.length).slice(0, w.length));
  const R = K().scan(ms, lang, true), own = new Map(); for (const d of R.D) for (const u of d.uses) own.set(u, d);
  // strukture bez metoda (za a.b.c)
  const ST = new Map(); for (const m of mask(code).matchAll(PS ? /struktura\s+([\p{L}_][\p{L}\p{N}_]*)\s*\{([^{}]*)\}/gu : /\bstruct\s+([\p{L}\p{N}_]+)\s*\{([^{}()]*)\}/gu)) if (!C.has(m[1])) ST.set(m[1], { n: m[1], F: m[2].split(';').flatMap(x => { const h = x.trim().match(/^([\s\S]*?[\p{L}\p{N}_>])\s*([*&\s]*[\p{L}_][\p{L}\p{N}_]*(?:\s*\[[^\]]*\])*(?:\s*,[\s\S]*)?)$/u); return h ? h[2].split(',').map(v => { const n = v.match(/([*&\s]*)([\p{L}_][\p{L}\p{N}_]*)((?:\s*\[[^\]]*\])*)/u); return { n: n[2], ty: h[1], p: (n[1].match(/\*/g) || []).length, dm: (n[3].match(/\[/g) || []).length, acc: 'public' }; }) : []; }), M: [] });
  const cls = n => C.get(n) || ST.get(n);
  const ty = (s, p, a) => { s = String(s || '').replace(/(?<![\p{L}\p{N}_])(?:const|konstanta|struct|static)(?![\p{L}\p{N}_])/gu, '').trim(); p = p || 0; a = a || 0; let m; while ((m = s.match(/([*&]|\[\s*\])\s*$/))) { if (m[1] === '*') p++; else if (m[1] !== '&') a++; s = s.slice(0, m.index).trim(); } if ((m = s.match(/^(?:vector|vektor|array|list)\s*<\s*([\s\S]*?)(?:,\s*\d+)?\s*>$/))) { const x = ty(m[1]); return { n: x.n, p: x.p, a: x.a + a + 1, vp: p }; } return { n: s, p, a }; };
  const dty = d => { const j = at.get(d.i); let a = 0, k = j + 1; while (S(k) === '[') { a++; k = clo(T, k) + 1; } return ty(d.ty, d.np || (d.ptr ? 1 : 0), a); };
  // povratni tipovi funkcija
  const FR = new Map(); { const m = mask(ms); if (!PS) for (const x of m.matchAll(/(?:^|[;}\n])\s*((?:const\s+)?[\p{L}_][\p{L}\p{N}_:]*(?:\s*<[^;(){}]*>)?[\s*&]+)([\p{L}_][\p{L}\p{N}_]*)\s*\([^;{}]*\)\s*(?:const\s*)?\{/gu)) FR.set(x[2], ty(x[1])); else for (const x of m.matchAll(/(?:^|[;}\n])[ \t]*(?:funkcija|potprogram)[ \t]+((?:konstanta[ \t]+)?[\p{L}_][\p{L}\p{N}_]*(?:[ \t]*\*+[ \t]*|[ \t]+(?=[\p{L}_][\p{L}\p{N}_]*[ \t]*\()))([\p{L}_][\p{L}\p{N}_]*)[ \t]*\(/gu)) if (C.has(x[1].replace(/konstanta|[*\s]/g, ''))) FR.set(x[2], ty(x[1])); }
  // u kojoj je metodi mjesto p
  const BD = []; for (const c of C.values()) for (const m of ALL(c)) if (m && m.bo !== undefined) { BD.push({ c, m, a: m.bo, e: m.bz }); if (m.il) BD.push({ c, m, a: m.ia - 1, e: m.ie + 1, il: true }); }
  const inM = p => BD.find(b => p > b.a && p < b.e), refs = new Set(), skip = new Set(), arrV = new Set(), oneV = new Set(); let sub = 0;
  const argc = (o, c, lab) => { let n = c > o + 1 ? 1 : 0, d = 0; for (let j = o + 1; j < c; j++) { if ('([{'.includes(S(j))) d++; else if (')]}'.includes(S(j))) d--; else if (S(j) === ',' && !d) n++; } return n; };
  const cnt = (n, w) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? w : w + 'a'), mn = m => { const k = m.P.findIndex(p => p.def !== undefined); return k < 0 ? m.P.length : k; }, chk = (j, m, c, n) => { if (n < mn(m) || n > m.P.length) { say(j, (m.ct ? 'Konstruktor klase ' + c.n : 'Metoda ' + m.n) + ' prima ' + (mn(m) < m.P.length ? mn(m) + (m.P.length - mn(m) === 1 ? ' ili ' : ' do ') : '') + cnt(m.P.length, 'argument') + ', a poslano je ' + n + '.'); return false; } return true; };
  // zadane vrijednosti koje poziv nije naveo
  const dex = (c, t) => { for (const f of c.SF) t = t.replace(new RegExp('(?<![' + W + '.>])(?:' + c.n + '\\s*::\\s*)?' + f.n + '(?![' + W + '])', 'gu'), sf(f)); return t; }, more = (c, m, n) => m.P.slice(n).map(p => (p.def === undefined ? '' : dex(c, p.def))).filter(Boolean);
  const args = (o, z) => { const A = []; let d = 0, a = o + 1; for (let k = a; k <= z; k++) { const t = S(k); if (k === z || t === ',' && !d) { if (k > a) A.push([a, k - 1]); a = k + 1; } else if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) d--; } return A; };
  // tip izraza (za odabir konstruktora): null = nepoznat
  const base = i => { const w = inM(T[i].i), s = S(i); if (w && THIS.test(s)) return { n: w.c.n, p: 1, a: 0 }; const pp = w && w.il && w.m.P.find(p => p.n === s); if (pp) return ty(pp.ty, 0, pp.dm); const d = own.get(T[i].i); if (d && d.fn) return dty(d); const f = w && [...w.c.F, ...w.c.SF].find(f => f.n === s); if (f) return ty(f.ty, f.p, f.dm); return d ? dty(d) : null; };
  const xty = i => { let t, k = i + 1; if (S(i + 1) === '::' && C.has(S(i))) { const c = C.get(S(i)), f = c.SF.find(f => f.n === S(i + 2)), m = c.M.find(m => m.n === S(i + 2)); if (f) t = ty(f.ty, f.p, f.dm); else if (m) t = rty(c, m); else return null; k = i + 3; if (S(k) === '(') k = clo(T, k) + 1; } else if (S(i + 1) === '(') { const w = inM(T[i].i), m = w && w.c.M.find(m => m.n === S(i)); t = C.has(S(i)) ? { n: S(i), p: 0, a: 0 } : m ? rty(w.c, m) : FR.get(S(i)); if (!t) { const q = { duljina: 'int', strlen: 'int', abs: 'int', sqrt: 'double', korijen: 'double', pow: 'double', pot: 'double' }[S(i)]; t = q && { n: q, p: 0, a: 0 }; } k = clo(T, i + 1) + 1; } else t = base(i); if (!t) return null;
    for (;;) { const s = S(k); if (s === '[') { k = clo(T, k) + 1; t = t.a ? { ...t, a: t.a - 1 } : t.p ? { ...t, p: t.p - 1 } : { n: 'char', p: 0, a: 0 }; } else if ((s === '.' || s === '->') && id(k + 1)) { const c = cls(t.n), n = S(k + 1); if (!c) { t = /^(size|length|duljina|veli[čc]ina)$/.test(n) ? { n: 'int', p: 0, a: 0 } : null; if (!t) return { t: null, k }; k += 2; if (S(k) === '(') k = clo(T, k) + 1; continue; } const f = [...c.F, ...(c.SF || [])].find(f => f.n === n), m = c.M.find(m => m.n === n); if (f) { t = ty(f.ty, f.p, f.dm); k += 2; } else if (m) { t = rty(c, m); k += 2; if (S(k) === '(') k = clo(T, k) + 1; } else return { t: null, k }; } else return { t, k }; } };
  const kind = t => { if (!t || !t.n) return null; if (t.p || t.a) return { k: 'ptr', n: tkey({ ty: t.n }) }; const k = tkey({ ty: t.n }); return /^(string)$/.test(k) ? { k: 'str' } : /^(float|double|long_double)$/.test(k) ? { k: 'dec', n: k } : /^(int|short|long|long_long|unsigned.*|size_t|char|bool)$/.test(k) ? { k: 'int', n: k } : { k: 'cls', n: k }; };
  const aty = (a, b) => { const s = S(a), t = T[a]; if (a === b) { if (/^\d/.test(s)) return { k: /^0x/i.test(s) || !/[.eE]/.test(s) ? 'int' : 'dec', n: /^0x/i.test(s) || !/[.eEfF]/.test(s) ? 'int' : /f$/i.test(s) ? 'float' : 'double', lit: 1 }; const c0 = code[t.i]; if (c0 === '"') return { k: 'str' }; if (c0 === "'") return { k: 'int', n: 'char' }; if (/^(true|false|istina|la[žz])$/i.test(s)) return { k: 'int', n: 'bool' }; if (/^(NULL|nullptr)$/.test(s)) return { k: 'ptr', n: null }; }
    if (/^(new|novi)$/i.test(s)) return { k: 'ptr', n: tkey({ ty: S(a + 1) }) }; if (s === '&') { const x = xty(a + 1); return x && x.k > b ? { k: 'ptr', n: tkey({ ty: x.t ? x.t.n : '' }) } : null; } if (s === '-' || s === '+' && a < b) return aty(a + 1, b); if (s === '(' && clo(T, a) === b) return aty(a + 1, b - 1);
    if (s === '*') { const x = xty(a + 1); return x && x.k > b && x.t ? kind({ ...x.t, ...(x.t.a ? { a: x.t.a - 1 } : { p: x.t.p - 1 }) }) : null; }
    if (id(a)) { const x = xty(a); if (x && x.k > b) return kind(x.t); if (a === b) return null; }
    let L = [], q = a, d = 0; for (let j = a; j <= b + 1; j++) { const u = S(j); if (j > b || !d && T[j].k !== 'id' && /^(\+|-|\*|\/|%)$/.test(u) || !d && /^(div|mod)$/i.test(u)) { if (j > q) L.push(aty(q, j - 1)); q = j + 1; } else if (!d && /^(<|>|<=|>=|==|!=|&&|\|\||!|I|ILI|NE|ili|ne)$/.test(u)) return { k: 'int', n: 'bool' }; else if ('([{'.includes(u)) d++; else if (')]}'.includes(u)) d--; } if (L.length < 2) return null; if (L.some(x => x && x.k === 'str')) return { k: 'str' }; if (L.some(x => x && x.k === 'dec')) return { k: 'dec', n: 'double' }; return L.every(x => x && x.k === 'int') ? { k: 'int', n: 'int' } : L[0] && L[0].k === 'ptr' ? L[0] : null; };
  const fit = (x, p) => { if (!x) return 1; const q = kind(ty(p.ty, 0, p.dm)); if (!q) return 1; if (q.k === 'ptr' && q.n === 'char' && x.k === 'str') return 0; if (x.k !== q.k) return x.k === 'int' && q.k === 'dec' ? 2 : x.k === 'dec' && q.k === 'int' ? 3 : Infinity; if (x.k === 'str') return 0; if (x.k === 'ptr') return x.n === null ? 1 : x.n === q.n ? 0 : Infinity; if (x.k === 'cls') return x.n === q.n ? 0 : Infinity; return x.n === q.n ? 0 : 1; };
  const sgn = (c, m) => (PS ? 'konstruktor' : c.n) + '(' + m.P.map(p => p.ty.replace(/\s*&\s*$/, '') + (p.dm ? '[]'.repeat(p.dm) : '')).join(', ') + ')';
  // konstruktor za argumente L; 0 = kopija objekta, null = greška
  const pick = (c, L, j) => { const n = L.length, X = L.map(([a, b]) => aty(a, b));
    if (n === 1 && X[0] && X[0].k === 'cls' && X[0].n === c.n) { if (c.nocp) { say(j, 'Objekt klase ' + c.n + ' ne može se kopirati: konstruktor kopije je zabranjen (= delete).'); return null; } shw(j, c); return CP(c) || 0; } const CS = CO(c); if (!CS.length) { say(j, 'Klasa ' + c.n + ' ima samo konstruktor kopije: dodaj i konstruktor' + (n ? ' s tim parametrima' : ' bez parametara') + '.'); return null; } if (CS.length === 1) return chk(j, CS[0], c, n) ? CS[0] : null;
    let R = CS.filter(m => n >= mn(m) && n <= m.P.length); if (!R.length) { say(j, 'Klasa ' + c.n + ' nema konstruktor ' + (n ? 's ' + n + ' argument' + (n % 10 === 1 && n % 100 !== 11 ? 'om' : 'a') : 'bez argumenata') + '. Postoje: ' + CS.map(m => sgn(c, m)).join(', ') + '.'); return null; } if (R.length === 1) return R[0];
    const V = R.map(m => X.map((x, i) => fit(x, m.P[i])).reduce((a, b) => a + b, 0)), v = Math.min(...V); if (v === Infinity) { say(j, 'Klasa ' + c.n + ' nema konstruktor za te tipove argumenata. Postoje: ' + CS.map(m => sgn(c, m)).join(', ') + '.'); return null; } R = R.filter((m, i) => V[i] === v); if (R.length > 1) { say(j, 'Poziv odgovara više konstruktora klase ' + c.n + ': ' + R.map(m => sgn(c, m)).join(', ') + '.'); return null; } return R[0]; };
  const see = (j, c, m, w) => { if (!ag.D && m.acc !== 'public' && (!w || w.c !== c)) say(j, m.n + ' je ' + (m.acc === 'private' ? 'privatni' : 'zaštićeni') + ' član klase ' + c.n + '.'); };
  const inClass0 = j => [...C.values()].some(c => T[j].i >= c.a && T[j].i < c.end);
  const THIS = PS ? /^ovaj$/ : /^this$/;
  // tip izraza koji počinje u i (povratni tip funkcija u pseudokodu)
  const rty = (c, m) => { if (m.rt) return m.rt; m.rt = { n: '', p: 0, a: 0 }; if (m.ret && !(PS && m.ret === '')) m.rt = ty(m.ret); else if (PS && m.bo !== undefined) for (let j = at.get(m.bo); T[j] && T[j].i < m.bz; j++) if (/^vrati$/i.test(S(j)) && id(j + 1) && (/^[;}]$/.test(S(j + 2)) || C.has(S(j + 1)) && S(j + 2) === '(' && /^[;}]$/.test(S(clo(T, j + 2) + 1)))) { const n = S(j + 1), d = own.get(T[j + 1].i), f = c && c.F && c.F.find(x => x.n === n); m.rt = C.has(n) ? { n, p: 0, a: 0 } : d ? dty(d) : f ? ty(f.ty, f.p, f.dm) : m.rt; break; } return m.rt; };
  if (PS) { const m = mask(ms); for (const x of m.matchAll(/(?:^|\n)[ \t]*(?:funkcija|potprogram)\s+(?:[\p{L}_][\p{L}\p{N}_]*\s+)?([\p{L}_][\p{L}\p{N}_]*)\s*\([^\n]*\)\s*\{/giu)) { const o = x.index + x[0].length - 1; let j = at.get(o); if (j !== undefined && !FR.has(x[1])) FR.set(x[1], rty(null, { ret: '', bo: o, bz: T[clo(T, j)].e })); } }
  // lanac: x.a[1].m(…)
  const mut = (i, k, w, f, j) => { const a = S(k), pre = /^(\+\+|--)$/.test(S(i - 1)); if (w && w.m.cst && (/^(=|\+=|-=|\*=|\/=|%=|\+\+|--)$/.test(a) || pre || PS && /^ulaz$/i.test(S(i - 1)))) say(j, 'Metoda ' + w.m.n + ' je konstantna i ne može mijenjati ' + f + '.'); };
  // statički član: Tocka::broj, t.broj ili broj → _Tocka_static_broj
  const stc = (i, k, c, m, w) => { if (m.P) { const z = clo(T, k + 1), n = argc(k + 1, z); chk(k, m, c, n); cpa(k + 1, z, m.P); const mo = more(c, m, n); if (mo.length) E.push([T[z].i, T[z].i, (n ? ', ' : '') + mo.join(', ')]); if (RP) argz(k + 1, z, m.rf); E.push([T[i].i, T[k].e, fnn(c, m)]); const r = rty(c, m); tmp(i, r, z); if (cls(r.n) && /^(\.|->|\[)$/.test(S(z + 1))) return chain(i, r, z + 1, '', w, null); return z + 1; } E.push([T[i].i, T[k].e, sf(m)]); return chain(i, ty(m.ty, m.p, m.dm), k + 1, '', w, null); };
  // objekt bez imena čija bi klasa morala pozvati destruktor
  const tmp = (i, t, z) => { if (OP) return; const c = t && !t.p && !t.a && C.get(t.n); if (!c || !c.dtor || S(z + 1) === '{') return; const pv = S(i - 1); if (/^(return|vrati)$/i.test(pv) && /^[;}]$/.test(S(z + 1)) || pv === '=' && declAt.has(i - 2)) return; if (/^[{,]$/.test(pv) && /^[,}]$/.test(S(z + 1)) && !callA(i)) return; say(i, 'Objekt klase ' + c.n + ' bez imena zasad nije podržan jer klasa ima destruktor: najprije ga spremi u varijablu.'); };
  const callA = i => { let d = 0; for (let j = i - 1; j >= 0; j--) { const t = S(j); if (')]}'.includes(t)) d++; else if ('([{'.includes(t)) { if (!d) return t !== '{'; d--; } else if (t === ';') return false; } return false; }, declAt = new Set();
  const chain = (i, t0, k, pre0, w, self0) => {
    let t = t0, pre = pre0, wr = [], rv = false, fld = self0, fj = i;
    for (;;) {
      const s = S(k);
      if (s === '[' && t) { k = clo(T, k) + 1; t = t.a ? { ...t, a: t.a - 1 } : { ...t, p: Math.max(0, t.p - 1) }; continue; }
      if ((s === '.' || s === '->') && id(k + 1) && t) {
        const c = !t.a && cls(t.n), n = S(k + 1); if (!c) break; const call = S(k + 2) === '(';
        const sm = c.SF && (call ? c.M.find(x => x.n === n && x.st) : c.SF.find(x => x.n === n)); if (sm) { see(k + 1, c, sm, w); for (let q = E.length - 1; q >= 0; q--) if (E[q][0] >= T[i].i && E[q][1] <= T[k + 1].e) E.splice(q, 1); return stc(i, k + 1, c, sm, w); }
        if (call) {
          const m = c.M.find(x => x.n === n); if (!m) { if (C.has(c.n)) { const q = near(n, c.M.map(x => x.n)); say(k + 1, 'Klasa ' + c.n + ' nema metodu ' + n + '.' + (q ? ' Misliš li ' + q + '?' : '')); } break; }
          const z = clo(T, k + 2), n0 = argc(k + 2, z); see(k + 1, c, m, w); chk(k + 1, m, c, n0); cpa(k + 2, z, m.P); const mo = more(c, m, n0); if (mo.length) E.push([T[z].i, T[z].i, (n0 ? ', ' : '') + mo.join(', ')]); if (RP) argz(k + 2, z, m.rf);
          if (t.rf) ; else if (s === '.' && t.p || s === '->' && !t.p) say(k, t.p ? S(k - 1) + ' je pokazivač: umjesto . piše se ->' : S(k - 1) + ' nije pokazivač: umjesto -> piše se .');
          if (rv && !t.p && !run) say(k + 1, 'Metoda se poziva nad varijablom: rezultat funkcije najprije spremi u varijablu.');
          if (w && w.m.cst && w.c === c && !m.cst && self0 === true) say(k + 1, 'Metoda ' + w.m.n + ' je konstantna i ne može pozvati metodu ' + m.n + ', koja nije konstantna.');
          wr.push(fnn(c, m) + '(' + (t.p ? '' : '&')); E.push([T[k].i, T[k + 2].e, n0 || mo.length ? ', ' : '']); if (mo.length && !n0) ; t = rty(c, m); tmp(i, t, z); rv = true; k = z + 1; fld = null; continue;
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
  const RFN = new Map(), RP = PS || !run, refd = d => RP && d && d.prm && d.ref && C.has(ty(d.ty).n);
  const rix = P => P.map((p, x) => (C.has(ty(p.ty).n) && /&\s*$/.test(p.ty) ? x : -1)).filter(x => x >= 0);
  if (!PS && RP) { for (const c of C.values()) for (const m of ALL(c)) if (m) m.rf = rix(m.P); }
  if (PS) { const g = (n, P) => { const L = rix(P); if (L.length) RFN.set(n, L); }; for (const c of C.values()) for (const m of ALL(c)) if (m) { m.rf = rix(m.P); } for (let j = 0; j < T.length; j++) if (/^(funkcija|potprogram)$/i.test(S(j)) && !inClass0(j)) { let q = j + 1; while (id(q)) q++; if (S(q) === '(') { const z = clo(T, q), A = []; let d = 0, a = q + 1; for (let k = a; k <= z; k++) { const t = S(k); if (k === z || t === ',' && !d) { let n = k - 1; while (n > a && !id(n)) n--; A.push({ ty: k > a ? code.slice(T[a].i, T[n].i).trim() : '' }); a = k + 1; } else if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) d--; } g(S(q - 1), A); } } }
  const inP = (a, j) => { let d = 0; for (let q = a; q < j; q++) { if ('([{'.includes(S(q))) d++; else if (')]}'.includes(S(q))) d--; } return d > 0; };
  const argz = (o, z, L) => { if (!L || !L.length) return; let d = 0, x = 0, a = o + 1; for (let k = a; k <= z; k++) { const t = S(k); if (k === z || t === ',' && !d) { if (k > a && L.includes(x)) { const u = own.get(T[a].i); if (k === a + 1 && refd(u)) bare.add(a); else if (S(a) === '*' && (k === a + 2 || !/^[(]$/.test(S(a + 1)) && [...Array(k - a - 1)].every((_, x) => { const j = a + 1 + x; return !/^[-+*\/%<>=!&|?]+$/.test(S(j)) || inP(a + 1, j); }))) E.push([T[a].i, T[a].e, '']); else if (k === a + 2 && S(a) === '*' ) ; else E.push([T[a].i, T[a].i, '&']); } x++; a = k + 1; } else if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) d--; } }, bare = new Set();
  // zaglavlja i atributi obrađuju se zasebno
  const inClass = j => { for (const c of C.values()) if (T[j].i >= c.a && T[j].i < c.end) return c; return null; };
  const hdr = j => { const p = T[j].i, c = inClass(j); for (const c of C.values()) for (const f of c.SF) if (f.out && p >= f.out.a && p < f.out.e) return !(f.dt && p >= f.dt[0] && p < f.dt[1]); if (c) return !inM(p); for (const b of BD) if (!b.il && b.m.out && p >= b.m.out.a && p <= b.a) return !BD.some(q => q.il && p > q.a && p < q.e); return false; };
  // (oznake)
  const G = new Map(), glob = []; for (const d of R.D) { declAt.add(at.get(d.i)); const t = ty(d.ty), c = C.get(t.n); if (c && c.dtor && t.a && !t.p && !d.ptr) say(at.get(d.i), 'Vektor objekata klase ' + c.n + ', koja ima destruktor, zasad nije podržan: koristi pokazivače.'); if (!d.prm && !d.cls) { const g = G.get(d.sid) || []; g.push(d); G.set(d.sid, g); } }
  const mainAt = (() => { if (PS) { const j = T.findIndex(t => /^po[čc]etak$/i.test(t.s)); return j < 0 ? -1 : S(j + 1) === ';' ? T[j + 1].e : T[j].e; } const j = T.findIndex((t, k) => t.s === 'main' && S(k + 1) === '('); if (j < 0) return -1; const z = clo(T, j + 1); return S(z + 1) === '{' ? T[z + 1].e : -1; })();
  const sepOf = p => { const ind = (code.slice(code.lastIndexOf('\n', p - 1) + 1, p).match(/^\s*/) || [''])[0]; return run ? (PS ? ';\n\u0002' : '; ') : ';\n' + ind; };
  const OD = ag.D, cons = new Map(), arrN = new Map();
  // kopije: izraz a…b je postojeći objekt klase c (nije privremena vrijednost)
  const stEnd = a => { let d = 0, j = a; for (; T[j]; j++) { const t = S(j); if (!d && (t === ',' || t === ';')) break; if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) { if (!d) break; d--; } } return j - 1; };
  const lval = (a, b, c) => { if (!c || !CP(c) && !c.nocp && !SHC(c) || b < a) return false; if (S(a) === '(' && clo(T, a) === b) return lval(a + 1, b - 1, c); if (S(b) === ')') return false; const x = aty(a, b); return !!x && x.k === 'cls' && x.n === c.n; };
  // pseudokod: argument _ref_ parametra je adresa
  const argx = (a, b) => { if (a === b && refd(own.get(T[a].i))) { bare.add(a); const p = E.length - 1; for (let q = p; q >= 0; q--) if (/&$/.test(String(E[q][2]))) { E[q][2] = E[q][2].slice(0, -1); break; } } else if (S(a) === '*' ) { E.push([T[a].i, T[a].e, '']); for (let q = E.length - 1; q >= 0; q--) if (/&$/.test(String(E[q][2]))) { E[q][2] = E[q][2].slice(0, -1); break; } } };
  const cpy = (a, b, c) => { if (c.nocp) { say(a, 'Objekt klase ' + c.n + ' ne može se kopirati: konstruktor kopije je zabranjen (= delete).'); return; } shw(a, c); if (!CP(c)) return; c.mks.add(CP(c)); E.push([T[a].i, T[a].i, mk(c, CP(c)) + '(' + (RP ? '&' : '')], [T[b].e, T[b].e, ')']); if (RP) argx(a, b); };
  const cpa = (o, z, P) => { if (!P) return; args(o, z).forEach(([a, b], x) => { const p = P[x], t = p && !/[&*]\s*$/.test(p.ty) && !p.dm && C.get(ty(p.ty).n); if (t && !ty(p.ty).a && lval(a, b, t)) cpy(a, b, t); }); };
  const FL = []; { let d = 0; for (let j = 0; j < T.length; j++) { const s = S(j); if (inClass0(j)) continue; if (!d && id(j) && S(j + 1) === '(') { const z = clo(T, j + 1); if (S(z + 1) === '{' && !BD.some(b => !b.il && b.a === T[z + 1].i)) { let h = j; while (h > 0 && !/^[;}]$/.test(S(h - 1)) && !/^(funkcija|potprogram)$/i.test(S(h - 1)) && !/\n\s*#[^\n]*\n\s*$/.test(code.slice(T[h - 1].e, T[h].i))) h--; FL.push({ n: s, ret: h < j ? code.slice(T[h].i, T[j].i).trim() : '', P: args(j + 1, z).map(([a, b]) => { let n = b; while (n > a && !id(n)) n--; let q = n + 1, dm = 0; while (S(q) === '[') { dm++; q = clo(T, q) + 1; } return { n: S(n), ty: n > a ? code.slice(T[a].i, T[n].i).trim() : '', dm }; }), a: T[z + 1].i, e: T[clo(T, z + 1)].e }); } } if (s === '{') d++; else if (s === '}') d--; } }
  if (!PS && RP) for (const f of FL) { const L = rix(f.P); if (L.length) RFN.set(f.n, L); }
  const FP = new Map(FL.map(f => [f.n, f])), inF = p => FL.find(f => p > f.a && p < f.e);
  if (ag.env) return { T, own, ty, dty, FR, FP, FL, C, at, cls, BD, rty, kind, fit };
  for (const g of G.values()) {
    const t = ty(g[0].ty), c = C.get(t.n); if (!c || hdr(at.get(g[0].i))) continue;
    if (g[0].c) { const j = at.get(g[0].ts); let q = j; while (q > 0 && !/^(const|konstanta)$/.test(S(q)) && q > j - 3) q--; if (/^(const|konstanta)$/.test(S(q))) { for (const d of g) cons.set((d.fn || '') + ' ' + d.name, 1); if (c.cts.length || c.dtor) E.push([T[q].i, T[q + 1].i, run ? ' '.repeat(T[q + 1].i - T[q].i) : '']); } }
    const top = !g[0].fn, sep = sepOf(g[0].ts), ini = [];
    if (/^(static|stati[čc]k[iao])$/i.test(S(at.get(g[0].ts))) || /^(static|stati[čc]k[iao])$/i.test(S(at.get(g[0].ts) - 1))) { if (c.cts.length || c.dtor) say(at.get(g[0].i), 'Statička varijabla klase ' + c.n + ' zasad nije podržana.'); continue; }
    g.forEach((d, x) => {
      const j = at.get(d.i); let k = j + 1, dm = 0; while (S(k) === '[') { dm++; k = clo(T, k) + 1; }
      if (d.ptr || d.ref || t.p || t.a || dm > 1) return;
      const nx = S(k), last = x === g.length - 1; let ar = null, a = T[k - 1].e, z = k;
      if (dm) { let N = code.slice(T[j + 1].e, T[clo(T, j + 1)].i).trim(); if (!N && S(k) === '=' && S(k + 1) === '{') N = String(args(k + 1, clo(T, k + 1)).length); if (c.dtor) arrN.set(d, N); if (c.cts.length && !/^[={]$/.test(nx)) { const m = CO(c).length === 1 && mn(CO(c)[0]) ? (say(j, 'Konstruktor klase ' + c.n + ' prima ' + cnt(CO(c)[0].P.length, 'argument') + ': polju ' + d.name + ' treba popis početnih vrijednosti.'), null) : pick(c, [], j); if (!m) return;
        const mo = more(c, m, 0).map(x => ', ' + x).join(''), cl = fnn(c, m) + '(&' + d.name + '[_i]' + mo + ')', ln = run ? (PS ? '\n\u0002' : ' ') : sep.slice(1), in1 = run ? '' : '    ';
        ini.push([a, run && !PS ? '; for (int _i = 0; _i < ' + N + '; _i++) { ' + cl + '; }' : PS ? ';' + ln + 'za _i = 0 do ' + (/^\d+$/.test(N) ? N - 1 : N + ' - 1') + ' činiti' + ln + '{' + ln + in1 + cl + ';' + ln + '}' : ';' + ln + 'for (int _i = 0; _i < ' + N + '; _i++)' + ln + '{' + ln + in1 + cl + ';' + ln + '}', a]); } return; }
      if (nx === '(' || nx === '{') { z = clo(T, k); if (!c.cts.length) { if (nx === '{') return; if (argc(k, z) === 1) { E.push([T[k].i, T[k].e, ' = '], [T[z].i, T[z].e, '']); return; } say(j, 'Klasa ' + c.n + ' nema konstruktor.'); return; } ar = [k, z]; }
      else if (nx === '=' && S(k + 1) === c.n && S(k + 2) === '(' && /^[;,]?$/.test(S(clo(T, k + 2) + 1))) { if (!c.cts.length) { say(k + 1, 'Klasa ' + c.n + ' nema konstruktor.'); return; } ar = [k + 2, clo(T, k + 2)]; skip.add(k + 1); }
      else if (nx === '=' && lval(k + 1, stEnd(k + 1), c)) { const z1 = stEnd(k + 1), m = pick(c, [[k + 1, z1]], j); if (!m) return; const s1 = fnn(c, m) + '(&' + d.name + ', ' + (RP ? '&' : ''); if (top) { glob.push(s1 + code.slice(T[k + 1].i, T[z1].e) + ');'); E.push([T[k].i, T[z1].e, '']); } else { E.push([T[k].i, T[k + 1].i, sep + s1], [T[z1].e, T[z1].e, ')']); if (RP) argx(k + 1, z1); } return; }
      else if (nx === '=' || PS && T[k] && /^(u|iz)$/.test(nx) || nx === ':') return;
      if (!c.cts.length) return;
      const L = ar ? args(...ar) : [], m = pick(c, L, j); if (m === 0) { E.push([T[k].i, T[ar[0]].e, ' = '], [T[ar[1]].i, T[ar[1]].e, '']); return; } if (!m) return; // kopija ili greška
      if (ar) cpa(...ar, m.P);
      if (RP && ar) argz(ar[0], ar[1], m.rf); const n0 = L.length, mo = more(c, m, n0), ms = mo.map(x => ', ' + x).join('');
      if (top) { glob.push(fnn(c, m) + '(&' + d.name + (n0 ? ', ' + code.slice(T[ar[0]].e, T[ar[1]].i) : '') + ms + ');'); if (ar) E.push([T[k].i, T[ar[1]].e, '']); return; }
      if (ar) { E.push([T[k].i, T[ar[0]].e, sep + fnn(c, m) + '(&' + d.name + (n0 ? ', ' : '')]); if (ms) E.push([T[ar[1]].i, T[ar[1]].i, ms]); if (S(ar[1]) === '}') E.push([T[ar[1]].i, T[ar[1]].e, ')']); }
      else E.push([a, a, sep + fnn(c, m) + '(&' + d.name + ms + ')']);
      sub++;
    });
    for (const [a, s] of ini) { const j = T.findIndex(t => t.i >= a); if (S(j) === ';') E.push([a, T[j].e, s]); else say(at.get(g[0].i), 'Polje objekata deklariraj u zasebnoj naredbi.'); }
    if (c.cts.length && g.length > 1 && !top && !ini.length) g.forEach((d, x) => { if (!x) return; const j = at.get(d.i); let q = j - 1; while (q > 0 && S(q) !== ',') q--; E.push([T[q].i, T[q].e, sep + code.slice(d.ts, d.te)]); });
  }
  for (let j = 1; j < T.length; j++) if (S(j) === '=' && /^(new|novi)$/i.test(S(j + 1)) && C.has(S(j + 2)) && id(j - 1)) { let a = j - 1; while (/^(\.|->)$/.test(S(a - 1)) && id(a - 2)) a -= 2; const f0 = (own.get(T[a].i) || {}).fn || '', q = S(j + 3) === '*' ? null : S(j + 3) === '[' ? arrV : oneV; if (q) q.add(f0 + ' ' + code.slice(T[a].i, T[j - 1].e)); }
  // izrazi
  for (let i = 0; i < T.length; i++) {
    const t = T[i], s = t.s; if (hdr(i)) continue; const w = inM(t.i), pv = S(i - 1), nx = S(i + 1);
    if (s === '(' && S(i + 1) === '*' && id(i + 2) && S(i + 3) === ')' && /^(\.|->)$/.test(S(i + 4))) { const d = own.get(T[i + 2].i), b = w && THIS.test(S(i + 2)) ? { n: w.c.n, p: 1, a: 0 } : d ? dty(d) : null; if (b && b.p === 1 && !b.a && cls(b.n)) { E.push([T[i].i, T[i + 2].i, ''], [T[i + 3].i, T[i + 3].e, '']); chain(i + 2, { ...b, rf: 1 }, i + 4, '', w, THIS.test(S(i + 2)) || null); } else if (b && b.p) chain(i, { ...b, p: b.p - 1 }, i + 4, '', w, THIS.test(S(i + 2)) || null); continue; }
    if (s === '(' && S(i + 1) === '(' && cls(S(i + 2)) && S(i + 3) === '*' && S(i + 4) === ')') { const z = clo(T, i); if (/^(->|\[)$/.test(S(z + 1))) chain(i, { n: S(i + 2), p: 1, a: 0 }, z + 1, '', w, null); continue; }
    if (t.k !== 'id' || /^(\.|->|::)$/.test(pv) || skip.has(i)) continue;
    // return postojećeg objekta: vraća se kopija
    if (/^(return|vrati)$/i.test(s) && T[i + 1] && !/^[;}]$/.test(S(i + 1)) && !(PS && own.has(t.i))) { const f = w ? { ret: w.m.ret, r: rty(w.c, w.m) } : inF(t.i), z = stEnd(i + 1); if (f && !/&\s*$/.test(f.ret || '')) for (const c of C.values()) if (lval(i + 1, z, c)) { const u = z === i + 1 && own.get(T[i + 1].i); if (!(u && u.fn && !u.prm && !u.ref && !(w && w.c.F.some(f => f.n === u.name && !u.fn)))) cpy(i + 1, z, c); } }
    if (s === 'zbkill' && nx === '(') { const v = S(i + 2), d = own.get(T[i + 2].i), c = d && C.get(dty(d).n), z = clo(T, i + 1); skip.add(i + 2); E.push(c && c.dtor ? [t.i, T[i + 2].i, fnn(c, c.dtor) + '(&'] : [t.i, T[z + 1].e, '']); continue; }
    if (/^zbdt_/.test(s) && nx === '(') { const c = C.get(s.slice(5)); E.push([t.i, t.e, fnn(c, c.dtor)]); continue; }
    // new / delete
    if (/^(new|novi)$/i.test(s) && C.has(S(i + 1)) && S(i + 2) !== '*') { const c = C.get(S(i + 1)), k = i + 2; skip.add(i + 1); if (S(k) === '[') { const z = clo(T, k); if (!c.cts.length && !c.dtor) continue; if (/^[{(]$/.test(S(z + 1))) { say(z + 1, 'Popis početnih vrijednosti uz ' + s + ' ' + c.n + '[…] zasad nije podržan.'); continue; } if (c.cts.length) { const m = pick(c, [], i + 1); if (!m) continue; c.na0 = m; } c.na = true; if (c.dtor) c.asz = true; E.push([t.i, T[k].e, NA(c) + '('], [T[z].i, T[z].e, ')']); continue; }
      if (!c.cts.length) continue; const ar = /^[({]$/.test(S(k)) ? [k, clo(T, k)] : null, L = ar ? args(...ar) : [], m = pick(c, L, i + 1); if (m === 0) { c.cpn = true; throw { again: c.n }; } if (!m) continue; c.nws.add(m); if (ar) cpa(...ar, m.P); if (RP && ar) argz(ar[0], ar[1], m.rf); const mo = more(c, m, L.length).join(', '); if (ar) { E.push([t.i, T[k].e, nw(c, m) + '(']); if (mo) E.push([T[ar[1]].i, T[ar[1]].i, (L.length ? ', ' : '') + mo]); if (S(ar[1]) === '}') E.push([T[ar[1]].i, T[ar[1]].e, ')']); } else E.push([t.i, T[i + 1].e, nw(c, m) + '(' + mo + ')']); continue; }
    if (/^(delete|obri[šs]i)$/i.test(s) && nx !== '(' || /^(delete|obri[šs]i)$/i.test(s) && !own.has(t.i)) { let br = nx === '[' && S(i + 2) === ']', a = br ? i + 3 : i + 1, z = a; while (T[z] && S(z) !== ';' && S(z) !== '}') z++; let q = a; while (S(q) === '(') q++; const x = id(q) ? xty(q) : null, c = x && x.t && !x.t.a && x.t.p === 1 && C.get(x.t.n), nm = code.slice(T[a].i, T[z - 1].e); if (!c || !c.dtor) { if (br && PS) E.push([T[i + 1].i, T[i + 2].e, '']); continue; }
      const f0 = (own.get(T[a].i) || {}).fn || '', isA = arrV.has(f0 + ' ' + nm), isO = oneV.has(f0 + ' ' + nm); if (!br && isA && !isO) { if (PS) br = true; else { say(i, 'Memorija zauzeta s new[] oslobađa se s delete[].'); continue; } } else if (br && isO && !isA) { say(i, PS ? 'Pokazivač ' + nm + ' pokazuje na jedan objekt: umjesto obriši[] piše se obriši.' : 'Memorija zauzeta s new (jedan objekt) oslobađa se s delete, bez [].'); continue; }
      if (br) { c.da = true; c.asz = true; } else c.dl = true; E.push([t.i, T[a].i, (br ? DA(c) : DL(c)) + '('], [T[z - 1].e, T[z - 1].e, ')']); continue; }
    // Tocka::broj, Tocka::getBroj()
    if (C.has(s) && nx === '::' && id(i + 2)) { const c = C.get(s), n = S(i + 2), call = S(i + 3) === '(', x = call ? c.M.find(m => m.n === n) : c.SF.find(f => f.n === n); if (!x) { const f = c.F.find(f => f.n === n), q = near(n, [...c.SF, ...c.M.filter(m => m.st)].map(x => x.n)); say(i + 2, f ? n + ' nije statički atribut: potreban je objekt klase ' + c.n + '.' : 'Klasa ' + c.n + ' nema ' + (call ? 'metodu ' : 'statički atribut ') + n + '.' + (q ? ' Misliš li ' + q + '?' : '')); continue; } if (call && !x.st) { say(i + 2, 'Metoda ' + n + ' nije statička: poziva se nad objektom.'); continue; } see(i + 2, c, x, w); stc(i, i + 2, c, x, w); continue; }
    if (THIS.test(s)) { if (!w) { if (!PS || !own.has(t.i)) say(i, s + ' se koristi samo u metodi.'); continue; } if (w.m.st) { say(i, 'Statička metoda ' + w.m.n + ' nema objekt, pa ne može koristiti ' + s + '.'); continue; } E.push([t.i, t.e, '_this']); chain(i, { n: w.c.n, p: 1, a: 0 }, i + 1, '', w, true); continue; }
    const ilp = w && w.il && w.m.P.find(p => p.n === s), d = ilp ? { fn: 1, name: s, ty: ilp.ty, ptr: false, prm: true, ref: /&\s*$/.test(ilp.ty), i: -1, il: ty(ilp.ty, 0, ilp.dm) } : own.get(t.i); if (w && w.il && (w.m.il.some(x => x.j === i))) continue;
    if (w && !(d && d.fn)) {
      const f = w.c.F.find(x => x.n === s), m = !(PS && s === 'duljina' && nx === '(' && argc(i + 1, clo(T, i + 1)) === 1) && w.c.M.find(x => x.n === s), g = nx !== '(' && w.c.SF.find(x => x.n === s);
      if (g || m && m.st && nx === '(') { stc(i, i, w.c, g || m, w); continue; }
      if (w.m.st && (f && nx !== '(' || m && nx === '(')) { say(i, 'Statička metoda ' + w.m.n + (f ? ' ne može koristiti ' : ' ne može pozvati ') + s + ' jer nema objekt.'); continue; }
      if (f && nx !== '(') { E.push([t.i, t.e, mf(f)]); chain(i, ty(f.ty, f.p, f.dm), i + 1, '_this->', w, f.n); continue; }
      if (m && nx === '(') { const z = clo(T, i + 1), n = argc(i + 1, z); chk(i, m, w.c, n); cpa(i + 1, z, m.P); const mo = more(w.c, m, n); if (mo.length) E.push([T[z].i, T[z].i, (n ? ', ' : '') + mo.join(', ')]); if (RP) argz(i + 1, z, m.rf); if (w.m.cst && !m.cst) say(i, 'Metoda ' + w.m.n + ' je konstantna i ne može pozvati metodu ' + m.n + ', koja nije konstantna.'); E.push([t.i, T[i + 1].e, fnn(w.c, m) + '(_this' + (n || mo.length ? ', ' : '')]); const r = rty(w.c, m); tmp(i, r, z); if (/^(\.|->|\[)$/.test(S(z + 1)) && cls(r.n)) { if (r.p) chain(i, r, z + 1, '', w, null); else if (!run && S(z + 1) === '.' && S(z + 3) === '(') say(z + 2, 'Metoda se poziva nad varijablom: rezultat funkcije najprije spremi u varijablu.'); else chain(i, r, z + 1, '', w, null); } continue; }
      if (m && !d && nx !== '(' && !(PS && /^(ispis|izlaz|ulaz)$/i.test(s))) { say(i, 'Metoda ' + s + ' poziva se sa zagradama: ' + s + '().'); continue; }
    }
    if (C.has(s) && nx === '(') { const c = C.get(s), z = clo(T, i + 1), L = args(i + 1, z); if (!c.cts.length) { if (L.length === 1) continue; say(i, 'Klasa ' + s + ' nema konstruktor.'); continue; } const m = pick(c, L, i); if (m === 0) { E.push([t.i, t.e, '']); continue; } if (!m) continue; cpa(i + 1, z, m.P); if (RP) argz(i + 1, z, m.rf); const mo = more(c, m, L.length).join(', '); if (mo) E.push([T[z].i, T[z].i, (L.length ? ', ' : '') + mo]); c.mks.add(m); E.push([t.i, t.e, mk(c, m)]); tmp(i, { n: s, p: 0, a: 0 }, z); if (run && S(z + 1) === '.' && id(z + 2)) chain(i, { n: s, p: 0, a: 0 }, z + 1, '', w, null); continue; }
    if (d) { if (i === d.tok || t.i === d.i) continue; if (refd(d)) { const o = S(i + 1) === '.', b = o || bare.has(i); E.push([t.i, t.e, b ? '_ref_' + s : pv === '&' ? '_ref_' + s : S(i + 1) === '=' && /^[;{}]?$/.test(pv) ? '*_ref_' + s : '(*_ref_' + s + ')']); if (pv === '&') E.push([T[i - 1].i, T[i - 1].e, '']); if (o) chain(i, { n: ty(d.ty).n, p: 1, a: 0, rf: 1 }, i + 1, '', w, null); continue; } const q = d.il || dty(d); if (d.ref && !d.il && cls(q.n)) refs.add(d); if (cls(q.n)) chain(i, q, i + 1, '', w, null); continue; }
    if (nx === '(' && FP.has(s) && !(d && d.i === t.i) && S(clo(T, i + 1) + 1) !== '{') cpa(i + 1, clo(T, i + 1), FP.get(s).P);
    if (nx === '(' && RFN.has(s) && (PS || S(clo(T, i + 1) + 1) !== '{') && !/^(funkcija|potprogram)$/i.test(S(i - 1)) && !(id(i - 1) && /^(funkcija|potprogram)$/i.test(S(i - 2)))) argz(i + 1, clo(T, i + 1), RFN.get(s));
    if (nx === '(' && FR.has(s)) { const z = clo(T, i + 1), r = FR.get(s); tmp(i, r, z); if (cls(r.n) && /^(\.|->)$/.test(S(z + 1))) { if (!run && S(z + 3) === '(' && !r.p) say(z + 2, 'Metoda se poziva nad varijablom: rezultat funkcije najprije spremi u varijablu.'); else chain(i, r, z + 1, '', w, null); } }
  }
  /* liste inicijalizacije i početne vrijednosti: naredbe na početku konstruktora */
  const zero = f => { const k = kind(ty(f.ty, f.p, f.dm)); return !k ? '0' : k.k === 'ptr' ? 'NULL' : k.k === 'str' ? '""' : k.n === 'bool' ? (PS ? 'laž' : 'false') : '0'; };
  const pcs = (a, b) => cut(code.slice(a, b), E.filter(e => e[0] >= a && e[1] <= b).map(e => [e[0] - a, e[1] - a, e[2]]));
  const prol = (c, m) => { const O = [], il = m.il || []; if (il.some(x => x.n === c.n)) { const x = il.find(x => x.n === c.n); if (il.length > 1) { say(x.j, 'Uz poziv drugog konstruktora lista inicijalizacije ne može imati ništa drugo.'); return O; } const L = args(x.o, x.z), q = pick(c, L, x.j); if (q === m) say(x.j, 'Konstruktor poziva sam sebe.'); if (!q || q === m) return O; if (RP) argz(x.o, x.z, q.rf); m.deleg = q; O.push(fnn(c, q) + '(' + ['_this', pcs(T[x.o].e, T[x.z].i).trim(), ...more(c, q, L.length)].filter(Boolean).join(', ') + ');'); return O; }
    if (m.cp && m.imp) { const R0 = RP ? '_ref_n->' : 'n.', simple = f => !(f.dm || !f.p && KT(f.ty) && CP(KT(f.ty))); for (const f of c.F) { if (f.dm) { const N = (f.ds.match(/\[([^\]]*)\]/) || [])[1]; if (f.dm > 1) { say(at.get(f.i), 'Kopiranje klase s dvodimenzionalnim poljem zasad nije podržano.'); continue; } O.push((PS ? 'za _i = 0 do ' + (/^\d+$/.test(N) ? N - 1 : N + ' - 1') + ' činiti { ' : 'for (int _i = 0; _i < ' + N + '; _i++) { ') + '_this->' + mf(f) + '[_i] = ' + R0 + mf(f) + '[_i]; }'); } else if (simple(f)) O.push('_this->' + mf(f) + ' = ' + R0 + mf(f) + ';'); else O.push(fnn(KT(f.ty), CP(KT(f.ty))) + '(&_this->' + mf(f) + ', ' + (RP ? '&' : '') + R0 + mf(f) + ');'); } return O; }
    for (const x of il) if (!c.F.some(f => f.n === x.n)) say(x.j, c.SF.some(f => f.n === x.n) ? 'Statički atribut ' + x.n + ' ne može biti u listi inicijalizacije.' : 'Klasa ' + c.n + ' nema atribut ' + x.n + '.'); il.forEach((x, i) => { if (il.findIndex(y => y.n === x.n) < i) say(x.j, 'Atribut ' + x.n + ' dvaput je u listi inicijalizacije.'); });
    const setv = (f, v) => '_this->' + mf(f) + ' = ' + (run && PS && !f.p && /(?:^|\s)cijeli$/iu.test(f.ty.trim()) && !/^\d+$/.test(v) ? 'cijeli(' + v + ')' : v) + ';';
    for (const f of c.F) { const x = il.find(x => x.n === f.n), o = !f.p && !f.dm && KT(f.ty), nz = m.nm;
      if (x && f.dm) { say(x.j, 'Polje ' + f.n + ' u listi inicijalizacije zasad nije podržano.'); continue; }
      if (o && (o.cts.length)) { const L = x ? args(x.o, x.z) : [], q = pick(o, L, x ? x.j : at.get((m.nm || c.h).i)); if (q === 0) { if (o.dtor) ; O.push(setv(f, pcs(T[x.o].e, T[x.z].i))); continue; } if (!q) continue; if (RP && x) argz(x.o, x.z, q.rf); const A = [x ? pcs(T[x.o].e, T[x.z].i).trim() : '', ...more(o, q, L.length)].filter(Boolean); O.push(fnn(o, q) + '(&_this->' + mf(f) + A.map(a => ', ' + a).join('') + ');'); continue; }
      if (x) O.push(setv(f, x.z === x.o + 1 ? zero(f) : pcs(T[x.o].e, T[x.z].i).trim())); else if (f.def !== undefined) O.push(setv(f, dex(c, f.def))); }
    return O; };
  for (const c of C.values()) for (const m of c.cts) m.pro = prol(c, m);
  /* destruktori na kraju bloka, prije return, break i continue */
  if ([...C.values()].some(c => c.dtor)) dtors();
  function dtors() {
    const KL = new Set(T.map((t, j) => (t.s === 'zbkill' ? S(j + 2) : '')).filter(Boolean)), DK = new Map(); for (const d of R.D) { if (d.cls) continue; const t = ty(d.ty), c = C.get(t.n), j = at.get(d.i); if (!c || !c.dtor || KL.has(d.name) || d.ptr || d.ref || t.p || t.a || j === undefined || hdr(j) && !d.prm) continue; if (d.prm && refd(d)) continue; let dm = 0, k = j + 1; while (S(k) === '[') { dm++; k = clo(T, k) + 1; } if (dm > 1 || dm && d.prm) continue; if (/^(static|stati[čc]k[iao])$/i.test(S(at.get(d.ts))) || /^(static|stati[čc]k[iao])$/i.test(S(at.get(d.ts) - 1))) continue; DK.set(j, { d, c, N: dm ? arrN.get(d) || code.slice(T[j + 1].e, T[clo(T, j + 1)].i).trim() : null, prm: d.prm }); }
    const say1 = o => (o.N === null || o.N === undefined ? [fnn(o.c, o.c.dtor) + '(&' + (o.x || o.d.name) + ');'] : run && !PS ? ['for (int _i = ' + (/^\d+$/.test(o.N) ? o.N - 1 : o.N + ' - 1') + '; _i >= 0; _i--) { ' + fnn(o.c, o.c.dtor) + '(&' + o.d.name + '[_i]); }'] : [PS ? 'za _i = ' + (/^\d+$/.test(o.N) ? o.N - 1 : o.N + ' - 1') + ' do 0 korakom -1 činiti' : 'for (int _i = ' + (/^\d+$/.test(o.N) ? o.N - 1 : o.N + ' - 1') + '; _i >= 0; _i--)', '{', (run ? '' : '    ') + fnn(o.c, o.c.dtor) + '(&' + o.d.name + '[_i]);', '}']);
    const all = L => [...L].reverse().flatMap(say1), GL = [...DK.values()].filter(o => !o.d.fn), indOf = p => (code.slice(code.lastIndexOf('\n', p - 1) + 1, p).match(/^[ \t]*/) || [''])[0];
    const mainT = PS ? T.findIndex(t => /^po[čc]etak$/i.test(t.s)) : -1, st = []; let mainEnd = false;
    // naredbe s u jednom bloku; vrsta: fn, loop, block
    const open = j => { if (PS && j === mainT) return { k: 'fn', main: true, o: [...GL] }; const b = BD.find(b => !b.il && b.a === T[j].i); if (b) return { k: 'fn', w: b, o: b.m.dt ? b.c.mo.filter(f => KT(f.ty).dtor).map(f => ({ c: KT(f.ty), N: null, x: '_this->' + mf(f) })) : [] };
      if (!st.length) { if (S(j - 1) !== ')' && S(j - 1) !== 'const') return { k: 'x', o: [] }; let q = j - 1, d = 0; while (q >= 0) { if (S(q) === ')') d++; else if (S(q) === '(' && !--d) break; q--; } const main = !PS && S(q - 1) === 'main'; return { k: 'fn', main, f: S(q - 1), o: main ? [...GL] : [] }; }
      const p = S(j - 1); if (/^(do|činiti|ciniti|čini|cini)$/i.test(p)) return { k: 'loop', o: [] }; if (p === ')') { let q = j - 1, d = 0; while (q >= 0) { if (S(q) === ')') d++; else if (S(q) === '(' && !--d) break; q--; } return { k: /^(for|while)$/.test(S(q - 1)) ? 'loop' : S(q - 1) === 'switch' ? 'sw' : 'block', o: [] }; } return { k: 'block', o: [] }; };
    // parametri funkcije pripadaju bloku tijela
    const PR = new Map(); for (const [j, o] of DK) if (o.prm) { let q = j, d = 0; while (T[q]) { if (S(q) === '(') d++; else if (S(q) === ')') { if (!d) break; d--; } q++; } while (T[q] && S(q) !== '{') q++; PR.set(q, [...(PR.get(q) || []), o]); }
    const put = (p, L) => { if (L.length) E.push([p, p, L]); }, NL2 = '\n\u0002';
    for (let j = 0; j < T.length; j++) {
      const s = S(j); if (inClass0(j) && !BD.some(b => !b.il && T[j].i >= b.a && T[j].i < b.e)) continue; const top = st[st.length - 1];
      if (s === '{' && !/^[=,({[]$/.test(S(j - 1)) && !(S(j - 1) === ']' || id(j - 1) && !/^(else|do|try|ina[čc]e|onda|[čc]initi|[čc]ini|const)$/i.test(S(j - 1)) && S(j - 1) !== ')')) { const b = open(j); b.o.push(...(PR.get(j) || [])); b.a = j; b.last = j; st.push(b); continue; }
      if (s === '{') { j = clo(T, j); continue; }
      if (PS && j === mainT) { const b = open(j); b.a = j; b.last = j; st.push(b); continue; }
      if (s === '}' || PS && /^kraj$/i.test(s) && top && top.main) { const b = st.pop(); if (!b) continue; const L = b.k === 'x' ? [] : all(b.o); if (st.length) st[st.length - 1].last = j; if (!L.length || b.dead) continue;
        const e = T[j - 1].e, ln = code.indexOf('\n', e), cl = ln >= 0 && ln < T[j].i; if (run && !PS) { put(T[j].i, L.join(' ') + ' '); continue; } if (run) { put(cl ? ln : e, L.map(x => NL2 + x).join('') + (cl ? '' : '\n\u0002')); continue; }
        const ind = b.main && PS ? '    ' : indOf(T[b.a].i) + '    '; put(cl ? ln : e, L.map(x => '\n' + ind + x).join('') + (cl ? '' : '\n' + indOf(T[b.a].i))); continue; }
      if (!top) continue;
      if (/^[;]$/.test(s)) { top.last = j; continue; }
      if (DK.has(j) && !DK.get(j).prm && DK.get(j).d.fn) { const o = DK.get(j); let q = j - 1; while (q > 0 && !/^[;{}(]$/.test(S(q))) q--; if (S(q) === '(' && /^for$/.test(S(q - 1))) { say(j, 'Objekt klase s destruktorom u zaglavlju petlje zasad nije podržan.'); continue; } top.o.push(o); }
      if (/^(return|vrati|break|continue|prekini|nastavi)$/i.test(s) && (PS || !own.has(T[j].i))) {
        const ret = /^(return|vrati)$/i.test(s); let z = j; while (T[z] && !/^[;}]$/.test(S(z))) { if ('([{'.includes(S(z))) z = clo(T, z); z++; } if (S(z) !== ';') continue; const lone = !/^[;{}]$/.test(S(j - 1)) && !(S(j - 1) === ':') && !(PS && j - 1 === mainT); if (!lone) top.dead = true; let L = [];
        if (ret) { let k = st.length - 1; for (; k >= 0; k--) { L = [...st[k].o, ...L]; if (st[k].k === 'fn') break; } if (z === j + 2 && id(j + 1)) { const u = own.get(T[j + 1].i); if (u && !u.prm) L = L.filter(o => o.d !== u); } }
        else { let q = j - 1, lp = false; while (q > top.a && !/^[;{}]$/.test(S(q))) { if (/^(for|while|do|switch|za|dok)$/i.test(S(q))) lp = true; q--; } if (lp) continue; for (let k = st.length - 1; k >= 0; k--) { if (st[k].k === 'fn') break; L = [...st[k].o, ...L]; if (st[k].k === 'loop' || st[k].k === 'sw' && s === 'break') break; } }
        const X = all(L); if (!X.length) continue; let pre = [], fin = null;
        if (ret && z > j + 1) { const u = z === j + 2 && id(j + 1) && own.get(T[j + 1].i), sim = z === j + 2 && (!id(j + 1) || /^(true|false|istina|la[žz]|NULL|nullptr)$/i.test(S(j + 1)) || u && u.fn && !u.ref && !cls(dty(u).n) && !u.ptr) || z === j + 3 && S(j + 1) === '-' && /^\d/.test(S(j + 2));
          if (!sim) { const fn = [...st].reverse().find(b => b.k === 'fn'); let rt = ''; if (fn.w) { const m = fn.w.m; rt = PS ? m.ret || (rty(fn.w.c, m).n && !rty(fn.w.c, m).p ? rty(fn.w.c, m).n : '') : m.ret.replace(/^inline\s+/, ''); } else if (PS) { const r = FR.get(fn.f); const hd = T[fn.a] ? (() => { let q = fn.a; while (q > 0 && !/^(funkcija|potprogram)$/i.test(S(q))) q--; let y = q + 1; while (S(y) !== '(') y++; return code.slice(T[q + 1].i, T[y - 1].i).trim(); })() : ''; rt = hd || (r && r.n ? r.n + ' ' + '*'.repeat(r.p) : ''); } else { let q = fn.a; while (q > 0 && S(q) !== fn.f) q--; let y = q; while (y > 0 && !/^[;}]$/.test(S(y - 1)) && !/\n\s*#[^\n]*\n\s*$/.test(code.slice(T[y - 1].e, T[y].i))) y--; rt = code.slice(T[y].i, T[q].i).trim(); }
            rt = rt.replace(/&\s*$/, '').trim(); fin = (rt ? rt + (/\*$/.test(rt) ? '' : ' ') : '') + '_r = '; } }
        const ind = indOf(T[j].i), sp = run ? (PS ? NL2 : ' ') : '\n' + ind + (lone && code.slice(code.lastIndexOf('\n', T[j].i - 1) + 1, T[j].i).trim() ? '    ' : '');
        const w0 = lone ? '{' + (run && !PS ? ' ' : sp + (run ? '' : '')) : '', w1 = lone ? (run && !PS ? ' }' : run ? NL2 + '}' : '\n' + ind + '}') : '';
        if (fin) E.push([T[j].i, T[j + 1].i, w0 + fin], [T[z].e, T[z].e, sp + X.join(sp) + sp + s + ' _r;' + w1]); else E.push([T[j].i, T[j].i, w0 + X.join(sp) + sp], ...(w1 ? [[T[z].e, T[z].e, w1]] : []));
      }
    }
    for (const e of E) if (Array.isArray(e[2])) e[2] = e[2].join('');
  }
  // referenca na objekt: _ref_t (u C-u je to pokazivač)
  if (RP) for (const d of R.D) if (refd(d)) { const j = at.get(d.i); E.push([T[j - 1].i, T[j].e, '*_ref_' + d.name]); }
  if (0) for (const d of R.D) if (d.prm && d.ref && C.has(ty(d.ty).n)) for (const u of d.uses.concat(d.uses.includes(d.i) ? [] : [d.i])) if (!E.some(e => e[0] === u && e[1] > u)) E.push([u, u + d.name.length, '_ref_' + d.name]);
  bad.sort((a, b) => a.i - b.i);
  const LX = PS ? 'pseudo' : 'cpp', mdl = [...C.values()].map(c => ({ n: c.n, kw: c.kw, L: LX, F: [...c.F, ...c.SF].sort((a, b) => a.i - b.i).map(f => ({ n: f.n, acc: f.acc, m: f.st ? sf(f) : mf(f), st: !!f.st, def: f.st ? undefined : f.def })), nocp: !!c.nocp, M: ALL(c).map(m => ({ n: m.n, ct: !!m.ct, cp: !!m.cp, dt: !!m.dt, st: !!m.st, acc: m.acc, cst: m.cst, imp: m.imp, f: fnn(c, m), np: m.P.length, il: (m.il || []).map(x => ({ n: x.n, x: code.slice(T[x.o].e, T[x.z].i).trim() })), defs: m.P.map(p => p.def) })), H: [...c.cts.flatMap(m => [mk(c, m), nw(c, m)]), NA(c), DL(c), DA(c)] }));
  if (glob.length && mainAt >= 0) { const g = run ? glob.map(x => (PS ? '\n\u0002' : ' ') + x).join('') : glob.map(x => '\n    ' + x).join(''); E.push([mainAt, mainAt, g]); }
  // zadane vrijednosti parametara i lista inicijalizacije nisu dio svedenog zapisa
  for (const c of C.values()) for (const m of ALL(c)) { for (const p of m.P) if (p.q !== undefined && p.def !== undefined) E.push([p.q, p.e, '']); if (m.pro && m.pro.length && m.bo !== undefined && !(run && !PS)) { const one = !code.slice(m.bo, m.bz).includes('\n'), i0 = (code.slice(code.lastIndexOf('\n', m.bo - 1) + 1, m.bo).match(/^[ \t]*/) || [''])[0], sp = run ? '\n\u0002' : '\n' + i0 + '    '; E.unshift([m.bo + 1, m.bo + 1, m.pro.map(x => sp + x).join('') + (one ? sp : '')]); if (one && !run) E.push([m.bz - 1, m.bz - 1, '\n' + i0]); } }
  // tijela metoda i razred
  const piece = (a, b) => cut(code.slice(a, b), E.filter(e => e[0] >= a && e[1] <= b && !(e[0] === b && e[1] === b)).map(e => [e[0] - a, e[1] - a, e[2]]));
  const prm = m => m.po === undefined ? m.P.map(p => (RP ? p.ty.replace(/&\s*$/, '*') + '_ref_' : p.ty) + p.n).join(', ') : piece(m.po + 1, m.pz - 1).trim().replace(/^void$/, ''), CH = c => c.n + ' *_this';
  const head = (c, m) => { const p = prm(m), q = '(' + (m.st ? p : CH(c) + (p ? ', ' + p : '')) + ')'; const rt = !PS || m.ct || m.dt ? '' : m.ret || (!run && C.has(rty(c, m).n) && !m.rt.p && !m.rt.a ? m.rt.n : ''); return PS ? 'funkcija ' + (rt ? rt + ' ' : '') + fnn(c, m) + q : (m.ct || m.dt ? 'void' : m.ret.replace(/^inline\s+/, '')) + ' ' + fnn(c, m) + q; };
  const dedent = (s, n) => s.replace(new RegExp('\\n[ ]{1,' + n + '}', 'g'), '\n');
  const fld = f => (PS || !run ? '    ' : '') + f.ty + ' ' + '*'.repeat(f.p) + mf(f) + f.ds + ';';
  const INT = PS ? 'cijeli' : 'int', NEW = PS ? 'novi' : 'new', DEL = PS ? 'obriši' : 'delete', RET = PS ? 'vrati' : 'return', fh = (rt, n, p) => (PS ? 'funkcija ' + (rt ? rt + ' ' : '') : (rt || 'void') + ' ') + n + '(' + p + ')', as1 = f => f.replace(/\* $/, '*');
  // pomoćne funkcije: _create, _new, _delete …
  const vdt = c => { const o = ag.D && ag.D.C0.get(c.n), q = o && o.vdt && o.vroot && C.get(o.vroot.n), m = q && q.M.find(m => m.n === 'virtual_destructor'); return m ? fnn(q, m) + '(' + (q === c ? '' : '(' + q.n + ' *)') + '_p);' : null; };
  const helpers = c => { const O = [], n = c.n, call = (m, v) => fnn(c, m) + '(' + v + m.P.map(x => ', ' + (RP && C.has(ty(x.ty).n) && /&\s*$/.test(x.ty) ? '_ref_' : '') + x.n).join('') + ');';
    for (const m of c.cts) { if (c.mks.has(m)) O.push([PS && run ? fh('', mk(c, m), prm(m)) : fh(n, mk(c, m), prm(m)), '{', '    ' + n + ' _t;', '    ' + call(m, '&_t'), '    ' + RET + ' _t;', '}']); if (c.nws.has(m)) O.push([as1(fh(n + ' *', nw(c, m), prm(m)).replace('* ', '*')), '{', '    ' + n + ' *_p = ' + NEW + ' ' + n + ';', '    ' + call(m, '_p'), '    ' + RET + ' _p;', '}']); }
    if (c.na) O.push([fh(n + ' *', NA(c), INT + ' _n').replace('* ', '*'), '{', '    ' + n + ' *_p = ' + NEW + ' ' + n + '[_n];', ...(c.na0 ? [PS ? '    za _i = 0 do _n - 1 činiti' : '    for (int _i = 0; _i < _n; _i++)', '    {', '        ' + fnn(c, c.na0) + '(&_p[_i]' + more(c, c.na0, 0).map(x => ', ' + x).join('') + ');', '    }'] : []), ...(c.asz ? ['    _p[0].' + AS + ' = _n;'] : []), '    ' + RET + ' _p;', '}']);
    const NN = PS ? '    ako je _p != NULL onda' : '    if (_p != NULL)';
    if (c.dl) O.push([fh('', DL(c), n + ' *_p'), '{', NN, '    {', '        ' + (vdt(c) || fnn(c, c.dtor) + '(_p);'), '        ' + DEL + ' _p;', '    }', '}']);
    if (c.da) O.push([fh('', DA(c), n + ' *_p'), '{', NN, '    {', PS ? '        za _i = _p[0].' + AS + ' - 1 do 0 korakom -1 činiti' : '        for (int _i = _p[0].' + AS + ' - 1; _i >= 0; _i--)', '        {', '            ' + fnn(c, c.dtor) + '(&_p[_i]);', '        }', '        ' + DEL + (PS ? '' : '[]') + ' _p;', '    }', '}']);
    return O; };
  // zadani konstruktor i destruktor koje program nije napisao
  const auto = c => [...c.cts, ...(c.dtor ? [c.dtor] : [])].filter(m => m.imp).map(m => [head(c, m), '{', ...(m.ct ? m.pro : [...c.mo].reverse().filter(f => KT(f.ty).dtor).map(f => fnn(KT(f.ty), KT(f.ty).dtor) + '(&_this->' + mf(f) + ');')).map(x => '    ' + x), '}']);
  const stv = (c, late) => c.SF.filter(f => new RegExp('(?<![' + W + '])' + c.n + '(?![' + W + '])', 'u').test(f.ty) === late).map(f => { const v = f.dt ? pcs(...f.dt) : f.def !== undefined ? dex(c, f.def) : null; return f.ty.replace(/(?<![\p{L}\p{N}_])(?:inline|static)\s+/gu, '') + ' ' + '*'.repeat(f.p) + sf(f) + f.ds + (v === null ? '' : ' = ' + v) + ';'; }), AF = c => (c.asz ? [(PS || !run ? '    ' : '') + INT + ' ' + AS + ';'] : []);
  const one = L => L.map(x => x.trim()).join(' ');
  const X = [], big = [];
  for (const c of C.values()) {
    const ms2 = ALL(c).filter(m => m && m.bo !== undefined).sort((a, b) => a.a - b.a);
    if (run && !PS) {
      // razred ostaje u istim retcima: struktura i najave u prvom retku
      let r = stv(c, false).map(x => x + ' ').join('') + 'struct ' + c.n + ' { ' + [...c.F.map(fld), ...AF(c)].join(' ') + ' }; ' + stv(c, true).map(x => x + ' ').join('') + ms2.map(m => head(c, m).replace(/\s+/g, ' ') + ';').join(' ') + [...auto(c), ...helpers(c)].map(L => ' ' + one(L)).join(''), p = c.a; const bl = (a, b) => code.slice(a, b).replace(/[^\n\u0002]/g, '');
      for (const q of c.parts) { if (q.k !== 'met' || q.m.out) continue; const PL = (q.m.pro || []).join(' '); r += bl(p, q.a) + head(c, q.m).replace(/\n/g, ' ') + (PL ? ' { ' + PL + bl(q.a, q.m.bo) + ' ' + piece(q.m.bo + 1, q.m.bz) : bl(q.a, q.m.bo) + ' ' + piece(q.m.bo, q.m.bz)); p = q.m.bz; }
      big.push([c.a, c.end, r + bl(p, c.end)]);
    } else if (run) {
      let r = stv(c, false).map(x => x + '\n\u0002').join('') + 'struktura ' + c.n + '\n\u0002{\n' + [...c.F.map(fld), ...AF(c)].map(f => '\u0002' + f + '\n').join('') + '\u0002}' + stv(c, true).map(x => '\n\u0002' + x).join('') + [...auto(c), ...helpers(c)].map(L => L.map(l => '\n\u0002' + l).join('')).join(''), p = c.a; const bl = (a, b) => code.slice(a, b).replace(/[^\n\u0002]/g, '');
      for (const q of c.parts) { if (q.k !== 'met' || q.m.out) continue; const g = bl(p, q.a); r += (g || '\n\u0002') + head(c, q.m) + bl(q.a, q.m.bo) + (/\n/.test(code.slice(q.a, q.m.bo)) ? '' : ' ') + piece(q.m.bo, q.m.bz); p = q.m.bz; }
      big.push([c.a, c.end, r + bl(p, c.end)]);
    } else {
      const cm = q => { const k = c.parts.indexOf(q), a = k ? c.parts[k - 1].e : c.b + 1, m = code.slice(a, q.a).match(/(?:^|\n)[ \t]*(\/\/[^\n]*(?:\n[ \t]*\/\/[^\n]*)*)\s*$/); return m ? m[1].replace(/\n[ \t]+/g, '\n') + '\n' : ''; };
      const fs = [...c.F.map(fld), ...AF(c)].join('\n'), S0 = stv(c, false), S1 = stv(c, true), a = S0.map(x => x + '\n').join('') + (S0.length ? '\n' : '') + (PS ? 'struktura ' : 'struct ') + c.n + '\n{\n' + fs + '\n}' + (PS ? '' : ';') + (S1.length ? '\n\n' + S1.join('\n') : '');
      const fn = m => { const q = c.parts.find(x => x.m === m), out = !!m.out; return (q && !out ? cm(q) : '') + head(c, m) + '\n' + (out ? piece(m.bo, m.bz) : dedent(piece(m.bo, m.bz), 4)); };
      const late = ms2.filter(m => m.out && (m.ct || m.dt)).sort((a, b) => b.out.e - a.out.e)[0], H = [...auto(c), ...helpers(c)].map(L => '\n\n' + L.join('\n')).join('');
      big.push([c.a, c.end, a + ms2.filter(m => !m.out).map(m => '\n\n' + fn(m)).join('') + (late ? '' : H)]); if (late && H) big.push([late.out.e, late.out.e, H]);
      if (ms2.some(m => m.out)) c.outs = true;
    }
    for (const m of ms2) if (m.out) { const o = m.out, PL = run && !PS ? (m.pro || []).join(' ') : ''; let g = code.slice(m.pz, m.bo).replace(/\s*\bconst\b/, ''); if (m.il) g = g.replace(/[^\n]/g, ''); big.push([o.a, m.bo + (PL ? 1 : 0), head(c, m) + (PL ? ' { ' + PL : '') + (g || ' ')]); }
    for (const f of c.SF) if (f.out) { const nl = code.slice(f.out.a, f.out.e).replace(/[^\n]/g, ''); let e = f.out.e; if (!run && /^[ \t]*\n/.test(code.slice(e))) e += code.slice(e).match(/^[ \t]*\n/)[0].length; big.push([f.out.a, e, run ? nl : '']); }
  }
  // zamjene unutar razreda već su u komadima
  const inside = e => [...C.values()].some(c => e[0] >= c.a && e[1] <= c.end || c.SF.some(f => f.out && e[0] >= f.out.a && e[1] <= f.out.e)) || BD.some(b => !b.il && b.m.out && (e[0] >= b.m.out.a && e[1] <= b.a || run && !PS && b.m.pro && b.m.pro.length && e[0] >= b.m.out.a && e[1] <= b.a + 1));
  let out = cut(code, [...E.filter(e => !inside(e)), ...big]), map = null;
  if (run && PS) { map = [0]; let k = 0; out = out.split('\n').map(l => { const p = /^\u0002/.test(l); map.push(p ? k : ++k); return p ? l.slice(1) : l; }).join('\n'); }
  bad.sort((a, b) => a.i - b.i); return { code: out, M: mdl, bad, cons, map, dl: sub, C, wr };
}

/* ---------- sastavljanje klase iz strukture i funkcija _Ime_metoda ---------- */
function raise(code, lang, M) {
  const PS = lang === 'pseudo', T = K().toks(code, lang), S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id', at = new Map(T.map((t, j) => [t.i, j])), E = [];
  const LX = PS ? 'pseudo' : lang, C = new Map(M.map(c => [c.n, { ...c, fs: [], fn: [], mk: [], sg: [] }])), SG = new Map(), HP = new Map(), FN = new Map(), MK = new Map(), RF = new Map(), TH = PS ? 'ovaj' : 'this';
  const lineA = p => { let a = code.lastIndexOf('\n', p - 1) + 1; return /^\s*$/.test(code.slice(a, p)) ? a : p; }, com = a => { for (;;) { const m = code.slice(0, a).match(/(?:^|\n)([ \t]*\/\/[^\n]*\n)$/); if (!m) return a; a -= m[1].length; } };
  const split = (a, z) => { const R = []; let d = 0, s = a; for (let j = a; j <= z; j++) { const t = S(j); if (j === z || t === ',' && !d) { if (j > s) R.push([s, j - 1]); s = j + 1; } else if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) d--; } return R; };
  let d = 0, glav = false;
  for (let j = 0; j < T.length; j++) {
    const s = S(j);
    if (!d && (s === 'struct' || /^struktura$/i.test(s)) && C.has(S(j + 1)) && S(j + 2) === '{') { const c = C.get(S(j + 1)), z = clo(T, j + 2), e = S(z + 1) === ';' ? z + 1 : z; c.st = { a: com(lineA(T[j].i)), i: T[j].i, e: T[e].e, body: code.slice(T[j + 2].e, T[z].i) }; j = e; continue; }
    if (!d && id(j) && S(j + 1) === '(' && S(clo(T, j + 1) + 1) === '{') {
      const z = clo(T, j + 1), y = clo(T, z + 1), A = split(j + 2, z); let h = j; while (h > 0 && !/^[;})]$/.test(S(h - 1)) && !/(?:^|\n)\s*#[^\n]*\n\s*$/.test(code.slice(T[h - 1].i, T[h].i)) && !/^\n?[^\n]*\n[\s\S]*$/.test(code.slice(T[h - 1].e, T[h].i))) h--;
      const f = { n: s, j, h, po: j + 1, pz: z, bo: z + 1, bz: y, A, a: com(lineA(T[h].i)), e: T[y].e };
      const c0 = A.length && S(A[0][1]) === '_this' && C.get(S(A[0][0]) === 'const' ? S(A[0][0] + 1) : S(A[0][0])), c1 = !c0 && [...C.values()].find(c => new RegExp('^_' + c.n + '_(?:create|new|delete)(?:_[' + W + ']+)?$', 'u').test(s)), c2 = !c0 && !c1 && [...C.values()].find(c => new RegExp('^_' + c.n + '_(?:private_|protected_)?static_.', 'u').test(s));
      if (c0 && s.startsWith('_' + c0.n + '_')) { let n = s.slice(c0.n.length + 2), acc = 'public'; const q = n.match(/^(private|protected)_(?=.)/); if (q) { acc = q[1]; n = n.slice(q[0].length); } f.c = c0; { const o = (c0.M || []).find(m => m.f === s) || {}; f.m = { n, acc, ct: o.ct || /^constructor(?:_|$)/.test(n) || /^copy(?:_constructor)?$/.test(n) && A.length === 2 && /^_ref_./.test(S(A[1][1])) && (S(A[1][0]) === c0.n || S(A[1][0] + 1) === c0.n), dt: n === 'destructor', cst: o.cst, o }; } if (f.m.ct) c0.ctor = f; c0.fn.push(f); FN.set(s, f); }
      else if (c1) { c1.mk.push(f); f.mk = c1; const q = s.slice(c1.n.length + 2); if (/^create/.test(q)) MK.set(s, c1); else HP.set(s, { c: c1, k: /^new_array$/.test(q) ? 'na' : /^new/.test(q) ? 'nw' : /^delete_array$/.test(q) ? 'da' : 'dl' }); }
      else if (c2) { let n = s.slice(c2.n.length + 2), acc = 'public'; const q = n.match(/^(private|protected)_/); if (q) { acc = q[1]; n = n.slice(q[0].length); } f.c = c2; f.st = true; f.m = { n: n.slice(7), acc, st: true, o: (c2.M || []).find(m => m.f === s) || {} }; c2.fn.push(f); }
      const rf = []; A.forEach(([p, q], x) => { if (/^_ref_./.test(S(q)) && C.has(S(S(p) === 'const' || S(p) === 'konstanta' ? p + 1 : p)) && /^[*&]$/.test(S(q - 1))) { rf.push(x); (f.ref = f.ref || new Map()).set(S(q), S(q - 1)); } }); if (rf.length) RF.set(s, rf);
      (T.fs = T.fs || []).push(f); j = y; continue;
    }
    // globalna varijabla _Tocka_private_static_broj je statički atribut
    if (PS && /^(po[čc]etak|kraj)$/i.test(s)) glav = /^p/i.test(s);
    if (!d && !glav && id(j)) { const m = s.match(/^_(.+?)_(?:(private|protected)_)?static_(.+)$/u), c = m && C.get([...C.keys()].filter(n => s.startsWith('_' + n + '_')).sort((a, b) => b.length - a.length)[0]); if (c) { const q = s.slice(c.n.length + 2).match(/^(?:(private|protected)_)?static_(.+)$/u); if (q && S(j + 1) !== '(') { let h = j, z = j; while (h > 0 && !/^[;})]$/.test(S(h - 1)) && !/(?:^|\n)\s*#[^\n]*\n\s*$/.test(code.slice(T[h - 1].i, T[h].i)) && !code.slice(T[h - 1].e, T[h].i).includes('\n')) h--; while (T[z] && S(z) !== ';') { if ('([{'.includes(S(z))) z = clo(T, z); z++; } let g = j; while (g < z && S(g) !== '=') g++; const x = { c, s, n: q[2], acc: q[1] || 'public', h, j, g, z, ds: code.slice(T[j].e, T[g].i).trim(), a: com(lineA(T[h].i)), e: T[z].e }; c.sg.push(x); SG.set(s, x); j = z; continue; } } }
    if (s === '{') d++; else if (s === '}') d--;
  }
  const SF = new Map(); for (const f of T.fs || []) if (f.st) SF.set(f.n, f);
  const fns = T.fs || [], own = i => fns.find(f => i >= f.h && i <= f.bz), R = K().scan(code, lang, true), loc = (f, n) => R.D.some(x => x.fn === f.n && x.name === n);
  const un = n => n.replace(/^_(?:private|protected)_(?=.)/, ''), mem = new Set(); for (const c of C.values()) if (c.st) for (const m of c.st.body.matchAll(/(?<![\p{L}\p{N}_])_(?:private|protected)_[\p{L}\p{N}_]+/gu)) mem.add(m[0]);
  const RT = [], stmtL = [], gone = [], stmt = (a, z) => { let p = T[a].i, q = T[z].e; const l = code.lastIndexOf('\n', p - 1) + 1; const r = code.slice(q).match(/^[ \t]*(?=\n|$)/); if (/^[ \t]*$/.test(code.slice(l, p)) && r) { p = Math.max(0, l - 1); q += r[0].length; } gone.push([p, q]); E.push([p, q, '']); };
  const decl = new Map(), dels = (g, v) => { const o = decl.get(g[0]) || { g, names: g[2], out: new Set() }; o.out.add(v); decl.set(g[0], o); };
  // lista inicijalizacije i početne vrijednosti: naredbe s početka konstruktora
  const DEAD = new Set(), dead = (a, z) => { for (let q = a; q <= z; q++) DEAD.add(q); };
  for (const f of fns) if (f.m && f.m.ct && f.c.st) { const il = (f.m.o.il || []).map(x => x.n), done = new Set(); f.il = []; f.auto = 0; let k = f.bo + 1;
    const fd = n => (f.c.F || []).find(x => x.n === n && !x.st), un0 = n => n.replace(/^_(?:private|protected)_(?=.)/, '');
    while (k < f.bz) { let z = k; while (z < f.bz && S(z) !== ';') { if ('([{'.includes(S(z))) z = clo(T, z); z++; } let n = null, a, b, obj = false;
      if (S(k) === '_this' && S(k + 1) === '->' && S(k + 3) === '=') { n = un0(S(k + 2)); a = k + 4; b = z - 1; }
      else if (FN.has(S(k)) && FN.get(S(k)).m.ct && FN.get(S(k)).c === f.c && k === f.bo + 1 && S(k + 1) === '(' && S(k + 2) === '_this') { const c = clo(T, k + 1); f.il.push({ n: f.c.n, a: k + 4, b: c - 1 }); dead(k, k + 3); f.auto = z; break; }
      else if (/_(?:constructor(?:_|$)|copy(?:_constructor)?$)/.test(S(k)) && S(k + 1) === '(' && S(k + 2) === '&' && S(k + 3) === '_this' && S(k + 4) === '->') { const c = clo(T, k + 1); n = un0(S(k + 5)); a = k + 7; b = c - 1; obj = true; if (/_copy(?:_constructor)?$/.test(S(k)) && S(a) === '&') a++; }
      if (!n || done.has(n)) break; const df = fd(n);
      if (il.includes(n)) { f.il.push({ n, a, b }); if (obj) dead(k, k + 6); else dead(k, k + 3); }
      else if (df && df.def !== undefined && !obj && code.slice(T[a].i, T[b].e).replace(/\s+/g, '') === xl(df.def, f.c.L || lang, LX).replace(/\s+/g, '')) dead(k, z); else if (obj) { const g = FN.get(S(k)), D = (g && g.m.o.defs) || [], A = b < a ? [] : split(a, b + 1).map(([p, q]) => code.slice(T[p].i, T[q].e).replace(/\s+/g, '')); if (A.length === D.length && A.every((x, i) => D[i] !== undefined && xl(D[i], g.c.L || lang, LX).replace(/\s+/g, '') === x)) dead(k, z); else { f.il.push({ n, a, b }); dead(k, k + 6); } } else break;
      done.add(n); f.auto = z; k = z + 1; }
    if (f.auto) { let q = T[f.auto].e; if (f.auto + 1 === f.bz) q = T[f.bz].i; f.cut = [T[f.bo].e, q, f.auto + 1 === f.bz ? '\n' : '']; } f.gone = f.m.o.imp && (f.auto || f.bo) + 1 === f.bz; }
  for (const f of fns) if (f.m && f.m.dt && f.m.o.imp) f.gone = true;
  // int _r = izraz; destruktori; return _r;  → return izraz;
  for (let i = 0; i < T.length; i++) if (/^(?:_string_)?_r$/.test(S(i)) && S(i + 1) === '=' && !DEAD.has(i)) { let z = i; while (T[z] && S(z) !== ';') z++; let q = z; while (T[q] && !(/^(return|vrati)$/i.test(S(q)) && S(q + 1) === S(i))) { if (S(q) === '}') { q = -1; break; } q++; } if (q < 0 || !T[q]) continue; let h = i; while (h > 0 && !/^[;{}]$/.test(S(h - 1))) h--; RT.push([T[h].i, T[i + 2].i, S(q) + ' ']); let y = q; while (S(y) !== ';') y++; dead(h, i + 1); dead(q, y); stmtL.push([q, y]); }
  for (const x of RT) E.push(x);
  // Tocka a, b; prije mjesta i (u istom bloku ili izvan funkcija)
  const findDecl = (c, v, i, f) => { let z = 0; for (let j = i - 1; j >= 0; j--) { const t = S(j); if (t === '}') z++; else if (t === '{') { z--; if (z < 0) { if (f && j === f.bo) break; return null; } } else if (!z && t === c && id(j + 1) && !/^(\.|->|const|konstanta)$/.test(S(j - 1))) { const N = []; let q = j + 1; while (id(q)) { N.push(S(q)); q++; if (S(q) === ',') q++; else break; } if (S(q) === ';' && N.includes(v)) { let u = 0; for (let y = q + 1; y < i; y++) if (S(y) === v) u++; return u ? null : [j, q, N, false]; } } }
    for (let j = 0, dd = 0; j < T.length; j++) { const t = S(j); if (t === '{') dd++; else if (t === '}') dd--; else if (!dd && t === c && S(j + 1) === v && S(j + 2) === ';' && !(f && PS && j > f.h)) return [j, j + 2, [v], true]; } return null; };
  for (const [a, z] of stmtL) stmt(a, z);
  // deklaracija koju je prevoditelj premjestio na vrh funkcije
  const range = i => { const f = own(i); if (f) return [f.bo + 1, f.bz]; if (!PS) return null; const a = T.findIndex(t => /^po[čc]etak$/i.test(t.s)); return a < 0 ? null : [a + 1, T.length]; };
  const anyDecl = (c, v, i) => { const g = range(i); if (!g) return null; for (let j = g[0]; j < g[1]; j++) if (S(j) === c && id(j + 1) && !/^(\.|->|const|konstanta|\()$/.test(S(j - 1))) { const N = []; let q = j + 1; while (id(q)) { N.push(S(q)); q++; if (S(q) === ',') q++; else break; } if (S(q) === ';' && N.includes(v)) return [j, q, N, false]; } return null; };
  const anyArr = (c, v, i) => { const g = range(i); if (!g) return null; for (let j = g[0]; j < g[1]; j++) if (S(j) === c && S(j + 1) === v && S(j + 2) === '[') { const q = clo(T, j + 2); if (S(q + 1) === ';') return [j, q + 1]; } return null; };
  for (let i = 0; i < T.length; i++) if (/^(?:_string_)?_r$/.test(S(i)) && !DEAD.has(i) && /^[,;]$/.test(S(i + 1)) && !/^(return|vrati)$/i.test(S(i - 1)) && !/^[;{}]$/.test(S(i - 1))) { let h = i; while (h > 0 && !/^[;{}]$/.test(S(h - 1))) h--; if (S(i + 1) === ';' && S(i - 1) !== ',') { stmt(h, i + 1); dead(h, i + 1); } else E.push(S(i - 1) === ',' ? [T[i - 1].i, T[i].e, ''] : [T[i].i, T[i + 1].e, '']); }
  for (let i = 0; i < T.length; i++) {
    const t = T[i], s = t.s; if (t.k !== 'id' || DEAD.has(i)) continue; const f = own(i), pv = S(i - 1); if (f && (f.mk || i < f.bo && !(f.ref && f.ref.has(s)))) continue;
    if (/^(\.|->)$/.test(pv)) { if (mem.has(s)) E.push([t.i, t.e, un(s)]); continue; }
    if (HP.has(s) && S(i + 1) === '(') { const h = HP.get(s), z = clo(T, i + 1), nn = PS ? 'novi ' : 'new ', dd = PS ? 'obriši' : 'delete'; if (h.k === 'nw') E.push([t.i, t.e, nn + h.c.n]); else if (h.k === 'na') E.push([t.i, T[i + 1].e, nn + h.c.n + '['], [T[z].i, T[z].e, ']']); else E.push([t.i, T[i + 1].e, dd + (h.k === 'da' ? '[] ' : ' ')], [T[z].i, T[z].e, '']); if (h.k !== 'nw') continue; }
    if (SG.has(s)) { const x = SG.get(s); if (i !== x.j) E.push([t.i, t.e, f && f.c === x.c && !loc(f, x.n) ? x.n : x.c.n + '::' + x.n]); continue; }
    if (SF.has(s) && S(i + 1) === '(') { const g = SF.get(s); E.push([t.i, t.e, f && f.c === g.c && !loc(f, g.m.n) ? g.m.n : g.c.n + '::' + g.m.n]); }
    if (RF.has(s) && S(i + 1) === '(') { const z = clo(T, i + 1), A = split(i + 2, z); for (const x of RF.get(s)) { const a = A[x]; if (!a) continue; if (S(a[0]) === '&') E.push([T[a[0]].i, T[a[0] + 1].i, '']); else if (a[0] === a[1] && f && f.ref && f.ref.has(S(a[0]))) E.push([T[a[0]].i, T[a[0]].e, S(a[0]).slice(5)]); else if (a[0] === a[1] && R.D.some(q => q.name === S(a[0]) && q.ptr && (!q.fn || !f || q.fn === f.n))) E.push([T[a[0]].i, T[a[0]].i, '*']); else if (S(a[0]) === '_this' && a[0] === a[1]) E.push([T[a[0]].i, T[a[0]].i, '*']); else if (id(a[0]) && S(a[0] + 1) === '(' && clo(T, a[0] + 1) === a[1] && !MK.has(S(a[0]))) E.push([T[a[0]].i, T[a[0]].i, '*']); } }
    if (FN.has(s) && S(i + 1) === '(') {
      const g = FN.get(s), z = clo(T, i + 1), A = split(i + 2, z), a0 = A[0]; if (!a0) continue; const more = A.length > 1, amp = S(a0[0]) === '&', b = amp ? a0[0] + 1 : a0[0], rest = more ? T[A[1][0]].i : T[z].i;
      if (g.m.dt && !more && /^[;{}]?$/.test(pv)) { if (amp && S(b + 1) === '[' && S(b + 2) === '_i') { let q = i; while (q > 0 && !/^(for|za)$/i.test(S(q))) q--; stmt(q, S(z + 2) === '}' ? z + 2 : z + 1); } else stmt(i, z + 1); i = z + 1; continue; }
      if (g.m.ct) {
        const v = S(b), one = b === a0[1];
        if (amp && one) { const q = findDecl(g.c.n, v, i, f) || anyDecl(g.c.n, v, i); if (q) { if (q[3]) { const args = code.slice(rest, T[z].i); if (more) E.push([T[q[0] + 1].e, T[q[0] + 1].e, '(' + args + ')']); stmt(i, z + 1); i = z; continue; } dels(q, v); E.push([t.i, rest, g.c.n + ' ' + v + (more ? '(' : '')]); if (!more) E.push([T[z].i, T[z].e, '']); if (more) { i = A[1][0] - 1; } continue; } }
        if (amp && S(b + 1) === '[' && S(b + 2) === '_i') { let q = i; while (q > 0 && !/^(for|za)$/i.test(S(q))) q--; const y = S(z + 2) === '}' ? z + 2 : z + 1, w = anyArr(g.c.n, v, i); if (w && w[1] + 1 < q) { const t = code.slice(T[w[0]].i, T[w[1]].e); stmt(w[0], w[1]); E.push([T[q].i, T[y].e, t]); } else stmt(q, y); i = z + 1; continue; }
        E.push([t.i, T[b].i, amp ? '' : '*'], [T[a0[1]].e, rest, ' = ' + g.c.n + '(']); continue;
      }
      const nm = g.m.n, one = b === a0[1], nx = more ? '(' : '(';
      if (!amp && one && S(b) === '_this' && f && f.c === g.c) { E.push([t.i, rest, (loc(f, nm) ? TH + '->' : '') + nm + nx]); if (more) i = A[1][0] - 1; else i = z; continue; }
      const rf = one && f && f.ref && f.ref.has(S(b)); if (rf) { E.push([t.i, rest, S(b).slice(5) + '.' + nm + nx]); i = (more ? A[1][0] : z) - 1; continue; }
      let bin = false; for (let q = b, dd = 0; q <= a0[1]; q++) { if ('([{'.includes(S(q))) dd++; else if (')]}'.includes(S(q))) dd--; else if (!dd && T[q].k !== 'id' && !/^(\.|->)$/.test(S(q))) bin = bin || /^[-+*\/%<>=!&|?:]+$/.test(S(q)); }
      E.push([t.i, T[b].i, bin ? '(' : ''], [T[a0[1]].e, rest, (bin ? ')' : '') + (amp ? '.' : '->') + nm + nx]); continue;
    }
    if (MK.has(s)) { if (/_create_copy$/.test(s) && S(i + 1) === '(') { const z = clo(T, i + 1); E.push([t.i, T[i + 1].e, ''], [T[z].i, T[z].e, '']); continue; } E.push([t.i, t.e, MK.get(s).n]); continue; }
    if (s === '_this') { const n = S(i + 1) === '->' ? un(S(i + 2)) : ''; if (f && f.c && n && !loc(f, n)) E.push([t.i, T[i + 2].i, '']); else E.push([t.i, t.e, TH]); continue; }
    if (f && f.ref && f.ref.has(s) && !E.some(e => e[0] === t.i && e[1] === t.e)) { const k = f.ref.get(s), n = s.slice(5);
      if (i < f.bo) { E.push([T[i - 1].i, t.e, '&' + n]); continue; } if (k === '&') { E.push([t.i, t.e, n]); continue; }
      if (S(i + 1) === '->') E.push([t.i, T[i + 2].i, n + '.']); else if (pv === '*' && S(i - 2) === '(' && S(i + 1) === ')') E.push([T[i - 2].i, T[i + 1].e, n]); else if (pv === '*') E.push([T[i - 1].i, t.e, n]); else E.push([t.i, t.e, '&' + n]); }
  }
  // Tocka c; c = a.zbroj(b);  →  Tocka c = a.zbroj(b);
  for (let i = 1; i < T.length; i++) if (id(i) && S(i + 1) === '=' && /^[;}{]$/.test(S(i - 1)) && !/^(\.|->)$/.test(S(i - 1))) { const f = own(i); if (!f && !PS || f && f.mk) continue; const x = R.D.find(q => q.name === S(i) && q.uses.includes(T[i].i)), c = x && (PS || x.fn) && C.get(String(x.ty).trim()); if (!c || !c.ctor && !c.fn.some(f => f.m.dt) || x.ptr || x.i === T[i].i) continue; const q = findDecl(c.n, S(i), i, f); if (q && !q[3]) { dels(q, S(i)); E.push([T[i].i, T[i].i, c.n + ' ']); } }
  for (const { g, names, out } of decl.values()) { const L = names.filter(n => !out.has(n)); if (L.length) E.push([T[g[0] + 1].i, T[g[1]].i, L.join(', ')]); else stmt(g[0], g[1]); }
  const piece = (a, b) => cut(code.slice(a, b), E.filter(e => e[0] >= a && e[1] <= b).map(e => [e[0] - a, e[1] - a, e[2]])), ind = s => s.replace(/\n(?=[^\n])/g, '\n    ');
  const prm = (f, nd) => { const A = f.st ? f.A : f.A.slice(1), D = f.m.o.defs || []; return A.map(([a, b], x) => piece(T[a].i, T[b].e) + (D[x] !== undefined && !nd ? ' = ' + xl(D[x], f.c.L || lang, LX) : '')).join(', '); }, G = (w, m) => (PS ? w : '');
  const PA = { private: ['privatni', 'privatna'], public: ['javni', 'javna'], protected: ['zaštićeni', 'zaštićena'] };
  const at0 = i => i, big = [], SK = [], GONE = [];
  for (const c of C.values()) {
    if (!c.st) continue; const items = []; SK.length = 0;
    for (const l of c.st.body.split('\n')) { const x = l.trim(); if (!x || /(?<![\p{L}\p{N}_])_array_size\s*;/u.test(x)) continue; { const b = x.match(/^([\p{L}\p{N}_]+)\s+_public_\1\s*;$/u); if (b && C.has(b[1])) { c.bs = b[1]; continue; } } if (/^\/\//.test(x)) { items.push({ k: 'r', s: x }); continue; } const m = x.match(/(?<![\p{L}\p{N}_])_(private|protected)_/u); const y = x.replace(/(?<![\p{L}\p{N}_])_(?:private|protected)_(?=[\p{L}\p{N}_])/gu, ''); items.push({ k: 'f', acc: m ? m[1] : 'public', s: y.replace(/([\p{L}_][\p{L}\p{N}_]*)(?=\s*[;,])/gu, (w, n) => { const f = (c.F || []).find(f => f.n === n && !f.st && f.def !== undefined); return f ? n + ' = ' + xl(f.def, c.L || lang, LX) : w; }), n: (y.match(/([\p{L}_][\p{L}\p{N}_]*)(?=\s*(?:\[[^\]]*\]\s*)*[;,=])/u) || [])[1] }); }
    // statički atributi: na svoje mjesto među atributima, a u C++-u i definicija iza klase
    const defs = []; for (const x of c.sg) { const t0 = code.slice(T[x.h].i, T[x.j].i), v = x.g < x.z ? piece(T[x.g + 1].i, T[x.z - 1].e) : null, cs = !PS && /(?<![\p{L}\p{N}_])const(?![\p{L}\p{N}_])/u.test(t0) && v !== null && !x.ds && !/\b(?:double|float|string)\b/.test(t0), it = { k: 'f', st: true, acc: x.acc, n: x.n, s: (PS ? '' : 'static ') + t0 + x.n + x.ds + ((PS || cs) && v !== null ? ' = ' + v : '') + ';' };
      if (!PS && !cs) defs.push(t0 + c.n + '::' + x.n + x.ds + (v === null ? '' : ' = ' + v) + ';');
      const O = (c.F || []).map(f => f.n), k = O.indexOf(x.n); let at = -1; if (k >= 0) items.forEach((y, i) => { if (y.n && O.indexOf(y.n) >= 0 && O.indexOf(y.n) < k) at = i; }); else items.forEach((y, i) => { if (y.acc === x.acc) at = i; }); items.splice(at < 0 && k < 0 ? items.length : at + 1, 0, it); }
    // metoda koja nije uz razred ostaje izvan njega
    for (const x of c.sg) if (x.a > c.st.e) { let e = x.e; while (/\s/.test(code[e] || '')) e++; SK.push([x.a, e]); } let end = c.st.e; const blank = (a, b) => [...SK, ...GONE].reduce((g, [x, y]) => (x >= a && y <= b ? g.slice(0, x - a) + ' '.repeat(y - x) + g.slice(y - a) : g), code.slice(a, b)); const inn = [], out = [], all = [...c.fn, ...c.mk].sort((a, b) => a.a - b.a); let ok = true;
    const far = []; for (const f of all) { const gap = SK.reduce((g, [a, b]) => (a >= end && b <= f.a ? g.slice(0, a - end) + ' '.repeat(b - a) + g.slice(b - end) : g), code.slice(end, f.a)); if (ok && /\S/.test(gap) && !/\S/.test(blank(end, f.a).replace(/(?:struct|struktura)\s+([\p{L}\p{N}_]+)\s*\{[^{}]*\}\s*;?/gu, (w, n) => (new RegExp('(?<![\\p{L}\\p{N}_])' + n + '(?![\\p{L}\\p{N}_])', 'u').test(code.slice(T[f.h].i, f.e)) ? w : '')))) ok = null; if (ok && /\S/.test(gap) && !/[{}()]/.test(gap.replace(/\{[^{};]*\}/g, '')) && !(gap.match(/[\p{L}_][\p{L}\p{N}_]*(?=\s*(?:\[[^\]]*\]\s*)*[;,=])/gu) || []).some(n => new RegExp('(?<![\\p{L}\\p{N}_])' + n + '(?![\\p{L}\\p{N}_])', 'u').test(code.slice(T[f.h].i, f.e)))) { ok = null; } if (ok === null) { const j = all.slice(0, all.indexOf(f) + 1); if (/^\s*$/.test(blank(j.length > 1 && far.length ? j[j.length - 2].e : f.a, f.a))) { far.push(f); GONE.push([f.a, f.e]); if (!f.mk) inn.push(f); continue; } ok = false; } if (ok && /^\s*$/.test(gap)) { end = f.e; if (!f.mk) inn.push(f); } else if (ok && all.some(g => g.mk && g.a === f.a)) end = f.e; else { ok = false; if (!f.mk) out.push(f); } }
    const sig = (f, q, nb) => { const p = prm(f, !!q), r = f.m.ct || f.m.dt ? '' : code.slice(T[f.h].i, T[f.j].i).trim(), L = !nb && f.il && f.il.length ? ' : ' + f.il.map(x => x.n + '(' + (x.b >= x.a ? piece(T[x.a].i, T[x.b].e) : '') + ')').join(', ') : '', xn = f.m.ct || f.m.dt; if (PS) { const rt = r.replace(/^(?:funkcija|potprogram)\s*/i, ''); return (xn ? '' : 'funkcija ' + (rt ? rt + ' ' : '')) + q + (f.m.ct ? 'konstruktor' : f.m.dt ? 'destruktor' : f.m.n) + '(' + p + ')' + L; } return (xn ? '' : (f.st && !q ? 'static ' : '') + r + ' ') + q + (f.m.ct ? c.n : f.m.dt ? '~' + c.n : f.m.n) + '(' + p + ')' + (f.m.cst ? ' const' : '') + L; };
    for (const f of [...inn, ...out].sort((a, b) => a.a - b.a)) { if (f.gone) continue; const o = out.includes(f), cm = o ? '' : code.slice(f.a, T[f.h].i).trim(), pre = PS ? PA[f.m.acc][f.m.ct || f.m.dt ? 0 : 1] + ' ' + (f.st ? 'statička ' : '') + (f.m.cst ? 'konstantna ' : '') : '', body = f => { const [a, b] = [T[f.bo].i, T[f.bz].e]; if (!f.cut) return piece(a, b); const x = piece(f.cut[1], b); return code.slice(a, a + 1) + (f.cut[2] || (/^\s*\n/.test(x) ? '' : '\n')) + x; }; items.push({ k: 'm', acc: f.m.acc, s: (cm ? cm + '\n' : '') + pre + sig(f, '', o) + (o ? ';' : '\n' + body(f)) }); }
    let r = '', acc = null, pr = null; const lab = !PS && !(c.kw === 'struct' && items.every(x => !x.acc || x.acc === 'public'));
    for (const x of items) { if (lab && x.acc && x.acc !== acc) { r += (acc ? '\n' : '') + x.acc + ':\n'; acc = x.acc; } else if (pr && (x.k === 'm' || pr.k === 'm')) r += '\n'; r += '    ' + (x.k === 'f' && PS ? PA[x.acc][0] + ' ' + (x.st ? 'statički ' : '') : '') + ind(x.s) + '\n'; pr = x; }
    big.push([T[at.get(c.st.i)].i, end, (PS ? 'klasa ' : (c.kw === 'struct' ? 'struct ' : 'class ')) + c.n + (c.bs ? (PS ? ' nasljeđuje ' : ' : public ') + c.bs : '') + '\n{\n' + r + '}' + (PS ? '' : ';') + (defs.length ? '\n\n' + defs.join('\n') : '')]); c.end = end;
    for (const x of c.sg) if (x.e <= at0(c.st.i) || x.a >= end) { let e = x.e; while (/\s/.test(code[e] || '')) e++; big.push([x.a, e, '']); }
    for (const f of out) if (f.gone) { let e = f.e; while (/\s/.test(code[e] || '')) e++; big.push([f.a, e, '']); } else big.push([T[f.h].i, f.cut ? f.cut[1] : T[f.bo].i, sig(f, c.n + '::') + code.slice(T[f.pz].e, T[f.bo].i) + (f.cut ? '{' + f.cut[2] : '')]);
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
  // ono čega u C-u nema ostaje u komentaru: zadane vrijednosti, lista inicijalizacije
  for (const c of M) { for (const f of c.M) { if (!(f.defs || []).some(d => d !== undefined) && !(f.il || []).length && !f.imp) continue; const mm = mask(code), h = mm.search(new RegExp(NI + f.f + '\\([^;{}]*?\\)\\s*\\{', 'u')); if (h < 0) continue; const o = mm.indexOf('(', h); let z = o, d = 0; const cm = []; for (; z < mm.length; z++) { const q = mm[z]; if (q === '(') d++; else if (q === ')' && !--d) break; else if (q === ',' && d === 1) cm.push(z); } const at = [...cm, z], E = []; (f.defs || []).forEach((x, i) => { if (x !== undefined) E.push([at[i + (f.st ? 0 : 1)], ' /* = ' + xl(x, c.L, 'c') + ' */']); }); if (f.imp) E.push([z + 1, f.ct ? ' /* zadani konstruktor */' : ' /* zadani destruktor */']); if ((f.il || []).length) E.push([z + 1, ' /* : ' + f.il.map(x => x.n + '(' + xl(x.x, c.L, 'c').replace(/\*\//g, '* /') + ')').join(', ') + ' */']); for (const [p, t] of E.sort((a, b) => b[0] - a[0])) code = code.slice(0, p) + t + code.slice(p); }
    if ((c.F || []).some(f => f.def !== undefined)) code = code.replace(new RegExp('typedef struct _' + c.n + '\\s*\\{[^{}]*\\}', 'u'), b => { for (const f of c.F) if (f.def !== undefined) b = b.replace(new RegExp('(\\n[^\\n;]*(?<![\\p{L}\\p{N}_])(?:_(?:private|protected)_)?(?:_?string_)?' + f.n + '(?:\\[[^\\]]*\\])*;)', 'u'), (w, x) => x + ' /* = ' + xl(f.def, c.L, 'c') + ' */'); return b; }); }
  code = code.replace(/^char \* _/gm, 'char *_');
  const m = mask(code), pro = new Map();
  for (const c of M) { const H = [...m.matchAll(new RegExp('(?:^|\\n)([\\p{L}_*][^\\n;{}=]*?(?<![\\p{L}\\p{N}_])(_' + c.n + '_[\\p{L}\\p{N}_]+)\\([^;{}]*?\\))\\s*\\{', 'gu'))]; const L = H.filter(h => { const u = m.search(new RegExp('(?<![\\p{L}\\p{N}_])' + h[2] + '\\s*\\(', 'u')); return u < h.index; }).map(h => h[1].replace(/\s+/g, ' ') + ';'); if (L.length) pro.set(c, L); }
  for (const [c, L] of [...pro].reverse()) { const x = code.match(new RegExp('typedef struct _' + c.n + '\\s*\\{[^{}]*\\}\\s*' + c.n + ';')); if (x) { const e = x.index + x[0].length; code = code.slice(0, e) + '\n\n' + L.join('\n') + code.slice(e); } }
  return code;
}
function fromC(code) {
  const ST = (n, g) => new RegExp('(?<![\\p{L}\\p{N}_])(_' + n + '_(?:private_|protected_)?)string_', 'u' + (g || ''));
  const M = []; code = code.replace(/\b_(private|protected)_string_/g, '_string__$1_');
  const m = mask(code); for (const x of m.matchAll(/\btypedef\s+struct\s+_([\p{L}\p{N}_]+)\s*\{[^{}]*\}\s*\1\s*;/gu)) { const n = x[1], F = [...m.matchAll(new RegExp('(?<![\\p{L}\\p{N}_])(_' + n + '_([\\p{L}\\p{N}_]+))\\s*\\(\\s*(const\\s+)?(?:struct\\s+_)?' + n + '\\s*\\*\\s*_this(?![\\p{L}\\p{N}_])', 'gu'))]; M.push({ n, kw: 'class', dt0: 0, real: !!F.length || /\b_(private|protected)_/.test(x[0]), M: F.map(f => ({ f: f[1].replace(ST(n), '$1'), n: f[2].replace(/^((?:private_|protected_)?)string_/, '$1'), cst: !!f[3], dt: f[2] === 'destructor' })) });
    // komentari koje dodaje prijevod u C: /* = 5 */, /* : x(a) */
    const o = M[M.length - 1], SM = [...m.matchAll(new RegExp('(?<![\\p{L}\\p{N}_])(_' + n + '_(?:private_|protected_)?(?:string_)?static_[\\p{L}\\p{N}_]+)\\s*\\([^;{}]*?\\)\\s*\\{', 'gu'))]; for (const f of SM) o.M.push({ f: f[1].replace(ST(n), '$1'), n: '', st: true }); if (SM.length || new RegExp('(?<![\\p{L}\\p{N}_])_' + n + '_(?:private_|protected_)?(?:string_)?static_', 'u').test(m)) o.real = true; o.L = 'c';
    o.F = [...code.slice(x.index, x.index + x[0].length).matchAll(/([\p{L}_][\p{L}\p{N}_]*)\s*(?:\[[^\]]*\]\s*)*;[ \t]*\/\*\s*=\s*([\s\S]*?)\s*\*\//gu)].map(f => ({ n: f[1].replace(/^_(?:private|protected)_/, '').replace(/^_string__(?:private|protected)_/, '').replace(/^_string_/, ''), def: f[2] }));
    for (const f of new Map([...F, ...SM].map(f => [f[1], f])).values()) { const h = m.search(new RegExp('(?<![\\p{L}\\p{N}_])' + f[1] + '\\s*\\([^;{}]*?\\)\\s*\\{', 'u')); if (h < 0) continue; const a = m.indexOf('(', h), P = [a]; let z = a, d = 0; for (; z < m.length; z++) { if (m[z] === '(') d++; else if (m[z] === ')' && !--d) break; else if (m[z] === ',' && d === 1) P.push(z); } P.push(z); const st = SM.includes(f), fn = f[1].replace(ST(n), '$1'), q = o.M.find(y => y.f === fn); if (!q) continue; q.defs = P.slice(0, -1).map((p, i) => (code.slice(p, P[i + 1]).match(/\/\*\s*=\s*([\s\S]*?)\s*\*\//) || [])[1]).slice(st ? 0 : 1); const t = code.slice(z, code.indexOf('{', z)), l = t.match(/\/\*\s*:\s*([\s\S]*?)\s*\*\//); if (/zadani (?:kon|de)struktor/.test(t)) q.imp = true; if (l) { q.il = []; const lm = mask(l[1]); let d = 0, w = 0; for (let i = 0; i < lm.length; i++) { if ('([{'.includes(lm[i])) { if (!d++) q.il.push({ n: lm.slice(w, i).trim() }); } else if (')]}'.includes(lm[i])) d--; else if (lm[i] === ',' && !d) w = i + 1; } } } }
  code = code.replace(/[ \t]*\/\*\s*(?:=|:)[^\n]*?\*\/|[ \t]*\/\* zadani (?:kon|de)struktor \*\//g, '');
  for (const c of M) { code = code.replace(new RegExp('(\\btypedef\\s+struct)\\s+_' + c.n + '(?![\\p{L}\\p{N}_])', 'u'), '$1').replace(new RegExp('\\bconst\\s+(' + c.n + '\\s*\\*\\s*_this\\b)', 'g'), '$1').replace(new RegExp('\\bstruct\\s+_' + c.n + '(?![\\p{L}\\p{N}_])', 'gu'), c.n); const k = mask(code), E = [...k.matchAll(new RegExp('\\n[ \\t]*[\\p{L}_][^\\n;{}=()]*(?<![\\p{L}\\p{N}_])_' + c.n + '_[\\p{L}\\p{N}_]+\\([^;{}]*?\\)\\s*;', 'gu'))].filter(x => !/^\s*(?:return|else)\b/.test(x[0]) && !/^\n[ \t]+\S/.test(x[0])); for (const x of E.reverse()) code = code.slice(0, x.index) + code.slice(x.index + x[0].length); }
  // Ucenik a = {0}; _Ucenik_constructor(&a, …)  → Ucenik a;
  for (const c of M) { const c0 = code; code = code.replace(new RegExp('((?<![\\p{L}\\p{N}_])' + c.n + '\\s+([\\p{L}_][\\p{L}\\p{N}_]*))\\s*=\\s*\\{\\s*0?\\s*\\}(?=\\s*;\\s*_' + c.n + '_constructor\\w*\\(&\\2(?![\\p{L}\\p{N}_]))', 'gu'), '$1'); if (code === c0) continue; const b = (mask(code).match(new RegExp('typedef struct\\s*(?:_' + c.n + ')?\\s*\\{([^{}]*)\\}\\s*' + c.n + '\\s*;', 'u')) || [])[1] || '', V = [...b.matchAll(/(?<![\p{L}\p{N}_])_vector_[\p{L}\p{N}_]+\s+([\p{L}_][\p{L}\p{N}_]*)\s*;/gu)].map(x => x[1]); if (V.length) code = code.replace(new RegExp('(\\n[^\\n;{}]*(?<![\\p{L}\\p{N}_])_' + c.n + '_constructor[\\p{L}\\p{N}_]*\\([^;{}]*\\)[^;{}]*\\{)', 'gu'), (w, x) => x + V.map(v => '\n    _this->' + v + '.a = NULL;\n    _this->' + v + '.n = 0;\n    _this->' + v + '.kap = 0;').join('')); }
  for (const c of M) code = code.replace(ST(c.n, 'g'), '_string_$1');
  return { code: code.replace(/\n{3,}/g, '\n\n'), M };
}

/* ---------- izvođenje ---------- */
// program s klasama → struktura i funkcije u istim retcima; nazivi u koracima, tablici i porukama vraćaju se
function run(code, lang) {
  self.ZKlase.oop = false; lang = L0(lang); if (!/^(cpp|pseudo)$/.test(lang) || !has(code, lang)) return null;
  let o; if (lang === 'pseudo') code = K().semi(code);
  try { o = lower(code, lang, true); } catch (e) { return null; } if (!o) return null;
  self.ZKlase.oop = !!o.D && (o.info.refs.size > 0 || o.D.FO.length > 0 || [...o.D.C0.values()].some(c => c.base || c.isV || c.M.some(m => m.op)) || rkl(code, [...o.D.P.C.keys()], true));
  const PS = lang === 'pseudo', F = new Map(), HID = new Set(), SV = new Map(), src = code.split('\n'), dst = o.code.split('\n'), seen = new Map(); if (o.map) o.map.forEach((l, k) => { if (k && !seen.has(l)) seen.set(l, k); });
  for (const c of o.M) { for (const m of c.M) F.set(m.f, c.n + '::' + (m.ct ? (PS ? 'konstruktor' : c.n) + (m.cp ? ' (kopija)' : '') : m.dt ? (PS ? 'destruktor' : '~' + c.n) : m.on || (/^operator_/.test(m.n) && self.ZOop && self.ZOop.opOf(m.n) ? 'operator' + self.ZOop.opOf(m.n).op : m.n))); for (const h of c.H) HID.add(h); for (const f of c.F) if (f.st) SV.set(f.m, [f.n, c.n]); } const VH = new Set(o.M.flatMap(c => c.M.filter(m => /^virtual_/.test(m.n)).map(m => m.f))), VL = new Set(); if (VH.size) { const sl = dst.findIndex(l => /(?<![\p{L}\p{N}_])[\p{L}\p{N}_]+__virtual_[\p{L}\p{N}_]+\([^;]*\)\s*(?:\{|$)/u.test(l)); if (sl >= 0) { if (PS) { let d = 0, on = false; for (let k = sl; k < dst.length; k++) { if (/__virtual_[\p{L}\p{N}_]+\(/u.test(dst[k]) && !d && /^\s*funkcija/.test(dst[k])) on = true; if (on) VL.add(k + 1); for (const c of dst[k]) { if (c === '{') d++; else if (c === '}' && !--d) on = false; } } } else VL.add(sl + 1); } } let lastV = '';
  for (const f of o.D ? o.D.FO : []) if (!F.has(f.nn)) F.set(f.nn, 'operator' + f.op); for (const c of o.D ? o.D.C0.values() : []) for (const m of c.fr || []) if (m.stat && F.size) for (const [k, v] of F) if (v === c.n + '::' + m.n || m.op && new RegExp('^' + c.n + '::operator_').test(v) && self.ZOop.opOf(v.slice(c.n.length + 2)) && self.ZOop.opOf(v.slice(c.n.length + 2)).op === m.op && (/^(<<|>>)$/.test(m.op) || true)) F.set(k, m.op ? 'operator' + m.op : m.n);
  const HL = new Set(PS ? [] : [...o.C.values()].map(c => line(code, c.a)));
  const lab = f => { const m = String(f || '').match(/^(.*?)( #\d+)?$/); return (F.get(m[1]) || m[1]) + (m[2] || ''); }, TH = PS ? 'ovaj' : 'this', ln = l => (o.map ? o.map[l] || l : l);
  const nm = s => String(s).replace(/(?<![\p{L}\p{N}_])_this(?![\p{L}\p{N}_])/gu, TH).replace(/(?<![\p{L}\p{N}_])_ref_(?=[\p{L}\p{N}_])/gu, '');
  // broj elemenata za delete[] i pomoćni pokazivač ne prikazuju se
  const arr = v => (v.includes('_array_size') ? v.replace(/,? ?"?_array_size"?: (?:\?|-?\d+)/g, '') : v).replace(/ &_[pt](?:\[\d+\])?$/, '');
  const step = s => {
    if (VL.size) { if (VL.has(s.l)) { if (s.r) lastV = s.r[s.r.length - 1][1]; return null; } if (s.r) { s.r = s.r.map(x => (VH.has(x[1]) ? (lastV ? [x[0], lastV, ...x.slice(2)] : null) : x)).filter(x => x && !VL.has(x[0])); if (!s.r.length) delete s.r; } if (s.v) s.v = s.v.filter(x => !VH.has(String(x[2] || '').replace(/ #\d+$/, ''))); }
    if (HL.has(s.l) && !s.r) return null; if (s.r) { s.r = s.r.filter(x => !HL.has(x[0])); if (!s.r.length) { delete s.r; if (HL.has(s.l)) return null; } }
    if (s.r) { s.r = s.r.filter(x => !HID.has(x[1])).map(x => [x[0], lab(x[1]), ...x.slice(2).map((v, i) => (i && typeof v === 'string' ? arr(v) : v))]); if (!s.r.length) delete s.r; }
    if (o.map) { if (s.l) { const n = ln(s.l); if (seen.get(n) !== s.l && !s.r) return null; s.l = n; } if (s.r) s.r = s.r.map(x => [ln(x[0]), ...x.slice(1)]); }
    if (s.v) s.v = s.v.filter(x => !HID.has(String(x[2] || '').replace(/ #\d+$/, '')) && !/^\*?(?:_ref_)?(?:_i|_r|_n0|_o|_temp\d+)$/.test(x[0])).map(x => { const y = [...x], sv = SV.get(String(y[0]).replace(/^\*/, '')); if (sv && !y[2]) { y[0] = y[0].replace(/[^*]+$/, () => sv[0]); y[2] = sv[1]; if (typeof y[1] === 'string') y[1] = arr(y[1]); return y; } if (typeof y[1] === 'string') y[1] = arr(y[1]); const rf = /^\*?_ref_/.test(y[0]); y[0] = rf ? y[0].replace(/^\*?_ref_/, '') : nm(y[0]); if (typeof y[1] === 'string' && y[3]) y[1] = nm(y[1]); y[2] = lab(y[2]); return y; });
    return s;
  };
  const RF = new Map([...F].map(([k, v]) => [v, k]));
  const edit = e => { for (const [k, [n, c]] of SV) if (e.f === c && e.n.replace(/^\*/, '') === n) return { ...e, n: e.n.replace(/[^*]+$/, () => k), f: '' }; const m = String(e.f || '').match(/^(.*?)( #\d+)?$/), f = RF.get(m[1]); let n = e.n.replace(new RegExp('^(\\*?)' + TH + '$'), '$1_this'); return { ...e, n, f: f ? f + (m[2] || '') : e.f }; };
  const names = new RegExp('(?<![\\p{L}\\p{N}_])(' + [...F.keys(), ...HID, ...SV.keys()].sort((a, b) => b.length - a.length).join('|') + '|_this->)' , 'gu');
  const txt = s => (typeof s === 'string' ? nm(s.replace(names, w => (w === '_this->' ? '' : HID.has(w) ? w.replace(/__(?:novi|newa?|dela?)(?:_\d+)?$/, '') : SV.has(w) ? SV.get(w)[1] + '::' + SV.get(w)[0] : F.get(w)))) : s), msg = s => (typeof s === 'string' && /^\d+:\d+ /.test(s) ? (m => { const p = pos({ l: +m[1], c: +m[2] - 1, msg: m[3] }); return p.l + ':' + (p.c + 1) + ' ' + p.msg; })(/^(\d+):(\d+) ([\s\S]*)$/.exec(s)) : typeof s === 'string' ? txt(o.map ? s.replace(/^(\d+)(?=:\d)|(?<=\b[Rr]edak )\d+/g, n => ln(+n)) : s) : s);
  // mjesto greške u izvornom retku
  const pos = e => {
    if (HL.has(e.l)) { const b = dst[e.l - 1] || '', c = [...o.C.values()].find(c => line(code, c.a) === e.l), w = (b.slice(e.c).match(/^[\p{L}_][\p{L}\p{N}_]*/u) || [''])[0]; if (c && w) { const k = code.slice(c.a, c.end).search(new RegExp('(?<![\\p{L}\\p{N}_])' + w + '(?![\\p{L}\\p{N}_])', 'u')); if (k >= 0) { const i = c.a + k, x = i - (code.lastIndexOf('\n', i - 1) + 1); return { ...e, l: line(code, i), c: x, c2: x + w.length, msg: txt(e.msg) }; } } }
    const l = ln(e.l), a = src[l - 1] || '', b = dst[e.l - 1] || ''; let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++; let q = 0; while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
    const mp = (c, en) => (c <= p ? c : b.length - c <= q ? a.length - (b.length - c) : en ? a.length - q : Math.min(p, Math.max(0, a.length - 1))); let c = mp(e.c), c2 = e.c2 === undefined ? undefined : Math.max(c + 1, mp(e.c2, true)); if (a !== b && c === p && !/\S/.test(a.slice(c, c2))) { c = (a.match(/^\s*/) || [''])[0].length; c2 = a.length; } return { ...e, l, c, ...(c2 === undefined ? {} : { c2 }), msg: txt(e.msg) }; };
  const err = o.bad.map(x => { const l = line(code, x.i), c = x.i - (code.lastIndexOf('\n', x.i - 1) + 1); return { l, c, c2: c + Math.max(1, x.e - x.i), msg: x.msg }; });
  const wn = [...(o.warn || []), ...(o.wr || [])].map(x => { const l = line(code, x.i), c = x.i - (code.lastIndexOf('\n', x.i - 1) + 1); return { l, c, c2: c + Math.max(1, x.e - x.i), msg: x.msg, w: true }; });
  return { wn, code: o.code, step, edit, msg: s => { const t = msg(s), w = typeof t === 'string' && /već oslobođena/.test(t) && wn.find(x => /oslobađa memoriju/.test(x.msg)); return w ? t + '. ' + w.msg : t; }, lab, pos, err, F, HID, SV, HL, M: o.M };
}

/* ---------- prijevod ---------- */
// samostalni blok { … } u kojem se objekt uništava: prevoditelj bi ga u pseudokodu izostavio
const BLK = /(?<=^|\n)[ \t]*(?:if \(98765 == 98765\)|ako(?: je)? 98765 ==? 98765 onda)[ \t]*\n(?=[ \t]*\{)/g;
const marks = (code, l, M) => { const D = M.filter(c => c.M.some(m => m.dt)); if (!D.length) return code; const T = K().toks(code, l), S = j => (T[j] ? T[j].s : ''), E = []; let d = 0; for (let j = 0; j < T.length; j++) { const s = S(j); if (s === '{') { if ((d || l === 'pseudo') && j && (/^[;{}]$/.test(S(j - 1)) || /^po[čc]etak$/i.test(S(j - 1)))) { const z = clo(T, j); let q = j, dd = 0; for (; q < z; q++) { if (S(q) === '{') dd++; else if (S(q) === '}') dd--; if (dd === 1 && D.some(c => S(q) === c.n) && T[q + 1] && T[q + 1].k === 'id') break; } if (q < z) { const a = code.lastIndexOf('\n', T[j].i) + 1, ind = code.slice(a, T[j].i); E.push([T[j].i, T[j].i, (l === 'pseudo' ? 'ako je 98765 == 98765 onda' : 'if (98765 == 98765)') + '\n' + (/^\s*$/.test(ind) ? ind : '')]); } } d++; } else if (s === '}') d--; } return cut(code, E); };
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
    if (a === 'c') { const O = self.ZOop, u = O && O.cUp(code, K().toks), c = fromC(u ? u.code : code); if (!/^(cpp|pseudo)$/.test(b)) { if (c.M.some(m => m.M.length)) throw new Error('prijevod klase u ' + (NM[b] || b) + ' zasad nije podržan'); return tr(code, F, G, ...r); } M0 = c.M; if (!u) { out = tr(marks(c.code, a, c.M), F, G, ...r).replace(BLK, ''); out = raise(out, b, c.M); } else {
      const RF = new Set([...u.MT.refs].flatMap(n => [n, '_string_' + n, ...c.M.flatMap(k => k.M.filter(m => m.n === n).map(m => m.f))])), q = O.pre(marks(c.code, a, c.M), a, RF, new Set(c.M.map(x => x.n)), K().toks, true); if (self.ZDyn) self.ZDyn.force = true; try { out = tr(q.code, F, G, ...r).replace(BLK, ''); } finally { if (self.ZDyn) self.ZDyn.force = false; }
      out = O.up(raise(O.unpro(O.post(out, b, RF, q.rets, a, K().toks, q.cst), c.M), b, c.M), b, u.MT, { ...K(), parse, tkey }); } }
    else {
      if (a === 'pseudo') code = K().semi(String(code));
      const o = lower(code, a, false, b); if (!o) return tr(code, F, G, ...r);
      if (o.bad.length) throw new Error('redak ' + line(code, o.bad[0].i) + ': ' + o.bad[0].msg.replace(/\.$/, ''));
      if (!/^(c|cpp|pseudo)$/.test(b)) throw new Error('prijevod klase u ' + (NM[b] || b) + ' zasad nije podržan');
      const O = self.ZOop, RF = O ? new Set([...o.M.flatMap(c => c.M.filter(m => o.info.refs.has(c.n + '.' + m.n)).map(m => m.f)), ...[...o.info.refs].filter(n => !n.includes('.'))]) : null, q = O && O.pre(marks(o.code, a, o.M), a, RF, new Set(o.M.map(c => c.n)), K().toks, !!o.D);
      M0 = o.M; if (self.ZDyn) self.ZDyn.force = !!o.D; try { out = tr(O ? q.code : marks(o.code, a, o.M), F, G, ...r).replace(BLK, ''); } finally { if (self.ZDyn) self.ZDyn.force = false; } if (O) out = O.post(out, b, RF, q.rets, a, K().toks, q.cst); out = b === 'c' ? toC(out, o.M) : raise(O ? O.unpro(out, o.M) : out, b, o.M); if (O && o.D) out = b === 'c' ? O.vtC(O.noteC(out, o, K().toks), o.D, K().toks) : O.up(out, b, O.meta(o), { ...K(), parse, tkey });
    }
    if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(out), code); return out;
  };
  return Object.assign(f, tr0);
}
self.ZKlase = { rkl, tkey, has, parse, lower, raise, run, toC, fromC, forget: () => MEM.clear() };
if (self.ZTranslate) self.ZTranslate.translate = wrap(self.ZTranslate.translate);
})();
