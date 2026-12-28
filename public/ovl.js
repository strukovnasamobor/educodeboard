// EduCodeBoard: preopterećene funkcije (isti naziv, različiti parametri): zbroj(int, int) → zbroj_int_int.
// Koriste ga prijevod (izk.js) i izvođenje C++-a (runner.js).
(() => {
'use strict';
const fail = m => { throw new Error(m); };
const msk = code => code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, x => x.replace(/[^\n]/g, '.'));
function defs(m, a) {
  const D = [], re = a === 'cpp' ? /^((?:[A-Za-z_][\w:]*(?:<[^\n;(){}]*>)?[ \t*&]+)+)([A-Za-z_]\w*)[ \t]*\(([^(){};]*)\)\s*(\{|;)/gm : /^[ \t]*((?:(?:public|private|internal|protected)\s+)*static\s+(?:[A-Za-z_][\w.]*(?:<[^\n;(){}]*>)?(?:\[\])*\s+)+)([A-Za-z_]\w*)[ \t]*\(([^(){};]*)\)\s*(\{)/gm;
  for (const x of m.matchAll(re)) { if (/\b(?:return|else|new|template|delete)\b/.test(x[1]) || /^(main|Main)$/.test(x[2]) || a === 'cpp' && /template\s*<[^\n]*>\s*$/.test(m.slice(0, x.index))) continue; let d0 = 0; const P = [], t0 = x[3].trim(); if (t0 && t0 !== 'void') { let p = ''; for (const h of x[3]) { if (h === '<') d0++; else if (h === '>') d0--; if (h === ',' && !d0) { P.push(p); p = ''; } else p += h; } P.push(p); }
    const k = P.map(p => { p = p.replace(/=.*/, '').replace(/\bconst\b|[&]/g, '').trim(); const y = /^([\s\S]*?[\w>*\]])(?:\s+|(?<=\*)\s*|(?<=>)\s*|(?<=\])\s*)([A-Za-z_]\w*)\s*((?:\[[^\]]*\]\s*)*)$/.exec(p); return (y && !(/^(?:unsigned|long|short|struct)$/.test(y[1]) && /^(?:int|long|char|short|double)$/.test(y[2])) ? y[1].trim() + (y[3] ? '[]' : '') : p).replace(/\s*\*/g, ' *').replace(/\s+/g, ' ').trim(); }); const dq = P.findIndex(p => /=/.test(p));
    D.push({ n: x[2], i: x.index + x[0].indexOf(x[1]) + x[1].length, k, d: dq >= 0, mn: dq < 0 ? k.length : dq }); }
  return D;
}
const tsf = k => (k.length ? '_' + k.map(t => t.replace(/\*|\[\]/g, '_p').replace(/\bstd::/g, '').replace(/\W+/g, '_').replace(/_+$/, '').replace(/__+/g, '_')).join('_') : '_bez');
const put = (code, E) => { let o = '', p = 0; for (const [i, t] of E.sort((x, y) => x[0] - y[0])) { o += code.slice(p, i) + t; p = i + /^\w+/.exec(code.slice(i))[0].length; } return o + code.slice(p); };
// C++: inačica se bira po tipovima argumenata, od unutarnjih poziva prema vanjskima
const STD = { to_string: 'string', string: 'string', stoi: 'int', stol: 'long', stod: 'double', stof: 'float', floor: 'double', ceil: 'double', round: 'double', trunc: 'double', sin: 'double', cos: 'double', tan: 'double', exp: 'double', log: 'double', log10: 'double', fabs: 'double', fmod: 'double', int: 'int', double: 'double', float: 'float', char: 'char', bool: 'bool', long: 'long', rand: 'int', toupper: 'int', tolower: 'int', isdigit: 'int', isalpha: 'int' };
function ovc(code, m0, D, Q, nn) {
  for (const n of Q.keys()) if (new RegExp('template\\s*<[^\\n]*>\\s*[^\\n;{}()]*(?<!\\w)' + n + '\\s*\\(').test(m0)) fail('funkcija ' + n + ' postoji i kao predložak i kao obična funkcija, a to se zasad ne prevodi: daj im različite nazive');
  const up = new Map([...m0.matchAll(/\b(?:class|struct)\s+(\w+)\s*:\s*(?:public\s+)?(\w+)/g)].map(x => [x[1], x[2]])), G = new Map([...Q].map(([n, g]) => [n, [...g.values()].map(d => ({ k: d.k, mn: d.mn, nn: nn(d) }))]));
  // zapisi friend u klasi dobivaju isti naziv kao i funkcija
  const FR = []; for (const x of m0.matchAll(/(?<!\w)friend\s+(?=[^;{}()]*?[\s*&](\w+)\s*\(([^(){};]*)\)\s*[{;])/g)) if (Q.has(x[1])) { const a = x.index + x[0].length, d = defs(m0.slice(a, m0.indexOf(')', a) + 1).replace(/\s+/g, ' ') + ';', 'cpp')[0], g = d && [...Q.get(d.n).values()].find(y => y.k.join('|') === d.k.join('|')); if (g) FR.push([a + m0.slice(a).search(new RegExp('(?<!\\w)' + d.n + '\\s*\\(')), nn(g)]); }
  code = put(code, [...D.filter(d => Q.has(d.n)).map(d => [d.i, nn(d)]), ...FR]); const line = i => code.slice(0, i).split('\n').length, skip = new Set();
  for (let g = 0; g < 200; g++) {
    let e = null; try { e = self.ZKlase.typ(code); } catch { } if (!e) fail('preopterećene funkcije u ovom se programu ne mogu razlučiti: daj im različite nazive'); for (const k in STD) if (!e.FR.has(k)) e.FR.set(k, e.ty(STD[k]));
    const T = e.T, S = j => (T[j] ? T[j].s : ''), L = [];
    for (let j = 0; j < T.length; j++) if (T[j].k === 'id' && G.has(S(j)) && S(j + 1) === '(' && !/^(\.|->)$/.test(S(j - 1)) && !(S(j - 1) === '::' && j > 1 && T[j - 2].k === 'id')) { const w = e.BD.find(q => T[j].i > q.a && T[j].i < q.e); if (w && S(j - 1) !== '::' && w.c.M.some(x => x.n === S(j)) || [...e.C.values()].some(c => T[j].i > c.a && T[j].i < c.end && !w) || e.own.get(T[j].i) && e.own.get(T[j].i).fn) continue; L.push({ j, z: e.clo(T, j + 1) }); }
    if (!L.length) return code; const E = [];
    const typ = (a, b) => { let d = 0, q = -1, c = -1; for (let k = a; k <= b; k++) { const s = S(k); if ('([{'.includes(s)) d++; else if (')]}'.includes(s)) d--; else if (!d && s === '?' && q < 0) q = k; else if (!d && s === ':' && q >= 0 && c < 0) c = k; } if (q > 0 && c > 0) { const x = typ(q + 1, c - 1), y = typ(c + 1, b); return x && y && (x.k === 'dec' || y.k === 'dec') ? (x.k === 'dec' ? x : y) : x || y; }
      if (S(a) === '(' && e.clo(T, a) === b) return typ(a + 1, b - 1); if (S(a) === 'static_cast' && S(a + 1) === '<') { let k = a + 2; while (T[k] && S(k) !== '>') k++; return e.kind(e.ty(code.slice(T[a + 2].i, T[k].i))); }
      if (/^(max|min|abs)$/.test(S(a)) && S(a + 1) === '(' && e.clo(T, a + 1) === b) { const A = e.args(a + 1, b); return typ(...A[0]); }
      if (S(b) === ')') { let k = b, h = 0; for (; k > a; k--) { if (S(k) === ')') h++; else if (S(k) === '(' && !--h) break; } const f = S(k - 1), p = S(k - 2); if (p === '.' && k - 3 >= a) { const o = typ(a, k - 3); if (f === 'substr' && o) return { k: 'str' }; if (/^(at|front|back)$/.test(f) && o) { if (o.k === 'str') return { k: 'int', n: 'char' }; if (a === k - 3) { const v = e.own.get(T[a].i), y = v && e.dty(v); if (y && y.a) return e.kind({ ...y, a: y.a - 1 }); } } if (/^(find|compare)$/.test(f)) return { k: 'int', n: 'int' }; if (f === 'empty') return { k: 'int', n: 'bool' }; } }
      return e.aty(a, b); };
    const cost = (x, t) => { const q = e.kind(e.ty(t)); if (!q || !x) return 1; let c = e.fit(x, { ty: t }); if (c === Infinity && (x.k === 'ptr' || x.k === 'cls') && x.k === q.k) { let n = x.n, i = 1; while ((n = up.get(n)) && i < 30) { if (n === q.n) return i; i++; } } return c + (x.k === 'int' && q.k === 'int' && x.n !== q.n && q.n !== 'int' ? .5 : 0) + (x.k === 'dec' && x.n === 'float' && q.k === 'dec' && q.n !== x.n ? .1 : 0); };
    for (const { j, z } of L) { if (L.some(o => o.j > j && o.j < z)) continue; const A = e.args(j + 1, z), X = A.map(([a, b]) => typ(a, b)), n = S(j), C = G.get(n).filter(d => A.length >= d.mn && A.length <= d.k.length).map(d => ({ d, V: X.map((x, i) => cost(x, d.k[i])) })).filter(c => c.V.every(v => v < Infinity));
      // bolja je inačica kojoj nijedan argument nije lošiji, a barem jedan je bolji
      const best = C.filter(c => C.every(o => o === c || c.V.every((v, i) => v <= o.V[i]) && (c.V.some((v, i) => v < o.V[i]) || c.d.k.length < o.d.k.length))); if (best.length !== 1) throw new Error('redak ' + line(T[j].i) + ': ne može se odrediti koja se inačica funkcije ' + n + ' poziva: daj im različite nazive'); E.push([T[j].i, best[0].d.nn]); }
    if (!E.length) return code; code = put(code, E); void skip;
  }
  return code;
}
// natrag u jezik koji ima preopterećenje: zbroj_int_int → zbroj
function unovl(code, b) {
  const m = msk(code), D = defs(m, b), G = new Map(); for (const d of D) { const s = tsf(d.k); if (d.n.length > s.length && d.n.endsWith(s)) { const n = d.n.slice(0, -s.length); (G.get(n) || G.set(n, []).get(n)).push(d); } }
  let o = code; for (const [n, L] of G) { if (new Set(L.map(d => d.n)).size < 2 || new RegExp('(?<![\\w])' + n + '(?!\\w)').test(m)) continue; for (const q of new Set(L.map(d => d.n))) o = o.replace(new RegExp('(?<!\\w)' + q + '(?!\\w)', 'g'), n); }
  // Java i C# biraju drukčije od C++-a (zbroj(1.5, 2) u C++-u nije jednoznačan): tada ostaju zasebni nazivi
  if (o !== code && b === 'cpp') try { const c = run(o, true); if (c && c.code !== code) return code; } catch { return code; }
  return o;
}
// izvođenje C++-a: inačice s istim brojem parametara dobivaju zasebne nazive; back vraća prave nazive u poruke i tablicu
function run(code, strict) {
  const m = msk(code), D = defs(m, 'cpp'), G = new Map(); for (const d of D) { const g = G.get(d.n) || new Map(), k = d.k.join('|'), o = g.get(k); if (o) o.mn = d.mn = Math.min(o.mn, d.mn); else g.set(k, d); G.set(d.n, g); }
  const Q = new Map([...G].filter(([, g]) => { const L = [...g.values()].map(d => d.k.length); return new Set(L).size !== L.length || g.size > 1 && [...g.values()].some(d => d.d); })); if (strict) for (const [n, g] of G) if (g.size > 1) Q.set(n, g); if (!Q.size) return null;
  const nn = d => d.n + tsf(d.k), N = new Map(); for (const [n, g] of Q) for (const d of g.values()) N.set(nn(d), n); let c; try { c = ovc(code, m, D, Q, nn); } catch (e) { if (strict) throw e; return null; }
  const re = new RegExp('(?<!\\w)(?:' + [...N.keys()].sort((a, b) => b.length - a.length).join('|') + ')(?!\\w)', 'g'), back = x => (typeof x === 'string' ? x.replace(re, w => N.get(w)) : Array.isArray(x) ? x.map(back) : x && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'out' ? v : back(v)])) : x);
  return { code: c, back };
}
self.ZOvl = { msk, defs, tsf, put, ovc, unovl, run };
})();
