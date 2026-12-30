/* lam.js – lambde, function<…> i pokazivači na funkcije.
   prep:  priprema za izvođenje i prijevod (retci ostaju isti);
   lower: za prijevod lambda koja se poziva imenom postaje obična funkcija, a uhvaćene varijable njezini parametri;
          funkcija s parametrom function<…> dobiva po jednu inačicu za svaku predanu funkciju.
   Izvornik se pamti, pa povratak u C++ vraća isti program. */
(function () {
'use strict';
const mask = s => s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => (w[0] === '/' ? w.replace(/[^\n]/g, ' ') : w[0] + '\u0003'.repeat(Math.max(0, w.length - 2)) + w[0]));
const OP = { '(': ')', '[': ']', '{': '}' }, CL = { ')': 1, ']': 1, '}': 1 };
const endOf = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (OP[m[k]]) d++; else if (CL[m[k]] && !--d) return k; } return m.length - 1; };
const startOf = (m, i) => { let d = 0; for (let k = i; k >= 0; k--) { if (CL[m[k]]) d++; else if (OP[m[k]] && !--d) return k; } return 0; };
const closeT = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>') { if (!--d) return k; } else if (/[;{}]/.test(m[k])) return -1; } return -1; };
// dijelovi između zareza; uglate zagrade tipova broje se samo iza imena predloška
const TPL = /\b(?:function|vector|array|list|forward_list|deque|queue|stack|priority_queue|pair|tuple|(?:unordered_)?(?:multi)?(?:map|set))\s*$/;
const parts = t => { const m = mask(t), A = []; let d = 0, s = 0, a = 0; for (let k = 0; k <= m.length; k++) { const c = m[k]; if (k === m.length || c === ',' && !d && !a) { if (t.slice(s, k).trim()) A.push(t.slice(s, k).trim()); s = k + 1; } else if (OP[c]) d++; else if (CL[c]) d--; else if (c === '<' && (a || TPL.test(m.slice(0, k)))) a++; else if (c === '>' && a) a--; } return A; };
const ln = (c, i) => c.slice(0, i).split('\n').length;
const bad = (t, c, i) => { throw new Error(t + ' (redak ' + ln(c, i) + ')'); };
const NL = s => s.replace(/[^\n]/g, '');
const scopeEnd = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (OP[m[k]]) d++; else if (CL[m[k]] && --d < 0) return k; } return m.length; };
const KW = new Set('return else new delete case goto throw typedef using namespace struct class public private protected if while for switch do sizeof operator template typename friend break continue cout cin'.split(' '));
const TYP = /^\s*((?:(?:const|static|constexpr|unsigned|signed|long|short)\s+)*(?:std\s*::\s*)?[A-Za-z_]\w*(?:\s*<[\s\S]*>)?(?:\s+(?:int|long|double|char|const))*)\s*([&*]*)\s*(?:const\s+)?$/;
const bare = t => t.replace(/\b(?:const|static|constexpr)\b/g, '').replace(/\bstd\s*::\s*/g, '').replace(/\s+/g, ' ').trim();
const targs = t => { const i = t.indexOf('<'); return i < 0 ? [] : parts(t.slice(i + 1, t.lastIndexOf('>'))); };
const word = (n, f) => new RegExp('(?<![\\w.])(?<!->)(?<!::)' + n + '\\b', f || 'g');

/* ---------- lambde u kodu ---------- */
function lamAt(m, a) {
  const b = endOf(m, a); let k = b + 1; const ws = () => { while (/\s/.test(m[k] || '')) k++; }; ws();
  let ps = -1, pe = -1; if (m[k] === '(') { ps = k; pe = endOf(m, k); k = pe + 1; }
  const r = /^\s*(mutable\b)?\s*(?:noexcept\b\s*)?(?:->\s*([^{};]+?))?\s*\{/.exec(m.slice(k)); if (!r) return null;
  const bs = k + r[0].length - 1; return { a, b, ps, pe, ae: k, mut: !!r[1], ret: r[2] || null, bs, be: endOf(m, bs) };
}
function lams(m) { const L = []; for (const x of m.matchAll(/(?<=(?:^|[(,={<?:;&|}]|\breturn)\s*)\[/g)) { const l = lamAt(m, x.index); if (l) L.push(l); } return L; }
const hasL = c => /\[[^\]\n]*\]\s*(?:\(|\{|mutable)/.test(c) && lams(mask(c)).length > 0;
const FP = /\(\s*\*\s*\w*\s*(?:\[[^\]]*\])?\s*\)\s*\(/, need = c => hasL(c) || /\bfunction\s*</.test(c) || FP.test(c);

/* ---------- tipovi ---------- */
// deklaracija imena vidljiva na mjestu pos: { t: tip, dims, at }
const vis = (m, a, b) => { let d = 0; for (let k = a; k < b; k++) { const c = m[k]; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') { if (--d < 0) { d = 0; k++; while (k < b && !/[{;]/.test(m[k])) k++; if (m[k] === ';' && k < b) return false; if (m[k] === '{') { if (endOf(m, k) >= b) continue; return false; } } } else if (c === '{') { const e = endOf(m, k); if (e < b) k = e; } else if (c === '}') return false; } return true; };
function decl(code, m, name, pos, lim) {
  if (!name) return null; const O = [...m.slice(0, pos).matchAll(word(name))].reverse();
  for (const x of O) {
    const i = x.index, nx = /^\s*((?:\[[^\]]*\]\s*)*)([=;,(){:]|$)/.exec(m.slice(i + name.length)); if (!nx || !vis(m, i, pos)) continue; if (nx[2] === '(' && /^\s*(?:const\s*)?\{/.test(m.slice(endOf(m, i + name.length + nx[0].length - 1) + 1))) continue;
    let k = i - 1; for (; k >= 0; k--) { const c = m[k]; if (CL[c]) { if (c === '}' && !/=\s*$/.test(m.slice(0, startOf(m, k))) && !/[\w>]\s*$/.test(m.slice(0, startOf(m, k)))) break; k = startOf(m, k); if (m[k] === '{' && /\)\s*$/.test(m.slice(0, k))) { k = endOf(m, k); break; } } else if (/[;{}(]/.test(c)) break; }
    const P = parts(m.slice(k + 1, i) + '\u0004'), last = P.length ? P[P.length - 1].replace('\u0004', '') : ''; let y = TYP.exec(last), t = null, st = '';
    if (y && !KW.has(y[1].trim().split(/\W/)[0]) && !(nx[2] === '(' && /^\s*$/.test(y[1]))) { t = y[1]; st = y[2]; }
    else if (/^\s*[&*]*\s*$/.test(last) && P.length > 1 && (m[k] !== '(' || /\bfor\s*$/.test(m.slice(0, k)))) { const f = /^([\s\S]*?[\w>][\s&*]*?)([&*]*)\s*\b\w+\s*(?:\[[^\]]*\]\s*)*(?:[=({][\s\S]*)?$/.exec(P[0]), z = f && TYP.exec(f[1]); if (z && !KW.has(z[1].trim().split(/\W/)[0])) { t = z[1]; st = last.trim(); } }
    if (!t || /^(?:const\s*)?$/.test(t.trim())) continue;
    let T = bare(t) + (st.includes('*') ? ' ' + st.replace(/&/g, '') : ''); const dims = nx[1].match(/\[[^\]]*\]/g) || [];
    if (/^auto\b/.test(T)) { const g = i + name.length + nx[0].length, e = scopeEnd(m, g); if (nx[2] === '=') { let q = g, d = 0; for (; q < m.length; q++) { if (OP[m[q]]) d++; else if (CL[m[q]]) { if (--d < 0) break; } else if (!d && /[;,]/.test(m[q])) break; } T = (lim || 0) > 12 ? null : type(code, code.slice(g, q), i, (lim || 0) + 1); } else if (nx[2] === ':') { const u = type(code, code.slice(g, e), i, (lim || 0) + 1); T = u && el(u); } else T = null; }
    return { t: T, dims, at: i, cn: /\bconst\b/.test(t), ref: st.includes('&') };
  }
  return null;
}
const el = t => { if (!t) return null; if (/\]$/.test(t)) return t.replace(/\s*\[[^\]]*\]/, ''); if (/\*$/.test(t)) return t.replace(/\s*\*$/, ''); if (t === 'string') return 'char'; const A = targs(t); if (/^(?:unordered_)?(?:multi)?map\b/.test(t)) return 'pair<' + A.join(', ') + '>'; return A[0] || null; };
const RK = ['bool', 'char', 'short', 'int', 'unsigned int', 'unsigned', 'long', 'long long', 'unsigned long long', 'float', 'double'];
const prom = (a, b) => { if (a === 'string' || b === 'string') return 'string'; if (!a || !b) return null; if (/\*|\]/.test(a)) return a; const i = Math.max(RK.indexOf(a), RK.indexOf(b), 3); return RK.includes(a) && RK.includes(b) ? RK[i] : null; };
const FN = { sqrt: 'double', pow: 'double', sin: 'double', cos: 'double', tan: 'double', exp: 'double', log: 'double', log10: 'double', floor: 'double', ceil: 'double', round: 'double', fabs: 'double', cbrt: 'double', hypot: 'double', to_string: 'string', stoi: 'int', atoi: 'int', stod: 'double', stof: 'float', stoll: 'long long', isdigit: 'bool', isalpha: 'bool', isupper: 'bool', islower: 'bool', isspace: 'bool', isalnum: 'bool', ispunct: 'bool', toupper: 'int', tolower: 'int', strlen: 'int', rand: 'int', gcd: 'int', lcm: 'int', count: 'int', count_if: 'int', all_of: 'bool', any_of: 'bool', none_of: 'bool', is_sorted: 'bool', binary_search: 'bool' };
// povratni tip slobodne funkcije
const sig = (m, n) => { for (const x of m.matchAll(new RegExp('(?:^|[;{}>\\n])[ \\t]*((?:[\\w:]+(?:\\s*<[^;{}()]*>)?\\s+)+[&*]*|(?:[\\w:]+(?:\\s*<[^;{}()]*>)?\\s*)[&*]+\\s*)' + n + '\\s*\\(', 'g'))) { const t = x[1].trim(), o = x.index + x[0].length - 1; if (KW.has(t.split(/\W/)[0]) || !/^\s*(?:const\s*)?[{;]/.test(m.slice(endOf(m, o) + 1))) continue; return { t: bare(t), o, i: x.index + x[0].indexOf(x[1]) }; } return null; };
function type(code, e, pos, lim) {
  lim = lim || 0; if (lim > 14) return null; const m0 = mask(code), T = (x, q) => type(code, x, q === undefined ? pos : q, lim + 1); e = e.trim(); let m = mask(e); if (!e) return null;
  while (m[0] === '(' && endOf(m, 0) === m.length - 1) { e = e.slice(1, -1).trim(); m = mask(e); if (!e) return null; }
  const l = m[0] === '[' && lamAt(m, 0); if (l) return null;
  // operatori na vrhu izraza, od najslabijeg
  const tops = []; { let d = 0; for (let k = 0; k < m.length; k++) { const c = m[k]; if (OP[c]) { d++; continue; } if (CL[c]) { d--; continue; } if (d) continue; if (c === '<' && (TPL.test(m.slice(0, k)) || /\b\w+_cast\s*$/.test(m.slice(0, k)))) { const z = closeT(m, k); if (z > 0) { k = z; continue; } } if (c === '-' && m[k + 1] === '>') { k++; continue; } const o = /^(?:\|\||&&|==|!=|<=|>=|<<|>>|\+\+|--|[-+*\/%&|^]?=|[?:<>+\-*\/%&|^])/.exec(m.slice(k)); if (!o) continue; if (o[0] === ':' && m[k + 1] === ':') { k++; continue; } const p = m.slice(0, k).trimEnd(), bin = p && !/[-+*\/%&|^=<>!?:,(]$/.test(p); tops.push([o[0], k, bin]); k += o[0].length - 1; } }
  const at = f => tops.filter(f).pop(); let q;
  if ((q = tops.find(x => x[0] === '?'))) { const c = tops.filter(x => x[0] === ':').pop(); if (!c) return null; const a = T(e.slice(q[1] + 1, c[1])), b = T(e.slice(c[1] + 1)); return a === b ? a : prom(a, b) || a || b; }
  if ((q = tops.find(x => x[2] && /^[-+*\/%&|^]?=$/.test(x[0])))) return T(e.slice(0, q[1]));
  if (at(x => x[2] && /^(?:\|\||&&|==|!=|<=|>=|<|>)$/.test(x[0]))) return 'bool';
  if ((q = at(x => x[2] && /^(?:<<|>>)$/.test(x[0])))) return T(e.slice(0, q[1]));
  if ((q = at(x => x[2] && /^[&|^]$/.test(x[0])) || at(x => x[2] && /^[-+]$/.test(x[0])) || at(x => x[2] && /^[*\/%]$/.test(x[0])))) return prom(T(e.slice(0, q[1])), T(e.slice(q[1] + 1)));
  if (m[0] === '!') return 'bool'; if (/^(?:\+\+|--)/.test(m)) return T(e.slice(2)); if (/^[-+~]/.test(m)) return prom(T(e.slice(1)), 'int'); if (m[0] === '*') return el(T(e.slice(1))); if (m[0] === '&') { const t = T(e.slice(1)); return t && t + ' *'; }
  if (/^"/.test(m)) return /^"\u0003*"$/.test(m) ? 'string' : null; if (/^'/.test(m)) return 'char'; if (/^(?:true|false)$/.test(m)) return 'bool';
  if (/^\d/.test(m)) return /^0x/i.test(m) ? 'int' : /[.]|\de/i.test(m) ? (/f$/i.test(m) ? 'float' : 'double') : /ll$/i.test(m) ? 'long long' : /^\d+$/.test(m) && +m > 2147483647 ? 'long long' : 'int'; if (/^\.\d/.test(m)) return 'double';
  if ((q = /^\(\s*((?:unsigned|long|short|int|double|float|char|bool|string)(?:\s+\w+)*)\s*\)/.exec(m))) return q[1]; if ((q = /^\w+_cast\s*<\s*([^<>]+?)\s*>/.exec(m))) return bare(q[1]);
  // osnova pa nastavci
  let k, t = null; if (m[0] === '(') { k = endOf(m, 0) + 1; t = T(e.slice(1, k - 1)); } else {
    const b = /^(?:std\s*::\s*)?([A-Za-z_]\w*)\s*/.exec(m); if (!b) return null; const n = b[1]; k = b[0].length;
    if (TPL.test(n) && m[k] === '<') { const z = closeT(m, k); if (z < 0) return null; t = bare(e.slice(0, z + 1)); k = z + 1; while (/\s/.test(m[k] || '')) k++; if (/[({]/.test(m[k] || '')) k = endOf(m, k) + 1; }
    else if (m[k] === '(' || m[k] === '{' && /^[A-Z]/.test(n)) {
      const z = endOf(m, k), A = parts(e.slice(k + 1, z)), v = decl(code, m0, n, pos, lim + 1), ff = v && v.t && /^function\s*<\s*([^(]*)\(/.exec(v.t);
      if (ff) t = bare(ff[1]); else if (/^(?:int|double|float|char|bool|string|long|short|unsigned)$/.test(n)) t = n; else if (new RegExp('\\b(?:struct|class)\\s+' + n + '\\b').test(m0)) t = n;
      else { const y = v && v.at !== undefined && lamDecl(m0, v.at, n), s = y ? null : sig(m0, n); if (y) t = y.ret ? bare(y.ret) : retOf(code, y, null, lim + 1); else if (s) t = s.t; else if (/^(?:max|min|abs|swap)$/.test(n)) t = A.length > 1 ? prom(T(A[0]), T(A[1])) || T(A[0]) : T(A[0]); else if (n === 'accumulate') t = T(A[2]); else if (n === 'make_pair') { const p = A.map(x => T(x)); t = p.every(Boolean) ? 'pair<' + p.join(', ') + '>' : null; } else t = FN[n] || null; }
      k = z + 1;
    } else { const v = decl(code, m0, n, pos, lim + 1); if (!v || !v.t) return null; t = v.t + v.dims.join(''); }
  }
  for (;;) {
    while (/\s/.test(m[k] || '')) k++; if (k >= m.length) return t; if (!t) return null;
    if (m[k] === '[') { const z = endOf(m, k); t = /^(?:unordered_)?map\b/.test(t) ? targs(t)[1] : el(t); k = z + 1; continue; }
    if (/^(?:\+\+|--)/.test(m.slice(k))) { k += 2; continue; }
    const x = /^(\.|->)\s*(\w+)\s*(\()?/.exec(m.slice(k)); if (!x) return null; if (x[1] === '->') t = el(t); k += x[0].length; const f = x[2];
    if (x[3]) { k = endOf(m, k - 1) + 1; if (/^(?:size|length|count|find|compare)$/.test(f) && !(f === 'find' && t !== 'string')) t = 'int'; else if (/^(?:empty|contains)$/.test(f)) t = 'bool'; else if (/^(?:front|back|top|at)$/.test(f)) t = /map\b/.test(t) && f === 'at' ? targs(t)[1] : el(t); else if (/^(?:substr)$/.test(f)) t = 'string'; else t = field(m0, t, f, true); }
    else if (/^pair\b/.test(t) && /^(?:first|second)$/.test(f)) t = targs(t)[f === 'first' ? 0 : 1]; else t = field(m0, t, f);
  }
}
const field = (m, T, f, fn) => { const s = new RegExp('\\b(?:struct|class)\\s+' + (T || '').replace(/\W.*/, '') + '\\b[^;{(]*\\{').exec(m); if (!s) return null; const o = s.index + s[0].length - 1, B = m.slice(o + 1, endOf(m, o)); if (fn) { const y = new RegExp('((?:[\\w:]+(?:\\s*<[^;{}()]*>)?\\s*)+[&*]*)\\s*\\b' + f + '\\s*\\(').exec(B); return y ? bare(y[1]).replace(/\s*&$/, '') : null; } const y = new RegExp('([\\w:]+(?:\\s*<[^;{}()]*>)?(?:\\s+(?:int|long))?\\s*[&*]*)\\s*(?:\\w+\\s*(?:=[^,;]*)?,\\s*)*\\b' + f + '\\s*((?:\\[[^\\]]*\\]\\s*)*)[;=,]').exec(B); return y ? bare(y[1]) + y[2].trim() : null; };
// deklaracija lambde: auto f = […](…){…}
const lamDecl = (m, i, n) => { const x = /^\s*=\s*(?=\[)/.exec(m.slice(i + n.length)); return x ? lamAt(m, i + n.length + x[0].length) : null; };
// povratni tip lambde iz prve naredbe return koja daje poznat tip
function retOf(code, l, PT, lim) {
  const m = mask(code), B = m.slice(l.bs, l.be + 1), inner = lams(B).filter(y => y.a > 0); let any = false, r = null;
  for (const x of B.matchAll(/\breturn\b\s*([^;]*);/g)) { if (inner.some(y => x.index > y.bs && x.index < y.be)) continue; if (!x[1].trim()) continue; any = true; const i = l.bs + x.index + x[0].indexOf(x[1], 6); const t = type(PT ? PT.code : code, code.slice(i, i + x[1].length), i, lim || 0); if (t) { r = t; break; } }
  return any ? r : 'void';
}

/* ---------- priprema ---------- */
// dva iteratora odjednom i imena ugrađenih funkcija kao argumenti:
//   auto p = minmax_element(a, b);  → auto p_first = min_element(a, b); auto p_second = __zbmaxl(a, b);   (p.first → p_first)
//   transform(…, ::toupper) → transform(…, [](char zc) { return (char)toupper(zc); })
function stl(code) {
  if (!/\b(?:minmax_element|equal_range|toupper|tolower|is(?:digit|alpha|alnum|space|upper|lower|punct))\b/.test(code)) return code;
  let m = mask(code); const put = (a, b, t) => { code = code.slice(0, a) + t + code.slice(b); m = mask(code); };
  for (let g = 0; g < 60; g++) {
    const x = /\b(?:const\s+)?(?:auto|pair\s*<[^;=(){}]*>)\s*&?\s*(?:(\w+)|\[\s*(\w+)\s*,\s*(\w+)\s*\])\s*=\s*(?:std\s*::\s*)?(minmax_element|equal_range)\s*\(/.exec(m); if (!x) break;
    const o = x.index + x[0].length - 1, z = endOf(m, o), A = code.slice(o, z + 1), F = x[4] === 'equal_range' ? ['lower_bound', 'upper_bound'] : ['min_element', '__zbmaxl'], n1 = x[2] || x[1] + '_first', n2 = x[3] || x[1] + '_second', e = scopeEnd(m, z + 1);
    if (x[1]) { const B = code.slice(z + 1, e), M = mask(B); let r = '', k = 0; for (const y of M.matchAll(new RegExp('(?<![\\w.])' + x[1] + '\\s*\\.\\s*(first|second)\\b', 'g'))) { r += B.slice(k, y.index) + x[1] + '_' + y[1]; k = y.index + y[0].length; } code = code.slice(0, z + 1) + r + B.slice(k) + code.slice(e); m = mask(code); }
    put(x.index, z + 1, 'auto ' + n1 + ' = ' + F[0] + A + '; auto ' + n2 + ' = ' + F[1] + A.replace(/\s*\n\s*/g, ' '));
  }
  for (const x of [...m.matchAll(/([,(]\s*)(?:\(\s*int\s*\(\s*\*\s*\)\s*\(\s*int\s*\)\s*\)\s*)?(?:(?:std)?\s*::\s*)?(toupper|tolower|is(?:digit|alpha|alnum|space|upper|lower|punct))(?=\s*[,)])/g)].reverse()) {
    if (sig(m, x[2]) || !/\b(?:transform|count_if|find_if|find_if_not|all_of|any_of|none_of|remove_if|replace_if|copy_if|partition|stable_partition|for_each)\s*\($/.test(m.slice(0, startOf(m + ' ', x.index) || 0).replace(/[\s\S]*(?=\b\w+\s*\($)/, '')) && !/\b(?:transform|\w+_if|\w+_of|find_if_not|partition|stable_partition)\s*\([^;]*$/.test(m.slice(0, x.index + 1))) continue;
    put(x.index, x.index + x[0].length, x[1] + (x[2][0] === 't' ? '[](char zc) { return (char)' + x[2] + '(zc); }' : '[](char zc) { return ' + x[2] + '(zc) != 0; }'));
  }
  return code;
}
function prep(code, run) {
  code = stl(code);
  if (!need(code)) return code; let m = mask(code); const put = (a, b, t) => { code = code.slice(0, a) + t + code.slice(b); m = mask(code); };
  // int (*f)(int) → function<int(int)> f
  for (let g = 0; g < 60; g++) {
    const x = /(\btypedef\s+)?(?<![\w.])((?:const\s+)?(?:std\s*::\s*)?(?:(?:unsigned|long|short)\s+)*[A-Za-z_]\w*(?:\s*<[^;{}()]*>)?\s*[*&]*)\s*\(\s*\*\s*(\w+)\s*((?:\[[^\]]*\])?)\s*\)\s*\(/.exec(m); if (!x) break; if (KW.has(x[2].trim().split(/\W/)[0])) break;
    const o = x.index + x[0].length - 1, z = endOf(m, o), A = parts(code.slice(o + 1, z)).map(p => { const y = /^(.*?[\w>*&])(\s*[&*]*)\s*\b\w+$/.exec(p); return y && !/^(?:const|unsigned|long|short)$/.test(y[1].trim()) && !/^(?:unsigned|long|short)\s+(?:int|long|double|char)$/.test(p) ? y[1] + y[2].trim() : p; }).filter(p => p !== 'void'), T = 'function<' + x[2].trim() + '(' + A.join(', ') + ')>';
    if (x[1]) { const e = m.indexOf(';', z); put(x.index, e + 1, NL(code.slice(x.index, e + 1))); code = code.slice(0, x.index) + code.slice(x.index).replace(new RegExp('\\b' + x[3] + '\\b', 'g'), T); m = mask(code); }
    else { put(x.index, z + 1, T + ' ' + x[3] + x[4] + NL(code.slice(x.index, z + 1))); const e = scopeEnd(m, x.index + T.length + 1), par = m[e] === ')', a = par ? e : x.index, b = par ? endOf(m, m.indexOf('{', e)) : e; code = code.slice(0, a) + code.slice(a, b).replace(new RegExp('\\(\\s*\\*\\s*' + x[3] + '\\s*\\)(?=\\s*\\()', 'g'), x[3]) + code.slice(b); m = mask(code); }
  }
  // using Op = function<…>;  using Op = int (*)(int);
  for (let g = 0; g < 20; g++) { const x = /\busing\s+(\w+)\s*=\s*((?:std\s*::\s*)?function\s*<|[\w\s:]+?\(\s*\*\s*\)\s*\()/.exec(m) || /\btypedef\s+((?:std\s*::\s*)?function\s*<)/.exec(m); if (!x) break; const e = m.indexOf(';', x.index); if (e < 0) break; let T, n; if (/^typedef/.test(x[0])) { const z = closeT(m, x.index + x[0].length - 1); T = code.slice(x.index + 7, z + 1).trim(); n = m.slice(z + 1, e).trim(); } else { n = x[1]; T = code.slice(m.indexOf('=', x.index) + 1, e).trim().replace(/^([\s\S]*?)\(\s*\*\s*\)\s*(\([\s\S]*\))$/, (w, a, b) => 'function<' + a.trim() + b + '>'); } put(x.index, e + 1, NL(code.slice(x.index, e + 1))); code = code.slice(0, x.index) + code.slice(x.index).replace(new RegExp('\\b' + n + '\\b', 'g'), T); m = mask(code); }
  // &kvadrat → kvadrat
  for (let g = 0, at = 0; g < 200; g++) { const R = /(?<=[=(,{?:]\s*)&\s*(\w+)\b(?!\s*[(\[.])/g; R.lastIndex = at; const x = R.exec(m); if (!x) break; at = x.index + 1; if (!decl(code, m, x[1], x.index) && sig(m, x[1])) put(x.index, x.index + x[0].length, x[1]); }
  // [n = 5] → int n = 5; … [n]
  for (let g = 0; g < 60; g++) {
    const l = lams(m).find(y => /(?<![=!<>])=(?!=)/.test(m.slice(y.a + 1, y.b).replace(/^\s*=\s*(?=,|$)/, ''))); if (!l) break;
    let s = l.a, d = 0; for (s--; s >= 0; s--) { if (CL[m[s]]) { if (m[s] === '}' && !d) { const h = m.slice(0, startOf(m, s)); if (!/\]\s*\([^()]*\)\s*$/.test(h)) break; } s = startOf(m, s); } else if (/[;{}]/.test(m[s])) break; } s++; while (/\s/.test(m[s])) s++;
    if (s > l.a) break; const D = []; let body = code.slice(l.bs, l.be + 1);
    const C = parts(code.slice(l.a + 1, l.b)).map(c => { const y = /^(&?)\s*(\w+)\s*=\s*([\s\S]+)$/.exec(c); if (!y) return c; let n = y[2]; const t = type(code, y[3].replace(/^(?:std\s*::\s*)?move\s*\(([\s\S]*)\)$/, '$1'), l.a); if (!t) bad('lambda: tip varijable ' + n + ' u [ ] nije poznat', code, l.a); if (n === y[3].trim()) return y[1] + n; if (decl(code, m, n, l.a)) { let r = n + '2'; while (word(r).test(m)) r += '2'; body = body.replace(word(n), r); n = r; } D.push(t + (y[1] ? ' &' : ' ') + n + ' = ' + y[3] + ';'); return y[1] + n; });
    const h = code.slice(s, l.a) + '[' + C.join(', ') + ']' + code.slice(l.b + 1, l.bs) + body; put(s, l.be + 1, D.join(' ') + (D.length ? ' ' : '') + h);
  }
  // decltype(c): usporedba zapisana kao lambda → funkcija ispred
  for (let g = 0; g < 20; g++) {
    const x = /\bdecltype\s*\(\s*(\w+)\s*\)/.exec(m); if (!x) break; const D = [...m.slice(0, x.index).matchAll(new RegExp('\\bauto\\s+' + x[1] + '\\s*=\\s*(?=\\[)', 'g'))].pop(), l = D && lamAt(m, D.index + D[0].length); if (!l || !/^\[\s*[&=]?\s*\]$/.test(m.slice(l.a, l.b + 1))) break;
    const e = m.indexOf(';', l.be), f = 'bool ' + x[1] + code.slice(l.ps, l.pe + 1) + ' ' + code.slice(l.bs, l.be + 1), t = topOf(m, D.index);
    code = code.slice(0, x.index) + x[1] + code.slice(x.index).slice(x[0].length).replace(new RegExp('^(\\s*>\\s*\\w+)\\s*[({]\\s*' + x[1] + '\\s*[)}]'), '$1');
    code = code.slice(0, t) + (run ? f.replace(/\/\/[^\n]*/g, '').replace(/\s*\n\s*/g, ' ') + ' ' : f + '\n') + code.slice(t, D.index) + (run ? NL(code.slice(D.index, e + 1)) : '') + code.slice(e + 1); m = mask(code);
  }
  // povratni tip u zapisu lambde (samo za izvođenje)
  if (run) for (const l of lams(m).reverse()) if (!l.ret && l.ps >= 0 && !/\bauto\b/.test(m.slice(l.ps, l.pe))) { const t = retOf(code, l); if (t && t !== 'void' && !/[\[*]/.test(t)) put(l.ae, l.ae, (l.mut ? '' : ' -> ' + t)); }
  return code;
}
// početak naredbe na vrhu programa u kojoj je mjesto i
const topOf = (m, i) => { let d = 0, t = 0; for (let k = 0; k < i; k++) { const c = m[k]; if (c === '#' && !d) { while (k < i && m[k] !== '\n') k++; t = k + 1; continue; } if (OP[c]) d++; else if (CL[c]) { d--; if (!d && c === '}') t = k + 1; } else if (c === ';' && !d) t = k + 1; } while (t < i && /\s/.test(m[t])) t++; return t; };

/* ---------- svođenje na obične funkcije ---------- */
const ALG = /^(?:sort|stable_sort|partial_sort|nth_element|min_element|max_element|minmax_element|count_if|find_if|find_if_not|accumulate|copy_if|remove_if|replace_if|for_each|all_of|any_of|none_of|transform|partition|stable_partition|generate|is_sorted|lower_bound|upper_bound|binary_search|unique|merge|inner_product|partial_sum|adjacent_find|adjacent_difference|max|min|qsort|equal|set_union|set_intersection|set_difference|set_symmetric_difference|includes|is_permutation|__zbmaxl)$/;
function lower(code) {
  code = prep(code); if (!hasL(code) && !/\bfunction\s*</.test(code)) return code;
  let m = mask(code); const put = (a, b, t) => { code = code.slice(0, a) + t + code.slice(b); m = mask(code); };
  const FT = t => { const x = /^(?:std\s*::\s*)?function\s*<\s*([\s\S]*?)\s*\(([\s\S]*)\)\s*>$/.exec(t.replace(/^const\s+/, '').trim()); return x && { r: x[1].trim(), p: parts(x[2]) }; };
  // funkcije koje primaju function<…>
  const HP = () => { const H = {}; for (const x of m.matchAll(/\b(\w+)\s*\(/g)) { const o = x.index + x[0].length - 1, z = endOf(m, o); if (!/\bfunction\s*</.test(m.slice(o, z)) || !/[\w>&*]\s*$/.test(m.slice(0, x.index)) || TPL.test(m.slice(0, x.index).trimEnd() + '')) continue; const y = /^\s*(?:const\s*)?([{;])/.exec(m.slice(z + 1)); if (!y) continue; let a = topOf(m, x.index); if (a === x.index) continue; if (/^(?:struct|class)\b/.test(m.slice(a))) bad('Metoda s parametrom function<…> ne prevodi se', code, x.index);
      const P = parts(code.slice(o + 1, z)), I = P.map((p, i) => [i, /^([\s\S]*?>)\s*&{0,2}\s*(\w+)$/.exec(p)]).filter(q => q[1] && FT(q[1][1])).map(q => ({ i: q[0], n: q[1][2], f: FT(q[1][1]) })); if (!I.length) continue; const e = y[1] === ';' ? z + y[0].length + 1 : endOf(m, z + y[0].length) + 1, r = { n: x[1], a, at: x.index, o, z, e, P, I }; if (y[1] === ';') (H['\u0001'] = H['\u0001'] || []).push(r); else H[x[1]] = r; } return H; };
  const params = n => { const s = sig(m, n); return s ? parts(code.slice(s.o + 1, endOf(m, s.o))) : []; };
  const freeName = n => { const T = x => sig(m, x) || new RegExp('^#\\s*define\\s+' + x + '\\b', 'm').test(m); let r = n; for (let i = 2; T(r); i++) r = n + i; return r; };
  // mijenja li tekst varijablu id
  const mods = (t, id) => { const q = mask(t), w = word(id).source, ch = '(?:\\s*(?:\\[[^\\]]*\\]|\\.\\s*(?!push|pop|insert|erase|clear|resize|append|assign|emplace)\\w+(?!\\s*\\()))*'; if (new RegExp(w + ch + '\\s*(?:(?:[-+*/%&|^]|<<|>>)?=(?!=)|\\+\\+|--|\\.\\s*(?:push|pop|insert|erase|clear|resize|append|assign|emplace)\\w*\\s*\\()|(?:\\+\\+|--|>>|(?<!&)&(?!&)\\s*)\\s*' + w).test(q) && !new RegExp('^$').test(q)) return true;
    if (new RegExp('\\b(?:sort|stable_sort|reverse|fill|iota|rotate|swap|next_permutation|prev_permutation|replace|replace_if|for_each|getline|partition|random_shuffle|shuffle|unique|remove|remove_if)\\s*\\([^;]*' + w).test(q)) return true;
    for (const x of q.matchAll(/\b(\w+)\s*\(/g)) { if (!new RegExp(w).test(q.slice(x.index))) break; const o = x.index + x[0].length - 1, P = params(x[1]); if (!P.some(p => /&/.test(p))) continue; if (parts(t.slice(o + 1, endOf(q, o))).some((v, i) => P[i] && /&/.test(P[i]) && !/^\s*const\b/.test(P[i]) && new RegExp('^' + id + '\\b').test(v))) return true; } return false; };
  const enc = i => { const t = topOf(m, i); if (/^(?:struct|class)\b/.test(m.slice(t))) bad('Lambda unutar klase ne prevodi se: napiši je kao metodu ili običnu funkciju', code, i); return t; };
  // mjesto i unutar poziva: ime funkcije i redni broj argumenta
  const callee = i => { let d = 0, n = 0; for (let k = i - 1; k >= 0; k--) { const c = m[k]; if (CL[c]) k = startOf(m, k); else if (c === '(') { const y = /(\.\s*|->\s*)?(\w+)\s*$/.exec(m.slice(0, k)); return y ? { n: y[2], mt: !!y[1], i: n, o: k } : null; } else if (c === '[' || c === '{' || c === ';' || c === '}') return null; else if (c === ',') n++; } return null; };
  // uporabe imena n u [a, b) → zatvorena funkcija C { N, X: dodatni argumenti }
  const apply = (n, a, C, self) => {
    const H = HP(); let b = self !== undefined ? self : scopeEnd(m, a);
    for (const i of [...m.slice(a, b).matchAll(word(n))].map(x => a + x.index).reverse()) {
      const e = i + n.length, nx = /^\s*(\(|=(?!=))?/.exec(m.slice(e)), D = decl(code, m, n, i); if (D && D.at >= a) continue;
      if (nx[1] === '(') { const o = e + nx[0].length - 1, z = endOf(m, o); if (C.X.length) put(z, z, (m.slice(o + 1, z).trim() ? ', ' : '') + C.X.join(', ')); put(i, e, C.N); continue; }
      if (nx[1] === '=') bad('Varijabla ' + n + ' koja mijenja funkciju ne prevodi se: koristi if ili switch', code, i);
      const c = callee(i); if (c && H[c.n] && !c.mt && H[c.n].I.some(q => q.i === c.i) || /(?:=|\{|\()\s*$/.test(m.slice(0, i)) && /\b(?:auto|function\s*<[^;]*>)\s*&?\s*\w+\s*(?:=|\{|\()\s*$/.test(m.slice(Math.max(0, i - 300), i))) { put(i, e, '__clo(' + [C.N, ...C.X].join(', ') + ')'); continue; }
      if (c && (c.mt ? /^(?:sort|remove_if)$/.test(c.n) : ALG.test(c.n))) { if (!C.X.length && !/for_each|transform|accumulate/.test(c.n)) { put(i, e, C.N); continue; } const s = C.P ? { t: C.R } : sig(m, C.N), P = C.P || params(C.N).slice(0, C.X.length ? -C.X.length : undefined), nm = P.map(p => (/(\w+)\s*(?:\[[^\]]*\])*$/.exec(p) || [])[1]); put(i, e, '[' + (C.X.length ? '&' : '') + '](' + P.join(', ') + ') { ' + (s && s.t === 'void' ? '' : 'return ') + C.N + '(' + [...nm, ...C.X].join(', ') + '); }'); continue; }
      if (/\breturn\s*$/.test(m.slice(0, i))) bad('Funkcija koja vraća lambdu ne prevodi se', code, i);
      bad('Funkcija ' + n + ' kao vrijednost na ovom mjestu ne prevodi se', code, i);
    }
  };
  // lambda → slobodna funkcija; vraća { N, X, snaps }
  const hoist = (l, name, F, AT) => {
    const top = enc(l.a), fn = (/(\w+)\s*\($/.exec(m.slice(top, m.indexOf('(', top) + 1)) || [])[1];
    const P = l.ps < 0 ? [] : parts(code.slice(l.ps + 1, l.pe)).map((p, i) => { if (!/\bauto\b/.test(p)) return /[\w>][\s&*]*\b\w+\s*(?:\[[^\]]*\]\s*)*$/.test(p) && TYP.test(p.replace(/\b\w+\s*(?:\[[^\]]*\]\s*)*$/, '')) ? p : p + ' _p' + (i + 1); const t = F && F.p[i] || AT && AT[i]; if (!t) bad('lambda: zapiši tip parametra umjesto auto', code, l.a); return p.replace(/\bauto\b/, t); });
    const PN = new Set(P.map(p => (/(\w+)\s*(?:\[[^\]]*\]\s*)*$/.exec(p) || [])[1])), items = parts(code.slice(l.a + 1, l.b)), def = items.includes('&') ? '&' : items.includes('=') ? '=' : null, ex = {}; for (const q of items) { const y = /^(&?)\s*(\w+)$/.exec(q); if (y) ex[y[2]] = y[1] || '='; } if (ex.this) bad('Lambda koja hvata this ne prevodi se', code, l.a);
    const body = code.slice(l.bs, l.be + 1), bm = mask(body), N = freeName(name || 'anonimna'), X = HN.add(N) && [], CP = [], snaps = [], seen = new Set();
    for (const x of bm.matchAll(/(?<![\w.])(?<!->)(?<!::)([A-Za-z_]\w*)\b/g)) {
      const id = x[1]; if (seen.has(id) || PN.has(id) || KW.has(id) || id === name) continue; seen.add(id); const D = decl(code, m, id, l.a); if (!D || topOf(m, D.at) === D.at || enc(D.at) !== top) continue; const inB = decl(body, bm, id, x.index + 1e-9 > x.index ? x.index + id.length : x.index); if (inB && inB.t !== undefined && inB.at <= x.index && declHere(bm, id, x.index)) continue;
      const md = ex[id] || def; if (!md) continue; if (!D.t) bad('lambda: tip uhvaćene varijable ' + id + ' nije poznat', code, l.a); if (/^function\b/.test(D.t)) { X.push(id); CP.push(D.t + ' ' + id); continue; }
      const arr = D.dims.length > 0, sc = RK.includes(D.t) || /\*$/.test(D.t), ch = mods(body, id), late = mods(code.slice(l.be + 1, scopeEnd(m, l.be + 1)), id) || inLoop(m, l.a, id, mods, code, D.at), val = md === '=', ty = arr ? D.t + ' ' + id + '[]' + D.dims.slice(1).join('') : val && l.mut && ch || !val && ch ? D.t + ' &' + id : sc ? D.t + ' ' + id : 'const ' + D.t + ' &' + id;
      if (val && !arr && (l.mut && ch || late)) { let s = (name || 'l') + '_' + id; while (word(s).test(m)) s += '2'; snaps.push(D.t + ' ' + s + ' = ' + id + ';'); X.push(s); } else X.push(id); CP.push(ty);
    }
    // tip rezultata: uz poznate tipove parametara
    let R = l.ret || F && F.r; if (!R) { const h = 'auto ' + '\u0005' + '('; const code2 = code.slice(0, l.ps < 0 ? l.b + 1 : l.ps) + '(' + P.join(', ') + ')', sh = code2.length; const c3 = code2 + code.slice(l.ae), l3 = lamAt(mask(c3), l.a); R = retOf(c3, l3); if (!R) bad('lambda: zapiši povratni tip, npr. [](int x) -> double', code, l.a); }
    const ind = /^[ \t]*/.exec(code.slice(code.lastIndexOf('\n', l.a) + 1))[0]; let B = body.split('\n').map((s, i) => (i && s.startsWith(ind) ? s.slice(ind.length) : s)).join('\n'); if (!/\n/.test(B)) { const t = B.slice(1, -1).trim(), S = []; { const q = mask(t); let d = 0, s = 0; for (let k = 0; k < q.length; k++) { if (OP[q[k]]) d++; else if (CL[q[k]]) d--; else if (q[k] === ';' && !d) { S.push(t.slice(s, k + 1).trim()); s = k + 1; } } if (t.slice(s).trim()) S.push(t.slice(s).trim()); } B = '{\n' + S.map(s => '    ' + s + '\n').join('') + '}'; }
    const f = R + ' ' + N + '(' + [...P, ...CP].join(', ') + ')\n' + B + '\n';
    return { N, X, CP, snaps, top, f, fn, P, R };
  };
  // ime deklarirano unutar tijela lambde prije ove uporabe (ili upravo tu)
  const declHere = (bm, id, i) => { const D = decl(bm, bm + ' ', id, bm.length - 1); const F = [...bm.matchAll(word(id))][0]; return !!F && !!TYP.exec(bm.slice(Math.max(bm.lastIndexOf(';', F.index), bm.lastIndexOf('{', F.index), bm.lastIndexOf('(', F.index), bm.lastIndexOf('}', F.index)) + 1, F.index).replace(/^[\s\S]*,(?=[^<>]*$)/, '')) && !KW.has(bm.slice(0, F.index).trim().split(/[^\w]/).pop()) && /[\w>&*]\s*$/.test(bm.slice(0, F.index)) && /^\s*(?:[=;,({:\[])/.test(bm.slice(F.index + id.length)) && !/[-+*\/%=]\s*[&*]\s*$/.test(bm.slice(0, F.index)); };
  const inLoop = (m, i, id, md, code, da) => { let k = i, d = 0; for (; k > da; k--) { if (CL[m[k]]) { k = startOf(m, k); continue; } if (m[k] === '{' && /\b(?:for|while)\s*\([^{}]*\)\s*$/.test(m.slice(0, k))) { const h = m.lastIndexOf('for', k), e = endOf(m, k); return md(code.slice(Math.max(da, k), e), id); } } return false; };
  const placeF = (h, a, b, t) => { put(a, b, t); put(h.top, h.top, h.f + '\n'); return h.f.length + 1; };
  const cutLine = (a, b, t) => { if (t) return [a, b, t]; let x = a, y = b; while (/[ \t]/.test(code[x - 1] || '')) x--; while (/[ \t]/.test(code[y] || '')) y++; if ((x === 0 || code[x - 1] === '\n') && code[y] === '\n') return [x, y + 1, '']; return [a, b, '']; };
  const DECL = /(?<![\w.])(?:const\s+)?(auto|(?:std\s*::\s*)?function\s*<)/g, KNOWN = new Set();
  for (let g = 0; ; g++) {
    if (g > 300) break; const H = HP(), HL = Object.values(H).flat(), inH = i => HL.some(h => i >= h.a && i < h.e); let hit = false;
    // 1. deklaracije: auto f = […]…;  function<…> f = …;
    DECL.lastIndex = 0; for (const x of [...m.matchAll(DECL)]) {
      if (inH(x.index)) continue; let k = x.index + x[0].length, F = null; if (x[1] !== 'auto') { const z = closeT(m, k - 1); if (z < 0) continue; F = FT(code.slice(x.index, z + 1)); k = z + 1; } if (x[1] !== 'auto' && !F) continue;
      const y = /^\s*(&{0,2})\s*(\w+)\s*(=|\(|\{|;|\[|,|\))/.exec(m.slice(k)); if (!y) { if (F && !/^\s*>/.test(m.slice(k))) bad('function<…> na ovom mjestu ne prevodi se', code, x.index); continue; } const n = y[2], v = k + y[0].length, key = '\u0002' + n + '\u0002' + m.slice(v, v + 80); if (KNOWN.has(key)) continue;
      if (F && /[;\[,)]/.test(y[3])) { // function<…> f; f = [&]…  → jedna dodjela odmah iza
        const r = y[3] === ';' && new RegExp('^\\s*' + n + '\\s*=\\s*').exec(m.slice(v)); if (r) { put(v - 1, v + r[0].length, ' = '); hit = true; break; } bad(y[3] === '[' ? 'Polje funkcija ne prevodi se' : 'Varijabla ' + n + ' tipa function<…> ne prevodi se bez početne vrijednosti', code, x.index); }
      let s = v; while (/\s/.test(m[s])) s++; const br = y[3] !== '=' ? endOf(m, v - 1) : -1, l = m[s] === '[' ? lamAt(m, s) : null;
      if (l) {
        const e = br > 0 ? br : l.be, sc = /^\s*;/.exec(m.slice(e + 1)); if (!sc || br < 0 && l.be !== e) { if (F) bad('function<…>: ovaj zapis se ne prevodi', code, x.index); KNOWN.add(key); continue; } const E = e + 1 + sc[0].length, z = scopeEnd(m, E), U = [...m.slice(E, z).matchAll(word(n))].map(q => E + q.index);
        if (!F && U.length && U.every(i => { const c = callee(i); return !/^\s*\(/.test(m.slice(i + n.length)) && c && (c.mt || ALG.test(c.n)); })) { KNOWN.add(key); continue; }
        let AT = null; if (/\bauto\b/.test(m.slice(l.ps, l.pe)) && !F) { for (const i of U) { const o = i + n.length + (/^\s*/.exec(m.slice(i + n.length))[0].length); if (m[o] !== '(') continue; const T = parts(code.slice(o + 1, endOf(m, o))).map(q => type(code, q, i)); if (!AT) AT = T; else if (T.some((q, j) => q !== AT[j])) bad('lambda ' + n + ' s auto parametrima poziva se s različitim tipovima: napiši predložak funkcije', code, i); } if (!AT) { const c = U.map(callee).find(Boolean); const a0 = c && /^\s*(\w+)/.exec(m.slice(c.o + 1)), t = a0 && type(code, a0[1], c.o); if (t) AT = [el(t), el(t)]; } }
        const h = hoist(l, n, F, AT); if (new RegExp(word(n).source + '\\s*=(?!=)').test(m.slice(E, z))) bad('Varijabla ' + n + ' koja mijenja funkciju ne prevodi se: koristi if ili switch', code, x.index);
        apply(n, E, h); // uporabe iza deklaracije
        // rekurzija: u tijelu se funkcija zove s istim uhvaćenim varijablama
        const P = h.CP.map(p => /(\w+)\s*(?:\[[^\]]*\])*$/.exec(p)[1]); if (word(n).test(mask(h.f).slice(h.f.indexOf('{')))) h.f = recur(h, n, P);
        const [a, b, t] = cutLine(x.index, E, h.snaps.join(' ')); placeF(h, a, b, t); hit = true; break;
      }
      // function<…> g = kvadrat;  ili  g = __clo(f, x)
      const e = m.indexOf(';', v), q = code.slice(s, br > 0 ? br : e).trim(), c = /^__clo\(([^()]*)\)$/.exec(q); if (!F && !c && !(/^\w+$/.test(q) && !decl(code, m, q, x.index) && sig(m, q))) { continue; }
      if (!c && !/^\w+$/.test(q)) bad('function<…>: ova početna vrijednost se ne prevodi', code, x.index); if (!c && !sig(m, q)) { const D = decl(code, m, q, x.index); if (!D) bad('function<…>: funkcija ' + q + ' nije pronađena', code, x.index); continue; }
      const A = c ? parts(c[1]) : [q]; apply(n, e + 1, { N: A[0], X: A.slice(1) }); put(...cutLine(x.index, e + 1, '')); hit = true; break;
    }
    if (hit) continue;
    // 2. lambda pozvana odmah ili predana vlastitoj funkciji
    for (const l of lams(m)) { if (inH(l.a)) continue; const im = /^\s*\(/.exec(m.slice(l.be + 1)), c = callee(l.a), hp = c && !c.mt && H[c.n] && H[c.n].I.find(q => q.i === c.i); if (!im && !hp) continue;
      let AT = null; if (im) { const o = l.be + im[0].length; AT = parts(code.slice(o + 1, endOf(m, o))).map(q => type(code, q, l.a)); }
      const h = hoist(l, null, hp ? hp.f : null, AT); let s = l.a; while (s > 0 && !/[;{}]/.test(m[s - 1])) { s--; if (CL[m[s]] && m[s] !== '}') s = startOf(m, s); } while (/\s/.test(m[s])) s++;
      if (im) { const o = l.be + im[0].length, z = endOf(m, o); if (h.X.length) put(z, z, (m.slice(o + 1, z).trim() ? ', ' : '') + h.X.join(', ')); put(l.a, l.be + 1, h.N); } else put(l.a, l.be + 1, '__clo(' + [h.N, ...h.X].join(', ') + ')'); if (h.snaps.length) put(s, s, h.snaps.join(' ') + ' '); put(h.top, h.top, h.f + '\n'); hit = true; break; }
    if (hit) continue;
    // 3. poziv funkcije s parametrom function<…> → inačica za predanu funkciju
    for (const x of m.matchAll(/(?<![\w.])(\w+)\s*\(/g)) { const h = Object.prototype.hasOwnProperty.call(H, x[1]) && H[x[1]]; if (!h || inH(x.index)) continue; const o = x.index + x[0].length - 1, z = endOf(m, o), A = parts(code.slice(o + 1, z)), C = {};
      for (const q of h.I) { const c = /^__clo\(([^()]*)\)$/.exec(A[q.i] || ''), w = c ? parts(c[1]) : [A[q.i]]; if (!c && !(/^\w+$/.test(A[q.i] || '') && sig(m, A[q.i]))) bad('Funkciji ' + h.n + ' predaj ime funkcije ili lambdu: ovaj oblik se ne prevodi', code, x.index); C[q.i] = { N: w[0], X: w.slice(1), n: q.n }; }
      const K = Object.values(C), N0 = h.n + '_' + K.map(c => c.N).join('_'), id = N0 + '|' + K.map(c => c.X.length).join(); let S = SP.get(id);
      if (!S) { // nova inačica
        const N = freeName(N0), B0 = code.slice(h.a, h.e), EP = [], inn = {}; for (const c of K) { const P = params(c.N).slice(-c.X.length || Infinity); inn[c.n] = c.X.map((v, i) => { const p = P[i], n = /(\w+)\s*(?:\[[^\]]*\]\s*)*$/.exec(p)[1]; let r = n; while (word(r).test(mask(B0)) || EP.some(e => new RegExp('\\b' + r + '\\b').test(e))) r += '_'; EP.push(p.replace(new RegExp('\\b' + n + '\\b(?=\\s*(?:\\[[^\\]]*\\]\\s*)*$)'), r)); return r; }); }
        const hd = code.slice(h.a, h.at), P = [...h.P.filter((p, i) => !C[i]), ...EP], body = code.slice(h.z + 1, h.e), at = topOf(m, x.index); let T = hd + N + '(' + P.join(', ') + ')' + body + '\n\n'; put(at, at, T); SP.set(id, (S = N)); const bs = at + T.length - 2 - body.length + body.indexOf('{') + 1; for (const c of K) { const e = endOf(m, bs - 1); apply(c.n, bs, { N: c.N, X: inn[c.n] }, e); }
        KNOWN.clear(); hit = true; break; } // poziv se zamjenjuje u idućem krugu
      put(x.index, z + 1, S + '(' + [...A.filter((a, i) => !C[i]), ...K.flatMap(c => c.X)].join(', ') + ')'); hit = true; break; }
    if (!hit) break;
  }
  // predlošci funkcija s parametrom function<…> više ne trebaju
  { const H = Object.values(HP()).flat().sort((a, b) => b.a - a.a); for (const h of H) { let e = h.e; while (code[e] === '\n') e++; put(h.a, e, ''); } }
  const r = /\bfunction\s*</.exec(m.replace(/^[ \t]*#.*$/gm, w => ' '.repeat(w.length))); if (r) { const p = m.slice(0, r.index); bad(/\b(?:vector|array|map|list)\s*<[^;]*$/.test(p) ? 'Vektor funkcija ne prevodi se' : /^\s*(?:std\s*::\s*)?function\s*<[^;{]*>\s*\w+\s*\(/.test(m.slice(r.index)) ? 'Funkcija koja vraća function<…> ne prevodi se' : 'function<…> na ovom mjestu ne prevodi se', code, r.index); } if (/__clo\(/.test(m)) bad('Funkcija kao vrijednost na ovom mjestu ne prevodi se', code, m.indexOf('__clo('));
  // cout << brojac(b) << brojac(b): funkcije koje mijenjaju varijable ispisuju se redom, svaka u svojoj naredbi
  for (let at = 0, g = 0; g < 500; g++) { const R = /(?<=[;{}]\s*)cout\s*(?=<<)/g; R.lastIndex = at; const x = R.exec(m); if (!x) break; at = x.index + 4; let e = at, d = 0; const I = []; for (; e < m.length; e++) { const c = m[e]; if (OP[c]) d++; else if (CL[c]) d--; else if (!d && c === ';') break; else if (!d && c === '<' && m[e + 1] === '<') { I.push(e); e++; } }
    const A = I.map((i, j) => code.slice(i, I[j + 1] || e).trim()), ch = A.map(a => [...HN].some(n => new RegExp('(?<![\\w.])' + n + '\\s*\\(').test(mask(a)) && params(n).some(p => /&/.test(p) && !/^\s*const\b/.test(p)))); if (!ch.some(Boolean) || A.filter(a => !/^<<\s*(?:"|'|endl\b)/.test(a)).length < 2) continue;
    const ind = /[ \t]*$/.exec(code.slice(0, x.index))[0], S = []; let cur = []; A.forEach((a, i) => { if (ch[i] && cur.some(c => !/^<<\s*["']/.test(c)) || cur.hot && !/^<<\s*(?:"|'|endl\b)/.test(a)) { S.push(cur); cur = []; } cur.push(a); if (ch[i]) cur.hot = true; }); S.push(cur); const t = S.map(s => 'cout ' + s.join(' ') + ';').join('\n' + ind); put(x.index, e + 1, t); at = x.index + t.length; }
  if (!/\b(?:greater|less|greater_equal|less_equal|plus|minus|multiplies)\s*</.test(m)) code = code.replace(/^[ \t]*#\s*include\s*<\s*functional\s*>[^\n]*\n/m, '');
  return code;
}
// C: metoda pozvana nad objektom iz funkcije usporedbe prima njegovu adresu
const adr = t => (typeof t !== 'string' ? t : t.replace(/^int \w+\(const void \*p, const void \*q\)\n\{[\s\S]*?\n\}/gm, f => { for (const x of f.matchAll(/^\s*(\w+) (_ref_\w+) = \*\(const \1 \*\)[pq];/gm)) f = f.replace(new RegExp('\\b(_' + x[1] + '_\\w+\\()' + x[2] + '(?=[,)])', 'g'), '$1&' + x[2]); return f; }));
let SP = new Map(), HN = new Set();
// pozivi same sebe u tijelu izdvojene lambde
function recur(h, n, P) { const o = h.f.indexOf('{'), m = mask(h.f), L = [...m.slice(o).matchAll(word(n))].map(x => o + x.index).reverse(); let f = h.f; for (const i of L) { const y = /^\s*\(/.exec(m.slice(i + n.length)); if (!y) continue; const q = mask(f), s = i + n.length + y[0].length - 1, z = endOf(q, s); if (P.length) f = f.slice(0, z) + (q.slice(s + 1, z).trim() ? ', ' : '') + P.join(', ') + f.slice(z); f = f.slice(0, i) + h.N + f.slice(i + n.length); } return f; }
const low = c => { SP = new Map(); HN = new Set(); return need(c) ? vals(lower(c)) : vals(c); };
// const string &s kojem se predaje izraz ("Ana", 3 + 4): u jezicima s ref/pokazivačem parametar po vrijednosti
const CV = /\bconst\s+(?:std\s*::\s*)?(?:string|int|double|float|char|bool|long(?:\s+long)?)\s*&\s*\w+\s*[,)]/;
function vals(code) {
  if (!CV.test(code)) return code; const m = mask(code), E = [];
  for (const x of m.matchAll(/(?<![\w.])(\w+)\s*\(/g)) { const o = x.index + x[0].length - 1, z = endOf(m, o); if (KW.has(x[1]) || !CV.test(m.slice(o, z + 1)) || !/^\s*(?:const\s*)?[{;]/.test(m.slice(z + 1))) continue;
    split(m, o + 1, z).forEach(([a, b], i) => { const y = /^(\s*)const\s+((?:std\s*::\s*)?[\w\s]+?)\s*&\s*(?=\w+\s*$)/.exec(m.slice(a, b)); if (!y || !CV.test(m.slice(a, b) + ')')) return;
      if ([...m.matchAll(new RegExp('(?<!\\w)' + x[1] + '\\s*\\(', 'g'))].some(c => { if (c.index === x.index) return false; const q = c.index + c[0].length - 1, A = split(m, q + 1, endOf(m, q)); return A[i] && !/^\s*(?:const\b[^,]*|\w+(?:\s*(?:\.|->)\s*\w+|\s*\[[^\[\]]*\])*)\s*$/.test(m.slice(...A[i])) || A[i] && /^\s*(?:\d|true\b|false\b)/.test(m.slice(...A[i])); })) E.push([a + y[1].length, a + y[0].length, y[2] + ' ']); }); }
  for (const [a, b, t] of E.reverse()) code = code.slice(0, a) + t + code.slice(b); return code;
}
const split = (m, a, z) => { const A = []; let d = 0, s = a; for (let k = a; k <= z; k++) { if (k === z || m[k] === ',' && !d) { if (m.slice(s, k).trim()) A.push([s, k]); s = k + 1; } else if (OP[m[k]]) d++; else if (CL[m[k]]) d--; } return A; };
if (self.ZTranslate && self.ZTranslate.translate) {
  const t0 = self.ZTranslate.translate, MEM = new Map(), nrm = s => String(s).replace(/\s+$/, ''), L0 = l => (l === 'ps' ? 'pseudo' : l), KL = self.ZKlase; if (KL && KL.forget) { const f = KL.forget; KL.forget = () => { f(); MEM.clear(); }; }
  self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
    const a = L0(F), b = L0(G); if (a === b) return t0(code, F, G, ...r); const c = String(code), cs = a === 'cpp' ? stl(c) : c, p = a === 'cpp' && (need(cs) || CV.test(cs)) ? low(cs) : cs;
    const src = a === 'cpp' ? (p !== c || hasL(c) ? c : undefined) : MEM.get(a + '\u0001' + nrm(c)); if (src === undefined && !(a === 'cpp' && b === 'c' && /\bclass\b|\bstruct\b/.test(c) && hasL(c))) return t0(code, F, G, ...r); if (b === 'cpp') return src;
    let t = a === 'cpp' ? t0(p, 'cpp', G, ...r) : t0(code, F, G, ...r); if (b === 'c') { const u = adr(t); if (src === undefined && u === t) return t; t = u; } if (src === undefined) { MEM.set(b + '\u0001' + nrm(t), c); return t; } if (MEM.size > 200) MEM.clear(); MEM.set(b + '\u0001' + nrm(t), src); return t;
  }, t0);
}
self.ZLam = { need, prep: c => { try { return prep(c, true); } catch (e) { return c; } }, lower: low, type };
})();
