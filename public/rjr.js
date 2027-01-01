/* rjr.js – rječnik koji pamti redoslijed upisa (Python, JavaScript, LinkedHashMap).
   C++: mali predložak Rjecnik<K, V>; pseudokod: mapa<K, V, redom>; ostali jezici: njihov rječnik koji prolazi redom upisa.
   Između jezika putuje kao unordered_map<K, V> uz zastavicu self.__zbRd. */
(function () {
'use strict';
const I = '    ', COM = '// rječnik koji pamti redoslijed upisa', COE = '// dictionary that keeps the order of insertion';
const has = c => /\bstruct\s+Rjecnik\b/.test(c) && /\bRjecnik\s*<[^;]*>/.test(c);
const redom = c => /,\s*redom\s*>/iu.test(c);
const closeT = (s, i) => { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === '<') d++; else if (s[k] === '>' && !--d) return k; else if (/[;{}]/.test(s[k])) return -1; } return -1; };
const endB = (s, i) => { let d = 0, q = ''; for (let k = i; k < s.length; k++) { const h = s[k]; if (q) { if (h === '\\') k++; else if (h === q) q = ''; } else if (h === '"' || h === "'") q = h; else if (h === '{') d++; else if (h === '}' && !--d) return k; } return -1; };
const M = { // naredbe koje program koristi
  ref: [/\[/, 'V &operator[](const K &k)', ['int i = mjesto(k);', 'if (i < 0)', '{', I + 'parovi.push_back({k, V()});', I + 'i = parovi.size() - 1;', '}', 'return parovi[i].second;']],
  at: [/\.at\(/, 'V at(const K &k) const', ['return parovi[mjesto(k)].second;']],
  count: [/\.count\(/, 'int count(const K &k) const', ['return mjesto(k) >= 0 ? 1 : 0;']],
  insert: [/\.insert\(\{/, 'void insert(const pair<K, V> &p)', ['if (mjesto(p.first) < 0)', '{', I + 'parovi.push_back(p);', '}']],
  erase: [/\.erase\(/, 'int erase(const K &k)', ['int i = mjesto(k);', 'if (i < 0)', '{', I + 'return 0;', '}', 'parovi.erase(parovi.begin() + i);', 'return 1;']],
  clear: [/\.clear\(\)/, 'void clear()', ['parovi.clear();']],
  size: [/\.size\(\)/, 'int size() const', ['return parovi.size();']],
  empty: [/\.empty\(\)/, 'bool empty() const', ['return parovi.empty();']],
};
function klasa(code) {
  const F = [['int mjesto(const K &k) const', ['for (int i = 0; i < (int)parovi.size(); i++)', '{', I + 'if (parovi[i].first == k)', I + '{', I + I + 'return i;', I + '}', '}', 'return -1;']], ...Object.values(M).filter(x => x[0].test(code)).map(x => [x[1], x[2]])];
  return [COM, 'template <typename K, typename V>', 'struct Rjecnik', '{', I + 'vector<pair<K, V>> parovi;', ...F.flatMap(([h, B]) => ['', I + h, I + '{', ...B.map(x => I + I + x), I + '}']), '};'].join('\n');
}
/* C++ s unordered_map → Rjecnik */
function wrap(code) {
  let c = code.replace(/\bunordered_map(?=\s*<)/g, (w, i, s) => (/#\s*include\s*<$/.test(s.slice(0, i)) ? w : 'Rjecnik')); if (!/\bRjecnik\s*</.test(c)) return code;
  c = c.replace(/^[ \t]*#[ \t]*include[ \t]*<unordered_map>[ \t]*\n/gm, ''); if (!/(?<!unordered_|\w)map\s*</.test(c.replace(/#.*/g, ''))) c = c.replace(/^[ \t]*#[ \t]*include[ \t]*<map>[ \t]*\n/gm, '');
  if (!/#[ \t]*include[ \t]*<(?:vector|bits\/stdc\+\+\.h)>/.test(c)) { const x = [...c.matchAll(/^[ \t]*#[ \t]*include[^\n]*\n/gm)].pop(), p = x ? x.index + x[0].length : 0; c = c.slice(0, p) + '#include <vector>\n' + c.slice(p); }
  // početne vrijednosti: {{"a", 1}} → {{{"a", 1}}}
  for (let p = 0, x; (x = c.indexOf('Rjecnik<', p)) >= 0;) { const e = closeT(c, x + 7); p = x + 8; if (e < 0) continue; const y = /^(?:\s+\w+)?\s*=?\s*(?=\{)/.exec(c.slice(e + 1)); if (!y) continue; const a = e + 1 + y[0].length, z = endB(c, a); if (z < 0) continue; if (/^\{\s*\}$/.test(c.slice(a, z + 1)) || /^\{\s*\{\s*\{/.test(c.slice(a, z + 1))) continue; if (/^\{\s*\{/.test(c.slice(a, z + 1))) c = c.slice(0, a) + '{' + c.slice(a, z + 1) + '}' + c.slice(z + 1); }
  // petlje po imenu ili elementu: for (auto &p : d) → for (auto &p : d.parovi)
  const N = new Map(); for (const x of c.matchAll(/\bRjecnik</g)) { const e = closeT(c, x.index + 7), y = e > 0 && /^\s*&?\s*(\w+)\s*(?=[;=,(){[])/.exec(c.slice(e + 1)); if (y) N.set(y[1], c.slice(x.index, e + 1)); }
  c = c.replace(/(\bfor \([^;()]*? : )([A-Za-z_]\w*)((?:\.|->)[A-Za-z_]\w*)?(\[[^\]]*\])?(?=\))/g, (w, a, n, f, i) => { let t = N.get(f ? f.replace(/^\W+/, '') : n); if (t && i) { const q = t.slice(8, -1); let d = 0, k = 0; for (; k < q.length; k++) { if (q[k] === '<') d++; else if (q[k] === '>') d--; else if (q[k] === ',' && !d) break; } t = q.slice(k + 1).trim(); } return t && /^Rjecnik</.test(t) ? w + '.parovi' : w; });
  c = c.replace(/\b([A-Za-z_]\w*)\.(r?begin|r?end)\(\)/g, (w, n, f) => (N.has(n) ? n + '.parovi.' + f + '()' : w)).replace(/\(\*(\w+)\.parovi\.(r?)begin\(\)\)/g, '(*$1.parovi.$2begin())');
  const K = klasa(c), u = /^using namespace std;[ \t]*\n/m.exec(c), p = u ? u.index + u[0].length : 0; return c.slice(0, p) + '\n' + K + '\n' + (/^\n/.test(c.slice(p)) ? '' : '\n') + c.slice(p);
}
/* Rjecnik → unordered_map, bez predloška */
function unwrap(code) {
  const x = /(?:^[ \t]*\/\/[^\n]*\n)?^[ \t]*template\s*<[^>]*>\s*struct\s+Rjecnik\b\s*(?=\{)/m.exec(code); if (!x) return null; const z = endB(code, x.index + x[0].length); if (z < 0) return null; const sc = code.indexOf(';', z); if (!/\bparovi\s*;/.test(code.slice(x.index, z))) return null;
  let c = code.slice(0, x.index) + code.slice(sc + 1).replace(/^[ \t]*\n(?:[ \t]*\n)?/, '');
  for (let p = 0, x; (x = c.indexOf('Rjecnik<', p)) >= 0;) { const e = closeT(c, x + 7); p = x + 8; if (e < 0) continue; const y = /^(?:\s+\w+)?\s*=?\s*(?=\{)/.exec(c.slice(e + 1)); if (!y) continue; const a = e + 1 + y[0].length, z = endB(c, a); if (z > 0 && /^\{\s*\{\s*\{/.test(c.slice(a, z + 1))) c = c.slice(0, a) + c.slice(a, z + 1).replace(/^\{\s*/, '').replace(/\s*\}$/, '') + c.slice(z + 1); }
  c = c.replace(/\bRjecnik(?=\s*<)/g, 'unordered_map').replace(/= (\w+)\.parovi;/g, '= $1;').replace(/(\bvector<[^;\n]*>) (\w+) = (\w+);/g, (w, t, n, o) => (new RegExp('(?:Rjecnik|unordered_map)<[^;\\n]*>\\s*&?\\s*' + o + '\\b').test(c) ? t + ' ' + n + '(' + o + '.begin(), ' + o + '.end());' : w)).replace(/\.parovi\b/g, ''); const i = /^[ \t]*#[ \t]*include[^\n]*\n/m.exec(c), p = i ? i.index : 0; return c.slice(0, p) + '#include <unordered_map>\n' + c.slice(p);
}
/* izvođenje: početne vrijednosti upisuju se jedna po jedna, u istom retku */
function app(code) {
  const op = /operator\s*\[\s*\]/.test(code); let g = '', s = code; const spl = t => { const R = []; let d = 0, q = '', p = 0; for (let k = 0; k < t.length; k++) { const h = t[k]; if (q) { if (h === '\\') k++; else if (h === q) q = ''; } else if (h === '"' || h === "'") q = h; else if ('{([<'.includes(h)) d++; else if ('})]>'.includes(h)) d--; else if (h === ',' && !d) { R.push(t.slice(p, k).trim()); p = k + 1; } } if (t.slice(p).trim()) R.push(t.slice(p).trim()); return R; };
  const put = (n, t) => { t = t.trim().slice(1, -1).trim(); if (!/^\{/.test(t)) return ''; return spl(t.slice(1, endB(t, 0))).map((e, i) => { const [k, ...v] = spl(e.trim().slice(1, -1)), w = v.join(', '), L = n + '[' + k + ']', y = /^Rjecnik</.test(w) ? closeT(w, 7) : -1; if (y > 0) { const r = w.slice(y + 1).trim(); if (!op) return ' ' + n + '.parovi.push_back({' + k + ', ' + w.slice(0, y + 1) + '()});' + (r[0] === '{' ? put(n + '.parovi[' + i + '].second', r) : ''); return ' ' + L + ' = ' + w.slice(0, y + 1) + '();' + (r[0] === '{' ? put(L, r) : ''); } return op ? ' ' + L + ' = ' + w + ';' : ' ' + n + '.parovi.push_back({' + k + ', ' + w + '});'; }).join(''); };
  for (let p = 0, x; (x = s.indexOf('Rjecnik<', p)) >= 0;) { const e = closeT(s, x + 7); p = x + 8; if (e < 0) continue; const as = /(?:^|[;{}\n])[ \t]*([A-Za-z_][\w.]*) = $/.exec(s.slice(Math.max(0, x - 200), x)); if (as && /^\s*\{\s*\{/.test(s.slice(e + 1))) { const a = s.indexOf('{', e), z = endB(s, a), c = s.indexOf(';', z) + 1; if (z < 0 || s.slice(z + 1, c).trim() !== ';') continue; const nl = '\n'.repeat((s.slice(a, c).match(/\n/g) || []).length); s = s.slice(0, e + 1) + '();' + put(as[1], s.slice(a, z + 1)) + nl + s.slice(c); continue; } const y = /^\s+(\w+)\s*=?\s*(?=\{\s*\{)/.exec(s.slice(e + 1)); if (!y) continue; const a = e + 1 + y[0].length, z = endB(s, a); if (z < 0 || !/^\s*;/.test(s.slice(z + 1))) continue; let d = 0; for (let k = 0, q = ''; k < x; k++) { const h = s[k]; if (q) { if (h === '\\') k++; else if (h === q) q = ''; } else if (h === '"') q = h; else if (h === '/' && s[k + 1] === '/') k = s.indexOf('\n', k); else if (h === '{') d++; else if (h === '}') d--; }
    const t = put(y[1], s.slice(a, z + 1)), c = s.indexOf(';', z) + 1, nl = '\n'.repeat((s.slice(e + 1, c).match(/\n/g) || []).length); if (!d) g += t; s = s.slice(0, e + 1) + ' ' + y[1] + ';' + (d ? t : '') + nl + s.slice(c); p = e + 1; }
  s = s.replace(/(\bstruct\s+Rjecnik\s*\{)/, '$1 Rjecnik() { }'); return g ? s.replace(/\bmain\s*\([^()]*\)\s*\{/, w => w + g) : s;
}
/* ---------- zapisi: popis rječnika [{"ime": "Ana", "ocjena": 5}, …] u Pythonu → razred Zapis s poljima ---------- */
const maskP = s => s.replace(/#.*|([A-Za-z]{0,2})("{3}[\s\S]*?(?:"{3}|$)|'{3}[\s\S]*?(?:'{3}|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)/g, (m, p, q) => { const sp = x => x.replace(/[^\n]/g, ' '); if (q === undefined) return sp(m); if (!/f/i.test(p)) return p.replace(/./g, ' ') + '"' + sp(q.slice(1, -1)) + '"'; let o = '', d = 0; for (const c of m) { if (c === '{') { d++; o += ' '; } else if (c === '}') { d = Math.max(0, d - 1); o += ' '; } else o += d || c === '\n' ? c : ' '; } return o; });
const closeA = (m, i) => { let d = 0; for (; i < m.length; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i]) && --d === 0) return i; } return -1; };
const parts = (m, a, z, c) => { const R = []; let d = 0, p = a; for (let i = a; i < z; i++) { const h = m[i]; if ('([{'.includes(h)) d++; else if (')]}'.includes(h)) d--; else if (h === c && !d) { R.push([p, i]); p = i + 1; } } if (m.slice(p, z).trim()) R.push([p, z]); return R; };
const KEY = /^\s*(["'])([A-Za-z_]\w*)\1\s*$/, RES = /^(?:and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield|self|int|double|float|char|bool|string|new|delete|this|void|long|short|switch|case|default|struct|public|private|static|const|auto|using|namespace|operator|template|union|enum|goto|do|throw|final|boolean|byte|package|super|object|ref|out|params|var|let|function)$/;
function zapisi(src) {
  const m = maskP(src); if (!/\{/.test(m) || !/["']\s*\]|\.\s*get\s*\(/.test(src)) return null;
  // svi doslovni rječnici, od unutarnjih prema vanjskima
  const D = []; for (let i = m.indexOf('{'); i >= 0; i = m.indexOf('{', i + 1)) { const z = closeA(m, i); if (z < 0) return null; if (/[\w)\]]\s*$/.test(m.slice(0, i)) && !/\b(?:return|in|and|or|not|else|if)\s*$/.test(m.slice(0, i))) continue; const E = parts(m, i + 1, z, ',').map(([a, b]) => { const q = parts(m, a, b, ':'); return q.length >= 2 && !/\bfor\b/.test(m.slice(a, b)) ? { k: KEY.exec(src.slice(...q[0])), v: [q[1][0], b] } : null; }); if (E.some(e => !e)) continue; D.push({ a: i, z, E, rec: false }); }
  const at = a => D.find(d => d.a === a), kind = ([a, b]) => { while (/\s/.test(src[a])) a++; const t = src.slice(a, b).trim(), x = at(a); if (x) return x.cls ? 'C' + x.cls.id : 'd'; return /^[fr]?["']/.test(t) || /^(?:input|str)\s*\(/.test(t) ? 's' : /^-?\d|^(?:int|float|len|sum|round)\s*\(/.test(t) ? 'n' : /^(?:True|False)$/.test(t) ? 'b' : t[0] === '[' ? 'l' : ''; };
  const C = new Map(), cls = K => { const q = K.slice().sort().join(), c = C.get(q) || { id: C.size + 1, K, q }; C.set(q, c); return c; }, W = new Set();
  // jednostavna imena: x = {…}, x = {} pa x["ime"] = …
  const NM = d => (/(?:^|\n)[ \t]*([A-Za-z_]\w*)\s*=\s*$/.exec(m.slice(0, d.a)) || [])[1], lead = d => m.slice(0, d.a).replace(/\s+$/, ''), inL = d => { let k = 0; for (let i = d.a - 1; i >= 0; i--) { if (')]}'.includes(m[i])) k++; else if ('([{'.includes(m[i])) { if (k--) continue; return m[i] === '[' ? /(?:^|[=(,\[:{]|\breturn)\s*$/.test(m.slice(0, i)) : m[i] === '(' && /\.\s*(?:append|insert)\s*$/.test(m.slice(0, i)); } } return false; };
  const use = n => [...m.matchAll(new RegExp('(?<![\\w.])' + n + '\\s*\\[', 'g'))].map(x => { const o = x.index + x[0].length - 1, z = closeA(m, o); return { o, z, k: KEY.exec(src.slice(o + 1, z)) }; }), app = n => new RegExp('\\.\\s*(?:append|insert)\\s*\\((?:[^()\\n]*,)?\\s*' + n + '\\s*\\)').test(m) || new RegExp('=\\s*\\[[^\\]\\n]*(?<![\\w.])' + n + '\\s*[,\\]]').test(m);
  for (const d of D.slice().sort((x, y) => y.a - x.a)) {
    const n = NM(d); d.n = n; if (!d.E.length) { if (!n) continue; const U = use(n); if (!U.length || U.some(u => !u.k)) continue; const S = U.filter(u => /^\s*=(?!=)/.test(m.slice(u.z + 1))); const ks = S.map(u => { const e = m.indexOf('\n', u.z), a = u.z + 1 + m.slice(u.z + 1).indexOf('=') + 1; return kind([a, e < 0 ? m.length : e]); }); if (!S.length || !(app(n) || new Set(ks.filter(Boolean)).size > 1)) continue; const K = [...new Set(S.map(u => u.k[2]))]; d.emp = new Map(K.map(k => [k, ks[S.findIndex(u => u.k[2] === k)]])); d.cls = cls(K); continue; }
    if (d.E.some(e => !e.k || RES.test(e.k[2]))) continue; const ks = new Set(d.E.map(e => kind(e.v)).filter(Boolean)); if (!(ks.size > 1 || inL(d) || n && app(n))) continue; if (n && use(n).some(u => !u.k) || n && new RegExp('\\bin\\s+' + n + '\\b|(?<![\\w.])' + n + '\\s*\\.\\s*(?:items|keys|values)\\b').test(m)) continue; d.cls = cls(d.E.map(e => e.k[2]));
  }
  if (!C.size) return null; const L = [...C.values()], all = new Set(L.flatMap(c => c.K)), N0 = new Set(src.match(/\b[A-Za-z_]\w*/g)); let base = 'Zapis'; while (N0.has(base)) base += '_'; L.forEach((c, i) => { c.n = base + (i ? i + 1 : ''); c.X = new Map(); });
  // obični rječnici zadržavaju ["…"]
  const plain = new Set(D.filter(d => !d.cls && d.n).map(d => d.n)); for (const x of m.matchAll(/(?:^|\n)[ \t]*([A-Za-z_]\w*)\s*=\s*dict\s*\(/g)) plain.add(x[1]);
  const E = []; // [od, do, tekst]
  for (let i = m.indexOf('['); i >= 0; i = m.indexOf('[', i + 1)) { const p = m.slice(0, i); if (!/[\w\])]$/.test(p)) continue; const z = closeA(m, i), k = KEY.exec(src.slice(i + 1, z)); if (!k) continue; const nm = (/(?<![\w.])([A-Za-z_]\w*)$/.exec(p) || [])[1]; if (nm && plain.has(nm)) continue; if (/\bdel\s+[\w.\[\]" ]*$/.test(p)) return null;
    if (!all.has(k[2])) { if (!/^\s*=(?!=)/.test(m.slice(z + 1)) || L.length > 1 || RES.test(k[2])) return null; const e = m.indexOf('\n', z), a = z + 1 + m.slice(z + 1).indexOf('=') + 1; L[0].X.set(k[2], kind([a, e < 0 ? m.length : e])); all.add(k[2]); } E.push([i, z + 1, '.' + k[2]]); }
  for (const x of m.matchAll(/(?<![\w.])([A-Za-z_]\w*)((?:\[[^\[\]\n]*\])*)\s*\.\s*get\s*\(/g)) { if (plain.has(x[1])) continue; const o = x.index + x[0].length - 1, z = closeA(m, o), q = parts(m, o + 1, z, ','), k = q.length && KEY.exec(src.slice(...q[0])); if (k && all.has(k[2])) E.push([x.index + x[1].length + x[2].length, z + 1, '.' + k[2]]); }
  const df = k => ({ s: '""', b: 'False', l: '[]' }[k] || '0');
  const txt = (a, z) => { let o = '', p = a; for (const [x, y, t] of E.filter(e => e[0] >= a && e[1] <= z).sort((u, v) => u[0] - v[0])) { if (x < p) continue; o += src.slice(p, x) + (typeof t === 'string' ? t : t()); p = y; } return o + src.slice(p, z); };
  for (const d of D) if (d.cls) E.push([d.a, d.z + 1, () => d.cls.n + '(' + d.cls.K.map(k => (d.emp ? df(d.emp.get(k)) : (v => txt(v[0], v[1]).trim())(d.E.find(e => e.k[2] === k).v))).join(', ') + ')']);
  let body = txt(0, src.length); const mb = maskP(body), pr = L.length === 1 && D.some(d => d.cls && d.n && new RegExp('\\bprint\\s*\\(\\s*' + d.n + '\\s*\\)').test(mb)); if (pr) return null;
  const R = L.slice().sort((a, b) => b.id - a.id && a.id - b.id).map(c => 'class ' + c.n + ':\n' + I + 'def __init__(self, ' + c.K.join(', ') + '):\n' + c.K.map(k => I + I + 'self.' + k + ' = ' + k + '\n').join('') + [...c.X].map(([k, t]) => I + I + 'self.' + k + ' = ' + df(t) + '\n').join('') + '\n').join('');
  const h = /^(?:[ \t]*(?:#.*|(?:import|from)\s.*)?\n)*/.exec(body)[0]; return h + R + body.slice(h.length);
}
/* JavaScript: x["ime"] nad objektom { ime: "Ana", ocjena: 5 } → x.ime */
function polja(src) {
  const m = src.replace(/\/\/.*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, x => (x[0] === '/' ? ' '.repeat(x.length) : '"' + ' '.repeat(x.length - 2) + '"')), all = new Set(), plain = new Set();
  for (let i = m.indexOf('{'); i >= 0; i = m.indexOf('{', i + 1)) { const p = m.slice(0, i), z = closeA(m, i); if (z < 0) return null; if (!/[=(,\[:]\s*$|\breturn\s*$/.test(p)) continue; const n = (/\b(?:let|const|var)\s+(\w+)\s*=\s*$/.exec(p) || [])[1], E = parts(m, i + 1, z, ',').map(([a, b]) => /^\s*(?:([A-Za-z_]\w*)|(["'])([A-Za-z_]\w*)\2)\s*:([\s\S]*)$/.exec(src.slice(a, b))), kd = new Set(E.filter(Boolean).map(e => (/^\s*["'`]/.test(e[4]) ? 's' : /^\s*-?\d/.test(e[4]) ? 'n' : /^\s*\[/.test(e[4]) ? 'l' : ''))); if (!E.length || E.some(e => !e) || n && (kd.size < 2 || new RegExp('\\bin\\s+' + n + '\\b|Object\\.\\w+\\(\\s*' + n + '\\s*\\)|(?<![\\w.])' + n + '\\s*\\[\\s*[^"\\s]').test(m))) { if (n) plain.add(n); continue; } E.forEach(e => all.add(e[1] || e[3])); }
  if (!all.size) return null; let o = '', p = 0; for (const x of m.matchAll(/(?<=([\w\])]))\[\s*"\s*"\s*\]/g)) { const k = KEY.exec(src.slice(x.index + 1, x.index + x[0].length - 1)), nm = (/(?<![\w.])([A-Za-z_]\w*)$/.exec(m.slice(0, x.index)) || [])[1]; if (!k || !all.has(k[2]) || plain.has(nm)) continue; o += src.slice(p, x.index) + '.' + k[2]; p = x.index + x[0].length; } o += src.slice(p);
  return o.replace(/([{,]\s*)(["'])([A-Za-z_]\w*)\2(\s*:)/g, (w, a, q, k, b) => (all.has(k) && !plain.size ? a + k + b : w)) === src ? null : o.replace(/([{,]\s*)(["'])([A-Za-z_]\w*)\2(\s*:)/g, (w, a, q, k, b) => (all.has(k) && !plain.size ? a + k + b : w));
}
/* ---------- skup parova: set<pair<A, B>> u jezicima bez takvog skupa → poredani vector<pair<A, B>> i tri pomoćne funkcije ---------- */
const PSET = /(?<!\w)set\s*<\s*pair\s*<\s*([\w ]+?)\s*,\s*([\w ]+?)\s*>\s*>/, maskC = s => s.replace(/\/\/.*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, x => (/^["']/.test(x) ? x[0] + ' '.repeat(x.length - 2) + x[0] : x.replace(/[^\n]/g, ' ')));
function parovi(src) {
  let c = src, m = maskC(c); if (!PSET.test(m)) return null; const TY = [], N = new Map(), no = t => { throw new Error('skup parova: ' + t + ' se ne prevodi u druge jezike'); };
  const cut = (a, z, t) => { c = c.slice(0, a) + t + c.slice(z); m = maskC(c); };
  for (let x; (x = /\btypedef\s+(set\s*<\s*pair\s*<[^<>]*>\s*>)\s*(\w+)\s*;[ \t]*\n?|\busing\s+(\w+)\s*=\s*(set\s*<\s*pair\s*<[^<>]*>\s*>)\s*;[ \t]*\n?/.exec(m)); ) { const n = x[2] || x[3], t = x[1] || x[4]; cut(x.index, x.index + x[0].length, ''); c = c.replace(new RegExp('\\b' + n + '\\b', 'g'), t); m = maskC(c); }
  for (const x of m.matchAll(new RegExp(PSET.source, 'g'))) { const A = x[1].trim(), B = x[2].trim(); let t = TY.find(t => t.A === A && t.B === B); if (!t) TY.push(t = { A, B, i: TY.length ? TY.length + 1 : '' }); const y = /^\s*&?\s*(\w+)((?:\s*,\s*\w+)*)\s*(?=[;=,(){])/.exec(m.slice(x.index + x[0].length)); if (!y) { if (/^\s*[&)]?\s*$/.test(m.slice(x.index + x[0].length).split('\n')[0])) continue; no('ovakva uporaba'); } [y[1], ...y[2].split(',').map(q => q.trim()).filter(Boolean)].forEach(n => N.set(n, t)); }
  const par = s => { const w = s.trim(), k = /^(?:\{|make_pair\s*\(|pair\s*<[^<>]*>\s*[({])/.exec(w); if (k) { const mw = maskC(w), q = parts(mw, k[0].length, w.length - 1, ','); if (q.length !== 2) no('ovaj par'); return q.map(z => w.slice(...z).trim()); } if (!/^[\w.\->\[\]*]+$/.test(w)) no('izraz ' + w); return [w + '.first', w + '.second']; };
  // početne vrijednosti
  for (const [n, t] of N) for (let x; (x = new RegExp(PSET.source + '\\s*' + n + '\\s*=?\\s*\\{').exec(m)); ) { const o = x.index + x[0].length - 1, z = closeA(m, o), sc = m.indexOf(';', z), h = c.slice(x.index, o).replace(/\s*=?\s*$/, ''), ind = /[ \t]*$/.exec(c.slice(0, x.index))[0], E = parts(m, o + 1, z, ',').map(([a, b]) => { const w = c.slice(a, b).trim(); return /^\{/.test(w) ? parts(maskC(w), 1, w.length - 1, ',').map(q => w.slice(...q).trim()) : par(w); }); let d = 0; for (const h of m.slice(0, x.index)) d += h === '{' ? 1 : h === '}' ? -1 : 0; if (!d && E.length) no('globalni skup s početnim vrijednostima'); cut(x.index, sc + 1, h + ';' + E.map(e => '\n' + ind + n + '.insert({' + e.join(', ') + '});').join('')); void t; }
  const AL = [...N.keys()].join('|'); if (!AL) return null; const used = new Set(), R = '(?<![\\w])((?:[A-Za-z_]\\w*(?:\\.|->))*)(' + AL + ')';
  // prijepis u popis i par begin(), end() ostaju
  c = c.replace(new RegExp('^([ \\t]*)(vector<[^;\\n]*>) (\\w+)\\((' + AL + ')\\.rbegin\\(\\), \\4\\.rend\\(\\)\\);', 'gm'), (w, i, t, n, s) => i + t + ' ' + n + ' = ' + s + ';\n' + i + 'reverse(' + n + '.begin(), ' + n + '.end());').replace(new RegExp('^([ \\t]*vector<[^;\\n]*> \\w+)\\((' + AL + ')\\.begin\\(\\), \\2\\.end\\(\\)\\);', 'gm'), '$1 = $2;').replace(new RegExp('\\b(' + AL + ')\\.begin\\(\\), \\1\\.end\\(\\)', 'g'), '$1.be\u0001gin(), $1.end()');
  if (/\breverse\(/.test(c) && !/<algorithm>|<bits/.test(c)) c = c.replace(/^[ \t]*#[ \t]*include[^\n]*\n/m, w => w + '#include <algorithm>\n'); m = maskC(c);
  for (let g = 0; g < 999; g++) {
    const x = new RegExp(R + '\\s*\\.\\s*(insert|emplace|count|contains|find|erase|lower_bound|upper_bound|begin|rbegin|swap|merge|equal_range)\\s*\\(').exec(m.replace(/\u0001/g, ' ')); if (!x) break; const o = x.index + x[0].length - 1, z = closeA(m, o), a = c.slice(o + 1, z), t = N.get(x[2]), V = x[1] + x[2], f = (w, k) => { used.add(w + '|' + t.i); return 'skup_' + w + t.i + '(' + V + ', ' + k.join(', ') + ')'; };
    const before = m.slice(0, x.index), after = m.slice(z + 1);
    if (x[3] === 'insert' || x[3] === 'emplace') { if (!/^\s*;/.test(after)) no('rezultat naredbe insert'); const A = parts(maskC(a), 0, a.length, ',').map(q => a.slice(...q).trim()); if (x[3] === 'insert' && A.length !== 1) no('insert s iteratorima'); cut(x.index, z + 1, f('umetni', x[3] === 'emplace' && A.length === 2 ? A : par(a))); continue; }
    if (/^(?:count|contains)$/.test(x[3])) { cut(x.index, z + 1, f('ima', par(a))); continue; }
    if (x[3] === 'find') { const q = new RegExp('^\\s*([!=]=)\\s*' + V.replace(/[.>]/g, '\\$&') + '\\s*\\.\\s*end\\s*\\(\\s*\\)').exec(after); if (!q) no('find kao iterator'); cut(x.index, z + 1 + q[0].length, (q[1] === '==' ? '!' : '') + f('ima', par(a))); continue; }
    if (x[3] === 'erase') { if (/^\s*[\w.>-]+\s*\.\s*begin\s*\(\s*\)\s*$/.test(a)) { cut(x.index, z + 1, V + '.er\u0001ase(' + V + '.be\u0001gin())'); continue; } if (/^\s*(?:it\w*|prev\s*\(.*|--.*)\s*$/.test(a) || !/^\s*;/.test(after)) no('erase s iteratorom'); cut(x.index, z + 1, f('izbaci', par(a))); continue; }
    if (/^r?begin$/.test(x[3]) && !a.trim()) { const e = V + (x[3] === 'begin' ? '[0]' : '[' + V + '.size() - 1]'), s = /\*\s*$/.exec(before); if (s) { const p = /\(\s*\*\s*$/.exec(before), q = p && /^\s*\)/.exec(after); cut(p && q ? p.index : s.index, z + 1 + (p && q ? q[0].length : 0), e); continue; } const q = /^\s*->/.exec(after); if (q) { cut(x.index, z + 1 + q[0].length, e + '.'); continue; } }
    no(/begin/.test(x[3]) ? 'iterator' : 'naredba ' + x[3]);
  }
  c = c.replace(/\u0001/g, '').replace(new RegExp(PSET.source, 'g'), (w, A, B) => 'vector<pair<' + A + ', ' + B + '>>'); m = maskC(c);
  const H = []; for (const t of TY) { const P = (T, n) => (T === 'string' ? 'const string &' : T + ' ') + n, V = 'vector<pair<' + t.A + ', ' + t.B + '>>', has = w => used.has(w + '|' + t.i);
    if (has('umetni')) H.push('// skup parova: poredani popis bez ponavljanja\nvoid skup_umetni' + t.i + '(' + V + ' &v, ' + P(t.A, 'a') + ', ' + P(t.B, 'b') + ')\n{\n    int i = 0;\n    while (i < (int)v.size() && (v[i].first < a || (v[i].first == a && v[i].second < b)))\n    {\n        i++;\n    }\n    if (i == (int)v.size() || v[i].first != a || v[i].second != b)\n    {\n        v.insert(v.begin() + i, {a, b});\n    }\n}');
    if (has('ima')) H.push('bool skup_ima' + t.i + '(const ' + V + ' &v, ' + P(t.A, 'a') + ', ' + P(t.B, 'b') + ')\n{\n    for (int i = 0; i < (int)v.size(); i++)\n    {\n        if (v[i].first == a && v[i].second == b)\n        {\n            return true;\n        }\n    }\n    return false;\n}');
    if (has('izbaci')) H.push('void skup_izbaci' + t.i + '(' + V + ' &v, ' + P(t.A, 'a') + ', ' + P(t.B, 'b') + ')\n{\n    for (int i = 0; i < (int)v.size(); i++)\n    {\n        if (v[i].first == a && v[i].second == b)\n        {\n            v.erase(v.begin() + i);\n            return;\n        }\n    }\n}'); }
  if (!/#[ \t]*include[ \t]*<(?:vector|bits\/stdc\+\+\.h)>/.test(c)) c = c.replace(/^[ \t]*#[ \t]*include[^\n]*\n/m, w => w + '#include <vector>\n'); if (!/(?<!\w)set\s*</.test(m.replace(/#.*/g, ''))) c = c.replace(/^[ \t]*#[ \t]*include[ \t]*<set>[ \t]*\n/gm, '');
  const u = /^using namespace std;[ \t]*\n/m.exec(c), p = u ? u.index + u[0].length : 0; return c.slice(0, p) + (H.length ? '\n' + H.join('\n\n') + '\n' + (/^\n/.test(c.slice(p)) ? '' : '\n') : '') + c.slice(p);
}
self.ZRjr = { parovi, zapisi, polja, app, has, wrap, unwrap, redom, COM, COE };
if (!self.ZTranslate) return;
const t0 = self.ZTranslate.translate, MEM = new Map(), nrm = s => String(s).replace(/\s+$/, ''), L0 = l => ({ csharp: 'cs', javascript: 'js', python: 'py', 'c++': 'cpp', ps: 'pseudo', pseudokod: 'pseudo' }[l] || l), KL = self.ZKlase; let N = 0, N0z = false;
const viaZ = (z, a, b, F, G, r) => { let c = null; try { c = self.ZIzk.toCpp(z, a); } catch { /* dosadašnji put */ } return c === null ? t0(z, F, G, ...r) : b === 'cpp' ? c : self.ZTranslate.translate(c, 'cpp', G, ...r); };
if (KL) { const f = KL.forget; KL.forget = () => { f(); MEM.clear(); }; }
self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
  const a = L0(F), b = L0(G), src = String(code); if (a === b) return t0(code, F, G, ...r);
  const old = N ? undefined : MEM.get(b + '\u0001' + a + '\u0001' + nrm(src)); if (old !== undefined) return old;
  const u = a === 'cpp' && has(src) ? unwrap(src) : null, rd = u !== null || a === 'pseudo' && redom(src), was = self.__zbRd; if (rd) self.__zbRd = true; else if (!N) self.__zbRd = false;
  if (a === 'cpp' && PSET.test(src)) { const was = self.__zbRd; if (!N) self.__zbRd = false; const q = parovi(src.replace(/\bstd\s*::\s*/g, '')); if (q !== null) { N++; try { const o = self.ZTranslate.translate(q, F, G, ...r); if (N === 1) { if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(o), code); } return o; } finally { N--; self.__zbRd = was; } } }
  N++; let t, z = null; if (!N0z && /^(?:c|cpp|java|cs|pseudo)$/.test(b) && (a === 'py' || a === 'js')) { try { z = a === 'py' ? zapisi(src) : polja(src); } catch { z = null; } }
  if (z !== null) { N0z = true; try { const o = viaZ(z, a, b, F, G, r); if (N === 1) { if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(o), code); } N--; self.__zbRd = was; N0z = false; return o; } catch (e) { N0z = false; z = e; } }
  // Python ↔ JavaScript: zapisi kao objekti razreda samo kad izravni prijevod ne uspije
  const alt = !N0z && (a === 'py' && b === 'js' || a === 'js' && b === 'py') && /\{/.test(src) ? () => { let q = null; try { q = a === 'py' ? zapisi(src) : polja(src) || (/[{,]\s*\w+\s*:/.test(src) ? src : null); } catch { q = null; } if (q === null) return null; N0z = true; try { return viaZ(q, a, b, F, G, r); } catch { return null; } finally { N0z = false; } } : null;
  const keep = o => { if (N === 1) { if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(o), code); } return o; };
  try { t = t0(u !== null ? u : code, F, G, ...r); if (alt && b === 'py' && [...t.matchAll(/[{,]\s*"([A-Za-z_]\w*)"\s*:/g)].some(x => new RegExp('\\w\\.' + x[1] + '\\b(?!\\()').test(t))) { const o = alt(); if (o !== null) return keep(o); } }
  catch (e) { const o = alt && alt(); if (o) return keep(o); throw e; } finally { N--; self.__zbRd = was; }
  if (b === 'pseudo') t = t.replace(/^([ \t]*)znakovi (\w+) = &(\w+(?:->|\.)\w+);((?:\n\1[^\n]*)*)/gm, (w, i, n, e, B) => { const R = new RegExp('(?<![\\p{L}\\p{N}_.>])' + n + '(?![\\p{L}\\p{N}_])(?!\\[0\\](?!\\s*=[^=]))', 'u'); return !B || R.test(B) ? w : i + 'znak ' + n + ' = ' + e + ';' + B.replace(new RegExp('(?<![\\p{L}\\p{N}_.>])' + n + '\\[0\\]', 'gu'), n); });
  if (rd && b === 'cpp') t = wrap(t); if (rd && !N) { if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(t), code); } return t;
}, t0);
})();
