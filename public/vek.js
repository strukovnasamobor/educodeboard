// EduCodeBoard: vector objekata klase s konstruktorom kopije, destruktorom ili operatorom =.
// Program se svodi na ugrađenu klasu vector_Niz koja objekte kopira i uništava istim redom kao g++ (kapacitet 1, 2, 4, 8 …).
(function () {
'use strict';
const KL = self.ZKlase; if (!KL) return;
const L0 = l => (l === 'ps' ? 'pseudo' : l), ID = '(?<![\\p{L}\\p{N}_])', IE = '(?![\\p{L}\\p{N}_])', NM = '[\\p{L}_][\\p{L}\\p{N}_]*', esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const lineOf = (c, i) => c.slice(0, i).split('\n').length;
const cut = (code, E) => { E = E.map((e, k) => [...e, k]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[3] - a[3]); for (const [a, b, s] of E) code = code.slice(0, a) + s + code.slice(b); return code; };
const mask = s => s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => (w[0] === '/' ? w.replace(/[^\n]/g, ' ') : w[0] + '\u0003'.repeat(Math.max(0, w.length - 2)) + w[0]));
const OP = { '(': ')', '[': ']', '{': '}' }, CL = { ')': '(', ']': '[', '}': '{' };
const endOf = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (OP[m[k]]) d++; else if (CL[m[k]] && !--d) return k; } return m.length - 1; };
const startOf = (m, i) => { let d = 0; for (let k = i; k >= 0; k--) { if (CL[m[k]]) d++; else if (OP[m[k]] && !--d) return k; } return 0; };
// argumenti poziva: m[i] je „(”; vraća [[od, do], …] bez praznina na rubovima
const args = (m, i) => { const z = endOf(m, i), A = []; let d = 0, a = i + 1; const put = b => { let x = a, y = b; while (x < y && /\s/.test(m[x])) x++; while (y > x && /\s/.test(m[y - 1])) y--; if (y > x) A.push([x, y]); }; for (let k = i + 1; k < z; k++) { if (OP[m[k]]) d++; else if (CL[m[k]]) d--; else if (m[k] === ',' && !d) { put(k); a = k + 1; } } put(z); return A; };
// početak izraza koji završava prije i: v, a.v, this->v, f(x)
const recv = (m, i) => { for (;;) { while (i > 0 && /[)\]]/.test(m[i - 1])) i = startOf(m, i - 1); while (i > 0 && /[\p{L}\p{N}_]/u.test(m[i - 1])) i--; if (m[i - 1] === '.') i--; else if (m.slice(i - 2, i) === '->') i -= 2; else return i; } };
const last = s => { let t = s.trim().replace(/^\(\s*\*\s*([\s\S]*)\)$/, '$1').trim(); if (/\)$/.test(t)) t = t.slice(0, startOf(t, t.length - 1)); return (t.match(new RegExp('(' + NM + ')$', 'u')) || [])[1] || ''; };
class VErr extends Error { constructor(msg, i, e) { super(msg); this.i = i; this.e = e; } }

/* ---------- kojim klasama treba ---------- */
const classes = (code, l) => { try { return KL.has(code, l) ? KL.parse(code, l).C : null; } catch (e) { return null; } };
function need(C) {
  const N = new Map(), go = c => { if (!c) return false; if (N.has(c.n)) return N.get(c.n); N.set(c.n, false); const r = !!(c.dtor || c.cts.some(m => m.cp) || c.nocp || c.M.some(m => m.n === 'operator=') || c.base && go(C.get(c.base.n)) || c.F.some(f => !f.p && C.has(f.ty.trim()) && go(C.get(f.ty.trim())))); N.set(c.n, r); return r; };
  for (const c of C.values()) go(c); return N;
}
const has = (code, l) => { l = L0(l); return l === 'cpp' ? /\bvector\s*</.test(code) : l === 'pseudo' ? /(?<![\p{L}])vektor\s*</iu.test(code) : l === 'c' ? /\bvector_unisti_/.test(code) : false; };

/* ---------- ugrađena klasa ---------- */
const PSW = [[/\bconst\b/g, 'konstanta'], [/\bint\b/g, 'cijeli'], [/\bbool\b/g, 'logički'], [/\bnullptr\b/g, 'NULL'], [/\bdelete\[\]/g, 'obriši[]'], [/\bdelete\b/g, 'obriši'], [/\bnew\b/g, 'novi'], [/\breturn\b/g, 'vrati'], [/&&/g, 'I'], [/\|\|/g, 'ILI'], [/\bthis\b/g, 'ovaj'], [/\belse\b/g, 'inače'], [/\b(\w+)\+\+/g, '$1 = $1 + 1'], [/\b(\w+)--/g, '$1 = $1 - 1'], [/for \(cijeli (\w+) = (.+?); \w+ < (.+?); \w+ = \w+ \+ 1\)/g, 'za $1 = $2 do $3 - 1 činiti'], [/while \((.+)\)$/gm, 'dok je $1 činiti'], [/if \((.+)\)$/gm, 'ako je $1 onda']];
// D: ima konstruktor bez argumenata; R: izvođenje (tijela), inače samo zaglavlja
function klass(V, X, l, o) {
  const PS = l === 'pseudo', R = o.run, O = [], add = (kind, ty, n, p, il, b, cst) => { b = R ? b.replace(/^\n|\s+$/g, '') : ty && ty !== 'void' ? (ty === 'int' ? 'return n;' : ty === V ? V + ' r;\nreturn r;' : 'return *a[0];') : ''; const toP = s => PSW.reduce((x, [r, w]) => x.replace(r, w), s); let h; if (PS) { p = toP(p); b = toP(b); h = kind === 'k' ? 'javni konstruktor(' + p + ')' : kind === 'd' ? 'javni destruktor()' : 'javna ' + (cst ? 'konstantna ' : '') + 'funkcija ' + (ty === 'void' ? '' : toP(ty) + (/[&*]$/.test(ty) ? '' : ' ')) + n + '(' + p + ')'; } else h = kind === 'k' ? V + '(' + p + ')' : kind === 'd' ? '~' + V + '()' : ty + (/[&*]$/.test(ty) ? '' : ' ') + n + '(' + p + ')' + (cst ? ' const' : ''); O.push(h, '{', ...(b ? b.split('\n') : []), '}'); };
  const U = o.use, D = o.def, REF = 'const ' + X + ' &', NP = X + (PS ? '*' : ' *');
  const copy = (e, w) => '    ' + w + ' = new ' + X + '(' + e + ');', grow = (m, first, before) => `${X} **b = new ${NP}[${m}];\n${first}for (int i = 0; i < n; i++)\n{\n${copy('*a[i]', before)}\n}\nfor (int i = 0; i < n; i++)\n{\n    delete a[i];\n}\ndelete[] a;\na = b;\nkap = ${m};\n`;
  add('k', '', '', '', '', 'a = nullptr;\nn = 0;\nkap = 0;');
  if (D && U.has('ctorN')) add('k', '', '', 'int m', '', `a = new ${NP}[m];\nkap = m;\nn = 0;\nwhile (n < m)\n{\n    a[n] = new ${X}();\n    n++;\n}`);
  if (U.has('ctorNX')) add('k', '', '', 'int m, ' + REF + 'x', '', `a = new ${NP}[m];\nkap = m;\nn = 0;\nwhile (n < m)\n{\n    a[n] = new ${X}(x);\n    n++;\n}`);
  for (const k of o.lists) add('k', '', '', 'int p, int q, ' + Array.from({ length: k }, (_, i) => REF + 'x' + (i + 1)).join(', '), '', `a = new ${NP}[${k}];\nkap = ${k};\nn = ${k};\n` + Array.from({ length: k }, (_, i) => `a[${i}] = new ${X}(x${i + 1});`).join('\n'));
  if (!o.nocp) add('k', '', '', 'const ' + V + ' &o', '', `a = new ${NP}[o.n];\nkap = o.n;\nn = 0;\nwhile (n < o.n)\n{\n    a[n] = new ${X}(*o.a[n]);\n    n++;\n}`);
  add('d', '', '', '', '', `for (int i = 0; i < n; i++)\n{\n    delete a[i];\n}\ndelete[] a;`);
  if (!o.nocp && (!R || o.as)) add('m', V + ' &', 'operator=', 'const ' + V + ' &o', '', `if (this != &o)\n{\nif (o.n > kap)\n{\n${X} **b = new ${NP}[o.n];\nfor (int i = 0; i < o.n; i++)\n{\n    b[i] = new ${X}(*o.a[i]);\n}\nfor (int i = 0; i < n; i++)\n{\n    delete a[i];\n}\ndelete[] a;\na = b;\nkap = o.n;\nn = o.n;\n}\nint j = 0;\nwhile (j < n && j < o.n)\n{\n${o.xop ? '' : ''}*a[j] = *o.a[j];\nj++;\n}\nwhile (j < o.n)\n{\n    a[j] = new ${X}(*o.a[j]);\n    j++;\n}\nfor (int i = o.n; i < n; i++)\n{\n    delete a[i];\n}\nn = o.n;\n}\nreturn *this;`.replace('kap = o.n;\nn = o.n;\n}\nint j = 0;', 'kap = o.n;\nn = o.n;\nreturn *this;\n}\nint j = 0;'));
  const put = p => `${X} *p = ${p};\nif (n == kap)\n{\nint m = 1;\nif (n > 0)\n{\nm = 2 * n;\n}\n${grow('m', '', 'b[i]')}}\na[n] = p;\nn++;`;
  if (U.has('push_back')) add('m', 'void', 'push_back', REF + 'x', '', put('new ' + X + '(x)'));
  if (U.has('dodajp')) add('m', 'void', 'dodajp', X + ' *q', '', put('q'));
  if (U.has('pop_back')) add('m', 'void', 'pop_back', '', '', 'if (n == 0)\n{\n    zb_van(0, n, 1);\n}\nn--;\ndelete a[n];');
  add('m', X + ' &', 'operator[]', 'int i', '', 'if (i < 0 || i >= n)\n{\n    zb_van(i, n, 0);\n}\nreturn *a[i];'); add('m', 'const ' + X + ' &', 'operator[]', 'int i', '', 'if (i < 0 || i >= n)\n{\n    zb_van(i, n, 0);\n}\nreturn *a[i];', true);
  add('m', 'int', 'size', '', '', 'return n;', true); if (U.has('capacity')) add('m', 'int', 'capacity', '', '', 'return kap;', true);
  if (U.has('clear')) add('m', 'void', 'clear', '', '', 'for (int i = 0; i < n; i++)\n{\n    delete a[i];\n}\nn = 0;');
  if (U.has('reserve')) add('m', 'void', 'reserve', 'int m', '', `if (m > kap)\n{\n${grow('m', '', 'b[i]')}}`);
  const rs = v => `if (m > n)\n{\nif (m > kap)\n{\nint k = 2 * n;\nif (m > k)\n{\nk = m;\n}\n${grow('k', `for (int i = n; i < m; i++)\n{\n    b[i] = new ${X}(${v});\n}\n`, 'b[i]')}}\nelse\n{\n${v ? X + ' t(x);\n' : ''}for (int i = n; i < m; i++)\n{\n    a[i] = new ${X}(${v ? 't' : ''});\n}\n}\n}\nelse\n{\nfor (int i = m; i < n; i++)\n{\n    delete a[i];\n}\n}\nn = m;`;
  if (D && U.has('resize')) add('m', 'void', 'resize', 'int m', '', rs('')); if (U.has('resizeX')) add('m', 'void', 'resizeX', 'int m, ' + REF + 'x', '', rs('x'));
  // umetanje: prazno mjesto dobiva kopiju zadnjeg, ostali se pomiču operatorom =
  const ins = tmp => `if (i < 0 || i > n)\n{\n    zb_van(i, n, 3);\n}\nif (n == kap)\n{\nint m = 1;\nif (n > 0)\n{\nm = 2 * n;\n}\n${X} **b = new ${NP}[m];\nb[i] = new ${X}(x);\nfor (int j = 0; j < i; j++)\n{\n    b[j] = new ${X}(*a[j]);\n}\nfor (int j = i; j < n; j++)\n{\n    b[j + 1] = new ${X}(*a[j]);\n}\nfor (int j = 0; j < n; j++)\n{\n    delete a[j];\n}\ndelete[] a;\na = b;\nkap = m;\n}\nelse\n{\nif (i == n)\n{\n    a[n] = new ${X}(x);\n}\nelse\n{\n${tmp ? X + ' t(x);\n' : ''}a[n] = new ${X}(*a[n - 1]);\nint j = n - 1;\nwhile (j > i)\n{\n    *a[j] = *a[j - 1];\n    j--;\n}\n*a[i] = ${tmp ? 't' : 'x'};\n}\n}\nn++;`;
  if (U.has('insert')) add('m', 'void', 'insert', 'int i, ' + REF + 'x', '', ins(true)); if (U.has('umetniN')) add('m', 'void', 'umetniN', 'int i, ' + REF + 'x', '', ins(false));
  if (U.has('erase')) add('m', 'void', 'erase', 'int i', '', `if (i < 0 || i >= n)\n{\n    zb_van(i, n, 2);\n}\nfor (int j = i + 1; j < n; j++)\n{\n    *a[j - 1] = *a[j];\n}\nn--;\ndelete a[n];`);
  if (U.has('eraseR')) add('m', 'void', 'eraseR', 'int i, int z', '', `if (i < 0 || i > z)\n{\n    zb_van(i, n, 2);\n}\nif (z > n)\n{\n    zb_van(z, n, 2);\n}\nif (z > i)\n{\nint d = z - i;\nfor (int j = z; j < n; j++)\n{\n    *a[j - d] = *a[j];\n}\nfor (int j = n - d; j < n; j++)\n{\n    delete a[j];\n}\nn = n - d;\n}`);
  if (U.has('swap')) add('m', 'void', 'swap', V + ' &o', '', `${X} **b = a;\na = o.a;\no.a = b;\nint t = n;\nn = o.n;\no.n = t;\nt = kap;\nkap = o.kap;\no.kap = t;`);
  if (U.has('preuzmi')) add('m', 'void', 'preuzmi', V + ' o', '', `${X} **b = a;\na = o.a;\no.a = b;\nint t = n;\nn = o.n;\no.n = t;\nt = kap;\nkap = o.kap;\no.kap = t;`);
  if (U.has('uzmi')) add('m', V, 'uzmi', '', '', `${V} r;\nr.a = a;\nr.n = n;\nr.kap = kap;\na = nullptr;\nn = 0;\nkap = 0;\nreturn r;`);
  if (o.probe) add('m', 'void', 'uzorak_', REF + 'x', '', '');
  if (o.probe && !PS) { const b = [X + ' p(x);', 'p = x;', ...(D ? [X + ' q;'] : [])]; O.splice(O.length - 1, 0, ...b); }
  const P = ['privatni', 'private:']; void P;
  return PS ? ['klasa ' + V, '{', 'javni ' + X + ' **a;', 'javni cijeli n;', 'javni cijeli kap;', ...O, '}'] : ['class ' + V, '{', 'public:', X + ' **a;', 'int n;', 'int kap;', ...O, '};'];
}

/* ---------- vector<Niz> → vector_Niz ---------- */
const CALL = { cpp: { push_back: 'push_back', pop_back: 'pop_back', size: 'size', clear: 'clear', resize: 'resize', reserve: 'reserve', capacity: 'capacity', swap: 'swap', back: 1, front: 1, at: 1, empty: 1, emplace_back: 1, insert: 1, erase: 1 },
  pseudo: { dodaj: 'push_back', makniZadnji: 'pop_back', isprazni: 'clear', 'promijeniDuljinu': 'resize', rezerviraj: 'reserve', kapacitet: 'capacity', zamijeni: 'swap', dodajNovi: 'emplace_back', umetni: 'insert', izbaci: 'erase', izbaciOdDo: 'erase' } };
// imena koja su vektori: varijable s dosegom, funkcije koje vraćaju vektor, parametri po vrijednosti [ime, od, do, tip]
function names(m, VN, l) {
  const V = [], F = new Map(), PV = [], alt = [...VN].map(esc).join('|'), R = new RegExp(ID + '(' + alt + ')' + IE + '\\s*([&*]*)\\s*(' + NM + ')', 'gu'), CR = [];
  for (const x of m.matchAll(new RegExp(ID + '(?:class|struct|klasa|struktura)\\s+(' + NM + ')[^;(){}]*\\{', 'giu'))) { const o = x.index + x[0].length - 1; CR.push([o, endOf(m, o), x[1], [...x[0].slice(x[0].indexOf(x[1]) + x[1].length).matchAll(new RegExp(NM, 'gu'))].map(y => y[0])]); }
  // razred i svi koji ga (posredno) nasljeđuju
  const potomci = cl => { const R = [cl]; for (let k = 0; k < R.length; k++) for (const c of CR) if (!R.includes(c) && c[3].includes(R[k][2])) R.push(c); return R; };
  const encl = i => { let d = 0; for (let k = i; k >= 0; k--) { if (m[k] === '}' || m[k] === ')') d++; else if (m[k] === '{' || m[k] === '(') { if (!d) return k; d--; } } return -1; };
  for (const x of m.matchAll(R)) { const e = x.index + x[0].length, t = x[1]; if (/^\s*::/.test(m.slice(e))) { const y = m.slice(e).match(new RegExp('^\\s*::\\s*(' + NM + ')', 'u')); if (y) F.set(y[1], t); continue; }
    const p = m.slice(e).match(/^\s*\(/); if (p) { const z = endOf(m, e + p[0].length - 1), b = m.slice(z + 1).match(/^\s*(?:const\s*)?\{/), A = m.slice(e + p[0].length, z); if (b || l === 'pseudo' && /funkcija\s*(?:konstanta\s*)?$/iu.test(m.slice(0, x.index)) || /^\s*(?:const\s*)?;/.test(m.slice(z + 1)) && !/[^\s\p{L}\p{N}_&*<>,]/u.test(A) && new RegExp(ID + '(?:' + alt + '|int|double|bool|string)' + IE, 'u').test(A)) { F.set(x[3], t); continue; } }
    const L = [x[3]]; for (let k = e; k < m.length; k++) { if (OP[m[k]]) { k = endOf(m, k); continue; } if (/[;){}]/.test(m[k])) break; if (m[k] === ',') { const y = m.slice(k + 1).match(new RegExp('^\\s*[&*]?\\s*(' + NM + ')\\s*(?=[,;=({]|$)', 'u')); if (!y) break; L.push(y[1]); } }
    const o = encl(x.index - 1), cl = CR.find(c => c[0] === o); if (cl) { for (const n of L) for (const c of potomci(cl)) { V.push({ n, a: c[0], z: c[1], t, at: 1 }); for (const q of m.matchAll(new RegExp(ID + esc(c[2]) + '\\s*::\\s*[^;{}]*?\\{', 'gu'))) { const w = q.index + q[0].length - 1; V.push({ n, a: q.index, z: endOf(m, w), t, at: 1 }); } } continue; }
    if (o >= 0 && m[o] === '(') { const z = endOf(m, o), b = m.slice(z + 1).match(/^\s*(?:const\s*)?(?::[^;{}]*)?\{/); if (!b) continue; const w = z + b[0].length; V.push({ n: x[3], a: o, z: endOf(m, w), t }); if (!x[2]) PV.push([x[3], w, endOf(m, w), t]); continue; }
    for (const n of L) V.push({ n, a: x.index, z: o < 0 ? m.length : endOf(m, o), t });
  }
  // tip izraza koji završava na mjestu i: '' ako nije vektor
  const ty = (s, i) => { let t = s.trim().replace(/^\(\s*\*\s*([\s\S]*)\)$/, '$1').trim(); const c = /\)$/.test(t); if (c) t = t.slice(0, startOf(t, t.length - 1)).trim(); const n = (t.match(new RegExp('(' + NM + ')$', 'u')) || [])[1]; if (!n) return ''; if (c) return F.get(n) || ''; const mem = /(?:\.|->)\s*$/.test(t.slice(0, -n.length)); const L = V.filter(v => v.n === n && (mem ? v.at : i >= v.a && i <= v.z)); return L.length ? L.sort((a, b) => b.a - a.a)[0].t : ''; };
  return { V, F, PV, ty };
}
function down(code, l, run) {
  l = L0(l); const PS = l === 'pseudo'; if (!/^(cpp|pseudo)$/.test(l) || !has(code, l)) return null; const C = classes(code, l); if (!C) return null; const N = need(C); if (![...N.values()].some(Boolean)) return null;
  const vw = PS ? 'vektor' : '(?:std\\s*::\\s*)?vector', m0 = mask(code), XS = [...N].filter(e => e[1]).map(e => e[0]), RX = new RegExp(ID + vw + '\\s*<\\s*(' + XS.map(esc).join('|') + ')\\s*>', 'giu'), H = [...m0.matchAll(RX)]; if (!H.length) return null;
  const bad = [], warn = (i, e, msg) => bad.push({ i, e, msg }); { const y = new RegExp(ID + vw + '\\s*<\\s*' + vw + '\\s*<\\s*(' + XS.map(esc).join('|') + ')\\s*>', 'iu').exec(m0); if (y) throw new VErr('Vektor vektora objekata klase ' + y[1] + ' (ima destruktor ili konstruktor kopije) zasad nije podržan.', y.index, y.index + y[0].length); }
  const user = new Set(m0.match(new RegExp(NM, 'gu')) || []), VM = new Map(); for (const x of H) if (!VM.has(x[1])) { let n = 'vector_' + x[1]; while (user.has(n)) n += '_'; VM.set(x[1], n); }
  // 1. imena tipova; isti retci
  const shift = []; let s = code, sm; { const E = H.map(x => [x.index, x.index + x[0].length, VM.get(x[1])]); s = cut(code, E); let d = 0; for (const [a, b, t] of E) { shift.push([a + d, t.length - (b - a)]); d += t.length - (b - a); } } sm = mask(s);
  const VN = new Set(VM.values()), XO = new Map([...VM].map(([a, b]) => [b, a])), Q = names(sm, VN, l), E = [], U = new Map([...VN].map(n => [n, new Set()])), AS = new Set(), LS = new Map([...VN].map(n => [n, new Set()])), use = (v, u) => { for (const n of v ? [v] : VN) U.get(n).add(u); };
  const back0 = i => { let j = i; for (const [a, d] of [...shift].reverse()) if (a < j) j -= Math.min(d, 0) < 0 ? d : d; return Math.max(0, j); };
  const tyOf = (t, i) => Q.ty(t, i), is = (t, i) => !!Q.ty(t, i);
  const isObj = (t, X) => new RegExp('^(?:' + esc(X) + '\\s*[({]|[*&]|\\S*[.\\[(])', 'u').test(t) || new RegExp(ID + esc(X) + '\\s*[&*]*\\s*(?:[^;(){}]*,\\s*)?' + esc(t) + IE, 'u').test(sm), wrap = (a, b, X) => { const t = sm.slice(a, b); if (t[0] === '{') { E.push([a, a + 1, X + '('], [b - 1, b, ')']); return; } if (/^[-+]?[\d.]|^["']|^(?:true|false|istina|la[žz])$/.test(t) || !isObj(t, X)) E.push([a, a, X + '('], [b, b, ')']); };
  const rval = (t, X) => new RegExp('^' + esc(X) + '\\s*[({]').test(t) || /^[-+]?[\d.]|^["']/.test(t) || !isObj(t, X) || (/\)$/.test(t) && new RegExp(ID + esc(X) + '\\s+' + esc(last(t)) + '\\s*\\(', 'u').test(sm));
  const it = (a, b, rv) => { const t = sm.slice(a, b), r = sm.slice(rv[0], rv[1]).trim(); let y = t.match(/^([\s\S]*?)(?:\.|->)\s*(c?begin|c?end)\s*\(\s*\)/); if (!y || y[1].trim() !== r) { warn(a, b, 'Mjesto u vektoru piše se kao ' + r + '.begin() + i.'); return; } const p = a + y[0].length, rest = t.slice(y[0].length); if (/begin/.test(y[2])) { const q = rest.match(/^\s*\+\s*([\p{L}\p{N}_]+|\([\s\S]*\))\s*$/u); E.push(q ? [a, a + t.length - rest.length + rest.indexOf(q[1]), ''] : [a, p, '0']); } else E.push([a + y[1].length, p, sm.slice(a + y[1].length, a + y[0].length).replace(/c?end\s*\(\s*\)/, 'size()')]); };
  // duljina(v) → v.size()
  if (PS) for (const x of sm.matchAll(new RegExp(ID + 'duljina\\s*\\(', 'giu'))) { const o = x.index + x[0].length - 1, A = args(sm, o); if (A.length === 1 && is(sm.slice(...A[0]), o)) E.push([x.index, A[0][0], ''], [A[0][1], endOf(sm, o) + 1, '.size()']); }
  const T = CALL[l], done = new Set();
  for (const x of sm.matchAll(new RegExp('(\\.|->)\\s*(' + NM + ')\\s*\\(', 'gu'))) {
    const a = recv(sm, x.index), r = s.slice(a, x.index), o = x.index + x[0].length - 1, z = endOf(sm, o); const vt = tyOf(r, a); if (!vt) continue; const n0 = x[2], ni = x.index + x[0].indexOf(n0), n = Object.hasOwn(T, n0) ? (T[n0] === 1 ? n0 : T[n0]) : null, X = XO.get(vt), A = args(sm, o);
    if (!n) { if (/^c?r?(begin|end)$/.test(n0)) { if (!done.has(x.index)) warn(ni, ni + n0.length, 'Iteratori i algoritmi nad vektorom objekata klase ' + X + ' zasad nisu podržani (osim uz insert i erase); upotrijebi v[i].'); } else warn(ni, ni + n0.length, 'Vektor nema ' + (PS ? 'metodu ' : 'funkciju ') + n0 + ' ili ona zasad nije podržana uz objekte klase ' + X + '.'); continue; }
    const ren = w => w !== n0 && E.push([ni, ni + n0.length, w]);
    if (n === 'back') E.push([x.index, z + 1, '[' + r + '.size() - 1]']); else if (n === 'front') E.push([x.index, z + 1, '[0]']); else if (n === 'at') E.push([x.index, o + 1, '['], [z, z + 1, ']']);
    else if (n === 'empty') E.push([a, a, '('], [ni, z + 1, 'size() == 0)']);
    else if (n === 'emplace_back') { use(vt, 'dodajp'); E.push([ni, o + 1, 'dodajp(' + (PS ? 'novi ' : 'new ') + X + '('], [z, z, ')']); }
    else if (n === 'insert') { if (A.length !== 2) { warn(ni, ni + n0.length, 'Umetanje s ' + A.length + ' argumenta zasad nije podržano; upotrijebi ' + (PS ? 'umetni(i, x).' : 'insert(v.begin() + i, x).')); continue; } if (!PS) { it(A[0][0], A[0][1], [a, x.index]); for (const y of sm.slice(A[0][0], A[0][1]).matchAll(/(\.|->)\s*c?(begin|end)\s*\(/g)) done.add(A[0][0] + y.index); } const u = rval(sm.slice(...A[1]), X) ? 'umetniN' : 'insert'; use(vt, u); ren(u); }
    else if (n === 'erase') { if (!A.length || A.length > 2) { warn(ni, ni + n0.length, 'Izbacivanje traži mjesto elementa.'); continue; } for (const q of A) if (!PS) { it(q[0], q[1], [a, x.index]); for (const y of sm.slice(q[0], q[1]).matchAll(/(\.|->)\s*c?(begin|end)\s*\(/g)) done.add(q[0] + y.index); } { const u = A.length > 1 ? 'eraseR' : 'erase'; use(vt, u); ren(u); } }
    else { const u = n === 'resize' && A.length > 1 ? 'resizeX' : n; use(vt, u); if (n === 'resize' && A.length === 1 && !dflt(C, X)) { warn(ni, ni + n0.length, 'Klasa ' + X + ' nema konstruktor bez argumenata, pa ' + n0 + ' traži i početni objekt.'); } ren(u); }
  }
  // deklaracije: v(3), v(3, x), v = {…}, v{…}
  for (const vt of VN) { const X = XO.get(vt); for (const x of sm.matchAll(new RegExp(ID + esc(vt) + IE + '(?=\\s+' + NM + '\\s*[({=,])', 'gu'))) { let k = x.index + vt.length; for (;;) { const y = sm.slice(k).match(new RegExp('^\\s*(' + NM + ')\\s*', 'u')); if (!y || Q.F.has(y[1])) break; k += y[0].length; const n1 = k - y[0].length + y[0].trimEnd().length;
        if (sm[k] === '(') { const A = args(sm, k); if (A.length === 1 && !is(sm.slice(...A[0]), k)) { use(vt, 'ctorN'); if (!dflt(C, X)) warn(A[0][0], A[0][1], 'Klasa ' + X + ' nema konstruktor bez argumenata, pa vektor traži i početni objekt: ' + y[1] + '(' + s.slice(...A[0]) + ', ' + X + '(…)).'); } else if (A.length === 2) use(vt, 'ctorNX'); k = endOf(sm, k) + 1; }
        else { let q = k; if (sm[q] === '=') { q++; while (/\s/.test(sm[q])) q++; } if (sm[q] === '{') { const z = endOf(sm, q), A = args(sm, q); if (!A.length) E.push([n1, z + 1, '']); else { LS.get(vt).add(A.length); E.push([n1, q + 1, '(0, 0, '], [z, z + 1, ')']); for (const p of A) wrap(p[0], p[1], X); } k = z + 1; } else while (k < sm.length && !/[,;)]/.test(sm[k])) k = OP[sm[k]] ? endOf(sm, k) + 1 : k + 1; }
        while (/\s/.test(sm[k])) k++; if (sm[k] !== ',') break; k++; } } }
  // privremeni vektor: vector<Niz>(3)
  for (const x of sm.matchAll(new RegExp(ID + '(' + [...VN].map(esc).join('|') + ')\\s*\\(', 'gu'))) { const A = args(sm, x.index + x[0].length - 1); if (A.length === 1 && !is(sm.slice(...A[0]), x.index)) use(x[1], 'ctorN'); if (A.length === 2) use(x[1], 'ctorNX'); }
  // w = f(v): premještanje; w = {…}
  for (const x of sm.matchAll(/(?<![=!<>+\-*\/%&|])=(?!=)\s*/g)) { const a0 = x.index, lt = sm.slice(0, a0), a = recv(sm, lt.trimEnd().length), L = s.slice(a, a0).trim(); const vt = L && !/\)$/.test(L) && tyOf(L, a); if (vt) AS.add(vt); if (!vt || !/[;{})\n]\s*$|^\s*$|(?:onda|činiti|inače|else)\s*$/iu.test(lt.slice(0, a))) continue; if (new RegExp(ID + '(?:' + [...VN].map(esc).join('|') + ')' + IE + '[^;(){}]*$', 'u').test(lt)) continue;
    const v = a0 + x[0].length; let z = v; while (z < sm.length && sm[z] !== ';' && sm[z] !== '\n') z = OP[sm[z]] ? endOf(sm, z) + 1 : z + 1; const R = sm.slice(v, z).trim(), z1 = v + sm.slice(v, z).trimEnd().length; if (R === '{}') { use(vt, 'clear'); E.push([lt.trimEnd().length, z1, '.clear()']); } else if (R[0] === '{') warn(v, z1, 'Pridruživanje popisa vektoru objekata zasad nije podržano; upotrijebi ' + (PS ? 'dodaj.' : 'push_back.')); else if (/\)$/.test(R) && new RegExp('^(?:' + [...VN, ...Q.F.keys()].map(esc).join('|') + ')\\s*\\(', 'u').test(R.replace(new RegExp('^(?:' + NM + '\\s*(?:\\.|->|::)\\s*)+', 'u'), ''))) { use(vt, 'preuzmi'); E.push([lt.trimEnd().length, v, '.preuzmi('], [z1, z1, ')']); } }
  // return v; gdje je v parametar po vrijednosti
  for (const [n, a, z, vt] of Q.PV) for (const x of sm.slice(a, z).matchAll(new RegExp(ID + (PS ? 'vrati' : 'return') + '\\s+(' + esc(n) + ')(?=\\s*;|\\s*\\n)', 'gu'))) { use(vt, 'uzmi'); const e = a + x.index + x[0].length; E.push([e, e, '.uzmi()']); }
  // for (Niz &n : v), za svaki Niz &n u v činiti
  let fi = 0; const fresh = () => { for (;;) { const n = run ? '_i' + (fi++ || '') : 'ijkmnpq'[fi] ? 'ijkmnpq'[fi++] : 'i' + fi++; if (!user.has(n)) return n; } };
  for (const x of sm.matchAll(PS ? new RegExp(ID + 'za\\s+svaki\\s+(.*?)(' + NM + ')\\s+(?:u|iz)\\s+([^\\n{]*?)\\s+(?:činiti|ciniti|čini|cini)', 'giu') : /\bfor\s*\(\s*([^;:(){}]*?)([A-Za-z_]\w*)\s*:(?!:)\s*/g)) {
    let e = x[3], o = 0, q; if (!PS) { o = x.index + x[0].indexOf('('); const z = endOf(sm, o); e = s.slice(x.index + x[0].length, z).trim(); q = z + 1; } else q = x.index + x[0].length; if (!is(e, x.index)) continue; const X = XO.get(tyOf(e, x.index)), I = fresh(); let ty = s.slice(x.index, x.index + x[0].length).match(PS ? /svaki\s+([\s\S]*)$/iu : /\(\s*([\s\S]*)$/)[1].slice(0, x[1].length).trim().replace(/\bauto\b/, X); if (PS && (!ty || /^&$/.test(ty))) ty = (X + ' ' + ty).trim();
    const hd = PS ? 'za ' + I + ' = 0 do ' + e + '.size() - 1 činiti' : 'for (int ' + I + ' = 0; ' + I + ' < ' + e + '.size(); ' + I + '++)', dc = ty + (/&$/.test(ty) ? '' : ' ') + x[2] + ' = ' + e + '[' + I + '];'; E.push([x.index, q, hd]); const b = sm.slice(q).match(/^\s*\{/); if (b) E.push([q + b[0].length, q + b[0].length, ' ' + dc]); else { let z = q; while (z < sm.length && sm[z] !== ';') z = OP[sm[z]] ? endOf(sm, z) + (sm[z] === '{' ? 0 : 1) : z + 1; if (sm[z] === '}') z--; E.push([q, q, ' { ' + dc], [z + 1, z + 1, ' }']); } }
  s = cut(s, E); const n0 = s.split('\n'), at = new Map(); for (const [X, V] of VM) { const c = C.get(X), k = lineOf(code, c.end - 1); at.set(k, [...(at.get(k) || []), klass(V, X, l, { run, use: U.get(V), def: dflt(C, X), as: AS.has(V) || Q.V.some(v => v.at && v.t === V), lists: LS.get(V), nocp: c.nocp, probe: !run && !PS })]); }
  const out = [], map = [0], srcL = n0.map((y, i) => i + 1);
  n0.forEach((y, i) => { out.push(y); map.push(srcL[i]); const L = at.get(srcL[i]); if (L && srcL[i + 1] !== srcL[i]) for (const k of L) { out.push(''); map.push(0); k.forEach(q => { out.push(q); map.push(0); }); out.push(''); map.push(0); } });
  return { code: out.join('\n'), map, bad: bad.map(b => ({ ...b, i: back0(b.i), e: back0(b.e) })), src: code, VM, XO, l, first: lineOf(code, H[0].index) };
}
const dflt = (C, X) => { const c = C.get(X); return !c.cts.filter(m => !m.cp).length && !c.cts.some(m => m.cp) || c.cts.some(m => !m.cp && m.P.every(p => p.def !== undefined)); };

/* ---------- izvođenje ---------- */
const run0 = KL.run;
KL.run = (code, lang) => {
  const l = L0(lang); let P = null; if (/^(cpp|pseudo)$/.test(l) && has(code, l)) { const c = l === 'pseudo' ? self.ZKonst.semi(code) : code; try { P = down(c, l, true); } catch (e) { if (!(e instanceof VErr)) throw e; const L = lineOf(c, e.i), o = c.lastIndexOf('\n', e.i - 1) + 1; return { code, err: [{ l: L, c: e.i - o, c2: e.e - o, msg: e.message }], wn: [], step: s => s, edit: e => e, msg: s => s, lab: f => f, pos: e => e, F: new Map(), HID: new Set(), SV: new Map(), HL: new Set(), M: [] }; } if (P) P.src = code; }
  if (!P) return run0(code, lang); const r = run0(P.code, lang); if (!r) return r; const V = [...P.VM.values()], vw = l === 'pseudo' ? 'vektor' : 'vector', re = new RegExp(ID + '(' + V.map(esc).join('|') + ')' + IE, 'gu'), bk = s => (typeof s === 'string' ? s.replace(re, w => vw + '<' + P.XO.get(w) + '>') : s), vf = new RegExp('^(?:' + V.map(esc).join('|') + ')__');
  // koraci unutar ugrađene klase se ne prikazuju
  const own = new RegExp('^' + vw + '<(?:' + [...P.VM.keys()].map(esc).join('|') + ')>::', 'u'), st = (s, ln) => { if (s.l && !ln(s.l)) return null; if (s.v) s.v = s.v.filter(x => !own.test(bk(String(x[2] || '')))); if (s.r) { s.r = s.r.filter(x => ln(x[0]) && !own.test(bk(String(x[1])))); if (!s.r.length) delete s.r; } return s; };
  const j = self.ZPred.join(r, P, bk, st), H0 = j.HID;
  // poruke iz ugrađene klase pokazuju na prvi vector<Niz>; uz poruku o vektoru ne ponavljaju se izvedene
  { const h = e => P.map[r.pos(e).l] === 0 || P.map[e.l] === 0, L = P.src.split('\n'), fx = (A, B) => A.flatMap(e => { if (!h(e)) return []; const X = [...P.VM.keys()].find(x => new RegExp(ID + esc(x) + IE, 'u').test(e.msg)) || [...P.VM.keys()][0], q = new RegExp(ID + vw + '\\s*<\\s*' + esc(X) + '\\s*>', 'iu'), k = L.findIndex(y => q.test(mask(y))), m = q.exec(L[k] || ''); return m ? [{ ...e, l: k + 1, c: m.index, c2: m.index + m[0].length, msg: bk(e.msg) }] : []; }), uq = A => A.filter((x, i) => A.findIndex(y => y.l === x.l && y.msg === x.msg) === i), hm = new Set([...r.err, ...r.wn].filter(h).map(e => bk(e.msg))); const vis = A => A.filter(e => !(hm.has(e.msg) && e.l === 1 && e.c === 0)); const BL = new Set(P.bad.map(b => lineOf(P.src, b.i))), nb = P.bad.length; j.err = uq([...vis(j.err).filter((e, i) => !BL.has(e.l) || P.bad.some(b => b.msg === e.msg)), ...fx(r.err)]).sort((a, b) => a.l - b.l); void nb; j.wn = uq([...vis(j.wn), ...fx(r.wn)]).sort((a, b) => a.l - b.l); } return { ...j, vis: ps => { const M = new Map(), f = p => { const l = p.sLine; if (!l) return; let v = M.get(l); if (v === undefined) M.set(l, v = !!j.step({ l })); if (v) f.at = p; }; f.at = null; f.ps = ps; return f; }, HID: new Set([...H0, ...[...r.F.keys()].filter(k => vf.test(k))]), vec: new Set(V) };
};

/* ---------- prijevod: ugrađena klasa → vector<Niz> ---------- */
const PSN = { push_back: 'dodaj', pop_back: 'makniZadnji', clear: 'isprazni', resize: 'promijeniDuljinu', resizeX: 'promijeniDuljinu', reserve: 'rezerviraj', capacity: 'kapacitet', swap: 'zamijeni', insert: 'umetni', umetniN: 'umetni', erase: 'izbaci', eraseR: 'izbaciOdDo' }, CPN = { resizeX: 'resize', umetniN: 'insert', eraseR: 'erase' };
function up(code, l, XO) {
  l = L0(l); const PS = l === 'pseudo', alt = [...XO.keys()].map(esc).join('|');
  for (const V of XO.keys()) { const m = mask(code), x = new RegExp('(?:^|\\n)[ \\t]*(?:class|klasa)\\s+' + esc(V) + IE + '[^{;]*\\{', 'u').exec(m); if (x) { let z = endOf(m, x.index + x[0].length - 1) + 1; if (code[z] === ';') z++; while (code[z] === '\n') z++; code = code.slice(0, x.index).replace(/\s+$/, '') + '\n\n' + code.slice(z); } }
  const m = mask(code), Q = names(m, new Set(XO.keys()), l), E = [];
  for (const x of m.matchAll(new RegExp('(\\.|->)\\s*(' + NM + ')\\s*\\(', 'gu'))) {
    const a = recv(m, x.index), r = code.slice(a, x.index), vt = Q.ty(r, a); if (!vt) continue; const o = x.index + x[0].length - 1, z = endOf(m, o), n = x[2], ni = x.index + x[0].indexOf(n), A = args(m, o), X = XO.get(vt), at = q => { const t = code.slice(...q), rs = r.trim(); if (t === '0') return rs + x[1] + 'begin()'; if (t.startsWith(rs + x[1] + 'size()')) return rs + x[1] + 'end()' + t.slice((rs + x[1] + 'size()').length); return rs + x[1] + 'begin() + ' + (/[^\p{L}\p{N}_\s+\-*.]/u.test(t) ? '(' + t + ')' : t); };
    if (n === 'size') { if (PS) E.push([a, a, 'duljina('], [x.index, z + 1, ')']); }
    else if (n === 'dodajp') { const t = m.slice(o + 1).match(new RegExp('^\\s*(?:new|novi)\\s+' + esc(X) + '\\s*', 'u')); if (t && m[o + 1 + t[0].length] === '(') { const y = endOf(m, o + 1 + t[0].length); E.push([ni, o + 2 + t[0].length, (PS ? 'dodajNovi' : 'emplace_back') + '('], [y, y + 1, '']); } }
    else if (n === 'preuzmi') E.push([x.index, o + 1, ' = '], [z, z + 1, '']); else if (n === 'uzmi') E.push([x.index, z + 1, '']);
    else { const w = (PS ? PSN : CPN)[n]; if (w) E.push([ni, ni + n.length, w]); if (!PS && /^(insert|umetniN|erase|eraseR)$/.test(n)) for (const q of n[0] === 'e' ? A : A.slice(0, 1)) E.push([q[0], q[1], at(q)]); }
  }
  for (const x of m.matchAll(new RegExp(ID + '(?:' + alt + ')\\s+[^;\\n]*', 'gu'))) for (const y of x[0].matchAll(new RegExp('(' + NM + ')\\s*\\(\\s*0\\s*,\\s*0\\s*,\\s*', 'gu'))) { const a = x.index + y.index, o = a + y[0].indexOf('('); E.push([a + y[1].length, a + y[0].length, ' = {'], [endOf(m, o), endOf(m, o) + 1, '}']); }
  for (const x of m.matchAll(new RegExp(ID + '(' + alt + ')' + IE, 'gu'))) E.push([x.index, x.index + x[1].length, (PS ? 'vektor<' : 'vector<') + XO.get(x[1]) + '>']);
  code = cut(code, E).replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
  // prolaz kroz vektor po vrijednosti: brojač služi samo za v[i]
  { const HD = PS ? /(?<![\p{L}\p{N}_])za ([a-z]\w*) = 0 do duljina\(([\w.>\-]+)\) - 1 činiti(\s*\{)\n[ \t]*([\p{L}_][\p{L}\p{N}_]*) ([\p{L}_][\p{L}\p{N}_]*)(?:\((\w[^\n;]*)\)| = ([^\n;]*));/gu : /\bfor \(int ([a-z]\w*) = 0; \1 (?:< ([\w.>\-]+)\.size\(\)|<= ([\w.>\-]+)\.size\(\) - 1); \1\+\+\)(\s*\{)\n[ \t]*(\w+) (\w+)(?:\((\w[^\n;]*)\)| = ([^\n;]*));/g; for (;;) { const m = mask(code); let hit = false; for (const x of m.matchAll(HD)) { const g = PS ? { i: x[1], v: x[2], b: x[3], t: x[4], n: x[5], e: x[6] || x[7] } : { i: x[1], v: x[2] || x[3], b: x[4], t: x[5], n: x[6], e: x[7] || x[8] }; if (![...XO.values()].includes(g.t) || g.e !== g.v + '[' + g.i + ']') continue; const o = x.index + x[0].indexOf('{', x[0].search(/\)?\s*\{\n/)), z = endOf(m, o), a = x.index + x[0].length; if (new RegExp(ID + '(?:' + esc(g.i) + '|' + esc(g.v.split(/[.\->]/)[0]) + ')' + IE, 'u').test(m.slice(a, z))) continue; code = code.slice(0, x.index) + (PS ? 'za svaki ' + g.n + ' u ' + g.v + ' činiti' : 'for (' + g.t + ' ' + g.n + ' : ' + g.v + ')') + g.b + code.slice(a); hit = true; break; } if (!hit) break; } } if (!PS && !/#\s*include\s*<vector>/.test(code)) { const I = [...code.matchAll(/^#\s*include[^\n]*\n/gm)], k = I.length ? I[I.length - 1].index + I[I.length - 1][0].length : 0; code = code.slice(0, k) + '#include <vector>\n' + code.slice(k); } return code;
}
/* ---------- C ---------- */
const CN = { constructor: 'prazan', copy: 'kopiraj', create_copy: 'kopija', operator_assign: 'pridruzi', destructor: 'unisti', push_back: 'dodaj', dodajp: 'dodaj_novi', pop_back: 'makni', clear: 'isprazni', reserve: 'rezerviraj', resize: 'velicina', resizeX: 'velicina_od', insert: 'umetni', umetniN: 'umetni_novi', erase: 'izbaci', eraseR: 'izbaci_od_do', swap: 'zamijeni', preuzmi: 'preuzmi', uzmi: 'uzmi' };
const ctorN = (n, X) => { const k = (n.match(new RegExp('_' + esc(X) + '(?=_|$)', 'g')) || []).length; return /^constructor_int_int/.test(n) ? 'popis_' + k : /^constructor_int_/.test(n) ? 'novi_od' : /^constructor_int$/.test(n) ? 'novi' : 'prazan'; };
function helpers(X, op, U) {
  const T = '_vector_' + X, f = n => 'vector_' + n + '_' + X, O = new Map(), D = new Set(), mal = m => '(' + X + ' *)malloc(' + m + ' * sizeof(' + X + '))';
  const cp = (d, s) => op.cp(d, s), as = (d, s) => op.as(d, s), dt = d => op.dt(d), df = d => op.df(d);
  const loop = (v, a, b, L) => ['for (int ' + v + ' = ' + a + '; ' + v + ' < ' + b + '; ' + v + '++)', '{', ...L.map(x => '    ' + x), '}'], kill = (a, b) => (dt('') ? loop('i', a, b, [dt('v->a[i]')]) : []), In = L => L.map(x => '    ' + x);
  const F = (n, h, b, need) => O.set(n, { t: [h, '{', ...In(b), '}'].join('\n'), need: need || [] });
  F('unisti', `void ${f('unisti')}(${T} *v)`, [...kill('0', 'v->n'), 'free(v->a);', 'v->a = NULL;', 'v->n = v->kap = 0;']);
  F('prazan', `void ${f('prazan')}(${T} *v)`, ['v->a = NULL;', 'v->n = v->kap = 0;']);
  F('preseli', `/* seli objekte u novo polje b: kopije, pa uništavanje starih */\nvoid ${f('preseli')}(${T} *v, ${X} *b, int m)`, [...loop('i', '0', 'v->n', [cp('b[i]', '&v->a[i]')]), ...kill('0', 'v->n'), 'free(v->a);', 'v->a = b;', 'v->kap = m;']);
  F('dodaj', `void ${f('dodaj')}(${T} *v, const ${X} *x)`, ['if (v->n < v->kap)', '{', '    ' + cp('v->a[v->n]', 'x'), '}', 'else', '{', '    int m = v->n ? 2 * v->n : 1;', `    ${X} *b = ${mal('m')};`, '    ' + cp('b[v->n]', 'x'), `    ${f('preseli')}(v, b, m);`, '}', 'v->n++;'], ['preseli']);
  F('dodaj_novi', `void ${f('dodaj_novi')}(${T} *v, ${X} *x)`, ['if (v->n == v->kap)', '{', '    int m = v->n ? 2 * v->n : 1;', `    ${f('preseli')}(v, ${mal('m')}, m);`, '}', 'v->a[v->n] = *x;', 'v->n++;', 'free(x);'], ['preseli']);
  F('makni', `void ${f('makni')}(${T} *v)`, ['v->n--;', dt('v->a[v->n]')].filter(Boolean));
  F('isprazni', `void ${f('isprazni')}(${T} *v)`, [...kill('0', 'v->n'), 'v->n = 0;']);
  F('rezerviraj', `void ${f('rezerviraj')}(${T} *v, int m)`, ['if (m > v->kap)', '{', `    ${f('preseli')}(v, ${mal('m')}, m);`, '}'], ['preseli']);
  F('novi', `void ${f('novi')}(${T} *v, int m)`, [`v->a = ${mal('m')};`, 'v->n = v->kap = m;', ...loop('i', '0', 'm', [df('v->a[i]')])]);
  F('novi_od', `void ${f('novi_od')}(${T} *v, int m, const ${X} *x)`, [`v->a = ${mal('m')};`, 'v->n = v->kap = m;', ...loop('i', '0', 'm', [cp('v->a[i]', 'x')])]);
  for (const u of U) if (/^popis_/.test(u)) { const k = +u.slice(6); F(u, `void vector_popis_${k}_${X}(${T} *v, ${Array.from({ length: k }, (_, i) => `const ${X} *x${i + 1}`).join(', ')})`, [`v->a = ${mal(k)};`, 'v->n = v->kap = ' + k + ';', ...Array.from({ length: k }, (_, i) => cp(`v->a[${i}]`, 'x' + (i + 1)))]); }
  F('kopiraj', `void ${f('kopiraj')}(${T} *v, const ${T} *w)`, [`v->a = ${mal('w->n')};`, 'v->n = v->kap = w->n;', ...loop('i', '0', 'w->n', [cp('v->a[i]', '&w->a[i]')])]);
  F('kopija', `${T} ${f('kopija')}(const ${T} *w)`, [T + ' v;', f('kopiraj') + '(&v, w);', 'return v;'], ['kopiraj']);
  F('pridruzi', `void ${f('pridruzi')}(${T} *v, const ${T} *w)`, ['int i = 0;', 'if (v == w)', '{', '    return;', '}', 'if (w->n > v->kap)', '{', `    ${T} k;`, `    ${f('kopiraj')}(&k, w);`, `    ${f('unisti')}(v);`, '    *v = k;', '    return;', '}', 'for (; i < v->n && i < w->n; i++)', '{', '    ' + as('v->a[i]', '&w->a[i]'), '}', 'for (; i < w->n; i++)', '{', '    ' + cp('v->a[i]', '&w->a[i]'), '}', ...(dt('') ? ['for (; i < v->n; i++)', '{', '    ' + dt('v->a[i]'), '}'] : []), 'v->n = w->n;'], ['kopiraj', 'unisti']);
  const vel = (n, sg, cpx, tmp) => F(n, sg, ['if (m > v->kap)', '{', '    int k = m > 2 * v->n ? m : 2 * v->n;', `    ${X} *b = ${mal('k')};`, ...In(loop('i', 'v->n', 'm', [cpx('b[i]', 'x')])), `    ${f('preseli')}(v, b, k);`, '}', 'else', '{', ...(tmp ? [`    ${X} t;`, '    ' + cp('t', 'x')] : []), ...In(loop('i', 'v->n', 'm', [cpx('v->a[i]', '&t')])), ...(tmp && dt('') ? ['    ' + dt('t')] : []), '}', ...kill('m', 'v->n'), 'v->n = m;'], ['preseli']);
  vel('velicina', `void ${f('velicina')}(${T} *v, int m)`, d => df(d), false);
  { const a = `void ${f('velicina_od')}(${T} *v, int m, const ${X} *x)`; F('velicina_od', a, ['if (m <= v->n)', '{', ...In(kill('m', 'v->n')), '}', 'else if (m > v->kap)', '{', '    int k = m > 2 * v->n ? m : 2 * v->n;', `    ${X} *b = ${mal('k')};`, ...In(loop('i', 'v->n', 'm', [cp('b[i]', 'x')])), `    ${f('preseli')}(v, b, k);`, '}', 'else', '{', `    ${X} t;`, '    ' + cp('t', 'x'), ...In(loop('i', 'v->n', 'm', [cp('v->a[i]', '&t')])), ...(dt('') ? ['    ' + dt('t')] : []), '}', 'v->n = m;'], ['preseli']); }
  const um = (n, tmp) => F(n, `void ${f(n)}(${T} *v, int i, const ${X} *x)`, ['if (v->n == v->kap)', '{', '    int m = v->n ? 2 * v->n : 1;', `    ${X} *b = ${mal('m')};`, '    ' + cp('b[i]', 'x'), ...In(loop('j', '0', 'i', [cp('b[j]', '&v->a[j]')])), ...In(loop('j', 'i', 'v->n', [cp('b[j + 1]', '&v->a[j]')])), ...In(dt('') ? loop('j', '0', 'v->n', [dt('v->a[j]')]) : []), '    free(v->a);', '    v->a = b;', '    v->kap = m;', '}', 'else if (i == v->n)', '{', '    ' + cp('v->a[i]', 'x'), '}', 'else', '{', ...(tmp ? [`    ${X} t;`, '    ' + cp('t', 'x')] : []), '    ' + cp('v->a[v->n]', '&v->a[v->n - 1]'), '    for (int j = v->n - 1; j > i; j--)', '    {', '        ' + as('v->a[j]', '&v->a[j - 1]'), '    }', '    ' + as('v->a[i]', tmp ? '&t' : 'x'), ...(tmp && dt('') ? ['    ' + dt('t')] : []), '}', 'v->n++;']);
  um('umetni', true); um('umetni_novi', false);
  F('izbaci', `void ${f('izbaci')}(${T} *v, int i)`, [...loop('j', 'i + 1', 'v->n', [as('v->a[j - 1]', '&v->a[j]')]), 'v->n--;', dt('v->a[v->n]')].filter(Boolean));
  F('izbaci_od_do', `void ${f('izbaci_od_do')}(${T} *v, int i, int z)`, ['int d = z - i;', 'if (d == 0)', '{', '    return;', '}', ...loop('j', 'z', 'v->n', [as('v->a[j - d]', '&v->a[j]')]), ...(dt('') ? loop('j', 'v->n - d', 'v->n', [dt('v->a[j]')]) : []), 'v->n -= d;']);
  F('zamijeni', `void ${f('zamijeni')}(${T} *v, ${T} *w)`, [T + ' t = *v;', '*v = *w;', '*w = t;']);
  F('preuzmi', `void ${f('preuzmi')}(${T} *v, ${T} w)`, [f('unisti') + '(v);', '*v = w;'], ['unisti']);
  F('uzmi', `${T} ${f('uzmi')}(${T} *v)`, [T + ' w = *v;', f('prazan') + '(v);', 'return w;'], ['prazan']);
  const go = n => { if (D.has(n) || !O.has(n)) return; D.add(n); O.get(n).need.forEach(go); }; U.forEach(go);
  return [...['prazan', 'unisti', 'preseli'].filter(n => D.has(n)), ...['kopiraj', 'kopija'].filter(n => D.has(n)), ...[...O.keys()].filter(n => D.has(n) && !/^(prazan|unisti|preseli|kopiraj|kopija)$/.test(n))].map(n => O.get(n).t);
}
// funkcije u C-u: [naziv, od, do]
const cFns = m => { const R = []; for (const x of m.matchAll(/^(?:[A-Za-z_][\w \t]*?[\s*]+)(\w+)[ \t]*\([^;{}]*\)[ \t]*\{/gm)) R.push([x[1], x.index, endOf(m, x.index + x[0].length - 1) + 1]); for (const x of m.matchAll(/^(?:[A-Za-z_][\w \t]*?[\s*]+)(\w+)[ \t]*\([^;{}]*\)[ \t]*\n\{/gm)) R.push([x[1], x.index, endOf(m, x.index + x[0].length - 1) + 1]); return R; };
function toC(code, XO) {
  for (const [V, X] of XO) {
    const m0 = mask(code), F = cFns(m0).filter(f => f[0].startsWith('_' + V + '_')), pf = '_' + V + '_', pr = F.find(f => f[0] === pf + 'uzorak_'); if (!pr) throw new Error('vektor objekata klase ' + X + ' ne može se zapisati u C-u');
    const B = code.slice(pr[1], pr[2]).split('\n').map(x => x.trim()), L = B.filter(x => /[;]$/.test(x)), pick = re => L.find(x => re.test(x)) || '', cpl = pick(/^_\w+\(&p, _ref_x\)/) || (pick(/\bp = \*_ref_x;/) ? 'p = *_ref_x;' : ''), asl = L.filter(x => /^_\w+_operator_assign\w*\(&p/.test(x))[0] || L.filter(x => /^p = /.test(x))[0] || 'p = *_ref_x;', dfl = pick(/^_\w+\(&q(?:,|\))/), dtl = pick(/_destructor\(&p\)/);
    const sb = (t, v, d, s) => t.replace(new RegExp('\\b' + v + '\\b', 'g'), () => d).replace(/\*?_ref_x\b/g, w => (w[0] === '*' ? (s[0] === '&' ? s.slice(1) : '*' + s) : s)), op = { cp: (d, s) => sb(cpl, 'p', d, s), as: (d, s) => sb(asl, 'p', d, s), dt: d => (dtl ? sb(dtl, 'p', d, '') : ''), df: d => sb(dfl, 'q', d, '') };
    if (!cpl) op.cp = (d, s) => d + ' = ' + (s[0] === '&' ? s.slice(1) : '*' + s) + ';';
    // zaglavlje pomoćnih funkcija zamjenjuje se jednom oznakom
    { const Z = F.sort((a, b) => b[1] - a[1]), k0 = Z[Z.length - 1][1]; for (const [, a, z] of Z) { let e = z; while (code[e] === '\n') e++; code = code.slice(0, a) + (a === k0 ? '\u0004' : '') + code.slice(e); } }
    code = code.replace(new RegExp('typedef struct _' + esc(V) + '\\s*\\{[^{}]*\\}\\s*' + esc(V) + ';'), 'typedef struct\n{\n    ' + X + ' *a;\n    int n, kap;\n} ' + V + ';').replace(new RegExp('\\bstruct _' + esc(V) + '\\b', 'g'), V);
    // prazan vektor: v; _vector_Niz_constructor(&v); → v = {0};
    code = code.replace(new RegExp('([ \\t]*)' + esc(V) + ' ([^;\\n()]*);((?:\\s*' + pf + 'constructor\\(&\\w+\\);)+)', 'g'), (w, ind, d, k) => { const I = d.split(',').map(x => x.trim()), S = new Set([...k.matchAll(/&(\w+)\)/g)].map(x => x[1])); const out = ind + V + ' ' + I.map(x => (S.delete(x) ? x + ' = {0}' : x)).join(', ') + ';', rest = [...S]; return out + rest.map(x => '\n' + ind + pf + 'constructor(&' + x + ');').join(''); });
    code = code.replace(new RegExp('([ \\t]*)' + esc(V) + ' ([^;\\n]*);', 'g'), w => w);
    // v[i], v.size()
    for (let g = 0; g < 5000; g++) { const m = mask(code), x = [...m.matchAll(new RegExp('(\\*?)' + pf + '(operator_index_const|operator_index|size|capacity)\\(', 'g'))].pop(); if (!x) break; const o = x.index + x[0].length - 1, z = endOf(m, o), A = args(m, o), r = code.slice(...A[0]), b = r[0] === '&' ? r.slice(1) + '.' : (/^\w+$|^[\w>.\-]+$/.test(r) ? r : '(' + r + ')') + '->'; let t; if (/^op/.test(x[2])) { const i = b + 'a[' + code.slice(...A[1]) + ']', pre = m.slice(0, x.index), aft = m.slice(z + 1); if (x[1] && !/[\w)\]]\s*$/.test(pre)) t = i; else if (/^->/.test(aft)) { code = code.slice(0, x.index) + x[1] + i + '.' + code.slice(z + 3); continue; } else t = x[1] + '&' + i; if (/^\)(?:\.)/.test(aft) && /\($/.test(pre) && x[1]) { code = code.slice(0, x.index - 1) + i + code.slice(z + 2); continue; } } else t = x[1] + b + (x[2] === 'size' ? 'n' : 'kap'); code = code.slice(0, x.index) + t + code.slice(z + 1); }
    const U = new Set(); code = code.replace(new RegExp('\\b' + pf + '(\\w+)(?=\\()', 'g'), (w, n) => { const t = /^constructor_/.test(n) ? ctorN(n, X) : CN[n]; if (!t) throw new Error('ovaj zapis vektora objekata klase ' + X + ' zasad se ne prevodi u C'); U.add(t); return 'vector_' + t + '_' + X; }).replace(new RegExp('(\\bvector_popis_\\d+_' + X + '\\(&?[\\w.>\\-]+), 0, 0,', 'g'), '$1,');
    U.add('unisti'); const H = helpers(X, op, U); code = code.replace('\u0004', () => H.join('\n\n') + '\n\n').replace(new RegExp('(?<!\\w)' + esc(V) + '\\b', 'g'), '_vector_' + X);
  }
  if (!/#include <stdlib\.h>/.test(code)) code = code.replace(/(#include <stdio\.h>\n)/, '$1#include <stdlib.h>\n'); return code.replace(/\n{3,}/g, '\n\n');
}
const REV = Object.fromEntries(Object.entries(CN).map(([a, b]) => [b, a]));
function fromC(code) {
  const XO = new Map(), Xs = [...mask(code).matchAll(/\}\s*_vector_(\w+)\s*;/g)].map(x => x[1]).filter(X => new RegExp('\\bvector_unisti_' + X + '\\s*\\(').test(code)); if (!Xs.length) return null;
  for (const X of Xs) {
    const V = 'vector_' + X, pf = '_' + V + '_'; XO.set(V, X); const suf = '_' + X, F = cFns(mask(code)).filter(f => /^vector_/.test(f[0]) && f[0].endsWith(suf) && Object.hasOwn({ ...REV, preseli: 1, novi: 1, novi_od: 1 }, f[0].slice(7, -suf.length)) || new RegExp('^vector_popis_\\d+_' + X + '$').test(f[0])).sort((a, b) => b[1] - a[1]); if (!F.length) continue;
    const k0 = F[F.length - 1][1], used = new Set(F.map(f => f[0].slice(7, -suf.length))); for (const [, a, z] of F) { let e = z, b = a; const cm = code.slice(0, a).match(/\/\* seli objekte[^\n]*\*\/\n$/); if (cm) b -= cm[0].length; while (code[e] === '\n') e++; code = code.slice(0, b) + (a === k0 ? '\u0004' : '') + code.slice(e); } if (!code.includes('\u0004')) continue;
    code = code.replace(new RegExp('typedef\\s+struct\\s*\\{[^{}]*\\}\\s*_vector_' + X + '\\s*;'), 'typedef struct \u0005' + V + '\n{\n    struct _' + X + ' **a;\n    int n;\n    int kap;\n} ' + V + ';').replace(new RegExp('\\b_vector_' + X + '\\b', 'g'), V).replace('\u0005', '_');
    code = code.replace(new RegExp('([ \\t]*)(\\b' + V + ' )([^;\\n]*);', 'g'), (w, ind, t, d) => { const S = []; const D = d.replace(/(\w+)\s*=\s*\{\s*0\s*\}/g, (q, n) => { S.push(n); return n; }); return S.length ? ind + t + D + ';' + S.map(n => '\n' + ind + pf + 'constructor(&' + n + ');').join('') : w; });
    const many = [...used].some(u => /^(novi|novi_od|popis_\d+)$/.test(u)), cn = u => (u === 'novi' ? 'constructor_int' : u === 'novi_od' ? 'constructor_int_' + X : /^popis_/.test(u) ? 'constructor_int_int' + ('_' + X).repeat(+u.slice(6)) : null);
    code = code.replace(new RegExp('\\bvector_(\\w+)_' + X + '(?=\\s*\\()', 'g'), (w, u) => { const n = cn(u) || (Object.hasOwn(REV, u) ? REV[u] : null); return n ? pf + n : w; }).replace(new RegExp('(\\b' + pf + 'constructor_int_int(?:_' + X + ')+\\(&?[\\w.>\\-]+),', 'g'), '$1, 0, 0,');
    // v.a[i], v.n
    for (let g = 0; g < 5000; g++) { const m = mask(code), Q = names(m, new Set([V]), 'c'), L = [...m.matchAll(/(\.|->)(a(?=\[)|n\b|kap\b)/g)].filter(x => { const a = recv(m, x.index); return Q.ty(code.slice(a, x.index), a) === V; }); if (!L.length) break; const x = L[0], a = recv(m, x.index), r = code.slice(a, x.index), p = x[1] === '.' ? '&' + r : r; if (x[2] !== 'a') { code = code.slice(0, a) + pf + (x[2] === 'n' ? 'size(' : 'capacity(') + p + ')' + code.slice(x.index + x[0].length); continue; } const o = x.index + x[0].length, z = endOf(m, o), amp = m[a - 1] === '&' && !/[\w)\]]\s*$/.test(m.slice(0, a - 1)), dot = m[z + 1] === '.'; const c = pf + 'operator_index(' + p + ', ' + code.slice(o + 1, z) + ')'; code = amp && !dot ? code.slice(0, a - 1) + c + code.slice(z + 1) : dot ? code.slice(0, a) + c + '->' + code.slice(z + 2) : code.slice(0, a) + '*' + c + code.slice(z + 1); }
    const S = (h, b) => h + '\n{\n' + (b ? '    ' + b.replace(/\n/g, '\n    ') + '\n' : '') + '}\n\n', T = V + ' *_this', all = [S(`void ${pf}constructor(${T})`)];
    if (many) for (const u of used) if (cn(u)) all.push(S(`void ${pf}${cn(u)}(${T}, ${u === 'novi' ? 'int m' : u === 'novi_od' ? `int m, const ${X} *_ref_x` : 'int p, int q, ' + Array.from({ length: +u.slice(6) }, (_, i) => `const ${X} *_ref_x${i + 1}`).join(', ')})`));
    all.push(S(`void ${pf}copy(${T}, const ${V} *_ref_o)`), S(`void ${pf}destructor(${T})`), S(`${V} *${pf}operator_assign(${T}, const ${V} *_ref_o)`, 'return _this;'), S(`${X} *${pf}operator_index(${T}, int i)`, 'return _this->a[0];'), S(`int ${pf}size(const ${T})`, 'return _this->n;'));
    if (/_capacity\(/.test(code)) all.push(S(`int ${pf}capacity(const ${T})`, 'return _this->kap;')); const SG = { dodaj: `const ${X} *_ref_x`, dodaj_novi: `${X} *q`, makni: '', isprazni: '', rezerviraj: 'int m', velicina: 'int m', velicina_od: `int m, const ${X} *_ref_x`, umetni: `int i, const ${X} *_ref_x`, umetni_novi: `int i, const ${X} *_ref_x`, izbaci: 'int i', izbaci_od_do: 'int i, int z', zamijeni: `${V} *_ref_o`, preuzmi: `${V} o` };
    for (const u of used) if (Object.hasOwn(SG, u)) all.push(S(`void ${pf}${REV[u]}(${T}${SG[u] ? ', ' + SG[u] : ''})`)); if (used.has('uzmi')) all.push(S(`${V} ${pf}uzmi(${T})`, `${V} r;\n${pf}constructor(&r);\nreturn r;`)); if (used.has('kopija')) all.push(S(`${V} ${pf}create_copy(const ${V} *_ref_o)`, `${V} _t;\n${pf}copy(&_t, _ref_o);\nreturn _t;`));
    code = code.replace('\u0004', () => all.join(''));
  }
  return XO.size ? { code, XO } : null;
}
const MEM = new Map(), nrm = s => String(s).replace(/\s+$/, '');
if (self.ZTranslate) { const tr = self.ZTranslate.translate, f0 = KL.forget; KL.forget = () => { f0(); MEM.clear(); };
  self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
    const a = L0(F), b = L0(G); if (a === b || !has(code, a) || self.ZJez && /^(java|cs|js|py)$/.test(b)) return tr(code, F, G, ...r); const key = b + '\u0001' + a + '\u0001' + nrm(code), old = MEM.get(key); if (old !== undefined) return old; let out;
    const me = self.ZTranslate.translate; void me; const one = (c, x, y) => {
      if (x === 'c') { const q = fromC(c); if (!q) return null; return up(tr(q.code, 'c', y, ...r), y, q.XO); }
      const c1 = x === 'pseudo' ? self.ZKonst.semi(String(c)) : c; let P; try { P = down(c1, x, false); } catch (e) { if (e instanceof VErr) throw new Error('redak ' + lineOf(c1, e.i) + ': ' + e.message.replace(/\.$/, '')); throw e; } if (!P) return null; if (P.bad.length) throw new Error('redak ' + lineOf(c1, P.bad[0].i) + ': ' + P.bad[0].msg.replace(/\.$/, ''));
      let o; try { o = tr(P.code, x, y, ...r); } catch (e) { const vw = x === 'pseudo' ? 'vektor' : 'vector'; throw Object.assign(new Error(String(e.message).replace(/(?<=\b[Rr]edak )\d+/g, n => P.map[+n] || P.first).replace(new RegExp(ID + '(' + [...P.XO.keys()].map(esc).join('|') + ')' + IE, 'gu'), w => vw + '<' + P.XO.get(w) + '>')), { lst: e.lst, dyn: e.dyn }); }
      return y === 'c' ? toC(o, P.XO) : /^(cpp|pseudo)$/.test(y) ? up(o, y, P.XO) : o;
    };
    if (a === 'pseudo' && b === 'c') { const c = one(code, a, 'cpp'); out = c === null ? null : one(c, 'cpp', 'c'); } else out = one(code, a, b);
    if (out === null) return tr(code, F, G, ...r); if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(out), code); return out;
  }, tr); }
self.ZVek = { up, toC, fromC, has, down, need, names, mask, args, endOf, startOf, recv, cut, last };
})();
