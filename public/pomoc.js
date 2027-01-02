/* ---------- imena pomoćnih funkcija na dva jezika ----------
   Prevoditelj u C, Python i druge jezike dodaje pomoćne funkcije s hrvatskim imenima (rijec, vector_dodaj_int …).
   ZPom.en(kod, izvornik, jezik)  dodana imena i komentari → engleski (imena iz izvornika se ne diraju)
   ZPom.hr(kod, jezik)            engleska imena → hrvatska, samo ako je u kodu doista pomoćna funkcija iz prijevoda */
self.ZPom = {};
(() => {
  const P = s => s.trim().split(/\s+/).map(x => x.split('='));
  const ID = '[\\p{L}_][\\p{L}\\p{N}_]*';
  // funkcije i varijable: hrvatski=engleski
  const FIX = new Map(P(`rijec=word Rijec=Word rijeci=words imaRijeci=hasWords ImaRijeci=HasWords redak=line znak=character slovo=letter preskoci=skip _ulaz=_input _poz=_pos
    rijec_iz=word_from rijecIz=wordFrom RijecIz=WordFrom redak_iz=line_from redakIz=lineFrom RedakIz=LineFrom broj_iz=number_from brojIz=numberFrom BrojIz=NumberFrom slovo_iz=letter_from slovoIz=letterFrom SlovoIz=LetterFrom
    znak_iz=character_from znakIz=characterFrom ZnakIz=CharacterFrom dio_do=part_until dioDo=partUntil DioDo=PartUntil ostatak_iz=rest_from ostatakIz=restFrom OstatakIz=RestFrom
    ima_rijeci_u=has_words_in imaRijeciU=hasWordsIn ImaRijeciU=HasWordsIn ima_redaka_u=has_lines_in imaRedakaU=hasLinesIn ImaRedakaU=HasLinesIn ima_znakova_u=has_characters_in preskoci_redak=skip_line preskociRedak=skipLine PreskociRedak=SkipLine
    otvori=openFile sadrzaj=file_contents postoji=file_exists zamijeniZnak=replaceChar ZamijeniZnak=ReplaceChar kopija=duplicate Kopija=Duplicate`));
  // pomoćne funkcije za tekst (C++ i pseudokod; u C-u s oznakom _string_)
  const TXT = new Map(P(`velika_slova=upper_case mala_slova=lower_case dio=part_of nadji=text_find bez_razmaka=trim_spaces zamijeni=text_replace broj_pojava=count_text pocinje_s=begins_with zavrsava_s=finishes_with
    obrnuto=reversed_text podijeli=split_text rijeci=split_words spoji=join_text samo_znamenke=only_digits samo_slova=only_letters veliko_slovo=upper_letter malo_slovo=lower_letter decimale=with_decimals
    dopuni=pad_text tekst=to_text postaviZnak=setChar obrezi=trim_text naziv=name_of dio_teksta=text_part bez_znakova=without_chars bez_ponavljanja=without_repeats`));
  const CTX = new Map(P('zbroj=concat cijeli=integer decimalni=decimal ponovi=repeat decimale=with_decimals znak=character'));
  // funkcije koje zamjenjuju naredbe iz <algorithm> i spremnike: pri povratku su obične funkcije, pa se prevode samo u jednom smjeru
  const ALG = new Map(P(`binarno_trazi=binary_find dio=part_of donja_granica=lower_limit gornja_granica=upper_limit izbaci_ako=remove_matching izbaci_jednake=remove_equal izbaci_ponovljene=remove_repeated manji_red=less_in_order
    mjesto_najmanjeg=index_of_min mjesto_najveceg=index_of_max nijedan=none_match obrnuta_kopija=reversed_copy okreni=reverse_part podijeli=split_part postoji=any_match prebroji=count_equal prebroji_ako=count_matching
    prethodna_permutacija=previous_order pronadi=find_value pronadi_ako=find_matching pronadi_ako_nije=find_not_matching rotiraj=rotate_part sljedeca_permutacija=next_order sortiraj_umetanjem=insertion_sort sortirano=is_ordered
    susjedni_jednaki=equal_neighbours svi=all_match zbroji=sum_of jednaki=are_equal brojSKljucem=countWithKey dodajPoKljucu=addByKey izaKljuca=afterKey izbrisiKljuc=eraseKey nadiKljuc=findKey prviSKljucem=firstWithKey dodajPoPrioritetu=addByPriority dodajPoRedu=addInOrder
    nzd=greatest_divisor nzv=least_multiple skalarni_umnozak=dot_product isti_elementi=same_elements sadrzi_sve=contains_all mjesto_zadnjeg_najveceg=index_of_last_max`));
  const LOC = new Map(P('naziv=name vrijednost=value preskoci=skip ima=has od=start ispred=before kap=cap novo=fresh novi=fresh rez=result pom=temp uneseno=entered'));
  const VEC = new Map(P('dodaj=add umetni_sve=insert_all umetni=insert izbaci_raspon=remove_range izbaci=remove velicina=resize oslobodi=free od=from novi=new kopija=copy pridruzi=assign preseli=move unisti=destroy kopiraj=copy_from preuzmi=take_over uzmi=take isprazni=clear rezerviraj=reserve makni=pop prazan=empty popis=list'));
  const MAP = new Map(P('velicina=size ima=has citaj=get dohvati=at element=element postavi=set dodaj=add izbaci=remove isprazni=clear kljuc=key vrijednost_ref=value_ref vrijednost=value promijeni=change prvi=first zadnji=last mjesto=index'));
  const OPR = new Map(P(`puta=times podijeljeno=dividedBy ostatak=remainderOf jednako=equalTo razlicito=notEqualTo manje=lessThan vece=greaterThan manjeJednako=lessOrEqual veceJednako=greaterOrEqual pridruzi=assignFrom
    plusJednako=plusAssign minusJednako=minusAssign putaJednako=timesAssign podijeljenoJednako=divideAssign ostatakJednako=remainderAssign element=elementAt pozovi=callOperator ne=logicalNot uvecaj=plusPlus umanji=minusMinus
    uvecajPoslije=plusPlusAfter umanjiPoslije=minusMinusAfter ispisi=printTo ucitaj=readInto i=logicalAnd ili=logicalOr suprotno=negated`));
  const inv = m => new Map([...m].map(([a, b]) => [b, a]));
  const alt = m => [...m.keys()].sort((a, b) => b.length - a.length).join('|');
  const RULE = (V, M, O, E) => {
    const v = new RegExp('^vector_(' + alt(V) + ')_(.+)$', 'u'), m = new RegExp('^(_u?m?(?:map|set)_.+)_(' + alt(M) + ')$', 'u'), o = new RegExp('^(' + alt(O) + ')(_.+)?$', 'u');
    const D = E ? ['silazno', 'descending'] : ['descending', 'silazno'], d = new RegExp('^(_?(?:vector_)*u?m?(?:map|set)_.+)_' + D[0] + '(?=_|$)', 'u'), ds = s => (d.test(s) ? s.replace(d, '$1_' + D[1]) : s);
    const pre = E ? [['konstruktor_kopije', 'constructor_copy'], ['konstruktor_', 'constructor_'], ['kopija_', 'copy_'], ['novi_', 'new_'], ['postavi_', 'assign_']] : [['constructor_copy', 'konstruktor_kopije'], ['constructor_', 'konstruktor_'], ['copy_', 'kopija_'], ['new_', 'novi_'], ['assign_', 'postavi_']];
    return { v: s => { const x = v.exec(s); return x ? 'vector_' + V.get(x[1]) + '_' + ds(x[2]) : null; }, m: s => { const x = m.exec(s); return x ? ds(x[1]) + '_' + M.get(x[2]) : null; }, d: s => (d.test(s) ? ds(s) : null),
      o: s => { const x = o.exec(s); return x ? O.get(x[1]) + (x[2] || '') : null; },
      p: s => { for (const [a, b] of pre) if (s.startsWith(a) && (s.length > a.length || a.endsWith('e') || a.endsWith('y'))) return b + s.slice(a.length); return null; },
      arr: s => (E ? (/^novoPolje/.test(s) ? s.replace(/^novoPolje/, 'newArray').replace(/Polje/g, 'Array') : null) : (/^newArray/.test(s) ? 'novoPolje' + s.slice(8).replace(/Array/g, 'Polje') : null)),
      c: s => { const x = E ? /^usporedba(\d*)$/.exec(s) : /^compare(\d*)$/.exec(s); return x ? (E ? 'compare' : 'usporedba') + x[1] : null; } };
  };
  const algR = new RegExp('^(' + alt(ALG) + ')(\\d*(?:_.+)?)$', 'u'), alg = (s, code) => { const m = algR.exec(s); return m && new RegExp('(?:[ >*&]|^)' + s + '\\((?=[^()]*\\)[ :{\\n])', 'mu').test(code) ? ALG.get(m[1]) + m[2] : null; };
  const RE = RULE(VEC, MAP, OPR, true), RH = RULE(inv(VEC), inv(MAP), inv(OPR), false), FIXh = inv(FIX), TXTh = inv(TXT), CTXh = inv(CTX), LOCh = inv(LOC);
  const ZN = [['// pristup za prijateljske funkcije', '// access for friend functions'], ['/* zadani konstruktor */', '/* default constructor */'], ['/* zadani destruktor */', '/* default destructor */'], ['/* zadani operator= */', '/* default operator= */'], ['/* referenca */', '/* reference */'],
    ['/* seli objekte u novo polje b: kopije, pa uništavanje starih */', '/* moves the objects into the new array b: copies, then destroys the old ones */'],
    ['// map i set prolaze redom od najmanjeg ključa, a ne redom upisa', '// map and set go from the smallest key, not in the order of insertion'],
    ['// rječnik koji pamti redoslijed upisa', '// dictionary that keeps the order of insertion'], ['// skup parova: poredani popis bez ponavljanja', '// set of pairs: sorted list without duplicates'],
    ['// skup parova: poredani popis bez ponavljanja; vraća je li par dodan', '// set of pairs: sorted list without duplicates; returns whether the pair was added'], ['// mjesto prvog para koji nije manji od (a, b); ako ga nema, veličina popisa', '// position of the first pair not less than (a, b); if none, the size of the list'], ['// mjesto prvog para koji je veći od (a, b); ako ga nema, veličina popisa', '// position of the first pair greater than (a, b); if none, the size of the list'], ['// mjesto para (a, b); ako ga nema, veličina popisa', '// position of the pair (a, b); if none, the size of the list'],
    ['// objekti stvoreni s new ostaju u memoriji do kraja programa', '// objects created with new stay in memory until the program ends'],
    ['# cin >> c (char): preskače razmake', '# cin >> c (char): skips spaces'], ['# cin.get(c), getchar(): i razmak i novi red', '# cin.get(c), getchar(): spaces and new lines too'], ['# cin.ignore(n, znak)', '# cin.ignore(n, character)'], ['datoteka ne postoji', 'file does not exist']];
  const PET = [/^((?:\/\/|#) )petlja po elementima/, /^((?:\/\/|#) )loop over the elements/];
  // riječi koda: [ime, početak, kraj] (tekst i komentari preskočeni, umetnuti izrazi u `${}`, f"{}" i $"{}" uključeni)
  function words(s, lang) {
    const py = lang === 'py', W = [], X = []; const id = new RegExp(ID, 'uy');
    const run = (i, end, stop) => {
      let dep = 0;
      while (i < end) {
        const c = s[i], d = s[i + 1];
        if (stop && dep === 0 && (c === '}' || c === ':' && stop === 2)) return i;
        if (!py && c === '/' && d === '/' || py && c === '#') { let j = s.indexOf('\n', i); if (j < 0) j = s.length; X.push([i, j]); i = j; continue; }
        if (!py && c === '/' && d === '*') { let j = s.indexOf('*/', i + 2); j = j < 0 ? s.length : j + 2; X.push([i, j]); i = j; continue; }
        if (c === '"' || c === "'" || c === '`') {
          const p3 = py && s.startsWith(c.repeat(3), i), q = p3 ? c.repeat(3) : c, pf = /([$@fFrRbB]{0,2})$/.exec(s.slice(Math.max(0, i - 2), i))[1], fs = c === '`' ? 1 : py ? /f/i.test(pf) : lang === 'cs' && pf.includes('$'), raw = py && /r/i.test(pf);
          let j = i + q.length;
          while (j < s.length && !s.startsWith(q, j)) {
            if (s[j] === '\\') { j += 2; continue; } if (s[j] === '\n' && !p3 && c !== '`') break;
            if (fs && s[j] === '{' && (c !== '`' || s[j - 1] === '$')) { if (c !== '`' && s[j + 1] === '{') { j += 2; continue; } j = run(j + 1, s.length, c === '`' ? 1 : 2); while (j < s.length && s[j] !== '}' && s[j] !== q[0]) j++; if (s[j] === '}') j++; continue; }
            j++;
          }
          X.push([i, Math.min(s.length, j + q.length)]); i = j + (s[j] === '\n' ? 0 : q.length); continue;
        }
        id.lastIndex = i; const m = id.exec(s); if (m) { const n = s[i + m[0].length]; if (!(n === '"' || n === "'") || !/^[frbFRB]{1,2}$/.test(m[0])) W.push([m[0], i, i + m[0].length]); i += m[0].length; continue; }
        if (/\d/.test(c)) { i++; while (i < end && /[\p{L}\p{N}_.]/u.test(s[i])) i++; continue; }
        if (/[({[]/.test(c)) dep++; else if (/[)}\]]/.test(c)) dep--;
        i++;
      }
      return i;
    };
    run(0, s.length, 0); return { W, X };
  }
  const put = (s, W, f) => { let r = '', p = 0; for (const w of W) { const n = f(w); if (n && n !== w[0]) { r += s.slice(p, w[1]) + n; p = w[2]; } } return r + s.slice(p); };
  const BACK = new Map();
  ZPom.words = words;
  ZPom.en = (code, src, lang) => {
    if (lang === 'pseudo') lang = 'ps';
    const { W } = words(code, lang), own = new Set(String(src).replace(/"(?:[^"\\\n]|\\.)*"/g, z => (/[{]/.test(z) ? z : '""')).match(new RegExp(ID, 'gu'))), all = new Set(W.map(w => w[0])), M = new Map(), used = new Set(), fx = n => (n !== 'postoji' || /\bpostoji\((?:char \*|string )/.test(code) ? FIX.get(n) : null);
    const cls = /^(?:py|java|js|cs)$/.test(lang), C = lang === 'c';
    for (const [n, , e] of W) {
      if (M.has(n) || own.has(n)) continue; const call = code[e] === '('; let r = null;
      if (lang === 'ps' || lang === 'cpp') { if (new RegExp('(?:string|bool|char|int|character|boolean|integer|>) ' + n + '\\(', 'u').test(code)) r = TXT.get(n); if (!r && lang === 'cpp') r = fx(n); }
      else if (C && n.startsWith('_string_')) { const b = n.slice(8), x = CTX.get(b) || TXT.get(b); if (x && !own.has(b) && code.includes('char *' + n + '(')) r = '_string_' + x; }
      else if (C) r = RE.v(n) || RE.m(n) || RE.d(n) || RE.c(n) || (/^(?:kopija|novi)_/.test(n) ? RE.p(n) : null) || fx(n);
      else r = (n === 'postoji' ? null : FIX.get(n)) || RE.p(n) || RE.arr(n) || RE.d(n) || (n === 'postavi' && call ? 'assignAt' : null) || (call || new RegExp('\\.' + n + '\\b').test(code) && !/^(?:i|ne|ili)$/.test(n) ? RE.o(n) : null) || RE.c(n);
      if (!r) r = alg(C && n.startsWith('_string_') ? '' : n, code) || ((lang !== 'ps' || /^(?:od|ispred)$/.test(n)) && (n !== 'kap' || C && code.includes('int n, kap;')) ? LOC.get(n) : null);
      if (!r) continue; while (all.has(r) || used.has(r)) r += '_'; used.add(r); M.set(n, r);
    }
    let o = M.size ? put(code, W, w => M.get(w[0])) : code;
    for (const [h, e] of ZN) if (o.includes(h) && !String(src).includes(h)) o = o.split(h).join(e);
    if (o !== code) { if (BACK.size > 300) BACK.delete(BACK.keys().next().value); BACK.set(o.trimEnd(), code); }
    return o;
  };
  /* ---- prepoznavanje pri povratku ---- */
  const D = '(?:FILE \\*|istream &|StreamReader |Scanner |)d';
  const SIG = [
    ['py', 'word', /^def word_*\(\):.*\n(?: {4}global (?:_pos_*|words_*)\n)?(?: {4}(?:m = re\.|return (?:next\(_input|_input_*\.pop\(0)|while not words))/m], ['py', 'words', /^words_* = \[\]\n+def word_*\(\)/m], ['py', 'line', /^def line_*\((?:skip=False)?\):.*\n {4}global _pos/m, 'skip'], ['py', 'skip', /^def skip_*\(n=1, character=None\):/m, 'character'],
    ['py', 'letter', /^def letter_*\(\):.*\n {4}global _pos/m], ['py', 'character', /^def character_*\(\):.*\n {4}global _pos/m], ['py', '_input', /^_input_*(?:, _pos_*)? = (?:iter\()?sys\.stdin\.read\(\)/m], ['py', '_pos', /^_input_*, _pos_* = sys\.stdin\.read\(\), 0/m],
    ['js', 'word', /function word_*\(\) \{\s*while \(!(?:words|rijeci)_*\.length\)/], ['js', 'words', /let words_* = \[\];\s*function word_*\(\)/], ['js', 'hasWords', /function hasWords_*\(\) \{\s*while \(!words/],
    ['cs', 'Word', /string Word_*\(\)\s*\{\s*while \(\w+ >= (?:words|rijeci)/], ['cs', 'words', /string\[\] words_* = new string\[0\];/], ['cs', 'HasWords', /bool HasWords_*\(\)\s*\{\s*while \(rp >= words/],
    ['java cs', 'replaceChar', /String replaceChar_*\(String s, int i, char c\)/], ['cs', 'ReplaceChar', /string ReplaceChar_*\(string s, int i, char c\)/],
    ['c cpp', 'file_exists', /\bfile_exists_*\((?:char \*|string )name_*\)/, 'name'], ['c cpp', 'file_contents', /\bfile_contents_*\((?:char \*|string )name_*\)/, 'name'], ['js', 'openFile', /function openFile_*\(\w+\) \{\s*return \{ t: fs\./, 'name'],
    ...['word', 'line', 'number', 'letter', 'character', 'rest', 'part'].flatMap(w => { const s = w === 'part' ? ['until', 'Until', ', (?:char |String |)g'] : ['from', 'From', '']; return [w + '_' + s[0], w + s[1], w[0].toUpperCase() + w.slice(1) + s[1]].map(n => ['', n, new RegExp('\\b' + n + '_*\\(' + D + s[2] + '\\)')]); }),
    ...['has_words_in', 'hasWordsIn', 'HasWordsIn', 'has_lines_in', 'hasLinesIn', 'HasLinesIn', 'skip_line', 'skipLine', 'SkipLine'].map(n => ['', n, new RegExp('\\b' + n + '_*\\(' + D + '\\)'), 'has']),
    ['c', 'cap', /int n, cap_*;\n\} _vector_/], ['java cs js', 'duplicate', /\bduplicate_*\(\)\s*\{/], ['py', 'duplicate', /def duplicate_*\(self\):/],
  ];
  const DEF = { py: n => 'def ' + n + '\\(self', js: n => '^\\s*(?:static )?' + n + '\\((?=[^()\\n]*\\) \\{)', java: n => 'public (?:static )?[\\w<>\\[\\]]+ ' + n + '\\(', cs: n => 'public (?:\\w+ )?[\\w<>\\[\\]]+ ' + n + '\\(' };
  ZPom.hr = (code, lang) => {
    if (BACK.has(code.trimEnd())) return BACK.get(code.trimEnd()); if (lang === 'pseudo') lang = 'ps';
    const { W } = words(code, lang), all = new Set(W.map(w => w[0])), M = new Map(), LR = [], C = lang === 'c', cls = !!DEF[lang];
    const set = (n, h) => { if (h === n) return; const b = h.replace(/_+$/, ''); h = b; while (all.has(h)) h += '_'; M.set(n, h); };
    // imena u tijelu pomoćne funkcije
    const body = (i, L) => { const a = code.lastIndexOf('\n', i) + 1; let j; if (lang === 'py') { const ind = /^ */.exec(code.slice(a))[0].length; j = code.indexOf('\n', a); while (j >= 0) { const l = /\n( *)(\S?)/y; l.lastIndex = j; const m = l.exec(code); if (!m || m[2] && m[1].length <= ind) break; j = code.indexOf('\n', j + 1); } if (j < 0) j = code.length; } else { j = code.indexOf('{', i); let d = 0; for (; j >= 0 && j < code.length; j++) if (code[j] === '{') d++; else if (code[j] === '}' && !--d) break; } LR.push([a, j, L]); };
    for (const [L, n, re, loc] of SIG) { if (L && !L.split(' ').includes(lang)) continue; const m = re.exec(code); if (!m) continue; const q = new RegExp('(?<![\\p{L}\\p{N}_])' + n + '_*(?![\\p{L}\\p{N}_])', 'u').exec(m[0]); if (!q || !all.has(q[0])) continue; set(q[0], FIXh.get(n) || LOCh.get(n)); if (loc) body(m.index, new Map([[loc, loc === 'character' ? 'znak' : LOCh.get(loc)]])); }
    for (const n of all) {
      if (M.has(n)) continue; const b = n.replace(/_+$/, ''); let h = null;
      if (C) {
        if (n.startsWith('_string_')) { const x = CTXh.get(b.slice(8)) || TXTh.get(b.slice(8)); if (x && code.includes('char *' + n + '(')) h = '_string_' + x; }
        else if (/^vector_/.test(n)) { h = RH.v(b); if (h && /^vector_remove_range/.test(b)) { const i = code.search(new RegExp('void ' + n + '\\(')); if (i >= 0) body(i, new Map([['start', 'od'], ['before', 'ispred']])); } }
        else if (/^_u?m?(?:map|set)_/.test(n)) h = RH.m(b) || RH.d(b); else if (/^u?m?(?:map|set)_/.test(n)) h = RH.d(b);
        else if (/^compare\d*$/.test(b)) h = new RegExp('int ' + n + '\\(const void \\*p[a-z]?, const void \\*[a-z]+\\)').test(code) ? RH.c(b) : null;
        else if (/^copy_/.test(n)) h = new RegExp(' ' + n + '\\((\\S+) x\\)\\s*\\{').test(code) ? RH.p(b) : null;
      } else if (lang === 'cpp' || lang === 'ps') { const x = TXTh.get(b); if (x && new RegExp('(?:string|bool|char|int|character|boolean|integer|>) ' + n + '\\((?:const |vector|string |char |double |decimal |character |\\w+ )', 'u').test(code)) h = x; }
      else if (cls) {
        const df = () => new RegExp(DEF[lang](n), 'mu').test(code);
        if (/^newArray\w/.test(n)) h = RH.arr(b);
        else if (/^(?:copy|new)_/.test(n)) h = new RegExp('static \\S+ ' + n + '\\(').test(code) || new RegExp('static .*> ' + n + '\\(').test(code) ? RH.p(b) : null;
        else if (/^constructor_/.test(n)) h = df() ? RH.p(b) : null;
        else if (/^assign(?:At$|_)/.test(n)) { const m = new RegExp(DEF[lang](n) + '.*\\b(?:value|vrijednost)_*\\)', 'mu').exec(code); if (m) { h = b === 'assignAt' ? 'postavi' : RH.p(b); for (const z of code.matchAll(new RegExp(DEF[lang](n) + '.*\\bvalue_*\\)', 'gmu'))) body(z.index, new Map([['value', 'vrijednost']])); } }
        else if (/^u?m?(?:map|set)_.*_descending/.test(n)) h = RH.d(b);
        else { const x = RH.o(b); if (x && df()) h = x; }
      }
      if (h) set(n, h);
    }
    let o = code;
    if (M.size) o = put(code, W, w => { for (const [a, b, L] of LR) if (w[1] >= a && w[1] < b && L.has(w[0].replace(/_+$/, ''))) return L.get(w[0].replace(/_+$/, '')); if (M.has('line') && w[0] === 'skip' && /^\s*=/.test(code.slice(w[2]))) return 'preskoci'; return M.get(w[0]); });
    for (const [h, e] of ZN) if (o.includes(e)) o = o.split(e).join(h);
    return o;
  };
})();
