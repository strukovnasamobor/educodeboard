// EduCodeBoard: klase, strukture i nabrajanja unutar klase, enum, dynamic_cast, statički objekti klase u funkciji,
// objekt u zaglavlju petlje i objekti bez imena u uvjetima. Sve se svodi na oblike koje ostali slojevi već poznaju.
(function () {
'use strict';
const KL = self.ZKlase, VK = self.ZVek; if (!KL || !VK) return;
const { mask, args, endOf, startOf } = VK, L0 = l => (l === 'ps' ? 'pseudo' : l), ID = '(?<![\\p{L}\\p{N}_])', IE = '(?![\\p{L}\\p{N}_])', NM = '[\\p{L}_][\\p{L}\\p{N}_]*', esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), lineOf = (c, i) => c.slice(0, i).split('\n').length;
const R = (s, f) => new RegExp(s, f || 'gu'), W = n => ID + esc(n) + IE, isW = c => !!c && /[\p{L}\p{N}_]/u.test(c);
class UErr extends Error { constructor(msg, i, e) { super(msg); this.i = i; this.e = e; } }
/* ---------- tekst s izvornim retkom svakog znaka ---------- */
const src = t => { const a = new Int32Array(t.length); let l = 1; for (let i = 0; i < t.length; i++) { a[i] = l; if (t[i] === '\n') l++; } return { t, a, m: mask(t) }; };
// E: [od, do, tekst, redak]; redak 0 = skriven, bez njega redak znaka na mjestu „od”; tekst može biti { t, a }
const ed = (S, E) => { if (!E.length) return S; E = E.map((e, k) => [...e.slice(0, 4), ...Array(4 - Math.min(4, e.length)), k]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[4] - b[4]); const T = [], A = []; let p = 0; const put = (t, a) => { T.push(t); for (let i = 0; i < t.length; i++) A.push(typeof a === 'number' ? a : a[i]); }; for (const [a, b, s, l] of E) { if (a < p) continue; put(S.t.slice(p, a), S.a.subarray(p, a)); if (typeof s === 'object') put(s.t, s.a); else put(s, l === undefined ? S.a[Math.min(a, S.a.length - 1)] || 1 : l); p = b; } put(S.t.slice(p), S.a.subarray(p)); const t = T.join(''); return { t, a: Int32Array.from(A), m: mask(t) }; };
const mapOf = S => { const M = [0]; let i = 0; for (const y of S.t.split('\n')) { const k = y.search(/\S/); M.push(k >= 0 ? S.a[i + k] : i < S.a.length ? S.a[i] : S.a[S.a.length - 1] || 1); i += y.length + 1; } return M; };
const bol = (t, i) => t.lastIndexOf('\n', i - 1) + 1, indAt = (t, i) => t.slice(bol(t, i)).match(/^[ \t]*/)[0], reind = (s, a, b) => s.split('\n').map(y => (y.startsWith(a) ? y.slice(a.length) : y.trimStart())).map(y => (y.trim() ? b + y : '')).join('\n');
const encl = (m, i) => { let d = 0; for (let k = i - 1; k >= 0; k--) { if (m[k] === '}') d++; else if (m[k] === '{') { if (!d) return k; d--; } } return -1; };
// kraj naredbe koja počinje na i
const stEnd = (m, i, PS) => { while (/\s/.test(m[i])) i++; if (m[i] === '{') return endOf(m, i) + 1; const w = m.slice(i).match(/^[\p{L}_]+/u), k = w && w[0]; if (!PS && /^(if|for|while|switch)$/.test(k)) { let q = m.indexOf('(', i); q = stEnd(m, endOf(m, q) + 1, PS); const e = k === 'if' && m.slice(q).match(/^\s*else(?!\w)/); return e ? stEnd(m, q + e[0].length, PS) : q; } if (PS && /^(ako|dok|za|inače|inace)$/iu.test(k)) { const h = m.slice(i).search(/[;{]|\n/); let q = stEnd(m, i + h, PS); const e = /^ako$/i.test(k) && m.slice(q).match(/^\s*(?:inače|inace)(?![\p{L}])/iu); return e ? stEnd(m, q + e[0].length, PS) : q; } while (i < m.length && m[i] !== ';' && m[i] !== '}') i = '([{'.includes(m[i]) ? endOf(m, i) + 1 : i + 1; return m[i] === ';' ? i + 1 : i; };
const ACC = { javna: 'public', javno: 'public', javni: 'public', privatna: 'private', privatno: 'private', privatni: 'private', zaštićena: 'protected', zaštićeno: 'protected', zasticena: 'protected', zasticeno: 'protected' }, AF = { public: 'javna', private: 'privatna', protected: 'zaštićena' }, AN = { public: 'javno', private: 'privatno', protected: 'zaštićeno' };
/* ---------- klase i nabrajanja u tekstu ---------- */
function scan(S, l) {
  const PS = l === 'pseudo', m = S.m, C = [], E = [];
  const acc = (o, i) => { let a = /class/.test(o.kw) ? 'private' : 'public'; for (const x of m.slice(o.o + 1, i).matchAll(/\b(public|private|protected)\s*:(?!:)/g)) if (encl(m, o.o + 1 + x.index) === o.o) a = x[1]; return a; };
  if (l !== 'c') for (const x of m.matchAll(PS ? R('(?:' + ID + '(javna|privatna|zaštićena|zasticena)\\s+)?(?:' + ID + 'predložak\\s*<([^<>]*)>\\s*)?' + ID + '(klasa|struktura)\\s+(' + NM + ')([^;{}()]*)\\{', 'giu') : R('(?:()' + ID + 'template\\s*<([^<>]*)>\\s*)?' + ID + '(class|struct)\\s+(' + NM + ')([^;{}()]*)\\{'))) { if (!PS && /\benum\s*$/.test(m.slice(0, x.index)) || PS && /nabrajanje\s*$/iu.test(m.slice(0, x.index))) continue; const o = x.index + x[0].length - 1, z = endOf(m, o); let e = z + 1; const q = m.slice(e).match(/^\s*;/); if (q) e += q[0].length; C.push({ n: x[4], kw: x[3].toLowerCase(), s: x.index, o, z, e, tpl: x[2], inh: x[5] || '', acc: ACC[String(x[1] || '').toLowerCase()], ni: x.index + x[0].lastIndexOf(x[4], x[0].length - 1 - (x[5] || '').length) }); }
  for (const x of m.matchAll(PS ? R('(?:' + ID + '(javno|privatno|zaštićeno|zasticeno|javna|privatna)\\s+)?' + ID + 'nabrajanje\\s+(klasa\\s+)?(' + NM + ')?()\\s*\\{([^{}]*)\\}[ \\t]*;?()', 'giu') : R('()(?:typedef\\s+)?' + ID + 'enum' + IE + '\\s*(class\\s+|struct\\s+)?(' + NM + ')?\\s*(:[^{};]*)?\\{([^{}]*)\\}\\s*([^;{}]*);'))) { const td = /^typedef/.test(x[0]), n = td && x[6].trim() || x[3] || ''; if (!td && x[6].trim()) throw new UErr('Deklaraciju varijable odvoji od nabrajanja (enum): najprije enum ' + (n || 'Ime') + ' {…}; pa ' + (n || 'Ime') + ' ' + x[6].trim() + ';', x.index, x.index + x[0].length); E.push({ n, tag: x[3], kw: 'enum', cl: !!x[2], s: x.index, o: x.index + x[0].indexOf('{'), z: x.index + x[0].indexOf('}'), e: x.index + x[0].length, acc: ACC[String(x[1] || '').toLowerCase()], body: S.t.slice(x.index + x[0].indexOf('{') + 1, x.index + x[0].indexOf('}')), ut: x[4] || '' }); }
  const up = q => { const o = encl(m, q.s); return C.find(c => c.o === o && c !== q); };
  for (const q of [...C, ...E]) { q.out = up(q); if (q.out && !q.acc) q.acc = PS ? (q.out.kw === 'klasa' ? 'private' : 'public') : acc(q.out, q.s); }
  return { C, E };
}
const tnames = t => (t === undefined ? '' : '<' + t.split(',').map(x => { const y = x.replace(/=.*$/, '').match(R('(' + NM + ')', 'gu')); return y[y.length - 1]; }).join(', ') + '>');
// područja u kojima se ime iz klase O koristi bez „O::”
const areas = (S, C, o) => { const m = S.m, A = [[o.o, o.z]]; for (const x of m.matchAll(R(W(o.n) + '\\s*(?:<[^<>;(){}]*>)?\\s*::\\s*~?[^;{}()=]*\\([^;{}]*\\)[^;{}]*\\{'))) A.push([x.index, endOf(m, x.index + x[0].length - 1)]); const D = new Set([o.n]); for (let g = 0; g < C.length; g++) for (const c of C) if (!D.has(c.n) && [...D].some(n => R(W(n), 'u').test(c.inh))) { D.add(c.n); A.push([c.s, c.z]); } return A; };

/* ---------- 1. ugniježđene klase i nabrajanja → ispred klase ---------- */
function hoist(S, l, H) {
  const PS = l === 'pseudo';
  for (let g = 0; g < 60; g++) {
    const { C, E } = scan(S, l), q = [...E, ...C].find(x => x.out && !C.some(c => c.out === x) && !E.some(c => c.out === x)); if (!q) return S; const o = q.out, t = S.t, m = S.m;
    if (!q.n) { H.push({ O: o.n, N: '', H: '', acc: q.acc, k: 'enum', K: q.body.split(',').map(x => x.split('=')[0].trim()).filter(Boolean) }); } let h = q.n && o.n + '_' + q.n; while (h && R(W(h), 'u').test(m)) h += '_';
    const ta = tnames(o.tpl), rec = { O: o.n, N: q.n, H: h, acc: q.acc, k: q.kw, tpl: o.tpl }, ed1 = []; if (q.kw === 'enum') { rec.K = q.cl ? [] : q.body.split(',').map(x => x.split('=')[0].trim()).filter(Boolean); } if (q.n) H.push(rec);
    if (q.n) { const A = areas(S, C, o); for (const x of m.matchAll(R('(?:' + W(o.n) + '\\s*(<[^<>;(){}]*>)?\\s*::\\s*)?' + W(q.n)))) { const i = x.index, qual = x[0] !== q.n, k = i + x[0].length - q.n.length; if (qual && q.acc !== 'public' && !A.some(a => i >= a[0] && i <= a[1]) && !R('^\\s*(?:<[^<>;]*>)?[\\s*&]+' + W(o.n) + '\\s*(?:<[^<>;]*>)?\\s*::', 'u').test(m.slice(i + x[0].length)) && !/\bfriend\b|prijateljsk/.test(m.slice(o.o, o.z))) throw new UErr(o.n + '::' + q.n + (PS ? (q.acc === 'private' ? ' je privatni' : ' je zaštićeni') + ' tip klase ' : ' je ' + q.acc + ' tip klase ') + o.n + ': dostupan je samo u metodama te klase.', i, i + x[0].length); if (!qual && (/(?:\.|->|::)\s*$/.test(m.slice(0, i)) || !A.some(a => i >= a[0] && i <= a[1]))) continue; const ct = k === q.ni || k > q.o && k < q.z && /^\s*\(/.test(m.slice(i + x[0].length)) && /(?:[;{}:~]|explicit|inline|konstruktor|destruktor)\s*$/.test(m.slice(0, i)); ed1.push([qual && /typename\s*$/.test(m.slice(0, i)) ? m.slice(0, i).search(/typename\s*$/) : i, i + x[0].length, h + (ct || q.kw === 'enum' ? '' : x[1] || ta)]); } }
    for (const k of q.kw === 'enum' && !q.cl ? rec.K || H[H.length - 1].K : []) for (const x of m.matchAll(R(W(o.n) + '\\s*::\\s*' + W(k)))) ed1.push([x.index, x.index + x[0].length, k]);
    S = ed(S, ed1); const Q2 = scan(S, l), q2 = [...Q2.E, ...Q2.C].find(x => x.out && x.kw === q.kw && x.n === (h || q.n) && (q.n || x.body === q.body)); if (!q2) throw new UErr('Klasa ' + q.n + ' unutar klase ' + o.n + ' ne može se pročitati.', q.s, q.o);
    // izreži cijele retke
    let a = bol(S.t, q2.s), b = q2.e; if (/\S/.test(S.t.slice(a, q2.s))) a = q2.s; else { while (b < S.t.length && /[ \t]/.test(S.t[b])) b++; if (S.t[b] === '\n') b++; if (/^[ \t]*\n/.test(S.t.slice(b)) && (/^\s*$/.test(S.t.slice(bol(S.t, a - 1), a)) || /[{:]\s*$/.test(S.t.slice(0, a)))) b += S.t.slice(b).match(/^[ \t]*\n/)[0].length; }
    const o2 = q2.out, oa = bol(S.t, o2.s), i0 = indAt(S.t, q2.s), i1 = indAt(S.t, o2.s); let blk = ed({ t: S.t.slice(q2.s, q2.e), a: S.a.slice(q2.s, q2.e), m: S.m.slice(q2.s, q2.e) }, PS ? [...S.m.slice(q2.s, q2.e).matchAll(/^(?:javn[ao]|privatn[ao]|za[šs]ti[ćc]en[ao])\s+/giu)].map(x => [0, x[0].length, '']) : []);
    { const E2 = []; let p = 0; for (const y of blk.t.split('\n')) { if (p) { const w = y.match(/^[ \t]*/)[0]; E2.push([p, p + w.length, y.trim() ? i1 + (w.startsWith(i0) ? w.slice(i0.length) : '') : '']); } p += y.length + 1; } blk = ed(blk, E2); }
    const L1 = blk.a[0], pre = i1 + (q2.kw !== 'enum' && o2.tpl !== undefined && q2.tpl === undefined ? (PS ? 'predložak <' + S.t.slice(o2.s).match(/<([^<>]*)>/)[1] + '>\n' : 'template <' + S.t.slice(o2.s).match(/<([^<>]*)>/)[1] + '>\n') : '');
    S = ed(S, [[oa, oa, pre, L1], [oa, oa, blk], [oa, oa, '\n\n', L1], [a, b, '']]);
    // prazan odjeljak (public: bez članova) ostaje; ništa ne smeta
    const cp = !PS && scan(S, l).C.find(c => c.n === o.n); if (cp) { const E3 = []; for (const x of S.m.slice(cp.o, cp.z).matchAll(/\b(?:public|private|protected)\s*:(?=\s*(?:(?:public|private|protected)\s*:|$))/g)) if (encl(S.m, cp.o + x.index) === cp.o) { let e = cp.o + x.index + x[0].length; e += S.t.slice(e).match(/^\s*/)[0].length; E3.push([cp.o + x.index, e, '']); } S = ed(S, E3); }
  }
  return S;
}
// natrag u klasu
function nest(code, l, H) {
  const PS = l === 'pseudo';
  for (const r of [...H].reverse()) {
    let S = src(code), Z = scan(S, l); const o = Z.C.find(c => c.n === r.O), q = (r.k === 'enum' ? Z.E : Z.C).find(c => (r.H ? c.n === r.H : !c.n && c.body.split(',')[0].split('=')[0].trim() === r.K[0]) && !c.out); if (!o || !q) { continue; }
    const E = [], A = areas(S, Z.C, o), m = S.m; A.push([q.s, q.e]); if (r.H && r.k !== 'enum') A.push(...areas(S, Z.C, q).slice(1).map(a => [a[0] + r.H.length, a[1]]));
    if (r.H) for (const x of m.matchAll(R(W(r.H) + '(<[^<>;(){}]*>)?'))) { const i = x.index; const inn = /::\s*~?$/.test(m.slice(0, i)) || A.some(a => i >= a[0] && i <= a[1]), hd = !inn && new RegExp('^[^;{}()]*' + ID + esc(r.O) + IE + '(?:<[^<>]*>)?\\s*::\\s*~?' + NM + '\\s*\\(', 'u').test(m.slice(i + x[0].length)); E.push([i, i + x[0].length, inn ? r.N : (hd && x[1] && !PS ? 'typename ' : '') + r.O + (x[1] || '') + '::' + r.N]); }
    if (r.k === 'enum') for (const k of r.K || []) for (const x of m.matchAll(R(W(k)))) if (!A.some(a => x.index >= a[0] && x.index <= a[1]) && !/(?:::|\.|->)\s*$/.test(m.slice(0, x.index))) E.push([x.index, x.index + k.length, r.O + '::' + k]);
    code = ed(S, E).t; S = src(code); Z = scan(S, l); const o2 = Z.C.find(c => c.n === r.O), q2 = (r.k === 'enum' ? Z.E : Z.C).find(c => c.n === r.N && !c.out && (c.n || c.body.split(',')[0].split('=')[0].trim() === r.K[0])); if (!o2 || !q2) continue;
    let b = q2.e; while (code[b] === '\n') b++; const i1 = indAt(code, o2.s); let t = code.slice(q2.s, q2.e); if (r.tpl !== undefined || o2.tpl !== undefined && r.k !== 'enum') t = t.replace(PS ? /^predložak\s*<[^<>]*>\s*/iu : /^template\s*<[^<>]*>\s*/, ''); t = t.replace(/;?$/, PS && r.k !== 'enum' ? '' : ';'); if (PS) t = (r.k === 'enum' ? AN : AF)[r.acc] + ' ' + t; t = reind(t, indAt(code, q2.s), i1 + '    ');
    let p = o2.o + 1; while (code[p] === ' ') p++; if (code[p] === '\n') p++; let ins; if (PS) ins = t + (r.k === 'enum' && /^\s*\S[^\n(]*;?\n/.test(code.slice(p)) ? '\n' : '\n\n'); else { const lb = code.slice(p).match(/^([ \t]*)(public|private|protected)\s*:[ \t]*\n/), df = /class/.test(o2.kw) ? 'private' : 'public'; if (lb && lb[2] === r.acc) { p += lb[0].length; ins = t + '\n\n'; } else if (!lb && r.acc === df) ins = t + '\n\n'; else ins = i1 + r.acc + ':\n' + t + '\n\n' + (lb ? '' : i1 + df + ':\n'); }
    code = ed(S, [[q2.s, b, ''], [p, p, ins]]).t.replace(/\n{3,}/g, '\n\n');
  }
  return code;
}

/* ---------- 2. nabrajanja (enum) ---------- */
function evalC(s, V) { const t = s.trim().replace(R('(?:' + NM + '\\s*::\\s*)*(' + NM + ')'), (w, n) => (V.has(n) ? '(' + V.get(n) + ')' : w)).replace(/'(\\?.)'/g, (w, c) => String(c === '\\n' ? 10 : c === '\\t' ? 9 : c === '\\0' ? 0 : c[c.length - 1].codePointAt(0))); if (!/^[\d\s()+\-*\/%|&^~<>xXa-fA-F]+$/.test(t)) return NaN; try { return Math.trunc(Function('return (' + t + ')')()); } catch { return NaN; } }
function enums(S, l, run, out, ctx) {
  const PS = l === 'pseudo', { E } = scan(S, l); if (!E.length) return S; const V = new Map(), D = [], X = []; ctx.en = [];
  for (const e of E) { let v = -1; const K = []; let k = e.o + 1; for (const p of e.body.split(',')) { const [n, ...r] = p.split('='), nm = n.trim(); if (!nm) { k += p.length + 1; continue; } if (!R('^' + NM + '$', 'u').test(nm)) throw new UErr('U nabrajanju (enum) očekuje se popis imena odvojenih zarezom.', k, k + p.length); v = r.length ? evalC(r.join('='), V) : v + 1; if (Number.isNaN(v)) throw new UErr('Vrijednost konstante ' + nm + ' mora biti cijeli broj.', k, k + p.length); if (!e.cl && V.has(nm)) throw new UErr('Konstanta ' + nm + ' već postoji u drugom nabrajanju (enum).', k, k + p.length); V.set(nm, v); K.push({ n: nm, v, g: e.cl ? e.n + '_' + nm : nm }); k += p.length + 1; }
    const q = { n: e.n, tag: e.tag, cl: e.cl, K, body: S.t.slice(e.o + 1, e.z), id: ctx.en.length }; ctx.en.push(q); const nl = S.t.slice(e.s, e.e).split('\n').length - 1, gl = encl(S.m, e.s) < 0; X.push([e.s, e.e, run ? '\n'.repeat(nl) : K.map(c => (PS ? 'konstanta cijeli ' : 'const int ') + c.g + ' = ' + c.v + ';').join('\n' + indAt(S.t, e.s)), undefined]); void gl; D.push([e.s, e.e]); }
  const inD = i => D.some(d => i >= d[0] && i < d[1]), m = S.m, TN = new Map(); for (const q of ctx.en) { if (q.n) TN.set(q.n, q); if (q.tag) TN.set(q.tag, q); }
  const cst = q => (run ? (q.v < 0 ? '(' + q.v + ')' : String(q.v)) : q.g);
  for (const q of ctx.en) for (const c of q.K) for (const x of m.matchAll(R(q.cl ? W(q.n) + '\\s*::\\s*' + W(c.n) : '(?:' + (q.n ? W(q.n) : '\\u0003') + '\\s*::\\s*)?' + W(c.n)))) { if (inD(x.index) || /(?:\.|->|::)\s*$/.test(m.slice(0, x.index))) continue; X.push([x.index, x.index + x[0].length, cst(c)]); }
  // C++: broj se ne pretvara sam u nabrajanje
  if (l === 'cpp' && TN.size) for (const x of m.matchAll(R(ID + '(' + [...TN.keys()].map(esc).join('|') + ')\\s+' + NM + '\\s*=\\s*(-?\\d+)\\s*;', 'gu'))) if (!inD(x.index)) { const i = x.index + x[0].lastIndexOf(x[2]); throw new UErr('Broj se ne može izravno spremiti u nabrajanje (enum) ' + x[1] + ': napiši ' + x[1] + '(' + x[2] + ').', i, i + x[2].length); }
  if (TN.size) {
    const taken = [], put = (a, b, s) => { taken.push([a, b]); X.push([a, b, s]); }, ty = PS ? 'cijeli' : 'int', alt = [...TN.keys()].map(esc).join('|');
    // pretvorba: Boja(x), (Boja)x, static_cast<Boja>(x)
    for (const x of m.matchAll(R('(?:static_cast\\s*<\\s*(' + alt + ')\\s*>|\\(\\s*(?:enum\\s+)?(' + alt + ')\\s*\\)|' + ID + '(' + alt + ')(?=\\s*\\())'))) if (!inD(x.index)) put(x.index, x.index + x[0].length, x[2] || !PS ? '(' + ty + ')' : ty);
    if (!run) { const mm = m.replace(R('(' + ID + 'enum)(\\s+)(?=' + NM + '\\s*[^\\s{:])'), (w) => ' '.repeat(w.length)); for (const [n, q] of TN) { if (q.tag === n && q.n !== n && q.n) continue; const Q = VK.names(mm, new Set([n]), l), sf = '_zE' + q.id; if (!Q.V.length && !Q.F.size) continue; const nm = new Set([...Q.V.map(v => v.n), ...Q.F.keys()]); for (const x of m.matchAll(R(ID + '(' + [...nm].map(esc).join('|') + ')' + IE))) { if (inD(x.index)) continue; const i = x.index, e = i + x[0].length, mem = /(?:\.|->)\s*$/.test(m.slice(0, i)), f = /^\s*\(/.test(m.slice(e)); if (f && Q.F.has(x[1]) || Q.V.some(v => v.n === x[1] && (mem ? v.at : i >= v.a && i <= v.z))) X.push([e, e, sf]); } } }
    for (const x of m.matchAll(R('(?:' + ID + 'enum\\s+)?' + ID + '(' + alt + ')' + IE))) if (!inD(x.index) && !/^\s*::/.test(m.slice(x.index + x[0].length)) && !taken.some(t => x.index >= t[0] && x.index < t[1])) X.push([x.index, x.index + x[0].length, ty]);
  }
  void out; return ed(S, X);
}
const enDef = (q, l) => (l === 'c' ? 'typedef enum {' + q.body + '} ' + q.n + ';' : l === 'pseudo' ? 'nabrajanje ' + (q.cl ? 'klasa ' : '') + q.n + (q.n ? ' ' : '') + '{' + q.body + '};' : 'enum ' + (q.cl ? 'class ' : '') + q.n + (q.n ? ' ' : '') + '{' + q.body + '};').replace(/^typedef (enum \{[^}]*\}) ;$/, '$1;');
function enUp(out, l, en, from) {
  if (!en) return out; const same = /^(cpp|c|pseudo)$/.test(l);
  if (!same) return out.replace(/_zE\d+(?!\d)/g, '');
  for (const q of en) {
    let first = true; if (q.cl && l === 'c') q.body = q.body.replace(R('(^|,)(\\s*)(' + NM + ')'), (w, a, b, n) => a + b + q.n + '_' + n);
    for (const c of q.K) { const re = new RegExp('^([ \\t]*)(?:static\\s+)?(?:const int|konstanta cijeli|konstanta\\s+cijeli) ' + esc(c.g) + ' = [^;\\n]*;[ \\t]*\\n?', 'mu'); out = out.replace(re, (w, i) => { if (!first) return ''; first = false; return i + (q.cl && l === 'c' ? '/* enum class */ ' : '') + enDef(q, l) + '\n'; }); }
    if (q.cl && l !== 'c') for (const c of q.K) out = out.replace(R(W(c.g)), q.n + '::' + c.n);
    if (l === 'cpp' && q.n) { const K = q.K.map(c => esc(q.cl ? q.n + '::' + c.n : c.g)).join('|'); out = out.replace(new RegExp('(\\w*_zE' + q.id + '(?:\\[[^\\]\\n]*\\])?\\)?\\s*=(?!=)\\s*)([^;\\n{}]+)(?=;)', 'g'), (w, a, b) => { const t = b.trim(); if (new RegExp('^(?:' + K + '|[\\w.>\\-]*_zE' + q.id + '(?:\\(.*\\)|\\[.*\\])?)$').test(t)) return w; const u = t.match(/^(?:int|\(int\)|static_cast<int>)\s*(\(.*\))$/); return a + q.n + (u ? u[1] : '(' + t + ')'); }); }
    if (q.n && l !== 'pseudo') { // funkcija koja vraća konstantu ili varijablu tog nabrajanja
      const m = mask(out), K = q.K.map(c => esc(q.cl && l !== 'c' ? q.n + '::' + c.n : c.g)).join('|'), F = new Set(); for (const x of m.matchAll(new RegExp('\\breturn\\s+(?:' + K + '|[\\w.>\\-]*_zE' + q.id + ')\\s*;', 'g'))) { let b = x.index; for (;;) { const u = encl(m, b); if (u < 0) break; const h = m.slice(0, u).match(/\bint\s+(?:\w+::)*(\w+)\s*\([^{};]*\)[^{};()]*$/); if (h) { F.add(h[1]); break; } b = u; } } F.delete('main'); for (const f of F) out = out.replace(new RegExp('\\bint(\\s+(?:\\w+::)*' + f + '\\s*\\()', 'g'), q.n + '$1'); }
    if (q.n) out = out.replace(new RegExp(ID + '(?:int|cijeli)((?:\\s*[*&]+\\s*|\\s+)(?:_ref_)?[\\p{L}\\p{N}_:]*?_zE' + q.id + ')(?!\\d)', 'gu'), q.n + '$1').replace(new RegExp(ID + '(?:int|cijeli)(\\s*\\(\\*_?[\\p{L}\\p{N}_]*?_zE' + q.id + '\\))', 'gu'), q.n + '$1');
    out = out.replace(new RegExp('_zE' + q.id + '(?!\\d)', 'g'), '');
  }
  // nabrajanje mora stajati prije prve upotrebe
  for (const q of en) { if (!q.n) continue; const d = (l === 'c' && q.cl ? '/* enum class */ ' : '') + enDef(q, l), i = out.indexOf(d); if (i < 0) continue; const u = R(W(q.n) + '|' + W(q.K[0].g)).exec(mask(out)); if (!u || u.index >= i) continue; let e = i + d.length; while (out[e] === '\n') e++; out = out.slice(0, bol(out, i)) + out.slice(e); const I = [...out.matchAll(/^(?:#\s*include[^\n]*|using namespace std;)\n/gm)], p = I.length ? I[I.length - 1].index + I[I.length - 1][0].length : 0; out = out.slice(0, p) + (I.length ? '\n' : '') + d + '\n\n' + out.slice(p).replace(/^\n+/, ''); }
  void from; return out;
}

/* ---------- 3. dynamic_cast ---------- */
const DCR = R('(?:' + ID + 'dynamic_cast|(?<![\\p{L}])dinamički_kao)\\s*<\\s*(const\\s+|konstanta\\s+)?(' + NM + ')\\s*([*&])\\s*>\\s*\\(');
function dyncast(S, l, run, ctx) {
  const PS = l === 'pseudo', H = [...S.m.matchAll(DCR)]; if (!H.length) return S; const { C } = scan(S, l), by = new Map(C.map(c => [c.n, c])), base = c => { const x = c.inh.match(PS ? R('(?:nasljeđuje|nasljeduje|:)\\s*(?:javno\\s+|javna\\s+)?(' + NM + ')', 'iu') : /:\s*(?:public\s+|virtual\s+)*(\w+)/); return x && by.get(x[1]); }, E = [], done = new Set();
  for (const x of H) {
    const i = x.index, e = i + x[0].length, c = by.get(x[2]); if (x[3] === '&') throw new UErr('dynamic_cast na referencu zasad nije podržan: upotrijebi pokazivač, dynamic_cast<' + x[2] + ' *>(&x).', i, e); if (x[1]) throw new UErr('dynamic_cast na konstantan pokazivač zasad nije podržan.', i, e); if (!c) throw new UErr('Klasa ' + x[2] + ' nije definirana.', i, e);
    let r = c; for (let g = 0; g < 50 && base(r); g++) r = base(r); if (r === c) throw new UErr('Klasa ' + c.n + ' nema baznu klasu, pa dynamic_cast nema smisla.', i, e); if (!(PS ? /virtualn|apstraktn/iu : /\bvirtual\b/).test(S.m.slice(r.o, r.z))) throw new UErr('dynamic_cast traži baznu klasu s barem jednom virtualnom metodom (npr. virtualni destruktor): klasa ' + r.n + ' je nema.', i, e);
    E.push([i, e, '_kao_' + c.n + '(']); if (done.has(c.n)) continue; done.add(c.n); const nl = run ? ' ' : '\n', I = run ? '' : '    ', J = run ? '' : '        ';
    const add = (k, v, ov) => { const h = PS ? (ov ? 'javna nadjačana' : 'javna virtualna') + ' konstantna funkcija logički _je_' + c.n + '()' : (ov ? '' : 'virtual ') + 'bool _je_' + c.n + '() const' + (ov ? ' override' : ''), n0 = run ? '\n' : nl; const lbl = PS || /struct/.test(k.kw) ? '' : 'public:' + '\n'; const p = bol(S.t, k.z); E.push([p, p, '\n' + lbl + I + h + n0 + I + '{' + n0 + J + (PS ? 'vrati ' + (v ? 'istina' : 'laž') : 'return ' + v) + ';' + n0 + I + '}\n', 0]); };
    add(r, false, false); add(c, true, true); const T = r.n + (PS ? ' *' : ' *') + 'p';
    E.push([c.e, c.e, '\n\n' + (PS ? 'funkcija ' : '') + c.n + ' *_kao_' + c.n + '(' + T + ')\n{\n    ' + (PS ? 'ako je p != NULL onda' : 'if (p != nullptr)') + '\n    {\n        ' + (PS ? 'ako je p->_je_' + c.n + '() onda' : 'if (p->_je_' + c.n + '())') + '\n        {\n            ' + (PS ? 'vrati (' + c.n + ' *)p;' : 'return static_cast<' + c.n + ' *>(p);') + '\n        }\n    }\n    ' + (PS ? 'vrati NULL;' : 'return nullptr;') + '\n}', 0]);
  }
  ctx.dc = [...done]; return ed(S, E);
}
function dcUp(out, l) {
  const PS = l === 'pseudo'; if (!/_kao_/.test(out)) return out;
  for (;;) { const m = mask(out), x = R((PS ? '\\n[ \\t]*(?:javna\\s+)?(?:(?:virtualna|nadjačana|konstantna)\\s+)*funkcija\\s+logički\\s+' : '\\n[ \\t]*(?:virtual\\s+)?bool\\s+') + '_je_' + NM + '\\s*\\(\\)[^;{}]*\\{', 'u').exec(m) || R('\\n[ \\t]*' + (PS ? 'funkcija\\s+' : '') + NM + '\\s*\\*\\s*_kao_' + NM + '\\s*\\([^(){};]*\\)\\s*\\{', 'u').exec(m); if (!x) break; let z = endOf(m, x.index + x[0].length - 1) + 1; let a = x.index; if (/\n[ \t]*$/.test(out.slice(0, a))) a = out.slice(0, a).search(/\n[ \t]*$/); out = out.slice(0, a) + out.slice(z); }
  if (PS) { out = out.replace(R('\n[ \t]*(?:(?:javna|virtualna|nadjačana|konstantna)\\s+)*funkcija\\s+logički\\s+_je_' + NM + '\\s*\\(\\)\\s*;', 'gu'), ''); for (;;) { const m = mask(out), x = R('\nfunkcija\\s+logički\\s+' + NM + '::_je_' + NM + '\\s*\\(\\)[^;{}]*\\{', 'u').exec(m); if (!x) break; let z = endOf(m, x.index + x[0].length - 1) + 1; if (out[z] === '\n') z++; out = out.slice(0, x.index) + out.slice(z); } }
  out = out.replace(/\n[ \t]*(?:public|private|protected):[ \t]*(?=\n\s*(?:\}|(?:public|private|protected):))/g, '').replace(/\n{3,}/g, '\n\n').replace(/\n\n(?=[ \t]*\};?)/g, '\n');
  return out.replace(R(ID + '_kao_(' + NM + ')\\s*\\('), (w, n) => (PS ? 'dinamički_kao<' : 'dynamic_cast<') + n + ' *>(');
}

/* ---------- 4. statički objekti u funkciji ---------- */
function statics(S, l, run, ctx) {
  const PS = l === 'pseudo', { C } = scan(S, l), m = S.m, E = []; if (!C.length) return S; const cl = C.filter(c => c.tpl === undefined && (/class|klasa/.test(c.kw) || R(PS ? 'konstruktor|destruktor' : W(c.n) + '\\s*\\(', 'iu').test(m.slice(c.o, c.z)))); if (!cl.length) return S;
  for (const x of m.matchAll(R(ID + (PS ? 'stati[čc]k[aio]' : 'static') + '\\s+(' + cl.map(c => esc(c.n)).join('|') + ')\\s+(' + NM + ')\\s*(?=[;(={])', 'giu'))) {
    const b = encl(m, x.index); if (b < 0 || C.some(c => c.o === b)) continue; let f = b, fn = ''; for (;;) { const u = encl(m, f); const h = m.slice(0, f).match(R('(~?' + NM + '(?:\\s*::\\s*~?' + NM + ')?)\\s*\\([^{};]*\\)[^{};()]*$', 'u')); if (u < 0 || C.some(c => c.o === u)) { fn = h ? h[1] : 'main'; break; } f = u; } fn = fn.replace(/\W+/gu, w => (/[\p{L}]/u.test(w) ? w : '_'));
    let k = x.index + x[0].length, ar = ''; const s0 = k; if (m[k] === '(' || m[k] === '{') { const z = endOf(m, k); ar = S.t.slice(k + 1, z); k = z + 1; } else if (m[k] === '=') { const y = m.slice(k).match(R('^=\\s*' + esc(x[1]) + '\\s*\\(', 'u')); if (y) { const o = k + y[0].length - 1, z = endOf(m, o); ar = S.t.slice(o + 1, z); k = z + 1; } else { const z = m.indexOf(';', k); ar = S.t.slice(k + 1, z).trim(); k = z; } } if (m[k] !== ';') continue; void s0;
    const g = '_stat_' + fn + '_' + x[2], c = cl.find(q => q.n === x[1]), nl = run ? ' ' : '\n' + indAt(S.t, x.index); E.push([x.index, k + 1, PS ? 'ako je ' + g + ' == NULL onda' + (run ? '\n' : nl) + '{' + (run ? '\n' : nl + '    ') + g + ' = novi ' + x[1] + '(' + ar + ');' + (run ? '\n' : nl) + '}' : 'if (' + g + ' == nullptr)' + nl + '{' + nl + (run ? '' : '    ') + g + ' = new ' + x[1] + '(' + ar + ');' + nl + '}']);
    E.push([c.e, c.e, '\n\n' + x[1] + ' *' + g + ' = ' + (PS ? 'NULL' : 'nullptr') + ';', 0]); const z = endOf(m, b); for (const y of m.slice(k, z).matchAll(R('(&\\s*)?' + W(x[2]) + '(\\s*\\.)?'))) { const i = k + y.index; if (/(?:\.|->|::)\s*$/.test(m.slice(0, i))) continue; const amp = y[1] && !/[\w)\]]\s*$/.test(m.slice(0, i)); E.push([i, i + y[0].length, amp && !y[2] ? g : (y[1] || '') + (y[2] ? g + '->' : '(*' + g + ')')]); } (ctx.st = ctx.st || []).push({ g, n: x[2], fn, X: x[1] });
  }
  return ed(S, E);
}
function stUp(out, l) {
  const PS = l === 'pseudo'; if (!/_stat_/.test(out)) return out;
  for (const x of [...out.matchAll(R('^(' + NM + ') \\*(_stat_' + NM + ') = (?:nullptr|NULL);[ \\t]*\\n+', 'gmu'))]) { const [w, X, g] = x; out = out.replace(w, ''); const D = PS ? R('ako je ' + g + ' == NULL onda\\s*\\{\\s*' + g + ' = novi ' + esc(X) + '\\(', 'u') : R('if \\(' + g + ' == (?:nullptr|NULL)\\)\\s*\\{\\s*' + g + ' = new ' + esc(X) + '\\(', 'u'), y = D.exec(out); if (!y) continue; const n = nameSt(out, g, y.index), o = y.index + y[0].length - 1, z = endOf(mask(out), o), e = out.indexOf('}', z) + 1, a = out.slice(o + 1, z); out = out.slice(0, y.index) + (PS ? 'statički ' : 'static ') + X + ' ' + n + (a.trim() ? '(' + a + ')' : '') + ';' + out.slice(e); out = out.replace(R('^[ \\t]*(?:delete|obriši) ' + g + ';[ \\t]*\\n', 'gmu'), '').replace(R('\\(\\*' + g + '\\)'), n).replace(R(g + '->'), n + '.').replace(R('\\*' + g + IE), n).replace(R(W(g)), '&' + n); }
  return out;
}
const nameSt = (out, g, i) => { const m = mask(out); let b = i, f = -1; for (;;) { const u = encl(m, b); if (u < 0) break; const h = m.slice(0, u).match(R('(' + NM + ')\\s*\\([^{};]*\\)[^{};()]*$', 'u')); if (h && g.startsWith('_stat_') && g.includes('_' + h[1] + '_')) f = g.indexOf('_' + h[1] + '_') + h[1].length + 2; b = u; } return f > 0 ? g.slice(f) : g.replace(/^_stat_(?:main_)?/, ''); };

/* ---------- 5. objekt u zaglavlju petlje, objekti bez imena ---------- */
function dtSet(S, C, PS) { const D = new Set(C.filter(c => (PS ? /destruktor/iu : /~/).test(S.m.slice(c.o, c.z))).map(c => c.n)); for (let g = 0; g < C.length; g++) for (const c of C) if (!D.has(c.n) && D.size) { const re = new RegExp(ID + '(?:' + [...D].map(esc).join('|') + ')' + IE, 'u'), b = S.m.slice(c.o, c.z); if (re.test(c.inh) || new RegExp('[;{}:]\\s*(?:(?:javni|privatni|zaštićeni|konstanta|const)\\s+)*' + ID + '(?:' + [...D].map(esc).join('|') + ')\\s+' + NM + '\\s*(?:\\[[^\\]]*\\])*\\s*[;,=]', 'u').test(b)) D.add(c.n); } return D; }
function temps(S, l, run, ctx) {
  const PS = l === 'pseudo'; let { C } = scan(S, l); C = C.filter(c => c.tpl === undefined); const D = dtSet(S, C, PS); if (!D.size) return S; const alt = [...D].map(esc).join('|'), FN = new Set([...S.m.matchAll(R((PS ? 'funkcija\\s+(?:konstanta\\s+)?' : '') + ID + '(?:' + alt + ')\\s+(' + NM + ')\\s*\\([^;{}]*\\)\\s*(?:const\\s*)?\\{'))].map(x => x[1]));
  const TX = R('(?<!(?:new|novi)\\s*)' + ID + '(?:' + [...D, ...FN].map(esc).join('|') + ')\\s*\\(', 'u'), sp = i => (run ? (PS ? '\n' : ' ') : '\n' + i); let nU = 0; const fresh = p => { let n; do n = p + ++nU; while (R(W(n), 'u').test(S.m)); return n; };
  for (let g = 0; g < 400; g++) {
    const m = S.m, t = S.t; let E = null; const cls = i => { const b = encl(m, i); return C2.some(c => c.o === b); }, C2 = scan(S, l).C;
    if (!PS) for (const x of m.matchAll(R('\\bfor\\s*\\(\\s*(' + alt + ')\\s+' + NM + '[^;]*;', 'gu'))) { const o = m.indexOf('(', x.index), a = o + 1 + m.slice(o + 1).search(/\S/), sm = x.index + x[0].length, z = stEnd(m, x.index), i = indAt(t, x.index); if (/:(?!:)/.test(m.slice(a, sm))) continue; if (run) E = [[x.index, sm, '{ ' + t.slice(a, sm) + ' for (;'], [z, z, ' }']]; else { const bd = t.slice(sm, z).split('\n').map((y, k) => (k && y.trim() ? '    ' + y : y)).join('\n'); E = [[x.index, z, '{\n' + i + '    ' + t.slice(a, sm) + '\n' + i + '    for (;' + bd + '\n' + i + '}']]; } break; }
    if (!E) for (const x of m.matchAll(PS ? R(ID + '(ako|dok)\\s+je\\s+([^\\n]*?)\\s+(onda|činiti|ciniti|čini|cini)' + IE, 'giu') : /\b(if|while|switch)\s*\(/g)) {
      const o = PS ? 0 : x.index + x[0].length - 1, z0 = PS ? x.index + x[0].length : endOf(m, o) + 1, c = PS ? x[2] : m.slice(o + 1, z0 - 1), cs = PS ? t.slice(x.index, z0).replace(/^\S+\s+je\s+/iu, '').replace(/\s+\S+$/u, '') : t.slice(o + 1, z0 - 1); if (!TX.test(c)) continue; const k = PS ? (/^ako$/i.test(x[1]) ? 'if' : 'while') : x[1], pv = m.slice(0, x.index), els = (PS ? /(?:inače|inace)\s*$/iu : /\belse\s*$/).test(pv); if (k === 'while' && !PS && /\}\s*$/.test(pv) && /^\s*;/.test(m.slice(z0))) continue; const i = indAt(t, x.index), u = fresh(k === 'switch' ? '_odabir' : '_uvjet'), dc = (k === 'switch' ? (PS ? 'cijeli ' : 'int ') : PS ? 'logički ' : 'bool ') + u + ' = ' + cs + ';';
      if (k !== 'while') { const hd = PS ? 'ako je ' + u + ' onda' : k + ' (' + u + ')'; if (!els) E = [[x.index, z0, dc + sp(i) + hd]]; else { const z = stEnd(m, x.index, PS), i2 = i + '    '; E = run ? [[x.index, z0, '{' + sp(i) + dc + sp(i) + hd], [z, z, sp(i) + '}']] : [[x.index, z, '\n' + i + '{\n' + i2 + dc + '\n' + i2 + hd + t.slice(z0, z).split('\n').map((y, q) => (q && y.trim() ? '    ' + y : y)).join('\n') + '\n' + i + '}']]; } }
      else { const b = m.slice(z0).match(/^\s*\{/), i2 = i + '    ', br = PS ? (run ? '\nako je ne ' + u + ' onda\n{\nbreak;\n}' : '\n' + i2 + 'ako je ne ' + u + ' onda\n' + i2 + '{\n' + i2 + '    break;\n' + i2 + '}') : run ? ' if (!' + u + ') { break; }' : '\n' + i2 + 'if (!' + u + ')\n' + i2 + '{\n' + i2 + '    break;\n' + i2 + '}', hd = PS ? 'dok je istina činiti' : 'while (true)'; if (b) E = [[x.index, z0, hd], [z0 + b[0].length, z0 + b[0].length, (run ? (PS ? '\n' : ' ') : '\n' + i2) + dc + br]]; else { const z = stEnd(m, z0, PS); E = [[x.index, z0, hd + sp(i) + '{' + sp(i2) + dc + br], [z, z, sp(i) + '}']]; } }
      break; }
    if (!E) for (const x of m.matchAll(R('(?<=[;{}]\\s*|' + (PS ? 'početak;?\\s*|(?:onda|činiti|inače)\\s*' : '\\)\\s*|else\\s*') + ')' + ID + '(' + alt + ')\\s*\\('))) { if (cls(x.index)) continue; const o = x.index + x[0].length - 1, z = endOf(m, o), q = m.slice(z + 1).match(/^\s*;/); if (!q) continue; const a = t.slice(o + 1, z); E = [[x.index, z + 1 + q[0].length, '{' + (run ? (PS ? '\n' : ' ') : sp(indAt(t, x.index) + '    ')) + x[1] + ' ' + fresh('_bezimeni') + (a.trim() ? '(' + a + ')' : '') + ';' + sp(indAt(t, x.index)).replace(/^$/, ' ') + '}']]; break; }
    if (!E) for (const x of m.matchAll(R(ID + '(?:const|konstanta)\\s+(' + alt + ')\\s*&\\s*(' + NM + ')\\s*=\\s*(' + [...D, ...FN].map(esc).join('|') + ')\\s*\\('))) { const o = x.index + x[0].length - 1, z = endOf(m, o); if (!/^\s*;/.test(m.slice(z + 1))) continue; const u = fresh('_privremeni'), a = t.slice(o + 1, z); E = [[x.index, z + 1, x[1] + ' ' + u + (x[3] === x[1] ? (a.trim() ? '(' + a + ')' : '') : ' = ' + x[3] + '(' + a + ')') + ';' + sp(indAt(t, x.index)) + (PS ? 'konstanta ' : 'const ') + x[1] + ' &' + x[2] + ' = ' + u]]; break; }
    if (!E) for (const x of m.matchAll(R('(?:new|novi)\\s+(' + alt + ')\\s*\\(\\s*(?=(' + alt + ')\\s*\\()'))) { if (x[1] !== x[2]) continue; const o = x.index + x[0].length + m.slice(x.index + x[0].length).indexOf('('), z = endOf(m, o), z1 = endOf(m, m.indexOf('(', x.index)); if (/\S/.test(m.slice(z + 1, z1))) continue; E = [[m.indexOf('(', x.index), z1 + 1, t.slice(o, z + 1)]]; break; }
    if (!E) break; ctx.tm = true; S = ed(S, E);
  }
  return S;
}
function tmUp(out, l) {
  const PS = l === 'pseudo'; if (!/_(?:uvjet|odabir|bezimeni|privremeni)\d/.test(out)) return out; const T = PS ? '(?:logički|cijeli)' : '(?:bool|int)', X = (re, f) => { for (let g = 0; g < 300; g++) { const y = re.exec(out); if (!y) return; const r = f(y); if (r === null) return; out = r; } };
  const NE = PS ? 'ako je (?:ne ?|!)\\(?1\\)? onda' : 'if \\(!1\\)';
  X(R((PS ? 'dok je istina činiti' : 'while \\((?:true|1)\\)') + '(\\s*\\{)\\n[ \\t]*' + T + ' (_uvjet\\d+) = ([^\\n]*);\\n[ \\t]*' + NE.replace('1', '\\2') + '\\s*\\{\\s*(?:break|prekini);\\s*\\}', 'u'), y => out.slice(0, y.index) + (PS ? 'dok je ' + y[3] + ' činiti' : 'while (' + y[3] + ')') + y[1] + out.slice(y.index + y[0].length));
  X(R('^([ \\t]*)' + T + ' (_(?:uvjet|odabir)\\d+) = ([^\\n]*);\\n[ \\t]*' + (PS ? '(ako je )\\2( onda)' : '((?:if|switch) \\()\\2(\\))'), 'mu'), y => { // else { bool u = …; if (u) … } → else if (…)
    let r = out.slice(0, y.index) + y[1] + y[4] + y[3] + y[5] + out.slice(y.index + y[0].length); const p = r.slice(0, y.index).match(PS ? /\binače\n[ \t]*\{\n$/u : /\belse\n[ \t]*\{\n$/); if (p) { const m = mask(r), o = p.index + p[0].lastIndexOf('{'), z = endOf(m, o), s = y.index + y[1].length; if (stEnd(m, s, PS) >= r.slice(0, z).trimEnd().length) { const i = indAt(r, o), b = r.slice(s, z).trimEnd().split('\n').map((q, k) => (k && q.startsWith(i + '    ') ? q.slice(4) : q)).join('\n'); r = r.slice(0, p.index) + (PS ? 'inače ' : 'else ') + b + r.slice(z + 1); } } return r; });
  X(R('\\{\\s*(' + NM + ') _bezimeni\\d+(\\([^\\n]*\\))?;\\s*\\}', 'u'), y => out.slice(0, y.index) + y[1] + (y[2] || '()') + ';' + out.slice(y.index + y[0].length));
  X(R('^([ \\t]*)(' + NM + ') (_privremeni\\d+)(?:(\\([^\\n]*\\))| = ([^\\n]*))?;\\n[ \\t]*((?:const |konstanta )?\\2 [&*]' + NM + ' = )&?\\3;', 'mu'), y => { const rs = out.slice(y.index + y[0].length), p = /\*/.test(y[6]) && y[6].match(R('(' + NM + ') = $', 'u'))[1]; return out.slice(0, y.index) + y[1] + (/&/.test(y[6]) ? y[6] : (PS ? 'konstanta ' : 'const ') + y[2] + ' &' + y[6].replace(/^.*\*/, '')) + (y[5] || y[2] + (y[4] || '()')) + ';' + (p ? rs.replace(R('\\(\\*' + p + '\\)'), p).replace(R(W(p) + '->'), p + '.') : rs); });
  return out;
}

/* ---------- sve zajedno ---------- */
const has = (code, l) => (l === 'c' ? /\benum\b/.test(code) : l === 'cpp' ? /\benum\b|\bdynamic_cast\b|\b(?:class|struct)\b/.test(code) : l === 'pseudo' ? /(?<![\p{L}])(?:nabrajanje|dinamički_kao|klasa|struktura)(?![\p{L}])/iu.test(code) : false);
function down(code, l, run) {
  if (!has(code, l)) return null; let S = src(code); const H = [], ctx = {};
  if (run && l === 'cpp') S = ed(S, [...S.m.matchAll(/^[ \t]*(?:class|struct)\s+\w+\s*;/gm)].map(x => [x.index, x.index + x[0].length, '']));
  if (l !== 'c') S = hoist(S, l, H); S = enums(S, l, run, null, ctx); if (l !== 'c') { S = dyncast(S, l, run, ctx); S = statics(S, l, run, ctx); S = temps(S, l, run, ctx); }
  if (S.t === code) return null; return { code: S.t, map: mapOf(S), bad: [], src: code, H, ctx, l };
}
const disp = H => { const M = new Map(); for (const r of [...H].reverse()) if (r.H) M.set(r.H, (M.get(r.O) || r.O) + '::' + r.N); return M; };
const backOf = P => { const M = disp(P.H), N = [...M.keys()].sort((a, b) => b.length - a.length), re = N.length && R(ID + '(' + N.map(esc).join('|') + ')' + IE); return s => { if (typeof s !== 'string') return s; if (re) s = s.replace(R(ID + '(' + N.map(esc).join('|') + ')::(~?)\\1' + IE), (w, a, b) => M.get(a) + '::' + b + M.get(a).split('::').pop()).replace(re, w => M.get(w)); if (P.ctx.st) for (const q of P.ctx.st) s = s.replace(R('\\*?' + W(q.g)), q.n); return s; }; };
const errRun = (c, e) => { const L = lineOf(c, e.i), o = bol(c, e.i); return { code: c, err: [{ l: L, c: e.i - o, c2: Math.max(e.i - o + 1, Math.min(e.e, (c + '\n').indexOf('\n', e.i)) - o), msg: e.message }], wn: [], step: s => s, edit: e => e, msg: s => s, lab: f => f, pos: e => e, F: new Map(), HID: new Set(), SV: new Map(), HL: new Set(), M: [] }; };
KL.enumC = c => { const P = down(c, 'c', true); return P && P.code.split('\n').length === c.split('\n').length ? P.code : c; };
const run0 = KL.run;
KL.run = (code, lang) => {
  const l = L0(lang); if (!has(code, l)) return run0(code, lang); const c = l === 'pseudo' ? self.ZKonst.semi(code) : code; let P; try { P = down(c, l, true); } catch (e) { if (!(e instanceof UErr)) throw e; return errRun(c, e); } if (!P) return run0(code, lang);
  const r = run0(P.code, lang) || { ...errRun(P.code, { i: 0, e: 1, message: '' }), err: [], none: true }, st = P.ctx.st || [], hid = s => { if (s.l && !P.map[s.l]) return null; if (st.length && s.v) s.v = s.v.flatMap(x => { const q = st.find(q => x[0] === '*' + q.g || x[0] === q.g); if (!q) return [x]; if (x[1] === 'NULL') return []; const y = [...x]; y[0] = q.n; y[2] = q.fn === 'main' ? '' : q.fn; y[3] = 's'; return [y]; }); if (s.v) s.v = s.v.filter(x => !/^_(?:uvjet|odabir)\d+$/.test(x[0])); return s; };
  const j = self.ZPred.join(r, P, backOf(P), hid); if (r.vis) j.vis = ps => { const f = r.vis(ps); return f; }; if (r.vec) j.vec = r.vec; j.stO = st; return j;
};
const MEM = new Map(), nrm = s => String(s).replace(/\s+$/, '');
const CMT = /^[ \t]*\/\* ((?:[\p{L}_][\p{L}\p{N}_]*::)+)([\p{L}_][\p{L}\p{N}_]*)? (public|private|protected) \*\/[ \t]*\n?/gmu;
function note(out, H) { // C: čemu pripada izdvojena struktura ili nabrajanje
  for (const r of [...H]) { const t = '/* ' + r.O + '::' + r.N + ' ' + r.acc + ' */\n', x = r.k === 'enum' ? R('^(?:/\\* enum class \\*/ )?(?:typedef )?enum \\{\\s*' + (r.H ? '[^{}]*\\} ' + esc(r.H) + ';' : esc(r.K[0]) + IE), 'mu').exec(out) : R('^/\\* template <[^\\n]*> (?:class|struct) ' + esc(r.H) + '<', 'mu').exec(out) || R('^typedef struct[^{};]*\\{[^{}]*\\}\\s*' + esc(r.H) + ';', 'mu').exec(out); if (x) out = out.slice(0, x.index) + t + out.slice(x.index); } return out;
}
if (self.ZTranslate) { const tr = self.ZTranslate.translate, f0 = KL.forget; KL.forget = () => { f0(); MEM.clear(); };
  self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
    const a = L0(F), b = L0(G), cN = a === 'c' && CMT.test(code); CMT.lastIndex = 0; const cX = a === 'c' && /\b_(?:kao|stat|uvjet|odabir|bezimeni|privremeni)/.test(code); if (a === b || !/^(c|cpp|pseudo)$/.test(a) || !has(code, a) && !cN && !cX) return tr(code, F, G, ...r); const key = b + '\u0001' + a + '\u0001' + nrm(code), old = MEM.get(key); if (old !== undefined) return old;
    let c = a === 'pseudo' ? self.ZKonst.semi(String(code)) : String(code), H = []; if (cN) { c = c.replace(CMT, (w, o, n, ac) => { const O = o.split('::').slice(0, -1).pop(); H.push({ O, N: n || '', H: n ? O + '_' + n : '', acc: ac }); return ''; }); for (const q of H) { if (!q.H) { q.k = 'enum'; q.K = []; } else q.k = R('enum\\s*\\{[^{}]*\\}\\s*' + esc(q.H) + ';', 'u').test(c) ? 'enum' : 'struct'; if (q.k === 'enum' && q.H) { const x = R('enum\\s*\\{([^{}]*)\\}\\s*' + esc(q.H) + ';', 'u').exec(c); q.K = x[1].split(',').map(y => y.split('=')[0].trim()).filter(Boolean); } if (!q.H) { const i = code.indexOf('/* ' + q.O + ':: '), x = /enum\s*\{([^{}]*)\}/.exec(code.slice(Math.max(0, i))); q.K = x ? x[1].split(',').map(y => y.split('=')[0].trim()).filter(Boolean) : []; } } }
    let P = null; const c1 = c; try { P = down(c, a, false); } catch (e) { if (e instanceof UErr) throw new Error('redak ' + lineOf(c1, e.i) + ': ' + e.message.replace(/\.$/, '')); throw e; } if (P && P.H.length) H = P.H; const en = P && P.ctx.en, bk = P ? backOf(P) : s => s; if (!P && !cN && !cX) return tr(code, F, G, ...r); if (en && a === 'c') for (const q of en) if (R('/\\* enum class \\*/\\s*(?:typedef )?enum\\s*\\{[^{}]*\\}\\s*' + esc(q.n || '\u0003') + ';', 'u').test(c)) { q.cl = true; q.K = q.K.map(k => ({ ...k, n: k.n.startsWith(q.n + '_') ? k.n.slice(q.n.length + 1) : k.n })); q.body = q.body.replace(R(ID + esc(q.n) + '_'), ''); }
    let out; try { out = tr((P ? P.code : c).replace(/\/\* enum class \*\/ ?/g, ''), F, G, ...r); } catch (e) { throw Object.assign(new Error(bk(String(e.message).replace(/_zE\d+/g, '').replace(/(?<=\b[Rr]edak )\d+/g, n => (P && P.map[+n]) || n))), { lst: e.lst, dyn: e.dyn }); }
    out = enUp(out, b, en, a); if (/^(cpp|pseudo)$/.test(b)) { out = tmUp(stUp(dcUp(out, b), b), b); if (H.length) out = nest(out, b, H); } else if (b === 'c' && H.length) out = note(out, H);
    if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(out), code); return out;
  }, tr); }
self.ZUgn = { down, hoist, nest, scan, src, has };
})();
