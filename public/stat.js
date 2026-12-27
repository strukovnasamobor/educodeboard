// EduCodeBoard: statičke varijable unutar funkcije (C, C++ static; pseudokod statički).
// Za izvođenje i prijevod varijabla se premješta ispred funkcije (globalna), a u C-u, C++-u i pseudokodu vraća se u funkciju.
(function () {
'use strict';
const L0 = l => (l === 'ps' ? 'pseudo' : l), K = () => self.ZKonst;
const HAS = { c: /\bstatic\b/, cpp: /\bstatic\b/, pseudo: /(?<![\p{L}\p{N}_])stati[čc]k[iao](?![\p{L}\p{N}_])/iu };
const WORD = /^(?:static|stati[čc]k[iao])$/i, MODS = /^(?:static|stati[čc]k[iao]|const|konstanta|inline|register|volatile)$/i;
const cut = (code, E) => { E.sort((a, b) => b[0] - a[0] || b[1] - a[1]); for (const [a, b, s] of E) code = code.slice(0, a) + s + code.slice(b); return code; };
const lineOf = (code, i) => code.slice(0, i).split('\n').length;
const fkey = f => (f || 'main').replace(/^Main$/, 'main').replace(/^(?:_(?:string|float|decimal|long|short|byte|unsigned)_)+(?=.)/, '').replace(/^_(?=template_)/, '');

const TPL = /\btemplate\s*<(?:[^<>]|<[^<>]*>)*>/g, noTpl = c => c.replace(TPL, m => m.replace(/[^\n]/g, ' '));
// predložak funkcije sa statičkom varijablom: svaki primjerak (f<int>, f<double>) ima svoju, pa se predlošci najprije razviju
function tplStat(code) {
  if (!/\btemplate\b/.test(code) || !/\bstatic\b/.test(code) || typeof self.cppTpl !== 'function') return null;
  const F = find(code, 'cpp'); if (!F) return null;
  const T = new Set([...noTplHeads(code)]); return F.L.some(l => T.has(l.fn)) ? new Set(F.L.filter(l => T.has(l.fn)).map(l => l.fn)) : null;
}
const noTplHeads = code => [...code.matchAll(TPL)].map(m => (/^[^{};()]*?([A-Za-z_]\w*)\s*\(/.exec(code.slice(m.index + m[0].length)) || [])[1]).filter(Boolean);
const lmap = (code, map) => { const n = code.split('\n').length, r = [0]; for (let k = 1; k <= n; k++) r.push(map && map[k] || k); return r; };

/* ---------- statičke deklaracije u funkcijama ---------- */
function find(code, lang) {
  lang = L0(lang); if (!HAS[lang] || !HAS[lang].test(code)) return null;
  const TP = []; const src = lang === 'cpp' && /\btemplate\b/.test(code) ? code.replace(TPL, (m, i) => { TP.push([i, i + m.length]); return m.replace(/[^\n]/g, ' '); }) : code;
  const R = K().scan(src, lang, true), T = R.T, G = new Map(), at = new Map(T.map((t, k) => [t.i, k]));
  for (const d of R.D) if (d.stat && d.fn && !d.prm && !d.cls) { const g = G.get(d.sid) || []; g.push(d); G.set(d.sid, g); }
  if (!G.size) return null;
  const own = new Map(); for (const d of R.D) for (const u of d.uses) own.set(u, d);
  // mjesto ispred funkcije: iza zadnje naredbe ili } na najvišoj razini
  const tops = []; { let b = 0, p = 0; for (const t of T) { if (lang === 'pseudo' && /^po[čc]etak$/i.test(t.s)) break; if (t.s === '{') b++; else if (t.s === '}') { if (!--b) tops.push(t.e); } else if (t.s === '(') p++; else if (t.s === ')') p--; else if (t.s === ';' && !b && !p) tops.push(t.e); } }
  const L = [];
  for (const g of G.values()) {
    let k = at.get(g[0].ts), a = k; while (a > 0 && MODS.test(T[a - 1].s)) a--;
    const ends = g.map(d => { let j = d.tok + 1, n = 0; for (; j < T.length; j++) { const s = T[j].s; if ('([{'.includes(s)) n++; else if (')]}'.includes(s)) { if (!n) break; n--; } else if (!n && (s === ',' || s === ';')) break; } return j; });
    const z = T[ends[ends.length - 1]], e = z && z.s === ';' ? z.e : T[ends[ends.length - 1] - 1].e;
    // funkcija: { na najvišoj razini ispred deklaracije
    let pos = 0; { let b = 0, open = 0; for (let j = 0; j < a; j++) { if (T[j].s === '{') { if (!b++) open = T[j].i; } else if (T[j].s === '}') b--; } if (lang === 'pseudo' && !b) open = Infinity; for (const p of tops) if (p <= open) pos = p; }
    const V = g.map((d, i) => {
      let j = d.tok + 1, n = 0, eq = -1; for (; j < ends[i]; j++) { const s = T[j].s; if (!n && s === '=') { eq = j; break; } if (!n && (s === '{' || s === '(')) { eq = j; break; } if (s === '[') n++; else if (s === ']') n--; }
      let dyn = false; for (let q = d.tok + 1; q < ends[i]; q++) if (T[q].k === 'id') { const o = own.get(T[q].i); if (o && o.fn && !o.c && !(o.stat && T[q - 1].s === '&') || T[q + 1] && T[q + 1].s === '(' && T[q].s !== 'sizeof') dyn = true; }
      return { d, name: d.name, a: d.ds, eq: eq < 0 ? -1 : T[eq].i, sg: eq < 0 ? '' : T[eq].s, e: T[ends[i] - 1].e, dyn };
    });
    L.push({ a: T[a].i, e, pos, ty: (g[0].c ? lang === 'pseudo' ? 'konstanta ' : 'const ' : '') + code.slice(g[0].ts, g[0].te), fn: g[0].fn, V, line: lineOf(code, T[a].i) });
  }
  return { R, L, TP };
}
const PRIM = /^(?:(?:const|konstanta)\s+)?(?:(?:unsigned|signed|long|short|mali|veliki|pozitivni)\s+)*(?:int|long|short|unsigned|float|double|char|bool|cijeli|znak|realni|decimalni|logi[čc]ki)$/i;

/* ---------- premještanje ispred funkcije ---------- */
// nameOf(v): novo ime; run: za izvođenje (retci ostaju, deklaracija postaje prazna naredba)
function lower(code, lang, F, nameOf, run) {
  const PS = L0(lang) === 'pseudo', E = [], ins = new Map(), M = [];
  const ren = []; for (const l of F.L) for (const v of l.V) { v.to = nameOf(v, l); M.push({ to: v.to, n: v.name, f: l.fn === 'main' ? '' : l.fn, line: l.line, l }); for (const u of v.d.uses) ren.push([u, u + v.name.length, v.to]); }
  const seg = (a, b) => cut(code.slice(a, b), ren.filter(x => x[0] >= a && x[1] <= b).map(x => [x[0] - a, x[1] - a, x[2]]));
  let gn = 0;
  for (const l of F.L) {
    const out = []; let body = '';
    for (const v of l.V) {
      const arr = /\[/.test(code.slice(v.d.i, v.eq < 0 ? v.e : v.eq)), prim = PRIM.test(l.ty) && !v.d.ptr;
      const zero = PS ? (/logi[čc]ki/i.test(l.ty) ? 'laž' : /znak$/i.test(l.ty) ? '' : /decimalni|realni/i.test(l.ty) ? '0.0' : '0') : run ? '0' : /\bbool\b/.test(l.ty) ? 'false' : /char$/.test(l.ty) ? "'\\0'" : /double|float/.test(l.ty) ? '0.0' : '0';
      let t;
      if (v.dyn && !arr && v.sg !== '{') {
        // početna vrijednost koja nije konstanta: računa se pri prvom prolasku
        const val = seg(v.eq + 1, v.e).trim(), str = /^(?:std\s*::\s*)?string$|^znakovi$/i.test(l.ty), ty = l.ty.replace(/^(?:const|konstanta)\s+/, '');
        if (!run) {
          const g = v.to + '_init', ind = (code.slice(code.lastIndexOf('\n', l.a - 1) + 1, l.a).match(/^\s*/) || [''])[0], nl = '\n' + ind;
          out.push((PS ? 'cijeli ' : 'int ') + g + ' = 0;', ty + ' ' + seg(v.a, v.eq).trim() + (str ? ' = ""' : prim ? ' = ' + zero : '') + ';');
          body += (body ? nl : '') + (PS ? 'ako je ' + g + ' == 0 onda' : 'if (' + g + ' == 0)') + nl + '{' + nl + '    ' + g + ' = 1;' + nl + '    ' + v.to + ' = ' + val + ';' + nl + '}'; continue;
        }
        const g = (PS ? 'Qzbg' : '__zbg') + (++gn); M.push({ to: g, hide: true });
        t = ty + ' ' + seg(v.a, v.eq).trim(); out.push(PS ? 'cijeli ' + g + ' = 0;' : 'int ' + g + ' = 0;');
        body += PS ? (body ? '\n\u0002' : '') + 'ako je ' + g + ' == 0 onda\n\u0002{\n\u0002' + g + ' = 1;\n\u0002' + v.to + ' = ' + val + ';\n\u0002}' : 'if (!' + g + ') { ' + g + ' = 1; ' + v.to + ' = ' + val + '; } ';
      } else {
        t = l.ty + ' ' + seg(v.a, v.e).trim();
        if (v.eq < 0 && !PS && prim) t += arr ? ' = {0}' : ' = ' + zero; else if (v.eq < 0 && !run && !arr && /^(?:std\s*::\s*)?string$|^znakovi$/i.test(l.ty) && !v.d.ptr) t += ' = ""'; else if (v.eq < 0 && PS && prim && !arr && zero) t += ' = ' + zero;
      }
      out.push(t + ';');
    }
    const p = ins.get(l.pos) || []; p.push(...out); ins.set(l.pos, p);
    if (run) { const w = body.trim() || (PS ? 'Qzbs = 0;' : '0;'); const o = code.slice(l.a, l.e); E.push([l.a, l.e, o.includes('\n') ? w + o.replace(/[^\n]/g, '') : w.padEnd(l.e - l.a)]); }
    else if (body) E.push([l.a, l.e, body.replace(/\n/g, '\n\u0002')]);
    else { let a = l.a, e = l.e; const ls = code.lastIndexOf('\n', a - 1) + 1, nl = code.indexOf('\n', e); if (!code.slice(ls, a).trim() && !(nl < 0 ? '' : code.slice(e, nl)).trim()) { a = ls; e = nl < 0 ? code.length : nl + 1; E.push([a, e, code.slice(a, e).replace(/[^\n]+/g, '\u0004')]); } else E.push([a, e, '']); }
  }
  let z0 = PS;
  for (const [p, t] of ins) {
    const h = F.R.T.find(x => x.i >= p); let H = h ? h.i : 0; for (const [a, b] of F.TP) if (b <= H && !code.slice(b, H).trim()) H = a;
    if (!run) { E.push([H, H, t.flatMap(x => x.split('\n')).map(x => '\u0003' + x + '\n').join('') + '\u0003\n']); continue; }
    if (z0) { t.unshift('cijeli Qzbs = 0;'); z0 = false; }
    if (PS) { E.push([H, H, t.map(x => '\u0003' + x + '\n').join('')]); continue; }
    // iza prethodne naredbe; na početku programa u prazan redak ili ispred funkcije
    const q = p || (/\n[ \t]*\n[ \t]*$/.test(code.slice(0, H)) ? code.slice(0, H).search(/\n[ \t]*$/) : -1);
    if (q >= 0 && !(p && /^[ \t]*\/\//.test(code.slice(p)))) E.push([q, q, ' ' + t.join(' ')]); else E.push([H, H, t.join(' ') + ' ']);
  }
  const done = F.L.map(l => [l.a, l.e]);
  for (const x of ren) if (!done.some(([a, e]) => x[0] >= a && x[1] <= e)) E.push(x);
  if (run && PS) M.push({ to: 'Qzbs', hide: true });
  let out = cut(code, E), map = null;
  // dodani retci (\u0003 ispred funkcije, \u0002 nastavak naredbe) i uklonjeni (\u0004): retci vode na izvorni kod
  if (!run || PS) { map = [0]; let k = 0; out = out.split('\n').flatMap(t => { const p = (t.match(/^[ \t]*([\u0002\u0003\u0004])/) || [])[1]; if (p !== '\u0002' && p !== '\u0003') k++; if (p === '\u0004') return []; map.push(p === '\u0003' ? (run ? 0 : Math.max(1, F.L[0].line)) : k); return [t.replace(/[\u0002-\u0004]/g, '')]; }).join('\n'); }
  return { code: out, M, map };
}

/* ---------- izvođenje ---------- */
function prep(code, lang) {
  lang = L0(lang); let TM = null, binds = null; const labels = {}; if (lang === 'pseudo' && HAS.pseudo.test(code)) code = K().semi(code);
  if (lang === 'cpp') { let N = null; try { N = tplStat(code); } catch (e) { } if (N) {
    let X = self.cppTpl(code); const has = n => X.binds && Object.keys(X.binds).some(k => k.replace(/__zb\d+$/, '') === n);
    if (![...N].every(has) && self.zbForRun) try { X = self.zbForRun(code); } catch (e) { }
    code = X.code; binds = X.binds || null; TM = lmap(code, X.map);
    if (binds) for (const n of N) { const I = Object.keys(binds).filter(k => k.replace(/__zb\d+$/, '') === n); if (I.length > 1) for (const k of I) labels[k] = n + '<' + Object.values(binds[k]).join(', ') + '>'; }
  } }
  const lab = f => labels[f] || f.replace(/__zb\d+$/, '');
  let F; try { F = find(code, lang); } catch (e) { return null; } if (!F) return null;
  // varijable pomoćnih funkcija iz prijevoda ne prikazuju se kao statičke
  if (lang === 'c') F.L = F.L.filter(l => !(/^_(?!template_)/.test(l.fn) && /^(?:t|s|k|zb_\w*)$/.test(l.V[0].name)) && !/^zb_/.test(l.V[0].name)); if (!F.L.length) return null;
  const used = new Set(F.R.T.filter(t => t.k === 'id').map(t => t.s)), A = 'QXZJWYVKGHRTUBDEFLMNPSCOIA_qxjwyvkghrtbdefmpl', A2 = A + '0123456789';
  // ime jednake duljine, da stupci u koracima ostanu isti
  const nameOf = v => { const n = v.name.length; const ok = s => !used.has(s) && !/^__/.test(s) && (used.add(s), true); if (n === 1) for (const c of A) if (ok(c)) return c; for (let i = 0; i < 1e4; i++) { let s = 'Q', k = i; while (s.length < Math.max(2, n)) { s += A2[k % A2.length]; k = Math.floor(k / A2.length); } if (ok(s)) return s; } return '_static_' + v.name; };
  const r = lower(code, lang, F, nameOf, true), by = new Map(r.M.map(m => [m.to, m])), src = code.split('\n');
  const sole = new Set(F.L.map(l => l.line)); for (const l of [...sole]) { let t = src[l - 1]; const st = code.split('\n').slice(0, l - 1).join('\n').length + (l > 1 ? 1 : 0); for (const x of F.L.filter(x => x.line === l).reverse()) t = t.slice(0, x.a - st) + t.slice(Math.max(x.a - st, x.e - st)); if (t.replace(/\/\/.*$/, '').trim()) sole.delete(l); }
  const reA = new RegExp('(?<![\\p{L}\\p{N}_])(?:' + r.M.filter(m => !m.hide).map(m => m.to).join('|') + ')(?![\\p{L}\\p{N}_])', 'gu');
  const msg = s => (typeof s === 'string' ? (r.map || TM ? s.replace(/^(\d+)(?=:\d)|(?<=\b[Rr]edak )\d+/g, n => { n = r.map && r.map[n] || n; return TM && TM[n] || n; }) : s).replace(reA, w => by.get(w).n) : s), born = new Map(), seen = new Set(), LN = new Set(F.L.map(l => l.line));
  // korak: redak deklaracije samo prvi put, varijabla pod svojim imenom i funkcijom, od nastanka do kraja programa
  const step = s => {
    if (r.map) { if (s.l) { const n = r.map[s.l]; if (!n) return null; if (n !== s.l) s.l = n; } if (s.r) s.r = s.r.map(x => [r.map[x[0]] || x[0], ...x.slice(1)]); }
    const L = s.l, sk = sole.has(L); if (sk && seen.has(L) && !s.r) return null;
    const nw = LN.has(L) && !seen.has(L), now = m => seen.has(m.line);
    if (sk) { delete s.p; }
    const v = [], add = [];
    for (const x of s.v || []) {
      const st = x[0][0] === '*' ? '*' : '', m = !x[2] && by.get(x[0].slice(st.length));
      const y = [...x]; if (typeof y[1] === 'string' && y[3]) y[1] = y[1].replace(/ &([\p{L}_][\p{L}\p{N}_]*)/gu, (w, n) => (by.has(n) && !by.get(n).hide ? ' &' + by.get(n).n : w));
      if (by.has(x[0].slice(st.length)) && by.get(x[0].slice(st.length)).hide) continue; if (!m) { v.push(y); continue; } if (!now(m)) continue;
      y[0] = st + m.n; y[2] = lab(m.f); if (binds && binds[m.f]) y[4] = binds[m.f]; add.push(y);
    }
    for (const y of add) { let k = -1; v.forEach((x, i) => { if ((x[2] || '') === y[2]) k = i; }); if (k < 0) v.push(y); else v.splice(k + 1, 0, y); }
    s.v = v; if (nw) seen.add(L); if (TM) { s.l = TM[s.l] || s.l; if (s.r) s.r = s.r.map(x => [TM[x[0]] || x[0], ...x.slice(1)]); } return s;
  };
  // promjena vrijednosti iz tablice
  const edit = e => { const st = e.n[0] === '*' ? '*' : '', m = r.M.find(x => !x.hide && x.n === e.n.slice(st.length) && lab(x.f) === String(e.f || '').replace(/ #\d+$/, '')); return m ? { ...e, n: st + m.to, f: '' } : e; };
  return { code: r.code, step, edit, msg, binds, lab };
}

/* ---------- prijevod ---------- */
const MEM = new Map(), BACK = new Map(), put = (m, k, v) => { if (m.size > 200) m.clear(); m.set(k, v); };
// static int n_init = 0; … if (n_init == 0) { n_init = 1; n = izraz; }  →  static int n = izraz;  (unutar jedne funkcije)
function merge(out) {
  const G = /^[ \t]*(?:static|statički)[ \t]+(?:int|cijeli|bool|logički|T)[ \t]+(([\p{L}_][\p{L}\p{N}_]*)_init) = (?:0|false|laž);\n/mu;
  for (let p = 0; ;) {
    const m = G.exec(out.slice(p)); if (!m) return out; const a = p + m.index, z = out.indexOf('\n}', a), e = z < 0 ? out.length : z + 1, n = m[2], g = m[1]; let s = out.slice(a, e);
    const D = new RegExp('^[ \\t]*((?:static|statički)[ \\t]+[^;=\\n]*?\\*?(?<![\\p{L}\\p{N}_])' + n + ')(?: = [^;\\n]*)?;\\n', 'mu'), I = new RegExp('(?:if \\(|ako je )' + g + ' == (?:0|false)(?:\\)| onda)\\s*\\{\\s*' + g + ' = (?:1|true|istina);\\s*' + n + ' = ([^\\n]*);\\s*\\}', 'u'), d = D.exec(s), k = I.exec(s);
    if (d && k) { s = s.replace(I, () => '\u0005').replace(m[0], '').replace(D, '').replace('\u0005', () => d[1] + ' = ' + k[1] + ';'); out = out.slice(0, a) + s + out.slice(e); p = a; } else p = a + m[0].length;
  }
}
const wrapped = (c, f, t) => self.ZTranslate.translate(c, f, t);
// statička varijabla prolazi kroz prijevod kao lokalna (zbsl_ime) i zatim opet dobiva static
function toCpp(tr, code, F, old, loose) {
  const X = find(code, F); if (!X || !X.L.some(l => /^_template_/.test(l.fn))) return null;
  const E = [], PS = F === 'pseudo';
  for (const l of X.L) {
    const ind = (code.slice(code.lastIndexOf('\n', l.a - 1) + 1, l.a).match(/^\s*/) || [''])[0], ty = l.ty, t = [];
    for (const v of l.V) { const prim = PRIM.test(ty) && !v.d.ptr && !/\[/.test(code.slice(v.d.i, v.eq < 0 ? v.e : v.eq)); t.push(ty + ' ' + code.slice(v.a, v.e).replace(new RegExp('(?<![\\p{L}\\p{N}_])' + v.name + '(?![\\p{L}\\p{N}_])', 'gu'), 'zbsl_' + v.name) + (v.eq < 0 && prim ? ' = ' + (/logi|bool/.test(ty) ? (PS ? 'laž' : 'false') : /char|znak/.test(ty) ? "' '" : '0') : '') + ';'); for (const u of v.d.uses) if (u < l.a || u >= l.e) E.push([u, u + v.name.length, 'zbsl_' + v.name]); }
    E.push([l.a, l.e, t.join('\n' + ind)]);
  }
  let out = tr(cut(code, E), F, 'cpp', old); if (typeof out !== 'string') return out;
  // ista vrsta u svim primjercima (static int n u f<int> i f<double>) nije T
  const TY = new Map(), CT = { cijeli: 'int', decimalni: 'double', realni: 'float', znakovi: 'string', znak: 'char', 'logički': 'bool' };
  for (const l of X.L) { const f = /^_template_(?:int|double|float|string|char|bool|long(?:_long)?)_(\w+)$/.exec(l.fn); if (f) for (const v of l.V) { const k = f[1] + ' ' + v.name, o = TY.get(k) || { t: new Set(), f: new Set() }; o.t.add(l.ty.replace(/^(?:const|konstanta)\s+/, '').trim()); o.f.add(l.fn); TY.set(k, o); } }
  const FX = new Set();
  for (const [k, o] of TY) if (o.f.size > 1 && o.t.size > 1) { const n = k.split(' ')[1]; out = out.replace(new RegExp('(\\bT zbsl_' + n + ') = "";', 'g'), '$1;'); }
  for (const [k, o] of TY) if (o.f.size > 1 && o.t.size === 1) { const [f, n] = k.split(' '), t = [...o.t][0];
    // JavaScript i Python ne pamte tip: varijabla koja prima vrijednost parametra tipa T ostaje T
    if (loose && [...code.matchAll(new RegExp('funkcija _template_\\w+?_' + f + '\\(([^)]*)\\)[\\s\\S]*?\\n\\}', 'g'))].some(m => { const P = m[1].split(',').map(x => (x.trim().match(/[\p{L}_][\p{L}\p{N}_]*$/u) || [''])[0]).filter(Boolean); return [...m[0].matchAll(new RegExp('\\n\\s*' + n + ' = ([^\\n]*)', 'g'))].some(q => P.some(p => new RegExp('(?<![\\p{L}\\p{N}_])' + p + '(?![\\p{L}\\p{N}_])', 'u').test(q[1]))); })) continue;
    if (!FX.has(f)) { FX.add(f); const RT = new RegExp('(^|\\n)T (' + f + '\\([^\\n]*\\)\\n\\{[\\s\\S]*?\\breturn zbsl_' + n + ';)'); out = out.replace(RT, (w, a, b) => (/\n\}/.test(b) ? w : a + (CT[t] || t) + ' ' + b)); }
    out = out.replace(new RegExp('((?:^|\\n)[^\\n;{}]*\\b' + f + '\\s*\\([^;{}]*\\)\\s*\\{[\\s\\S]*?)\\bT( \\*?zbsl_' + n + '\\b)'), (w, a, b) => (/\n\}/.test(a.slice(1)) ? w : a + (CT[t] || t) + b)); }
  return merge(out.replace(/^([ \t]*)((?:const )?(?!return\b|cout\b|cin\b|delete\b)[A-Za-z_][\w:]*(?:<[^;=]*>)?(?: (?:int|long|double|char))?[ *&]+)(zbsl_[^;]*;)/gm, '$1static $2$3').replace(/zbsl_/g, ''));
}
const wrap = tr => (code, from, to, old) => {
  const F = L0(from), O = L0(to), key = F + '\n' + String(code).trim(); let src = MEM.get(key), low = null, map = null;
  // povratak u C++: predložak se ponovno sastavlja iz _template_int_f, _template_double_f …
  if (O === 'cpp' && F !== 'cpp' && BACK.get(O + '\n' + String(code).trim()) === undefined) {
    if (/^(js|java|cs|py)$/.test(F) && /static_template_/.test(code)) { const p = wrapped(code, F, 'pseudo'); return toCpp(tr, p, 'pseudo', old, /^(js|py)$/.test(F)); }
    if (HAS[F] && /_template_/.test(code)) { const r = toCpp(tr, String(code), F, old); if (r !== null) return r; }
  }
  if (src === undefined) {
    src = code; let TM = null;
    if (F === 'cpp') { const N = tplStat(String(code)); if (N) {
      const Y = self.cppTpl(String(code), 'suffix'), I = Object.keys(Y.binds || {}); for (const n of N) if (new RegExp('\\b' + n + '\\s*[<(]').test(noTpl(Y.code)) && !I.some(k => k.endsWith('_' + n))) throw new Error('predložak ' + n + ': tip za statičku varijablu nije moguće odrediti');
      TM = lmap(Y.code, Y.map); src = low = Y.code; code = Y.code;
    } }
    if (F === 'pseudo' && HAS.pseudo.test(code)) code = K().semi(String(code));
    let X = find(String(code), F);
    // pomoćne funkcije iz prijevoda (_string_decimale …) i static char s[100] koji funkcija vraća: prevoditelj ih već poznaje
    if (X && F === 'c') { X.L = X.L.filter(l => !(/^_(?!template_)/.test(l.fn) && /^(?:t|s|k|zb_\w*)$/.test(l.V[0].name)) && !(/^char$/.test(l.ty) && l.V.length === 1 && /\[/.test(code.slice(l.V[0].a, l.e)) && new RegExp('\\breturn\\s+' + l.V[0].name + '\\s*;').test(code))); if (!X.L.length) X = null; }
    if (X) {
      const used = new Set(X.R.T.filter(t => t.k === 'id').map(t => t.s));
      const X2 = lower(String(code), F, X, (v, l) => { const q = /^(_(?:string|float|decimal|long|short|byte|unsigned)_)?_?(.+)$/u.exec(v.name), b = (q[1] || '') + '_static_' + fkey(l.fn) + '_' + q[2]; let n = b, k = 2; while (used.has(n)) n = b + k++; used.add(n); return n; }, false); src = low = X2.code; map = TM ? X2.map.map(n => TM[n] || n) : X2.map;
    } else if (/^(js|py)$/.test(F) && /static_/.test(src)) {
      // statičke varijable ispred ostalih naredbi, da ostanu globalne i s početnom vrijednošću
      const L = src.split('\n'), re = F === 'js' ? /^(?:let|const|var)\s+_static_[^=]*=.*;\s*$/ : /^_(?:const_)?static_\w+\s*=[^=].*$/, ok = t => re.test(t) && !/\b(?:prompt|input|readline)\b/.test(t) && ((t.match(/[([{]/g) || []).length === (t.match(/[)\]}]/g) || []).length), a = L.filter(ok);
      if (a.length) { const h = L.filter(t => !ok(t)); let k = 0; while (k < h.length && /^(?:import|from|const\s+\w+\s*=\s*require|#|\s*$)/.test(h[k])) k++; h.splice(k, 0, ...a, ''); src = h.join('\n'); }
    }
  }
  let out; try { out = tr(src, from, to, old); } catch (e) { if (map && e && typeof e.message === 'string') e.message = e.message.replace(/((?:oko retka|redak|retku) )(\d+)/g, (w, a, n) => a + (map[n] || n)); throw e; }
  if (typeof out !== 'string') return out;
  const bk = BACK.get(O + '\n' + out.trim()); if (bk !== undefined && O !== F) return bk;
  if (low !== null) put(BACK, F + '\n' + low.trim(), code);
  if (!/static_/.test(out) || !HAS[O]) return out;
  let r; try { r = raise(out, O); } catch (e) { return out; }
  if (r !== out) put(MEM, O + '\n' + r.trim(), out);
  return r;
};
// _static_broji_n izvan funkcije → static int n u funkciji broji
function raise(code, lang) {
  const PS = lang === 'pseudo', R = K().scan(code, lang, true), T = R.T, at = new Map(T.map((t, k) => [t.i, k])), E = [], add = new Map();
  // funkcije i mjesto iza {
  const B = new Map(); { let b = 0; for (let k = 0; k < T.length; k++) {
    if (PS && /^po[čc]etak$/i.test(T[k].s)) { B.set('main', T[k + 1] && T[k + 1].s === ';' ? T[k + 1].e : T[k].e); break; }
    if (T[k].s === '{' && !b++) { let j = k - 1; if (T[j] && T[j].s === 'const') j--; if (T[j] && T[j].s === ')') { let d = 0; for (; j >= 0; j--) { if (T[j].s === ')') d++; else if (T[j].s === '(' && !--d) break; } if (T[j - 1] && T[j - 1].k === 'id') B.set(T[j - 1].s, T[k].e); } }
    else if (T[k].s === '}') b--;
  } }
  for (const [n, p] of [...B]) if (!B.has(fkey(n))) B.set(fkey(n), p);
  const names = [...B.keys()].sort((a, b) => b.length - a.length);
  for (const d of R.D) {
    if (d.prm) continue; const m = /^(_(?:string|float|decimal|long|short|byte|unsigned)_?)?_?static_(.+)$/u.exec(d.name); if (!m) continue;
    const f = names.find(n => m[2].startsWith(n + '_') && m[2].length > n.length + 1); if (!f || d.fn && !(fkey(d.fn) === 'main' && f === 'main') || R.D.some(x => x !== d && x.sid === d.sid)) continue;
    const n = (m[1] ? m[1].replace(/_+$/, '') + '_' : '') + m[2].slice(f.length + 1);
    let a = at.get(d.ts), z = d.tok; while (a > 0 && MODS.test(T[a - 1].s)) a--; for (let q = 0; z < T.length; z++) { const s = T[z].s; if ('([{'.includes(s)) q++; else if (')]}'.includes(s)) q--; else if (s === ';' && !q) break; }
    const A = T[a].i, Z = T[z] ? T[z].e : code.length, ls = code.lastIndexOf('\n', A - 1) + 1, nl = code.indexOf('\n', Z);
    let t = code.slice(A, Z); t = cut(t, d.uses.filter(u => u >= A && u < Z).map(u => [u - A, u - A + d.name.length, n]));
    const w = PS ? /^konstanta/.test(t) ? 'statička ' : 'statički ' : 'static ';
    if (d.fn) E.push([A, Z, w + t]); else { const y = add.get(f) || []; y.push(w + t); add.set(f, y); E.push([ls, nl < 0 ? code.length : nl + 1, '']); }
    for (const u of d.uses) if (u < A || u >= Z) E.push([u, u + d.name.length, n]);
  }
  for (const [f, y] of add) { const p = B.get(f), nx = code.slice(p).match(/\n([ \t]+)\S/), ind = nx ? nx[1] : '    '; E.push([p, p, y.map(t => '\n' + ind + t).join('')]); }
  let out = cut(code, E).replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
  // početna vrijednost koja se računa pri prvom prolasku: ako je n_init == 0 … → static int n = izraz;  (C to ne dopušta)
  return lang === 'c' ? out : merge(out);
}

/* ---------- provjera ---------- */
function check(code, lang) {
  lang = L0(lang); const out = [], at = (i, e, msg) => { const h = code.slice(0, i), c = i - h.lastIndexOf('\n') - 1; out.push({ l: h.split('\n').length, c, c2: c + e - i, msg }); };
  try {
    if (lang === 'java' || lang === 'cs') { if (/\bstatic\b/.test(code)) for (const d of K().scan(code, lang, true).D) if (d.stat && d.fn && !d.cls && !d.prm) at(d.i, d.i + d.name.length, (lang === 'java' ? 'Java' : 'C#') + ' nema statičke varijable unutar metode: deklariraj ' + d.name + ' izvan metode.'); return out; }
    if (!HAS[lang] || !HAS[lang].test(code)) return out;
    const T = K().toks(code, lang);
    if (lang === 'pseudo') { let b = 0, m = false; T.forEach((t, k) => { if (t.s === '{') b++; else if (t.s === '}') b--; else if (/^po[čc]etak$/i.test(t.s)) m = true; else if (/^kraj$/i.test(t.s)) m = false; else if (t.k === 'id' && WORD.test(t.s) && T[k + 1] && T[k + 1].k === 'id' && !b && !m) at(t.i, t.e, 'Statička varijabla piše se unutar funkcije.'); }); }
    const F = find(code, lang); if (!F) return out;
    for (const l of F.L) for (const v of l.V) {
      if (v.dyn && lang === 'c') at(v.d.i, v.d.i + v.name.length, 'Početna vrijednost statičke varijable ' + v.name + ' mora biti konstanta.');
      else if (v.dyn && (v.sg === '{' || /\[/.test(code.slice(v.d.i, v.eq < 0 ? v.e : v.eq)))) at(v.d.i, v.d.i + v.name.length, 'Početne vrijednosti statičkog polja ' + v.name + ' moraju biti konstante.');
    }
  } catch (e) { }
  return out;
}
// pseudokod za provjeru sintakse: riječ statički postaje praznina
const blank = code => (HAS.pseudo.test(code) ? cut(code, K().toks(code, 'pseudo').filter((t, i, T) => t.k === 'id' && WORD.test(t.s) && T[i + 1] && T[i + 1].k === 'id').map(t => [t.i, t.e, ' '.repeat(t.e - t.i)])) : code);
// imena s dijakriticima u Javi i C#-u te u C i C++ programima sa strukturama (int brojač): prevode se pod ASCII imenom i vraćaju u ispis
const wrapU = tr => (code, from, to, old) => {
  if (!(/^(java|cs)$/.test(from) || /^(c|cpp)$/.test(from) && /\bstruct\b/.test(code)) || !/[^\x00-\x7f]/.test(code)) return tr(code, from, to, old);
  const E = K().toks(code, from).filter(t => t.k === 'id' && /[^\x00-\x7f]/.test(t.s)).map(t => [t.i, t.e, t.s.replace(/[^\x00-\x7f]/g, c => (c !== c.toLowerCase() ? 'Zq' : 'zq') + c.charCodeAt(0).toString(16).padStart(4, '0') + 'q')]);
  if (!E.length) return tr(code, from, to, old);
  const dec = s => (typeof s === 'string' ? s.replace(/[zZ]q([\da-f]{4})q/g, (w, h) => String.fromCharCode(parseInt(h, 16))) : s);
  try { return dec(tr(cut(code, E), from, to, old)); } catch (e) { e.message = dec(e.message); throw e; }
};
self.ZStat = { noTpl, find, prep, wrap, check, blank, raise };
if (self.ZTranslate) self.ZTranslate.translate = wrap(wrapU(self.ZTranslate.translate));
})();
