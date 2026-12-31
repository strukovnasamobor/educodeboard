/* pokazivač na redak matrice int (*p)[3] i parametri T (&m)[R][S]:
   prije prevođenja svode se na oblike koje prevoditelj zna; C i C++ zadržavaju pokazivač, ostali jezici dobivaju redni broj retka */
(function () {
const DECL = /(?<![\w)\]>.])((?:const\s+)?(?:(?:unsigned|signed|long|short)\s+)*[A-Za-z_]\w*(?:::\w+)?)\s*\(\s*([*&])\s*(?:const\s+)?(\w+)\s*\)\s*((?:\[[^\[\]]*\]\s*)+)/g;
const NOT = /^(return|else|case|throw|new|delete|do|goto|sizeof|and|or|not|if|while|for|switch)$/;
// char (*p)[100] je polje tekstova i ima svoj zapis
const CH = x => x[2] === '*' && /\bchar$/.test(x[1]);
const has = c => { if (has2(c) || PV3.test(c)) return true; DECA.lastIndex = 0; const q = DECA.test(c); DECA.lastIndex = 0; return q && !/\bchar\s*\(\s*\*\s*\w+\s*\[/.test(c) || has0(c); };
const has0 = c => [...String(c).matchAll(DECL)].some(x => !NOT.test(x[1]) && !CH(x));
// tekst i komentari → oznake iste vrste; vraćaju se na kraju
function hide(c) { const S = []; const s = c.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, m => { S.push(m); return m[0] === '/' ? '\u0002' + (S.length - 1) + '\u0002' : '"\u0001' + (S.length - 1) + '\u0001"'; }); return [s, t => t.replace(/"\u0001(\d+)\u0001"|\u0002(\d+)\u0002/g, (m, a, b) => S[a || b])]; }
function close(s, i) { const o = s[i], c = { '(': ')', '[': ']', '{': '}' }[o]; for (let d = 0, k = i; k < s.length; k++) { if (s[k] === o) d++; else if (s[k] === c && !--d) return k; } return -1; }
function split(s) { const r = []; let d = 0, a = 0; for (let k = 0; k < s.length; k++) { if (/[(\[{]/.test(s[k])) d++; else if (/[)\]}]/.test(s[k])) d--; else if (s[k] === ',' && !d) { r.push(s.slice(a, k)); a = k + 1; } } if (s.slice(a).trim() || r.length) r.push(s.slice(a)); return r; }
const dimsOf = t => [...t.matchAll(/\[([^\[\]]*)\]/g)].map(x => x[1].trim());
// kraj naredbe koja počinje na i
function stEnd(s, i) { while (/\s/.test(s[i])) i++; if (s[i] === '{') return close(s, i) + 1; const h = /^(for|if|while)\s*\(/.exec(s.slice(i)); if (h) { const e = stEnd(s, close(s, i + h[0].length - 1) + 1), z = /^\s*else\b/.exec(s.slice(e)); return h[1] === 'if' && z ? stEnd(s, e + z[0].length) : e; } for (let d = 0; i < s.length; i++) { if (/[(\[{]/.test(s[i])) d++; else if (/[)\]}]/.test(s[i])) d--; else if (s[i] === ';' && !d) return i + 1; } return s.length; }
// funkcije na vrhu programa
function funs(s) {
  const r = []; let d = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '}') d--; if (s[i] === '{') d++; if (s[i] !== '(' || d) continue;
    const n = /([A-Za-z_]\w*)\s*$/.exec(s.slice(0, i)), q = close(s, i); if (q < 0) return r; const b = /^\s*(?:const\s*)?\{/.exec(s.slice(q + 1));
    if (!n || !b) { i = q; continue; } const o = q + b[0].length, e = close(s, o); if (e < 0) return r;
    let a = n.index; while (a > 0 && !/[;}#\u0002]/.test(s[a - 1])) a--; if (s[a - 1] === '#') a = s.indexOf('\n', a) + 1; const l0 = s.slice(a, n.index), inc = l0.lastIndexOf('\n#'); if (inc >= 0) a = s.indexOf('\n', a + inc + 1) + 1;
    r.push({ name: n[1], a, nm: n.index, p0: i + 1, p1: q, b0: o, b1: e + 1 }); i = e;
  }
  return r;
}
const cst = (s, x) => { for (let k = 0; k < 5 && !/^\d+$/.test(x); k++) { const m = new RegExp('(?:#\\s*define\\s+' + x + '\\s+|\\b(?:const|constexpr)\\s+(?:\\w+\\s+)*' + x + '\\s*=\\s*)(\\w+)').exec(s); if (!/^\w+$/.test(x) || !m) break; x = m[1]; } return x; };
// veličine polja koje vrijede na mjestu at
function sizes(s, name, at) {
  let r = null; const F = funs(s).find(f => at >= f.p0 && at < f.b1);
  for (const x of s.matchAll(new RegExp('[\\w>*&]\\s+(?:[\\w\\[\\]\\s={},.\\u0001"-]*,\\s*)?' + name + '\\s*((?:\\[[^\\[\\]]*\\]\\s*)+)(=?)', 'g'))) {
    if (/^\s*(return|else)\b/.test(x[0]) || x.index > at) continue; const f = funs(s).find(g => x.index >= g.p0 && x.index < g.b1); if (f && (!F || f.a !== F.a)) continue;
    const d = dimsOf(x[1]); if (d[0] === '' && x[2]) { const k = x.index + x[0].length, j = s.slice(k).search(/\S/) + k; if (s[j] === '{') d[0] = String(split(s.slice(j + 1, close(s, j))).filter(y => y.trim()).length); else { const t = /^"\u0001/.exec(s.slice(j)); if (t) d[0] = '?'; } }
    r = d;
  }
  return r;
}
const INB = (s, i) => funs(s).some(f => i >= f.b0 && i < f.b1);
const calls = (s, name) => { const r = []; for (const x of s.matchAll(new RegExp('(?<![\\w.>])' + name + '\\s*(?:<[^<>;(){}]*>\\s*)?\\(', 'g'))) { if ((INB(s, x.index) ? /\w\s+$/ : /[\w>*&]\s+[*&]*$/).test(s.slice(0, x.index)) && !/\b(return|else|case|do)\s+$/.test(s.slice(0, x.index))) continue; const o = x.index + x[0].length - 1, q = close(s, o); if (q > 0) r.push({ a: x.index, o, q, args: split(s.slice(o + 1, q)) }); } return r; };

/* ---------- T (&m)[R][S] ---------- */
function refs(s, mode, txt) {
  for (let g = 0; g < 60; g++) {
    const M = [...s.matchAll(DECL)].filter(x => x[2] === '&' && !NOT.test(x[1])); if (!M.length) return s;
    const F = funs(s), f = [...F].reverse().find(q => M.some(x => x.index >= q.p0 && x.index < q.p1)); if (!f) return s;
    const T = /^([\s\S]*?)template\s*<([^<>]*)>(\s*)/.exec(s.slice(f.a, f.nm)), tp = T ? split(T[2]).map(x => x.trim()) : [];
    const SZ = new Map(); for (const t of tp) { const q = /^(?:(?:const|unsigned|long|short|int|size_t|std::size_t)\s+)+(\w+)/.exec(t); if (q) SZ.set(q[1], t); }
    const P = split(s.slice(f.p0, f.p1)), pr = P.map(p => { DECL.lastIndex = 0; const x = DECL.exec(p); DECL.lastIndex = 0; return x && x[2] === '&' ? { ty: x[1], n: x[3], d: dimsOf(x[4]) } : null; });
    // pozivi određuju veličine
    const C = calls(s, f.name).filter(c => c.a < f.a || c.a >= f.b1).map(c => {
      const v = {}, t = []; let ok = true; pr.forEach((p, i) => { if (!p) return; const a = (c.args[i] || '').trim(), z = /^\w+$/.test(a) ? sizes(s, a, c.a) : null; if (!z || z.length !== p.d.length) { ok = false; return; } p.d.forEach((d, k) => { if (SZ.has(d)) v[d] = z[k]; if (k) t.push(cst(s, z[k])); }); });
      return ok ? { ...c, v, key: t.join('_') } : null;
    }).filter(Boolean);
    let body = s.slice(f.b0, f.b1); const keys = [...new Set(C.map(c => c.key))], many = keys.length > 1 && /^(c|cpp|pseudo)$/.test(mode);
    for (const p of pr) if (p) { // sizeof(a) / sizeof(a[0]), size(a), for (T x : a)
      const N = p.d[0]; body = body.replace(new RegExp('\\bsizeof\\s*\\(?\\s*' + p.n + '\\s*\\)?\\s*/\\s*sizeof\\s*\\(?\\s*(?:' + p.n + '\\s*\\[\\s*0\\s*\\]|\\*\\s*' + p.n + '|\\w+)\\s*\\)?|\\b(?:std::)?size\\s*\\(\\s*' + p.n + '\\s*\\)', 'g'), N);
      body = each(body, p.n, p.d);
    }
    const use = [...SZ.keys()].filter(n => new RegExp('\\b' + n + '\\b').test(body) || pr.some(p => p && p.d.includes(n) && 0));
    const tpl = tp.filter(t => ![...SZ.values()].includes(t)), head = T ? T[1] + (tpl.length ? 'template <' + tpl.join(', ') + '>' + T[3] : T[3].replace(/^\s*\n/, '')) + s.slice(f.a + T[0].length, f.nm) : s.slice(f.a, f.nm);
    const mk = key => { const t = (key || '').split('_'); let j = 0; const Q = P.map((p, i) => { const q = pr[i]; if (!q) return p; return (/^\s*/.exec(p)[0]) + q.ty + ' ' + q.n + '[' + (/^\d+$/.test(q.d[0]) ? q.d[0] : '') + ']' + q.d.slice(1).map(d => '[' + (t[j++] || (SZ.has(d) ? '10' : d)) + ']').join(''); }); return head + f.name + (many ? '_' + key : '') + '(' + Q.concat(use.map(n => ' int ' + n)).join(',') + s.slice(f.p1, f.b0) + body; };
    const big = keys.slice().sort((a, b) => Math.max(...b.split('_')) - Math.max(...a.split('_')))[0], E = [[f.a, f.b1, many ? keys.map((k, i) => (i ? mk(k).replace(/^\s*/, '') : mk(k))).join('\n\n') : mk(big)]];
    for (const c of C) { const L = c.v; E.push([c.a, c.q + 1, f.name + (many ? '_' + c.key : '') + '(' + c.args.concat(use.map(n => ' ' + (L[n] === '?' ? '0' : L[n]))).join(',') + ')']); }
    // pozivi unutar iste funkcije (rekurzija) nose iste veličine
    E.sort((a, b) => b[0] - a[0]); let z = s; for (const [a, b, t] of E) z = z.slice(0, a) + t + z.slice(b); if (z === s) return s; s = z;
  }
  return s;
}
// for (T x : a) nad parametrom → for po indeksu
function each(b, n, d) {
  const IT = ['i', 'j', 'k', 'r', 's', 'q'];
  for (let g = 0; g < 30; g++) {
    const x = new RegExp('\\bfor\\s*\\(\\s*((?:const\\s+)?[\\w:]+(?:\\s*[*&]+\\s*|\\s+))(\\w+)\\s*:\\s*' + n.replace(/[[\]+]/g, '\\$&') + '\\s*\\)').exec(b); if (!x) return b;
    const e0 = x.index + x[0].length, e = stEnd(b, e0); let v = IT.find(i => !new RegExp('\\b' + i + '\\b').test(b)) || 'ind'; for (let k = 2; new RegExp('\\b' + v + '\\b').test(b); k++) v = 'ind' + k;
    let t = b.slice(e0, e); const el = n + '[' + v + ']', row = d.length > 1;
    if (row || /&/.test(x[1])) { t = t.replace(new RegExp('(?<![\\w.])' + x[2] + '\\b', 'g'), el); if (row) t = each(t, el, d.slice(1)); }
    else { const dc = x[1] + x[2] + ' = ' + el + ';', k = t.search(/\S/); t = t[k] === '{' ? t.slice(0, k + 1) + ' ' + dc + t.slice(k + 1) : ' { ' + dc + ' ' + t.trim() + ' }'; }
    b = b.slice(0, x.index) + 'for (int ' + v + ' = 0; ' + v + ' < ' + d[0] + '; ' + v + '++)' + t + b.slice(e);
  }
  return b;
}

/* ---------- int (*p)[3] ---------- */
const E0 = '([^()\\[\\];]+?)';
const norm = (s, p) => { const K = []; return norm0(s.replace(DECL, (m, t) => (NOT.test(t) ? m : (K.push(m), '\u0004' + (K.length - 1) + '\u0004'))), p).replace(/\u0004(\d+)\u0004/g, (m, k) => K[k]); };
const PM = { '99993': ['', '++'], '99994': ['', '--'], '99995': ['++', ''], '99996': ['--', ''] };
const norm0 = (s, p) => s
  // (*p++)[1] → p[99993][1]; oznaka se kasnije vraća, odnosno postaje a[p++][1]
  .replace(new RegExp('\\(\\s*\\*\\s*(?:\\(\\s*)?(\\+\\+|--|)\\s*' + p + '\\s*(\\+\\+|--|)\\s*(\\)\\s*)?\\)(?=\\s*\\[)', 'g'), (m, a, b, c, i, w) => (!a === !b || w.slice(i, i + m.length).split('(').length !== m.split(')').length ? m : p + '[' + Object.keys(PM).find(k => PM[k][0] === a && PM[k][1] === b) + ']'))
  .replace(new RegExp('\\*\\s*\\*\\s*(\\+\\+|--|)' + p + '\\b\\s*(\\+\\+|--|)(?!\\s*\\[)', 'g'), (m, a, b) => (!a === !b ? m : p + '[' + Object.keys(PM).find(k => PM[k][0] === a && PM[k][1] === b) + '][0]'))
  .replace(new RegExp('\\*\\s*\\(\\s*\\*\\s*\\(\\s*' + p + '\\s*\\+\\s*' + E0 + '\\s*\\)\\s*\\+\\s*' + E0 + '\\s*\\)', 'g'), p + '[$1][$2]')
  .replace(new RegExp('\\*\\s*\\(\\s*' + p + '\\s*\\[' + E0 + '\\]\\s*\\+\\s*' + E0 + '\\s*\\)', 'g'), p + '[$1][$2]')
  .replace(new RegExp('\\*\\s*\\(\\s*\\*\\s*' + p + '\\s*\\+\\s*' + E0 + '\\s*\\)', 'g'), p + '[0][$1]')
  .replace(new RegExp('\\(\\s*\\*\\s*\\(\\s*' + p + '\\s*\\+\\s*' + E0 + '\\s*\\)\\s*\\)(?=\\s*\\[)', 'g'), p + '[$1]')
  .replace(new RegExp('\\(\\s*\\*\\s*' + p + '\\s*\\)(?=\\s*\\[)', 'g'), p + '[0]')
  .replace(new RegExp('\\*\\s*\\*\\s*' + p + '\\b(?!\\s*\\[)', 'g'), p + '[0][0]')
  .replace(new RegExp('\\*\\s*\\(\\s*' + p + '\\s*\\+\\s*' + E0 + '\\s*\\)', 'g'), p + '[$1]')
  .replace(new RegExp('\\*\\s*' + p + '\\b(?!\\s*(?:\\[|\\+\\+|--))', 'g'), p + '[0]');
const NIL = /^(nullptr|NULL|0)$/;
const add = (a, b) => (b === '0' ? a : a === '0' ? b.replace(/^\+\s*/, '') : a + (/^-/.test(b) ? ' - ' + b.slice(1).trim() : ' + ' + b));
const fail = m => { const e = new Error(m); e.pok = 1; throw e; };
// a, a + k, a - k, &a[k] → [a, k]
function parse(x) {
  x = x.trim(); while (x[0] === '(' && close(x, 0) === x.length - 1) x = x.slice(1, -1).trim(); let m;
  if (NIL.test(x)) return ['', '-1']; if ((m = /^(\w+)$/.exec(x)) && !/^\d/.test(x)) return [m[1], '0'];
  if ((m = /^&\s*(\w+)\s*\[([^\[\]]*)\]$/.exec(x))) return [m[1], m[2].trim()];
  if ((m = /^([A-Za-z_]\w*)\s*([+-])\s*([\s\S]+)$/.exec(x))) return [m[1], (m[2] === '-' ? '-' : '') + (m[2] === '-' && /[+-]/.test(m[3]) ? '(' + m[3].trim() + ')' : m[3].trim())];
  if ((m = /^(\d+)\s*\+\s*([A-Za-z_]\w*)$/.exec(x))) return [m[2], m[1]];
  return null;
}
const NEW = /^new\s+([\w\s]+?)\s*\[([^\[\]]+)\]\s*\[([^\[\]]+)\]\s*(?:\(\s*\)|\{\s*\})?$/, MAL = /^(?:\(\s*[\w\s]+\(\s*\*\s*\)\s*\[[^\]]*\]\s*\)\s*)?malloc\s*\(\s*([\s\S]+?)\s*\*\s*sizeof\s*(?:\(\s*([\w\s]+?)\s*\[\s*(\w+)\s*\]\s*\)|\(?\s*\*\s*\w+\s*\)?)\s*\)$/;
// polje polja pokazivača int (*r[2][3])[S]: obrađuje se kao jednodimenzionalno, a r[i][j] se pamti u jednom indeksu i na kraju vraća
const PV3 = /(?<![\w)\]>.])\w+\s*\(\s*\*\s*(\w+)\s*(?:\[[^\[\]]*\]\s*){3,}\)\s*\[/;
const DEC2 = /(?<![\w)\]>.])((?:const\s+)?(?:(?:unsigned|signed|long|short)\s+)*[A-Za-z_]\w*)\s*\(\s*\*\s*(\w+)\s*\[([^\[\]]*)\]\s*\[([^\[\]]*)\]\s*\)\s*((?:\[[^\[\]]*\]\s*)+)/g;
const has2 = c => [...String(c).matchAll(DEC2)].some(x => !NOT.test(x[1]) && !/\bchar$/.test(x[1]));
let D2 = [], RD = [];
const D2N = 1970000000, D2I = 1960000000, d2of = n => (/^197\d{7}$/.test(n) ? D2[+n - D2N] : null);
const ix2 = (i, j) => { i = i.trim(); j = j.trim(); if (/^\d{1,3}$/.test(i) && /^\d{1,3}$/.test(j)) return String(D2I + +i * 10000 + +j); return (/^\w+$/.test(i) ? i : '(' + i + ')') + ' * 99971 + ' + (/[<>=?&|]/.test(j) ? '(' + j + ')' : j); };
// {{a, b}, {c}} → [a, b, c, nullptr]
const flat2 = (t, A, B) => { const R = split(t).map(y => y.trim()).filter(Boolean), nest = R.some(y => y[0] === '{'), w = +B || Math.max(1, ...R.map(y => (y[0] === '{' ? split(y.slice(1, -1)).filter(z => z.trim()).length : 1))), L = []; for (const y of R) if (nest && y[0] === '{') { const z = split(y.slice(1, -1)).map(q => q.trim()).filter(Boolean); while (z.length < w) z.push('nullptr'); L.push(...z); } else L.push(y); const h = /^\d+$/.test(A) ? +A : Math.ceil(L.length / w); while (L.length < h * w && h * w < 200) L.push('nullptr'); return { L, w, h }; };
function enc2(s, mode) {
  D2 = []; RD = []; const E = [];
  for (let g = 0; g < 30; g++) {
    DEC2.lastIndex = 0; let x; while ((x = DEC2.exec(s)) && (NOT.test(x[1]) || /\bchar$/.test(x[1]))); DEC2.lastIndex = 0; if (!x) break;
    const f = funs(s).find(q => x.index >= q.p0 && x.index < q.b1), par = !!f && x.index < f.p1, d = { n: x[2], A: x[3].trim(), B: x[4].trim(), par, fn: f ? f.name : '' }, code = D2N + D2.push(d) - 1; let e = x.index + x[0].length, t = '';
    if (!par) { const q = /^\s*=?\s*\{/.exec(s.slice(e)); if (q) { const o = e + q[0].length - 1, c = close(s, o), z = flat2(s.slice(o + 1, c), d.A, d.B); if (!d.A) d.A = String(z.h); d.w = z.w; d.h = z.h; if (mode === 'c' && z.L.length && !/^\d+$/.test(d.A + d.B)) { const b = (new RegExp('\\bconst(?:expr)?\\s[^;]*[ ,]' + d.B + '\\s*=\\s*(\\d+)').exec(s) || [])[1] || cst(s, d.B); d.A = ''; if (/^\d+$/.test(b)) d.B = b; } t = z.L.length ? ' = {' + z.L.join(', ') + '}' : ''; e = c + 1; } }
    if (E.some(y => y.n === d.n && y.fn === d.fn)) fail('dva polja pokazivača na retke istog imena ne prevode se (' + d.n + ')'); E.push(d);
    s = s.slice(0, x.index) + x[1] + ' (*\u000e' + d.n + '[' + code + '])' + x[5].trim() + t + s.slice(e);
  }
  if (!E.length) return s;
  for (const d of E) for (const f0 of funs(s)) { if (d.fn ? d.fn !== f0.name : E.some(q => q.fn === f0.name && q.n === d.n)) continue; const f = funs(s).find(q => q.name === f0.name), t = s.slice(f.b0, f.b1); if (!new RegExp(':\\s*' + d.n + '\\s*\\)').test(t)) continue; if (!d.A && !d.w) fail('petlja po polju pokazivača na retke ne prevodi se'); s = s.slice(0, f.b0) + each(t, d.n, [d.A || String(d.h), d.B, '1']) + s.slice(f.b1); }
  const go = (t, n) => idx(t, n, (i, j) => (j === null ? n + '__rd' + (RD.push(i) - 1) : '\u000e' + n + '[' + ix2(i, j) + ']'));
  for (const d of E) { if (new RegExp('\\b' + d.n + '__rd').test(s)) continue;
    if (d.fn) { const f = funs(s).find(q => q.name === d.fn); s = s.slice(0, f.p0) + go(s.slice(f.p0, f.b1), d.n) + s.slice(f.b1); }
    else { for (const f0 of funs(s)) { if (E.some(q => q.fn === f0.name && q.n === d.n)) continue; const f = funs(s).find(q => q.name === f0.name); s = s.slice(0, f.b0) + go(s.slice(f.b0, f.b1), d.n) + s.slice(f.b1); } } }
  return s.replace(/\u000e/g, '');
}
function dec2(s) {
  if (!D2.length) return s;
  s = s.replace(/\b(\w+)__rd(\d+)\b/g, (m, n, k) => n + '[' + RD[k] + ']');
  // int ind = i * 99971 + j; → int ind = i, ind_2 = j;
  const T = new Map(); s = s.replace(/(^[ \t]*|[;{][ \t]*)int (\w+) = ([^;\n]+?) \* 99971 \+ ([^;\n]+);/gm, (m, w, n, i, j) => { if (i.split('[').length !== i.split(']').length || i.split('(').length !== i.split(')').length) return m; const l = /^\d+$/.test(j); T.set(n, l ? j : n + '_2'); return w + 'int ' + n + ' = ' + bare(i) + ';' + (l ? '' : (/^[ \t]*$/.test(w) ? '\n' + w : ' ') + 'int ' + n + '_2 = ' + bare(j) + ';'); });
  for (let k = 0; (k = s.indexOf('[', k)) >= 0; k++) { const q = close(s, k); if (q < 0) break; const t = s.slice(k + 1, q).trim(); let m, r = null;
    if (/^196\d{7}$/.test(t)) r = '[' + Math.floor((+t - D2I) / 10000) + '][' + (+t - D2I) % 10000 + ']'; else if ((m = d2of(t))) r = '[' + (m.par ? '' : m.A) + '][' + m.B + ']';
    else if (T.has(t) && D2.some(d => new RegExp('\\b' + d.n + '(?:_mat)?$').test(s.slice(0, k)))) r = '[' + t + '][' + T.get(t) + ']';
    else { let d = 0; for (let p = 0; p < t.length; p++) { if (/[(\[]/.test(t[p])) d++; else if (/[)\]]/.test(t[p])) d--; else if (!d && t.startsWith(' * 99971 + ', p)) { r = '[' + bare(t.slice(0, p)) + '][' + bare(t.slice(p + 11)) + ']'; break; } } }
    if (r) s = s.slice(0, k) + r + s.slice(q + 1); }
  // {a, b, c, d} → {{a, b}, {c, d}}
  for (const d of D2) if (!d.par && d.w) s = s.replace(new RegExp('(\\(\\s*\\*\\s*' + d.n + '\\[[^\\]]*\\]\\[[^\\]]*\\]\\)\\s*(?:\\[[^\\]]*\\])+\\s*=\\s*)\\{([^{};]*)\\}', 'g'), (m, a, b) => a + nest2(split(b).map(y => y.trim()), d.w));
  if (/\b99971\b|\b19[67]\d{7}\b/.test(s)) fail('ovakav indeks polja pokazivača na retke ne prevodi se');
  return s;
}
const bare = t => { t = t.trim(); return t[0] === '(' && close(t, 0) === t.length - 1 ? t.slice(1, -1).trim() : t; };
const nest2 = (L, w) => { const R = []; for (let k = 0; k < L.length; k += w) R.push('{' + L.slice(k, k + w).join(', ') + '}'); return '{' + R.join(', ') + '}'; };
function rows(s, mode, flat) {
  if (!has2(s)) { D2 = []; return rows0(s, mode, flat); }
  const r = rows0(enc2(s, mode), mode, flat); return typeof r === 'string' ? dec2(r) : { s: r.s, back: t => dec2(r.back(t)) };
}
function rows0(s, mode, flat) {
  const CL = !flat && /^(c|cpp)$/.test(mode), V = [];
  // dva pokazivača istog imena u istoj funkciji (različiti blokovi): drugi dobiva novo ime
  if (!CL) for (let g = 0; g < 30; g++) { const K = new Set(); let y = null, f = null; for (const x of [...s.matchAll(DECL), ...s.matchAll(DECA)].sort((a, b) => a.index - b.index)) { const n = x[2] === '*' ? x[3] : /^\w+$/.test(x[2]) ? x[2] : ''; if (!n || NOT.test(x[1])) continue; f = funs(s).find(q => x.index >= q.p0 && x.index < q.b1); if (!f) continue; const k = f.name + ' ' + n; if (K.has(k)) { y = [x.index, n]; break; } K.add(k); } if (!y) break;
    let d = 0, o = y[0]; for (; o > f.b0; o--) { if (s[o] === '}') d++; else if (s[o] === '{' && d-- <= 0) break; } const fr = /\bfor\s*\(\s*$/.exec(s.slice(0, y[0])), e = fr ? stEnd(s, fr.index) : close(s, o); let n = y[1]; for (let k = 2; new RegExp('\\b' + n + '\\b').test(s); k++) n = y[1] + k; s = s.slice(0, y[0]) + s.slice(y[0], e).replace(new RegExp('(?<![\\w.])' + y[1] + '\\b', 'g'), n) + s.slice(e); }
  for (const x of s.matchAll(DECL)) { if (x[2] !== '*' || NOT.test(x[1]) || CH(x)) continue; const f = funs(s).find(q => x.index >= q.p0 && x.index < q.b1), par = !!f && x.index < f.p1, d = dimsOf(x[4]); V.push({ n: x[3], ty: x[1], S: d.join(']['), par, fn: f ? f.name : '', at: x.index }); }
  const inF = (fn, g) => { const f = fn ? funs(s).find(q => q.name === fn) : null; if (!f) { s = g(s); return; } s = s.slice(0, f.p0) + g(s.slice(f.p0, f.b1)) + s.slice(f.b1); };
  // i obični parametri int m[][3] mogu dobiti a + 1
  if (!CL) for (const f of funs(s)) split(s.slice(f.p0, f.p1)).forEach((p, i) => { const x = /^\s*([\w\s:]+?)\s+(\w+)\s*\[[^\]]*\]((?:\s*\[[^\]]*\])+)\s*$/.exec(p); if (x) V.push({ n: x[2], ty: x[1], S: dimsOf(x[3]).join(']['), par: true, fn: f.name, old: true }); });
  // polje pokazivača na retke: p[k] se dalje obrađuje kao zasebno ime, a na kraju se vraća
  for (const x of [...s.matchAll(DECA)]) if (!NOT.test(x[1])) { const re = new RegExp('(?<![\\w)\\]]\\s*)\\(\\s*(?=' + x[2] + '\\s*\\[)', 'g'); for (let m; (m = re.exec(s));) { const q = close(s, m.index), b = s.indexOf('[', m.index), c = close(s, b); if (q > 0 && !s.slice(c + 1, q).trim() && /^\s*\[/.test(s.slice(q + 1))) s = s.slice(0, m.index) + s.slice(m.index + m[0].length, c + 1) + s.slice(q + 1); } }
  if (!CL) { const N = [...s.matchAll(DECA)].filter(x => !NOT.test(x[1])).map(x => x[2]); s = sfx(s, N); const Z = [...N, ...V.filter(v => !v.old).map(v => v.n)].join('|'), re = Z && new RegExp('(?<=[;{})]\\s*|\\belse\\s+)((?:' + Z + ')(?:\\s*\\[[^\\[\\]]*\\])?)\\s*=(?!=)\\s*((?:' + Z + ')(?:\\s*\\[[^\\[\\]]*\\])?)\\s*=(?!=)\\s*([^;]+);', 'g'); if (re) for (let g = 0; g < 5; g++) s = s.replace(re, (m, a, b, c, i, w) => { const k = /[;{}]\s*$/.test(w.slice(0, i)), x = b + ' = ' + c + '; ' + a + ' = ' + b + ';'; return k ? x : '{ ' + x + ' }'; }); }
  const AT = [], AV = []; s = arrp(s, CL, V, AT, AV); const dec = t => { for (let g = 0; g < 4 && /__ix\d/.test(t); g++) t = t.replace(/\b(\w+?)__ix(\d+)_mat\b/g, (m, n, k) => n + '_mat[' + AT[k] + ']').replace(/\b(\w+?)__ix(\d+)\b/g, (m, n, k) => n + '[' + AT[k] + ']'); return t; };
  if (!V.length) return s;
  const D = (ty, n) => ty.replace(/([.*+?^$|()[\]])/g, '\\$1').replace(/\s+/g, '\\s+') + '\\s*\\(\\s*\\*\\s*(?:const\\s+)?' + n + '\\s*\\)(?:\\s*\\[[^\\[\\]]*\\])+';
  if (CL) { // pokazivač ostaje: prevoditelj ga vidi kao int *p, a p[i][j] kao p[__e(i, j)]
    const X = []; for (let k = V.length - 1; k > 0; k--) if (V.findIndex(v => v.n === V[k].n && v.fn === V[k].fn && v.S === V[k].S && v.ty === V[k].ty) < k) V.splice(k, 1);
    for (const v of V) if (!v.par) inF(v.fn, t => { // new T[n][S] → T p[n][S]; nakon prijevoda vraća se new, odnosno malloc
      const x = new RegExp(D(v.ty, v.n) + '\\s*=\\s*([^;]+);').exec(t), q = x && x[1].trim(), m = q && (NEW.exec(q) || MAL.exec(q)); if (!m) return t; v.dyn = (NEW.test(q) ? m[2] : m[1]).trim().replace(/^\(([^()]*)\)$/, '$1');
      return norm(t.replace(x[0], v.ty + ' ' + v.n + '[' + v.dyn + '][' + v.S + '];'), v.n).replace(new RegExp('(?:delete\\s*\\[\\s*\\]\\s*' + v.n + '|free\\s*\\(\\s*' + v.n + '\\s*\\))\\s*;', 'g'), '__bri(' + v.n + ');');
    });
    for (const v of V) if (!v.dyn) inF(v.fn, t => {
      const nw = q => { let m; q = q.trim(); if ((m = NEW.exec(q))) return 'new ' + m[1] + '[__e(' + m[2].trim() + ', ' + m[3].trim() + ')]'; if ((m = MAL.exec(q))) return '(' + v.ty + ' *)malloc(__e(' + m[1].replace(/^\(([\s\S]*)\)$/, '$1') + ', ' + v.S + ') * sizeof(' + v.ty + '))'; return null; };
      t = t.replace(new RegExp(D(v.ty, v.n) + '(\\s*=\\s*([^;,]+(?:\\[[^;]*)?))?', 'g'), (m, a, b) => v.ty + ' *' + v.n + (a ? ' = ' + (nw(b) || b) : ''));
      t = t.replace(new RegExp('(?<![\\w*.]\\s*)\\b' + v.n + '\\s*=(?!=)\\s*([^;]+)', 'g'), (m, b) => { const r = nw(b); return r ? v.n + ' = ' + r : m; });
      t = norm(t.replace(new RegExp('\\b' + v.ty.replace(/\s+/g, '\\s+') + ' \\*' + v.n + '\\b', 'g'), m => m.replace('*', '\u0005')), v.n).replace(/\u0005/g, '*'); return idx(t, v.n, (i, j) => v.n + '[' + (j === null ? '__e(' + i + ', __r)' : '__e(' + i + ', ' + j + ')') + ']');
    });
    const A = new Set(); for (const x of s.matchAll(/(?<=[\w>]\s+)(\w+)\s*\[[^\[\]]*\]\s*\[[^\[\]]*\](?!\s*\[)/g)) if (!/\breturn\s*$/.test(s.slice(0, x.index))) A.add(x[1]);
    // ime matrice bez indeksa u računu s pokazivačima
    for (const n of A) if (!V.some(v => v.n === n) && !AV.some(a => a.n === n)) s = s.replace(new RegExp('(?<![\\w.])' + n + '\\b(?!\\s*[\\[\\w])', 'g'), n + '__m').replace(new RegExp('&\\s*' + n + '\\s*\\[([^\\[\\]]*)\\](?!\\s*\\[)', 'g'), '&' + n + '__m[$1]');
    s = s.replace(/\(\s*int\s*\)\s*\((\s*\w+\s*-\s*\w+__m\s*)\)/g, '$1');
    for (const v of V) if (!v.dyn) s = s.replace(new RegExp('(?<![\\w.*])' + v.n + '\\s*-\\s*(\\w+__m|' + V.map(q => q.n).join('|') + ')\\b(?!\\s*\\[)', 'g'), '__dif(' + v.n + ', $1)');
    // oznake dobivaju deklaracije da ih prevoditelj prepozna; nakon prijevoda se brišu
    { const F0 = funs(s)[0], ty = n => (new RegExp('([A-Za-z_][\\w ]*?)\\s+' + n + '\\s*\\[').exec(s) || [])[1] || V[0].ty, u = [...new Set(s.match(/\w+(?=__m\b)/g) || [])].map(n => ty(n).replace(/^const /, '') + ' *' + n + '__m = nullptr;\n'), fn = (n, h, b) => (s.includes(n + '(') ? h + '\n{\n' + b + '}\n\n' : ''), v0 = V[0].ty.replace(/^const /, '');
      const P = u.join('') + (u.length ? '\n' : '') + fn('__e', 'int __e(int i, int j)', '    return i;\n') + fn('__dif', 'int __dif(' + v0 + ' *a, ' + v0 + ' *b)', '    return 0;\n') + fn('__bri', 'void __bri(' + v0 + ' a[][' + V[0].S + '])', '    a[0][0] = 0;\n'); const us = /\busing namespace std;[ \t]*\n/.exec(s); if (us && P) { const k = us.index + us[0].length; s = s.slice(0, k) + '\n' + P.trimEnd() + '\n' + s.slice(k); } else if (F0 && P) { const k = /^\s*/.exec(s.slice(F0.a))[0].length; s = s.slice(0, F0.a) + (k ? '\n\n' : '\n') + P + s.slice(F0.a + k); } }
    return { s: dec(s), back: r => back(r, V.filter(v => !v.tok), mode, AV) };
  }
  const RV = V.filter(v => !v.old), get = (fn, n) => V.find(v => v.n === n && v.fn === fn) || V.find(v => v.n === n && !v.fn);
  for (const v of RV) inF(v.fn, t => norm(t, v.n));
  for (const v of RV) if (v.par) inF(v.fn, t => t.replace(new RegExp(D(v.ty, v.n)), v.ty + ' ' + v.n + '[][' + v.S + ']'));
  // dinamička matrica: new T[n][S] → T p[n][S]
  for (const v of RV) if (!v.par) inF(v.fn, t => {
    const x = new RegExp(D(v.ty, v.n) + '\\s*=\\s*([^;]+);').exec(t), y = x ? null : new RegExp('(?<![\\w.])' + v.n + '\\s*=(?!=)\\s*((?:new\\b|\\(|malloc)[^;]+);').exec(t), z = x || y; if (!z) return t; const q = z[1].trim(), m = NEW.exec(q) || MAL.exec(q); if (!m) return t;
    const n = (NEW.test(q) ? m[2] : m[1]).trim(); v.dyn = true; if (y) t = t.replace(y[0], '').replace(new RegExp(D(v.ty, v.n) + '\\s*;'), v.ty + ' ' + v.n + '[' + n + '][' + v.S + '];'); else t = t.replace(x[0], v.ty + ' ' + v.n + '[' + n + '][' + v.S + '];');
    return t.replace(new RegExp('[ \\t]*(?:delete\\s*\\[\\s*\\]\\s*' + v.n + '|free\\s*\\(\\s*' + v.n + '\\s*\\))\\s*;[ \\t]*\\n?', 'g'), '');
  });
  const W = V.filter(v => !v.dyn), loc = W.filter(v => !v.par), par = W.filter(v => v.par);
  for (const v of W) { v.i = v.par ? v.n + '_red' : v.n; v.x = !v.par; }
  const own = (fn, n) => W.find(v => v.n === n && v.fn === fn) || loc.find(v => v.n === n && !v.fn);
  const bodyOf = fn => { const f = funs(s).find(q => q.name === fn); return f ? s.slice(f.b0, f.b1) : ''; };
  // korijen lokalnog pokazivača
  const val = (fn, x) => { x = x.replace(/\u0003/g, ''); const b3 = /^\s*(&\s*)?([A-Za-z_]\w*)\s*\[([^\[\]]*)\]\s*(?:\[([^\[\]]*)\]\s*|([+-][^\[\]]+))?$/.exec(x), o3 = b3 && own(fn, b3[2]), z3 = b3 && (!!b3[1] === (b3[4] !== undefined)) && (o3 ? (o3.S.includes('][') ? 1 : 0) : (sizes(s, b3[2], ((funs(s).find(q => q.name === fn) || {}).b1 || 1e9) - 1) || []).length === 3); if (z3) { const k = b3[4] !== undefined ? b3[4].trim() : b3[5] ? b3[5].replace(/^\+/, '').replace(/\s+/g, '') : '0'; return [(o3 ? (o3.par ? o3.n : o3.root || '?' + o3.n) : b3[2]) + '[' + (o3 ? add(o3.x ? o3.i : '0', b3[3].trim()) : b3[3].trim()) + ']', k]; } const p = parse(x); if (!p) return null; const o = own(fn, p[0]); return p[0] === '' ? ['', '-1'] : o ? [o.par ? o.n : o.root || '?' + o.n, add(o.x ? o.i : '0', p[1])] : p; };
  const setsIn = (v, t) => { const r = []; for (const m of t.matchAll(new RegExp('(?:' + D(v.ty, v.n) + '|(?<![\\w.\\])])' + v.n + ')\\s*=(?!=)\\s*([^;,)]+(?:\\([^()]*\\))?)', 'g'))) r.push(m[1]); for (const m of t.matchAll(/\bswap\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)/g)) { if (m[1] === v.n) r.push(m[2]); if (m[2] === v.n) r.push(m[1]); } return r; };
  // [vrijednost, funkcija]: globalni pokazivač mijenja se i u drugim funkcijama
  const glb = () => { let t = '', a = 0; for (const f of funs(s)) { t += s.slice(a, f.p0) + ';'; a = f.b1; } return t + s.slice(a); }, sees = v => funs(s).map(f => f.name).filter(n => own(n, v.n) === v);
  const sets = v => (v.fn ? setsIn(v, bodyOf(v.fn)).map(x => [x, v.fn]) : [...setsIn(v, glb()).map(x => [x, '']), ...sees(v).flatMap(n => setsIn(v, bodyOf(n)).map(x => [x, n]))]);
  const eachF = (v, g) => { if (v.fn) { inF(v.fn, t => g(t, v.fn)); return; } for (const n of sees(v)) inF(n, t => g(t, n)); const F = funs(s); let r = '', a = 0; const K = []; for (const f of F) { r += s.slice(a, f.p0) + '\u0007' + (K.push(s.slice(f.p0, f.b1)) - 1) + '\u0007'; a = f.b1; } s = g(r + s.slice(a), '').replace(/\u0007(\d+)\u0007/g, (m, i) => K[i]); };
  // pokazivač na retke različitih matrica: uz redni broj retka pamti se i matrica (p_mat)
  const mats = v => v.mat || (() => { let n = v.n + '_mat'; for (let k = 2; new RegExp('\\b' + n + '\\b').test(s); k++) n = v.n + '_mat' + k; return n; })();
  for (const v of loc) inF(v.fn, t => tern(t, v, D));
  for (let g = 0; g < 4; g++) for (const v of loc) { const R0 = new Set(); for (const [x, cf] of sets(v)) { const p = val(cf, x); if (!p) fail('ovakav pokazivač na redak matrice ne prevodi se (' + v.n + ')'); if (p[0] && p[0][0] !== '?') R0.add(p[0]); } v.R = R0; if (v.tok) v.root = v.mat; else if (R0.size > 1 || [...R0].some(r => /\[/.test(r)) || [...R0].some(r => loc.some(q => q.mat === r))) v.mat = v.root = mats(v); else v.root = [...R0][0]; }
  for (const v of loc) if (!v.root) if (!new RegExp('(?<![\\w.])' + v.n + '\\s*\\[|\\*\\s*' + v.n + '\\b(?!\\s*\\))').test(bodyOf(v.fn))) v.root = '_'; else fail('pokazivač ' + v.n + ' ne pokazuje ni na jednu matricu');
  // parametar dobiva početni redak samo ako treba
  for (const v of par) if (new RegExp('(?<![\\w.])' + v.n + '\\s*(?:\\+\\+|--|[-+]?=(?!=))|(?:\\+\\+|--|[<>=]=?)\\s*' + v.n + '\\b(?!\\s*\\[)|(?<![\\w.])' + v.n + '\\s*(?:[<>]=?|[=!]=)').test(bodyOf(v.fn))) v.x = true;
  const pix = v => { const f = funs(s).find(q => q.name === v.fn); return f ? split(s.slice(f.p0, f.p1)).findIndex(p => new RegExp('\\b' + v.n + '\\s*\\[').test(p)) : -1; };
  for (const v of par) v.k = pix(v);
  const at = i => { const f = funs(s).find(q => i >= q.b0 && i < q.b1); return f ? f.name : ''; };
  for (let ch = true; ch;) { ch = false; for (const v of par) if (!v.x && v.k >= 0) for (const c of calls(s, v.fn)) { const p = val(at(c.a), c.args[v.k] || ''); if (p && p[0] && p[1] !== '0') { v.x = true; ch = true; } } }
  if (!loc.length && !par.some(v => v.x)) return s;
  for (const v of par) if (sets(v).some(([x, cf]) => { const p = val(cf, x); return p && p[0] && p[0] !== v.n; })) v.mat = v.n;
  for (const v of W) if (v.mat) eachF(v, (t, cf) => {
    // p == a → p_mat == a && p == 0
    { const N = '(?<![\\w.\\u0003])' + v.n + '\\b(?!\\s*\\[)', X = '(&\\s*\\w+\\s*\\[[^\\[\\]]*\\]|[A-Za-z_]\\w*(?!\\s*[\\[(])(?:\\s*[+-]\\s*[\\w.]+)*)', cmp = (m, o, b) => { const p = val(cf, b); if (!p) fail('ovakva usporedba pokazivača ' + v.n + ' ne prevodi se u ovaj jezik'); if (!p[0]) return m; const mk = x => x.replace(/\b([A-Za-z_]\w*)\b/g, '\u0003$1'); CMPM.add(v.mat); return '(\u0003' + v.mat + ' ' + o + ' \u0003' + p[0] + (o === '==' ? ' && ' : ' || ') + '\u0003' + v.i + ' ' + o + ' ' + mk(p[1]) + ')'; };
      t = t.replace(new RegExp(N + '\\s*([!=]=)\\s*' + X, 'g'), cmp).replace(new RegExp(X + '\\s*([!=]=)\\s*' + N, 'g'), (m, b, o) => cmp(m, o, b)).replace(/\(\((\u0003[^()]*)\)\)/g, '($1)'); }
    const Q = v.R ? [...v.R].map(r => { const z = sizes(s, r.replace(/\[.*/, ''), ((funs(s).find(q => q.name === v.fn) || {}).b1 || 1e9) - 1); return z && /\[/.test(r) ? z.slice(1) : z; }).filter(Boolean) : [], d = (Q[0] || ['1'])[0], n = v.n, one = x => { const p = val(cf, x); if (!p) fail('ovakav pokazivač na redak matrice ne prevodi se (' + n + ')'); return p[0] && p[0] !== v.mat ? '\u0003' + v.mat + ' = \u0003' + p[0] + ';' : ''; };
    const f = funs(t), z = f.length ? f[0].b0 : 0; let H = ''; if (v.par) { const q = t.indexOf('{', close('(' + t, 0) - 1); H = t.slice(0, q); t = t.slice(q); } void z;
    if (!v.par && !v.tok) MAT.add(v.mat);
    const dc = v.ty + ' \u0003' + v.mat + '[' + (d || '1') + '][' + v.S + '];', bef = (at, a) => { let k = at; while (/\s/.test(t[k - 1] || '')) k--; return !a || !t[k - 1] || /[;{}\u0002]/.test(t[k - 1]); };
    // deklaracija
    if (!v.par && cf === v.fn) { const x = new RegExp('(\\bfor\\s*\\(\\s*)?' + D(v.ty, n) + '(\\s*=\\s*([^;,]+))?').exec(t); if (x) { const g = x[3] ? one(x[3]) : ''; if (/^\s*,/.test(t.slice(x.index + x[0].length))) fail('više pokazivača na retke u istoj deklaraciji ne prevodi se u ovaj jezik'); if (!cf && g) v.beg = g; t = t.slice(0, x.index) + dc + (g && cf ? ' ' + g : '') + ' \u0006' + t.slice(x.index).replace(x[0], x[0]); } }
    // p = b + 1; → p_mat = b; p = 1;
    if (!cf) return t.replace(/\u0006/g, '');
    const re = new RegExp('(\\bfor\\s*\\(\\s*)?(?<![\\w.*\\]\\u0003]|\\)\\s*\\[[^\\]]*\\]\\s*)' + n + '\\s*=(?!=)\\s*([^;,)]+(?:\\([^()]*\\))?)', 'g');
    for (let m; (m = re.exec(t));) { if (new RegExp('\\(\\s*\\*\\s*(?:const\\s+)?$').test(t.slice(0, m.index))) continue; const g = one(m[2]); if (!g) continue; const e = stEnd(t, m.index), k = bef(m.index, true); if (!k && !/(?:\)|\belse|\bdo)\s*$/.test(t.slice(0, m.index))) fail('ovakav pokazivač na redak matrice ne prevodi se (' + n + ')'); const nw = k ? g + ' ' + t.slice(m.index, e) : '{ ' + g + ' ' + t.slice(m.index, e) + ' }'; t = t.slice(0, m.index) + nw + t.slice(e); re.lastIndex = m.index + (k ? 0 : 2) + g.length + 1 + m[0].length; }
    return H + t.replace(/\u0006/g, '');
  });
  // swap(p, q) → swap(p_mat, q_mat); swap(p, q);
  for (const f0 of funs(s)) { const f = funs(s).find(q => q.name === f0.name); let t = s.slice(f.b0, f.b1); const re = /\b(?:std::)?swap\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)\s*;/g; for (let m; (m = re.exec(t));) { const a = own(f.name, m[1]), b = own(f.name, m[2]); if (!a || !b || !a.mat && !b.mat) continue; const k = 'swap(\u0003' + a.mat + ', \u0003' + b.mat + ');', bl = !/[;{}\u0002]\s*$/.test(t.slice(0, m.index)), nw = (bl ? '{ ' : '') + k + ' ' + m[0] + (bl ? ' }' : ''); t = t.slice(0, m.index) + nw + t.slice(m.index + m[0].length); re.lastIndex = m.index + nw.length; } s = s.slice(0, f.b0) + t + s.slice(f.b1); }
  for (const v of W) if (v.beg) { const f = funs(s).find(q => q.name === 'main'); if (f) s = s.slice(0, f.b0 + 1) + '\n    ' + v.beg + s.slice(f.b0 + 1); }
  // pozivi
  for (const fn of new Set(par.filter(v => v.x || loc.length).map(v => v.fn))) { const L = par.filter(v => v.fn === fn && v.k >= 0); for (const c of calls(s, fn).reverse()) { const f = at(c.a), a = c.args.map((x, i) => { const v = L.find(q => q.k === i); if (!v) return x; const p = val(f, x); if (!p || !p[0]) return x; return /^\s*/.exec(x)[0] + '\u0003' + p[0] + (v.x ? ', ' + p[1].replace(/\b(\w+)\b/g, m => (own(f, m) ? '\u0003' + m : m)) : ''); }); s = s.slice(0, c.o + 1) + a.join(',') + s.slice(c.q); } }
  for (const v of W) {
    const root = v.par ? v.n : v.root; let cf = v.fn; const mlt = !!v.mat;
    if (!v.x) continue; const n = v.n, B = '(?<![\\w.\\u0003])' + n + '\\b', X = '(&\\s*\\w+\\s*\\[[^\\[\\]]*\\]|[A-Za-z_]\\w*(?!\\s*[\\[(])(?:\\s*[+-]\\s*[\\w.]+)*)';
    const off = x => { { const y = /^\s*\u0003(\w+)\s*(?:[+-]\s*[\w\s+\u0003-]+)?$/.exec(x); if (y && par.some(w => w.x && w.fn === cf && w.i === y[1])) return x.trim(); } const p = val(cf, x); return p && (mlt || p[0] === root || p[0] === '') ? p[1].replace(/\b(\w+)\b/g, m => (own(cf, m) || m === v.i ? '\u0003' + m : m)) : x; };
    eachF(v, (t, c0) => {
      cf = c0; const h = v.par && funs(s).find(q => q.name === v.fn); let H = '';
      if (h) { const w = h.p1 - h.p0; H = t.slice(0, w).replace(new RegExp('(\\b' + n + '\\s*\\[[^\\]]*\\](?:\\s*\\[[^\\]]*\\])+)'), '$1, int ' + v.i); t = t.slice(w); }
      if (!v.par) t = t.replace(new RegExp(D(v.ty, n) + '(\\s*=\\s*([^;,]+))?', 'g'), (m, a, b) => 'int \u0003' + n + ' = ' + (a ? off(b) : '0'));
      t = t.replace(new RegExp(B + '\\s*=(?!=)\\s*([^;,)]+)', 'g'), (m, b) => '\u0003' + v.i + ' = ' + off(b));
      t = t.replace(new RegExp(B + '\\s*(<=|>=|==|!=|<|>)\\s*' + X, 'g'), (m, o, b) => '\u0003' + v.i + ' ' + o + ' ' + off(b));
      t = t.replace(new RegExp(X + '\\s*(<=|>=|==|!=|<|>)\\s*' + B + '(?!\\s*\\[)', 'g'), (m, b, o) => off(b) + ' ' + o + ' \u0003' + v.i);
      t = t.replace(new RegExp(B + '\\s*-\\s*' + root + '\\b(?!\\s*\\[)', 'g'), '\u0003' + v.i);
      if (mlt) t = t.replace(new RegExp(B + '\\s*-\\s*([A-Za-z_]\\w*)\\b(?!\\s*[\\[(])', 'g'), (m, q) => (!own(cf, q) && (sizes(s, q, ((funs(s).find(f => f.name === cf) || {}).b1 || 1e9) - 1) || []).length === 2 ? '\u0003' + v.i : m));
      t = idx(t, n, (i, j) => '\u0003' + root + '[\u0003' + (PM[i] ? PM[i][0] + v.i + PM[i][1] : i === '0' ? v.i : v.i + (/^-/.test(i) ? ' - ' + i.slice(1).trim() : ' + ' + i)) + ']' + (j === null ? '' : '[' + j + ']'));
      return H + t.replace(new RegExp(B, 'g'), '\u0003' + v.i);
    });
  }
  s = dec(s.replace(/\u0003/g, '')); for (const a of AV) s = grp(s, a); return s;
}
// p = uvjet ? b : a; → if (uvjet) p = b; else p = a;
function tern(t, v, D) {
  t = t.replace(new RegExp('(' + D(v.ty, v.n) + ')\\s*=\\s*([^;?]*\\?[^;]*);', 'g'), (m, a, b) => a + '; ' + v.n + ' = ' + b + ';');
  return t.replace(new RegExp('(?<![\\w.*\\]]\\s*)\\b' + v.n + '\\s*=(?!=)\\s*([^;?]+)\\?([^;:?]+):([^;:?]+);', 'g'), (m, c, a, b) => 'if (' + c.trim().replace(/^\(([^()]*)\)$/, '$1') + ') ' + v.n + ' = ' + a.trim() + '; else ' + v.n + ' = ' + b.trim() + ';');
}
// ---------- promjena varijable unutar indeksa: p[i++] = a; → p[i] = a; i++; ----------
const EFF = /\+\+|--|(?<![=!<>])=(?!=)/;
// mjesto prvog vanjskog operatora op u izrazu
function topOp(e, op) { for (let d = 0, k = 0; k < e.length; k++) { if (/[(\[{]/.test(e[k])) d++; else if (/[)\]}]/.test(e[k])) d--; else if (!d && e.startsWith(op, k)) return k; } return -1; }
const strip = e => { e = e.trim(); while (e[0] === '(' && close(e, 0) === e.length - 1) e = e.slice(1, -1).trim(); return e; };
const inv = e => { e = strip(e); if (e[0] === '!' && /^!\s*(?:\w+|\(.*\))$/s.test(e) && (e[1] !== '(' || close(e, 1) === e.length - 1)) return strip(e.slice(1)); if (topOp(e, '&&') < 0 && topOp(e, '||') < 0) for (const [a, b] of [['==', '!='], ['!=', '=='], ['<=', '>'], ['>=', '<'], ['<', '>='], ['>', '<=']]) { const k = topOp(e, a); if (k > 0) return e.slice(0, k) + b + e.slice(k + a.length); } return /^\w+$/.test(e) ? '!' + e : '!(' + e + ')'; };
function sfx(s, names) {
  if (!names.length) return s; const RE = new RegExp('(?<![\\w.])(?:' + [...new Set(names)].join('|') + ')\\s*\\[', 'g');
  const hit = t => { RE.lastIndex = 0; for (let m; (m = RE.exec(t));) { const o = m.index + m[0].length - 1, q = close(t, o); if (q > 0 && EFF.test(t.slice(o + 1, q))) return { a: m.index, o, q, k: t.slice(o + 1, q).trim() }; } return null; };
  const bad = () => fail('promjena varijable unutar indeksa polja pokazivača ' + names[0] + ' ne prevodi se');
  // continue koji pripada ovoj petlji dobiva naredbe koje se u njoj izvode na kraju
  const cont = (b, x) => { let o = '', a = 0; const re = /\b(for|while|do|continue)\b/g; for (let m; (m = re.exec(b));) { if (m[1] === 'continue') { const e = b.indexOf(';', m.index) + 1; o += b.slice(a, m.index) + '{ ' + x + ' continue; }'; a = re.lastIndex = e; } else re.lastIndex = m[1] === 'do' ? stEnd(b, stEnd(b, m.index + 2)) : stEnd(b, m.index); } return o + b.slice(a); };
  const inr = b => { b = b.trim(); return b[0] === '{' ? b.slice(1, -1).trim() : b === ';' ? '' : b; };
  for (let g = 0; g < 300; g++) {
    let F = funs(s), f = null, h = null; for (const q of F) if ((h = hit(s.slice(q.b0, q.b1)))) { f = q; break; } if (!f) break;
    const t = s.slice(f.b0, f.b1), put = (a, e, x) => { s = s.slice(0, f.b0) + t.slice(0, a) + x + t.slice(e) + s.slice(f.b1); };
    // tijelo do bez zagrada
    const used = new Set(), nm = b => { let n = b; for (let k = 2; used.has(n) || new RegExp('\\b' + n + '\\b').test(t); k++) n = b + k; used.add(n); return n; };
    // početak naredbe
    let i = h.a, st = 0; const fr = [...t.matchAll(/\bfor\s*\(/g)].filter(x => x.index < i && close(t, x.index + x[0].length - 1) > i).pop(); if (fr) st = fr.index; else for (let k = i - 1; k >= 0; k--) { const c = t[k]; if (c === ')' || c === ']' || c === '}' && /^\s*[,;]/.test(t.slice(k + 1)) && /=\s*$/.test(t.slice(0, t.lastIndexOf('{', k)))) { const o = { ')': '(', ']': '[', '}': '{' }[c]; let d = 0, z = k; for (; z >= 0; z--) { if (t[z] === c) d++; else if (t[z] === o && !--d) break; } if (c === ')' && /\b(?:if|for|while|switch)\s*$/.test(t.slice(0, z))) { st = k + 1; break; } k = z; continue; } if (c === '(' ) { const w = /\b(if|for|while|switch)\s*$/.exec(t.slice(0, k)); if (w) { st = w.index; break; } continue; } if (/[;{}\u0002]/.test(c)) { st = k + 1; break; } if (/\b(?:else|do)\s$/.test(t.slice(0, k + 1)) || c === ':' && /\b(?:case\s+[^:;{}?]+|default\s*):$/.test(t.slice(0, k + 1))) { st = k + 1; break; } }
    while (/\s/.test(t[st])) st++; const bf = t.slice(0, st).trimEnd(), blk = /[;{}\u0002:]$/.test(bf), wrp = x => (blk ? x : '{ ' + x + ' }'), ind = (/(?:^|\n)([ \t]*)$/.exec(t.slice(0, st)) || [0, ''])[1], NL = blk && /\n[ \t]*$/.test(t.slice(0, st)) ? '\n' + ind : ' ';
    const hd = /^(if|for|while|switch)\s*\(/.exec(t.slice(st));
    // naredbe prije izraza: vrijednost indeksa računa se jednom, a && i || zadržavaju redoslijed
    const tmp = (e, all) => { const y = hit(e); if (!y) return ['', e]; const v = /^(?:(\w+)\s*(\+\+|--)|(\+\+|--)\s*(\w+)|(\w+)\s*[-+*/%]?=(?!=)\s*[\s\S]+)$/.exec(y.k), n = v && (v[1] || v[4] || v[5]), once = n && (all.match(new RegExp('(?<![\\w.])' + n + '\\b', 'g')) || []).length === (v[5] ? y.k.match(new RegExp('\\b' + n + '\\b', 'g')).length : 1); if (v && !v[1] && once) return [(v[3] ? n + v[3] : y.k) + ';' + NL, e.slice(0, y.o + 1) + n + e.slice(y.q)]; const x = nm('ind'); return ['int ' + x + ' = ' + y.k + ';' + NL, e.slice(0, y.o + 1) + x + e.slice(y.q)]; };
    const ev = e => { if (!hit(e)) return ['', e]; const e0 = strip(e); if (e0 !== e.trim()) { const r = ev(e0); return [r[0], /^\w+$/.test(r[1]) ? r[1] : '(' + r[1] + ')']; } if (e0[0] === '!' && e0[1] === '(' && close(e0, 1) === e0.length - 1) { const r = ev(e0.slice(1)); return [r[0], '!' + r[1]]; }
      if (topOp(e0, '?') >= 0) bad(); for (const op of ['||', '&&']) { let k = -1, z = 0; for (;;) { const q = topOp(e0.slice(z), op); if (q < 0) break; k = z + q; z = k + 2; } if (k < 0) continue; const L = e0.slice(0, k).trim(), R = e0.slice(k + 2).trim(), l = ev(L); if (!hit(R)) return [l[0], l[1] + ' ' + op + ' ' + R]; const r = ev(R), ok = nm('uvjet'); return [l[0] + 'bool ' + ok + ' = ' + l[1] + ';' + NL + 'if (' + (op === '&&' ? ok : '!' + ok) + ') { ' + r[0].replace(/\n[ \t]*/g, ' ') + ok + ' = ' + r[1] + '; }' + NL, ok]; }
      let p = '', x = e0; for (let k = 0; k < 40 && hit(x); k++) { const y = hit(x); for (let d = 0, z = y.a; z >= 0; z--) { if (/[)\]]/.test(x[z])) d++; else if (/[(\[]/.test(x[z]) && d-- <= 0) { d = 0; const w = x.slice(z + 1, close(x, z)); if (topOp(w, '&&') >= 0 || topOp(w, '||') >= 0 || topOp(w, '?') >= 0) bad(); } } const r = tmp(x, x); p += r[0]; x = r[1]; } return [p, x]; };
    if (hd) {
      const o = st + hd[0].length - 1, q = close(t, o), H = t.slice(o + 1, q), e = stEnd(t, st);
      if (hd[1] === 'for') { const P = []; let r = H; for (let z; (z = topOp(r, ';')) >= 0;) { P.push(r.slice(0, z).trim()); r = r.slice(z + 1); } P.push(r.trim()); if (P.length !== 3) bad(); const U = split(P[2]).map(x => x.trim() + ';').join(' '), B = t.slice(q + 1, e); const D = /^(?:const\s+)?\w+\s+\w+\s*=/.test(P[0]), V0 = D ? [...P[0].matchAll(/(?:^\w+\s+|,\s*)(\w+)\s*=/g)].map(x => x[1]) : [], dup = V0.some(v => new RegExp('\\b(?:int|double|float|bool|long|char)\\s+(?:[^;(){}]*,\\s*)?' + v + '\\b').test(t.slice(0, st) + t.slice(e))); const x = (P[0] ? P[0] + ';' + NL : '') + 'while (' + (P[1] || 'true') + ') { ' + cont(inr(B), U) + (P[2] ? ' ' + U : '') + ' }'; put(st, e, dup || !blk ? '{ ' + x + ' }' : x); continue; }
      if (hd[1] === 'while') { let d0 = null; const m = /\}$/.test(bf) ? (() => { let d = 0, z = bf.length - 1; for (; z >= 0; z--) { if (bf[z] === '}') d++; else if (bf[z] === '{' && !--d) break; } return /\bdo\s*$/.test(bf.slice(0, z)) ? [bf.slice(0, z).search(/\bdo\s*$/), z] : null; })() : null; void d0;
        if (m) { const c = 'if (' + inv(H) + ') break;', en = t.indexOf(';', q) + 1; put(m[0], en, 'while (true) { ' + cont(inr(bf.slice(m[1])), c) + ' ' + c + ' }'); } else put(st, e, 'while (true) { if (' + inv(H) + ') break; ' + inr(t.slice(q + 1, e)) + ' }'); continue; }
      const r = ev(H); put(st, e, wrp(r[0] + hd[1] + ' (' + strip(r[1]) + ')' + t.slice(q + 1, e))); continue;
    }
    const e = stEnd(t, st), S = t.slice(st, e - 1);
    if (/^(?:std::)?cout\b/.test(S)) { const P = []; let r = S; for (let z; (z = topOp(r, '<<')) >= 0;) { P.push(r.slice(0, z)); r = r.slice(z + 2); } P.push(r); const k = P.findIndex(x => hit(x)), y = k > 0 && hit(P[k]).k, vs = y ? y.match(/[A-Za-z_]\w*/g).filter(v => !/^\d/.test(v)) : []; let k2 = P.findIndex((x, j) => j > k && EFF.test(x)); if (k > 1 && P.slice(1, k).some(x => vs.some(v => new RegExp('(?<![\\w.])' + v + '\\b').test(x)) || EFF.test(x) || /\w\s*\(/.test(x))) k2 = k; if (k2 > 0) { const k = k2; put(st, e, wrp(P.slice(0, k).join('<<').trimEnd() + ';' + NL + P[0].trim() + ' <<' + P.slice(k).join('<<') + ';')); continue; } }
    // uvjetna vrijednost → if / else
    { const x = /^((?:(?:const\s+)?(?:int|double|float|bool|char|string|long|auto)\s+)?)((?:\w+(?:\s*\[[^;]*?\])*)\s*[-+*/]?=(?!=)\s*|return\s+|(?:std::)?cout\s*<<\s*)([\s\S]+)$/.exec(S), k = x ? topOp(x[3], '?') : -1; if (k > 0 && !/<</.test(x[3])) { const c = x[3].slice(0, k).trim(), R = x[3].slice(k + 1), z = topOp(R, ':'); if (z < 0 || /^auto/.test(x[1])) bad(); const v = x[2].trim().replace(/\s*=$/, ''); put(st, e, wrp((x[1] ? x[1] + v + ';' + NL : '') + 'if (' + strip(c) + ') ' + x[2] + R.slice(0, z).trim() + '; else ' + x[2] + R.slice(z + 1).trim() + ';')); continue; } }
    if (topOp(S, '&&') >= 0 || topOp(S, '||') >= 0) { const x = /^((?:(?:int|bool|auto)\s+)?\w+\s*=(?!=)\s*|return\s+)([\s\S]+)$/.exec(S); if (!x) bad(); const r = ev(x[2]); put(st, e, wrp(r[0] + x[1] + r[1] + ';')); continue; }
    const y = hit(S), pf = /^(\w+)\s*(\+\+|--)$/.exec(y.k);
    if (pf && !/^return\b/.test(S) && (S.match(new RegExp('(?<![\\w.])' + pf[1] + '\\b', 'g')) || []).length === 1) { put(st, e, wrp(S.slice(0, y.o + 1) + pf[1] + S.slice(y.q) + ';' + NL + pf[1] + pf[2] + ';')); continue; }
    const r = ev(S); put(st, e, wrp(r[0] + r[1] + ';'));
  }
  return s;
}
// redoslijed ispisa: printf u C-u nema zadan redoslijed računanja argumenata, cout << i++ << i ima
function seq(s) {
  // funkcije koje mijenjaju globalne varijable ili ispisuju
  const FM = new Map(), F = funs(s); let gl = '', a0 = 0; for (const f of F) { gl += s.slice(a0, f.a); a0 = f.b1; } const GN = [...gl.matchAll(/^(?:static\s+)?(?:int|double|float|bool|char|string|long|long long)\s+([^;()]+);/gm)].flatMap(x => split(x[1]).map(y => (/^\s*\*?\s*(\w+)/.exec(y) || [])[1]).filter(Boolean));
  for (const f of F) { const b = s.slice(f.b0, f.b1), G = GN.filter(n => new RegExp('(?<![\\w.])' + n + '\\s*(?:\\[[^\\]]*\\]\\s*)*(?:\\+\\+|--|[-+*/%]?=(?!=))|(?:\\+\\+|--)\\s*' + n + '\\b').test(b)); if (G.length || /\bcout\b/.test(b)) FM.set(f.name, [...G, f.name]); } const FR = FM.size ? new RegExp('(?<![\\w.])(' + [...FM.keys()].join('|') + ')\\s*\\(', 'g') : null;
  const re = /(?<![\w.])(?:std::)?cout\s*<</g; let out = false;
  for (let m; (m = re.exec(s));) {
    const e = stEnd(s, m.index), S = s.slice(m.index, e - 1); if (!/\+\+|--/.test(S) && !EFF.test(S) && !(FR && S.search(FR) >= 0)) continue; const P = []; let r = S; for (let z; (z = topOp(r, '<<')) >= 0;) { P.push(r.slice(0, z)); r = r.slice(z + 2); } P.push(r); if (P.length < 3) continue;
    const ch = x => [...(FR ? [...x.matchAll(FR)].flatMap(y => FM.get(y[1])) : []), ...x.matchAll(/([A-Za-z_]\w*)(?:\s*\[[^\]]*\])*\s*(?:\+\+|--|[-+*\/%]?=(?!=))|(?:\+\+|--)\s*([A-Za-z_]\w*)/g)].map(y => (typeof y === 'string' ? y : y[1] || y[2])), use = (x, V) => V.some(v => new RegExp('(?<![\\w.])' + v + '\\b').test(x)); const G = [[P[0], P[1]]]; let V = ch(P[1]), all = P[1];
    for (const x of P.slice(2)) { const c = ch(x); if (use(x, V) || use(all, c)) { G.push([P[0], x]); V = c; all = x; } else { G[G.length - 1].push(x); V.push(...c); all += ' ' + x; } } if (G.length < 2) continue;
    const bf = s.slice(0, m.index), blk = /[;{}\u0002:]\s*$/.test(bf) || /\n#[^\n]*\n\s*$/.test(bf), nl = /\n([ \t]*)$/.exec(bf), sp = blk && nl ? '\n' + nl[1] : ' ', w = G.map(g => g[0].trim() + ' << ' + g.slice(1).map(x => x.trim()).join(' << ') + ';').join(sp); out = true;
    s = bf + (blk ? w : '{ ' + w + ' }') + s.slice(e); re.lastIndex = m.index + w.length;
  }
  return out ? s : null;
}
let MAT = new Set(), MAT3 = [], CMPM = new Set();
const DECA = /(?<![\w)\]>.])((?:const\s+)?(?:(?:unsigned|signed|long|short)\s+)*[A-Za-z_]\w*)\s*\(\s*\*\s*(\w+)\s*\[([^\[\]]*)\]\s*\)\s*\[([^\[\]]*(?:\]\s*\[[^\[\]]*)*)\]/g;
// T (*p[2])[S] = {a, b};
function arrp(s, CL, V, AT, AV) {
  for (let g = 0; g < 30; g++) {
    DECA.lastIndex = 0; let x; while ((x = DECA.exec(s)) && (NOT.test(x[1]) || /\bchar$/.test(x[1]))); DECA.lastIndex = 0; if (!x) break;
    const F = funs(s), f = F.find(q => x.index >= q.p0 && x.index < q.b1), par = !!f && x.index < f.p1, a = { ty: x[1], n: x[2], N: x[3].trim(), S: x[4].trim(), fn: f ? f.name : '', par }; AV.push(a);
    let e = x.index + x[0].length, L = []; const mat = a.n + '_mat'; a.mat = mat;
    if (par) { a.k = split(s.slice(f.p0, f.p1)).findIndex(p => p.includes(x[0].trim())); s = s.slice(0, x.index) + (CL ? a.ty + ' ' + a.n + '[' + a.N + '][99991]' : a.ty + ' ' + mat + '[]' + (d2of(a.N) ? '[' + d2of(a.N).B + ']' : '') + '[\u0008' + mat + '][' + a.S + '], int ' + a.n + '[]' + (d2of(a.N) ? '[' + d2of(a.N).B + ']' : '')) + s.slice(e); }
    else {
      const q = /^\s*=?\s*\{/.exec(s.slice(e)); if (q) { const o = e + q[0].length - 1, c = close(s, o); L = split(s.slice(o + 1, c)).map(y => y.trim()).filter(Boolean); e = c + 1; } if (/^\s*,/.test(s.slice(e))) fail('više pokazivača na retke u istoj deklaraciji ne prevodi se u ovaj jezik');
      if (!a.N) a.N = String(L.length); e += (/^\s*;/.exec(s.slice(e)) || [''])[0].length;
      const w2 = (d2of(a.N) || {}).w, st = L.map((y, k) => a.n + '[' + (w2 ? ix2(String(Math.floor(k / w2)), String(k % w2)) : k) + '] = ' + (y === '{}' ? 'nullptr' : y) + ';'); a.L = st.length;
      if (CL) s = s.slice(0, x.index) + a.ty + ' ' + a.n + '[' + a.N + '][99991]' + (L.length ? ' = {' + L.join(', ') + '}' : '') + ';' + s.slice(e);
      else { s = s.slice(0, x.index) + a.ty + ' ' + mat + '[' + a.N + '][\u0008' + mat + '][' + a.S + ']; int ' + a.n + '[' + a.N + '];' + (f && st.length ? ' ' + st.join(' ') : '') + s.slice(e); if (!f && st.length) { const m = funs(s).find(q => q.name === 'main'); if (m) s = s.slice(0, m.b0 + 1) + '\n    ' + st.join('\n    ') + s.slice(m.b0 + 1); } }
    }
  }
  if (!AV.length) return s;
  for (const a of AV) for (const f0 of funs(s)) {
    if (a.fn ? f0.name !== a.fn : AV.some(b => b.fn === f0.name && b.n === a.n)) continue; const f = funs(s).find(q => q.name === f0.name); let t = s.slice(f.b0, f.b1), o = '', at = 0, m; const re = new RegExp('(?<![\\w.])' + a.n + '\\s*\\[', 'g');
    if (new RegExp(':\\s*' + a.n + '\\s*\\)').test(t)) { if (!a.N) fail('petlja po polju pokazivača na retke ne prevodi se'); t = each(t, a.n, [a.N, a.S]); }
    while ((m = re.exec(t))) { const p = m.index + m[0].length - 1, q = close(t, p); if (q < 0) break; if (/(?<!\w)(?!(?:return|else|do)\b)[A-Za-z_]\w*(?: +\*?| \*)\s*$/.test(t.slice(0, m.index)) && /^\s*(?:[;=]|\[99991\])/.test(t.slice(q + 1)) && /(?:^|[;{}])\s*[\w ]+\*?\s*$/.test(t.slice(0, m.index))) { re.lastIndex = q; continue; }
      const k = t.slice(p + 1, q).trim(); if (!CL && /\+\+|--|[^=!<>]=[^=]/.test(k)) fail('promjena varijable unutar indeksa polja pokazivača ' + a.n + ' ne prevodi se'); let i = AT.indexOf(k); if (i < 0) i = AT.push(k) - 1; const n = a.n + '__ix' + i; o += t.slice(at, m.index) + n; at = re.lastIndex = q + 1;
      if (!V.some(v => v.n === n && v.fn === f.name)) V.push({ n, ty: a.ty, S: a.S, par: false, fn: f.name, at: 0, tok: true, ...(CL ? {} : { mat: n + '_mat', root: n + '_mat' }) }); }
    s = s.slice(0, f.b0) + o + t.slice(at) + s.slice(f.b1);
  }
  // cijelo polje kao argument: f(p, 2) → f(p_mat, p, 2)
  if (!CL) { for (const a of AV.filter(q => q.par)) { const C = calls(s, a.fn); for (let k = C.length - 1; k >= 0; k--) { const c = calls(s, a.fn)[k], y = (c.args[a.k] || '').trim(), rd = /^(\w+)__rd\d+$/.exec(y), z = AV.find(q => q.n === (rd ? rd[1] : y)); if (!z || !!d2of(z.N) !== (!!rd || !!d2of(a.N))) fail('ovakav argument za polje pokazivača ' + a.n + ' ne prevodi se'); const A = c.args.slice(); A[a.k] = /^\s*/.exec(A[a.k])[0] + (rd ? z.mat + '[' + RD[y.slice(rd[1].length + 4)] + ']' : z.mat) + ', ' + y; s = s.slice(0, c.o + 1) + A.join(',') + s.slice(c.q); } }
    for (const a of AV) { let R = '1'; for (const x of s.matchAll(new RegExp('\\b' + a.n + '__ix\\d+\\s*=\\s*&?\\s*(\\w+)', 'g'))) { const f = funs(s).find(q => x.index >= q.b0 && x.index < q.b1), d = sizes(s, x[1], f ? f.b1 - 1 : s.length); if (d && d.length >= 2 && d[0]) { R = d.length > 2 && !a.S.includes('][') ? d[1] : d[0]; break; } } a.R = R; if (!a.par) MAT3.push({ n: a.mat, N: a.N, d2: d2of(a.N) }); else MAT3.push({ n: a.mat, par: true, d2: d2of(a.N) }); }
    for (const a of AV) if (a.par) { const c = AV.find(q => !q.par); if (c) a.R = c.R; }
    s = s.replace(/\u0008(\w+)/g, (m, n) => AV.find(a => a.mat === n).R); }
  return s;
}
// int p[2]; p_mat[0] = a; p[0] = 0; p_mat[1] = b; p[1] = 1; → p_mat[0] = a; p_mat[1] = b; int p[2] = {0, 1};
function grp(s, a) {
  if (a.par) return s; const x = new RegExp('([ \\t]*)(' + a.ty.replace(/\s+/g, '\\s+') + ' ' + a.mat + '\\[[^;]*;) int ' + a.n + '\\[[^\\]]*\\];((?:(?: ' + a.mat + '\\[\\d+\\] = \\w+(?:\\[[^\\]]*\\])?;)? ' + a.n + '\\[\\d+\\] = [^;]+;)*)').exec(s); if (!x) return s;
  const P = [...x[3].matchAll(new RegExp('(?:(' + a.mat + '\\[\\d+\\] = [^;]+;) )?' + a.n + '\\[\\d+\\] = ([^;]+);', 'g'))], nl = '\n' + x[1], d2 = d2of(a.N), full = P.length && P.length === (d2 ? d2.A * d2.B : +a.N);
  if (d2) { const num = /^\d+$/.test(d2.A) && /^\d+$/.test(d2.B); return s.slice(0, x.index) + x[1] + x[2] + (full ? P.map(p => (p[1] ? nl + p[1] : '')).join('') + nl + 'int ' + a.n + '[' + a.N + '] = ' + nest2(P.map(p => p[2]), +d2.B) + ';' : nl + 'int ' + a.n + '[' + a.N + ']' + (num ? ' = ' + nest2(Array(d2.A * d2.B).fill('0'), +d2.B) : '') + ';' + P.map(p => (p[1] ? nl + p[1] + nl + p[0].slice(p[1].length + 1) : nl + p[0])).join('')) + s.slice(x.index + x[0].length); }
  return s.slice(0, x.index) + x[1] + x[2] + (full ? P.map(p => (p[1] ? nl + p[1] : '')).join('') + nl + 'int ' + a.n + '[' + a.N + '] = {' + P.map(p => p[2]).join(', ') + '};' : nl + 'int ' + a.n + '[' + a.N + '] = {' + Array(/^\d+$/.test(a.N) ? +a.N : 1).fill('0').join(', ') + '};' + P.map(p => (p[1] ? nl + p[1] + nl + p[0].slice(p[1].length + 1) : nl + p[0])).join('')) + s.slice(x.index + x[0].length);
}
// r_mat[0][0] = a; … → r_mat = {{a, b}, {b, a}}
function lean2(r, to, n, { A, B }, par) {
  if (to === 'cs') { // int[,,,] → int[,][,]
    r = r.replace(new RegExp('\\[,,(,+)\\]( ' + n + '\\b)', 'g'), '[,][$1]$2').replace(new RegExp('(\\b' + n + ' = new \\w+)\\[([^,\\]]+), ([^,\\]]+),([^\\]]*)\\];', 'g'), (m, a, b, c, d) => a + '[' + b + ', ' + c + '][' + ','.repeat(d.split(',').length - 1) + '];'); r = commaIx(r, n, 2); }
  if (par) return r; const num = /^\d+$/.test(A) && /^\d+$/.test(B), V = '(\\w+(?:\\[[^\\]\\n]*\\])?)', X = '\\[(\\d+)(?:\\]\\[|, )(\\d+)\\] = ' + V + ';?(?=\\n|$)';
  if (num && /^(java|cs|js|py)$/.test(to)) r = r.replace(new RegExp('(\\b' + n + ')\\s*=\\s*(?:new |novoPolje|Array|\\[)[^\\n]*((?:\\n\\s*' + n + X.replace(/\((?=\\d|\\w)/g, '(?:') + '){' + A * B + '})'), (m, a, b, i, w) => { const E = [...b.matchAll(new RegExp(X, 'g'))]; if (E.some((e, k) => +e[1] * B + +e[2] !== k)) return m; const L = E.map(e => e[3]), t = (/(\w+)((?:\[,*\])+) $/.exec(w.slice(0, i)) || []), R = [];
    for (let k = 0; k < A; k++) { const q = L.slice(k * B, (k + 1) * B).join(', '); R.push(to === 'java' ? '{' + q + '}' : to === 'cs' ? (/^\[,\]/.test(t[2]) ? '{ ' : 'new ' + t[1] + t[2].slice(2) + ' { ') + q + ' }' : '[' + q + ']'); } return a + ' = ' + (to === 'java' ? '{' + R.join(', ') + '};' : to === 'cs' ? '{ ' + R.join(', ') + ' };' : '[' + R.join(', ') + ']' + (to === 'js' ? ';' : '')); });
  if (to === 'java') r = r.replace(new RegExp('(\\b(\\w+)(?:\\[\\])+ ' + n + ' = )(?:new \\w+\\[|novoPolje)[^;\\n]*;', 'g'), (m, a, t) => a + 'new ' + t + '[' + A + '][' + B + ']' + '[]'.repeat((m.split('=')[0].match(/\[\]/g) || []).length - 2) + ';');
  if (to === 'cs' && /^\d$/.test(A)) r = r.replace(new RegExp('(\\b(\\w+)((?:\\[\\])+) ' + n + ' = )novoPolje[^;\\n]*;', 'g'), (m, a, t, d) => a + '{ ' + Array(+A).fill('new ' + t + '[' + B + ']' + d.slice(4)).join(', ') + ' };');
  if (to === 'js') r = r.replace(new RegExp('(\\b' + n + ') = (?:Array\\.from\\(|\\[+(?:new )?Array)[^\\n]*;', 'g'), '$1 = Array.from({ length: ' + A + ' }, () => new Array(' + B + '));');
  if (to === 'py') r = r.replace(new RegExp('^([ \\t]*' + n + ') = \\[\\[(?:\\[|.*\\bfor _? ?).*$', 'gm'), '$1 = [[None] * ' + B + ' for _ in range(' + A + ')]');
  return r;
}
// p_mat dobiva matricu dodjelom pa početna matrica nije potrebna
function lean(r, to, M, M3 = [], CM = new Set()) {
  // C#: redak trodimenzionalnog polja a[1] postoji samo ako je a polje matrica: int[][,]
  if (to === 'cs' && (M3.some(q => [...r.matchAll(new RegExp('\\b' + q.n + '\\[[^\\]\\n]*\\] = (\\w+)\\[[^,\\]\\n]*\\];', 'g'))].some(x => new RegExp('\\[,,\\] ' + x[1] + '\\b').test(r) && !M3.some(z => z.n === x[1]))) || [...M].some(n => !M3.some(q => q.n === n) && [...r.matchAll(new RegExp('\\b' + n + ' = (\\w+)\\[[^,\\]\\n]*\\];', 'g'))].some(x => !M3.some(q => q.n === x[1]) && new RegExp('\\[,,\\] ' + x[1] + '\\b').test(r))))) {
    const N = [...new Set([...r.matchAll(/\b\w+\[,,\] (\w+)/g)].map(x => x[1]))].filter(n => !M3.some(q => q.n === n));
    for (const n of N) { const x = new RegExp('(\\b(\\w+))\\[,,\\] ' + n + ' = (?:new \\w+\\[,,\\]\\s*)?\\{').exec(r); if (x) { const o = x.index + x[0].length - 1, q = close(r, o); r = r.slice(0, x.index) + x[2] + '[][,] ' + n + ' = { ' + split(r.slice(o + 1, q)).map(y => 'new ' + x[2] + '[,] ' + y.trim()).join(', ') + ' }' + r.slice(q + 1); }
      r = r.replace(new RegExp('([ \\t]*)((?:static )?)(\\w+)\\[,,\\] ' + n + ' = new \\w+\\[([^,\\]]+), ([^\\]]+)\\];'), (m, w, st, t, a, b) => { if (st) fail('ovakav pokazivač na redak matrice ne prevodi se (' + n + ')'); return w + t + '[][,] ' + n + ' = new ' + t + '[' + a + '][,];\n' + w + 'for (int r = 0; r < ' + a + '; r++)\n' + w + '{\n' + w + '    ' + n + '[r] = new ' + t + '[' + b + '];\n' + w + '}'; });
      r = commaIx(r.replace(new RegExp('\\[,,\\] ' + n + '\\b', 'g'), '[][,] ' + n), n); }
  }
  if (to === 'py') for (const n of CM) { const q = n.replace(/__ix\d+_mat$/, '_mat\\[[^\\]]*\\]'); r = r.replace(new RegExp('(?<![\\w.])(' + q + ') (==|!=) (?=[A-Za-z_])', 'g'), (m, a, o) => a + (o === '==' ? ' is ' : ' is not ')); }
  for (const { n, N, par, d2 } of M3) {
    if (d2) { r = lean2(r, to, n, d2, par); continue; }
    if (to === 'cs') { r = r.replace(new RegExp('\\[,(,+)\\]( ' + n + '\\b)', 'g'), '[][$1]$2').replace(new RegExp('(\\b' + n + ' = new \\w+)\\[([^,\\]]+),([^\\]]*)\\];', 'g'), (m, a, b, c) => a + '[' + b + '][' + ','.repeat(c.split(',').length - 1) + '];'); r = commaIx(r, n); }
    if (par) continue; const A = (o, c) => '(\\s*' + n + '\\[\\d+\\] = \\w+;?){' + N + '}';
    if (/^(java|cs|js|py)$/.test(to) && /^\d+$/.test(N)) r = r.replace(new RegExp((to === 'py' ? '(^[ \\t]*' + n + ')' : '(\\b' + n + ')') + '\\s*=\\s*(?:new |novoPolje|Array|\\[)[^\\n]*(\\n(?:\\s*' + n + '\\[\\d+\\] = \\w+;?(?=\\n)){' + N + '})', 'm'), (m, a, b) => { const E = [...b.matchAll(/\[(\d+)\] = (\w+)/g)]; if (E.some((e, i) => +e[1] !== i)) return m; const L = E.map(e => e[2]).join(', '); return a + ' = ' + (to === 'java' ? '{' + L + '};' : to === 'cs' ? '{ ' + L + ' };' : '[' + L + ']' + (to === 'js' ? ';' : '')); });
    if (to === 'java') r = r.replace(new RegExp('(\\b' + n + ' = new \\w+\\[[^\\]]+\\])\\[[^\\]]*\\]\\[[^\\]]*\\];', 'g'), '$1[][];');
    if (to === 'java' || to === 'cs') r = r.replace(new RegExp('\\b(\\w+)(\\[\\]\\[\\]\\[\\] ' + n + ' = )novoPolje\\w*\\([^;\\n]*;', 'g'), (m, t, b) => t + b + 'new ' + t + '[' + N + '][][];');
    if (to === 'js') r = r.replace(new RegExp('(\\b' + n + ') = Array\\.from\\([^\\n]*;', 'g'), '$1 = new Array(' + N + ');');
    if (to === 'py') r = r.replace(new RegExp('^([ \\t]*' + n + ') = \\[\\[.*$', 'gm'), '$1 = [None] * ' + N); void A;
  }
  for (const n of M) {
    if (to === 'java' || to === 'cs') r = r.replace(new RegExp('(\\b' + n + ')\\s*=\\s*(?:new \\w+\\[|novoPolje)[^;]*;(?:(\\s*)' + n + '\\s*=\\s*(\\w+(?:\\[[^\\]\\n]*\\])?);)?', 'g'), (m, a, s, b) => a + ' = ' + (b || 'null') + ';');
    else if (to === 'js') r = r.replace(new RegExp('(\\blet ' + n + ')\\s*=\\s*(?:Array|new Array|\\[new Array|\\[\\[)[^\\n]*;(?:(\\s*)' + n + '\\s*=\\s*(\\w+(?:\\[[^\\]\\n]*\\])?);)?', 'g'), (m, a, s, b) => a + (b ? ' = ' + b : '') + ';');
    else if (to === 'py') r = r.replace(new RegExp('^[ \\t]*' + n + ' = \\[\\[.*\\n', 'gm'), '');
  }
  for (let g = 0; g < 5; g++) for (const name of new Set(M.length || M3.length ? r.match(/\bnovoPolje\w*/g) : [])) { const f = { name }; if ((r.match(new RegExp('\\b' + f.name + '\\b', 'g')) || []).length === 1) { const x = new RegExp('[ \\t]*(?:(?:static|private|public)\\s+)*[\\w\\[\\],]+\\s+' + f.name + '\\s*\\([^)]*\\)\\s*\\{').exec(r); if (x) { const e = close(r, x.index + x[0].length - 1); r = r.slice(0, x.index) + r.slice(e + 1).replace(/^\s*\n/, ''); } } }
  return r;
}
// polje matrica u C-u i C++-u: p[0] = a; p[1] = b; ili p[2] = {a, b} → int (*p[2])[3]
function matq(s) {
  const L = []; D2 = []; RD = []; const dq = /\b(int|double|float|bool|char|long long|long|T|auto)\s+(\w+_mat\d*)((?:\[[^\[\]\n]*\]){2}|(?:\[[^\[\]\n]*\]){4,5})(?=\s*(?:=(?!=)|;|,|\)))/g, F = funs(s), wh = i => F.find(q => i >= q.p0 && i < q.b1);
  for (const x of s.matchAll(dq)) { const f = wh(x.index), p = x[2].replace(/_mat\d*$/, ''), t = f ? s.slice(f.p0, f.b1) : s; if (!new RegExp('\\b\\w+ ' + p + '(?:\\[[^\\[\\]\\n]*\\]){2}(?!\\[)').test(t)) continue; const d = dimsOf(x[3]); L.push({ x, n: x[2], fn: f ? f.name : '', par: !!f && x.index < f.p1, A: d[0], B: d[1], r: d.slice(2) }); }
  if (!L.length) return matq0(s); const s0 = s;
  for (let g = 0; g < 3; g++) for (const d of L) if (d.par && d.B === '100') { const f = F.find(q => q.name === d.fn), k = split(s.slice(f.p0, f.p1)).findIndex(p => new RegExp('\\b' + d.n + '\\[').test(p)); for (const c of calls(s, d.fn)) { const a = (c.args[k] || '').trim(), cf = (wh(c.a) || {}).name, z = L.find(q => q.n === a && q.fn === cf) || L.find(q => q.n === a && !q.fn); if (z && z.B !== '100') d.B = z.B; } }
  for (let k = L.length - 1; k >= 0; k--) { const d = L[k], a = d.x.index, e = a + d.x[0].length, code = D2N + D2.push(d) - 1; let t = '', e2 = e; const q = /^ = \{(?=\s*\{)/.exec(s.slice(e)); if (q) { const o = e + 3, c = close(s, o), z = flat2(s.slice(o + 1, c), d.A, d.B); if (z.L.some(y => !/^\w+(?:\[[^\[\]]*\])?$/.test(y))) return matq0(s0); d.w = z.w; t = ' = {' + z.L.join(', ') + '}'; e2 = c + 1; }
    s = s.slice(0, a) + d.x[1] + ' \u000e' + d.n + '[' + code + ']' + d.r.map(y => '[' + y + ']').join('') + t + s.slice(e2); }
  for (const f0 of funs(s)) for (const n of new Set(L.map(d => d.n))) { if (!L.some(d => d.n === n && (d.fn === f0.name || !d.fn))) continue; const f = funs(s).find(q => q.name === f0.name); s = s.slice(0, f.b0) + idx(s.slice(f.b0, f.b1), n, (i, j) => (j === null ? n + '__rd' + (RD.push(i) - 1) : '\u000e' + n + '[' + ix2(i, j) + ']')) + s.slice(f.b1); }
  s = s.replace(/\u000e/g, ''); const r = matq0(s); if (r === s) return s0; try { return dec2(r); } catch (x) { if (!x.pok) throw x; return s0; }
}
function matq0(s) {
  const TT = '(int|double|float|bool|char|long long|long|T|auto)', RF = '(\\w+)((?:\\[(?:[^\\[\\]\\n]|\\[[^\\[\\]\\n]*\\])*\\])?)';
  const K = new Map(), F0 = funs(s), nm = new Set(F0.map(f => f.name)), sc = () => { const F = funs(s), r = []; let g = '', a = 0; for (const f of F) { g += s.slice(a, f.p0); a = f.b1; } r.push(['', g + s.slice(a)]); for (const f of F) r.push([f.name, s.slice(f.p0, f.b1)]); return r; };
  const D0 = new RegExp('\\b' + TT + '\\s+(\\*{0,2})(\\w+)((?:\\[[^\\[\\]\\n]*\\])*)(?=\\s*(?:=(?!=)|;|,|\\)))', 'g'), SC = sc(), key = (f, n) => (K.has(f + ' ' + n) ? f + ' ' + n : K.has(' ' + n) ? ' ' + n : f + ' ' + n);
  for (const [f, t] of SC) { for (const x of t.matchAll(D0)) { const d = dimsOf(x[4]); if (!K.has(f + ' ' + x[3])) K.set(f + ' ' + x[3], { d: d.length, S3: d.length === 3 && !/^1(?:00)?$/.test(d[2]) ? d[2] : null, S: d.length === 2 && d[1] !== '100' && d[1] !== '1' ? d[1] : d.length === 3 && d[0] && !/^1(?:00)?$/.test(d[2]) ? d.slice(1).join('][') : null, ty: x[1], m: d.length === 2 || d.length === 3, dcl: true }); } for (const x of t.matchAll(/\b(\w+)\s*\(\s*\*\s*(\w+)\s*\)\s*\[(\w+)\]/g)) if (!nm.has(x[2])) K.set(f + ' ' + x[2], { d: 2, S: x[3], ty: x[1], m: true, ptr: true, dcl: true }); }
  const row = (f, n, ix) => { const o = K.get(key(f, n)); if (!o) return null; if (ix && o.S3 && /^\[[^\[\]]*\]$/.test(ix)) return { S: o.S3, ty: o.ty, b3: true }; return ix ? (o.a && o.S ? o : null) : (o.m || o.p) && o.S && !o.a ? o : null; }, get = (f, n) => { const k = key(f, n); if (!K.has(k)) K.set(k, { d: 0, dcl: false }); return K.get(k); };
  let any = false; const rs = y => { const k = y.indexOf('['); return k < 0 ? [y, ''] : [y.slice(0, k), y.slice(k)]; };
  for (let g = 0; g < 6; g++) for (const [f, t] of SC) {
    for (const x of t.matchAll(new RegExp('(?<=[;{}\\n)]\\s*(?:else\\s+)?)(?:' + TT + '\\s+\\*{0,2})?' + RF + ' = (?:\\(\\w+\\))?(?:[^;{}()?\\n]+\\? )?' + RF + '(?: : \\w+)?;', 'g'))) {
      const r = row(f, x[4], x[5]); if (!r || x[2] === x[4] && !x[3] && !x[5]) continue; if (x[3] && !x[1]) { const o = get(f, x[2]); if (o.d > 1 && o.m && o.dcl && o.d === 2) continue; o.a = true; o.m = false; o.S = r.S; o.ty = r.ty; any = true; }
      else if (!x[3] || !x[1]) { const o = get(f, x[2]); if (o.m && o.ptr) continue; if (!x[5] && !o.p) continue; if (r.b3) any = true; o.p = true; o.S = r.S; o.ty = r.ty; } }
    for (const x of t.matchAll(new RegExp('\\b' + TT + '\\s+\\*?(\\w+)\\[(\\w*)\\] = \\{([^{};]*)\\}', 'g'))) { const L = split(x[4]).map(y => y.trim()), r = L.length && L.every(y => /^\w+(?:\[\w+\])?$/.test(y) && row(f, ...rs(y))) ? row(f, ...rs(L[0])) : null; if (r) { const o = get(f, x[2]); o.a = true; o.S = r.S; o.ty = r.ty; o.N = x[3] || String(L.length); any = true; } }
    for (const n of nm) for (const c of calls(s, n)) { const cf = (F0.find(q => c.a >= q.b0 && c.a < q.b1) || {}).name || '', fn = F0.find(q => q.name === n), P = split(s.slice(fn.p0, fn.p1)); c.args.forEach((a, i) => { a = a.trim(); const v = P[i] && (/(\w+)\s*(?:\)\s*)?(?:\[[^\]]*\])*\s*$/.exec(P[i]) || [])[1]; if (!v) return; const w = K.get(key(cf, a.replace(/__rd\d+$/, ''))), o = get(n, v), z = /^(\w+)(\[.*\])$/.exec(a); if (w && w.a) { o.a = true; o.m = false; o.par = true; o.S = w.S; o.ty = w.ty; } else if (z && row(cf, z[1], z[2])) { const r = row(cf, z[1], z[2]); if (!o.S) { o.m = true; o.S = r.S; o.ty = r.ty; o.par = true; o.fix = true; } } }); }
  }
  if (!any) return s;
  const rw = (f, t) => { t = t.replace(/\b(\w+_mat\d*(?:\[[^;\n]*\])?) = \((?:int|double|float|bool|long)\)(\w+);/g, '$1 = $2;').replace(/ = \(\w+\)(\w+)(\[[^;\n]*\]);/g, (m, n, i) => ((K.get(key(f, n)) || {}).a ? ' = ' + n + i + ';' : m)).replace(D0, (m, ty, st, n, d) => { const o = K.get(f + ' ' + n); if (!o || !o.S) return m; if (o.a) return o.ty + ' (*' + n + '[' + (o.par && f && !d2of(dimsOf(d)[0] || '') ? '' : dimsOf(d)[0] || o.N || '') + '])[' + o.S + ']'; if (o.fix) return o.ty + ' ' + n + '[][' + o.S + ']'; if (o.p && !o.m) return o.ty + ' (*' + n + ')[' + o.S + ']'; if (o.p && o.m && !/^\[\]/.test(d)) return o.ty + ' (*' + n + ')[' + o.S + ']'; return m; }).replace(/(\(\*\w+\[\w*\]\)\[\w+\]) = \{0\}/g, '$1');
    for (const [k, o] of K) { const [kf, n] = k.split(' '); if (kf !== f || !f || o.dcl || !(o.a || o.p) || !o.S || o.par) continue; const d = o.ty + ' (*' + n + (o.a ? '[10]' : '') + ')[' + o.S + ']', re = new RegExp('\\n {4}' + n + ' = ([^;\\n]+);'), at = t.search(new RegExp('(?<![\\w.])' + n + '\\b')); const x = re.exec(t); if (x && x.index + 5 === at) t = t.slice(0, x.index) + '\n    ' + d + ' = ' + (x[1] === '0' ? 'nullptr' : x[1]) + ';' + t.slice(x.index + x[0].length); else t = t.replace(/\{/, '{\n    ' + d + ';'); }
    return t; };
  for (const f of funs(s).reverse()) s = s.slice(0, f.p0) + rw(f.name, s.slice(f.p0, f.b1)) + s.slice(f.b1);
  { const F = funs(s); let r = '', a = 0; for (const f of F) { r += rw('', s.slice(a, f.p0)) + s.slice(f.p0, f.b1); a = f.b1; } s = r + rw('', s.slice(a)); }
  return s;
}
// m = b nad cijelom matricom u C-u i C++-u: m je pokazivač na redak
function matp(r) {
  if (!/(^|[;{}\n])\s*(?:\w+ )?\w+(?:\[[^\n;]*\])? = (?:\w+|\{\{?\w[^\n;]*\});/.test(r) || !/\]\[/.test(r)) return r; const [h, un] = hide(r); let s = widP(matq(h)); const F = funs(s), G = F.length ? s.slice(0, F[0].p0) : '';
  for (const f of [...F].reverse()) { const l0 = s.lastIndexOf('\n', f.nm) + 1, t = matf(s.slice(l0, f.b1), G); s = s.slice(0, l0) + t + s.slice(f.b1); }
  // globalna matrica kojoj funkcija dodjeljuje cijelu matricu
  { const F1 = funs(s), g0 = () => funs(s)[0]; for (const x of [...G.matchAll(/^(int|double|float|bool|char|long)\s+(\w+)((?:\[\w*\])*)(?: = [^;\n]*)?;/gm)]) { const L = F1.filter(f => new RegExp('[;{}\\n]\\s*(?:\\w+ \\(\\*)?' + x[2] + '(?:\\)\\[\\w+\\])? = \\w+;').test(s.slice(f.b0, f.b1))); if (!L.length || !g0()) continue; let S = null;
      for (const f of L) { const y = new RegExp('[;{}\\n]\\s*(?:\\w+ \\(\\*)?' + x[2] + '(?:\\)\\[\\w+\\])? = (\\w+);').exec(s.slice(f.b0, f.b1)), z = y && new RegExp('\\b(\\w+)\\s+(?:' + y[1] + '\\[\\w*\\]\\[(\\w+)\\]|\\(\\*' + y[1] + '\\)\\[(\\w+)\\])').exec(s.slice(f.p0, f.b1) + '\n' + G); if (z && (z[2] || z[3]) !== '100') S = [z[1], z[2] || z[3]]; } if (!S) { const d = /\[(\w+)\]$/.exec(x[3].replace(/^\[\w*\]/, '')); if (!d) continue; S = [x[1], d[1]]; }
      s = s.replace(x[0], S[0] + ' (*' + x[2] + ')[' + S[1] + '];'); for (const f of funs(s).reverse()) s = s.slice(0, f.b0) + s.slice(f.b0, f.b1).replace(new RegExp('\\n[ \\t]*\\w+ \\(\\*' + x[2] + '\\)\\[\\w+\\];'), '').replace(new RegExp('\\b\\w+ \\(\\*' + x[2] + '\\)\\[\\w+\\](?= = )'), x[2]) + s.slice(f.b1); } }
  // parametar čiji poziv daje pokazivač poznate širine: int m[][100] → int m[][2]
  s = widP(s);
  // pom = p_mat; pri zamjeni
  s = s.replace(/\b(?:int|double|float|bool|long) (\w+) = \((?:int|double|float|bool|long)\)(\w+);/g, (m, n, q) => { const d = new RegExp('\\b(\\w+) \\(\\*' + q + '\\)\\[(\\w+)\\](?=\\s*[;=,)])').exec(s); return d ? d[1] + ' (*' + n + ')[' + d[2] + '] = ' + q + ';' : m; });
  return un(s);
}
function widP(s) {
  for (const f0 of funs(s)) split(s.slice(f0.p0, f0.p1)).forEach((p, i) => { const w = /(\w+)\[\]\[100\]/.exec(p); if (!w) return; let S = null; const FF = funs(s); for (const c of calls(s, f0.name)) { const a = (c.args[i] || '').trim(), o = FF.find(q => c.a >= q.b0 && c.a < q.b1); if (!/^\w+$/.test(a)) continue; const re = new RegExp('\\(\\*' + a + '\\)\\[(\\w+)\\]|\\b(?:int|double|float|bool|char|long|T)\\s+' + a + '\\[\\w*\\]\\[(\\w+)\\]'), y = o && re.exec(s.slice(o.p0, o.b1)) || re.exec(FF.length ? s.slice(0, FF[0].p0) : ''); if (y && (y[1] || y[2]) !== '100') S = y[1] || y[2]; } if (!S) return; const f = funs(s).find(q => q.name === f0.name); s = s.slice(0, f.p0) + s.slice(f.p0, f.p1).replace(w[0], w[1] + '[][' + S + ']') + s.slice(f.p1); });
  return s;
}
function matf(s, G) {
  const r = s, T = new Map();
  for (const x of (s + '\n' + G).matchAll(/\b(int|double|float|bool|char|long long|long|T)\s+(\w+)\[\w*\]\[(\w+)\]/g)) if (!T.has(x[2])) T.set(x[2], { ty: x[1], S: x[3] });
  if (!T.size) return r; const P = new Set();
  for (let g = 0; g < 4; g++) for (const x of s.matchAll(/(?<=[;{}\n]\s*)(?:(\w+)\s+\*{0,2})?(\w+) = (\w+);/g)) { const b = T.get(x[3]); if (!b || x[1] && !T.has(x[2]) && !/^(int|double|float|bool|char|long|T|auto)$/.test(x[1])) continue; if (!T.has(x[2])) { T.set(x[2], { ...b, no: !x[1] }); } P.add(x[2]); }
  if (!P.size) return r;
  for (const n of P) {
    const o = T.get(n), d = o.ty + ' (*' + n + ')[' + o.S + ']'; let ok = false;
    s = s.replace(new RegExp('\\b(?:int|double|float|bool|char|long|T|auto)\\s+\\*{0,2}' + n + '(?:\\[\\w*\\])*(?=;| = \\w+;)'), m => { ok = true; return d; });
    if (!ok && !new RegExp('\\(\\*' + n + '\\)\\[').test(s) && !new RegExp('\\b\\w+\\s+\\*{0,2}\\(?\\*?' + n + '\\)?\\[[^\\]]*\\](?:\\[|\\s*[,)])').test(s)) { // bez deklaracije: ispred prve naredbe funkcije
      const at = s.search(new RegExp('(?<![\\w.])' + n + '\\b')), f = funs(s).find(q => at > q.b0 && at < q.b1); if (f) { const l0 = s.lastIndexOf('\n', at) + 1, x = new RegExp('^ {4}' + n + ' = (\\w+);').exec(s.slice(l0)); s = x ? s.slice(0, l0) + '    ' + d + ' = ' + (x[1] === '0' ? 'nullptr' : x[1]) + ';' + s.slice(l0 + x[0].length) : s.slice(0, f.b0) + s.slice(f.b0).replace(/^\{?[ \t]*\n?/, w => w + (w.includes('\n') ? '' : '\n') + '    ' + d + ';\n'); } }
  }
  s = s.replace(/(\(\*(\w+)\)\[\w+\]);(\s*)\2 = (\w+);/g, '$1 = $4;');
  return s;
}
/* int *q = b; … for (q = b; q < b + n; q++) cout << *q; → q je redni broj elementa polja b (jezici bez pokazivača) */
// f(a + 1, n - 1), f(&a[2], n): uz polje se šalje i početni redni broj (jezici bez pokazivača)
function offs(s0) {
  let s = s0; const T = '(?:const\\s+)?(?:int|double|float|bool|long long|long)', W = new Map(), NM = new Set(funs(s).map(f => f.name)); if (NM.size !== funs(s).length) return s0;
  const prm = () => { const r = []; for (const f of funs(s)) split(s.slice(f.p0, f.p1)).forEach((p, i) => { const x = new RegExp('^\\s*' + T + '\\s*(?:\\*\\s*(\\w+)|\\s(\\w+)\\s*\\[\\s*\\w*\\s*\\])\\s*$').exec(p); if (x) r.push({ f: f.name, n: x[1] || x[2], k: i }); }); return r; }, P = prm(); if (!P.length) return s0;
  const at = i => { const f = funs(s).find(q => i >= q.b0 && i < q.b1); return f ? f.name : ''; }, body = n => { const f = funs(s).find(q => q.name === n); return s.slice(f.b0, f.b1); }, ofn = (fn, n) => P.find(p => p.f === fn && p.n === n);
  const arr = (fn, n) => { if (ofn(fn, n)) return true; const f = funs(s).find(q => q.name === fn), d = f && sizes(s, n, f.b1 - 1); return !!d && d.length === 1; };
  for (let ch = true; ch;) { ch = false; for (const p of P) if (!p.x) { let ok = true, use = false; for (const c of calls(s, p.f)) { const a = (c.args[p.k] || '').trim(), q = parse(a), fn = at(c.a); if (!q || !q[0] || !arr(fn, q[0])) { ok = false; continue; } if (/^&/.test(a) && !new RegExp('(?<![\\w.])' + p.n + '\\s*\\[|\\(\\s*' + p.n + '\\s*\\+').test(body(p.f))) continue; const o = ofn(fn, q[0]); if (q[1] !== '0' || o && o.x) use = true; } if (use && ok) { p.x = ch = true; } else if (use) return s0; } }
  const X = P.filter(p => p.x); if (!X.length) return s0; for (const p of X) { p.o = p.n + '_poc'; if (new RegExp('\\b' + p.o + '\\b').test(s)) return s0; }
  // u svim funkcijama: pozivi
  for (const fn of new Set(X.map(p => p.f))) { const L = X.filter(p => p.f === fn), C = calls(s, fn); for (let k = C.length - 1; k >= 0; k--) { const c = calls(s, fn)[k], f = at(c.a), a = c.args.map((x, i) => { const p = L.find(q => q.k === i); if (!p) return x; const [r, o] = parse(x.trim()), w = ofn(f, r); return /^\s*/.exec(x)[0] + '\u0003' + r + ', ' + (w && w.x ? add('\u0003' + w.o, o) : o); }); s = s.slice(0, c.o + 1) + a.join(',') + s.slice(c.q); } }
  for (const p of X) {
    const f = funs(s).find(q => q.name === p.f), n = p.n, B = '(?<![\\w.\\u0003])' + n + '\\b', o = '\u0003' + p.o, r = '\u0003' + n; let H = split(s.slice(f.p0, f.p1)); H[p.kk = H.findIndex(q => new RegExp('\\b' + n + '\\s*(?:\\[[^\\]]*\\])?\\s*$').test(q))] += ', int ' + o; let t = s.slice(f.p1, f.b1);
    t = t.replace(new RegExp('\\*\\s*(\\+\\+|--)\\s*' + n + '\\b', 'g'), r + '[$1' + o + ']').replace(new RegExp('\\*\\s*' + n + '\\s*(\\+\\+|--)', 'g'), r + '[' + o + '$1]').replace(new RegExp('\\*\\s*\\(\\s*' + n + '\\s*([+-])\\s*' + E0 + '\\s*\\)', 'g'), r + '[' + o + ' $1 $2]');
    t = idx(t, n, i => r + '[' + (i === '0' ? o : add(o, i)) + ']').replace(new RegExp('(^|[^\\w)\\]\\s]\\s*|\\breturn\\s*)\\*\\s*' + n + '\\b', 'g'), '$1' + r + '[' + o + ']').replace(new RegExp(B + '(?=\\s*(?:\\+\\+|--|[+-]=))|(?<=(?:\\+\\+|--)\\s*)' + n + '\\b', 'g'), o);
    if (new RegExp(B).test(t)) return s0; s = s.slice(0, f.p0) + H.join(',') + t + s.slice(f.b1);
  }
  return s.replace(/\u0003/g, '');
}
function line(s) {
  // isto ime u više petlji nad različitim poljima: for (int *q = b; …), for (double *q = d; …) → q, q2
  { const M = new Map(), re = /\bfor\s*\(\s*((?:const\s+)?(?:int|double|float|bool|long))\s*\*\s*(\w+)\s*=\s*([^;,]+);/g; for (let x; (x = re.exec(s));) { const F = funs(s), f = F.find(q => x.index >= q.b0 && x.index < q.b1), p = parse(x[3]); if (!f || !p) continue; const k = f.name + ' ' + x[2], y = x[1] + ' ' + p[0], L = M.get(k) || [y]; if (!L.includes(y)) L.push(y); M.set(k, L); const n = L.indexOf(y); if (!n) continue; const nm = x[2] + (n + 1); if (new RegExp('\\b' + nm + '\\b').test(s.slice(f.b0, f.b1)) && L.length === n + 1 && !L['u' + n]) continue; L['u' + n] = 1; const e = stEnd(s, x.index); s = s.slice(0, x.index) + s.slice(x.index, e).replace(new RegExp('(?<![\\w.])' + x[2] + '\\b', 'g'), nm) + s.slice(e); } }
  for (const f0 of funs(s)) {
    const f = funs(s).find(x => x.name === f0.name && x.a >= f0.a - 1e6 && x.nm === f0.nm) || funs(s).find(x => x.name === f0.name); if (!f) continue; let t = s.slice(f.b0, f.b1); const V = new Map();
    t = t.replace(/(?<![\w*&.(,<])((?:int|double|float|bool|long)\s*)(\*[^;=(){}]*(?:=[^;(){}]*)?,\s*\*[^;(){}]*);/g, (m, a, b) => split(b).map(x => a.trim() + ' ' + x.trim() + ';').join(' '));
    for (const x of t.matchAll(/(?<![\w*&.,<]|(?<!\bfor\s*)\()((?:const\s+)?(?:int|double|float|bool|long))\s*\*\s*(\w+)\s*(?:=\s*([^;,]+))?;/g)) { const o = V.get(x[2]); if (o && o.ty === x[1]) o.ms.push([x[0], x[3]]); else V.set(x[2], { ty: x[1], ms: [[x[0], x[3]]], bad: !!o }); }
    if (!V.size) continue; const names = [...V.keys()].join('|');
    // samo računanje s pokazivačima na elemente polja; ostalo ima svoj zapis
    if (!new RegExp('(?<![\\w.])(?:' + names + ')\\s*(?:[<>]=?|[!=]=)\\s*(?!nullptr|NULL)[a-z&]|(?<![\\w.*\\]])(?:' + names + ')\\s*-\\s*[A-Za-z_]\\w*\\b(?!\\s*[\\[(])', 'i').test(t)) continue;
    let ok = ![...V.values()].some(v => v.bad); const sets = n => [...t.matchAll(new RegExp('(?:^|[^\\w.*\\]]|\\b(?:int|double|float|bool|long)\\s*\\*)\\s*' + n + '\\s*=(?!=)\\s*([^;,)]+)', 'g'))].map(x => x[1]);
    for (let g = 0; g < 4; g++) for (const [n, v] of V) for (const x of sets(n)) { const p = parse(x); if (!p) { ok = false; continue; } if (!p[0]) continue; const w = V.get(p[0]), r = w ? w.root : p[0]; if (!r) continue; if (v.root && v.root !== r) ok = false; v.root = r; }
    for (const [n, v] of V) { if (!v.root) { if (sets(n).length) { ok = false; break; } continue; } const d = sizes(s, v.root, f.b1 - 1), par = new RegExp('\\b' + v.root + '\\s*\\[\\s*\\]|\\*\\s*' + v.root + '\\b').test(s.slice(f.p0, f.p1)); if (!par && !(d && d.length === 1)) ok = false; if (new RegExp('[(,]\\s*' + n + '\\s*(?:[-+]\\s*\\w+\\s*)?[,)](?!\\s*\\{)|<<\\s*' + n + '\\s*(?:<<|;)|\\breturn\\s+' + n + '\\s*(?:[-+;])|&\\s*' + n + '\\b|\\bdelete\\b[^;]*\\b' + n + '\\b').test(t.replace(/\b(?:for|while|if)\s*\([^;)]*[;)]?/g, ' '))) ok = false; }
    if (!ok) continue;
    for (const [n, v] of V) for (const [m, q] of v.ms) t = t.replace(m, 'int \u0003' + n + ' = ' + (q ? '\u0004' + q + '\u0004' : '0') + ';');
    for (const r of new Set([...V.values()].map(v => v.root))) t = t.replace(new RegExp('\\*\\s*\\(\\s*' + r + '\\s*\\+\\s*' + E0 + '\\s*\\)', 'g'), r + '[$1]');
    const val = x => { const p = parse(x); if (!p) return null; if (!p[0]) return '-1'; return V.has(p[0]) ? add('\u0003' + p[0], p[1]) : [...V.values()].some(v => v.root === p[0]) ? p[1] : null; };
    t = t.replace(/\u0004([^\u0004]*)\u0004/g, (m, x) => val(x) || x);
    for (const [n, v] of V) {
      const B = '(?<![\\w.\\u0003])' + n + '\\b', X = '(&\\s*\\w+\\s*\\[[^\\[\\]]*\\]|[A-Za-z_]\\w*(?!\\s*[\\[(])(?:\\s*[+-]\\s*[\\w.]+)*)', r = '\u0003' + v.root, q = '\u0003' + n;
      t = t.replace(new RegExp('\\*\\s*(\\+\\+|--)\\s*' + n + '\\b', 'g'), r + '[$1' + q + ']').replace(new RegExp('\\*\\s*' + n + '\\s*(\\+\\+|--)', 'g'), r + '[' + q + '$1]').replace(new RegExp('\\*\\s*\\(\\s*' + n + '\\s*([+-])\\s*' + E0 + '\\s*\\)', 'g'), r + '[' + q + ' $1 $2]').replace(new RegExp('\\*\\s*' + n + '\\b(?!\\s*\\[)', 'g'), r + '[' + q + ']');
      t = idx(t, n, i => r + '[' + (i === '0' ? q : q + (/^-/.test(i) ? ' - ' + i.slice(1).trim() : ' + ' + i)) + ']');
      t = t.replace(new RegExp(B + '\\s*=(?!=)\\s*([^;,)]+)', 'g'), (m, b) => q + ' = ' + (val(b) || b));
      t = t.replace(new RegExp(B + '\\s*(<=|>=|==|!=|<|>)\\s*' + X, 'g'), (m, o, b) => q + ' ' + o + ' ' + (val(b) || b)).replace(new RegExp(X + '\\s*(<=|>=|==|!=|<|>)\\s*' + B + '(?!\\s*\\[)', 'g'), (m, b, o) => (val(b) || b) + ' ' + o + ' ' + q);
      t = t.replace(new RegExp(B + '\\s*-\\s*' + v.root + '\\b(?!\\s*\\[)', 'g'), q).replace(new RegExp(B, 'g'), q);
    }
    s = s.slice(0, f.b0) + t.replace(/\u0003/g, '') + s.slice(f.b1);
  }
  return s;
}
// p[i][j] i p[i]
const commaIx = (r, n, z = 1) => { const re = new RegExp('(?<![\\w.])' + n + '\\[', 'g'); for (let m; (m = re.exec(r));) { const p = m.index + m[0].length - 1, q = close(r, p), L = split(r.slice(p + 1, q)); if (q > 0 && L.length >= z + 2) r = r.slice(0, p) + '[' + L.slice(0, z).join(',') + '][' + L.slice(z).join(',').trim() + r.slice(q); } return r; };
function idx(t, n, f) {
  const re = new RegExp('(?<![\\w.\\u0003\\u000e])' + n + '\\s*\\[', 'g'); let o = '', a = 0, m;
  while ((m = re.exec(t))) { const p = m.index + m[0].length - 1, q = close(t, p); if (q < 0) break; const i = idx(t.slice(p + 1, q), n, f).trim(), h = /^\s*\[/.exec(t.slice(q + 1)); let e = q, j = null; if (h) { const p2 = q + h[0].length; e = close(t, p2); if (e < 0) break; j = idx(t.slice(p2 + 1, e), n, f).trim(); } o += t.slice(a, m.index) + f(i, j); a = re.lastIndex = e + 1; }
  return o + t.slice(a);
}
function back(r, V, mode, AV = []) {
  const [h, un] = hide(r); r = h.replace(/^[\w ]+\*\s*\w+__m(?: = \w+)?;\n/gm, '').replace(/^\w+ (?:__e|__dif|__bri)\([^{}]*\)\s*\{[^{}]*\}\n+/gm, '').replace(/^\w+ (?:__e|__dif|__bri)\([^{};]*\);\n+/gm, '').replace(/\n{3,}/g, '\n\n').replace(/\b(\w+?)__m\b/g, '$1');
  for (let g = 0; g < 200; g++) { const k = r.lastIndexOf('__e('); if (k < 0) break; const q = close(r, k + 3), a = split(r.slice(k + 4, q)).map(x => x.trim()), o = r.slice(0, k).trimEnd(), z = /^\s*\]/.exec(r.slice(q + 1)); if (o.endsWith('[') && z) r = r.slice(0, k) + a[0] + (a[1] === '__r' ? ']' : '][' + a[1] + ']') + r.slice(q + 1 + z[0].length); else r = r.slice(0, k) + a[0] + r.slice(q + 1).replace(/^(\s*\*\s*sizeof\s*\(\s*[\w\s]+?)\s*\)/, '$1[' + a[1] + '])'); }
  r = r.replace(/__dif\((\w+(?:\[[^\[\]]*\])*), (\w+(?:\[[^\[\]]*\])*)\)/g, mode === 'c' ? '(int)($1 - $2)' : '$1 - $2');
  for (const a of AV) r = r.replace(new RegExp('(^|[(,;{}\\n]\\s*)((?:const\\s+)?' + a.ty.replace(/^const\s+/, '').replace(/\s+/g, '\\s+') + ')\\s*\\*?\\s*' + a.n + '\\[(\\w*)\\](?:\\[99991\\])?(?=\\s*(?:[;,)]|=(?!=)))', 'g'), (m, x, t, n) => x + t + ' (*' + a.n + '[' + (a.par ? n : a.N) + '])[' + a.S + ']').replace(new RegExp('\\b' + a.ty + '\\s*\\*\\*\\s*' + a.n + '\\b(?=\\s*[,)])', 'g'), a.ty + ' (*' + a.n + '[])[' + a.S + ']').replace(new RegExp('(\\(\\*' + a.n + '\\[\\w*\\]\\)\\[\\w+\\] = )\\{\\{([^{}]*)\\}\\}', 'g'), '$1{$2}');
  // pomoćna varijabla zamjene: int pom = p[0]; → int (*pom)[3] = p[0];
  for (const a of [...AV, ...V.filter(v => !v.dyn)]) r = r.replace(new RegExp('(?<=[;{}\\n][ \\t]*)((?:int|double|float|bool|long)) \\*?(\\w+) = ' + a.n + (a.N === undefined ? '' : '\\[[^;\\n]*\\]') + ';', 'g'), (m, t, n) => (a.N !== undefined && /\]\s*\[/.test(m) ? m : t + ' (*' + n + ')[' + a.S + '] = ' + m.split(' = ')[1]));
  for (const v of V) if (v.dyn) { const dy = q => (mode === 'c' ? '(' + v.ty + ' (*)[' + v.S + '])malloc(' + (/^\w+$/.test(q) ? q : '(' + q + ')') + ' * sizeof(' + v.ty + '[' + v.S + ']))' : 'new ' + v.ty + '[' + q + '][' + v.S + ']'); r = r.replace(new RegExp('\\b' + v.ty + ' ' + v.n + '\\[([^\\n;]+)\\]\\[' + v.S + '\\]', 'g'), (m, q) => v.ty + ' (*' + v.n + ')[' + v.S + '] = ' + dy(q)).replace(new RegExp('__bri\\(' + v.n + '\\)', 'g'), mode === 'c' ? 'free(' + v.n + ')' : 'delete[] ' + v.n); if (mode === 'c' && !/#include <stdlib\.h>/.test(r)) r = r.replace(/^(?:#include[^\n]*\n)+/, w => w + '#include <stdlib.h>\n'); }
  for (const v of V) if (!v.dyn) { r = r.replace(new RegExp('(\\(\\*\\w+\\)(?:\\[\\w+\\])+(?:\\s*,\\s*\\*\\w+)*?,\\s*)\\*' + v.n + '\\b(?=\\s*[,;=])', 'g'), '$1(*' + v.n + ')[' + v.S + ']'); const T = '((?:const\\s+)?\\w+)', q = new RegExp(T + '\\s*\\*\\s*' + v.n + '\\b(?!\\s*\\()', 'g'); r = r.replace(q, (m, t) => (/^(return|sizeof)$/.test(t) ? m : t + ' (*' + v.n + ')[' + v.S + ']')); r = r.replace(new RegExp(T + ' ' + v.n + '\\[\\](?!\\s*\\[)', 'g'), '$1 (*' + v.n + ')[' + v.S + ']'); r = r.replace(new RegExp('(\\b' + v.n + '\\s*(?:\\)\\s*\\[[^\\]]*\\]\\s*)?=\\s*)\\((\\w+)\\s*\\*\\s*\\)\\s*malloc', 'g'), '$1($2 (*)[' + v.S + '])malloc'); }
  r = r.replace(/\b(\w+)\[(9999[3-6])\]/g, (m, n, k) => '(*' + PM[k][0] + n + PM[k][1] + ')');
  return un(one(r, 1));
}
// int (*u[2])[3] = {a, b}, (*v)[3] = b, x; → svaka deklaracija zasebno
const lst = (s, sep) => { const re = /(?<=(?:^|[;{}\n\u0002])[ \t]*)((?:const\s+)?(?:(?:unsigned|long|short)\s+)*[A-Za-z_]\w*)\s*(?=\(\s*\*|[*\w][^;{}()]*,\s*\(\s*\*)/g; for (let m; (m = re.exec(s));) { if (NOT.test(m[1]) || !funs(s).some(f => m.index > f.b0 && m.index < f.b1) && funs(s).some(f => m.index >= f.a && m.index < f.b0)) continue; const b = m.index + m[0].length, e = stEnd(s, b) - 1, L = split(s.slice(b, e)).map(x => x.trim()); if (L.length < 2 || !L.some(x => /^\(\s*\*\s*\w+\s*(?:\[[^\[\]]*\]\s*)?\)\s*\[/.test(x)) || !L.every(x => /^(?:\(\s*\*\s*\w+\s*(?:\[[^\[\]]*\]\s*)?\)\s*\[|\*?\s*\w+\s*(?:\[[^\]]*\]\s*)*(?:=|$))/.test(x))) continue; const w = /[ \t]*$/.exec(s.slice(0, m.index))[0], r = L.map(x => m[1] + ' ' + x + ';').join(sep === '\n' ? '\n' + w : ' '); s = s.slice(0, m.index) + r + s.slice(e + 1); re.lastIndex = m.index + r.length; } return s; };
// int (*q)[3], (*r)[3]; → svaka deklaracija zasebno
const one = (s, bk) => { if (!bk) s = lst(s, '\n'); const re = /((?:^|[;{}\n])[ \t]*)((?:const\s+)?(?:(?:unsigned|long|short)\s+)*\w+)(\s*\(\s*\*\s*\w+\s*\)\s*\[[^\[\];]*\][^;{}(),]*),(\s*\(\s*\*\s*\w+\s*\)\s*\[)/; for (let k = 0; k < 40; k++) { const t = s.replace(re, (m, a, t, b, c) => (NOT.test(t.trim()) ? m : a + t + b + ';' + (/^[;{}]?\n?([ \t]*)$/.test(a) ? '\n' + /([ \t]*)$/.exec(a)[1] : ' ') + t + ' ' + c.trim())); if (t === s) break; s = t; } return s; };
// globalni pokazivač bez početne vrijednosti: int *q; → int *q = nullptr;
const nulg = s => { const F = funs(s); let r = '', a = 0; const g = t => t.replace(/^((?:const\s+)?(?:int|double|float|bool|long)\s*(?:\*\s*\w+|\(\s*\*\s*\w+\s*\)\s*\[\w+\]))\s*;/gm, '$1 = nullptr;'); for (const f of F) { r += g(s.slice(a, f.a)) + g(s.slice(f.a, f.nm)) + s.slice(f.nm, f.b1); a = f.b1; } return r + g(s.slice(a)); };
const GP = /^(?:int|double|float|bool|long)\s*\*\s*\w+\s*;/m;
const OF = /[(,]\s*(?:\w+\s*[+-]\s*\w+|&\s*\w+\s*\[)/;
const LN = /\b(?:int|double|float|bool|long)\s*\*\s*\w+\s*[=;]/;
const NM = /\b\w+\s*\[\s*\w*\s*\]\s*\[\s*\w*\s*\]\s*[,)]/;
// → { code, back } ili null ako nema što mijenjati
function low(code, from, to, flat) {
  if (!/^(c|cpp)$/.test(from) || !has(code) && (/^(c|cpp)$/.test(to) ? !GP.test(code) : !GP.test(code) && !NM.test(code) && !LN.test(code) && !OF.test(code))) return null;
  const [h, un] = hide(String(code)); let s = refs(one(h), to), b = null; { const x = /(?<![\w)\]>.])\w+\s*\(\s*\*\s*(\w+)\s*(?:\[[^\[\]]*\]\s*){3,}\)\s*\[/.exec(s); if (x) fail('polje pokazivača na retke s tri ili više dimenzija ne prevodi se (' + x[1] + ')'); } s = nulg(s); MAT3 = []; CMPM = new Set(); MAT = new Set(); const z = rows(s, to, flat), M = [...MAT]; if (typeof z === 'string') s = /^(c|cpp)$/.test(to) ? z : offs(line(z)); else { s = z.s; b = z.back; }
  if (s === h) return null; return { code: un(s), back: b, M, M3: MAT3, CM: CMPM };
}
// za izvođenje: broj redaka ostaje isti
function run(code) {
  if (!has(code)) return code; const [h, un] = hide(String(code)); let s = refs(one(lst(h, ' ')), 'run');
  const F = funs(s), E = [];
  for (const x of s.matchAll(DECA)) { if (NOT.test(x[1]) || /\bchar$/.test(x[1])) continue; const f = F.find(q => x.index >= q.p0 && x.index < q.b1); let e = x.index + x[0].length; if (f && x.index < f.p1) { E.push([x.index, e, x[1] + ' ' + x[2] + '[][1][' + x[4] + ']']); continue; }
    const q = /^\s*=?\s*\{/.exec(s.slice(e)); let L = []; if (q) { const c = close(s, e + q[0].length - 1); L = split(s.slice(e + q[0].length, c)).map(y => y.trim()); e = c + 1; } e += (/^\s*;/.exec(s.slice(e)) || [''])[0].length; const st = L.map((y, k) => (!y ? '' : x[2] + '[' + k + '] = ' + y + ';')).join(' ');
    E.push([x.index, e, x[1] + ' ' + x[2] + '[' + (x[3].trim() || L.length) + '][1][' + x[4] + '];' + (f ? ' ' + st : '')]); if (!f && st) { const m = F.find(y => y.name === 'main'); if (m) E.push([m.b0 + 1, m.b0 + 1, ' ' + st]); } }
  for (const x of s.matchAll(DECL)) {
    if (x[2] !== '*' || NOT.test(x[1]) || CH(x)) continue; const f = F.find(q => x.index >= q.p0 && x.index < q.b1), e = x.index + x[0].length, d = x[4].trim();
    if (f && x.index < f.p1) { E.push([x.index, e, x[1] + ' ' + x[3] + '[]' + d]); continue; }
    const q = /^=(?!=)\s*([^;]+);/.exec(s.slice(e)); const m = q && NEW.exec(q[1].trim()), g = q && !m && MAL.exec(q[1].trim());
    if (m || g) { E.push([x.index, e + q[0].length, x[1] + ' ' + x[3] + '[' + (m ? m[2] : g[1]) + ']' + d + ';']); for (const y of s.matchAll(new RegExp('(?:delete\\s*\\[\\s*\\]\\s*' + x[3] + '|free\\s*\\(\\s*' + x[3] + '\\s*\\))\\s*;', 'g'))) E.push([y.index, y.index + y[0].length, ';']); }
    else if (q && !NIL.test(q[1].trim())) E.push([x.index, e, 'auto ' + x[3] + ' ']); else E.push([x.index, q ? e + q[0].length : e, x[1] + ' ' + x[3] + '[1]' + d + (q ? '; ' + x[3] + ' = nullptr;' : '')]);
  }
  for (const x of s.matchAll(DEC2)) { if (NOT.test(x[1]) || /\bchar$/.test(x[1])) continue; const f = F.find(q => x.index >= q.p0 && x.index < q.b1), S = x[5].trim(); let e = x.index + x[0].length; if (f && x.index < f.p1) { E.push([x.index, e, x[1] + ' ' + x[2] + '[][' + x[4] + '][1]' + S]); continue; }
    const q = /^\s*=?\s*\{/.exec(s.slice(e)); let z = null; if (q) { const c = close(s, e + q[0].length - 1); z = flat2(s.slice(e + q[0].length, c), x[3].trim(), x[4].trim()); e = c + 1; } e += (/^\s*;/.exec(s.slice(e)) || [''])[0].length; const st = z ? z.L.map((y, k) => x[2] + '[' + Math.floor(k / z.w) + '][' + k % z.w + '] = ' + y + ';').join(' ') : '';
    E.push([x.index, e, x[1] + ' ' + x[2] + '[' + (x[3].trim() || z.h) + '][' + x[4] + '][1]' + S + ';' + (f ? ' ' + st : '')]); if (!f && st) { const m = F.find(y => y.name === 'main'); if (m) E.push([m.b0 + 1, m.b0 + 1, ' ' + st]); } }
  E.sort((a, b) => b[0] - a[0]); for (const [a, b, t] of E) s = s.slice(0, a) + t + s.slice(b); return un(s);
}
// _template_int_f, _template_double_f u prijevodu na C++ → template <typename T> f
function merge(code) {
  const TY = 'int|double|float|string|char|bool', re = new RegExp('^_template_(' + TY + ')_(\\w+)$'); if (!/\b_template_\w/.test(code)) return code;
  const [h, un] = hide(code); let s = h; const G = new Map(); for (const f of funs(s)) { const m = re.exec(f.name); if (m) G.set(m[2], [...(G.get(m[2]) || []), { ...f, t: m[1] }]); }
  for (const [n, L0] of G) {
    const L = L0.map(f => ({ ...f, ...funs(s).find(q => q.name === f.name) })), tok = f => s.slice(f.a, f.b1).trim().match(/\w+|\s+|[^\w\s]/g).map(x => (x === f.name ? n : x)), A = L.map(tok), Z = A[0], sq = x => (/^\s+$/.test(x) ? ' ' : x);
    if (new RegExp('(?<!\\w)' + n + '\\s*\\(').test(s) || A.some(x => x.length !== Z.length)) continue; let ok = true, any = false;
    const R = Z.map((x, i) => { if (A.every(y => sq(y[i]) === sq(x))) return x; if (A.every((y, k) => y[i] === L[k].t)) { any = true; return 'T'; } if (A.every((y, k) => (y[i] === L[k].t || y[i] === '0'))) return x; ok = false; return x; });
    if (!ok) continue; let t = R.join('');
    if (L.length === 1) { // jedna izvedenica: brojači i veličine ostaju int
      const y = L[0].t, h1 = t.slice(0, t.indexOf('{')), b = t.slice(h1.length), arr = /[*[]|vector/.test(h1), P = split(h1.slice(h1.indexOf('(') + 1, h1.lastIndexOf(')'))), Y = new RegExp('\\b' + y + '\\b');
      const Q = P.map(p => { const v = (p.replace(/\[[^\]]*\]/g, '').match(/(\w+)\s*$/) || [])[1]; return !Y.test(p) || y === 'int' && arr && !/[*[]|vector/.test(p) && new RegExp('[<>]=?\\s*' + v + '\\b|\\[[^\\]]*\\b' + v + '\\b').test(b) ? p : p.replace(Y, 'T'); });
      if (Q.join() === P.join()) continue; any = true; const V = new Set(Q.filter(p => /\bT\b/.test(p)).map(p => (p.replace(/\[[^\]]*\]/g, '').match(/(\w+)\s*$/) || [])[1]));
      let b2 = b; for (let g = 0; g < 3; g++) b2 = b2.replace(new RegExp('(^|[;{}]\\s*)' + y + '(?=\\s+(\\w+)\\s*(?:=\\s*([^;]+))?;)', 'g'), (m, a, v, e) => { const u = [...V].join('|'), z = new RegExp('(?<![\\w.])' + v + '\\s*[-+*/]?=(?!=)[^;]*\\b(?:' + u + ')\\b'); if (!(e && new RegExp('\\b(?:' + u + ')\\b').test(e) && !/\bsize\b/.test(e)) && !z.test(b)) return m; V.add(v); return a + 'T'; });
      const rv = (b.match(/\breturn\s+(\w+)/) || [])[1], h2 = h1.slice(0, h1.indexOf('(') + 1) + Q.join(',') + ')' + h1.slice(h1.lastIndexOf(')') + 1); t = (V.has(rv) ? h2.replace(Y, 'T') : h2) + b2;
    }
    if (!any) continue; t = 'template <typename T>\n' + t; if (/\btemplate\b/.test(s.slice(Math.max(0, L[0].a - 40), L[0].a))) continue;
    for (const f of [...L].reverse()) { const lead = /^\s*/.exec(s.slice(f.a))[0]; s = f === [...L].reverse()[L.length - 1] ? s.slice(0, f.a) + lead + t + s.slice(f.b1) : s.slice(0, f.a) + s.slice(f.b1); }
    s = s.replace(new RegExp('\\b_template_(?:' + TY + ')_' + n + '\\b', 'g'), n);
  }
  return un(s);
}
// matrica znakova u pseudokodu: znakovi t[2] = {{'a', 'b'}, …} → znak t[2][2] = {{'a', 'b'}, …}
const chm = (c, src) => (/\bznakovi\s+\w+\s*\[[^\]\n]*\]\s*=\s*\{\s*\{\s*'/.test(c) ? c.replace(/\bznakovi(\s+)(\w+)(\s*\[[^\]\n]*\])(?=\s*=\s*\{\s*\{\s*((?:'(?:[^'\\\n]|\\.)*'\s*,?\s*)+)\})/g, (m, a, n, d, r) => { const w = src && new RegExp('\\bchar\\s+' + n + '\\s*\\[[^\\]]*\\]\\s*\\[\\s*(\\w+)').exec(src); return 'znak' + a + n + d + '[' + (w ? w[1] : r.match(/'(?:[^'\\\n]|\\.)*'/g).length) + ']'; }) : c);
// for (int *p = a; …) → int *p; for (p = a; …)
function hoist(s) {
  const re = /\bfor\s*\(\s*((?:const\s+)?(?:(?:unsigned|long|short)\s+)*\w+)\s*(\*\s*|\(\s*\*\s*)(\w+)(\s*\)\s*\[[^\[\]]*\])?\s*=(?!=)/;
  for (let k = 0, i0 = 0; k < 60; k++) { const x = re.exec(s.slice(i0)); if (!x) break; const i = i0 + x.index, d = x[1] + ' ' + x[2] + x[3] + (x[4] || ''), f = funs(s).find(q => i >= q.b0 && i < q.b1); if (!f) { i0 = i + 5; continue; }
    const bef = s.slice(0, i), pl = /(?:^|[;{}\u0002]|\n#[^\n]*)\s*$/.test(bef), had = s.slice(f.b0, i).includes(d + ';'), nw = 'for (' + x[3] + ' ='; let cf = false; if (new RegExp('[\\w*]\\s*\\*\\s*' + x[3] + '\\s*[;=]').test(s.slice(f.b0, i)) && !had) cf = true;
    const ind = /(?:^|\n)([ \t]*)$/.exec(bef), sep = ind ? '\n' + ind[1] : ' ';
    if (pl && !cf) s = bef + (had ? '' : d + ';' + sep) + nw + s.slice(i + x[0].length); else { const e = stEnd(s, i); s = bef + '{ ' + d + '; ' + nw + s.slice(i + x[0].length, e) + ' }' + s.slice(e); } i0 = i + 5; }
  return s;
}
// static int[][] m; bez početne matrice u Javi i C#-u: globalna matrica
function flds(r, c) { const L = [...String(c).matchAll(/^\s*(?:(?:public|private|internal|static)\s+)*static\s+(int|double|float|boolean|bool|char|long)\s*(?:\[\]\[\]|\[,\])\s*(\w+)\s*(?:=\s*null\s*)?;/gm)].filter(x => !new RegExp('^\\w+ \\(?\\*?' + x[2] + '\\b', 'm').test(r)); return L.length ? r.replace(/^(?:#include[^\n]*\n)+(?:using namespace std;[ \t]*\n)?/, m => m + '\n' + L.map(x => (x[1] === 'boolean' ? 'bool' : x[1]) + ' ' + x[2] + '[1][100];\n').join('')) : r; }
function wrap(tr0) {
  const tr = (c, a, b, o) => { const pa = /^(?:pseudo|ps)$/.test(a); let r = tr0(pa ? chm(String(c)) : c, a, b, o); if (/^(?:pseudo|ps)$/.test(b) && typeof r === 'string') r = chm(r, /^(c|cpp)$/.test(a) ? c : ''); const nl = { c: 'NULL', py: 'None', js: 'null', java: 'null', cs: 'null' }[b]; if (nl && /^(c|cpp)$/.test(a) && typeof r === 'string' && /\bnullptr\b/.test(r)) { const [h, un] = hide(r); r = un(h.replace(/\bnullptr\b/g, nl)); } return typeof r !== 'string' || /^(c|cpp)$/.test(a) ? (b === 'cpp' && a !== 'cpp' && typeof r === 'string' ? merge(r) : r) : b === 'cpp' ? matp(flds(merge(r), c)) : b === 'c' ? matp(flds(r, c)) : r; };
  const fix = r => (typeof r === 'string' && /\btie\(/.test(r) ? r.replace(/^(int|double|float|bool|char|string|long) ?\* ?(\w+)(?=\()/gm, (m, t, n) => { const x = new RegExp('\\btie\\(([^()]*)\\) = ' + n + '\\(').exec(r); return x ? 'tuple<' + x[1].split(',').map(() => t).join(', ') + '> ' + n : m; }) : r);
  // [new Array(2).fill(0), [1, 0]] → [[0, 0], [1, 0]]
  const nul0 = (c, a) => { const z = k => Array(+k).fill('0').join(', '); if (a === 'js') return c.replace(/(?<== \[|, )new Array\((\d)\)\.fill\(0\)(?=, |\];)/g, (m, k) => '[' + z(k) + ']'); if (a === 'py') return c.replace(/(?<== \[|\], |\* \d, )\[0\] \* (\d)(?=, \[|\]$)/gm, (m, k) => '[' + z(k) + ']'); if (/^(java|cs)$/.test(a)) return c.replace(/(\b(\w+)(?:\[\])+ \w+ = )\{ (new \2\[\w+\])((?:\[\])+)(?:, \3\4)* \};/g, (m, h, t, x, y) => h + 'new ' + t + '[' + (m.split(x).length - 1) + ']' + x.slice(4 + t.length) + y + ';').replace(/(?<=\{ |, )new int\[(\d)\](?=, new| \};)/g, (m, k) => 'new int[] { ' + z(k) + ' }'); return c; };
  // novoPoljeIntPoljePolje(2) → new int[2][2][3]
  const nov = c => { const H = new Map(); for (const x of c.matchAll(/^[ \t]*(?:(?:public|private|static)\s+)*(\w+)(?:\[\])+\s+(novoPolje\w*)\s*\(int (\w+)\)\s*\{/gm)) { const e = close(c, x.index + x[0].length - 1), b = c.slice(x.index, e + 1), z = /\[\w+\] = (?:(novoPolje\w*)\((\w+)\)|new \w+\[(\w+)\](?:\[(\w+)\])?);/.exec(b); if (z) H.set(x[2], { b, t: x[1], f: z[1], k: z[2] || z[3], k2: z[4] }); }
    if (/_mat\b/.test(c)) { const dm = n => { const h = H.get(n); if (!h) return null; if (h.k2) return [h.k, h.k2]; if (!h.f) return [h.k]; const d = dm(h.f); return d && [h.k, ...d]; };
      for (const [n, h] of [...H]) { const d = dm(n); if (!d || d.length === 2 && /^\d+$/.test(d.join(''))) continue; const re = new RegExp('(?<!\\w)' + n + '\\((\\w+)\\)(?=;)', 'g'); let t = c.replace(h.b, ''); if (!re.test(t)) continue; if (/\w\] = /.test((new RegExp('.*(?<!\\w)' + n + '\\(').exec(t) || [''])[0])) continue; c = t.replace(re, 'new ' + h.t + '[$1]' + d.map(k => '[' + k + ']').join('')); }
      for (let g = 0; g < 5; g++) for (const [n, h] of H) if ((c.match(new RegExp('\\b' + n + '\\b', 'g')) || []).length === 1) c = c.replace(h.b, ''); }
    for (const [n, h] of H) { const g = h.k2 ? { k: h.k2, b: '' } : h.f && H.get(h.f); if (!g || g.f || !/^\d+$/.test(h.k + g.k)) continue; c = c.replace(h.b, '').replace(new RegExp('(?<!\\w)' + n + '\\(([^()\\n]*)\\)', 'g'), 'new ' + h.t + '[$1][' + h.k + '][' + g.k + ']'); if (h.f && !new RegExp('= *' + h.f + '\\(').test(c.replace(g.b, ''))) c = c.replace(g.b, ''); }
    return c; };
  return function (code, from, to, old) { if (/_mat\b/.test(code)) code = nul0(String(code), from); if (/^(java|cs)$/.test(from) && (/\bnovoPolje\w*PoljePolje\d*\s*\(/.test(code) || /_mat\b/.test(code) && /\bnovoPolje\w*\(/.test(code))) code = nov(code); const r = go(code, from, to, old); return to === 'cpp' ? fix(r) : r; };
  function go(code, from, to, old) {
    if (/^(c|cpp)$/.test(from) && /^(c|cpp)$/.test(to) && from !== to && /\bfor\s*\(\s*(?:const\s+)?(?:\w+\s+)*\w+\s*\(?\s*\*\s*\w+/.test(code)) { const [h, un] = hide(String(code)); code = un(hoist(h)); }
    if (from === 'c' && to !== 'c' && /\bf(max|min)\s*\(/.test(code)) code = code.replace(/(?:\(int\)\s*)?\bf(max|min)(?=\s*\()/g, '$1');
    if (from === 'cpp' && to === 'c' && /\bcout\b/.test(code)) { const [h, un] = hide(String(code)), z = seq(h); if (z) code = un(z); }
    let L = null; try { L = from !== to ? low(code, from, to) : null; } catch (x) { if (!x.pok) throw x; throw new Error(x.message.replace(/__ix\d+/g, '[ ]')); }
    if (!L) return tr(code, from, to, old); if (!L.back) try { return lean(tr(L.code, from, to, old), to, L.M, L.M3, L.CM); } catch (x) { if (!x.pok) throw x; throw new Error(x.message); }
    // pokazivač ostaje pokazivač; ako u tom programu ne može, koristi se redni broj retka
    try { const r = L.back(tr(L.code, from, to, old)); if (!/\w__(?:m|e|dif|bri)\b/.test(r)) return r; } catch {}
    const r = tr(low(code, from, to, true).code, from, to, old); return typeof r === 'string' ? matp(r) : r;
  }
}
self.ZPok = { hoist, stEnd, merge, low, run, wrap, has };
})();
