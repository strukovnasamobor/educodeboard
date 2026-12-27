// EduCodeBoard: parametri sa zadanom vrijednošću (int b = 5).
// Izvor se prije prijevoda proširi (svaki poziv dobije sve argumente), a jezici koji zadane vrijednosti imaju
// (C++, C#, JavaScript, Python, pseudokod) nakon prijevoda dobivaju natrag zadanu vrijednost i kraće pozive.
// Koristi ga i izvođenje (runner.js): imenovani argumenti u C#-u, pseudokod, prototipovi u C++-u.
(() => {
'use strict';
const fail = m => { throw new Error(m); }, ID = '[\\p{L}_][\\p{L}\\p{N}_]*', HAS = /^(cpp|cs|js|py|pseudo)$/;
// ista duljina: tekst i komentari postaju točke, a izrazi u f"{…}", $"{…}" i `${…}` ostaju
function mk(c, l) {
  let o = ''; const n = c.length, py = l === 'py', dot = s => s.replace(/[^\n]/g, '.');
  const str = (i, q, hole, dbl) => { // i = iza navodnika; vraća kraj
    while (i < n) { if (c.startsWith(q, i)) { o += dot(q); return i + q.length; } if (c[i] === '\\') { o += '..'; i += 2; continue; }
      if (hole && dbl && (c.startsWith('{{', i) || c.startsWith('}}', i))) { o += '..'; i += 2; continue; }
      if (hole && c.startsWith(hole, i)) { o += dot(hole.slice(0, -1)) + '('; i = code(i + hole.length, true); o += ')'; i++; continue; }
      if (c[i] === '\n' && q.length === 1 && q !== '`') return i; o += c[i] === '\n' ? '\n' : '.'; i++; } return i; };
  const code = (i, inn) => { let d = 0; while (i < n) { const h = c[i];
    if (inn && !d && h === '}') return i; if (h === '{') d++; else if (h === '}') d--;
    if (py ? h === '#' : c.startsWith('//', i)) { while (i < n && c[i] !== '\n') { o += '.'; i++; } continue; }
    if (!py && c.startsWith('/*', i)) { let e = c.indexOf('*/', i + 2); e = e < 0 ? n : e + 2; o += dot(c.slice(i, e)); i = e; continue; }
    if (h === '"' || h === "'" || h === '`' && l === 'js') { const q = py && (c.startsWith('"""', i) || c.startsWith("'''", i)) ? c.slice(i, i + 3) : h, f = py ? /[fF][rR]?$/.test(c.slice(Math.max(0, i - 2), i)) && !/[\p{L}\p{N}_][fF]$/u.test(c.slice(Math.max(0, i - 2), i)) : l === 'cs' && /\$@?$/.test(c.slice(Math.max(0, i - 2), i));
      o += dot(q); i = str(i + q.length, q, h === '`' ? '${' : f ? '{' : null, f); continue; }
    o += h; i++; } return i; };
  code(0, false); return o.slice(0, n).padEnd(n, '.');
}
const clo = (m, o) => { let d = 0; for (let i = o; i < m.length; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i]) && !--d) return i; } return -1; };
// dijelovi između zareza: [početak, kraj] bez razmaka na rubovima; par: u popisu parametara i < > ugnježđuju
function split(m, a, z, par) {
  let t = m.slice(a, z); if (!par) t = t.replace(/[\p{L}\p{N}_]<[\p{L}\p{N}_\s,:<>*]*>(?=\s*[({\p{L}])/gu, x => x.replace(/,/g, '.')); const R = []; let d = 0, s = 0, v = false; if (!t.trim()) return R;
  for (let i = 0; i <= t.length; i++) { const h = t[i]; if (i === t.length || h === ',' && !d) { let x = s, y = i; while (x < y && /\s/.test(t[x])) x++; while (y > x && /\s/.test(t[y - 1])) y--; if (y > x) R.push([a + x, a + y]); s = i + 1; v = false; } else if ('([{'.includes(h)) d++; else if (')]}'.includes(h)) d--; else if (par && h === '=' ) v = true; else if (par && !v && h === '<') d++; else if (par && !v && h === '>') d--; } return R;
}
const depth = (m, i) => { let d = 0; for (let k = 0; k < i; k++) { if (m[k] === '{') d++; else if (m[k] === '}') d--; } return d; };
// definicije i prototipovi slobodnih funkcija: { n, i (naziv), o, z (zagrade), pro, P: [{ a, e, n, q (mjesto znaka =) }] }
function decls(m, l) {
  const D = [], add = (n, i, o, pro) => { const z = clo(m, o); if (z < 0) return; const P = split(m, o + 1, z, true).map(([a, e]) => { let q = -1, d = 0; for (let k = a; k < e; k++) { if ('([{<'.includes(m[k])) d++; else if (')]}>'.includes(m[k])) d--; else if (m[k] === '=' && !d) { q = k; break; } } const h = m.slice(a, q < 0 ? e : q).replace(l === 'py' ? /:[\s\S]*$/ : /(?:\[[^\]]*\]\s*)+$/, '').trim(); return { a, e, q, n: (h.match(new RegExp('(' + ID + ')\\s*$', 'u')) || [])[1] || '', st: /^(\*|\.\.\.|\/)/.test(h), h }; }); D.push({ n, i, o, z, pro: pro && /^\s*;/.test(m.slice(z + 1)), P }); };
  const R = { py: '^def[ \\t]+(' + ID + ')[ \\t]*\\(', js: '(?:^|[\\n;}])[ \\t]*(?:async\\s+)?function\\s+(' + ID + ')\\s*\\(|(?<![\\p{L}\\p{N}_])(?:const|let|var)\\s+(' + ID + ')\\s*=\\s*(?:function\\s*)?\\(', pseudo: '(?:^|\\n)[ \\t]*(?:funkcija|potprogram)[ \\t][^\\n(]*?(' + ID + ')[ \\t]*\\(', cs: '(?:^|[\\n;{}])\\s*(?:(?:public|private|internal|protected)\\s+)*(?:static\\s+)?(?:' + ID + '(?:<[^;(){}]*>)?(?:\\[,*\\])*\\s+)(' + ID + ')(?:<[^;(){}]*>)?\\s*\\(', cpp: '(?:^|[\\n;}>])[ \\t]*(?:(?:' + ID + '(?:::' + ID + ')*)(?:\\s*<[^;(){}]*>)?[\\s*&]+)+(' + ID + ')\\s*\\(|(?<![\\p{L}\\p{N}_])auto\\s+(' + ID + ')\\s*=\\s*\\[[^\\]]*\\]\\s*\\(' }[l]; if (!R) return D;
  for (const x of m.matchAll(new RegExp(R, l === 'py' ? 'gum' : 'gu'))) { const n = x[1] || x[2], o = x.index + x[0].length - 1, i = x.index + x[0].lastIndexOf(n, x[0].length - 1), z = clo(m, o); if (z < 0) continue; const nx = m.slice(z + 1);
    if (/(?<![\p{L}\p{N}_])(?:return|else|new|delete|class|struct|case|using)\s+[^\n]*$/u.test(x[0].slice(0, i - x.index)) && l !== 'js') continue;
    if (l === 'cpp' && !(x[2] ? /^\s*(?:mutable\s*)?(?:->[^{;]*)?\{/ : /^\s*[{;]/).test(nx)) continue; if (l === 'cs' && !/^\s*(?:\{|=>)/.test(nx)) continue; if (l === 'js' && x[2] && !/^\s*(?:=>|\{)/.test(nx)) continue;
    if (l === 'cs') { const s = x[0]; if (depth(m, i)) { if (!/\bstatic\b/.test(s)) continue; let q = i, d = 0; for (; q >= 0; q--) { if (m[q] === '}') d++; else if (m[q] === '{' && d-- === 0) break; } const e = clo(m, q); if (!/\bstatic\s[^;{}()]*\bMain\s*\(/.test(m.slice(q, e))) continue; } } else if (!x[2] && l !== 'py' && depth(m, i)) continue;
    add(n, i, o, true); }
  return D;
}
// rasponi klasa koje imaju metodu istog naziva: ondje naziv nije slobodna funkcija
const inCls = (m, n, l) => { const R = []; if (l === 'cs') return R; for (const x of m.matchAll(/(?<![\p{L}\p{N}_])(?:class|struct|klasa|struktura)\s+[^;{}()]*\{/gu)) { const o = x.index + x[0].length - 1, z = clo(m, o); if (new RegExp('(?<![\\p{L}\\p{N}_.])' + n + '\\s*\\([^;{}]*\\)\\s*(?:const\\s*)?(?:override\\s*)?[{;]', 'u').test(m.slice(o, z))) R.push([o, z]); } return R; };
const calls = (m, n, l, D) => { const at = new Set(D.map(d => d.i)), C = inCls(m, n, l); return [...m.matchAll(new RegExp('(?<![\\p{L}\\p{N}_])' + n + '\\s*\\(', 'gu'))].filter(x => { const b = m.slice(Math.max(0, x.index - 60), x.index); return !at.has(x.index) && !(l === 'cs' ? /\.\s*$/.test(b) && !/(?<![\p{L}\p{N}_.])(?:Program|Main)\s*\.\s*$/u.test(b) : /(?:\.|->|[\p{L}\p{N}_>]\s*::)\s*$/u.test(b)) && !C.some(([a, z]) => x.index > a && x.index < z); }).map(x => ({ i: x.index, o: x.index + x[0].length - 1 })); };
const KW = /^(?:true|false|True|False|null|None|nullptr|NULL|istina|la[žz])$/;
const once = (m, n) => (m.match(new RegExp('(?<![\\p{L}\\p{N}_.])' + n + '\\s*(?:(?:[-+*/%]|<<|>>)?=(?!=)|\\+\\+|--)|(?:\\+\\+|--|>>)\\s*' + n + '(?![\\p{L}\\p{N}_])', 'gu')) || []).length < 2;
// mask: provjera sintakse (ista duljina redaka, pozivi se ne dopunjuju)
function expand(code, l, mask) {
  if (!HAS.test(l) || !/=/.test(code)) return null; let m = mk(code, l); const G = new Map(); for (const d of decls(m, l)) (G.get(d.n) || G.set(d.n, []).get(d.n)).push(d);
  const F = new Map(); for (const [n, L] of G) { if (!L.some(d => d.P.some(p => p.q >= 0)) || L.some(d => d.P.length !== L[0].P.length || d.P.some(p => p.st))) continue; if (L.filter(d => !d.pro).length > 1) continue;
    const P = L[0].P.map((p, i) => { const s = L.map(d => d.P[i]).find(p => p.q >= 0), b = L.find(d => !d.pro); return { n: ((b || L[0]).P[i]).n, def: s ? code.slice(s.q + 1, s.e).trim() : null, dm: s ? m.slice(s.q + 1, s.e).trim() : '', h: p.h }; }); F.set(n, { n, P, req: P.findIndex(p => p.def !== null), calls: [] }); }
  if (!F.size) return null;
  if (!mask) for (const f of F.values()) for (const p of f.P) if (p.def !== null) { const I = [...p.dm.matchAll(new RegExp('(?<![\\p{L}\\p{N}_."\'])' + ID, 'gu'))].map(x => x[0]).filter(x => !KW.test(x)); p.I = I; if (I.some(x => f.P.some(q => q.n === x))) fail('zadana vrijednost parametra ' + p.n + ' ovisi o drugom parametru, a to se zasad ne prevodi (funkcija ' + f.n + ')'); if (l === 'py' && (/[[{(]/.test(p.dm) || I.some(x => !once(m, x)))) fail('zadana vrijednost parametra ' + p.n + ' računa se u Pythonu samo jednom, pa se ne prevodi: koristi broj, tekst ili konstantu (funkcija ' + f.n + ')'); }
  // zadane vrijednosti iz potpisa
  const E = []; for (const n of F.keys()) for (const d of G.get(n)) for (const p of d.P) if (p.q >= 0) { let q = p.q; if (!mask) while (/[ \t]/.test(code[q - 1])) q--; E.push([q, p.e]); }
  const cut = (s, L) => { for (const [a, e] of L.sort((x, y) => y[0] - x[0])) s = s.slice(0, a) + (mask ? s.slice(a, e).replace(/[^\n]/g, ' ') : '') + s.slice(e); return s; }; code = cut(code, E); m = mk(code, l);
  const D = decls(m, l), A = [...F.values()].flatMap(f => calls(m, f.n, l, D).map(c => ({ ...c, f }))).sort((x, y) => y.i - x.i);
  for (const { o, f } of A) { m = mk(code, l); const z = clo(m, o); if (z < 0) { f.calls.unshift(null); continue; } const S = split(m, o + 1, z), nm = S.map(([a, e]) => { const x = (l === 'py' ? new RegExp('^(' + ID + ')\\s*=(?!=)', 'u') : l === 'cs' ? new RegExp('^(' + ID + ')\\s*:(?!:)', 'u') : /^(?!)()/).exec(m.slice(a, e)); return x ? [x[1], x[0].length] : null; });
    if (mask) { S.forEach(([a], i) => { if (nm[i]) code = code.slice(0, a) + ' '.repeat(nm[i][1]) + code.slice(a + nm[i][1]); }); continue; }
    if (S.some(([a]) => m[a] === '*' && l === 'py' || code.startsWith('...', a)) || S.length > f.P.length) { f.calls.unshift(null); continue; }
    const V = Array(f.P.length).fill(null); let bad = false; S.forEach(([a, e], i) => { const k = nm[i] ? f.P.findIndex(p => p.n === nm[i][0]) : i; if (k < 0 || V[k] !== null) bad = true; else V[k] = code.slice(a + (nm[i] ? nm[i][1] : 0), e).trim(); });
    let g = V.length; while (g && V[g - 1] === null) g--; if (bad || V.some((v, i) => v === null && f.P[i].def === null)) { f.calls.unshift(null); continue; } f.calls.unshift(g); if (V.every(v => v !== null) && !nm.some(Boolean)) continue;
    const dv = i => { const p = f.P[i], t = p.h.replace(new RegExp('\\s*' + p.n + '\\s*$', 'u'), '').replace(/(?<![\p{L}\p{N}_])const(?![\p{L}\p{N}_])|&/gu, '').trim(); if (l === 'cpp' && p.def[0] === '{') return t + p.def;
      // predložak: tip zadane vrijednosti prati tip prvog argumenta istog tipa (T b = 0)
      if (l === 'cpp' && /^-?\d+$/.test(p.def) && new RegExp('(?:typename|class)\\s+' + t + '(?![\\p{L}\\p{N}_])', 'u').test(m)) { const k = f.P.findIndex((q, j) => j < i && V[j] && new RegExp('(?<![\\p{L}\\p{N}_])' + t + '(?![\\p{L}\\p{N}_])', 'u').test(q.h)); if (k >= 0 && self.ZKlase && self.ZKlase.typ) try { const e = self.ZKlase.typ(code), j = e.T.findIndex(x => x.i > o), A = e.args(j - 1, e.clo(e.T, j - 1))[k], x = e.aty(...A); if (x && x.k === 'dec') return p.def + '.0'; } catch { /* ostaje cijeli broj */ } }
      return p.def; };
    if (nm.some(Boolean)) code = code.slice(0, o + 1) + V.map((v, i) => v ?? dv(i)).join(', ') + code.slice(z); else { let e = S.length ? S[S.length - 1][1] : o + 1; const X = V.map((v, i) => (v === null ? dv(i) : null)).filter(v => v !== null).join(', '); code = code.slice(0, e) + (S.length ? ', ' : '') + X + (S.length ? code.slice(e) : code.slice(z)); }
  }
  return { code, F };
}
// zapis jednostavne zadane vrijednosti u drugom jeziku (kad je nijedan poziv ne koristi)
const hand = (s, to) => { if (/^-?\s*(?:\d[\d.]*|0x[\da-f]+)$/i.test(s)) return s; if (/^"(?:[^"\\]|\\.)*"$/.test(s)) return s; let x = /^'((?:[^'\\]|\\.)*)'$/.exec(s); if (x) return /^(js|py)$/.test(to) || !/^(?:.|\\.)$/u.test(x[1]) ? '"' + x[1].replace(/"/g, '\\"') + '"' : s; if (/^(true|True|istina)$/.test(s)) return to === 'py' ? 'True' : to === 'pseudo' ? 'istina' : 'true'; if (/^(false|False|la[žz])$/.test(s)) return to === 'py' ? 'False' : to === 'pseudo' ? 'laž' : 'false'; return new RegExp('^' + ID + '$', 'u').test(s) ? s : null; };
function okDef(s, to, m, pos) {
  const q = mk(s, to); if (/[[{]/.test(q) || new RegExp(ID + '\\s*\\(', 'u').test(q)) return false; for (const x of q.matchAll(new RegExp('(?<![\\p{L}\\p{N}_.])' + ID, 'gu'))) { const n = x[0]; if (KW.test(n)) continue; const B = '(?<![\\p{L}\\p{N}_])', K = '(?![\\p{L}\\p{N}_])'; if (!once(m, n)) return false;
    if (to === 'cs') { if (!new RegExp(B + '(?:const\\s+[\\p{L}\\p{N}_]+\\s+|enum\\s+)' + n + K, 'u').test(m)) return false; } else if (to === 'py') { if (!new RegExp('^(?:' + n + '\\s*=|class\\s+' + n + K + ')', 'mu').test(m.slice(0, pos))) return false; } else { const y = new RegExp(B + n + K, 'u').exec(to === 'js' ? m : m.slice(0, pos)); if (!y || depth(m, y.index)) return false; } } return true;
}
function collapse(t, to, F) {
  for (const f of F.values()) { let m = mk(t, to), D = decls(m, to); const L = D.filter(d => d.n === f.n); if (!L.length || L.some(d => d.P.length !== f.P.length || d.P.some(p => p.q >= 0))) continue; const C = calls(m, f.n, to, D); if (C.length !== f.calls.length) continue;
    const A = C.map(c => split(m, c.o + 1, clo(m, c.o)).map(([a, e]) => t.slice(a, e))), N = f.P.length; if (A.some((a, i) => f.calls[i] !== null && a.length !== N)) continue;
    const V = Array(N).fill(null); let first = N; for (let i = N - 1; i >= 0 && f.P[i].def !== null; i--) { const S = new Set(A.filter((a, k) => f.calls[k] !== null && f.calls[k] <= i).map(a => a[i])); if (S.size > 1) break; const v = S.size ? [...S][0] : hand(f.P[i].def, to); if (v === null || !okDef(v, to, m, L[0].i)) break; V[i] = v; first = i; }
    if (first === N) continue; const E = []; C.forEach((c, k) => { if (f.calls[k] === null) return; const S = split(m, c.o + 1, clo(m, c.o)); let g = N; const lo = Math.max(first, f.calls[k]); while (g > lo && t.slice(...S[g - 1]) === V[g - 1]) g--; if (g < N) E.push([g ? S[g - 1][1] : S[0][0], S[N - 1][1], '']); });
    for (let i = first; i < N; i++) E.push([L[0].P[i].e, L[0].P[i].e, (to === 'py' && !/:/.test(m.slice(L[0].P[i].a, L[0].P[i].e)) ? '=' : ' = ') + V[i]]);
    for (const [a, e, s] of E.sort((x, y) => y[0] - x[0])) t = t.slice(0, a) + s + t.slice(e); }
  return t;
}
// izvođenje: null kad program ne treba pripremu
function run(code, l, check) {
  if (!/^(cpp|cs|pseudo)$/.test(l) || l === 'cpp' && (check || !decls(mk(code, l), l).some(d => d.pro && d.P.some(p => p.q >= 0)))) return null; try { const r = expand(code, l, check); return r && r.code; } catch { return null; }
}
function wrap(KL) {
  const tr = self.ZTranslate.translate, MEM = new Map(), nrm = s => String(s).replace(/\s+$/, ''), L0 = l => ({ csharp: 'cs', javascript: 'js', python: 'py', 'c++': 'cpp', pseudokod: 'pseudo', ps: 'pseudo' }[l] || l); if (KL) { const f = KL.forget; KL.forget = () => { f(); MEM.clear(); }; }
  self.ZTranslate.translate = Object.assign(function (code, X, Y, ...r) {
    const a = L0(X), b = L0(Y), old = MEM.get(b + '\u0001' + a + '\u0001' + nrm(code)); if (old !== undefined) return old; if (a === b) return tr(code, X, Y, ...r);
    const x = expand(String(code), a); if (!x) return tr(code, X, Y, ...r); let t = tr(x.code, X, Y, ...r); if (HAS.test(b)) t = collapse(t, b, x.F);
    if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(t), code); return t;
  }, tr);
}
self.ZZad = { expand, collapse, run, wrap, mk, decls };
})();
