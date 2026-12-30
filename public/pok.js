/* pokazivač na redak matrice int (*p)[3] i parametri T (&m)[R][S]:
   prije prevođenja svode se na oblike koje prevoditelj zna; C i C++ zadržavaju pokazivač, ostali jezici dobivaju redni broj retka */
(function () {
const DECL = /(?<![\w)\]>.])((?:const\s+)?(?:(?:unsigned|signed|long|short)\s+)*[A-Za-z_]\w*(?:::\w+)?)\s*\(\s*([*&])\s*(?:const\s+)?(\w+)\s*\)\s*((?:\[[^\[\]]*\]\s*)+)/g;
const NOT = /^(return|else|case|throw|new|delete|do|goto|sizeof|and|or|not|if|while|for|switch)$/;
// char (*p)[100] je polje tekstova i ima svoj zapis
const CH = x => x[2] === '*' && /\bchar$/.test(x[1]);
const has = c => [...String(c).matchAll(DECL)].some(x => !NOT.test(x[1]) && !CH(x));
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
const norm0 = (s, p) => s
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
function rows(s, mode, flat) {
  const CL = !flat && /^(c|cpp)$/.test(mode), V = [];
  for (const x of s.matchAll(DECL)) { if (x[2] !== '*' || NOT.test(x[1]) || CH(x)) continue; const f = funs(s).find(q => x.index >= q.p0 && x.index < q.b1), par = !!f && x.index < f.p1, d = dimsOf(x[4]); if (d.length !== 1) fail('pokazivač na blok trodimenzionalnog polja ne prevodi se'); V.push({ n: x[3], ty: x[1], S: d[0], par, fn: f ? f.name : '', at: x.index }); }
  const inF = (fn, g) => { const f = fn ? funs(s).find(q => q.name === fn) : null; if (!f) { s = g(s); return; } s = s.slice(0, f.p0) + g(s.slice(f.p0, f.b1)) + s.slice(f.b1); };
  // i obični parametri int m[][3] mogu dobiti a + 1
  if (!CL) for (const f of funs(s)) split(s.slice(f.p0, f.p1)).forEach((p, i) => { const x = /^\s*([\w\s:]+?)\s+(\w+)\s*\[[^\]]*\]\s*\[([^\]]*)\]\s*$/.exec(p); if (x) V.push({ n: x[2], ty: x[1], S: x[3], par: true, fn: f.name, old: true }); });
  if (!V.length) return s;
  const D = (ty, n) => ty.replace(/([.*+?^$|()[\]])/g, '\\$1').replace(/\s+/g, '\\s+') + '\\s*\\(\\s*\\*\\s*(?:const\\s+)?' + n + '\\s*\\)\\s*\\[[^\\[\\]]*\\]';
  if (CL) { // pokazivač ostaje: prevoditelj ga vidi kao int *p, a p[i][j] kao p[__e(i, j)]
    const X = [];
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
    for (const n of A) if (!V.some(v => v.n === n)) s = s.replace(new RegExp('(?<![\\w.])' + n + '\\b(?!\\s*[\\[\\w])', 'g'), n + '__m').replace(new RegExp('&\\s*' + n + '\\s*\\[([^\\[\\]]*)\\](?!\\s*\\[)', 'g'), '&' + n + '__m[$1]');
    s = s.replace(/\(\s*int\s*\)\s*\((\s*\w+\s*-\s*\w+__m\s*)\)/g, '$1');
    for (const v of V) if (!v.dyn) s = s.replace(new RegExp('(?<![\\w.*])' + v.n + '\\s*-\\s*(\\w+__m|' + V.map(q => q.n).join('|') + ')\\b(?!\\s*\\[)', 'g'), '__dif(' + v.n + ', $1)');
    // oznake dobivaju deklaracije da ih prevoditelj prepozna; nakon prijevoda se brišu
    { const F0 = funs(s)[0], ty = n => (new RegExp('([A-Za-z_][\\w ]*?)\\s+' + n + '\\s*\\[').exec(s) || [])[1] || V[0].ty, u = [...new Set(s.match(/\w+(?=__m\b)/g) || [])].map(n => ty(n).replace(/^const /, '') + ' *' + n + '__m = nullptr;\n'), fn = (n, h, b) => (s.includes(n + '(') ? h + '\n{\n' + b + '}\n\n' : ''), v0 = V[0].ty.replace(/^const /, '');
      const P = u.join('') + (u.length ? '\n' : '') + fn('__e', 'int __e(int i, int j)', '    return i;\n') + fn('__dif', 'int __dif(' + v0 + ' *a, ' + v0 + ' *b)', '    return 0;\n') + fn('__bri', 'void __bri(' + v0 + ' a[][' + V[0].S + '])', '    a[0][0] = 0;\n'); const us = /\busing namespace std;[ \t]*\n/.exec(s); if (us && P) { const k = us.index + us[0].length; s = s.slice(0, k) + '\n' + P.trimEnd() + '\n' + s.slice(k); } else if (F0 && P) { const k = /^\s*/.exec(s.slice(F0.a))[0].length; s = s.slice(0, F0.a) + (k ? '\n\n' : '\n') + P + s.slice(F0.a + k); } }
    return { s, back: r => back(r, V, mode) };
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
  const val = (fn, x) => { const p = parse(x); if (!p) return null; const o = own(fn, p[0]); return p[0] === '' ? ['', '-1'] : o ? [o.par ? o.n : o.root || '?' + o.n, add(o.x ? o.i : '0', p[1])] : p; };
  const setsIn = (v, t) => { const r = []; for (const m of t.matchAll(new RegExp('(?:' + D(v.ty, v.n) + '|(?<![\\w.\\])])' + v.n + ')\\s*=(?!=)\\s*([^;,)]+(?:\\([^()]*\\))?)', 'g'))) r.push(m[1]); return r; };
  // [vrijednost, funkcija]: globalni pokazivač mijenja se i u drugim funkcijama
  const glb = () => { let t = '', a = 0; for (const f of funs(s)) { t += s.slice(a, f.p0) + ';'; a = f.b1; } return t + s.slice(a); }, sees = v => funs(s).map(f => f.name).filter(n => own(n, v.n) === v);
  const sets = v => (v.fn ? setsIn(v, bodyOf(v.fn)).map(x => [x, v.fn]) : [...setsIn(v, glb()).map(x => [x, '']), ...sees(v).flatMap(n => setsIn(v, bodyOf(n)).map(x => [x, n]))]);
  const eachF = (v, g) => { if (v.fn) { inF(v.fn, t => g(t, v.fn)); return; } for (const n of sees(v)) inF(n, t => g(t, n)); const F = funs(s); let r = '', a = 0; const K = []; for (const f of F) { r += s.slice(a, f.p0) + '\u0007' + (K.push(s.slice(f.p0, f.b1)) - 1) + '\u0007'; a = f.b1; } s = g(r + s.slice(a), '').replace(/\u0007(\d+)\u0007/g, (m, i) => K[i]); };
  // pokazivač na retke različitih matrica: uz redni broj retka pamti se i matrica (p_mat)
  const mats = v => v.mat || (() => { let n = v.n + '_mat'; for (let k = 2; new RegExp('\\b' + n + '\\b').test(s); k++) n = v.n + '_mat' + k; return n; })();
  for (const v of loc) inF(v.fn, t => tern(t, v, D));
  for (let g = 0; g < 4; g++) for (const v of loc) { const R0 = new Set(); for (const [x, cf] of sets(v)) { const p = val(cf, x); if (!p) fail('ovakav pokazivač na redak matrice ne prevodi se (' + v.n + ')'); if (p[0] && p[0][0] !== '?') R0.add(p[0]); } v.R = R0; if (R0.size > 1 || [...R0].some(r => loc.some(q => q.mat === r))) v.mat = v.root = mats(v); else v.root = [...R0][0]; }
  for (const v of loc) if (!v.root) fail('pokazivač ' + v.n + ' ne pokazuje ni na jednu matricu');
  // parametar dobiva početni redak samo ako treba
  for (const v of par) if (new RegExp('(?<![\\w.])' + v.n + '\\s*(?:\\+\\+|--|[-+]?=(?!=))|(?:\\+\\+|--|[<>=]=?)\\s*' + v.n + '\\b(?!\\s*\\[)|(?<![\\w.])' + v.n + '\\s*(?:[<>]=?|[=!]=)').test(bodyOf(v.fn))) v.x = true;
  const pix = v => { const f = funs(s).find(q => q.name === v.fn); return f ? split(s.slice(f.p0, f.p1)).findIndex(p => new RegExp('\\b' + v.n + '\\s*\\[').test(p)) : -1; };
  for (const v of par) v.k = pix(v);
  const at = i => { const f = funs(s).find(q => i >= q.b0 && i < q.b1); return f ? f.name : ''; };
  for (let ch = true; ch;) { ch = false; for (const v of par) if (!v.x && v.k >= 0) for (const c of calls(s, v.fn)) { const p = val(at(c.a), c.args[v.k] || ''); if (p && p[0] && p[1] !== '0') { v.x = true; ch = true; } } }
  if (!loc.length && !par.some(v => v.x)) return s;
  for (const v of par) if (sets(v).some(([x, cf]) => { const p = val(cf, x); return p && p[0] && p[0] !== v.n; })) v.mat = v.n;
  for (const v of W) if (v.mat) eachF(v, (t, cf) => {
    if (new RegExp('(?<![\\w.])' + v.n + '\\s*[!=]=(?!\\s*(?:nullptr|NULL|0)\\b)|(?<!\\b(?:nullptr|NULL|0)\\s*)[!=]=\\s*' + v.n + '\\b(?!\\s*\\[)').test(t)) fail('usporedba pokazivača ' + v.n + ' na retke različitih matrica ne prevodi se u ovaj jezik');
    const Q = v.R ? [...v.R].map(r => sizes(s, r, ((funs(s).find(q => q.name === v.fn) || {}).b1 || 1e9) - 1)).filter(Boolean) : [], d = (Q[0] || ['1'])[0], n = v.n, one = x => { const p = val(cf, x); if (!p) fail('ovakav pokazivač na redak matrice ne prevodi se (' + n + ')'); return p[0] && p[0] !== v.mat ? '\u0003' + v.mat + ' = \u0003' + p[0] + ';' : ''; };
    const f = funs(t), z = f.length ? f[0].b0 : 0; let H = ''; if (v.par) { const q = t.indexOf('{', close('(' + t, 0) - 1); H = t.slice(0, q); t = t.slice(q); } void z;
    if (!v.par) MAT.add(v.mat);
    const dc = v.ty + ' \u0003' + v.mat + '[' + (d || '1') + '][' + v.S + '];', bef = (at, a) => { let k = at; while (/\s/.test(t[k - 1] || '')) k--; return !a || !t[k - 1] || /[;{}\u0002]/.test(t[k - 1]); };
    // deklaracija
    if (!v.par && cf === v.fn) { const x = new RegExp('(\\bfor\\s*\\(\\s*)?' + D(v.ty, n) + '(\\s*=\\s*([^;,]+))?').exec(t); if (x) { const g = x[3] ? one(x[3]) : ''; if (/^\s*,/.test(t.slice(x.index + x[0].length))) fail('više pokazivača na retke u istoj deklaraciji ne prevodi se u ovaj jezik'); if (!cf && g) v.beg = g; t = t.slice(0, x.index) + dc + (g && cf ? ' ' + g : '') + ' \u0006' + t.slice(x.index).replace(x[0], x[0]); } }
    // p = b + 1; → p_mat = b; p = 1;
    if (!cf) return t.replace(/\u0006/g, '');
    const re = new RegExp('(\\bfor\\s*\\(\\s*)?(?<![\\w.*\\]\\u0003]|\\)\\s*\\[[^\\]]*\\]\\s*)' + n + '\\s*=(?!=)\\s*([^;,)]+(?:\\([^()]*\\))?)', 'g');
    for (let m; (m = re.exec(t));) { if (new RegExp('\\(\\s*\\*\\s*(?:const\\s+)?$').test(t.slice(0, m.index))) continue; const g = one(m[2]); if (!g) continue; const e = stEnd(t, m.index), k = bef(m.index, true); if (!k && !/(?:\)|\belse|\bdo)\s*$/.test(t.slice(0, m.index))) fail('ovakav pokazivač na redak matrice ne prevodi se (' + n + ')'); const nw = k ? g + ' ' + t.slice(m.index, e) : '{ ' + g + ' ' + t.slice(m.index, e) + ' }'; t = t.slice(0, m.index) + nw + t.slice(e); re.lastIndex = m.index + (k ? 0 : 2) + g.length + 1 + m[0].length; }
    return H + t.replace(/\u0006/g, '');
  });
  for (const v of W) if (v.beg) { const f = funs(s).find(q => q.name === 'main'); if (f) s = s.slice(0, f.b0 + 1) + '\n    ' + v.beg + s.slice(f.b0 + 1); }
  // pozivi
  for (const fn of new Set(par.filter(v => v.x || loc.length).map(v => v.fn))) { const L = par.filter(v => v.fn === fn && v.k >= 0); for (const c of calls(s, fn).reverse()) { const f = at(c.a), a = c.args.map((x, i) => { const v = L.find(q => q.k === i); if (!v) return x; const p = val(f, x); if (!p || !p[0]) return x; return /^\s*/.exec(x)[0] + '\u0003' + p[0] + (v.x ? ', ' + p[1].replace(/\b(\w+)\b/g, m => (own(f, m) ? '\u0003' + m : m)) : ''); }); s = s.slice(0, c.o + 1) + a.join(',') + s.slice(c.q); } }
  for (const v of W) {
    const root = v.par ? v.n : v.root; let cf = v.fn; const mlt = !!v.mat;
    if (!v.x) continue; const n = v.n, B = '(?<![\\w.\\u0003])' + n + '\\b', X = '(&\\s*\\w+\\s*\\[[^\\[\\]]*\\]|[A-Za-z_]\\w*(?!\\s*[\\[(])(?:\\s*[+-]\\s*[\\w.]+)*)';
    const off = x => { const p = val(cf, x); return p && (mlt || p[0] === root || p[0] === '') ? p[1].replace(/\b(\w+)\b/g, m => (own(cf, m) || m === v.i ? '\u0003' + m : m)) : x; };
    eachF(v, (t, c0) => {
      cf = c0; const h = v.par && funs(s).find(q => q.name === v.fn); let H = '';
      if (h) { const w = h.p1 - h.p0; H = t.slice(0, w).replace(new RegExp('(\\b' + n + '\\s*\\[[^\\]]*\\]\\s*\\[[^\\]]*\\])'), '$1, int ' + v.i); t = t.slice(w); }
      if (!v.par) t = t.replace(new RegExp(D(v.ty, n) + '(\\s*=\\s*([^;,]+))?', 'g'), (m, a, b) => 'int \u0003' + n + ' = ' + (a ? off(b) : '0'));
      t = t.replace(new RegExp(B + '\\s*=(?!=)\\s*([^;,)]+)', 'g'), (m, b) => '\u0003' + v.i + ' = ' + off(b));
      t = t.replace(new RegExp(B + '\\s*(<=|>=|==|!=|<|>)\\s*' + X, 'g'), (m, o, b) => '\u0003' + v.i + ' ' + o + ' ' + off(b));
      t = t.replace(new RegExp(X + '\\s*(<=|>=|==|!=|<|>)\\s*' + B + '(?!\\s*\\[)', 'g'), (m, b, o) => off(b) + ' ' + o + ' \u0003' + v.i);
      t = t.replace(new RegExp(B + '\\s*-\\s*' + root + '\\b(?!\\s*\\[)', 'g'), '\u0003' + v.i);
      t = idx(t, n, (i, j) => '\u0003' + root + '[\u0003' + (i === '0' ? v.i : v.i + (/^-/.test(i) ? ' - ' + i.slice(1).trim() : ' + ' + i)) + ']' + (j === null ? '' : '[' + j + ']'));
      return H + t.replace(new RegExp(B, 'g'), '\u0003' + v.i);
    });
  }
  return s.replace(/\u0003/g, '');
}
// p = uvjet ? b : a; → if (uvjet) p = b; else p = a;
function tern(t, v, D) {
  t = t.replace(new RegExp('(' + D(v.ty, v.n) + ')\\s*=\\s*([^;?]*\\?[^;]*);', 'g'), (m, a, b) => a + '; ' + v.n + ' = ' + b + ';');
  return t.replace(new RegExp('(?<![\\w.*\\]]\\s*)\\b' + v.n + '\\s*=(?!=)\\s*([^;?]+)\\?([^;:?]+):([^;:?]+);', 'g'), (m, c, a, b) => 'if (' + c.trim().replace(/^\(([^()]*)\)$/, '$1') + ') ' + v.n + ' = ' + a.trim() + '; else ' + v.n + ' = ' + b.trim() + ';');
}
let MAT = new Set();
// p_mat dobiva matricu dodjelom pa početna matrica nije potrebna
function lean(r, to, M) {
  for (const n of M) {
    if (to === 'java' || to === 'cs') r = r.replace(new RegExp('(\\b' + n + ')\\s*=\\s*(?:new \\w+\\[|novoPolje)[^;]*;(?:(\\s*)' + n + '\\s*=\\s*(\\w+);)?', 'g'), (m, a, s, b) => a + ' = ' + (b || 'null') + ';');
    else if (to === 'js') r = r.replace(new RegExp('(\\blet ' + n + ')\\s*=\\s*(?:Array|new Array|\\[new Array|\\[\\[)[^\\n]*;(?:(\\s*)' + n + '\\s*=\\s*(\\w+);)?', 'g'), (m, a, s, b) => a + (b ? ' = ' + b : '') + ';');
    else if (to === 'py') r = r.replace(new RegExp('^[ \\t]*' + n + ' = \\[\\[.*\\n', 'gm'), '');
  }
  for (const name of new Set(M.length ? r.match(/\bnovoPolje\w*/g) : [])) { const f = { name }; if ( r.split(f.name).length === 2) { const x = new RegExp('[ \\t]*(?:(?:static|private|public)\\s+)*[\\w\\[\\],]+\\s+' + f.name + '\\s*\\([^)]*\\)\\s*\\{').exec(r); if (x) { const e = close(r, x.index + x[0].length - 1); r = r.slice(0, x.index) + r.slice(e + 1).replace(/^\s*\n/, ''); } } }
  return r;
}
// m = b nad cijelom matricom u C-u i C++-u: m je pokazivač na redak
function matp(r) {
  if (!/(^|[;{}\n])\s*\w+ = \w+;/.test(r) || !/\]\[/.test(r)) return r; const [h, un] = hide(r); let s = widP(h); const F = funs(s), G = F.length ? s.slice(0, F[0].p0) : '';
  for (const f of [...F].reverse()) { const l0 = s.lastIndexOf('\n', f.nm) + 1, t = matf(s.slice(l0, f.b1), G); s = s.slice(0, l0) + t + s.slice(f.b1); }
  // globalna matrica kojoj funkcija dodjeljuje cijelu matricu
  { const F1 = funs(s), g0 = () => funs(s)[0]; for (const x of [...G.matchAll(/^(int|double|float|bool|char|long)\s+(\w+)((?:\[\w*\])*)(?: = [^;\n]*)?;/gm)]) { const L = F1.filter(f => new RegExp('[;{}\\n]\\s*(?:\\w+ \\(\\*)?' + x[2] + '(?:\\)\\[\\w+\\])? = \\w+;').test(s.slice(f.b0, f.b1))); if (!L.length || !g0()) continue; let S = null;
      for (const f of L) { const y = new RegExp('[;{}\\n]\\s*(?:\\w+ \\(\\*)?' + x[2] + '(?:\\)\\[\\w+\\])? = (\\w+);').exec(s.slice(f.b0, f.b1)), z = y && new RegExp('\\b(\\w+)\\s+(?:' + y[1] + '\\[\\w*\\]\\[(\\w+)\\]|\\(\\*' + y[1] + '\\)\\[(\\w+)\\])').exec(s.slice(f.p0, f.b1) + '\n' + G); if (z && (z[2] || z[3]) !== '100') S = [z[1], z[2] || z[3]]; } if (!S) { const d = /\[(\w+)\]$/.exec(x[3].replace(/^\[\w*\]/, '')); if (!d) continue; S = [x[1], d[1]]; }
      s = s.replace(x[0], S[0] + ' (*' + x[2] + ')[' + S[1] + '];'); for (const f of funs(s).reverse()) s = s.slice(0, f.b0) + s.slice(f.b0, f.b1).replace(new RegExp('\\n[ \\t]*\\w+ \\(\\*' + x[2] + '\\)\\[\\w+\\];'), '').replace(new RegExp('\\b\\w+ \\(\\*' + x[2] + '\\)\\[\\w+\\](?= = )'), x[2]) + s.slice(f.b1); } }
  // parametar čiji poziv daje pokazivač poznate širine: int m[][100] → int m[][2]
  s = widP(s);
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
    if (!ok && !new RegExp('\\b\\w+\\s+\\*{0,2}\\(?\\*?' + n + '\\)?\\[[^\\]]*\\](?:\\[|\\s*[,)])').test(s)) { // bez deklaracije: ispred prve naredbe funkcije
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
function idx(t, n, f) {
  const re = new RegExp('(?<![\\w.\\u0003])' + n + '\\s*\\[', 'g'); let o = '', a = 0, m;
  while ((m = re.exec(t))) { const p = m.index + m[0].length - 1, q = close(t, p); if (q < 0) break; const i = idx(t.slice(p + 1, q), n, f).trim(), h = /^\s*\[/.exec(t.slice(q + 1)); let e = q, j = null; if (h) { const p2 = q + h[0].length; e = close(t, p2); if (e < 0) break; j = idx(t.slice(p2 + 1, e), n, f).trim(); } o += t.slice(a, m.index) + f(i, j); a = re.lastIndex = e + 1; }
  return o + t.slice(a);
}
function back(r, V, mode) {
  const [h, un] = hide(r); r = h.replace(/^[\w ]+\*\s*\w+__m(?: = \w+)?;\n/gm, '').replace(/^\w+ (?:__e|__dif|__bri)\([^{}]*\)\s*\{[^{}]*\}\n+/gm, '').replace(/^\w+ (?:__e|__dif|__bri)\([^{};]*\);\n+/gm, '').replace(/\n{3,}/g, '\n\n').replace(/\b(\w+?)__m\b/g, '$1');
  for (let g = 0; g < 200; g++) { const k = r.lastIndexOf('__e('); if (k < 0) break; const q = close(r, k + 3), a = split(r.slice(k + 4, q)).map(x => x.trim()), o = r.slice(0, k).trimEnd(), z = /^\s*\]/.exec(r.slice(q + 1)); if (o.endsWith('[') && z) r = r.slice(0, k) + a[0] + (a[1] === '__r' ? ']' : '][' + a[1] + ']') + r.slice(q + 1 + z[0].length); else r = r.slice(0, k) + a[0] + r.slice(q + 1).replace(/^(\s*\*\s*sizeof\s*\(\s*[\w\s]+?)\s*\)/, '$1[' + a[1] + '])'); }
  r = r.replace(/__dif\((\w+), (\w+)\)/g, mode === 'c' ? '(int)($1 - $2)' : '$1 - $2');
  for (const v of V) if (v.dyn) { const dy = q => (mode === 'c' ? '(' + v.ty + ' (*)[' + v.S + '])malloc(' + (/^\w+$/.test(q) ? q : '(' + q + ')') + ' * sizeof(' + v.ty + '[' + v.S + ']))' : 'new ' + v.ty + '[' + q + '][' + v.S + ']'); r = r.replace(new RegExp('\\b' + v.ty + ' ' + v.n + '\\[([^\\n;]+)\\]\\[' + v.S + '\\]', 'g'), (m, q) => v.ty + ' (*' + v.n + ')[' + v.S + '] = ' + dy(q)).replace(new RegExp('__bri\\(' + v.n + '\\)', 'g'), mode === 'c' ? 'free(' + v.n + ')' : 'delete[] ' + v.n); if (mode === 'c' && !/#include <stdlib\.h>/.test(r)) r = r.replace(/^(?:#include[^\n]*\n)+/, w => w + '#include <stdlib.h>\n'); }
  for (const v of V) if (!v.dyn) { r = r.replace(new RegExp('(\\(\\*\\w+\\)\\[\\w+\\](?:\\s*,\\s*\\*\\w+)*?,\\s*)\\*' + v.n + '\\b(?=\\s*[,;=])', 'g'), '$1(*' + v.n + ')[' + v.S + ']'); const T = '((?:const\\s+)?\\w+)', q = new RegExp(T + '\\s*\\*\\s*' + v.n + '\\b(?!\\s*\\()', 'g'); r = r.replace(q, (m, t) => (/^(return|sizeof)$/.test(t) ? m : t + ' (*' + v.n + ')[' + v.S + ']')); r = r.replace(new RegExp(T + ' ' + v.n + '\\[\\](?!\\s*\\[)', 'g'), '$1 (*' + v.n + ')[' + v.S + ']'); r = r.replace(new RegExp('(\\b' + v.n + '\\s*(?:\\)\\s*\\[[^\\]]*\\]\\s*)?=\\s*)\\((\\w+)\\s*\\*\\s*\\)\\s*malloc', 'g'), '$1($2 (*)[' + v.S + '])malloc'); }
  return un(one(r));
}
// int (*q)[3], (*r)[3]; → svaka deklaracija zasebno
const one = s => { const re = /((?:^|[;{}\n])[ \t]*)((?:const\s+)?(?:(?:unsigned|long|short)\s+)*\w+)(\s*\(\s*\*\s*\w+\s*\)\s*\[[^\[\];]*\][^;{}(),]*),(\s*\(\s*\*\s*\w+\s*\)\s*\[)/; for (let k = 0; k < 40; k++) { const t = s.replace(re, (m, a, t, b, c) => (NOT.test(t.trim()) ? m : a + t + b + ';' + (/^[;{}]?\n?([ \t]*)$/.test(a) ? '\n' + /([ \t]*)$/.exec(a)[1] : ' ') + t + ' ' + c.trim())); if (t === s) break; s = t; } return s; };
// globalni pokazivač bez početne vrijednosti: int *q; → int *q = nullptr;
const nulg = s => { const F = funs(s); let r = '', a = 0; const g = t => t.replace(/^((?:const\s+)?(?:int|double|float|bool|long)\s*(?:\*\s*\w+|\(\s*\*\s*\w+\s*\)\s*\[\w+\]))\s*;/gm, '$1 = nullptr;'); for (const f of F) { r += g(s.slice(a, f.a)) + g(s.slice(f.a, f.nm)) + s.slice(f.nm, f.b1); a = f.b1; } return r + g(s.slice(a)); };
const GP = /^(?:int|double|float|bool|long)\s*\*\s*\w+\s*;/m;
const OF = /[(,]\s*(?:\w+\s*[+-]\s*\w+|&\s*\w+\s*\[)/;
const LN = /\b(?:int|double|float|bool|long)\s*\*\s*\w+\s*[=;]/;
const NM = /\b\w+\s*\[\s*\w*\s*\]\s*\[\s*\w*\s*\]\s*[,)]/;
// → { code, back } ili null ako nema što mijenjati
function low(code, from, to, flat) {
  if (!/^(c|cpp)$/.test(from) || !has(code) && (/^(c|cpp)$/.test(to) ? !GP.test(code) : !GP.test(code) && !NM.test(code) && !LN.test(code) && !OF.test(code))) return null;
  const [h, un] = hide(String(code)); let s = refs(one(h), to), b = null; s = nulg(s); MAT = new Set(); const z = rows(s, to, flat), M = [...MAT]; if (typeof z === 'string') s = /^(c|cpp)$/.test(to) ? z : offs(line(z)); else { s = z.s; b = z.back; }
  if (s === h) return null; return { code: un(s), back: b, M };
}
// za izvođenje: broj redaka ostaje isti
function run(code) {
  if (!has(code)) return code; const [h, un] = hide(String(code)); let s = refs(one(h), 'run');
  const F = funs(s), E = [];
  for (const x of s.matchAll(DECL)) {
    if (x[2] !== '*' || NOT.test(x[1]) || CH(x)) continue; const f = F.find(q => x.index >= q.p0 && x.index < q.b1), e = x.index + x[0].length, d = x[4].trim();
    if (f && x.index < f.p1) { E.push([x.index, e, x[1] + ' ' + x[3] + '[]' + d]); continue; }
    const q = /^=(?!=)\s*([^;]+);/.exec(s.slice(e)); const m = q && NEW.exec(q[1].trim()), g = q && !m && MAL.exec(q[1].trim());
    if (m || g) { E.push([x.index, e + q[0].length, x[1] + ' ' + x[3] + '[' + (m ? m[2] : g[1]) + ']' + d + ';']); for (const y of s.matchAll(new RegExp('(?:delete\\s*\\[\\s*\\]\\s*' + x[3] + '|free\\s*\\(\\s*' + x[3] + '\\s*\\))\\s*;', 'g'))) E.push([y.index, y.index + y[0].length, ';']); }
    else if (q && !NIL.test(q[1].trim())) E.push([x.index, e, 'auto ' + x[3] + ' ']); else E.push([x.index, q ? e + q[0].length : e, x[1] + ' ' + x[3] + '[1]' + d + (q ? ';' : '')]);
  }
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
  return function (code, from, to, old) {
    if (/^(c|cpp)$/.test(from) && /^(c|cpp)$/.test(to) && from !== to && /\bfor\s*\(\s*(?:const\s+)?(?:\w+\s+)*\w+\s*\(?\s*\*\s*\w+/.test(code)) { const [h, un] = hide(String(code)); code = un(hoist(h)); }
    if (from === 'c' && to !== 'c' && /\bf(max|min)\s*\(/.test(code)) code = code.replace(/(?:\(int\)\s*)?\bf(max|min)(?=\s*\()/g, '$1');
    if (from !== to && /^(c|cpp)$/.test(from) && /(?<!\w)(?:int|double|float|bool|long)\s*\(\s*\*\s*\w+\s*\[[^\]]*\]\s*\)\s*\[/.test(code)) throw new Error('polje pokazivača na retke matrice ne prevodi se');
    let L = null; try { L = from !== to ? low(code, from, to) : null; } catch (x) { if (!x.pok) throw x; throw new Error(x.message); }
    if (!L) return tr(code, from, to, old); if (!L.back) return lean(tr(L.code, from, to, old), to, L.M);
    // pokazivač ostaje pokazivač; ako u tom programu ne može, koristi se redni broj retka
    try { const r = L.back(tr(L.code, from, to, old)); if (!/\w__(?:m|e|dif|bri)\b/.test(r)) return r; } catch {}
    return tr(low(code, from, to, true).code, from, to, old);
  };
}
self.ZPok = { hoist, stEnd, merge, low, run, wrap, has };
})();
