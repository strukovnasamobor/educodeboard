// EduCodeBoard: pair i tuple u prijevodu. C nema parove ni n-torke: par postaje struktura Par_string_int (first, second),
// a n-torka struktura Ntorka_string_int_int (e0, e1, e2). U C++-u se te strukture vraćaju u pair i tuple.
(function () {
'use strict';
const VK = self.ZVek; if (!VK || !self.ZTranslate || !self.ZDyn) return;
const { mask, args, endOf, recv } = VK;
const L0 = l => ({ ps: 'pseudo', python: 'py', csharp: 'cs', 'c++': 'cpp', javascript: 'js' }[l] || l);
const splitT = t => { const A = []; let d = 0, c = ''; for (const h of t) { if (h === '<') d++; else if (h === '>') d--; if (h === ',' && !d) { A.push(c.trim()); c = ''; } else c += h; } if (c.trim()) A.push(c.trim()); return A; };
const GEN = /(?<![\p{L}\p{N}_])(?:Par|Ntorka)_[\p{L}\p{N}_]+/u;

/* ---------- C++: auto [a, b] = p; tie(a, b) = p; for (auto &[a, b] : v) → pojedinačne naredbe s get<k> ---------- */
function flat(src, ref) {
  let code = src, m = mask(code), n = 0; const used = new Set(m.match(/[A-Za-z_]\w*/g) || []), fresh = () => { let q; do q = 'par' + (++n > 1 ? n : ''); while (used.has(q)); used.add(q); return q; };
  const cut = (a, z, t) => { code = code.slice(0, a) + t + code.slice(z); m = mask(code); }, ind = i => code.slice(code.lastIndexOf('\n', i - 1) + 1).match(/^[ \t]*/)[0], simple = e => /^[A-Za-z_]\w*(?:\.\w+|\[\w+\])*$/.test(e);
  const blockEnd = i => { let d = 0; for (let k = i; k < m.length; k++) { if ('([{'.includes(m[k])) d++; else if (')]}'.includes(m[k]) && --d < 0) return k; } return m.length; };
  // imena vezana na članove zamjenjuju se u dosegu [a, z)
  const sub = (a, z, N, e) => { let B = code.slice(a, z); N.forEach((x, k) => { const M = mask(B), re = new RegExp('(?<![\\w.]|->)' + x + '(?!\\w)', 'g'), H = [...M.matchAll(re)].map(y => y.index); for (const i of H.reverse()) B = B.slice(0, i) + 'get<' + k + '>(' + e + ')' + B.slice(i + x.length); }); return B; };
  for (let g = 0; g < 300; g++) {
    const x = /\bfor\s*\(\s*(?:const\s+)?auto\s*(?:const\s*)?(&{0,2})\s*\[([^\]]*)\]\s*:/.exec(m); if (!x || ref) break;
    const o = m.indexOf('(', x.index), c = endOf(m, o), v = fresh(); let b = c + 1; while (/\s/.test(m[b])) b++; let z = m[b] === '{' ? endOf(m, b) + 1 : b; if (m[b] !== '{') { let d = 0; for (; z < m.length; z++) { if ('([{'.includes(m[z])) d++; else if (')]}'.includes(m[z])) { d--; if (!d && m[z] === '}') { z++; break; } } else if (m[z] === ';' && !d) { z++; break; } } }
    const B = sub(b, z, x[2].split(',').map(s => s.trim()), v), H = code.slice(o, b).replace(/\[[^\]]*\]/, v).replace(/&&/, '&'); cut(o, z, H + B);
  }
  for (let g = 0; g < 300; g++) {
    const x = (ref ? /\b(?:const\s+)?auto\s*(&{1,2})\s*\[([^\]]*)\]\s*(=|\{|\()/ : /\b(?:const\s+)?auto\s*(&{0,2})\s*\[([^\]]*)\]\s*(=|\{|\()/).exec(m); if (!x) break;
    const s = x.index + x[0].length, e = x[3] === '=' ? m.indexOf(';', s) : endOf(m, s - 1), E = code.slice(s, e).trim(), z = m.indexOf(';', e) + 1, N = x[2].split(',').map(q => q.trim()), I = ind(x.index);
    if (x[1] && simple(E)) { const be = blockEnd(z); let a = x.index, z0 = z; if (/^[ \t]*$/.test(code.slice(code.lastIndexOf('\n', a - 1) + 1, a)) && code[z] === '\n') { a = code.lastIndexOf('\n', a - 1) + 1; z0 = z + 1; } cut(a, be, sub(z0, be, N, E)); continue; }
    const v = simple(E) ? E : fresh(); cut(x.index, z, [...(v === E ? [] : ['auto ' + v + ' = ' + E + ';']), ...N.map((q, k) => 'auto ' + q + ' = get<' + k + '>(' + v + ');')].join('\n' + I));
  }
  for (let g = 0; g < 300; g++) {
    const x = /(?<=(?:^|[;{}])\s*)(?:std\s*::\s*)?tie\s*\(/.exec(m); if (!x || ref) break; const o = x.index + x[0].length - 1, c = endOf(m, o), y = /^\s*=(?!=)\s*/.exec(m.slice(c + 1)); if (!y) break;
    const N = args(m, o).map(a => code.slice(...a).trim()), s = c + 1 + y[0].length, e = m.indexOf(';', s), E = code.slice(s, e).trim(), v = simple(E) ? E : fresh(), I = ind(x.index);
    cut(x.index, e + 1, [...(v === E ? [] : ['auto ' + v + ' = ' + E + ';']), ...N.map((q, k) => (/^(?:std\s*::\s*)?ignore$/.test(q) ? '' : q + ' = get<' + k + '>(' + v + ');')).filter(Boolean)].join('\n' + I));
  }
  return code;
}

// return {a, b}; i ispisi({a, b}); → pomoćna varijabla (pseudokod nema vrijednost u vitičastim zagradama unutar izraza, C ne kopira tekst)
function temps(src, b) {
  let code = src, m = mask(code), n = 0; const used = new Set(m.match(/[A-Za-z_]\w*/g) || []), fresh = () => { let q; do q = 'novi' + (++n > 1 ? n : ''); while (used.has(q)); used.add(q); return q; };
  const FN = new Map(); for (const x of m.matchAll(/^([A-Za-z_][^\n;{}()=]*?[\s>*&])(\w+)\s*\(([^;{}]*)\)\s*\{/gm)) { const o = x.index + x[0].indexOf('(', x[1].length + x[2].length); FN.set(x[2], { r: x[1].trim(), a: x.index, z: endOf(m, x.index + x[0].length - 1), p: splitT(code.slice(o + 1, endOf(m, o))).map(a => a.replace(/\bconst\b|&/g, '').replace(/\s*\w+\s*$/, '').trim()) }); }
  const E = [], obj = t => t && !/\*|^(?:vector|void|auto|int|double|float|char|bool|string|long)\b/.test(t);
  for (const x of m.matchAll(/([;{})]|\belse)(\s*)(?:return\s*(?=\{)|(\w+)\s*(?=\())/g)) {
    const s = x.index + x[1].length + x[2].length, o = x.index + x[0].length, z = endOf(m, o); if (z < 0 || !/^\s*;/.test(m.slice(z + 1))) continue; const e = m.indexOf(';', z) + 1, I = code.slice(code.lastIndexOf('\n', s - 1) + 1, s).match(/^[ \t]*/)[0], D = []; let t;
    if (!x[3]) { const f = [...FN.values()].find(f => s > f.a && s < f.z); if (b === 'c' || !f || !obj(f.r)) continue; const v = fresh(); D.push(f.r + ' ' + v + ' = ' + code.slice(o, z + 1) + ';'); t = 'return ' + v + ';'; }
    else { const f = FN.get(x[3]); if (!f) continue; const A = args(m, o), S = A.map(([p, q], k) => { const w = code.slice(p, q).trim(), y = /^(?:make_(?:pair|tuple)\s*)?([({][^]*[)}])$/.exec(w); if (!y || !obj(f.p[k]) || w[0] === '(') return w; const v = fresh(); D.push(f.p[k] + ' ' + v + ' = {' + y[1].slice(1, -1) + '};'); return v; }); if (!D.length) continue; t = x[3] + '(' + S.join(', ') + ');'; }
    const one = x[1] === 'else' || x[1] === ')'; E.push([s, e, one ? '{ ' + [...D, t].join(' ') + ' }' : [...D, t].join('\n' + I)]);
  }
  for (const [a, z, t] of E.reverse()) code = code.slice(0, a) + t + code.slice(z); return code;
}

/* ---------- C++ za jezike u kojima se parovi ne uspoređuju i ne mijenjaju član po član ---------- */
// p < q → (p.first < q.first || p.first == q.first && p.second < q.second);  p.first++ → p.first = p.first + 1
function norm(src, b) {
  let code = src, m = mask(code); if (!/\b(?:pair|tuple)\s*</.test(m)) return src;
  const inner = t => t.slice(t.indexOf('<') + 1, t.lastIndexOf('>')), V = new Map(), cut = (a, z, t) => { code = code.slice(0, a) + t + code.slice(z); m = mask(code); };
  for (const x of m.matchAll(/\b(?:pair|tuple)\s*</g)) {
    let d = 0, k = x.index + x[0].length - 1; for (; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>' && !--d) break; else if (/[;{}()]/.test(m[k])) { k = m.length; } } if (k >= m.length) continue;
    const t = code.slice(x.index, k + 1); let e = k + 1, dd = 0; for (; e < m.length; e++) { if (m[e] === '{' && !dd && /\)\s*(?:const\s*)?$/.test(m.slice(k, e))) break; if ('([{'.includes(m[e])) dd++; else if (')]}'.includes(m[e])) { if (--dd < 0) break; } else if (m[e] === ';' && !dd) break; }
    const par = m[e] === ')'; let s = k + 1; dd = 0; for (let i = s; i <= e; i++) { if (i < e && '([{'.includes(m[i])) dd++; else if (i < e && ')]}'.includes(m[i])) dd--; if (i === e || m[i] === ',' && !dd) { const y = /^\s*&?\s*(\w+)\s*((?:\[[^\]]*\])*)/.exec(m.slice(s, i)); if (y) V.set(y[1], { t, n: (y[2].match(/\[/g) || []).length }); s = i + 1; if (par) break; } }
  }
  // pair<int, int>{a, b} i pair<int, int>(a, b) kao izraz → make_pair(a, b)
  for (let g = 0, f = 0; g < 500; g++) { const re = /(?:[=(,{<?:]|\breturn)\s*((pair|tuple)\s*<(?:[^<>;{}()]|<(?:[^<>;{}()]|<[^<>;{}()]*>)*>)*>)\s*(?=[({])/g; re.lastIndex = f; const x = re.exec(m); if (!x) break; f = x.index + 1; const o = x.index + x[0].length, z = endOf(m, o); if (z < 0) continue; const a = x.index + x[0].indexOf(x[1]); cut(a, z + 1, args(m, o).length ? 'make_' + x[2] + '(' + code.slice(o + 1, z) + ')' : x[1] + code.slice(o, z + 1)); }
  // cjelobrojno dijeljenje u članu tipa int
  for (let g = 0, f = 0; g < 500; g++) {
    const re = /\breturn\s*(?:make_(?:pair|tuple)\s*)?(?=[({])|((?:pair|tuple)\s*<(?:[^<>;{}()]|<[^<>;{}()]*>)*>)\s*\w+\s*(?:=\s*(?:make_(?:pair|tuple)\s*)?)?(?=[({])/g; re.lastIndex = f; const x = re.exec(m); if (!x) break; f = x.index + 1; const o = x.index + x[0].length, z = endOf(m, o); if (z < 0 || !m.slice(o, z).includes('/')) continue;
    let T = x[1]; if (!T) { const H = [...m.slice(0, x.index).matchAll(/^([A-Za-z_][^\n;{}()=]*?[\s>*&])\w+\s*\([^;{}]*\)\s*\{/gm)].pop(); T = H && /^(?:pair|tuple)\s*<.*>\s*$/.test(H[1]) ? H[1].trim() : null; } if (!T || m[z + 1] !== ';') continue;
    const L = splitT(inner(T)), A = args(m, o); if (A.length !== L.length) continue; for (let k = L.length - 1; k >= 0; k--) { const e = code.slice(...A[k]).trim(); if (/^(?:int|long|long long|short)$/.test(L[k]) && /\//.test(mask(e)) && !/^\(int\)/.test(e)) cut(A[k][0], A[k][1], (/^\s/.test(code.slice(...A[k])) ? ' ' : '') + '(int)(' + e + ')'); }
  }
  if (!V.size) return code;
  const OP = '(?:[A-Za-z_]\\w*)(?:\\[[^\\[\\]]*\\])*', ty = e => { const y = /^(\w+)((?:\[[^\[\]]*\])*)$/.exec(e.trim()), v = y && V.get(y[1]); return v && (y[2].match(/\[/g) || []).length === v.n ? v.t : null; };
  const mem = (e, T, k) => (splitT(T).length === 2 ? e + (k ? '.second' : '.first') : 'get<' + k + '>(' + e + ')');
  const eq = (x, y, t) => splitT(inner(t)).map((q, k) => { const a = mem(x, inner(t), k), c = mem(y, inner(t), k); return /^(?:pair|tuple)\s*</.test(q) ? eq(a, c, q) : a + ' == ' + c; }).join(' && ');
  const lt = (x, y, t) => { const L = splitT(inner(t)), go = k => { const a = mem(x, inner(t), k), c = mem(y, inner(t), k), l = /^(?:pair|tuple)\s*</.test(L[k]) ? '(' + lt(a, c, L[k]) + ')' : a + ' < ' + c, q = /^(?:pair|tuple)\s*</.test(L[k]) ? eq(a, c, L[k]) : a + ' == ' + c; return k === L.length - 1 ? l : l + ' || (' + q + ' && ' + (k === L.length - 2 ? go(k + 1) : '(' + go(k + 1) + ')') + ')'; }; return go(0); };
  if (/^(?:js|java|cs)$/.test(b)) for (let f = 0, g = 0; g < 500; g++) {
    const re = new RegExp('(?<![\\w.\\])]\\s*|>)(' + OP + ')\\s*(==|!=|<=|>=|<|>)(?![<>=])\\s*(' + OP + ')(?!\\s*[\\w.(\\[])', 'g'); re.lastIndex = f; const x = re.exec(m); if (!x) break; f = x.index + 1; const T = ty(x[1]), U = ty(x[3]); if (!T || !U || b === 'cs' && /^[=!]=$/.test(x[2])) continue;
    const o = x[2], r = /^[=!]=$/.test(o) ? eq(x[1], x[3], T) : /^(?:<|>=)$/.test(o) ? lt(x[1], x[3], T) : lt(x[3], x[1], T), nt = /^(?:!=|<=|>=)$/.test(o), alone = /\(\s*$/.test(m.slice(0, x.index)) && /^\s*\)/.test(m.slice(x.index + x[0].length)); cut(x.index, x.index + x[0].length, nt ? '!(' + r + ')' : alone ? r : '(' + r + ')');
  }
  if (/^(?:java|py)$/.test(b)) for (let f = 0, g = 0; g < 500; g++) {
    const M = '(?:' + OP + '\\s*\\.\\s*(?:first|second)|get\\s*<\\s*\\d+\\s*>\\s*\\(\\s*' + OP + '\\s*\\))', re = new RegExp('(?<=(?:^|[;{})])\\s*)(?:(' + M + ')\\s*(?:(\\+\\+|--)|([-+*/%])=\\s*([^;]*))|(\\+\\+|--)\\s*(' + M + '))\\s*;', 'g'); re.lastIndex = f; const x = re.exec(m); if (!x) break; f = x.index + 1;
    const L = x[1] || x[6], inc = x[2] || x[5], r = x[4] === undefined ? '1' : code.slice(x.index + x[0].indexOf('=') + 1, x.index + x[0].lastIndexOf(';')).trim(), op = inc ? inc[0] : x[3]; if (!V.has(/(\w+)(?:\[[^\]]*\])*\s*(?:\.\s*\w+|\))$/.exec(L)?.[1])) continue; cut(x.index, x.index + x[0].length, L + ' = ' + L + ' ' + op + ' ' + (/^[\w.]+$|^"[^"]*"$/.test(r) ? r : '(' + r + ')') + ';');
  }
  return code;
}

/* ---------- strukture Par_… i Ntorka_… → pair i tuple ---------- */
function up(src) {
  let code = src; const T = []; let tup = false;
  for (let g = 0; g < 200; g++) {
    const x = /^struct ((?:Par|Ntorka)_[\p{L}\p{N}_]+)\s*\{([^{}()]*)\};[ \t]*\n(?:[ \t]*\n)?/mu.exec(code); if (!x) break;
    const F = x[2].replace(/\/\/.*/g, '').split(';').map(s => s.trim()).filter(Boolean).flatMap(s => { const y = /^(.*?[\s*&>])\s*([\w, ]+)$/s.exec(s); return y ? y[2].split(',').map(n => [y[1].trim(), n.trim()]) : [[s, '']]; }), N = F.map(f => f[1]).join();
    const pr = /^Par_/.test(x[1]); if (pr ? N !== 'first,second' : F.length < 1 || N !== F.map((f, k) => 'e' + k).join()) return src;
    const t = (pr ? 'pair<' : 'tuple<') + F.map(f => f[0]).join(', ') + '>'; if (!pr) tup = true; T.push(t);
    code = code.slice(0, x.index) + code.slice(x.index + x[0].length); const M = mask(code), H = [...M.matchAll(new RegExp('(?<![\\p{L}\\p{N}_])(?:struct\\s+)?' + x[1] + '(?![\\p{L}\\p{N}_])', 'gu'))];
    for (const h of H.reverse()) code = code.slice(0, h.index) + t + code.slice(h.index + h[0].length);
  }
  if (!T.length) return src;
  // pair i tuple imaju zadane vrijednosti: = {0} i = {} nisu potrebni
  for (const t of new Set(T)) for (let i = -1; (i = code.indexOf(t + ' ', i + 1)) >= 0; ) { const y = /^[A-Za-z_]\w*(?:\[\w+\])?( = \{0?\})(?=;)/.exec(code.slice(i + t.length + 1)); if (y) { const a = i + t.length + 1 + y[0].length - y[1].length; code = code.slice(0, a) + code.slice(a + y[1].length); } }
  if (tup) for (let g = 0; g < 5000; g++) {
    const m = mask(code), x = /(\.|->)e(\d+)(?!\w)(?!\s*\()/.exec(m); if (!x) break; const a = recv(m, x.index), r = code.slice(a, x.index); if (a >= x.index) break;
    code = code.slice(0, a) + 'get<' + x[2] + '>(' + (x[1] === '->' ? '*' : '') + r + ')' + code.slice(x.index + x[0].length);
  }
  const inc = n => { if (new RegExp('#include\\s*<' + n + '>').test(code)) return; const L = [...code.matchAll(/^#include[^\n]*\n/gm)].pop(), at = L ? L.index + L[0].length : 0; code = code.slice(0, at) + '#include <' + n + '>\n' + code.slice(at); };
  if (T.some(t => /^pair/.test(t))) inc('utility'); if (tup) inc('tuple');
  return code;
}
// C: tip koji je ostao zapisan kao pair<…> ili tuple<…> (npr. povratni tip metode) dobiva ime strukture
const KEY = { long: 'long', 'long long': 'long', 'long int': 'long' }, key = t => { t = t.trim(); const p = (t.match(/\*/g) || []).length; t = t.replace(/\*/g, '').trim(); const y = /^(pair|tuple|vector)\s*<([\s\S]*)>$/.exec(t); return (y ? (y[1] === 'vector' ? 'vector' : splitT(y[2]).length === 2 ? 'Par' : 'Ntorka') + '_' + splitT(y[2]).map(key).join('_') : KEY[t] || t) + '_p'.repeat(p); };
function left(code) { const S = [...code.matchAll(/^typedef struct ((?:Par|Ntorka)_[\p{L}\p{N}_]+)/gmu)].map(x => x[1]), nk = s => s.replace(/_p(?=_|$)/g, '').replace(/(?<=_)string(?=_|$)/g, 'char'); for (let g = 0; g < 500; g++) { const m = mask(code), x = /\b(?:pair|tuple)\s*<([^<>]*)>/.exec(m); if (!x) return code; const k0 = key(code.slice(x.index, x.index + x[0].length)), H = S.filter(s => nk(s) === nk(k0)); code = code.slice(0, x.index) + (S.includes(k0) || !H.length ? k0 : H[0]) + code.slice(x.index + x[0].length); } return code; }

const f0 = self.ZTranslate.translate, SB = /\bauto\s*(?:const\s*)?&{0,2}\s*\[|\btie\s*\(|\breturn\s*\{/, MEM = new Map(), nrm = s => String(s).replace(/[ \t]+$/gm, '').trim();
const f = function (code, F, G, ...r) {
  const a = L0(F), b = L0(G), src = String(code); if (a === b) return f0(code, F, G, ...r);
  const tr = (c, x, y) => f0(c, x, y, ...r), old = MEM.get(a + '\u0001' + nrm(src)); if (old) return old.b === b ? old.c : f(old.c, old.b, b, ...r);
  // C sa strukturama Par_… najprije postaje C++ s pair
  if (a === 'c' && b !== 'cpp' && GEN.test(mask(src)) && /\b(?:Par|Ntorka)_/.test(src)) try { const c = up(tr(src, 'c', 'cpp')); if (!GEN.test(mask(c))) return f(c, 'cpp', b, ...r); } catch { /* prevodi se kako je napisano */ }
  let out, e0; const PT = /\b(?:pair|tuple)\s*</.test(mask(src)); let c1 = src;
  if (a === 'cpp' && PT && !self.ZDyn.uses(src, 'cpp')) { c1 = flat(src, true); if (b !== 'c') c1 = norm(c1, b); }
  try { out = f0(c1 === src ? code : c1, F, G, ...r); } catch (e) { e0 = e; }
  if (e0) {
    const tupC = b === 'c' && /nema parove/.test(e0.message), sb = a === 'cpp' && (PT || SB.test(mask(src))); if (!tupC && !sb) throw e0;
    try { let c = flat(a === 'cpp' ? src : f0(code, F, 'cpp', ...r)); if (/^(?:c|pseudo)$/.test(b)) c = temps(c, b); const fo = self.ZDyn.force; self.ZDyn.force = tupC || PT || fo; try { out = f0(c, 'cpp', b, ...r); } finally { self.ZDyn.force = fo; } }
    catch (e) { e = tupC && !/nema parove/.test(e.message) ? e : e0; if (e.dyn) e.message = e.message.replace(' uz dinamičku memoriju', ''); throw e; }
  }
  if (b === 'cpp' && GEN.test(out)) out = up(out);
  if (b === 'c' && /\b(?:pair|tuple)\s*</.test(out)) out = left(out);
  if (e0) { if (MEM.size > 200) MEM.clear(); MEM.set(b + '\u0001' + nrm(out), { b: a, c: src }); }
  return out;
};
/* ---------- priprema izvornika ---------- */
const CODE = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, blank = s => s.replace(CODE, w => w.replace(/[^\n]/g, ' '));
// zamijeni(&a[++i], &a[j]) ili swap(a[i++], a[j]): promjena indeksa izdvaja se ispred ili iza poziva jer se u drugim jezicima izraz ponavlja
const incs = src => {
  let c = src; const re = /(?<![\w.>])(\w+)(\s*\()([^;{}\n]*)\)\s*;/g;
  for (let g = 0, at = 0; g < 500; g++) {
    const m = blank(c); re.lastIndex = at; const x = re.exec(m); if (!x) break; at = x.index + x[1].length; if (/^(?:for|while|if|switch|return|printf|scanf|sizeof)$/.test(x[1])) continue;
    const A = x[3], own = new RegExp('(?:^|[\\s*])' + x[1] + '\\s*\\([^;{}()]*(?:\\*|&)[^;{}()]*\\)\\s*[;{]', 'm').test(m) && !new RegExp('\\breturn\\s+' + x[1] + '\\s*\\(').test(m); if (x[1] !== 'swap' && !(own && /&\s*\w+\s*\[\s*(?:\+\+|--|\w+\s*(?:\+\+|--))/.test(A))) continue;
    const H = [...A.matchAll(/(?<=\[\s*)(?:(\+\+|--)\s*(\w+)|(\w+)\s*(\+\+|--))(?=\s*\])/g)]; if (!H.length || (A.match(/\+\+|--/g) || []).length !== H.length) continue;
    const V = H.map(h => h[2] || h[3]); if (V.some(v => (A.match(new RegExp('(?<![\\w.])' + v + '(?!\\w)', 'g')) || []).length > 1)) continue;
    const bef = m.slice(0, x.index), pc = /(\S)\s*$/.exec(bef), els = /\belse\s*$/.test(bef); if (pc && !/[;{})]/.test(pc[1]) && !els) continue;
    const st = x.index, a0 = st + x[1].length + x[2].length; let arg = c.slice(a0, a0 + A.length); for (const h of [...H].reverse()) arg = arg.slice(0, h.index) + (h[2] || h[3]) + arg.slice(h.index + h[0].length);
    const pre = H.filter(h => h[1]).map(h => h[2] + h[1] + ';'), post = H.filter(h => h[4]).map(h => h[3] + h[4] + ';'), call = c.slice(st, a0) + arg + ');', S = [...pre, call, ...post], ls = c.lastIndexOf('\n', st - 1) + 1, ind = /^[ \t]*/.exec(c.slice(ls))[0], brc = pc && pc[1] === ')' || els;
    const alone = !c.slice(ls, st).trim(); let t; if (!brc) t = S.join(alone ? '\n' + ind : ' '); else t = '{ ' + S.join(' ') + ' }';
    c = c.slice(0, st) + t + c.slice(st + x[0].length); at = st + t.length;
  }
  return c;
};
// C: oznaka case traži pravu konstantu, a const int to nije
const caseC = out => { let c = out; for (const x of [...blank(out).matchAll(/^[ \t]*(?:static )?const (?:int|char|long|long long) (\w+) = (-?\w+|' *');[ \t]*\n/gm)]) if (new RegExp('\\bcase ' + x[1] + '\\s*:').test(out)) { const line = out.slice(x.index, x.index + x[0].length), y = /const [\w ]+? (\w+) = (.+);/.exec(line); if (!y || c.split(line).length !== 2) continue; c = c.replace(line, () => ''); const L = [...c.matchAll(/^#(?:include|define)[^\n]*\n/gm)].pop(), at = L ? L.index + L[0].length : 0; c = c.slice(0, at) + '#define ' + y[1] + ' ' + y[2] + '\n' + c.slice(at); } return c; };
// C: const char r[100] = ""; strcpy(r, …): tekst koji se puni poslije deklaracije nije const
const strC = out => out.replace(/\bconst (char (\w+)\[[^\]\n]*\] = "";)/g, (w, d, n) => (new RegExp('\\b(?:strcpy|strcat|sprintf|scanf|fgets)\\([^;\\n]*\\b' + n + '\\b').test(out) ? d : w));
// C: printf s funkcijom koja vraća tekst (static spremnik) i još jednim pozivom: svaki poziv dobiva svoj printf jer bi drugi mogao pregaziti tekst
const prnC = out => {
  const m = blank(out), FT = new Set([...m.matchAll(/^char \*(\w+)\([^;{}]*\)\s*\{/gm)].map(x => x[1])), FA = new Set([...m.matchAll(/^(?!return\b)\w[\w \t*]*?[ *](\w+)\([^;{}]*\)\s*\{/gm)].map(x => x[1])); if (!FT.size) return out;
  const spl = (s, k) => { const A = []; let d = 0, q = 0; for (let j = 0; j <= k.length; j++) { if (j === k.length || k[j] === ',' && !d) { A.push(s.slice(q, j).trim()); q = j + 1; } else if ('([{'.includes(k[j])) d++; else if (')]}'.includes(k[j])) d--; } return A; };
  return out.replace(/^([ \t]*)printf\(("(?:[^"\\\n]|\\.)*"), (.*)\);$/gm, (w, ind, fm, rest) => {
    const A = spl(rest, blank(rest)), has = (a, S) => [...blank(a).matchAll(/(?<![\w.>])(\w+)\(/g)].some(x => S.has(x[1])), U = A.map(a => has(a, FA)); if (U.filter(Boolean).length < 2 || !A.some(a => has(a, FT))) return w;
    const D = fm.slice(1, -1).match(/%%|%[-+ #0-9.]*(?:ll|l|h|z)?[a-zA-Z]|[^%]+/g) || []; if (D.join('') !== fm.slice(1, -1) || D.filter(x => /^%[^%]/.test(x)).length !== A.length) return w;
    const S = [{ f: '', a: [], u: false }]; let k = 0; for (const d of D) { let z = S[S.length - 1]; if (!/^%[^%]/.test(d)) { z.f += d; continue; } if (U[k] && z.u) S.push(z = { f: '', a: [], u: false }); z.f += d; z.a.push(A[k]); z.u = z.u || U[k]; k++; }
    return S.map(z => ind + 'printf("' + z.f + '", ' + z.a.join(', ') + ');').join('\n');
  });
};
// funkcija koju je korisnik nazvao sortiraj nije ugrađena naredba sortiraj
const SRT = /\b(?:funkcija|procedura|void|def|function|bool|int|cijeli)\s+(?:[\p{L}\w[\]]+\s+)?sortiraj\s*\(/iu, SR = /(?<![\p{L}\w])sortiraj(?=\s*\()/gu;
const f2 = function (code, F, G, ...r) {
  const a = L0(F), b = L0(G); if (a === b) return f(code, F, G, ...r); let src = String(code); const srt = SRT.test(blank(src)); if (srt) src = src.replace(SR, 'sortirajNiz_');
  if ((a === 'cpp' ? b !== 'cpp' : a === 'c' && !/^(?:c|cpp)$/.test(b)) && /\[\s*(?:\+\+|--)|(?:\+\+|--)\s*\]/.test(src)) src = incs(src);
  let out = f(src === String(code) ? code : src, F, G, ...r); if (b === 'c' && /\bcase [A-Za-z_]/.test(out)) out = caseC(out); if (b === 'c' && /\bconst char \w+\[/.test(out)) out = strC(out); if (b === 'c' && /^char \*\w+\(/m.test(out)) out = prnC(out); return srt ? out.replace(/sortirajNiz_(?=\s*\()/g, 'sortiraj') : out;
};
self.ZTranslate.translate = Object.assign(f2, f0);
self.ZPar = { prep: (c, b) => { c = flat(c); if (/^(?:c|pseudo)$/.test(b)) c = temps(c, 'pseudo'); return norm(c, b); }, left, flat, temps, norm, up, forget: () => MEM.clear() };
})();
