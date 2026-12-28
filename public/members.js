/* EduCodeBoard: prijedlozi iza točke (a. i p->): članovi struktura i klasa, metode vectora, stringa, liste …
   ZMembers.at(jezik, kod, položaj) → { word, ch, items: [{ label, kind, text, snip, arrow }] } ili null */
(function () {
  'use strict';
  const ID = '[\\p{L}_$][\\p{L}\\p{N}_$]*', IDC = /[\p{L}\p{N}_$]/u;
  const splitTop = s => { const r = []; let d = 0, c = ''; for (const h of s) { if ('(<[{'.includes(h)) d++; else if (')>]}'.includes(h)) d--; if (h === ',' && !d) { r.push(c.trim()); c = ''; } else c += h; } if (c.trim()) r.push(c.trim()); return r; };

  /* ---------- članovi po vrsti tipa ----------
     ime(argumenti):tip = metoda, ime:tip = podatak; T = tip elementa, K i V = ključ i vrijednost;
     iza => je tekst koji se umeće (@ = izraz ispred točke, ? = mjesto za upis) */
  const list = s => s.trim().split(/\s*;\s*/).filter(Boolean).map(x => {
    const [a, ins] = x.split(/\s*=>\s*/), m = /^([^(:]+)(\((.*?)\))?(?::(.+))?$/.exec(a);
    return { n: m[1], args: m[2] === undefined ? null : m[3], ty: m[4] || '', ins };
  });
  const IT = 'begin():T*; end():T*; rbegin():T*; rend():T*';
  const TAB = {
    cpp: {
      exc: list('what():char*'),
      string: list('length():int; size():int; empty():bool; substr(početak, duljina):string; find(tekst):int; rfind(tekst):int; push_back(char); pop_back(); append(string):string; insert(položaj, tekst):string; erase(položaj, koliko):string; clear(); front():char; back():char; at(i):char; compare(string):int; c_str():char*; begin():char*; end():char*'),
      vec: list('size():int; push_back(T); pop_back(); empty():bool; clear(); front():T; back():T; at(i):T; insert(gdje, T) => insert(@.begin() + ?, ?); erase(gdje) => erase(@.begin() + ?); erase(od, do) => erase(@.begin() + ?, @.begin() + ?); resize(n); emplace_back(T); assign(n, T); swap(vector); reserve(n); capacity():int; ' + IT),
      lis: list('push_back(T); push_front(T); pop_back(); pop_front(); size():int; empty():bool; front():T; back():T; clear(); insert(gdje, T):T*; erase(gdje):T*; erase(od, do):T*; sort(); sort(usporedba); reverse(); remove(T); remove_if(uvjet); unique(); merge(list); splice(gdje, list); swap(list); emplace_back(T); emplace_front(T); assign(n, T); resize(n); ' + IT),
      fli: list('push_front(T); pop_front(); empty():bool; front():T; clear(); insert_after(gdje, T):T*; erase_after(gdje):T*; before_begin():T*; begin():T*; end():T*; sort(); sort(usporedba); reverse(); remove(T); remove_if(uvjet); unique(); merge(forward_list); splice_after(gdje, forward_list); swap(forward_list); emplace_front(T); emplace_after(gdje, T):T*; assign(n, T); resize(n)'),
      stk: list('push(T); pop(); top():T; empty():bool; size():int; emplace(T); swap(stack)'),
      que: list('push(T); pop(); front():T; back():T; empty():bool; size():int; emplace(T); swap(queue)'),
      prq: list('push(T); pop(); top():T; empty():bool; size():int; emplace(T); swap(priority_queue)'),
      deq: list('push_back(T); push_front(T); pop_back(); pop_front(); front():T; back():T; size():int; empty():bool; at(i):T; clear(); insert(gdje, T) => insert(@.begin() + ?, ?); erase(gdje) => erase(@.begin() + ?); resize(n); emplace_back(T); emplace_front(T); assign(n, T); swap(deque); ' + IT),
      mst: list('insert(T); erase(T):int; erase(gdje) => erase(@.find(?)); count(T):int; find(T):T*; size():int; empty():bool; clear(); lower_bound(T):T*; upper_bound(T):T*; ' + IT),
      mmp: list('insert({K, V}) => insert({?, ?}); erase(K):int; count(K):int; find(K):pair<K, V>*; equal_range(K); size():int; empty():bool; clear(); lower_bound(K):pair<K, V>*; upper_bound(K):pair<K, V>*; begin():pair<K, V>*; end():pair<K, V>*'),
      arr: list('size():int; empty():bool; fill(T); front():T; back():T; at(i):T; swap(array); ' + IT),
      pair: list('first:K; second:V'),
      map: list('insert({K, V}) => insert({?, ?}); erase(K):int; count(K):int; find(K); at(K):V; size():int; empty():bool; clear(); begin():pair<K, V>*; end():pair<K, V>*; rbegin():pair<K, V>*; rend():pair<K, V>*'),
      set: list('insert(T); erase(T):int; count(T):int; find(T); size():int; empty():bool; clear(); ' + IT),
      cin: list('ignore(); ignore(n, znak); getline(char*, n); get():char; peek():int; eof():bool; fail():bool; good():bool; clear()'),
      cout: list('precision(n); width(n); fill(znak); flush()'),
      fin: list('is_open():bool; close(); open(naziv); eof():bool; fail():bool; good():bool; get():char; get(znak):bool; getline(char*, n); peek():int; ignore(); ignore(n, znak); clear(); seekg(položaj); tellg():int; read(char*, n) => read((char *)&?, sizeof(?)); gcount():int'),
      fout: list('is_open():bool; close(); open(naziv); open(naziv, ios::app); fail():bool; good():bool; put(znak); flush(); clear(); seekp(položaj); tellp():int; write(char*, n) => write((char *)&?, sizeof(?))'),
      fio: list('is_open():bool; close(); open(naziv, način); eof():bool; fail():bool; good():bool; get():char; peek():int; ignore(); clear(); seekg(položaj); seekp(položaj); tellg():int; tellp():int; read(char*, n) => read((char *)&?, sizeof(?)); write(char*, n) => write((char *)&?, sizeof(?))')
    },
    ps: {
      exc: list('poruka():znakovi'),
      dat: list('ulaz(x); ispis(x); izlaz(x); ulaz_binarno(x); ispis_binarno(x); pomakni(položaj); pomakni_na_kraj(); položaj():cijeli'),
      vec: list('dodaj(T); makniZadnji(); umetni(i, T); umetniSve(i, vektor); izbaci(i); izbaciOdDo(od, do); isprazni(); promijeniDuljinu(n)'),
      pair: list('prvi:K; drugi:V'),
      map: list('sadrži(K):logički; dodaj(K, V):logički; izbaci(K):logički; isprazni(); prvi():K; zadnji():K'),
      set: list('dodaj(T):logički; sadrži(T):logički; izbaci(T):logički; isprazni(); prvi():T; zadnji():T'),
      el: list('ključ:K; vrijednost:V')
    },
    java: {
      freader: list('readLine():String; read():int; ready():boolean; lines(); close()'),
      fwriter: list('write(tekst); append(tekst); newLine(); flush(); close()'),
      pwriter: list('println(x); print(x); printf(format, ...); write(tekst); flush(); close()'),
      file: list('exists():boolean; delete():boolean; length():long; getName():String; getPath():String; createNewFile():boolean; renameTo(File):boolean; isFile():boolean; toPath():Path'),
      sb: list('append(x):StringBuilder; toString():String; length():int; charAt(i):char; insert(i, x):StringBuilder; reverse():StringBuilder; deleteCharAt(i):StringBuilder; setCharAt(i, znak); setLength(n)'),
      exc: list('getMessage():String; printStackTrace(); toString():String'),
      string: list('length():int; charAt(i):char; substring(od, do):String; substring(od):String; indexOf(tekst):int; lastIndexOf(tekst):int; equals(String):boolean; equalsIgnoreCase(String):boolean; compareTo(String):int; contains(String):boolean; startsWith(String):boolean; endsWith(String):boolean; replace(staro, novo):String; split(String):String[]; toUpperCase():String; toLowerCase():String; trim():String; isEmpty():boolean; toCharArray():char[]; repeat(n):String'),
      arr: list('length:int; clone():T[]'),
      vec: list('size():int; add(T); add(i, T); get(i):T; set(i, T); remove(i):T; contains(T):boolean; indexOf(T):int; isEmpty():boolean; clear(); addAll(lista); sort(usporedba); removeIf(uvjet); forEach(funkcija); subList(od, do):List<T>; stream()'),
      map: list('put(K, V); get(K):V; getOrDefault(K, V):V; containsKey(K):boolean; containsValue(V):boolean; remove(K):V; size():int; isEmpty():boolean; clear(); keySet():Set<K>; values():List<V>; entrySet():Set<Map.Entry<K, V>>'),
      set: list('add(T):boolean; contains(T):boolean; remove(T):boolean; size():int; isEmpty():boolean; clear(); addAll(skup)'),
      tmap: list('put(K, V); get(K):V; getOrDefault(K, V):V; containsKey(K):boolean; containsValue(V):boolean; remove(K):V; putIfAbsent(K, V):V; size():int; isEmpty():boolean; clear(); keySet():Set<K>; values():List<V>; entrySet():Set<Map.Entry<K, V>>; firstKey():K; lastKey():K; descendingMap():TreeMap<K, V>'),
      tset: list('add(T):boolean; contains(T):boolean; remove(T):boolean; size():int; isEmpty():boolean; clear(); first():T; last():T; descendingSet():TreeSet<T>'),
      pair: list('getKey():K; getValue():V'),
      scanner: list('nextInt():int; nextDouble():double; next():String; nextLine():String; nextLong():long; nextShort():short; nextBoolean():boolean; hasNext():boolean; hasNextInt():boolean; hasNextLine():boolean; close()')
    },
    cs: {
      freader: list('ReadLine():string; ReadToEnd():string; Read():int; Peek():int; EndOfStream:bool; Close()'),
      fwriter: list('WriteLine(x); Write(x); Flush(); Close(); AutoFlush:bool'),
      file: list('Exists:bool; Length:long; Name:string; Extension:string; Delete()'),
      sb: list('Append(x):StringBuilder; AppendLine(x):StringBuilder; ToString():string; Length:int; Insert(i, x):StringBuilder; Remove(od, koliko):StringBuilder; Clear()'),
      exc: list('Message:string; ToString():string'),
      string: list('Length:int; Substring(početak, duljina):string; Substring(početak):string; IndexOf(tekst):int; Contains(string):bool; StartsWith(string):bool; EndsWith(string):bool; Replace(staro, novo):string; Split(znak):string[]; ToUpper():string; ToLower():string; Trim():string; CompareTo(string):int; Equals(string):bool; ToCharArray():char[]'),
      arr: list('Length:int; Sum():T; Max():T; Min():T; Average():double; Count(uvjet):int; ToList():List<T>'),
      map: list('Add(K, V); ContainsKey(K):bool; TryAdd(K, V):bool; Remove(K):bool; Count:int; Clear(); Keys:List<K>; Values:List<V>; GetValueOrDefault(K):V; GetValueOrDefault(K, V):V; TryGetValue(K, out V x):bool => TryGetValue(?, out var ?)'),
      set: list('Add(T):bool; Contains(T):bool; Remove(T):bool; Count:int; Clear(); Min:T; Max:T; UnionWith(skup); IntersectWith(skup); ExceptWith(skup)'),
      kv: list('Key:K; Value:V'),
      mat: list('GetLength(0):int => GetLength(0); GetLength(1):int => GetLength(1)'),
      vec: list('Count:int; Add(T); Insert(i, T); RemoveAt(i); Remove(T); Contains(T):bool; IndexOf(T):int; Clear(); Sort(); Sort(usporedba); Reverse(); AddRange(kolekcija); InsertRange(i, kolekcija); RemoveRange(i, koliko); RemoveAll(uvjet); GetRange(i, koliko):List<T>; Sum():T; Max():T; Min():T; Average():double; ToArray():T[]')
    },
    js: {
      string: list('length:number; charAt(i):string; substring(od, do):string; slice(od, do):string; indexOf(tekst):number; lastIndexOf(tekst):number; includes(tekst):boolean; startsWith(tekst):boolean; endsWith(tekst):boolean; replace(staro, novo):string; replaceAll(staro, novo):string; split(razdvajač):Array<string>; toUpperCase():string; toLowerCase():string; trim():string; repeat(n):string; padStart(n, znak):string; padEnd(n, znak):string; charCodeAt(i):number'),
      vec: list('length:number; push(T):number; pop():T; shift():T; unshift(T):number; splice(od, koliko):Array<T>; slice(od, do):Array<T>; indexOf(T):number; includes(T):boolean; sort(usporedba):Array<T>; reverse():Array<T>; join(razdvajač):string; map(funkcija):Array; filter(uvjet):Array<T>; reduce(funkcija, početno); forEach(funkcija); find(uvjet):T; findIndex(uvjet):number; some(uvjet):boolean; every(uvjet):boolean; concat(polje):Array<T>; fill(T):Array<T>'),
      map: list('set(K, V); get(K):V; has(K):boolean; delete(K):boolean; size:number; clear(); keys(); values(); entries(); forEach(funkcija)'),
      set: list('add(T); has(T):boolean; delete(T):boolean; size:number; clear(); values(); forEach(funkcija)'),
      num: list('toFixed(decimale):string; toString():string')
    },
    py: {
      string: list('upper():str; lower():str; strip():str; split():list<str>; split(razdvajač):list<str>; join(lista):str; replace(staro, novo):str; find(tekst):int; index(tekst):int; count(tekst):int; startswith(tekst):bool; endswith(tekst):bool; isdigit():bool; isalpha():bool; isupper():bool; islower():bool; isalnum():bool; capitalize():str; title():str; rstrip():str; lstrip():str; zfill(n):str; format(...):str'),
      vec: list('append(T); insert(i, T); pop():T; pop(i):T; remove(T); index(T):int; count(T):int; sort(); sort(key=?) => sort(key=?); reverse(); extend(lista); clear(); copy():list<T>'),
      map: list('keys():list<K>; values():list<V>; items(); get(K, zadano):V; pop(K):V; update(dict); clear(); copy():dict<K, V>'),
      set: list('add(T); remove(T); discard(T); pop():T; union(set):set<T>; intersection(set):set<T>; difference(set):set<T>; clear()'),
      tuple: list('count(T):int; index(T):int'),
      file: list('read():str; read(n):str; readline():str; readlines():list<str>; write(tekst):int; writelines(lista); close(); seek(položaj); tell():int')
    }
  };
  // imena klasa s funkcijama: Math., Arrays., Console. …
  const pr = (n, args) => ({ n, args, ty: '', ins: n + '(?);' });
  const STAT = {
    java: {
      System: [pr('out.println', 'Object'), pr('out.print', 'Object'), ...list('exit(kod); lineSeparator():String')],
      Files: list('readString(Path):String; readAllLines(Path):List<String>; writeString(Path, tekst); write(Path, lista); lines(Path); exists(Path):boolean; delete(Path); copy(Path, Path); move(Path, Path); size(Path):long; newBufferedReader(Path):BufferedReader; newBufferedWriter(Path):BufferedWriter'), Path: list('of(naziv):Path'), Paths: list('get(naziv):Path'),
      Math: list('sqrt(double):double; pow(double, double):double; abs(x):double; max(a, b):double; min(a, b):double; floor(double):double; ceil(double):double; round(double):long; random():double; sin(double):double; cos(double):double; log(double):double; PI:double; E:double'),
      Arrays: list('sort(polje); toString(polje):String; fill(polje, x); copyOf(polje, n); asList(...); stream(polje)'),
      Collections: list('sort(lista); reverse(lista); max(lista); min(lista); swap(lista, i, j); frequency(lista, x):int'),
      Integer: list('parseInt(String):int; MAX_VALUE:int; MIN_VALUE:int; compare(a, b):int; toString(int):String'),
      Double: list('parseDouble(String):double; compare(a, b):int'), String: list('valueOf(x):String; format(format, ...):String; join(razdvajač, lista):String')
    },
    cs: {
      Console: [pr('WriteLine', 'object'), pr('Write', 'object'), ...list('ReadLine():string')],
      File: list('ReadAllText(naziv):string; ReadAllLines(naziv):string[]; ReadLines(naziv):string[]; WriteAllText(naziv, tekst); WriteAllLines(naziv, polje); AppendAllText(naziv, tekst); AppendAllLines(naziv, polje); OpenText(naziv):StreamReader; CreateText(naziv):StreamWriter; AppendText(naziv):StreamWriter; Exists(naziv):bool; Delete(naziv); Copy(naziv, novi); Move(naziv, novi)'), Environment: list('NewLine:string; Exit(kod)'),
      Math: list('Sqrt(double):double; Pow(double, double):double; Abs(x):double; Max(a, b):double; Min(a, b):double; Floor(double):double; Ceiling(double):double; Round(double, decimale):double; Sin(double):double; Cos(double):double; Log(double):double; PI:double; E:double'),
      Array: list('Sort(polje); Reverse(polje); Fill(polje, x); Resize(polje, n) => Resize(ref ?, ?)'),
      char: list('IsDigit(char):bool; IsLetter(char):bool; IsLetterOrDigit(char):bool; IsWhiteSpace(char):bool; IsUpper(char):bool; IsLower(char):bool; ToUpper(char):char; ToLower(char):char'),
      int: list('Parse(string):int; MaxValue:int; MinValue:int'), double: list('Parse(string):double'), string: list('Join(razdvajač, polje):string; IsNullOrEmpty(string):bool; Compare(a, b):int')
    },
    js: {
      fs: list("readFileSync(naziv, 'utf8'):string; writeFileSync(naziv, tekst); appendFileSync(naziv, tekst); existsSync(naziv):boolean; unlinkSync(naziv); renameSync(staro, novo); copyFileSync(izvor, odredište); openSync(naziv, 'w'):number; writeSync(datoteka, tekst); closeSync(datoteka); statSync(naziv)"),
      console: [pr('log', '...')],
      Math: list('sqrt(x):number; pow(x, n):number; abs(x):number; max(...):number; min(...):number; floor(x):number; ceil(x):number; round(x):number; trunc(x):number; random():number; sin(x):number; cos(x):number; log(x):number; PI:number; E:number'),
      Number: list('isInteger(x):boolean; parseInt(tekst):number; parseFloat(tekst):number; MAX_SAFE_INTEGER:number'), Array: list('from(x):Array; isArray(x):boolean'), Object: list('keys(objekt):Array<string>; values(objekt):Array; entries(objekt):Array')
    },
    py: {
      math: list('sqrt(x):float; floor(x):int; ceil(x):int; pow(x, y):float; fabs(x):float; sin(x):float; cos(x):float; log(x):float; gcd(a, b):int; factorial(n):int; pi:float; inf:float'),
      random: list('randint(a, b):int; random():float; choice(lista); shuffle(lista); uniform(a, b):float; seed(x)')
    }
  };

  /* ---------- kod bez komentara i sadržaja nizova, iste duljine ---------- */
  function mask(s, lang) {
    if (lang === 'cs') s = s.replace(/\busing(?=\s+(?:var|StreamReader|StreamWriter)\s+\w+\s*=)/g, '     ');
    const re = lang === 'py' ? /#.*|("""|''')[\s\S]*?(?:\1|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?/g : /\/\/.*|\/\*[\s\S]*?(?:\*\/|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`(?:[^`\\]|\\.)*`?/g;
    return s.replace(re, m => /^["'`]/.test(m) && m.length > 1 ? m[0] + m.slice(1, -1).replace(/[^\n]/g, '\u00a7') + m.slice(-1) : m.replace(/[^\n]/g, ' '));
  }
  const OPEN = '([{', CLOSE = ')]}';
  const endOf = (s, i) => { let d = 0; for (; i < s.length; i++) { if (OPEN.includes(s[i])) d++; else if (CLOSE.includes(s[i]) && --d === 0) return i; } return s.length; };
  const startOf = (s, i) => { let d = 0; for (; i >= 0; i--) { if (CLOSE.includes(s[i])) d++; else if (OPEN.includes(s[i]) && --d === 0) return i; } return -1; };
  // početak izraza koji završava prije i: a, a.b, v[i], f(x), p->x, (*p)
  function recv(m, i) {
    for (;;) {
      while (i > 0 && /[)\]]/.test(m[i - 1])) { const a = startOf(m, i - 1); if (a < 0) return i; i = a; }
      if (i > 0 && /["'`]/.test(m[i - 1])) { const a = m.lastIndexOf(m[i - 1], i - 2); return a < 0 ? i : a; }
      while (i > 0 && IDC.test(m[i - 1])) i--;
      const w = /(?:\.|->)$/.exec(m.slice(Math.max(0, i - 2), i)); if (!w) break;
      i -= w[0].length;
    }
    const n = /(?:^|[^\p{L}\p{N}_$])(new\s+)$/u.exec(m.slice(Math.max(0, i - 12), i));
    return n ? i - n[1].length : i;
  }

  /* ---------- tipovi ---------- */
  const TY = '(?:\\([^()=;]*\\)|' + ID + '(?:(?:\\.|::)' + ID + ')*)(?:\\s*<[^;(){}=]*>)?(?:\\s*\\[[\\s,]*\\])*';
  const MOD = '(?:(?:const|static|final|public|private|protected|internal|readonly|struct|unsigned|signed|ref|out|in|konst)\\s+)*';
  const NOT = new Set('return else case delete throw goto using namespace typedef new cout cin if while for switch do include define class struct yield await import from package and or not in is izlaz ispis ulaz vrati obriši ako dok inače onda činiti function def print operator enum'.split(' '));
  const clean = t => t.replace(new RegExp('^' + MOD, 'u'), '').replace(/\bconst\b|\bstd::/g, '').replace(/\s*&\s*$/, '').replace(/\s+([*\[<>,])/g, '$1').trim();
  const targs = t => { const i = t.indexOf('<'), j = t.lastIndexOf('>'); return i < 0 ? [] : splitTop(t.slice(i + 1, j)); };

  function env(lang, src, pos) {
    const M = mask(src, lang), C = /^(c|cpp|cs|java|ps)$/.test(lang), S = new Map(), F = new Map(), SM = new Map(); let KC = null;
    let deep = 0;
    /* strukture i klase: ime → [{ n, ty, args }] */
    const fnArgs = s => splitTop(s).map(p => p.replace(/=.*$/, '').trim()).filter(p => p && p !== 'void');
    const argTy = p => C ? p.replace(new RegExp('\\s*([*&]*)\\s*' + ID + '\\s*((?:\\[[^\\]]*\\])*)$', 'u'), '$1$2').trim() || p : p.replace(/\s*:.*$/, '');
    const body = (name, b, at) => {
      const out = [], base = [];
      // tijela metoda, inicijalizatora i ugniježđenih blokova se preskaču
      let d = 0, flat = '';
      for (const h of b) { if (h === '{') { if (!d) flat += '{'; d++; } else if (h === '}') { d--; if (!d) flat += '}\u0001'; } else flat += d ? (h === '\n' ? '\n' : ' ') : h; }
      for (let st of flat.split(/[;\u0001]/)) {
        st = st.replace(/^\s*(?:(?:public|private|protected)\s*:\s*)+/, '').replace(/^\s*@\w+/, '').replace(/^\s*\}/, '').trim(); if (!st) continue;
        if (/^(?:(?:public|private|protected|static)\s+)*(?:(?:class|struct|struktura)\b[^;]*\{|(?:enum|interface|using|typedef)\b)/.test(st)) continue;
        let m = new RegExp('^' + MOD + '(' + TY + '\\s*[*&]*)\\s*(' + ID + ')\\s*\\(([^()]*)\\)', 'u').exec(st);
        if (m && !/^\s*$/.test(m[1])) { if (!/\bstatic\b/.test(st)) base.push({ n: m[2], ty: clean(m[1]) === 'void' ? '' : clean(m[1]), args: fnArgs(m[3]).map(argTy).join(', ') }); continue; }
        if (/^[^=]*\(/.test(st.replace(/^\([^()]*\)/, ''))) continue; // konstruktor
        if ((m = new RegExp('^' + MOD + '(' + TY + ')([\\s*&]+)(.+)$', 'su').exec(st)) && !NOT.has(m[1].split(/[\s<\[]/)[0]))
          for (const v of splitTop(m[3])) { const k = new RegExp('^([*&\\s]*)(' + ID + ')\\s*((?:\\[[^\\]]*\\])*)', 'u').exec(v); if (k) out.push({ n: k[2], ty: clean(m[1]) + (k === null ? '' : (v === splitTop(m[3])[0] ? m[2].replace(/[\s&]/g, '') : '') + k[1].replace(/[\s&]/g, '')) + '[]'.repeat((k[3].match(/\[/g) || []).length), args: null }); }
      }
      S.set(name, out.concat(base));
    };
    if (C) {
      for (const m of M.matchAll(new RegExp('(?<![\\p{L}\\p{N}_])(typedef\\s+)?(?:struct|class|struktura|record)(?:\\s+struct)?\\b\\s*(' + ID + ')?\\s*(\\(([^()]*)\\))?[^;{}()]*(?=[{;])', 'gu'))) {
        const a = m.index + m[0].length;
        if (m[3] && m[2]) S.set(m[2], fnArgs(m[4]).map(p => { const k = new RegExp('^(.*?)\\s+(' + ID + ')$', 'u').exec(p); return k && { n: lang === 'java' ? k[2] : k[2], ty: clean(k[1]), args: lang === 'java' ? '' : null }; }).filter(Boolean));
        if (M[a] !== '{') continue;
        const e = endOf(M, a), t = m[1] || !m[2] ? new RegExp('^\\s*(' + ID + ')\\s*;', 'u').exec(M.slice(e + 1)) : null;
        for (const n of [m[2], t && t[1]]) if (n && !S.has(n)) body(n, M.slice(a + 1, e));
      }
      for (const m of M.matchAll(new RegExp('\\btypedef\\s+(?:struct\\s+)?(' + TY + ')\\s*(\\**)\\s*(' + ID + ')\\s*;', 'gu'))) if (S.has(m[1]) && !m[2] && !S.has(m[3])) S.set(m[3], S.get(m[1]));
      for (const m of M.matchAll(new RegExp('(?:^|[;{}\\n]|funkcija|potprogram)\\s*' + MOD + '(' + TY + '\\s*[*&]*)\\s*(?<![\\p{L}\\p{N}_])(' + ID + ')\\s*\\([^()]*\\)\\s*\\{', 'gu'))) if (!NOT.has(m[1].trim()) && !NOT.has(m[2])) F.set(m[2], clean(m[1]));
      // klase: privatni članovi nude se samo u metodama te klase
      const TM = /^(cpp|ps)$/.test(lang) && self.ZPred ? self.ZPred.mask(src, lang) : null, KS0 = TM ? TM.code : src;
      // ugniježđeni tipovi i nabrajanja: parser klasa ih ne vidi, a nude se iza Klasa::
      let KS = KS0, UG = null; if (/^(cpp|ps)$/.test(lang) && self.ZUgn) try { UG = self.ZUgn.scan(self.ZUgn.src(KS0), lang === 'ps' ? 'pseudo' : lang); for (const q of [...UG.E, ...UG.C.filter(c => c.out)]) KS = KS.slice(0, q.s) + KS.slice(q.s, q.e).replace(/[^\n]/g, ' ') + KS.slice(q.e); } catch (e) { UG = null; }
      if (/^(cpp|ps)$/.test(lang) && self.ZKlase && self.ZKlase.has(KS, lang)) try {
        const KP = self.ZKlase.parse(KS, lang === 'ps' ? 'pseudo' : lang); KC = q => { for (const c of KP.C.values()) { if (q > c.a && q < c.end) return c.n; for (const m of [...c.cts, c.dtor, ...c.M]) if (m && m.out && q > m.out.a && q < m.out.e) return c.n; } return ''; };
        const w = KC(pos); for (const c of KP.C.values()) { const CH = [], up = n => { const L = [], go = x => { if (!x || L.includes(x)) return; L.push(x); for (const b of [x.base, ...(x.base2 || [])]) if (b) go(KP.C.get(b.n)); }; go(KP.C.get(n)); return L; }, wc = up(w), frd = (c.frc || []).includes(w); CH.push(...up(c.n)); const OW = new Map(CH.flatMap(b => [...b.F, ...b.SF, ...b.M].map(x => [x, b]))), ok = x => x.acc === 'public' || w === OW.get(x).n || x.acc === 'protected' && wc.includes(OW.get(x)) || frd && OW.get(x) === c, all = g => { const R = [], sn = new Set(); for (const b of CH) { const L = b[g].filter(x => !x.op && !sn.has(x.n)); L.forEach(x => sn.add(x.n)); R.unshift(...L); } return R.filter(ok); }, cp = p => (p.ty + ' ' + p.n + (p.def === undefined ? '' : ' = ' + p.def)).replace(/\s+/g, ' '), ff = f => ({ n: f.n, ty: f.ty.replace(/(?<![\p{L}])(?:static|inline)\s+/gu, '') + '*'.repeat(f.p) + '[]'.repeat(f.dm), args: null }), mm = m => ({ n: m.n, ty: m.ret === 'void' ? '' : m.ret, args: m.P.map(cp).join(', ') }), ps = lang === 'ps';
          SM.set(c.n, { w: w === c.n, st: [...all('SF').map(ff), ...all('M').filter(m => m.st).map(mm)], out: ps ? [] : [...c.SF.filter(f => !f.out).map(ff), ...[...c.cts, ...(c.dtor ? [c.dtor] : []), ...c.M].filter(m => !m.out && m.proto).map(m => ({ ...mm(m), n: m.dt ? '~' + c.n : m.ct ? c.n : m.n, args: m.P.map(p => (p.ty + ' ' + p.n).replace(/\s+/g, ' ')).join(', ') }))] }); S.set(c.n, [...all('F').map(ff), ...all('M').map(mm)]); }
      } catch (e) { }
      if (UG) { const put = (n, x) => { if (!SM.has(n)) SM.set(n, { w: false, st: [], out: [] }); const z = SM.get(n); if (z.w || x.acc !== 'private') z.st.push(x); }; for (const q of UG.E) { const K = q.body.split(',').map(k => k.split('=')[0].trim()).filter(Boolean); if (q.n && (q.cl || !q.out)) K.forEach(k => put(q.n, { n: k, ty: q.n, args: null, own: true })); if (q.out) { if (!q.cl) K.forEach(k => put(q.out.n, { n: k, ty: q.n, args: null, acc: q.acc, own: true })); if (q.n) put(q.out.n, { n: q.n, ty: 'enum', args: null, acc: q.acc, own: true }); } } for (const q of UG.C) if (q.out) put(q.out.n, { n: q.n, ty: q.kw, args: null, acc: q.acc, own: true }); }
    } else if (lang === 'js') {
      for (const m of M.matchAll(new RegExp('\\bclass\\s+(' + ID + ')(?:\\s+extends\\s+(' + ID + '))?\\s*\\{', 'gu'))) {
        const a = m.index + m[0].length - 1, b = M.slice(a + 1, endOf(M, a)), src0 = src.slice(a + 1), out = [...(m[2] && S.get(m[2]) || [])], add = x => { if (!out.some(y => y.n === x.n)) out.push(x); };
        // zadane vrijednosti parametara konstruktora daju tip podatka: constructor(ime = "", b = 0)
        const cp = /\bconstructor\s*\(([^()]*)\)/.exec(b), dv = new Map(); if (cp) for (const p of splitTop(src0.slice(cp.index, cp.index + cp[0].length).replace(/^[^(]*\(|\)$/g, ''))) { const k = /^([\w$]+)\s*=\s*(.+)$/.exec(p); if (k) dv.set(k[1], k[2]); }
        for (const x of b.matchAll(new RegExp('\\bthis\\.(' + ID + ')\\s*=(?!=)\\s*([^;\\n]*)', 'gu'))) { const v = src0.slice(x.index + x[0].length - x[2].length, x.index + x[0].length); add({ n: x[1], ex: dv.get(v.trim()) || v, ty: '', args: null }); }
        let d = 0; for (const ln of b.split('\n')) { const k = !d && /^\s*(?:async\s+|get\s+)?([\w$]+)\s*\(([^()]*)\)\s*\{/.exec(ln); if (k && k[1] !== 'constructor') add(/^\s*get\s/.test(ln) ? { n: k[1], ty: '', args: null } : { n: k[1], ty: '', args: fnArgs(k[2]).join(', ') }); const p = !d && /^\s*([\w$]+)\s*(?:=\s*([^;]*))?;/.exec(ln); if (p) add({ n: p[1], ex: p[2] || '', ty: '', args: null }); for (const h of ln) if (h === '{') d++; else if (h === '}') d--; }
        S.set(m[1], out);
      }
      for (const m of M.matchAll(new RegExp('\\bfunction\\s+(' + ID + ')\\s*\\(', 'gu'))) { const o = M.indexOf('{', m.index), b = o < 0 ? '' : src.slice(o, endOf(M, o)), r = /\breturn\s+([^;\n]+)/.exec(b); F.set(m[1], r ? '=' + r[1] : ''); }
    } else if (lang === 'py') {
      const L = M.split('\n'); let off = 0; const starts = L.map(l => { const o = off; off += l.length + 1; return o; });
      const block = i => { const n = L[i].match(/^\s*/)[0].length; let j = i + 1; while (j < L.length && (!L[j].trim() || L[j].match(/^\s*/)[0].length > n)) j++; return j; };
      L.forEach((l, i) => {
        let m;
        if ((m = /^\s*class\s+(\w+)\s*(?:\(([^)]*)\))?\s*:/u.exec(l))) {
          const e = block(i), out = (m[2] || '').split(',').flatMap(b => S.get(b.trim()) || []).filter((x, i, A) => A.findIndex(y => y.n === x.n) === i), add = x => { if (!out.some(y => y.n === x.n)) out.push(x); }, n1 = (L.slice(i + 1, e).find(x => x.trim()) || '').match(/^\s*/)[0].length, dv = new Map(), post = [];
          for (let j = i + 1; j < e; j++) {
            const ln = L[j], full = src.slice(starts[j], starts[j] + ln.length); let k;
            if (ln.match(/^\s*/)[0].length === n1) {
              if ((k = /^\s*([\p{L}_][\p{L}\p{N}_]*)\s*(?::\s*([^=]+?))?\s*(?:=\s*(.+))?$/u.exec(full)) && (k[2] || k[3])) add({ n: k[1], ty: k[2] ? pyT(k[2]) : '', ex: k[2] ? '' : k[3], args: null });
              if ((k = /^\s*def\s+([\p{L}\p{N}_]+)\s*\(([^)]*)\)/u.exec(full))) { if (k[1] === '__init__') for (const p of splitTop(k[2])) { const z = /^([\p{L}\p{N}_]+)\s*(?::\s*([^=]+?))?\s*(?:=\s*(.+))?$/u.exec(p); if (z) dv.set(z[1], z); } if (!/^__/.test(k[1])) post.push({ n: k[1], ty: '', args: splitTop(k[2]).slice(1).map(p => p.replace(/\s*[:=].*$/, '')).join(', ') }); }
            }
            for (const x of full.matchAll(/\bself\.([\p{L}_][\p{L}\p{N}_]*)\s*(?::\s*([^=]+?))?\s*=(?!=)\s*(.+)$/gu)) { const z = dv.get(x[3].trim()); add({ n: x[1], ty: x[2] ? pyT(x[2]) : z && z[2] ? pyT(z[2]) : '', ex: z ? z[3] || '' : x[3], args: null }); }
          }
          post.forEach(add); S.set(m[1], out);
        } else if ((m = /^def\s+(\w+)\s*\([^)]*\)\s*(?:->\s*([^:]+))?:/u.exec(l))) {
          const e = block(i), r = src.slice(starts[i], e < L.length ? starts[e] : src.length).match(/\n[ \t]+return[ \t]+([^\n]+)/); F.set(m[1], m[2] ? pyT(m[2]) : r ? '=' + r[1] : '');
        }
      });
    }
    function pyT(t) { t = t.trim().replace(/^["']|["']$/g, ''); const m = /^(list|List|dict|Dict|set|Set|tuple|Tuple)\[(.*)\]$/.exec(t); return m ? m[1].toLowerCase() + '<' + splitTop(m[2]).map(pyT).join(', ') + '>' : t.replace(/\s*\|\s*None$/, '').replace(/^Optional\[(.*)\]$/, '$1'); }

    /* deklaracija imena vidljiva na mjestu p (traži se unatrag; zatvoreni blokovi se preskaču) */
    const visible = (a, p) => {
      let d = 0; for (let i = a; i < p; i++) {
        if (OPEN.includes(M[i])) d++;
        else if (CLOSE.includes(M[i]) && --d < 0) {
          if (M[i] !== ')') return false;
          // parametar ili zaglavlje petlje: vrijedi do kraja bloka iza zagrade
          d = 0; const q = /^\)\s*(?:const\s*|=>\s*|->\s*)?/.exec(M.slice(i, p))[0].length + i;
          if (M[q] === '{') { const e = endOf(M, q); if (e < p) return false; } else { const e = M.indexOf(';', q); if (e >= 0 && e < p) return false; }
          return true;
        }
      }
      return true;
    };
    function varT(n, p) {
      if (deep > 12) return '';
      if (C) {
        const re = new RegExp('(?<![\\p{L}\\p{N}_$.])' + n.replace(/\$/g, '\\$') + '(?![\\p{L}\\p{N}_$])', 'gu'), at = [...M.matchAll(re)].map(x => x.index);
        for (const a of at.filter(x => x < p).reverse().concat(at.filter(x => x > p && !/[{(]/.test(M.slice(0, x).replace(/\{[^{}]*\}/g, '').slice(-1))))) {
          if (a < p && !visible(a, p)) continue;
          // dio naredbe ispred imena: od ; { } ili ( ili , na razini 0
          let i = a - 1, d = 0, ang = 0; for (; i >= 0; i--) { const h = M[i]; if (h === '>' && M[i - 1] !== '-') ang++; else if (h === '<') ang--; else if (')]'.includes(h)) d++; else if ('(['.includes(h)) { if (!d) break; d--; } else if (!d && (';{}'.includes(h) || h === '\n' && lang === 'ps' || h === ',' && ang <= 0 || h === ':' && M[i - 1] !== ':' && M[i + 1] !== ':')) break; }
          let pre = M.slice(i + 1, a), m;
          const dims = ((/^\s*((?:\[[^\]]*\]\s*)+)/.exec(M.slice(a + n.length)) || ['', ''])[1].match(/\[/g) || []).length;
          const fin = (t, st) => {
            t = clean(t) + st.replace(/[\s&]/g, '');
            if (/^(auto|var)\b/.test(t)) {
              const rest = M.slice(a + n.length); let k;
              if ((k = /^\s*=\s*/.exec(rest))) { const b = a + n.length + k[0].length; return typeAt(b, stop(b)); }
              if ((k = /^\s*(?::|in\b)\s*/.exec(rest))) { const b = a + n.length + k[0].length; return elemL(typeAt(b, stop(b))); }
              return '';
            }
            return t + '[]'.repeat(dims);
          };
          if ((m = new RegExp('^\\s*(?:(?:funkcija|potprogram)\\s+)?' + MOD + '(' + TY + ')(\\s*[*&]+\\s*|\\s+)$', 'u').exec(pre)) && !NOT.has(m[1].split(/[\s<\[]/)[0])) return fin(m[1], m[2]);
          if (M[i] === ',' ) { // int a, *b
            let j = i, e = 0; for (; j >= 0; j--) { const h = M[j]; if (CLOSE.includes(h)) e++; else if (OPEN.includes(h)) { if (!e) break; e--; } else if (!e && h === ';' || !e && h === '\n' && lang === 'ps') break; }
            if ((m = new RegExp('^\\s*' + MOD + '(' + TY + ')\\s*[*&\\s]\\s*[*&]*' + ID, 'u').exec(M.slice(j + 1, i))) && /^[\s*&]*$/.test(pre) && !NOT.has(m[1].split(/[\s<\[]/)[0]) && M[j] !== '(') return fin(m[1], pre);
          }
          // struct A { … } a, b[3];
          if (/^[\s*]*$/.test(pre) && /[},]/.test(M[i] || '')) {
            let j = i, e = 0; for (; j >= 0; j--) { const h = M[j]; if (h === ']' || h === ')') e++; else if (h === '[' || h === '(') { if (!e) break; e--; } else if (!e && ';{}'.includes(h)) break; }
            if (M[j] === '}' && (m = new RegExp('\\b(?:struct|class)\\s+(' + ID + ')[^;{}()]*$', 'u').exec(M.slice(0, startOf(M, j))))) return fin(m[1], pre);
          }
          // za svaki x u v činiti
          if (lang === 'ps' && /(?<![\p{L}])za\s+svaki\s+$/u.test(pre.slice(-14)) && (m = /^\s*u\s+(.+?)\s+(?:činiti|ciniti|čini)/u.exec(M.slice(a + n.length)))) { const b = a + n.length + m[0].indexOf(m[1]); m[1] = m[1].replace(/\s+silazno$/i, ''); return elemL(typeAt(b, b + m[1].length)); }
        }
        return '';
      }
      const E = n.replace(/\$/g, '\\$'), hits = [];
      // tip elementa prazne liste: iz a.append(x) / a.push(x)
      const fill = t => { if (!/^(list|Array)$/.test(t)) return t; const k = new RegExp('(?<![\\w.])' + E + '\\s*\\.\\s*(?:append|push)\\s*\\(').exec(M); if (!k) return t; const b = k.index + k[0].length, x = typeAt(b, endOf(M, b - 1)); return x ? t + '<' + x + '>' : t; };
      if (lang === 'py') {
        for (const m of M.matchAll(new RegExp('^([ \\t]*)(?:[\\w, ]+,\\s*)?' + E + '\\s*(?::\\s*([^=\\n]+?)\\s*)?=(?!=)\\s*([^\\n]*)', 'gmu'))) hits.push([m.index, () => m[2] ? pyT(m[2]) : /,/.test(m[0].slice(0, m[0].indexOf('='))) ? '' : typeAt(m.index + m[0].length - m[3].length, m.index + m[0].length)]);
        for (const m of M.matchAll(new RegExp('\\bwith\\s+(open\\s*\\([^\\n]*\\))\\s+as\\s+' + E + '(?!\\w)', 'gu'))) hits.push([m.index, () => 'file']);
        for (const m of M.matchAll(new RegExp('\\bfor\\s+' + E + '\\s+in\\s+([^:\\n]+)', 'gu'))) hits.push([m.index, () => { let e = m.index + m[0].length; const b = e - m[1].length; const cl = m[1].search(/\s+if\s/); if (cl >= 0) e = b + cl; const k = /^\s*\w+\s*\([^)]*\)|^[^)\]]*/.exec(M.slice(b, e)); return elem(typeAt(b, b + k[0].length)); }]);
        for (const m of M.matchAll(/^[ \t]*def\s+(\w+)\s*\(([^)]*)\)/gmu)) param(m, m[2], m[1], m.index);
      } else {
        for (const m of M.matchAll(new RegExp('(?<![\\w$.])' + E + '\\s*=(?![=>])\\s*', 'gu'))) hits.push([m.index, () => { const b = m.index + m[0].length; return typeAt(b, stop(b)); }]);
        for (const m of M.matchAll(new RegExp('\\b(?:const|let|var)\\s+' + E + '\\s+of\\s+', 'gu'))) hits.push([m.index, () => { const b = m.index + m[0].length; return elem(typeAt(b, stop(b))); }]);
        for (const m of M.matchAll(/\bfunction\s+([\w$]+)\s*\(([^()]*)\)/g)) param(m, m[2], m[1], m.index);
      }
      // parametar: zapisani tip ili tip argumenta iz prvog poziva
      function param(m, ps, f, i0) {
        const P = splitTop(ps), k = P.findIndex(x => new RegExp('^' + E + '(?![\\w$])', 'u').test(x)); if (k < 0) return;
        const end = lang === 'py' ? (() => { const z = /\n(?=[^\s#])/.exec(M.slice(i0 + m[0].length)); return z ? i0 + m[0].length + z.index : M.length; })() : endOf(M, M.indexOf('{', i0 + m[0].length));
        if (p > end + 1 || p < i0) return;
        hits.push([i0, () => {
          const an = /:\s*([^=]+)/.exec(P[k]); if (an) return pyT(an[1]);
          for (const c of M.matchAll(new RegExp('(?<![\\w$.]|def |function )' + f.replace(/\$/g, '\\$') + '\\s*\\(', 'gu'))) { const b = c.index + c[0].length, e = endOf(M, b - 1); let q = b, d = 0, z = 0, a0 = b; for (; q <= e; q++) { if (q === e || (M[q] === ',' && !d)) { if (z === k && !(p >= a0 && p <= q)) { const t = typeAt(a0, q); if (t) return t; } z++; a0 = q + 1; } else if (OPEN.includes(M[q])) d++; else if (CLOSE.includes(M[q])) d--; } }
          return '';
        }]);
      }
      hits.sort((a, b) => a[0] - b[0]);
      for (const h of hits.filter(x => x[0] < p).reverse().concat(hits.filter(x => x[0] >= p))) { const t = h[1](); if (t) return fill(t); }
      return '';
    }
    // kraj izraza koji počinje na b
    function stop(b) { let d = 0, ang = 0; for (let i = b; i < M.length; i++) { const h = M[i]; if (OPEN.includes(h)) d++; else if (CLOSE.includes(h)) { if (!d) return i; d--; } else if (!d && (h === ';' || h === '\n')) return i; else if (!d && h === ',' && !ang) return i; else if (h === '<' && /[A-Za-z_]$/.test(M.slice(0, i)) && /^<[\w\s<>,*\[\].:]*>\s*[({[]/.test(M.slice(i, i + 80))) ang++; else if (h === '>' && ang) ang--; } return M.length; }
    // struktura/klasa u kojoj je mjesto p (this, self)
    function thisT(p) {
      if (KC) return KC(p);
      if (lang === 'py') { let r = ''; for (const m of M.slice(0, p).matchAll(/^\s*class\s+(\w+)/gmu)) r = m[1]; return r; }
      let r = ''; for (const m of M.matchAll(new RegExp('\\b(?:class|struct)\\s+(' + ID + ')[^;{}()]*\\{', 'gu'))) { const a = m.index + m[0].length - 1; if (a < p && endOf(M, a) >= p) r = m[1]; }
      return r;
    }
    const elem = t => {
      if (!t) return ''; if (/\[[\s,]*\]$/.test(t)) return t.replace(/\[[\s,]*\]$/, ''); if (/\*$/.test(t)) return t.slice(0, -1);
      if (/^(string|str|String)$/.test(t)) return lang === 'js' ? 'string' : lang === 'py' ? 'str' : 'char';
      const A = targs(t); return /^(dict|HashMap|Map|TreeMap|LinkedHashMap|map|unordered_map|mapa|Dictionary|SortedDictionary)\b/.test(t) && lang !== 'py' ? (lang === 'js' ? '' : A[1] || '') : A[0] || '';
    };
    // element petlje: za mapu je to par ključa i vrijednosti
    const elemL = t => { const q = /^(?:map|unordered_map|mapa|Dictionary|SortedDictionary)\s*</.test(t || '') && targs(t); return q ? (lang === 'cpp' ? 'pair' : lang === 'ps' ? 'element_mape' : 'KeyValuePair') + '<' + q[0] + ', ' + q[1] + '>' : elem(t); };
    // vrsta tipa → tablica članova i zamjene T, K, V
    function fam(t) {
      const A = targs(t), h = t.replace(/[<\[(].*$/s, '').trim(), F0 = TAB[lang] || {};
      if (/\[\s*,[\s,]*\]$/.test(t)) return [F0.mat, {}];
      if (/\[\s*\]$/.test(t)) return [/^(java|cs)$/.test(lang) ? F0.arr : null, { T: elem(t) }];
      if (/\*$/.test(t)) return [null, {}];
      if (S.has(h)) return ['S', h];
      if (/^(string|String|str)$/.test(h)) return [F0.string, {}];
      if (h === 'forward_list' && lang === 'cpp') return [F0.fli, { T: A[0] }];
      if (lang === 'cpp') { const k = { stack: 'stk', queue: 'que', priority_queue: 'prq', deque: 'deq', multiset: 'mst' }[h]; if (k) return [F0[k], { T: A[0] }]; if (h === 'multimap') return [F0.mmp, { K: A[0], V: A[1] }]; }
      if (h === 'list' && lang === 'cpp') return [F0.lis, { T: A[0] }];
      if (/^(vector|vektor|ArrayList|List|LinkedList|list|Array)$/.test(h)) return [F0.vec, { T: A[0] }];
      if (h === 'array' && lang === 'cpp') return [F0.arr, { T: A[0] }];
      if (h === 'TreeMap') return [F0.tmap, { K: A[0], V: A[1] }]; if (h === 'TreeSet') return [F0.tset, { T: A[0] }]; if (h === 'element_mape') return [F0.el, { K: A[0], V: A[1] }]; if (h === 'KeyValuePair') return [F0.kv, { K: A[0], V: A[1] }];
      if (/^(HashMap|LinkedHashMap|Map|dict|map|unordered_map|mapa|Dictionary|SortedDictionary)$/.test(h)) return [F0.map, { K: A[0], V: A[1] }];
      if (/^(HashSet|LinkedHashSet|Set|set|unordered_set|skup|SortedSet)$/.test(h)) return [F0.set, { T: A[0] }];
      if (/^(pair|par|Pair|Map\.Entry|Entry|SimpleEntry)$/.test(h)) return [F0.pair, { K: A[0], V: A[1] }];
      if (h === 'datoteka') return [F0.dat, {}];
      if (lang === 'cpp' && /^(?:exception|bad_alloc|(?:runtime|range|overflow|underflow|logic|length|domain)_error|invalid_argument|out_of_range)$/.test(h) || lang === 'ps' && /^(?:greška(?:_izvođenja)?|logička_greška|neispravan_argument|izvan_raspona|preljev)$/u.test(h)) return [F0.exc, {}];
      if (h === 'Scanner') return [F0.scanner, {}]; if (h === 'istream') return [F0.cin, {}]; if (h === 'ostream') return [F0.cout, {}];
      if (lang === 'cpp' && /^[io]?fstream$/.test(h)) return [h === 'ifstream' ? F0.fin : h === 'ofstream' ? F0.fout : F0.fio, {}];
      if (h === 'file' && lang === 'py') return [F0.file, {}];
      if (lang === 'java' || lang === 'cs') {
        if (/^(BufferedReader|FileReader|InputStreamReader|StreamReader|TextReader)$/.test(h)) return [F0.freader, {}];
        if (h === 'PrintWriter') return [F0.pwriter, {}]; if (/^(BufferedWriter|FileWriter|StreamWriter|TextWriter)$/.test(h)) return [F0.fwriter, {}];
        if (/^(File|FileInfo)$/.test(h)) return [F0.file, {}]; if (/^StringBu(?:ilder|ffer)$/.test(h)) return [F0.sb, {}]; if (/^\w*Exception$/.test(h)) return [F0.exc, {}];
      }
      if (h === 'tuple' && lang === 'py') return [F0.tuple, {}];
      if (h === 'number') return [F0.num, {}];
      if (/^\(.*\)$/s.test(t) && lang === 'cs') return [splitTop(t.slice(1, -1)).map((x, i) => { const k = new RegExp('^(.*?)\\s+(' + ID + ')$', 'u').exec(x); return { n: k ? k[2] : 'Item' + (i + 1), ty: k ? k[1] : x, args: null }; }), {}];
      return [null, {}];
    }
    const sub = (s, z) => s && s.replace(/\b[TKV]\b/g, x => z[x] || x);
    function membersOf(t) {
      const [L, z] = fam(t); if (!L) return null;
      if (L === 'S') return S.get(z).map(x => ({ ...x, ty: x.ty || (x.ex ? (x.exT !== undefined ? x.exT : (x.exT = textT(x.ex))) : ''), own: true }));
      return L.map(x => ({ ...x, ty: sub(x.ty, z), args: x.args === null ? null : sub(x.args, z) }));
    }
    // tip samostalnog teksta (vrijednost podatka u klasi)
    function textT(s) { s = s.trim(); if (/^(["'`])/.test(s)) return lang === 'py' ? 'str' : 'string'; if (/^-?\d+$/.test(s)) return lang === 'py' ? 'int' : 'number'; if (/^-?\d*\.\d+$/.test(s)) return lang === 'py' ? 'float' : 'number'; if (/^(\[|list\s*\()/.test(s)) return lang === 'py' ? 'list' : 'Array'; if (/^(\{|dict\s*\()/.test(s) && lang === 'py') return 'dict'; if (/^field\s*\(\s*default_factory\s*=\s*(\w+)/.test(s)) return RegExp.$1; if (/^(True|False)$/.test(s)) return 'bool'; if (/^(true|false)$/.test(s)) return 'boolean'; const m = /^(?:new\s+)?([\p{L}_][\p{L}\p{N}_]*)\s*\(/u.exec(s); return m && (S.has(m[1]) || /^(Map|Set|set|str|int|float)$/.test(m[1])) ? m[1] : ''; }
    // tip izraza u kodu od a do b
    function typeAt(a, b) {
      if (++deep > 14) { deep--; return ''; }
      try { return typeAt0(a, b); } finally { deep--; }
    }
    function typeAt0(a, b) {
      while (a < b && /\s/.test(M[a])) a++; while (b > a && /\s/.test(M[b - 1])) b--;
      let s = M.slice(a, b), m, t = '', i = 0, st = '';
      if (!s) return '';
      if (/^[&*]+/.test(s) && !(lang === 'py' || lang === 'js')) { const k = /^[&*]\s*/.exec(s)[0]; t = typeAt(a + k.length, b); return k[0] === '&' ? t + '*' : elem(t); }
      if ((m = /^-?\d[\d.]*\w*$/.exec(s))) return lang === 'js' ? 'number' : /\./.test(s) ? (lang === 'py' ? 'float' : 'double') : 'int';
      if ((m = /^\$?(["'`])/.exec(s))) { const e = s.indexOf(m[1], m[0].length); if (e < 0) return ''; t = m[1] === "'" && C ? 'char' : lang === 'py' ? 'str' : lang === 'java' ? 'String' : lang === 'c' ? 'char*' : 'string'; i = e + 1; }
      else if ((m = /^f(["'])/.exec(s)) && lang === 'py') { const e = s.indexOf(m[1], 2); t = 'str'; i = e < 0 ? s.length : e + 1; }
      else if ((m = new RegExp('^(?:new|novi)\\s+(' + ID + '(?:\\.' + ID + ')*(?:\\s*<[^(){}\\[\\]]*(?:\\[\\][^(){}\\[\\]]*)*>)?)\\s*', 'u').exec(s))) {
        t = clean(m[1]); i = m[0].length; let dims = 0; while (s[i] === '[') { const e = endOf(s, i); dims += 1; if (/,/.test(s.slice(i, e))) { t += '[,]'; dims--; } i = e + 1; }
        if (dims) t += '[]'.repeat(dims); if (/[({]/.test(s[i] || '')) i = endOf(s, i) + 1;
        if (lang === 'cpp' || lang === 'c' || lang === 'ps') t = dims ? t.slice(0, -2) + '*' : t + '*';
        if (/<>$/.test(t)) t = t.slice(0, -2);
      }
      else if (s[0] === '[' && (lang === 'py' || lang === 'js')) {
        const e = endOf(s, 0); i = e + 1; const ins = s.slice(1, e), c = lang === 'py' && /\s+for\s/.exec(ins); let q = 0, d = 0; for (; q < ins.length; q++) { if (OPEN.includes(ins[q])) d++; else if (CLOSE.includes(ins[q])) d--; else if (ins[q] === ',' && !d) break; }
        const x = ins.trim() ? typeAt(a + 1, a + 1 + (c ? c.index : q)) : ''; t = (lang === 'py' ? 'list' : 'Array') + (x ? '<' + x + '>' : '');
      }
      else if (s[0] === '{' && lang === 'py') { i = endOf(s, 0) + 1; const ins = s.slice(1, i - 1), k = /^([^:,]+):/.exec(ins); if (!ins.trim()) t = 'dict'; else if (k) { const o = a + 1 + k[0].length; t = 'dict<' + (typeAt(a + 1, o - 1) || 'K') + ', ' + (typeAt(o, stop(o)) || 'V') + '>'; } else t = 'set<' + (typeAt(a + 1, stop(a + 1)) || 'T') + '>'; }
      else if (s[0] === '{' && lang === 'js') { const e = endOf(s, 0), n = '{…}' + a; i = e + 1; S.set(n, splitTop(src.slice(a + 1, a + e)).map(x => /^([\w$]+)\s*(?::\s*([\s\S]+))?$/.exec(x)).filter(Boolean).map(x => ({ n: x[1], ex: x[2] || '', ty: '', args: null }))); t = n; }
      else if (s[0] === '(') {
        const e = endOf(s, 0); i = e + 1;
        if ((m = new RegExp('^\\(\\s*(?:struct\\s+)?(' + TY + ')\\s*(\\**)\\s*\\)\\s*(?=[\\p{L}_(])', 'u').exec(s)) && C && lang !== 'ps') return clean(m[1]) + m[2]; // pretvorba tipa
        if (lang === 'py' && splitTop(s.slice(1, e)).length > 1) t = 'tuple'; else t = typeAt(a + 1, a + e);
      }
      else if ((m = new RegExp('^' + ID, 'u').exec(s))) {
        const n = m[0]; i = n.length;
        const tp = lang === 'cpp' && /^<[^;(){}]*>(?=\s*[({])/.exec(s.slice(i)); if (tp) i += tp[0].length;
        while (/\s/.test(s[i] || '')) i++;
        if (s[i] === '(' || (s[i] === '{' && (tp || S.has(n)))) {
          const e = endOf(s, i), ar = a + i + 1, a1 = () => typeAt(ar, a + e > ar ? Math.min(stop(ar), a + e) : ar);
          if (F.has(n)) { t = F.get(n); if (t[0] === '=') { const x = t.slice(1), p0 = src.lastIndexOf(x); t = p0 < 0 ? '' : typeAt(p0, p0 + x.length); } }
          else if (S.has(n)) t = n; else if (tp) t = n + tp[0];
          else if (lang === 'py') t = { open: 'file', input: 'str', str: 'str', int: 'int', len: 'int', float: 'float', sorted: 1, list: 1, reversed: 1, range: 'list<int>', dict: 'dict', set: 'set', tuple: 'tuple', max: 2, min: 2 }[n] || '';
          else if (lang === 'js') t = { prompt: 'string', String: 'string', Number: 'number', parseInt: 'number', parseFloat: 'number' }[n] || '';
          else if (/^(string|to_string)$/.test(n)) t = 'string'; else if (/^(max|min)$/.test(n)) t = 2;
          if (t === 1) { const x = elem(a1()); t = x ? 'list<' + x + '>' : 'list'; } else if (t === 2) { t = a1(); if (lang === 'py' && /^list/.test(t)) t = elem(t); }
          i = e + 1;
        } else if ((/^(this|self)$/.test(n) && (n === 'this' || lang === 'py') || n === 'ovaj' && lang === 'ps')) { t = thisT(a); if (t && (n === 'this' && lang === 'cpp' || n === 'ovaj')) t += '*'; }
        else if (n === 'cin' && lang === 'cpp') t = 'istream'; else if (/^(?:cout|cerr)$/.test(n) && lang === 'cpp') t = 'ostream';
        else { t = varT(n, a); if (!t && STAT[lang] && Object.prototype.hasOwnProperty.call(STAT[lang], n)) st = n; }
      } else return '';
      // nastavci: [i], .ime, ->ime, .ime(…)
      while (i < s.length) {
        if (!t && !st) return '';
        if (/\s/.test(s[i])) { i++; continue; }
        if (s[i] === '[') { const e = endOf(s, i); if (!(lang === 'py' && /:/.test(s.slice(i, e)))) { t = lang === 'py' && /^dict/.test(t) ? targs(t)[1] || '' : elem(t); } i = e + 1; continue; }
        if ((m = new RegExp('^(?:\\.|->)\\s*(' + ID + ')\\s*', 'u').exec(s.slice(i)))) {
          const arrow = s[i] === '-', L = st ? STAT[lang][st] : membersOf(arrow ? elem(t) : t); st = ''; i += m[0].length;
          const call = s[i] === '('; const x = (L || []).find(y => y.n === m[1] && (y.args !== null) === call) || (L || []).find(y => y.n === m[1]); t = x ? x.ty : '';
          if (call) i = endOf(s, i) + 1; continue;
        }
        // izraz s operatorom: tekst + bilo što = tekst
        if (s[i] === '+' && s[i + 1] !== '+') return /^(string|String|str)$/.test(t) ? t : t || '';
        return /^[=<>!&|]/.test(s.slice(i)) ? '' : t;
      }
      return st ? '\u0000' + st : t;
    }
    return { M, S, SM, typeAt, membersOf, elem, varT };
  }

  // unique_ptr<T> čita se kao T* (jednaka duljina, pa položaji ostaju isti)
  const uptr = src => { let r = src; for (let g = 0; g < 200; g++) { const m = /\bunique_ptr\s*<([^<>\n]*)>/.exec(r); if (!m) break; const t = m[1].replace(/\[\s*\]\s*$/, '').trim() + '*'; r = r.slice(0, m.index) + t.padEnd(m[0].length) + r.slice(m.index + m[0].length); } return r.replace(/\bmake_unique\s*<([^<>\n]*)>/g, (w, t) => ('new ' + t.replace(/\[\s*\]\s*$/, '').trim()).padEnd(w.length)); };
  function at(lang, src, pos) {
    const UP = lang === 'cpp' && /\bunique_ptr\s*</.test(src), src1 = src; if (UP) { src = uptr(src); if (src.length !== src1.length) src = src1; }
    if (lang === 'dijag') lang = 'ps';
    const line0 = src.lastIndexOf('\n', pos - 1) + 1;
    let i = pos; while (i > line0 && IDC.test(src[i - 1])) i--;
    const word = src.slice(i, pos); if (/^\d/.test(word)) return null;
    const sc = /^(?:cpp|ps)$/.test(lang) && new RegExp('(?<![\\p{L}\\p{N}_])(' + ID + ')\\s*::\\s*$', 'u').exec(src.slice(line0, i));
    if (sc) { // Tocka:: → statički članovi; ispred funkcija (izvan klase) metode koje još nisu napisane
      const E = env(lang, src.slice(0, i) + 'x' + src.slice(pos), pos), c = E.SM.get(sc[1]); if (!c || /[\u00a7 ]/.test(E.M[line0 + sc.index])) return null;
      let d = 0; for (const x of E.M.slice(0, line0 + sc.index)) if (x === '{') d++; else if (x === '}') d--;
      const L = !d && lang === 'cpp' && !/=/.test(src.slice(line0, i)) ? c.out : c.st; if (!L.length) return null;
      return { word, ch: i - line0, items: L.map((x, k) => ({ label: x.n, kind: x.args !== null ? 'funkcija: (' + x.args + ')' : 'svojstvo' + (x.ty ? ': ' + x.ty : ''), text: x.n, grp: k, mem: true })) };
    }
    const m = /(\.|->)$/.exec(src.slice(line0, i)); if (!m) return null;
    if (m[1] === '->' && !/^(c|cpp|ps)$/.test(lang)) return null;
    const dot = i - m[1].length, E = env(lang, src.slice(0, i) + word + src.slice(pos), pos);
    if (/[\u00a7 ]/.test(E.M[dot]) || E.M[dot] !== src[dot]) return null; // u nizu znakova ili komentaru
    const a = recv(E.M, dot), rec = src.slice(a, dot); if (!rec.trim() || /^\d+$/.test(rec.trim())) return null;
    let t = E.typeAt(a, dot), L = null, fix = false;
    if (t[0] === '\u0000') L = STAT[lang][t.slice(1)];
    else if (m[1] === '->') L = /\*$/.test(t) || /\[\]$/.test(t) ? E.membersOf(E.elem(t)) : null;
    else if (/^(c|cpp)$/.test(lang) && /\*$/.test(t)) { L = E.membersOf(E.elem(t)) || []; fix = true; const n = rec.trim(), F = n.replace(/\[[^\]]*\]$/, ''); if (UP && /^[\w.>-]+$/.test(F) && new RegExp('\\bunique_ptr\\s*<[^;(){}]*>>?\\s*&?\\s*' + F.replace(/^.*[.>]/, '') + '\\b|\\bauto\\s+' + F.replace(/^.*[.>]/, '') + '\\s*=\\s*(?:std::)?make_unique').test(src1)) L = [...L, ...list('get():T*; reset(); release():T*').map(x => ({ ...x, dotOnly: true }))]; } // p. → p->
    else if (lang === 'ps' && /\*$/.test(t)) { L = E.membersOf(E.elem(t)); fix = true; }
    else if (t) L = E.membersOf(t);
    // nepoznat tip (Python, JavaScript): podaci i metode svih klasa u programu
    if (!t && /^(py|js)$/.test(lang)) { L = []; for (const [n, x] of E.S) if (n[0] !== '{') for (const y of x) if (!L.some(z => z.n === y.n)) L.push({ ...y, own: true }); }
    // uhvaćena iznimka: poruka i kad je klasa napisana u programu
    if (self.ZIzn && new RegExp('^' + ID + '$', 'u').test(rec.trim())) {
      const R = [...E.M.slice(0, dot).matchAll(lang === 'py' ? /\bexcept\s+([^:\n]*?)\s+as\s+(\w+)\s*:/g : /(?:\bcatch|(?<![\p{L}])uhvati)\s*\(([^()]*?)([\p{L}_$][\p{L}\p{N}_$]*)\s*\)/gu)].filter(x => x[2] === rec.trim()).pop();
      const ty = R && R[1].replace(/\bconst\b|\bstd\s*::|[&*\s]/g, ''), std = ty && /^(?:cpp|ps)$/.test(lang) && [...self.ZIzn.up(self.ZIzn.CLS(self.ZIzn.mask(src)), self.ZIzn.PS[ty] || ty)].some(n => n === 'exception' || self.ZIzn.PS[n]);
      const add = !R ? null : lang === 'js' ? list('message:string; name:string') : lang === 'py' ? list('args:tuple') : std || /^(?:java|cs)$/.test(lang) ? TAB[lang].exc : null;
      if (add) L = [...(L || []).filter(x => !add.some(y => y.n === x.n)), ...add];
    }
    if (!L || !L.length) return null;
    const items = [], seen = new Set();
    L.forEach((x, k) => {
      const mt = x.args !== null, lab = x.n, kind = x.ins !== undefined && !mt ? 'metoda' : mt ? 'funkcija: (' + x.args + ')' : x.own ? 'član' + (x.ty ? ': ' + (/^\{…\}/.test(x.ty) ? 'objekt' : x.ty) : '') : 'svojstvo' + (x.ty ? ': ' + x.ty : '');
      if (seen.has(lab + kind)) return; seen.add(lab + kind);
      const it = { label: lab, kind, text: x.n, grp: k, mem: true };
      if (x.ins !== undefined) { it.text = x.ins.replace(/@/g, rec); it.snip = true; }
      if (fix && !x.dotOnly) it.arrow = dot;
      items.push(it);
    });
    return { word, ch: i - line0, items };
  }
  // tip varijable deklarirane s auto ili var (za tablicu varijabli); prazno ako se ne može odrediti
  const typeOf = (lang, src, name, pos) => { try { const t = env(lang, src, pos).varT(name, pos); return /^\{…\}|^\u0000/.test(t) ? '' : t; } catch (e) { return ''; } };
  self.ZMembers = { at, typeOf, TAB, STAT };
})();
