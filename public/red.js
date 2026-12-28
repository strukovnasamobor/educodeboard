/* red.js – queue, stack, priority_queue, deque, multiset i multimap: usporedbe za izvođenje i svođenje na vector za prijevod.
   Izvornik se pamti, pa povratak u C++ vraća isti program. */
(function () {
'use strict';
const mask = s => s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => (w[0] === '/' ? w.replace(/[^\n]/g, ' ') : w[0] + '\u0003'.repeat(Math.max(0, w.length - 2)) + w[0]));
const OP = { '(': ')', '[': ']', '{': '}' }, CL = { ')': 1, ']': 1, '}': 1 };
const endOf = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (OP[m[k]]) d++; else if (CL[m[k]] && !--d) return k; } return m.length - 1; };
const startOf = (m, i) => { let d = 0; for (let k = i; k >= 0; k--) { if (CL[m[k]]) d++; else if (OP[m[k]] && !--d) return k; } return 0; };
const closeT = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>') { if (!--d) return k; } else if (/[;{}]/.test(m[k])) return -1; } return -1; };
const split = (m, a, z, ang) => { const A = []; let d = 0, s = a; for (let k = a; k <= z; k++) { if (k === z || m[k] === ',' && !d) { if (m.slice(s, k).trim()) A.push([s, k]); s = k + 1; } else if (OP[m[k]] || ang && m[k] === '<') d++; else if (CL[m[k]] || ang && m[k] === '>') d--; } return A; };
const recv = (m, i) => { for (;;) { while (i > 0 && /[)\]]/.test(m[i - 1])) i = startOf(m, i - 1); while (i > 0 && /\w/.test(m[i - 1])) i--; if (m[i - 1] === '.') i--; else if (m.slice(i - 2, i) === '->') i -= 2; else return i; } };
const scopeEnd = (m, i) => { let d = 0; for (let k = i - 1; k >= 0; k--) { const c = m[k]; if (c === ')' || c === ']' || c === '}') d++; else if (c === '(' && !d) { const e = endOf(m, k); let b = e + 1; while (/\s/.test(m[b] || '') || m.startsWith('const', b)) b += m.startsWith('const', b) ? 5 : 1; if (m[b] === ':') b = m.indexOf('{', b); return m[b] === '{' ? endOf(m, b) : m.indexOf(';', b); } else if (c === '(' || c === '[') d--; else if (c === '{') { if (!d) return endOf(m, k); d--; } } return m.length; };
const ln = (c, i) => c.slice(0, i).split('\n').length;
const KN = 'queue|stack|priority_queue|deque|multiset|multimap|unordered_multiset|unordered_multimap', HAS = new RegExp('\\b(?:' + KN + ')\\s*<'), has = c => HAS.test(c) && HAS.test(mask(c).replace(/^[ \t]*#.*$/gm, ''));

/* ---------- usporedbe ----------
   struct Kraci { bool operator()(…) const {…} };  → bool Kraci(…) {…}
   bool operator<(const P &a, const P &b) {…} uz strukturu bez metoda → bool P::operator<(const P &b) const {…} */
function prep(code) {
  if (!/\boperator\b/.test(code)) return code; let m = mask(code); const put = (a, b, t) => { code = code.slice(0, a) + t + code.slice(b); m = mask(code); }, nl = s => s.replace(/[^\n]/g, '');
  for (let g = 0; g < 40; g++) {
    const x = /\b(?:struct|class)\s+(\w+)\s*\{\s*(?:public\s*:\s*)?((?:inline\s+)?bool\s+)operator\s*\(\s*\)\s*(?=\()/.exec(m); if (!x) break;
    const o = m.indexOf('{', x.index), z = endOf(m, o), p = x.index + x[0].length, q = endOf(m, p), b = /^\s*(?:const\s*)?(?:noexcept\s*)?\{/.exec(m.slice(q + 1)); if (!b) break;
    const bo = q + b[0].length, bz = endOf(m, bo), sc = /^\s*;/.exec(m.slice(z + 1)); if (m.slice(bz + 1, z).replace(/;/g, '').trim() || !sc) break;
    const n = x[1], t = nl(code.slice(x.index, p)) + 'bool ' + n + code.slice(p, q + 1) + nl(code.slice(q + 1, bo)) + code.slice(bo, bz + 1) + nl(code.slice(bz + 1, z + 1 + sc[0].length)); put(x.index, z + 1 + sc[0].length, t);
    code = code.replace(new RegExp('(?<![\\w.])' + n + '\\s*(?:\\(\\s*\\)|\\{\\s*\\})(?=\\s*\\))', 'g'), n); m = mask(code); // sort(…, Kraci())
  }
  for (let g = 0; g < 40; g++) {
    let hit = false; for (const x of m.matchAll(/\bbool\s+operator\s*(<=|>=|==|!=|<|>)\s*\(\s*const\s+(\w+)\s*&\s*(\w+)\s*,\s*const\s+\2\s*&\s*(\w+)\s*\)\s*\{/g)) {
      const s = new RegExp('\\b(?:struct|class)\\s+' + x[2] + '\\s*\\{').exec(m); if (!s || s.index > x.index) continue; const so = s.index + s[0].length - 1, sz = endOf(m, so); if (sz > x.index || /\(/.test(m.slice(so, sz))) continue;
      const o = x.index + x[0].length - 1, z = endOf(m, o), A = new RegExp('(?<![\\w.>])' + x[3] + '(\\s*\\.\\s*)?(?!\\w)', 'g'); let B = '', at = o; for (const y of m.slice(o, z + 1).matchAll(A)) { B += code.slice(at, o + y.index) + (y[1] ? 'this->' : '(*this)'); at = o + y.index + y[0].length; } B += code.slice(at, z + 1);
      put(x.index, z + 1, 'bool ' + x[2] + '::operator' + x[1] + '(const ' + x[2] + ' &' + x[4] + ') const' + (/\n\s*\{$/.exec(x[0]) || [' {'])[0].slice(0, -1) + B); put(sz, sz, ' bool operator' + x[1] + '(const ' + x[2] + ' &' + x[4] + ') const; '); hit = true; break;
    } if (!hit) break;
  }
  return code;
}

// auto [a, b] = q.front();  → auto a = q.front().first; auto b = q.front().second;  (sve: i za varijablu i funkciju)
function binds(code, all) {
  if (!/\bauto\s*&{0,2}\s*\[/.test(code)) return code;
  if (all) for (let g = 0, at = 0; g < 200; g++) { // for (auto [v, w] : g[u]) po vectoru parova (mape prevodi mapa.js)
    const { S, type, m } = lower(code, true), R = /\bfor\s*\(\s*(const\s+)?auto\s*(&{0,2})\s*\[\s*(\w+)\s*,\s*(\w+)\s*\]\s*:/g; R.lastIndex = at; const x = R.exec(m); if (!x) break; at = x.index + 3;
    const p = m.indexOf('(', x.index), z = endOf(m, p), t = type(code.slice(x.index + x[0].length, z), x.index, S), q = t && parse(t), e = q && !/map$/.test(q.k) && q.a[0] && parse(q.a[0]); if (!e || e.k !== 'pair') continue;
    let b = z + 1; while (/\s/.test(m[b] || '')) b++; const blk = m[b] === '{', stmt = i => { while (/\s/.test(m[i] || '')) i++; if (m[i] === '{') return endOf(m, i); const h = /^(?:if|for|while)\s*\(/.exec(m.slice(i)); if (h) { let k = stmt(endOf(m, i + h[0].length - 1) + 1); const l = /^\s*else\b/.exec(m.slice(k + 1)); if (h[0].startsWith('if') && l) k = stmt(k + 1 + l[0].length); return k; } return m.indexOf(';', i); }, ze = blk ? endOf(m, b) : stmt(b);
    let r = 'par'; while (new RegExp('\\b' + r + '\\b').test(m)) r += '2'; const am = x[2] === '&' && !x[1] ? ' &' : ' ', D = e.a[0] + am + x[3] + ' = ' + r + '.first; ' + e.a[1] + am + x[4] + ' = ' + r + '.second;';
    code = code.slice(0, x.index) + 'for (' + (x[1] || '') + 'auto ' + x[2] + r + ' :' + code.slice(x.index + x[0].length, z + 1) + (blk ? code.slice(z + 1, b + 1) + ' ' + D + code.slice(b + 1) : ' { ' + D + ' ' + code.slice(b, ze + 1) + ' }' + code.slice(ze + 1));
  }
  const { S, type, m } = lower(code, true), E = [];
  for (const x of m.matchAll(/\b(?:const\s+)?auto\s*(&{0,2})\s*\[\s*(\w+)\s*,\s*(\w+)\s*\]\s*=\s*([^;]*);/g)) {
    const ex = code.slice(x.index + x[0].length - 1 - x[4].length, x.index + x[0].length - 1).trim(), t = type(ex, x.index, S), q = t && parse(t); if (!q || q.k !== 'pair') continue; const el = /\]$|(?:\.|->)\s*(?:front|back|top|at)\s*\([^()]*\)$/.test(ex), fn = !el && /\)$/.test(ex); if (!el && !all) continue;
    const u = n => { let r = n; while (new RegExp('\\b' + r + '\\b').test(m)) r += '2'; return r; }, r = fn ? u('par') : ex, am = x[1] === '&' ? ' &' : ' ', T = i => (all ? q.a[i] : 'auto'); E.push([x.index, x.index + x[0].length, (fn ? t + ' ' + r + ' = ' + ex + '; ' : '') + T(0) + am + x[2] + ' = ' + r + '.first; ' + T(1) + am + x[3] + ' = ' + r + '.second;']);
  }
  for (const [a, b, t] of E.reverse()) code = code.slice(0, a) + t + code.slice(b); return code;
}
// struktura s metodama, a bez konstruktora: Posao{"a", 1} → Posao("a", 1) uz dodani konstruktor (samo za prijevod)
function ctors(code) {
  let m = mask(code); for (const n of new Set([...m.matchAll(/\bstruct\s+(\w+)\s*\{/g)].map(x => x[1]))) {
    const x = new RegExp('\\bstruct\\s+' + n + '\\s*\\{').exec(m), o = x.index + x[0].length - 1, z = endOf(m, o), B = m.slice(o + 1, z); if (!/\)\s*(?:const\s*)?[{;]/.test(B) || new RegExp('(?<![\\w])~?' + n + '\\s*\\(').test(B) || /\b(?:private|protected|virtual)\b/.test(B)) continue;
    const L = '(?<![\\w~])' + n + '\\s*(?:\\{|\\w+\\s*=?\\s*\\{)', cn = '\\b(?:vector|queue|stack|deque|priority_queue|array|list)\\s*<\\s*' + n + '\\b'; if (!new RegExp('(?<!struct\\s+)' + L).test(m) && !(new RegExp(cn).test(m) && /\(\s*\{|\{\s*\{/.test(m))) continue;
    const F = []; let k = o + 1, ok = true; while (k < z) { while (/[\s;]/.test(m[k] || '') && k < z) k++; if (k >= z) break; let e = k; while (e < z && !/[;{(]/.test(m[e])) e++; if (m[e] === ';') { const y = /^((?:[\w:]+\s*(?:<[^;]*>)?\s*?)+?\s*\**)\s*((?:\w+\s*,\s*)*\w+)$/.exec(code.slice(k, e).trim()); if (!y || /=/.test(m.slice(k, e)) || /^static\b/.test(y[1])) { ok = false; break; } for (const v of y[2].split(',')) F.push([y[1].trim(), v.trim()]); k = e + 1; } else { if (m[e] === '(') e = m.indexOf('{', endOf(m, e)); const s = m.indexOf(';', k); if (e < 0) { ok = false; break; } k = s > 0 && s < e ? s + 1 : endOf(m, e) + 1; } }
    if (!ok || !F.length) continue; const put = (a, b, t) => { code = code.slice(0, a) + t + code.slice(b); m = mask(code); };
    const rest = () => mask(code).slice(0, x.index) + ' '.repeat(z + 1 - x.index) + mask(code).slice(z + 1), R0 = rest(); let q; const df = new RegExp('(?<![\\w<])' + n + '\\s+\\w+\\s*(?:[;,]|\\[)|<\\s*' + n + '\\s*>\\s*\\w+\\s*\\(|(?<!\\w)' + n + '\\s*\\{\\s*\\}').test(R0);
    const par = a => a + 1; void par; const rx = new RegExp('(?<![\\w~<])' + n + '(\\s*\\{|(\\s+\\w+)\\s*=?\\s*\\{)(?!\\s*\\{)');
    const it = (a, pre) => { const e = endOf(m, a); put(e, e + 1, ')'); put(a, a + 1, pre + '('); };
    for (let g = 0; g < 3000 && (q = rx.exec(rest())); g++) { const a = q.index + q[0].length - 1, e = endOf(m, a), em = !m.slice(a + 1, e).trim(); if (q[2]) { if (em) put(q.index, e + 1, n + q[2]); else { put(e, e + 1, ')'); put(q.index, a + 1, n + q[2] + '('); } } else it(a, ''); }
    // {…} kao element: v = {{…}, {…}}, v.push_back({…}), v.insert(…, {…})
    for (const y of [...m.matchAll(/([(,{]\s*)\{/g)].reverse()) { const a = y.index + y[0].length - 1; if (a > x.index && a < z) continue; const S = lower(code, true), open = y[1][0] === ',' ? (() => { let d = 0; for (let j = y.index - 1; j >= 0; j--) { if (CL[m[j]]) d++; else if (OP[m[j]]) { if (!d) return j; d--; } } return -1; })() : y.index; if (open < 0) continue; let ty = null; const h = m.slice(0, open);
      if (m[open] === '{') { const w = new RegExp(cn + '[^;(){}]*>\\s*\\w+\\s*=?\\s*$').exec(h); ty = w && n; } else { const w = /(?:\.|->)\s*(?:push_back|push|insert|push_front|emplace_back)\s*$/.exec(h); if (w) { const r = recv(m, w.index), t = S.type(code.slice(r, w.index), r, S.S); ty = t && parse(t).a[0]; } } if (ty === n) it(a, n); }
    const I = (/\n([ \t]*)\S/.exec(code.slice(o, z)) || [0, '    '])[1], C = I + n + '(' + F.map(f => f[0] + (/\*$/.test(f[0]) ? '' : ' ') + f[1]).join(', ') + ') : ' + F.map(f => f[1] + '(' + f[1] + ')').join(', ') + ' {}\n'; const at = code.indexOf('\n', o) + 1; if (!at || at > z) continue; let p = at; for (const l of code.slice(at, z).split('\n')) { if (/^\s*[^(){}]*;\s*(?:\/\/.*)?$/.test(l)) p += l.length + 1; else break; } put(p, p, (df ? I + n + '() {}\n' : '') + C);
  } return code;
}
// uvoz iz Pythona i Jave: s = [x for x in s if x != 3], s.removeAll(Collections.singleton(3))
function uvoz(code, l) {
  if (l === 'py') return code.replace(/^([ \t]*)([\w.]+)(\[:\])?[ \t]*=[ \t]*\[[ \t]*(\w+)[ \t]+for[ \t]+\4[ \t]+in[ \t]+\2[ \t]+if[ \t]+([^\n]*)\][ \t]*$/gm, (w, i, r, s, v, c) => { if (/["'#\[]|\bfor\b/.test(c.replace(/"\w*"|'\w*'/g, ''))) return w; const k = ['i', 'j', 'k', 'ii'].find(n => !new RegExp('\\b' + n + '\\b').test(c) && !new RegExp('\\b' + n + '\\b').test(code)) || 'indeks', at = c.replace(new RegExp('(?<![\\w.])' + v + '\\b', 'g'), () => r + '[' + k + ']'), y = /^([^=!<>]+?)\s*!=\s*([^=!<>]+)$/.exec(at); return i + 'for ' + k + ' in range(len(' + r + ') - 1, -1, -1):\n' + i + '    if ' + (y && !/\b(?:and|or|not)\b/.test(at) ? y[1] + ' == ' + y[2] : 'not (' + at + ')') + ':\n' + i + '        del ' + r + '[' + k + ']'; });
  if (l === 'js') return code.replace(/^([ \t]*)([\w.]+)\s*=\s*\2\.filter\(\s*\(?(\w+)\)?\s*=>\s*([^\n]*)\);?[ \t]*$/gm, (w, i, r, v, c) => { if (/[\[`{]|\b(?:filter|map)\b/.test(c.replace(/"\w*"|'\w*'/g, ''))) return w; const k = ['i', 'j', 'k', 'ii'].find(n => !new RegExp('\\b' + n + '\\b').test(c)) || 'indeks', at = c.replace(new RegExp('(?<![\\w.])' + v + '\\b', 'g'), () => r + '[' + k + ']'), y = /^([^=!<>&|]+?)\s*!==?\s*([^=!<>&|]+)$/.exec(at); return i + 'for (let ' + k + ' = ' + r + '.length - 1; ' + k + ' >= 0; ' + k + '--) {\n' + i + '    if (' + (y ? y[1] + ' == ' + y[2] : '!(' + at + ')') + ') ' + r + '.splice(' + k + ', 1);\n' + i + '}'; });
  if (l === 'java') return code.replace(/\.removeAll\(\s*(?:java\.util\.)?Collections\.singleton\(((?:[^()]|\([^()]*\))*)\)\s*\)/g, (w, e) => { const v = /\bx\b/.test(e) ? 'el' : 'x'; return '.removeIf(' + v + ' -> ' + (/^\s*"/.test(e) ? v + '.equals(' + e.trim() + ')' : v + ' == ' + e.trim()) + ')'; });
  return code;
}

/* ---------- svođenje na vector ---------- */
// 'map<string, queue<int>>' → { k: 'map', a: ['string', 'queue<int>'] }
const parse = t => { t = t.trim().replace(/^const\s+/, '').replace(/^std\s*::\s*/, '').replace(/\s*[&]\s*$/, ''); const m = /^(\w+)\s*</.exec(t); return m && t.endsWith('>') ? { k: m[1], a: split(t, m[0].length, t.length - 1, true).map(([p, q]) => t.slice(p, q).trim()) } : { k: t, a: [] }; };
const MULT = /^(?:unordered_)?multi/, ADP = new RegExp('^(?:' + KN + ')$');
function conv(t) { return t.replace(/\bstd\s*::\s*(?=\w+\s*<)/g, '').replace(new RegExp('\\b(' + KN + ')\\s*<', 'g'), '$1<').replace(/^[\s\S]*$/, s => { for (let g = 0; g < 60; g++) { const x = new RegExp('\\b(' + KN + ')<').exec(s); if (!x) break; const o = x.index + x[0].length - 1, z = closeT(s, o), A = split(s, o + 1, z, true).map(([p, q]) => s.slice(p, q).trim()); s = s.slice(0, x.index) + (/multimap$/.test(x[1]) ? 'vector<pair<' + A[0] + ', ' + A[1] + '>>' : 'vector<' + A[0] + '>') + s.slice(z + 1); } return s; }); }
function lower(code, api) {
  const bad = (msg, i) => { throw new Error(msg + (i === undefined ? '' : ' (redak ' + ln(code, i) + ')')); };
  let m = mask(code); const put = (a, b, t) => { code = code.slice(0, a) + t + code.slice(b); m = mask(code); };
  // using Red = queue<int>; typedef queue<int> Red;
  for (let x; (x = new RegExp('\\b(?:using\\s+(\\w+)\\s*=\\s*((?:std\\s*::\\s*)?(?:' + KN + ')\\s*<[^;]*>)\\s*;|typedef\\s+((?:std\\s*::\\s*)?(?:' + KN + ')\\s*<[^;]*>)\\s*(\\w+)\\s*;)[ \\t]*\\n?').exec(m)); ) { const n = x[1] || x[4], t = x[2] || x[3]; put(x.index, x.index + x[0].length, ''); const L = [...m.matchAll(new RegExp('(?<![\\w.])' + n + '\\b', 'g'))].reverse(); for (const y of L) code = code.slice(0, y.index) + t + code.slice(y.index + n.length); m = mask(code); }
  const user = new Set([...m.matchAll(/\b(?:struct|class)\s+(\w+)/g)].map(x => x[1])), ptrs = t => /\*\s*$/.test(t);
  const dt = t => user.has(t) && new RegExp('~\\s*' + t + '\\s*\\(').test(m), LT = t => user.has(t); // klasa: umeće se usporedbom <
  /* deklaracije: { n, i, e, t, at (član klase), o (kraj imena) } */
  const TYR = new RegExp('\\b(?:std\\s*::\\s*)?(?:' + KN + '|vector|array|list|map|unordered_map|set|unordered_set|pair)\\s*<', 'g');
  function decls() {
    const D = [], F = new Map(), CR = [...m.matchAll(/\b(?:struct|class)\s+\w+[^;(){}]*\{/g)].map(x => [x.index + x[0].length - 1, endOf(m, x.index + x[0].length - 1)]); let last = -1;
    for (const x of m.matchAll(TYR)) { if (x.index < last || /#[^\n]*$/.test(m.slice(0, x.index))) continue; const z = closeT(m, x.index + x[0].length - 1); if (z < 0) continue; last = z; const t = code.slice(x.index, z + 1); let k = z + 1; if (/^\s*::/.test(m.slice(k))) continue;
      for (;;) { const q = /^\s*([&*]*)\s*(?:const\s+)?(\w+)\s*/.exec(m.slice(k)); if (!q || /^(?:operator)$/.test(q[2])) break; const i = k + q[0].lastIndexOf(q[2]), o = i + q[2].length; k += q[0].length;
        if (m[k] === '(' && /^\(\s*(?:\)|(?:const\s+)?(?:std\s*::\s*)?(?:int|double|float|char|bool|string|long|auto|vector|map|set|pair|queue|stack|deque|priority_queue|multi\w+|[A-Z]\w*)\b\s*(?:<[^;(){}]*>\s*)?[&*]?\s*\w+(?:\s*[,)=]|\[))/.test(m.slice(k)) && /^\s*(?:const\s*)?[{;]/.test(m.slice(endOf(m, k) + 1))) { F.set(q[2], t); break; }
        D.push({ n: q[2], i, e: scopeEnd(m, i), t, at: CR.some(c => c[0] < i && scopeEnd(m, i) === c[1]), o, s: x.index, ptr: q[1].includes('*') });
        let d = 0; for (; k < m.length; k++) { if (OP[m[k]]) d++; else if (CL[m[k]]) { if (!d) break; d--; } else if (!d && /[,;:]/.test(m[k])) break; } if (m[k] !== ',') break; k++; if (/^\s*(?:const\s+)?(?:std\s*::\s*)?\w+\s*(?:<[^;(){}]*>)?\s*[&*]*\s+[&*]*\w/.test(m.slice(k))) break; }
    }
    const S = { D, F }; for (const x of m.matchAll(/\bfor\s*\(\s*(?:const\s+)?auto\s*&{0,2}\s*(\w+)\s*:/g)) { const p = m.indexOf('(', x.index), z = endOf(m, p), t = type(code.slice(x.index + x[0].length, z), x.index, S), q = t && parse(t), e = q && elem(q); if (e) D.push({ n: x[1], i: x.index + x[0].lastIndexOf(x[1]), e: scopeEnd(m, x.index + x[0].lastIndexOf(x[1])), t: e }); }
    for (const x of m.matchAll(/\bauto\s*&?\s*(\w+)\s*=\s*([^;]*);/g)) { const t = type(x[2], x.index, S); if (t) { const i = x.index + x[0].indexOf(x[1], 4); D.push({ n: x[1], i, e: scopeEnd(m, i), t }); } }
    return S;
  }
  const elem = q => (/map$/.test(q.k) ? 'pair<' + q.a[0] + ', ' + q.a[1] + '>' : q.a[0]);
  // tip izraza; null ako nije spremnik
  function type(x, at, S) {
    x = x.trim(); let k = x.length; const P = []; for (;;) { while (k > 0 && /\s/.test(x[k - 1])) k--; if (x[k - 1] === ']') { const a = startOf(mask(x), k - 1); P.push('['); k = a; } else break; }
    let r = x.slice(0, k), t = null, y; if ((y = /^\(\s*\*\s*(\w+)\s*\)$/.exec(r))) r = y[1]; else if (/^\(\s*[\s\S]*\)$/.test(r) && startOf(mask(r), r.length - 1) === 0) return null;
    if (/\)$/.test(r)) { const a = startOf(mask(r), r.length - 1), h = r.slice(0, a).trim(); y = /(?:^|\.|->)\s*(\w+)$/.exec(h); if (!y) return null; if (/^(?:front|back|top|at)$/.test(y[1])) { const b = type(h.slice(0, y.index), at, S); if (!b) return null; const q = parse(b); t = /map$/.test(q.k) ? q.a[1] : elem(q); } else t = S.F.get(y[1]) || null; }
    else if ((y = /(\w+)$/.exec(r))) { const mem = /(?:\.|->)\s*$/.test(r.slice(0, y.index)), q0 = mem && /(?:^|[^\w])(\w+)\s*(?:\.|->)\s*(first|second)$/.exec(r); if (q0) { const b = type(r.replace(/\s*(?:\.|->)\s*(first|second)$/, ''), at, S), q = b && parse(b); if (!q || q.k !== 'pair') return null; t = q.a[q0[2] === 'first' ? 0 : 1]; } else { const L = S.D.filter(d => d.n === y[1] && (mem ? d.at : d.i <= at && at <= d.e)).sort((a, b) => b.i - a.i); t = (L[0] || (mem ? null : S.D.find(d => d.n === y[1] && d.at)) || {}).t || null; } }
    for (const p of P) { if (!t || !p) return null; const q = parse(t); t = /map$/.test(q.k) ? q.a[1] : q.a[0]; } return t && /</.test(t) ? t : null;
  }
  if (api) return { S: decls(), type, m };
  // pomoćne funkcije: ime → [prethodno potreban tip, tekst]
  const H = new Map(), used = new Set(m.match(/\b\w+\b/g) || []);
  const helper = (base, key, T, f) => { const k = base + '|' + key; if (!H.has(k)) { let n = base, i = 2; while (used.has(n)) n = base + i++; used.add(n); H.set(k, { n, T, x: f(n) }); } return H.get(k).n; };
  const cmpOf = (q, a) => { const c = q.k === 'priority_queue' ? q.a[2] : /multimap$/.test(q.k) ? q.a[2] : q.a[1]; if (!c || /^(?:std\s*::\s*)?less\s*</.test(c)) return ''; if (/^(?:std\s*::\s*)?greater\s*</.test(c)) return '>'; if (/^\w+$/.test(c)) return c; return bad(q.k + ': ta se usporedba ne prevodi; koristi strukturu s operatorom ()', a); };
  const less = (c, x, y) => (!c ? x + ' < ' + y : c === '>' ? x + ' > ' + y : c + '(' + x + ', ' + y + ')');
  const par = (T, n) => (/^(?:int|double|float|char|bool|long|short|unsigned)\b/.test(T) || ptrs(T) ? T.replace(/\s*\*$/, ' *') + (ptrs(T) ? '' : ' ') + n : 'const ' + T + ' &' + n);
  const put1 = (q, a) => { // umetanje na mjesto po redu: priority_queue ispred jednakih, multiset iza njih
    const T = conv(q.a[0]), c = cmpOf(q, a), pq = q.k === 'priority_queue'; return helper(pq ? 'dodajPoPrioritetu' : 'dodajPoRedu', T + c, T, n => ['void ' + n + '(vector<' + T + '> &v, ' + (ptrs(T) ? T : T + ' ') + 'x)', '{', '    int i = 0;', '    while (i < v.size() && ' + (pq ? less(c, 'v[i]', 'x') : '!(' + less(c, 'x', 'v[i]') + ')') + ')', '    {', '        i++;', '    }', '    v.insert(v.begin() + i, x);', '}']); };
  const mm = (q, w, a) => { // multimap: vector parova poredan po ključu
    const K = conv(q.a[0]), V = conv(q.a[1]), un = /^unordered/.test(q.k), c = cmpOf(q, a), T = K + ' ' + V, P = 'vector<pair<' + K + ', ' + V + '>> &m', kp = par(K, 'k'), U = [K, V].find(t => user.has(t.replace(/\s*\*$/, ''))) || K; if (user.has(K)) bad('multimap s ključem tipa ' + K + ' se ne prevodi', a);
    const lp = (cond, ret) => ['{', '    int i = 0;', '    while (i < m.size() && ' + cond + ')', '    {', '        i++;', '    }', '    return i;', '}'], first = less(c, 'm[i].first', 'k'), after = '!(' + less(c, 'k', 'm[i].first') + ')';
    if (w === 'add') return helper('dodajPoKljucu', T + c, U, n => ['void ' + n + '(' + P + ', ' + kp + ', ' + par(V, 'v') + ')', '{', '    int i = 0;', '    while (i < m.size() && ' + after + ')', '    {', '        i++;', '    }', '    m.insert(m.begin() + i, {k, v});', '}']);
    if (w === 'lo') return helper('prviSKljucem', T + c, U, n => ['int ' + n + '(' + P + ', ' + kp + ')', ...lp(first)]); if (w === 'hi') return helper('izaKljuca', T + c, U, n => ['int ' + n + '(' + P + ', ' + kp + ')', ...lp(after)]);
    if (w === 'find') return helper('nadiKljuc', T, U, n => ['int ' + n + '(' + P + ', ' + kp + ')', ...lp('m[i].first != k')]);
    if (w === 'count') return helper('brojSKljucem', T, U, n => ['int ' + n + '(' + P + ', ' + kp + ')', '{', '    int broj = 0;', '    for (int i = 0; i < m.size(); i++)', '    {', '        if (m[i].first == k)', '        {', '            broj++;', '        }', '    }', '    return broj;', '}']);
    return helper('izbrisiKljuc', T, U, n => ['void ' + n + '(' + P + ', ' + kp + ')', '{', '    int i = 0;', '    while (i < m.size())', '    {', '        if (m[i].first == k)', '        {', '            m.erase(m.begin() + i);', '        }', '        else', '        {', '            i++;', '        }', '    }', '}']); };
  const sortS = (R, q, a) => { const c = cmpOf(q, a), T = conv(q.a[0]); return 'sort(' + R + '.begin(), ' + R + '.end()' + (c === '>' ? ', greater<' + T + '>()' : c ? ', ' + c : '') + ');'; };
  const pairOf = (s, a) => { const w = s.trim(), k = mask(w); let y; if (/^\{/.test(w) && endOf(k, 0) === w.length - 1) { const A = split(k, 1, w.length - 1); if (A.length === 2) return A.map(([p, q]) => w.slice(p, q).trim()); } if ((y = /^(?:std\s*::\s*)?(?:make_pair|pair\s*<[^()]*>)\s*[({]/.exec(k))) { const o = y[0].length - 1, A = split(k, o + 1, endOf(k, o)); if (A.length === 2) return A.map(([p, q]) => w.slice(p, q).trim()); } if (/^[\w.\[\]]+$/.test(w)) return [w + '.first', w + '.second']; return bad('multimap: taj se oblik naredbe insert ne prevodi', a); };
  const val = (T, A) => (A.length === 1 && !(user.has(T) && /^\{/.test(A[0])) ? A[0] : user.has(T) ? T + '(' + (A.length === 1 ? A[0].slice(1, -1) : A.join(', ')) + ')' : '{' + A.join(', ') + '}');
  // struktura bez konstruktora ostaje {…}
  const vl = (T, A) => (user.has(T) && !new RegExp('(?<![\\w~])' + T + '\\s*\\([^;{}]*\\)\\s*(?::[^;{}]*)?[{;]').test(m) ? (A.length === 1 && !/^\{/.test(A[0]) ? A[0] : T + (A.length === 1 ? A[0] : '{' + A.join(', ') + '}')) : val(T, A));

  const plain = T => { const x = new RegExp('\\bstruct\\s+' + T + '\\s*\\{').exec(m); return !!x && !/\(/.test(m.slice(x.index, endOf(m, x.index + x[0].length - 1))); };
  // struktura bez metoda kao argument: Pacijent novi = {"Ana", 2}; dodaj(red, novi);
  const put1c = (q, a, R, A) => { const T = q.a[0], f = put1(q, a), v = vl(T, A); if (!plain(T) || !v.startsWith(T + '{')) return [f + '(' + R + ', ' + v + ');']; let n = 'novi', i = 2; while (used.has(n)) n = 'novi' + i++; used.add(n); return [T + ' ' + n + ' = ' + v.slice(T.length) + ';', f + '(' + R + ', ' + n + ');']; };
  // 1. deklaracije s početnim vrijednostima kojima treba redoslijed
  { const S = decls(); for (const d of S.D.filter(d => d.o && /^(?:priority_queue|(?:unordered_)?multi(?:set|map))$/.test(parse(d.t).k)).sort((a, b) => b.i - a.i)) {
    const q = parse(d.t), r = /^\s*(=\s*)?([({])/.exec(m.slice(d.o)); if (!r) continue; const o = d.o + r[0].length - 1, z = endOf(m, o), A = split(m, o + 1, z).map(([x, y]) => code.slice(x, y).trim()); if (!A.length) { put(d.o, z + 1, ''); continue; }
    if (q.k === 'priority_queue' && A.length === 1 && /^\w+$/.test(A[0]) && type(A[0], d.i, S)) continue; if (m[o] === '(' && A.length === 1) { if (type(A[0], d.i, S)) continue; bad(q.k + ': ta se početna vrijednost ne prevodi', d.i); }
    if (d.at || scopeEnd(m, d.i) === m.length) bad(q.k + ' s početnim vrijednostima prevodi se samo unutar funkcije', d.i); const sc = m.indexOf(';', z), pre = m.slice(z + 1, sc).trim(); if (pre) bad(q.k + ': deklariraj svaku varijablu u svom retku', d.i);
    const it = m[o] === '(' || /\.\s*c?r?begin\s*\(\s*\)$/.test(A[0]);
    if (/multimap$/.test(q.k)) { if (it) bad('multimap iz raspona se ne prevodi', d.i); const f = mm(q, 'add', d.i); put(d.o, sc + 1, ';' + A.map(x => ' ' + f + '(' + d.n + ', ' + pairOf(x, d.i).join(', ') + ');').join('')); }
    else if (LT(q.a[0]) || !it && /^\{/.test(A[0])) { if (it) bad(q.k + ' iz raspona ovdje se ne prevodi', d.i); if (LT(q.a[0])) { put(d.o, sc + 1, ';' + A.flatMap(x => put1c(q, d.i, d.n, [x])).map(x => ' ' + x).join('')); } else put(sc + 1, sc + 1, ' ' + sortS(d.n, q, d.i)); }
    else put(sc + 1, sc + 1, ' ' + sortS(d.n, q, d.i)); } }
  // 2. auto r = m.equal_range(k);
  for (let g = 0; g < 50; g++) { const x = /\b(?:const\s+)?(?:auto\s+(\w+)|auto\s*&?\s*\[\s*(\w+)\s*,\s*(\w+)\s*\]|(?:std\s*::\s*)?pair\s*<[^;=()]*iterator[^;=()]*>\s*(\w+))\s*=\s*([^;=]*?)\.\s*equal_range\s*\(/.exec(m); if (!x) break;
    const o = x.index + x[0].length - 1, z = endOf(m, o), R = x[5].trim(), S = decls(), t = type(R, x.index, S), q = t && parse(t), n = x[1] || x[4]; if (!q || !MULT.test(q.k)) break; const K = code.slice(o + 1, z).trim(), e = scopeEnd(m, x.index);
    const a = n ? n + '_prvi' : x[2], b = n ? n + '_kraj' : x[3], mp = /map$/.test(q.k), lo = mp ? R + '.begin() + ' + mm(q, 'lo', x.index) + '(' + R + ', ' + K + ')' : 'lower_bound(' + R + '.begin(), ' + R + '.end(), ' + K + ')', hi = mp ? R + '.begin() + ' + mm(q, 'hi', x.index) + '(' + R + ', ' + K + ')' : 'upper_bound(' + R + '.begin(), ' + R + '.end(), ' + K + ')';
    if (n) for (const y of [...m.slice(z, e).matchAll(new RegExp('(?<![\\w.])' + n + '\\s*\\.\\s*(first|second)\\b', 'g'))].reverse()) code = code.slice(0, z + y.index) + (y[1] === 'first' ? a : b) + code.slice(z + y.index + y[0].length); m = mask(code);
    put(x.index, z + 1, 'auto ' + a + ' = ' + lo + '; auto ' + b + ' = ' + hi); }
  // 3. naredbe, od kraja prema početku
  const M = [...m.matchAll(/(?:\.|->)\s*(push|emplace|pop|top|front|back|push_front|pop_front|emplace_front|insert|erase|count|find|contains|lower_bound|upper_bound|equal_range|begin|rbegin)\s*\(/g)].map(x => x.index);
  for (const at of M.reverse()) {
    const x = /^(\.|->)\s*(\w+)\s*\(/.exec(m.slice(at)), f = x[2], a = recv(m, at), S = decls(), t = type(code.slice(a, at), a, S); if (!t) continue; const q = parse(t); if (!ADP.test(q.k)) continue;
    const R0 = code.slice(a, at), R = x[1] === '->' ? '(*' + R0 + ')' : R0, o = at + x[0].length - 1, z = endOf(m, o), A = split(m, o + 1, z).map(([p, r]) => code.slice(p, r).trim()), sc = /^\s*;/.exec(m.slice(z + 1)), T = q.a[0], k = q.k, B = R + '.begin()', E = R + '.end()';
    let p = a; while (p > 0 && /\s/.test(m[p - 1])) p--; const pc = m[p - 1], bare = sc && (p === 0 || /[;{}]/.test(pc) || pc === ':' && m[p - 2] !== ':'), ctl = sc && !bare && (pc === ')' && /\b(?:if|while|for)\s*$/.test(m.slice(0, startOf(m, p - 1))) || /\b(?:else|do)$/.test(m.slice(0, p)));
    const done = (...L) => { if (L.length > 1 && !bare && !ctl) bad(k + ': vrijednost naredbe ' + f + ' unutar izraza se ne prevodi', a); const s = L.join(' '); if (L.length > 1) put(a, z + 1 + sc[0].length, ctl ? '{ ' + s + ' }' : s); else put(a, z + 1, s.replace(/;$/, '')); }, call = (n, ...w) => put(at, z + 1, x[1] + n + '(' + w.join(', ') + ')'), stm = () => { if (!bare && !ctl) bad(k + ': vrijednost naredbe ' + f + ' unutar izraza se ne prevodi', a); };
    if (dt(T) && k !== 'stack') bad(k + ' objekata klase ' + T + ', koja ima destruktor, ne prevodi se: koristi ' + k + '<' + T + ' *>', a);
    if (/^(?:push|emplace)$/.test(f) && !MULT.test(k) && k !== 'deque') { const v = f === 'push' ? (/^\{/.test(A[0]) ? vl(T, [A[0]]) : A[0]) : vl(T, A.length === 1 && user.has(T) ? [A[0], ''].filter(Boolean) : A); if (k !== 'priority_queue') { call('push_back', plain(T) && v.startsWith(T + '{') ? v.slice(T.length) : v); continue; } stm(); if (LT(T) || !/^[\w.]+$/.test(R) || !/^(?:|>)$/.test(cmpOf(q, a))) done(...put1c(q, a, R, A)); else done(R + '.push_back(' + v + ');', sortS(R, q, a)); continue; }
    if (f === 'pop' && k !== 'deque') { stm(); if (k === 'queue') call('erase', B); else call('pop_back'); continue; }
    if (f === 'top') { call('back'); continue; }
    if (k === 'deque') { if (/^(?:push|emplace)_front$/.test(f)) { stm(); call('insert', B, f === 'push_front' ? A[0] : vl(T, A)); } else if (f === 'pop_front') { stm(); call('erase', B); } continue; }
    if (!MULT.test(k)) continue; const mp = /map$/.test(k), un = /^unordered/.test(k), itA = s => /^\w+$/.test(s) && (new RegExp('\\b(?:auto|iterator)\\s*&?\\s*' + s + '\\s*[=;]').test(m)) || /\b(?:begin|end|find|lower_bound|upper_bound|prev|next)\s*\(|\bbegin\(\)\s*\+/.test(s);
    if (f === 'begin' || f === 'rbegin') { const w = m.slice(0, a); if (/\*\s*$/.test(w) && /(?:^|[^\w)\]\s])\s*\*\s*$/.test(w) && !/^\s*[-+]/.test(m.slice(z + 1))) { const b = w.lastIndexOf('*'); put(b, z + 1, R + (f === 'begin' ? '.front()' : '.back()')); } continue; }
    if (f === 'insert' || f === 'emplace') { stm(); if (f === 'insert' && A.length !== 1) bad(k + ': insert s rasponom ili mjestom se ne prevodi', a);
      if (mp) { const n = mm(q, 'add', a); if (f === 'insert' && /^\{\s*\{/.test(A[0])) { const w = mask(A[0]); done(...split(w, 1, w.length - 1).map(([u, v]) => n + '(' + R + ', ' + pairOf(A[0].slice(u, v), a).join(', ') + ');')); } else done(n + '(' + R + ', ' + (f === 'emplace' ? A : pairOf(A[0], a)).join(', ') + ');'); continue; }
      if (f === 'insert' && /^\{/.test(A[0]) && !/^\w+$/.test(R) && !LT(T) && !/^pair\s*</.test(T)) { done(...split(mask(A[0]), 1, A[0].length - 1).map(([u, v]) => put1(q, a) + '(' + R + ', ' + A[0].slice(u, v).trim() + ');')); continue; }
      if (LT(T) || !/^[\w.]+$/.test(R) || !/^(?:|>)$/.test(cmpOf(q, a))) { done(...put1c(q, a, R, A)); continue; }
      const L = f === 'insert' && /^\{/.test(A[0]) && !/^pair\s*</.test(T) ? split(mask(A[0]), 1, A[0].length - 1).map(([u, v]) => A[0].slice(u, v).trim()) : [f === 'emplace' && A.length > 1 ? '{' + A.join(', ') + '}' : A[0]]; done(...L.map(v => R + '.push_back(' + v + ');'), sortS(R, q, a)); continue; }
    const id = { lower_bound: 'lo', upper_bound: 'hi', find: 'find' }[f];
    if (mp) { if (f === 'count') { put(a, z + 1, mm(q, 'count', a) + '(' + R + ', ' + A[0] + ')'); continue; } if (f === 'contains') { put(a, z + 1, '(' + mm(q, 'count', a) + '(' + R + ', ' + A[0] + ') > 0)'); continue; } if (id) { put(a, z + 1, B + ' + ' + mm(q, id, a) + '(' + R + ', ' + A[0] + ')'); continue; } if (f === 'erase' && A.length === 1 && !itA(A[0])) { stm(); put(a, z + 1, mm(q, 'erase', a) + '(' + R + ', ' + A[0] + ')'); } continue; }
    if (LT(T)) bad(k + ' objekata tipa ' + T + ': naredba ' + f + ' se ne prevodi', a);
    if (f === 'count' || id) { if (/_bound$/.test(f) && (un || cmpOf(q, a))) bad(k + ' s tom usporedbom: naredba ' + f + ' se ne prevodi', a); put(a, z + 1, f + '(' + B + ', ' + E + ', ' + A[0] + ')'); continue; }
    if (f === 'contains') { put(a, z + 1, '(count(' + B + ', ' + E + ', ' + A[0] + ') > 0)'); continue; }
    if (f === 'erase' && A.length === 1 && !itA(A[0])) { stm(); call('erase', 'remove(' + B + ', ' + E + ', ' + A[0] + ')', E); }
  }
  for (const x of m.matchAll(/\.\s*equal_range\s*\(/g)) bad('equal_range se prevodi samo u obliku auto r = m.equal_range(k);', x.index);
  // *prev(ms.end()) → ms.back()
  code = code.replace(/(?<=(?:^|[^\w)\]\s])\s*)\*\s*(?:std\s*::\s*)?prev\s*\(\s*([\w.]+)\.end\(\)\s*\)/gm, (w, r, i) => { const t = type(r, i, decls()); return t && MULT.test(parse(t).k) ? r + '.back()' : w; }); m = mask(code);
  // 4. tipovi
  for (let g = 0; g < 2000; g++) { const x = new RegExp('\\b(?:std\\s*::\\s*)?(?:' + KN + ')\\s*<').exec(m); if (!x) break; const z = closeT(m, x.index + x[0].length - 1); if (z < 0) bad('Tip nije zatvoren znakom >', x.index); put(x.index, z + 1, (/^std/.test(x[0]) ? 'std::' : '') + conv(code.slice(x.index, z + 1))); }
  // 5. zaglavlja
  const keep = { set: /\b(?:unordered_)?set\s*</.test(m), map: /\b(?:unordered_)?map\s*</.test(m) }; let hv = /#\s*include\s*<\s*(?:vector|bits)/.test(code);
  code = code.replace(/^[ \t]*#\s*include\s*<\s*(queue|stack|deque|set|map|unordered_set|unordered_map)\s*>[^\n]*\n?/gm, (w, n) => { const k = keep[n.replace('unordered_', '')]; if (k) return w; if (hv) return ''; hv = true; return '#include <vector>\n'; });
  const inc = n => { const L = [...code.matchAll(/^[ \t]*#\s*include[^\n]*\n/gm)], i = L.length ? L[L.length - 1].index + L[L.length - 1][0].length : 0; code = code.slice(0, i) + '#include <' + n + '>\n' + code.slice(i); };
  if (!hv) inc('vector'); if (!/#\s*include\s*<\s*(?:algorithm|bits)/.test(code) && /\b(?:sort|remove|count|find|lower_bound|upper_bound)\s*\(\s*[\w.\[\]()*>-]+?\.\s*begin/.test(mask(code))) inc('algorithm');
  // 6. pomoćne funkcije: iza zaglavlja, a uz tip klase iza te klase
  for (const h of [...H.values()].reverse()) { m = mask(code); let i = 0; const T = h.T.replace(/\s*\*$/, ''), c = user.has(T) && new RegExp('\\b(?:struct|class)\\s+' + T + '\\b[^;(){}]*\\{').exec(m); if (c) i = m.indexOf('\n', endOf(m, c.index + c[0].length - 1)) + 1; else for (const y of m.matchAll(/^[ \t]*(?:#[^\n]*|using\s+namespace[^\n]*)\n/gm)) i = y.index + y[0].length;
    for (const f of new Set(m.match(/\b\w+\b/g))) if (new RegExp('\\b' + f + '\\(').test(h.x.join('\n')) && f !== h.n && !/^(?:while|size|begin|insert|for|if|erase|vector)$/.test(f)) { const y = new RegExp('^bool\\s+' + f + '\\s*\\(', 'm').exec(m); if (y) i = Math.max(i, m.indexOf('\n', endOf(m, m.indexOf('{', y.index))) + 1); }
    code = code.slice(0, i) + '\n' + h.x.join('\n') + '\n' + code.slice(i); }
  return code;
}
if (self.ZTranslate && self.ZTranslate.translate) {
  const t0 = self.ZTranslate.translate, MEM = new Map(), nrm = s => String(s).replace(/\s+$/, ''), L0 = l => (l === 'ps' ? 'pseudo' : l), KL = self.ZKlase, pr = s => { const p = binds(prep(s), true); return ctors(has(p) ? lower(p) : p); }; if (KL && KL.forget) { const f = KL.forget; KL.forget = () => { f(); MEM.clear(); }; }
  self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
    const a = L0(F), b = L0(G); if (a === b) return t0(code, F, G, ...r); const c = String(code);
    const src = a === 'cpp' && (has(c) || pr(c) !== c) ? c : MEM.get(a + '\u0001' + nrm(c)); if (src === undefined) return t0(a === 'py' || a === 'java' || a === 'js' ? uvoz(c, a) : code, F, G, ...r); if (b === 'cpp') return src;
    if (a !== 'cpp') { const t = t0(code, F, G, ...r); MEM.set(b + '\u0001' + nrm(t), src); return t; }
    const p = pr(src), t = t0(p, 'cpp', G, ...r); if (MEM.size > 200) MEM.clear(); MEM.set(b + '\u0001' + nrm(t), src); return t;
  }, t0);
}
// spremnik bez svoje biblioteke
function lib(code) {
  if (!/\b(?:queue|stack|deque|map|set|multimap|multiset|unordered_\w+)\s*</.test(code)) return []; const m = mask(code), I = new Set([...code.matchAll(/^[ \t]*#\s*include\s*<\s*([\w\/+.]+)\s*>/gm)].map(x => x[1])); if ([...I].some(x => /^bits/.test(x))) return []; const E = [], own = new Set([...m.matchAll(/\b(?:struct|class)\s+(\w+)/g)].map(x => x[1]));
  for (const x of m.matchAll(/(?<![\w.])(queue|priority_queue|stack|deque|map|multimap|set|multiset|unordered_map|unordered_set)(?=\s*<\s*[\w:])/g)) { const n = x[1], h = { priority_queue: 'queue', multimap: 'map', multiset: 'set' }[n] || n, L = code.lastIndexOf('\n', x.index) + 1; if (/^\s*#/.test(code.slice(L, x.index)) || own.has(n) || I.has(h) || n === 'deque' && (I.has('queue') || I.has('stack')) || E.some(e => e.n === n)) continue; E.push({ n, l: ln(code, x.index), c: x.index - L, c2: x.index - L + n.length, msg: 'Ime „' + n + '” nije poznato: dodaj #include <' + h + '>.' }); }
  for (const x of m.matchAll(/(?<![\w.])(queue|priority_queue|stack|deque|multiset|multimap)\s*<\s*(?:\w+\s*,\s*)?(\w+)\s*[>,]/g)) if (new RegExp('~\\s*' + x[2] + '\\s*\\(').test(m) && own.has(x[2])) { const L = code.lastIndexOf('\n', x.index) + 1; E.push({ n: x[1], l: ln(code, x.index), c: x.index - L, c2: x.index - L + x[1].length, msg: x[1] + ' objekata klase ' + x[2] + ', koja ima destruktor, zasad nije podržan: koristi ' + x[1] + '<' + x[2] + ' *>.' }); }
  return E;
}
self.ZRed = { lib, has, prep: c => { c = prep(c); return /\bauto\s*&{0,2}\s*\[/.test(c) ? binds(c) : c; }, lower, ctors };
})();
