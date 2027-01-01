/* EduCodeBoard: provjera imena u programu – varijable, funkcije, tipovi, ključne riječi i članovi iza točke.
   ZNames.check(jezik, kod) → [{ l, c, c2, msg }] (c, c2 od 0); Python: ZNames.py(kod, popis iz ast-a)
   Prijavljuje samo ono što sigurno nije deklarirano ili je jako slično poznatom imenu. */
(function () {
  'use strict';
  const W = s => s.trim().split(/\s+/), S = s => new Set(W(s)), Q = s => '„' + s + '”';
  const dist = (a, b) => { if (Math.abs(a.length - b.length) > 3) return 9; const D = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) D[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1); } return D[a.length][b.length]; };
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  // najsličnije ime; popisi su poredani po važnosti (prvo imena iz programa)
  const nearM = (n, ...lists) => { const b = near(n, ...lists); return b && (plain(b) === plain(n) || dist(n, b) <= (n.length < 8 ? 1 : 2) || b.length > 5 && n.length > 5 && dist(n, b) === 2 && [...n].sort().join('') === [...b].sort().join('')) ? b : null; };
  const near = (n, ...lists) => {
    if (n.length < 3) { for (const L of lists) for (const x of L) if (x !== n && x.length > 1 && plain(x) === plain(n)) return x; return null; }
    let b = null, d = n.length < 5 ? 1.5 : n.length < 9 ? 2.5 : 3.5, k0 = 0;
    for (const L of lists) { for (const x of L) if (x !== n && x.length > 1) { const k = (plain(x) === plain(n) ? 0.3 : dist(n, x)) + k0; if (k < d && k < Math.max(2, x.length) / 2 + 0.6) { d = k; b = x; } } k0 += 0.2; }
    return b;
  };
  const hint = b => (b ? ' Misliš li ' + Q(b) + '?' : '');

  /* ---------- poznata imena ---------- */
  const PT = {
    c: S('int char float double void bool long short unsigned signed size_t ptrdiff_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t wchar_t FILE time_t clock_t div_t va_list'),
    java: S('int double float long short byte char boolean void var String'),
    cs: S('int double float long short byte char bool string void var object decimal uint ulong ushort sbyte dynamic nint'),
    ps: S('cijeli decimalni realni znak znakovi tekst logički logicki par ntorka vektor niz polje pokazivač datoteka')
  };
  PT.cpp = new Set([...PT.c, ...W('auto string vector pair tuple array function ifstream ofstream fstream istream ostream iostream stringstream istringstream ostringstream map set unordered_map unordered_set multimap multiset stack queue deque list forward_list priority_queue greater less plus minus multiplies greater_equal less_equal initializer_list numeric_limits random_device mt19937 uniform_int_distribution uniform_real_distribution unique_ptr shared_ptr ios ios_base chrono exception runtime_error invalid_argument out_of_range logic_error string_view optional iterator')]);
  const CL = {
    java: S('String Math System Scanner Integer Double Float Long Short Byte Boolean Character Object Arrays ArrayList LinkedList List Map HashMap TreeMap LinkedHashMap Set HashSet TreeSet LinkedHashSet Collections Collection Random Thread Runnable Exception RuntimeException IllegalArgumentException ArithmeticException NullPointerException ArrayIndexOutOfBoundsException NumberFormatException InputMismatchException IOException FileNotFoundException NoSuchElementException StringBuilder StringBuffer StandardOpenOption StandardCopyOption StandardCharsets NoSuchFileException FileAlreadyExistsException UncheckedIOException EOFException IndexOutOfBoundsException StringIndexOutOfBoundsException IllegalStateException ClassCastException UnsupportedOperationException StackOverflowError OutputStreamWriter FileInputStream FileOutputStream Reader Writer Iterator Iterable Comparator Comparable Function BiFunction Predicate BiPredicate Consumer BiConsumer Supplier UnaryOperator BinaryOperator IntStream Stream Collectors Optional Objects Stack Queue Deque ArrayDeque PriorityQueue SimpleEntry AbstractMap Entry File FileReader FileWriter BufferedReader BufferedWriter PrintWriter InputStreamReader Locale Number Files Paths Path LocalDate LocalTime LocalDateTime Duration Instant BigInteger BigDecimal Override Main Error Throwable Class Enum Void Iterable IntBinaryOperator IntPredicate IntFunction IntUnaryOperator ToIntFunction Cloneable TimeUnit DecimalFormat'),
    cs: S('Console Math Array List Dictionary HashSet SortedSet SortedDictionary SortedList Stack Queue LinkedList String Int32 Int64 Double Boolean Char Object Random Tuple ValueTuple KeyValuePair Func Action Predicate Comparison IComparable IComparer IEnumerable IEnumerator IList ICollection IDictionary IDisposable Exception ArgumentException ArgumentNullException ArgumentOutOfRangeException FormatException DivideByZeroException IndexOutOfRangeException InvalidOperationException NullReferenceException OverflowException InvalidCastException FileNotFoundException IOException Convert Environment DateTime TimeSpan DateOnly File StreamReader StreamWriter FileInfo FileStream TextReader TextWriter DirectoryNotFoundException EndOfStreamException ObjectDisposedException NotImplementedException KeyNotFoundException ApplicationException SystemException ArithmeticException UnauthorizedAccessException Path Directory StringBuilder Thread Task Enumerable Encoding CultureInfo System Linq Collections Generic Program Main Comparer EqualityComparer Enum Type GC Stopwatch Guid Nullable Span StringComparison StringSplitOptions BigInteger Regex Decimal Single Byte Buffer IntPtr Attribute Delegate EventArgs EventHandler')
  };
  const TKW = { // riječi koje mogu stajati ispred tipa
    c: S('const static unsigned signed long short volatile register extern inline struct enum union typedef restrict'),
    java: S('public private protected static final abstract synchronized native transient volatile default strictfp'),
    cs: S('public private protected internal static readonly const abstract virtual override sealed async extern unsafe ref out in params partial new volatile required event delegate this await'),
    ps: S('')
  };
  TKW.cpp = new Set([...TKW.c, ...W('constexpr class typename mutable virtual explicit friend thread_local')]);
  const KW = {
    c: S('if else while for do switch case default break continue return goto sizeof typedef struct union enum static const extern register volatile inline restrict auto unsigned signed long short true false NULL include define'),
    java: S('if else while for do switch case default break continue return new class interface enum record extends implements import package public private protected static final abstract synchronized native transient volatile this super true false null try catch finally throw throws instanceof assert yield sealed permits non strictfp default'),
    cs: S('if else while for foreach do switch case default break continue return new class interface struct enum record namespace using public private protected internal static readonly const abstract virtual override sealed async await extern unsafe ref out in params partial this base true false null try catch finally throw is as typeof sizeof nameof when where get set init value yield lock checked unchecked goto event delegate operator implicit explicit fixed stackalloc select from orderby descending ascending group by into join let on equals and or not with global required volatile var dynamic scoped file'),
    ps: S('ako inače inace onda dok za svaki svaku svako u od do korakom činiti ciniti čini cini je funkcija potprogram struktura ulaz izlaz ispis unos početak pocetak kraj vrati istina laž laz novi nova novo obriši obrisi NULL i ili ne I ILI NE div mod DIV MOD AKO INAČE ONDA DOK ZA SVAKI DO KORAKOM ČINITI JE FUNKCIJA ULAZ IZLAZ ISPIS POČETAK KRAJ VRATI ponavljaj ponavljati funkcije prekini nastavi sve izaberi slučaj slučaju isključivo xor XOR konstanta const globalno globalne globalna lambda case switch break continue return for while if else true false null')
  };
  KW.cpp = new Set([...KW.c, ...W('class public private protected friend virtual override final explicit operator new delete this nullptr true false namespace using template typename try catch throw const_cast static_cast dynamic_cast reinterpret_cast constexpr decltype noexcept mutable static_assert typeid and or not xor std thread_local consteval constinit concept requires')]);
  const FN = {
    c: W('ungetc SEEK_SET SEEK_CUR SEEK_END BUFSIZ errno'), cpp: W('SEEK_SET SEEK_CUR SEEK_END streamsize streampos ignore move forward ref cref begin end next prev distance advance size data back_inserter inserter plus get endl ws make_unique make_shared bind mem_fn swap iota invoke placeholders _1 _2 string_literals this_thread'),
    java: ['length', 'args'], cs: W('args _ nameof'),
    ps: W('oblik učitaj ucitaj učitano ucitano __ucs __uci __ucd __ucc __ucn sqrt sqr rint abs min max pow decimale poravnaj duljina kod_znaka sortiraj vektor obrni ima_ulaza otvori zatvori otvori_datoteku zatvori_datoteku ' + ['čitanje_pisanje', 'citanje_pisanje', 'čitanje', 'citanje', 'pisanje'].flatMap(x => ['_nakraj', '_nakraj_binarna', '_binarna_nakraj', '_odbaci', '_odbaci_binarna', '_binarna_odbaci', '_kraj', '_binarna', '_kraj_binarna', '_binarna_kraj', ''].map(z => x + z)).join(' ') + ' redak ostatak ima_redaka ima_znakova sljedeći_znak postoji sadržaj obriši_datoteku preimenuj čitanje pisanje dodavanje sljedeci_znak sadrži sadrzi izbaci isprazni prvi zadnji ključ kljuc vrijednost silazno redom sadrzaj obrisi_datoteku citanje veličinaod velicinaod promijeni ponovi PI E sin cos tan asin acos atan log log2 log10 exp floor ceil round trunc random rand slučajni slucajni podniz zaokruži zaokruzi prvi drugi treći zamijeni cijeli decimalni znak znakovi logički par ntorka find indexOf length substr toupper tolower kod isalpha isdigit korijen apsolutno potencija najveći najmanji INT_MAX INT_MIN')
  };
  // članovi iza točke koji postoje, a nisu u popisu prijedloga
  const MX = {
    cpp: 'c_str data capacity reserve shrink_to_fit emplace emplace_front insert erase count find find_first_of find_last_of find_first_not_of find_last_not_of compare replace copy cbegin cend crbegin crend push_front pop_front push pop top key_comp lower_bound upper_bound equal_range contains starts_with ends_with str max_size first second min max epsilon infinity lowest quiet_NaN setf unsetf sync_with_stdio rdbuf write read gcount app in out ate trunc binary beg cur left right fixed what reset release get swap merge splice sort unique remove remove_if reverse resize assign at front back rdstate bad flags substr append push_back pop_back time_since_epoch now lock unlock join detach milliseconds duration_cast has_value value value_or',
    java: 'APPEND CREATE CREATE_NEW TRUNCATE_EXISTING WRITE READ REPLACE_EXISTING UTF_8 US_ASCII ISO_8859_1 of get readString readAllLines readAllBytes writeString newBufferedReader newBufferedWriter exists notExists isRegularFile deleteIfExists createFile copy move readLine ready read write newLine close createNewFile renameTo getName getPath getAbsolutePath isFile isDirectory canRead canWrite getMessage getLocalizedMessage printStackTrace getCause getSimpleName getBytes toPath toFile getFileName checkError matches trim split out in err println print printf format flush exit currentTimeMillis nanoTime lineSeparator getProperty length charAt chars codePointAt matches replaceAll replaceFirst strip isBlank lines join concat compareTo intern hashCode equals getClass toString valueOf parseInt parseDouble parseLong parseBoolean intValue doubleValue longValue MAX_VALUE MIN_VALUE toBinaryString toHexString toOctalString sum min max compare signum bitCount isDigit isLetter isLetterOrDigit isUpperCase isLowerCase isWhitespace isAlphabetic toUpperCase toLowerCase getNumericValue sort stream asList copyOf copyOfRange fill setAll deepToString equals binarySearch reverse shuffle addAll frequency nCopies unmodifiableList emptyList singletonList reverseOrder comparing comparingInt comparingDouble thenComparing thenComparingInt reversed naturalOrder add addFirst addLast removeFirst removeLast getFirst getLast push pop peek peekFirst peekLast poll pollFirst pollLast offer offerFirst offerLast element iterator listIterator hasNext next hasPrevious previous put putAll putIfAbsent computeIfAbsent computeIfPresent compute merge entrySet keySet values getKey getValue setValue firstKey lastKey firstEntry lastEntry floorKey ceilingKey higherKey lowerKey first last floor ceiling higher lower headSet tailSet descendingMap descendingSet containsAll retainAll removeAll toArray ensureCapacity trimToSize append insert deleteCharAt delete setCharAt setLength nextInt nextDouble nextBoolean nextLong nextGaussian nextLine hasNextDouble useLocale US ROOT ENGLISH apply accept test get run applyAsInt andThen compose negate and or map mapToInt mapToObj mapToDouble filter forEach forEachOrdered collect reduce boxed range rangeClosed average getAsInt getAsDouble orElse isPresent ifPresent count distinct sorted limit skip anyMatch allMatch noneMatch findFirst toList joining toMap toSet groupingBy counting iterate generate of cbrt hypot exp log10 tan asin acos atan atan2 toRadians toDegrees floorDiv floorMod rint signum addExact getMessage printStackTrace getCause getStackTrace start sleep interrupt currentThread readLine read write close newLine exists createNewFile getName getPath readAllLines lines writeString readString clone length name ordinal values util function io nio time text math lang Scanner requireNonNull requireNonNullElse hash pow sqrt abs random round ceil sin cos PI E',
    cs: 'ReadAllText ReadAllLines ReadLines WriteAllText WriteAllLines AppendAllText AppendAllLines AppendText CreateText OpenText Create Delete Move Combine GetFileName GetExtension GetFileNameWithoutExtension NewLine Exit EndOfStream ReadToEnd Close Dispose Flush AutoFlush Message StackTrace InnerException Name FullName Extension UTF8 Default ASCII Unicode InvariantCulture CurrentCulture AppendLine IO Globalization Text WriteLine Write ReadLine ReadKey Read Clear Title Key KeyChar ForegroundColor SetCursorPosition Out Error Length Count Substring IndexOf LastIndexOf IndexOfAny Contains StartsWith EndsWith Replace Split ToUpper ToLower ToUpperInvariant ToLowerInvariant Trim TrimStart TrimEnd PadLeft PadRight Insert Remove CompareTo Equals ToCharArray ToString GetHashCode GetType Join Concat Format Compare IsNullOrEmpty IsNullOrWhiteSpace Empty Parse TryParse MaxValue MinValue Epsilon NaN PositiveInfinity NegativeInfinity IsNaN IsDigit IsLetter IsLetterOrDigit IsUpper IsLower IsWhiteSpace IsPunctuation GetNumericValue ToInt32 ToDouble ToChar ToBoolean ToInt64 ToByte Sort Reverse Fill Resize Copy CopyTo Clear Exists Find FindIndex FindAll FindLast FindLastIndex ForEach ConvertAll TrueForAll BinarySearch GetLength GetUpperBound GetLowerBound Rank Clone SetValue GetValue Add AddRange AddFirst AddLast InsertRange RemoveAt RemoveRange RemoveAll RemoveFirst RemoveLast GetRange Capacity ToArray ToList ToDictionary ToHashSet Push Pop Peek Enqueue Dequeue TryGetValue ContainsKey ContainsValue Keys Values Key Value TryAdd TryPop TryPeek TryDequeue UnionWith IntersectWith ExceptWith Sum Max Min Average Select SelectMany Where OrderBy OrderByDescending ThenBy ThenByDescending GroupBy Distinct Take Skip TakeWhile SkipWhile First FirstOrDefault Last LastOrDefault Single SingleOrDefault Any All Aggregate Zip Union Intersect Except Range Repeat Cast OfType SequenceEqual ElementAt MaxBy MinBy Append Prepend Chunk Item1 Item2 Item3 Item4 Item5 Item6 Item7 Create Next NextDouble NextInt64 Sqrt Pow Abs Floor Ceiling Round Truncate Sin Cos Tan Asin Acos Atan Atan2 Log Log10 Log2 Exp Sign Clamp Cbrt DivRem PI E Exit NewLine TickCount Now Today Year Month Day Hour Minute Second DayOfWeek TotalSeconds TotalMilliseconds Message StackTrace InnerException HasValue GetValueOrDefault ReadAllText ReadAllLines WriteAllText WriteAllLines AppendAllText AppendAllLines ReadToEnd EndOfStream Close Dispose Flush Start Stop Sleep Elapsed ElapsedMilliseconds Invoke Collections Generic Linq IO Text Threading Tasks Globalization Diagnostics Numerics RegularExpressions InvariantCulture CurrentCulture GetCultureInfo Default ReferenceEquals GetEnumerator Current MoveNext Collect Comparer Ordinal OrdinalIgnoreCase RemoveEmptyEntries UTF8 Await Result Run WaitAll'
  };
  const JSG = S('console Math Number String Array Object JSON parseInt parseFloat isNaN isFinite prompt alert confirm document window globalThis self global require process module exports Map Set WeakMap WeakSet Symbol Promise Date RegExp Error TypeError RangeError SyntaxError ReferenceError EvalError URIError BigInt Infinity NaN undefined arguments setTimeout setInterval setImmediate clearTimeout clearInterval queueMicrotask structuredClone Intl Reflect Proxy Buffer navigator location fetch encodeURIComponent decodeURIComponent encodeURI decodeURI escape unescape URL URLSearchParams Function Boolean ArrayBuffer SharedArrayBuffer DataView Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array Float32Array Float64Array BigInt64Array BigUint64Array performance crypto eval localStorage sessionStorage requestAnimationFrame cancelAnimationFrame Event CustomEvent EventTarget TextEncoder TextDecoder AbortController Blob File FileReader FormData Headers Request Response WebSocket Worker Image Audio Node Element HTMLElement event name status top parent history screen print readline ulaz __dirname __filename Iterator AggregateError WeakRef Atomics WebAssembly unos');
  const JSK = W('let const var function return if else while for of in switch case break continue default new class extends this true false null typeof try catch finally throw do async await import export instanceof delete void static get set super yield');

  const mem = lang => { const M = self.ZMembers, out = new Set(W(MX[lang] || '')), k = lang; if (M) for (const T of [M.TAB[k], M.STAT && M.STAT[k]]) for (const L of Object.values(T || {})) for (const x of L) for (const p of x.n.split('.')) out.add(p); return out; };
  const isId = /^[\p{L}_$][\p{L}\p{N}_$]*$/u;

  /* ---------- znakovi: C, C++, Java, C#, pseudokod ---------- */
  function lex(code, lang) {
    const T = [], OP = /->|=>|::|\+\+|--|\+=|-=|\*=|\/=|%=|&&|\|\||==|!=|<=|>=|\?\.|\?\?|\.\.\.|←|<-(?=\s*[^-])|[^\s]/y, ID = /[\p{L}_$][\p{L}\p{N}_$]*/uy, NUM = /(?:0[xXbB][\da-fA-F_']+|(?:\d[\d_']*(?:\.(?!\.)\d[\d_]*|\.(?![.\p{L}_]))?|\.\d+)(?:[eE][+-]?\d+)?)[a-zA-Z]*/uy;
    const add = (s, i, k) => T.push({ s, i, k });
    const run = (a, b, hole) => {
      let i = a, d = 0;
      while (i < b) {
        const ch = code[i], two = code.substr(i, 2);
        if (/\s/.test(ch)) { i++; continue; }
        if (two === '//') { const e = code.indexOf('\n', i); i = e < 0 ? b : e; continue; }
        if (two === '/*') { const e = code.indexOf('*/', i + 2); i = e < 0 ? b : e + 2; continue; }
        if (ch === '#' && lang !== 'ps' && /^[ \t]*$/.test(code.slice(code.lastIndexOf('\n', i - 1) + 1, i))) { let e = i; do { e = code.indexOf('\n', e + 1); } while (e > 0 && code[e - 1] === '\\'); i = e < 0 ? b : e; continue; }
        if (lang === 'cs' && /^(?:\$@?|@\$)"/.test(code.substr(i, 3))) {
          const vb = code.substr(i, 2).includes('@'); add('""', i, 'str'); i = code.indexOf('"', i) + 1;
          for (; i < b; i++) {
            if (code[i] === '\\' && !vb) { i++; continue; }
            if (code[i] === '"') { if (vb && code[i + 1] === '"') { i++; continue; } break; }
            if (code[i] === '{') { if (code[i + 1] === '{') { i++; continue; } let q = 0, e = i, fm = -1; for (; e < b; e++) { const c = code[e]; if (c === '"') { e = code.indexOf('"', e + 1); if (e < 0) return b; } else if ('([{'.includes(c)) q++; else if (')]}'.includes(c)) { if (--q === 0) break; } else if (c === ':' && q === 1 && fm < 0) fm = e; } add('(', i, 'op'); run(i + 1, fm < 0 ? e : fm); add(')', e, 'op'); i = e; }
          }
          i++; continue;
        }
        if (lang === 'cs' && two === '@"') { i += 2; while (i < b && (code[i] !== '"' || code[i + 1] === '"')) i += code[i] === '"' ? 2 : 1; i++; add('""', i, 'str'); continue; }
        if (code.substr(i, 3) === '"""') { const e = code.indexOf('"""', i + 3); add('""', i, 'str'); i = e < 0 ? b : e + 3; continue; }
        if (ch === '"' || ch === "'" || (lang === 'ps' && '„“”'.includes(ch))) { const q = ch === '"' || ch === "'" ? ch : '”'; const s = i++; while (i < b && code[i] !== q && code[i] !== '\n' && !(q === '”' && '“"'.includes(code[i]))) i += code[i] === '\\' ? 2 : 1; i++; add('""', s, 'str'); continue; }
        ID.lastIndex = NUM.lastIndex = OP.lastIndex = i; let m;
        if ((m = ID.exec(code)) && m.index === i) { add(m[0], i, 'id'); i += m[0].length; continue; }
        if ((m = NUM.exec(code)) && m[0]) { add(m[0], i, 'num'); i += m[0].length; continue; }
        m = OP.exec(code); if (m[0] === '<-' && lang !== 'ps') m[0] = '<'; add(m[0], i, 'op'); i += m[0].length;
      }
    };
    run(0, code.length); return T;
  }

  /* ---------- C, C++, Java, C#, pseudokod ---------- */
  function cLike(code, lang, src0) {
    const T = lex(code, lang), N = T.length, C = lang === 'c', CC = C || lang === 'cpp', PS = lang === 'ps', JV = lang === 'java', CS = lang === 'cs', LB = self.ZLib;
    const kw = KW[lang], pt = PT[lang], tkw = TKW[lang], cl = CL[lang] || new Set(), s = i => (T[i] ? T[i].s : ''), id = i => !!T[i] && T[i].k === 'id' && !(kw.has(T[i].s) && !(CS && /^(?:value|from|let|on|by|into|group|join|select|file|set|get|init|with|args|record)$/.test(T[i].s)));
    const mate = [], st = []; for (let i = 0; i < N; i++) { if (T[i].k !== 'op') continue; if ('([{'.includes(T[i].s) && T[i].s.length === 1) st.push(i); else if (')]}'.includes(T[i].s) && T[i].s.length === 1) { const o = st.pop(); if (o === undefined) return []; mate[o] = i; mate[i] = o; } }
    if (st.length) return [];
    const encl = []; { const q = [-1]; for (let i = 0; i < N; i++) { if (mate[i] !== undefined && mate[i] < i) q.pop(); encl[i] = q[q.length - 1]; if (mate[i] !== undefined && mate[i] > i) q.push(i); } }
    const role = [], types = new Set(), D = [], cls = [], err = [];  // role: d deklaracija, t tip, x preskoči
    const lib = LB && CC ? LB.of : {}, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const tyKnown = n => pt.has(n) || types.has(n) || cl.has(n) || (CC && has(lib, n) && /^(?:FILE|time_t|clock_t|ifstream|ofstream|fstream|string|vector|array|pair|tuple|function|greater|less|plus|minus|numeric_limits)$/.test(n));
    // imena tipova iz programa
    for (let i = 0; i < N; i++) {
      if (/^(?:class|struct|union|interface|enum|record|struktura)$/.test(s(i)) && s(i - 1) !== '.' && s(i - 1) !== 'using') {
        let k = i + 1; if (/^(?:class|struct)$/.test(s(k))) k++; if (T[k] && T[k].k === 'id') { if (s(k + 1) !== '=' && !(s(i) === 'record' && !/^[({<:]$|^(?:extends|implements)$/.test(s(k + 1)))) types.add(s(k)); }
        // tijelo
        let b = k; while (b < N && s(b) !== '{' && s(b) !== ';' && !(s(b) === ')' ) ) b = s(b) === '(' ? mate[b] + 1 : b + 1;
        if (s(b) === '{' && !(T[k] && s(k) !== '{' && CC && s(k + 1) !== '{' && s(k + 1) !== ':' && !/^(?:final)$/.test(s(k + 1)))) cls.push({ kind: s(i), n: T[k] && T[k].k === 'id' ? s(k) : '', a: b, z: mate[b], base: T.slice(k + 1, b).filter(x => x.k === 'id' && !kw.has(x.s) && !tkw.has(x.s)).map(x => x.s), at: k });
      }
      if (CC && s(i) === 'typedef') { let e = i, last = -1; for (; e < N && s(e) !== ';'; e = mate[e] > e ? mate[e] + 1 : e + 1) if (T[e].k === 'id') last = e; const p = T.slice(i, e); const q = p.findIndex((x, k) => x.s === '(' && p[k + 1] && p[k + 1].s === '*' && p[k + 2]); if (q > 0) { types.add(p[q + 2].s); role[i + q + 2] = 'x'; } if (last > 0) { types.add(s(last)); role[last] = 'x'; } }
      if (CC && s(i) === 'using' && s(i + 2) === '=') { types.add(s(i + 1)); role[i + 1] = 'x'; }
      if (CS && s(i) === 'delegate' && s(i + 1) !== '(') { let e = i; while (e < N && s(e) !== '(') e++; types.add(s(e - 1)); role[e - 1] = 'x'; }
      if (CC && s(i) === 'template' && s(i + 1) === '<') for (let k = i + 2, d = 1; k < N && d; k++) { if (s(k) === '<') d++; else if (s(k) === '>') d--; else if (/^(?:typename|class)$/.test(s(k)) || s(k) === '...') { if (T[k + 1] && T[k + 1].k === 'id') { types.add(s(k + 1)); role[k + 1] = 'x'; } } else if (T[k].k === 'id' && T[k - 1].k === 'id' && !role[k]) { D.push({ n: s(k), a: -1, z: N, i: k }); role[k] = 'd'; } }
    }
    // generički argumenti: <…>; vraća položaj iza > ili -1
    const gen = i => { let d = 0; for (let k = i; k < N && k < i + 60; k++) { const x = T[k]; if (x.s === '<') d++; else if (x.s === '>') { if (--d === 0) return k + 1; } else if (x.k === 'str' || (x.k === 'op' && !/^(?:,|\*|&|::|\.|\[|\]|\?|\(|\)|\.\.\.|&&)$/.test(x.s))) return -1; } return -1; };
    // tip od i: { e: iza tipa, h: glavni znak, known, ptr } ili null
    const type = i => {
      let k = i, q = false; while (tkw.has(s(k)) && !(CS && s(k) === 'new' && 0)) { if (/^(?:unsigned|signed|long|short)$/.test(s(k))) q = k; k++; }
      let h = k;
      if (q !== false && !pt.has(s(k))) h = q; else if (CC && /^(?:int|char|double|long|short|unsigned|signed|const)$/.test(s(k))) { h = k; k++; while (/^(?:int|char|double|long|short|unsigned|signed|const)$/.test(s(k))) k++; }
      else if (PS && s(k) === 'niz' && pt.has(s(k + 1))) { h = k + 1; k += 2; }
      else {
        if (!T[k] || T[k].k !== 'id' || kw.has(s(k)) && !(CC && s(k) === 'auto') && !(CS && /^(?:var|dynamic)$/.test(s(k)))) return null;
        h = k++; while ((s(k) === '::' || s(k) === '.') && T[k + 1] && T[k + 1].k === 'id') { k += 2; h = k - 1; }
        if (s(k) === '<') { const g = gen(k); if (g < 0) return null; k = g; if ((s(k) === '::' || s(k) === '.') && T[k + 1] && T[k + 1].k === 'id') k += 2; }
      }
      let ptr = false; for (;;) { if (s(k) === 'const') k++; else if (/^(?:\*|&|&&)$/.test(s(k)) && !JV) { ptr = true; k++; } else if (s(k) === '[' && (mate[k] === k + 1 || (CS && T.slice(k + 1, mate[k]).every(x => x.s === ','))) && !CC) k = mate[k] + 1; else if (s(k) === '?' && CS && T[k + 1] && T[k + 1].k === 'id' && /^(?:[=;,)({]|=>)$/.test(s(k + 2)) ) k++; else if (s(k) === '...') k++; else break; }
      return { e: k, h, known: tyKnown(s(h)) || q !== false, ptr };
    };
    const AFT = PS ? /^(?:[=;,)[({]|←|->|)$/ : CS ? /^(?:[=;,)({<:]|=>|)$/ : JV ? /^(?:[=;,)([{:]|)$/ : /^(?:[=;,)([{:]|)$/;
    // opsezi: funkcije, petlje, blokovi, lambde
    const scopes = [{ a: -1, z: N, k: 'g' }];
    const stmtEnd = i => { // kraj naredbe koja počinje na i
      if (s(i) === '{') return mate[i]; let k = i;
      if (/^(?:for|foreach|while|if|switch|using|lock|catch|synchronized)$/.test(s(k)) && s(k + 1) === '(') { let e = stmtEnd(mate[k + 1] + 1); while (s(k) === 'if' && s(e + 1) === 'else') e = stmtEnd(e + 2); return e; }
      if (s(k) === 'else') return stmtEnd(k + 1); if (s(k) === 'do') { const e = stmtEnd(k + 1); return s(e + 1) === 'while' ? mate[e + 2] || e : e; }
      for (; k < N; k++) { if (s(k) === ';') return k; if (mate[k] > k) k = mate[k]; else if (mate[k] < k) return k - 1; } return N;
    };
    if (!PS) for (const c of cls) scopes.push({ a: c.a, z: c.z, k: 'c', c });
    const clsAt = i => cls.find(c => c.a === encl[i]);
    if (!PS) for (let i = 0; i < N; i++) {
      if (s(i) === '{' && !cls.some(c => c.a === i) && !/^(?:namespace)$/.test(s(i - 1)) && s(i - 2) !== 'namespace') scopes.push({ a: i, z: mate[i], k: 'b' });
      if (/^(?:for|foreach|catch|using|try)$/.test(s(i)) && s(i + 1) === '(') scopes.push({ a: i, z: stmtEnd(mate[i + 1] + 1), k: 'l' });
      if (s(i) === '=>' || (JV && s(i) === '->')) { let a = i - 1; if (s(a) === ')') a = mate[a]; let e = i + 1; if (s(e) === '{') e = mate[e]; else for (; e < N; e++) { if (mate[e] > e) e = mate[e]; else if (mate[e] < e || /^[,;]$/.test(s(e))) { e--; break; } } scopes.push({ a: a - 1, z: e, k: 'm' }); const sc = scopes[scopes.length - 1]; for (let k = a; k < i; k++) if (T[k].k === 'id' && /^(?:[,)]|=>|->)$/.test(s(k + 1)) && !(kw.has(s(k)))) { D.push({ n: s(k), a: sc.a, z: sc.z, i: k }); role[k] = 'd'; } }
      if (s(i) === '(' && s(i - 1) === ']' && CC) { let k = mate[i] + 1; while (k < N && s(k) !== '{' && /^(?:->|mutable|\*|&|<|>|::|const)$|^[\w]+$/.test(s(k))) k++; if (s(k) === '{') scopes.push({ a: i, z: mate[k], k: 'm' }); }
    }
    const inner = (i, f) => { let b = scopes[0]; for (const x of scopes) if (x.a < i && x.z >= i && x.a >= b.a && (!f || f(x))) b = x; return b; };
    const fns = new Set(); let decl = null; // otvorena deklaracija za int a, b
    const put = (k, fn) => {
      role[k] = 'd'; const sc = inner(k), hoist = fn || sc.k === 'g' || sc.k === 'c'; if (fn) fns.add(s(k));
      D.push({ n: s(k), a: hoist ? sc.a : k, z: sc.z, i: k, fn, c: sc.c, top: hoist });
    };
    if (PS) for (let i = 0; i < N; i++) if (/^(?:funkcija|potprogram|struktura)$/i.test(s(i)) && !/^kraj$/i.test(s(i - 1))) { let e = i + 1; while (e < N && !(/^(?:funkcija|potprogram|struktura|početak|pocetak)$/i.test(s(e)) && !/^kraj$/i.test(s(e - 1)))) e++; scopes.push({ a: i, z: e - 1, k: 'f', st: /^struktura$/i.test(s(i)) }); } else if (/^po[čc]etak$/i.test(s(i))) scopes.push({ a: i, z: N, k: 'f' });
    const psPut = k => { role[k] = 'd'; const sc = inner(k); D.push({ n: s(k), a: sc.a, z: sc.z, i: k, c: sc.st ? sc : null }); };
    const unkT = [], tupM = new Set();
    for (let i = 0; i < N; i++) {
      const x = T[i];
      if (decl && (x.s === ';' && encl[i] === decl.b || (mate[i] === decl.b))) decl = null;
      if (PS && s(i + 1) === 'u' && pt.has(x.s) && /^[,;=\[]$/.test(s(i + 2))) decl = { b: encl[i] }; // cijeli u, v: ime u je i riječ (za svaki x u a)
      if (decl && x.s === ',' && encl[i] === decl.b) { let k = i + 1; while (/^[*&]$/.test(s(k))) k++; if (T[k] && T[k].k === 'id' && !kw.has(s(k)) && AFT.test(s(k + 1)) && !role[k]) { PS ? psPut(k) : put(k); } continue; }
      if (CS && x.s === '(' && !(T[i - 1] && T[i - 1].k === 'id' && !kw.has(s(i - 1)) && !tkw.has(s(i - 1))) && !/^[)\]]$/.test(s(i - 1))) {
        let k = mate[i] + 1, cm = false; for (let j = i + 1; j < mate[i]; j++) { if (mate[j] > j) j = mate[j]; else if (s(j) === ',') cm = true; }
        while (s(k) === '[' && mate[k] === k + 1) k += 2; if (s(k) === '?') k++;
        if (cm && T[k] && T[k].k === 'id' && (!kw.has(s(k)) || id(k)) && !role[k] && /^(?:[=;,)({<]|=>|in|)$/.test(s(k + 1))) {
          for (let j = i + 1; j < mate[i]; j++) if (T[j].k === 'id' && !role[j]) { if (T[j - 1].k === 'id' || /^[>\])]$/.test(s(j - 1))) { role[j] = 'x'; tupM.add(s(j)); } else { role[j] = 't'; if (!tyKnown(s(j)) && s(j + 1) !== '.' && s(j - 1) !== '.') unkT.push(j); } }
          const at = inner(i), fn = s(k + 1) === '(' && (at.k === 'c' || at.k === 'g' || s(mate[k + 1] + 1) === '{' || s(mate[k + 1] + 1) === '=>'); put(k, fn);
          if (fn) { let e = mate[k + 1] + 1; while (e < N && !/^(?:[{;]|=>)$/.test(s(e))) e = mate[e] > e ? mate[e] + 1 : e + 1; scopes.push({ a: k + 1, z: s(e) === '{' ? mate[e] : s(e) === '=>' ? stmtEnd(e + 1) : e, k: 'f' }); }
          else decl = s(encl[k]) === '{' ? { b: encl[k] } : null;
          i = k; continue;
        }
      }
      if (x.k !== 'id' || role[i]) continue;
      if (/^(?:import|package)$/.test(x.s) && JV || x.s === 'namespace' && !PS || x.s === 'using' && !/^\($/.test(s(i + 1)) && s(i + 2) !== '=' && !(CS && T[i + 2] && T[i + 2].k === 'id')) { let k = i + 1; while (k < N && !/^[;{]$/.test(s(k))) role[k++] = 'x'; i = k; continue; }
      if (s(i - 1) === '@' && JV) { role[i] = 'x'; continue; }
      if (/^(?:break|continue|goto)$/.test(x.s) && T[i + 1] && T[i + 1].k === 'id') { role[i + 1] = 'x'; continue; }
      if (/^[.]$|^->$|^::$|^\?\.$/.test(s(i - 1)) && !(JV && s(i - 1) === '->') && !(s(i - 1) === '::' && s(i - 2) === 'std')) continue;
      if (CS && x.s === 'var' && s(i + 1) === '(') { for (let k = i + 2; k < mate[i + 1]; k++) if (T[k].k === 'id') put(k); continue; }
      if (CC && s(i + 1) === '[' && (x.s === 'auto') || CC && x.s === 'auto' && /^&&?$/.test(s(i + 1)) && s(i + 2) === '[') { const b = s(i + 1) === '[' ? i + 1 : i + 2; for (let k = b + 1; k < mate[b]; k++) if (T[k].k === 'id') put(k); continue; }
      if (PS && /^(?:za|ZA)$/.test(x.s)) { let k = i + 1; while (/^(?:svaki|svaku|svako|SVAKI)$/.test(s(k)) || pt.has(s(k)) || /^[*&]$/.test(s(k))) k++; if (T[k] && T[k].k === 'id' && !kw.has(s(k))) psPut(k); continue; }
      if (PS && /^(?:funkcija|potprogram)$/i.test(x.s)) { let k = i + 1; while (k < N && s(k) !== '(' && T[k].i - T[i].i < 200) k++; if (T[k - 1] && T[k - 1].k === 'id' && k - 1 > i) { role[k - 1] = 'd'; fns.add(s(k - 1)); D.push({ n: s(k - 1), a: -1, z: N, i: k - 1, fn: true }); } if (s(k) === '(') for (let j = k + 1; j < mate[k]; j++) if (T[j].k === 'id' && !pt.has(s(j)) && !types.has(s(j)) && /^[,)[({=]$/.test(s(j + 1)) && !role[j]) psPut(j); continue; }
      if (kw.has(x.s) && !tkw.has(x.s) && !(CS && /^(?:var|dynamic)$/.test(x.s)) && !(CC && x.s === 'auto')) continue;
      const t = type(i); if (!t) { while (tkw.has(s(i + 1)) && tkw.has(s(i))) i++; continue; }
      let k = t.e; const pv = s(i - 1);
      // pokazivač na funkciju: int (*f)(int)
      if (CC && t.known && s(k) === '(' && s(k + 1) === '*' && T[k + 2] && T[k + 2].k === 'id' && /^[)[]$/.test(s(k + 3))) { put(k + 2); for (let j = i; j < k; j++) role[j] = role[j] || 't'; decl = { b: encl[i] }; i = k + 2; continue; }
      if (T[k] && T[k].k === 'id' && !(kw.has(s(k)) && !id(k)) && k > t.h && s(k) !== 'operator' || (CC && s(k) === 'main')) {
        const adj = !t.ptr, okA = AFT.test(s(k + 1)) || (JV && s(k + 1) === 'throws') || (CS && /^(?:in|is)$/.test(s(k + 1))) || (JV && s(k + 1) === ':') || (CC && s(k + 1) === '::') || (PS && T[k + 1] && T[k + 1].i > code.indexOf('\n', T[k].i));
        const op = CC && !t.known && /^[)\]]$/.test(pv) || T[i - 1] && T[i - 1].k === 'num' || (CS && s(k) === 'when');
        if (okA && !op && (adj || t.known) && !(PS && !t.known)) {
          for (let j = i; j < k; j++) if (T[j].k === 'id') { if (!role[j]) role[j] = 't'; if (!tyKnown(s(j)) && !tkw.has(s(j)) && !kw.has(s(j)) && s(j + 1) !== '::' && s(j + 1) !== '.' && s(j - 1) !== '.' && !(s(j - 1) === '::' && s(j - 2) !== 'std')) unkT.push(j); }
          if (CC && s(k + 1) === '::') { // definicija izvan klase: void S::f(…) { }
            const cn = s(k); role[k] = 't'; let m = k + 2; if (s(m) === '~') m++; if (T[m]) role[m] = 'x'; if (s(m + 1) === '(') { let e = mate[m + 1] + 1; while (e < N && !/^[{;]$/.test(s(e))) e = mate[e] > e ? mate[e] + 1 : e + 1; scopes.push({ a: m, z: s(e) === '{' ? mate[e] : e, k: 'f', of: cn }); } i = m; continue;
          }
          const fn = s(k + 1) === '(' && !PS && (() => { let e = mate[k + 1] + 1; const at = inner(i); if (at.k === 'c' || at.k === 'g') return CC && s(e) === ';' && !(mate[k + 1] === k + 2 || type(k + 2) && T[type(k + 2).e] && /^(?:[,)=[]|)$/.test(T[type(k + 2).e].k === 'id' ? s(type(k + 2).e + 1) : s(type(k + 2).e)) && type(k + 2).known) ? false : true; return s(e) === '{' || (CS && s(e) === '=>') || (CC && (mate[k + 1] === k + 2 || type(k + 2) && type(k + 2).known && T[type(k + 2).e].k === 'id')); })();
          PS ? psPut(k) : put(k, fn);
          let pr = k + 1; if (CS && s(pr) === '<') { const g = gen(pr); if (g > 0) { for (let j = pr; j < g; j++) if (T[j].k === 'id') { types.add(s(j)); role[j] = 'x'; } pr = g; if (s(pr) === '(') { fns.add(s(k)); } } }
          if ((fn || pr > k + 1) && s(pr) === '(') { let e = mate[pr] + 1; while (e < N && !/^(?:[{;]|=>)$/.test(s(e))) e = mate[e] > e ? mate[e] + 1 : e + 1; scopes.push({ a: pr, z: s(e) === '{' ? mate[e] : s(e) === '=>' ? stmtEnd(e + 1) : e, k: 'f' }); decl = null; }
          else { const b = encl[k]; decl = b === -1 || s(b) === '{' || (s(b) === '(' && /^(?:for|using|try)$/.test(s(b - 1))) ? { b } : null; }
          i = k; continue;
        }
      }
      // konstruktor: Ucenik(…) { … }
      if (types.has(x.s) && s(i + 1) === '(' && !PS) { let e = mate[i + 1] + 1; const inC = clsAt(i) && clsAt(i).n === x.s; if (inC) { role[i] = 'x'; while (e < N && !/^[{;]$/.test(s(e))) e = mate[e] > e ? mate[e] + 1 : (s(e) !== ':' && s(e + 1) === '{' && T[e].k === 'id' && CC && s(e - 1) !== ')' ) ? mate[e + 1] + 1 : e + 1; scopes.push({ a: i, z: s(e) === '{' ? mate[e] : e, k: 'f' }); } }
      if (CC && types.has(x.s) && s(i + 1) === '::' && s(i + 2) === x.s) { let e = i + 3; while (e < N && !/^[{;]$/.test(s(e))) e = mate[e] > e ? mate[e] + 1 : e + 1; role[i + 2] = 'x'; scopes.push({ a: i + 2, z: s(e) === '{' ? mate[e] : e, k: 'f', of: x.s }); }
      if (JV && s(i + 1) === '(' && clsAt(i) && s(mate[i + 1] + 1) === '{') { role[i] = 'x'; }
      if (PS && types.has(x.s) && T[i + 1] && T[i + 1].k === 'id' && !kw.has(s(i + 1))) { psPut(i + 1); decl = { b: encl[i] }; }
      if (PS && /^(?:=|←)$/.test(s(i + 1)) && !(/^[.,(]$/.test(pv)) && (T[i - 1] === undefined || code.slice(T[i - 1].i, x.i).includes('\n') || /^[;{]$/.test(pv) || /^(?:onda|činiti|ciniti|inače|inace|čini|cini)$/i.test(pv))) { psPut(i); Object.assign(D[D.length - 1], { asg: true, a: -1, z: N }); role[i] = 'a'; }
    }
    // nabrajanje: enum { A, B }; varijable iza strukture: struct { … } a, b;
    for (const c of cls) {
      if (c.kind === 'enum') { for (let k = c.a + 1, d = true; k < c.z; k++) { if (d && T[k].k === 'id') { role[k] = 'd'; D.push({ n: s(k), a: -1, z: N, i: k, c, top: true, en: true }); d = false; } else if (mate[k] > k) k = mate[k]; else if (s(k) === ',') d = true; else if (s(k) === ';') break; } }
      if (CC) for (let k = c.z + 1; k < N && s(k) !== ';'; k = mate[k] > k ? mate[k] + 1 : k + 1) if (T[k].k === 'id' && !role[k] && /^[}*,&]$/.test(s(k - 1)) && !kw.has(s(k))) put(k);
      if (c.kind === 'record' && s(c.at + 1) === '(') for (const d of D) if (d.i > c.at && d.i < mate[c.at + 1]) { d.a = c.a; d.z = c.z; d.c = c; }
    }
    if (CS) for (const x of cls) for (const d of D) if (d.i > x.at && d.i < x.a && !d.c) { d.a = x.a; d.z = x.z; d.c = x; }
    const member = new Set(tupM), byCls = {}; for (const d of D) if (d.c) { member.add(d.n); if (d.c.n) (byCls[d.c.n] = byCls[d.c.n] || new Set()).add(d.n); }
    for (const c of cls) if (c.kind === 'record') for (const d of D) if (d.c === c) member.add(d.n);
    const clsOf = {}; for (const c of cls) if (c.n) clsOf[c.n] = c;
    const chain = n => { const out = [], q = [n]; while (q.length) { const x = q.pop(); if (out.includes(x)) continue; out.push(x); if (clsOf[x]) q.push(...clsOf[x].base); } return out; };
    // klase u kojima se nalazi i: vlastite i naslijeđene; open = nepoznata osnovna klasa
    const cx = i => { const out = []; let open = false; for (const x of scopes) if (x.a < i && x.z >= i && (x.of || x.k === 'c' && x.c.n)) for (const n of chain(x.of || x.c.n)) { out.push(n); if (!clsOf[n]) open = true; } return { out, open }; };
    const vis = (n, i) => D.some(d => d.n === n && d.a <= i && d.z >= i) || (cl => cl.open || cl.out.some(c => byCls[c] && byCls[c].has(n)))(cx(i));
    const names = i => { const c = cx(i), r = new Set(); for (const d of D) if (d.a <= i && d.z >= i && d.i !== i) r.add(d.n); for (const x of c.out) if (byCls[x]) for (const n of byCls[x]) r.add(n); return r; };
    const inc = CC && LB ? LB.inc(src0) : null, libN = CC && LB ? Object.keys(lib).filter(n => inc.has(lib[n])) : [], uses = new Map(); for (const t of T) if (t.k === 'id') uses.set(t.s, (uses.get(t.s) || 0) + 1);
    const flag = (i, msg) => err.push({ i: T[i].i, n: s(i), msg });
    const M = PS ? null : C ? new Set() : mem(lang), mcand = M && new Set([...member, ...M]);
    if (M) for (const n of fns) mcand.add(n);
    const bad = new Set();
    for (const j of new Set(unkT)) {
      const n = s(j); if (tyKnown(n) || /^[A-Z]$|^T[A-Z]\w*$/.test(n) || (CC && has(lib, n)) || (CC && !C && fns.has(n) && /^>/.test(s(j + 1)))) continue;
      const b = near(n, types, pt, [...kw], cl), low = /^[a-zčćšđž]/.test(n);
      if (b || CC || low) { bad.add(n); flag(j, 'Tip ' + Q(n) + ' nije poznat.' + hint(b)); }
    }
    for (let i = 0; i < N; i++) {
      const x = T[i], n = x.s, pv = s(i - 1), nx = s(i + 1); if (x.k !== 'id' || role[i] && role[i] !== 'a') continue;
      if (kw.has(n) && !(CS && !id(i) && 0) || tkw.has(n) || tyKnown(n) || bad.has(n) || n === 'zb_van') continue;
      if (/^(?:\.|->|\?\.|::)$/.test(pv) && !(JV && pv === '->') && !(pv === '::' && s(i - 2) === 'std')) {
        if (!M || pv === '::' && !CC) continue;
        if (member.has(n) || M.has(n) || fns.has(n) || types.has(n)) continue;
        if (C && pv !== '::' && encl[i] >= 0) { if (s(i - 2) && /^[,{]$/.test(s(i - 2))) { } flag(i, 'Struktura nema član ' + Q(n) + '.' + hint(near(n, member))); continue; }
        const b = nearM(n, member, M); if (b && n.length > 2) flag(i, 'Član ' + Q(n) + ' ne postoji.' + hint(b)); else if (CC && cls.length && !b && /^(?:\.|->)$/.test(pv) && nx !== '(' && !fns.has(n)) flag(i, 'Član ' + Q(n) + ' ne postoji.');
        continue;
      }
      if (nx === '::' || (CS || JV) && nx === ':' && /^[(,]$/.test(pv) || (CC || JV) && nx === ':' && /^[;{}]$/.test(pv)) { if (nx !== ':' && CC) { const b = near(n, types, ['std', 'ios', 'numeric_limits']); if (b) flag(i, 'Ime ' + Q(n) + ' nije deklarirano.' + hint(b)); } continue; }
      if ((CS || PS || C) && nx === '=' && /^[{,]$/.test(pv) && s(encl[i]) === '{' && !cls.some(c => c.a === encl[i])) continue;
      if (role[i] === 'a') { // pseudokod: pridruživanje bez deklaracije; upisano samo jednom i slično drugom imenu
        if (uses.get(n) === 1 && n.length > 3) { const b = near1(n, [...names(i)].filter(y => uses.get(y) > 1)); if (b) flag(i, 'Ime ' + Q(n) + ' pojavljuje se samo ovdje.' + hint(b)); } continue;
      }
      if (vis(n, i)) continue;
      if (CC && has(lib, n)) { if (inc.has(lib[n]) || lang === 'cpp' && inc.size && (/^(?:string|utility|tuple)$/.test(lib[n]) || /^(?:min|max)$/.test(n)) || lang === 'cpp' && /^c(?:stdlib|time|ctype|stdio)$/.test(lib[n]) && inc.has('iostream')) continue; const hd = C ? LB.CN[lib[n]] || lib[n] : lib[n]; if (!inc.has(lib[n])) flag(i, 'Ime ' + Q(n) + ' nije poznato: dodaj #include <' + hd + '>.'); continue; }
      if (FN[lang].includes(n) || cl.has(n) || types.has(n)) continue;
      if (PS && (kw.has(n.toLowerCase()) || pt.has(n.toLowerCase()) || FN.ps.includes(n.toLowerCase()))) continue;
      const nm = names(i), kwc = nx === '(' || nx === '{' || pv === '' || /^[;{})]$/.test(pv) || (T[i + 1] && /^(?:id|num|str)$/.test(T[i + 1].k)) ? [...kw].filter(y => !/^(?:and|or|not|xor|std)$/.test(y)) : W('true false').filter(y => kw.has(y));
      if ((JV || CS) && /^\p{Lu}.*\p{Ll}/u.test(n) && (nx !== '(' || pv === 'new' || pv === '[')) { const b = near(n, nm, [...types, ...cl]); if (b) flag(i, 'Ime ' + Q(n) + ' nije poznato.' + hint(b)); continue; }
      // ime postoji, ali ne ovdje
      const other = D.filter(d => d.n === n && !d.c), lnOf = d => code.slice(0, T[d.i].i).split('\n').length;
      if (other.length) { const aft = other.find(d => d.a > i && inner(d.i).a < i && inner(d.i).z >= i); flag(i, aft ? 'Ime ' + Q(n) + ' koristi se prije deklaracije (redak ' + lnOf(aft) + ').' : 'Ime ' + Q(n) + ' ovdje nije dostupno: deklarirano je u drugom bloku ili funkciji (redak ' + lnOf(other[0]) + ').'); continue; }
      const f = nx === '(', b = f ? near(n, [...nm].filter(y => fns.has(y) || !D.some(d => d.n === y && !d.fn)), kwc, libN, FN[lang], nm) : near(n, nm, kwc, libN, FN[lang], CC ? [] : cl);
      flag(i, (f ? 'Funkcija ' : 'Ime ') + Q(n) + ' nije ' + (f ? 'poznata' : 'deklarirano') + '.' + hint(b));
    }
    return err;
  }
  // jedna razlika u slovu, ali ne na kraju ni u broju (ucenik/ucenici, x1/x2 nisu tipfeleri)
  const near1 = (n, L) => { for (const y of L) if (y.length > 3 && dist(n, y) === 1 && n.replace(/\d/g, '') !== y.replace(/\d/g, '') && !(n.slice(0, -1) === y || y.slice(0, -1) === n || n.slice(0, -1) === y.slice(0, -1)) && n.replace(/_/g, '') !== y.replace(/_/g, '') && n[0].toLowerCase() === y[0].toLowerCase()) return y; return null; };

  /* ---------- JavaScript: opsezi iz acorn stabla ---------- */
  function js(code) {
    if (!self.acorn) importScripts('acorn.js');
    let A; try { A = acorn.parse(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch (e) { return []; }
    const top = { d: new Map(), p: null, f: true }, uses = [], asg = new Map(), mdef = new Set(), muse = []; let dyn = false;
    const pat = (n, f) => { if (!n) return; if (n.type === 'Identifier') f(n); else if (n.type === 'ObjectPattern') n.properties.forEach(q => pat(q.value || q.argument, f)); else if (n.type === 'ArrayPattern') n.elements.forEach(q => pat(q, f)); else if (n.type === 'AssignmentPattern') pat(n.left, f); else if (n.type === 'RestElement') pat(n.argument, f); };
    const fsc = s => { while (!s.f) s = s.p; return s; }, dcl = (s, n, k) => { if (!s.d.has(n.name)) s.d.set(n.name, { i: n.start, k }); };
    const pre = (b, s) => { for (const x0 of b) { const x = x0 && x0.type.startsWith('Export') && x0.declaration || x0; if (!x) continue; if (x.type === 'VariableDeclaration' && x.kind !== 'var') x.declarations.forEach(q => pat(q.id, n => dcl(s, n, 'v'))); if (/^(?:Function|Class)Declaration$/.test(x.type) && x.id) dcl(s, x.id, 'f'); if (x.type === 'ImportDeclaration') x.specifiers.forEach(q => dcl(s, q.local, 'v')); } };
    const vars = (n, s) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(q => vars(q, s)); if (!n.type) return; if (/Function/.test(n.type)) return; if (n.type === 'VariableDeclaration' && n.kind === 'var') n.declarations.forEach(q => pat(q.id, v => dcl(s, v, 'v'))); for (const k in n) if (n[k] && typeof n[k] === 'object') vars(n[k], s); };
    const go = (n, s) => {
      if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(q => go(q, s)); if (!n.type) return;
      const nw = f => ({ d: new Map(), p: s, f });
      switch (n.type) {
        case 'Identifier': uses.push({ n: n.name, i: n.start, s }); return;
        case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': { const q = nw(true); if (n.id && n.type === 'FunctionExpression') dcl(q, n.id, 'f'); n.params.forEach(p => { pat(p, v => dcl(q, v, 'v')); }); n.params.forEach(p => defs(p, q)); if (n.body.type === 'BlockStatement') { pre(n.body.body, q); vars(n.body.body, q); go(n.body.body, q); } else go(n.body, q); return; }
        case 'ClassDeclaration': case 'ClassExpression': { const q = nw(false); if (n.id) dcl(q, n.id, 'f'); go(n.superClass, s); for (const m of n.body.body) { if (m.key && !m.computed) mdef.add(m.key.name); else go(m.key, q); go(m.type === 'StaticBlock' ? m.body : m.value, q); } return; }
        case 'BlockStatement': { const q = nw(false); pre(n.body, q); go(n.body, q); return; }
        case 'SwitchStatement': { go(n.discriminant, s); const q = nw(false); n.cases.forEach(c => pre(c.consequent, q)); n.cases.forEach(c => { go(c.test, q); go(c.consequent, q); }); return; }
        case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': { const q = nw(false), h = n.init || n.left; if (h && h.type === 'VariableDeclaration') { pre([h], q); go(h, q); } else if (n.left) pat(h, v => mk(v, q)); else go(h, q); go(n.test, q); go(n.update, q); go(n.right, q); go(n.body, q); return; }
        case 'CatchClause': { const q = nw(false); pat(n.param, v => dcl(q, v, 'v')); go(n.body, q); return; }
        case 'VariableDeclaration': n.declarations.forEach(q => { defs(q.id, s); go(q.init, s); }); return;
        case 'AssignmentExpression': if (n.left.type === 'Identifier' && n.operator === '=') { mk(n.left, s); go(n.right, s); return; } if (/Pattern/.test(n.left.type)) { defs(n.left, s); pat(n.left, v => mk(v, s)); go(n.right, s); return; } if (n.left.type === 'MemberExpression' && !n.left.computed) mdef.add(n.left.property.name); break;
        case 'MemberExpression': go(n.object, s); if (n.computed) go(n.property, s); else muse.push({ n: n.property.name, i: n.property.start, o: n.object }); return;
        case 'Property': if (n.computed) go(n.key, s); else mdef.add(n.key.name || String(n.key.value)); go(n.value, s); return;
        case 'LabeledStatement': go(n.body, s); return; case 'BreakStatement': case 'ContinueStatement': case 'ImportDeclaration': return;
        case 'CallExpression': if (n.callee.name === 'eval') dyn = true; break; case 'WithStatement': dyn = true; break;
        case 'UnaryExpression': if (n.operator === 'typeof' && n.argument.type === 'Identifier') return; break;
      }
      for (const k in n) if (n[k] && typeof n[k] === 'object') go(n[k], s);
    };
    // zadane vrijednosti parametara i ključevi u uzorcima
    const defs = (n, s) => { if (!n) return; if (n.type === 'AssignmentPattern') { go(n.right, s); defs(n.left, s); } else if (n.type === 'ObjectPattern') n.properties.forEach(q => { if (q.computed) go(q.key, s); defs(q.value || q.argument, s); }); else if (n.type === 'ArrayPattern') n.elements.forEach(q => defs(q, s)); else if (n.type === 'MemberExpression') go(n, s); };
    const find = (n, s) => { for (; s; s = s.p) if (s.d.has(n)) return s.d.get(n); return null; };
    // pridruživanje bez let: globalna varijabla
    const mk = (v, s) => { if (!find(v.name, s)) { if (!asg.has(v.name)) asg.set(v.name, []); asg.get(v.name).push({ n: v.name, i: v.start, s }); } else uses.push({ n: v.name, i: v.start, s, w: true }); };
    pre(A.body, top); vars(A.body, top); go(A.body, top); if (dyn) return [];
    const err = [], cnt = new Map(); for (const u of uses) cnt.set(u.n, (cnt.get(u.n) || 0) + 1);
    const vis = s => { const r = new Set(); for (; s; s = s.p) for (const k of s.d.keys()) r.add(k); for (const k of asg.keys()) r.add(k); return r; };
    const all = new Map(); (function w() { const seen = new Set(); for (const u of uses) for (let s = u.s; s; s = s.p) if (!seen.has(s)) { seen.add(s); for (const [k, v] of s.d) if (!all.has(k)) all.set(k, v); } })();
    for (const u of uses) {
      if (find(u.n, u.s) || asg.has(u.n) || JSG.has(u.n) || u.n === '✖') continue;
      const o = all.get(u.n), f = /^\s*\(/.test(code.slice(u.i + u.n.length));
      err.push({ i: u.i, n: u.n, msg: o ? 'Ime ' + Q(u.n) + ' ovdje nije dostupno: deklarirano je u drugom bloku ili funkciji (redak ' + code.slice(0, o.i).split('\n').length + ').' : (f ? 'Funkcija ' : 'Ime ') + Q(u.n) + ' nije ' + (f ? 'poznata' : 'deklarirano') + '.' + hint(near(u.n, vis(u.s), f || /^\s*(?:$|[\n;])/.test(code.slice(u.i + u.n.length)) ? JSK : ['true', 'false', 'null'], JSG)) });
    }
    for (const [n, L] of asg) if (L.length === 1 && !cnt.has(n) && n.length > 3 && !JSG.has(n)) { const b = near1(n, [...vis(L[0].s)].filter(y => cnt.has(y) && y !== n)); if (b) err.push({ i: L[0].i, n, msg: 'Ime ' + Q(n) + ' nije deklarirano.' + hint(b) }); }
    // članovi: Math.sqtr, polje.pusch
    const known = jsm(), st = { Math, Number, Object, JSON, Array, String, Date, Promise };
    for (const m of muse) {
      if (m.o.type === 'Identifier' && Object.prototype.hasOwnProperty.call(st, m.o.name) && !find(m.o.name, top)) { const L = new Set([...Object.getOwnPropertyNames(st[m.o.name]), 'prototype', 'constructor', 'name', 'length', 'call', 'apply']); if (!L.has(m.n) && !mdef.has(m.n)) err.push({ i: m.i, n: m.n, msg: Q(m.o.name + '.' + m.n) + ' ne postoji.' + hint(near(m.n, L)) }); continue; }
      if (known.has(m.n) || mdef.has(m.n) || m.n.length < 3) continue; const b = nearM(m.n, mdef, known); if (b) err.push({ i: m.i, n: m.n, msg: 'Član ' + Q(m.n) + ' ne postoji.' + hint(b) });
    }
    return err;
  }
  let JM = null;
  const jsm = () => { if (JM) return JM; JM = new Set(W('index input groups lastIndex file log error warn info table dir group groupEnd clear assert count time timeEnd trace debug write stdout stdin stderr argv env exit on once off emit end question close createInterface readFileSync writeFileSync appendFileSync existsSync toString split innerHTML innerText textContent value getElementById querySelector querySelectorAll createElement appendChild addEventListener removeEventListener style classList body head children parentNode target key id className onclick prototype constructor name length message stack now format random getRandomValues href width height getContext fillRect fillStyle beginPath arc fill stroke moveTo lineTo setAttribute getAttribute remove append preventDefault nextTick platform')); for (const o of [Array, String, Number, Object, Map, Set, Date, RegExp, Function, Promise, Symbol, BigInt, Error, Math, JSON]) { for (const q of [o, o.prototype]) if (q) for (const k of Object.getOwnPropertyNames(q)) JM.add(k); } for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf([][Symbol.iterator]()))) JM.add(k); return JM; };

  /* ---------- u retke izvornog koda ---------- */
  const place = (code, E) => { const L = code.split('\n'), off = [0]; for (const x of L) off.push(off[off.length - 1] + x.length + 1); const out = [], seen = new Set(); for (const e of E.sort((a, b) => a.i - b.i)) { let l = 0; while (l + 1 < L.length && off[l + 1] <= e.i) l++; const k = e.i + ':' + e.n; if (seen.has(k)) continue; seen.add(k); out.push({ l: l + 1, c: e.i - off[l], c2: e.i - off[l] + e.n.length, msg: e.msg, n: e.n }); if (out.length >= 30) break; } return out; };
  const L_MATH = S('sqrt sin cos tan pi floor ceil factorial gcd log log10 log2 exp hypot radians degrees');
  self.ZNames = {
    near, near1, hint, Q,
    // uz sintaksnu grešku: krivo napisana ključna riječ u istom retku (whlie, retrun, esle …)
    word(lang, code, l) {
      if (lang === 'pseudo') lang = 'ps'; const K = lang === 'py' ? W('if elif else while for def return break continue pass import from class lambda try except finally with True False None and or not in is print range') : lang === 'js' ? JSK : [...KW[lang], ...PT[lang]];
      const line = (code.split('\n')[l - 1] || '').replace(lang === 'py' ? /#.*|"[^"]*"?|'[^']*'?/g : /\/\/.*|"[^"]*"?|'[^']*'?/g, x => ' '.repeat(x.length)), ks = new Set(K), KL = K.map(plain);
      for (const m of line.matchAll(/(?<![\p{L}\p{N}_.])[\p{L}_][\p{L}\p{N}_]*/gu)) {
        const n = m[0], after = line.slice(m.index + n.length), before = line.slice(0, m.index); if (ks.has(n) || n.length < 2 || /^\s*(?:[=.,)\]+*\/<>-]|$)/.test(after) && !/^\s*$/.test(before + after) || (code.match(new RegExp('(?<![\\p{L}\\p{N}_])' + n + '(?![\\p{L}\\p{N}_])', 'gu')) || []).length > 2) continue;
        let b = null, d = n.length < 4 ? 1.1 : 2.1; K.forEach((x, i) => { const k = KL[i] === plain(n) ? 0.2 : x.length < 3 || n.length < 3 ? 9 : dist(n, x) - ([...x].sort().join('') === [...n].sort().join('') ? 0.4 : 0); if (k < d && k < x.length / 2 + 0.2) { d = k; b = x; } });
        if (b) return { l, c: m.index, c2: m.index + n.length, msg: 'Nepoznata riječ ' + Q(n) + '.' + hint(b) };
      }
      return null;
    },
    check(lang, code) {
      if (lang === 'pseudo') lang = 'ps';
      if (lang === 'ps' && self.psStrip) code = self.psStrip(code);
      // mapa<…> i skup<…>: za provjeru naziva obični tip iste duljine
      if (lang === 'ps' && self.ZMapR && self.ZMapR.has(code)) code = self.ZMapR.kaoTip(code);
      if (lang === 'js') return place(code, js(code));
      if (!KW[lang]) return [];
      if (lang !== 'c' && lang !== 'cpp') return place(code, cLike(code, lang, code));
      // #define se prvo razriješi (broj redaka ostaje isti); stupac se traži u izvornom retku
      let x = code; const df = /^[ \t]*#[ \t]*(?:define|if|ifdef|ifndef|undef)/m.test(code); if (df) { try { x = self.ZDef.expand(code); } catch (e) { return []; } }
      const r = place(x, cLike(x, lang, code)); if (!df) return r;
      const L = code.split('\n'), X = x.split('\n'), cnt = {};
      return r.map(e => { if (L[e.l - 1] === X[e.l - 1]) return e; const k = e.l + ':' + e.n, o = [...(L[e.l - 1] || '').matchAll(new RegExp('(?<![\\p{L}\\p{N}_])' + e.n + '(?![\\p{L}\\p{N}_])', 'gu'))]; const m = o[cnt[k] = (cnt[k] === undefined ? -1 : cnt[k]) + 1]; return m ? { ...e, c: m.index, c2: m.index + e.n.length } : null; }).filter(Boolean);
    },
    // Python: [vrsta, ime, redak, stupac, kandidati, dodatak]
    py(code, A) {
      const L = code.split('\n'), out = [], K = W('print input range len if elif else while for def return break continue pass import from class lambda try except finally with True False None and or not in is'), seen = new Set();
      for (const [k, n, l, c0, C, x] of A) {
        const line = L[l - 1] || ''; let c = line.substr(c0, n.length) === n ? c0 : line.search(new RegExp('(?<![\\p{L}\\p{N}_])' + n + '(?![\\p{L}\\p{N}_])', 'u')); if (c < 0) continue; const id = l + ':' + c; if (seen.has(id)) continue; seen.add(id);
        let msg = '';
        if (k === 'n') { const f = /^\s*\(/.test(line.slice(c + n.length)); msg = !x && L_MATH.has(n) ? 'Ime ' + Q(n) + ' nije uvezeno: dodaj from math import ' + n + '.' : x === 'self' ? 'Ime ' + Q(n) + ' ovdje nije dostupno.' + hint('self.' + n) : x ? 'Ime ' + Q(n) + ' ovdje nije dostupno: vrijedi samo unutar funkcije ili izraza u kojem je nastalo (redak ' + x + ').' : (f ? 'Funkcija ' : 'Ime ') + Q(n) + ' nije ' + (f ? 'poznata' : 'definirano') + '.' + hint(near(n, C[0], K, C[1])); }
        else if (k === 'i') msg = 'Ime ' + Q(n) + ' nije uvezeno: dodaj import ' + n + '.';
        else if (k === 's') { const b = near1(n, C[0]); if (!b) continue; msg = 'Ime ' + Q(n) + ' pojavljuje se samo ovdje.' + hint(b); }
        else if (k === 'm') msg = 'Modul ' + Q(x) + ' nema ' + Q(n) + '.' + hint(near(n, C[0]));
        else if (k === 'a') { if (n.length < 3) continue; const b = nearM(n, C[0], C[1]); if (!b) continue; msg = 'Član ' + Q(n) + ' ne postoji.' + hint(b); }
        else if (k === 'I') { const b = near(n, C[0]); if (!b) continue; msg = 'Modul ' + Q(n) + ' nije pronađen.' + hint(b); }
        out.push({ l, c, c2: c + n.length, msg, n }); if (out.length >= 30) break;
      }
      return out.sort((x, y) => x.l - y.l || x.c - y.c);
    },
    // Python: skupljanje imena iz ast stabla
    PY: String.raw`
import ast as _zb_ast, sys as _zb_sys, builtins as _zb_bi
def _zb_names(src):
    ast = _zb_ast
    try: tree = ast.parse(src)
    except Exception: return []
    L = src.split('\n'); out = []; B = set(dir(_zb_bi)) | {'__name__','__file__','__doc__','__builtins__'}
    SAFE = 'math random string datetime time collections itertools functools statistics re json copy os sys decimal fractions operator heapq bisect dataclasses typing enum abc io cmath array calendar textwrap'.split()
    def col(n, c=None):
        s = L[n.lineno-1] if n.lineno <= len(L) else ''
        return len(s.encode()[:n.col_offset if c is None else c].decode('utf8','ignore'))
    class Sc:
        def __init__(s, p, k): s.p=p; s.k=k; s.d={}; s.g=set()
    top = Sc(None,'m'); uses=[]; mods={}; attrs=[]; adef=set(); star=[False]; first={}; stores={}; loads={}; allsc=[top]
    def bind(sc, name, node):
        t = sc
        while t.k == 'x' and t.p: t = t.p
        if name in t.g: t = top
        t.d.setdefault(name, getattr(node,'lineno',0)); first.setdefault(name, getattr(node,'lineno',0))
    def sub(sc,k):
        n = Sc(sc,k); allsc.append(n); return n
    def args(a, sc, inn):
        for d in a.defaults + [x for x in a.kw_defaults if x]: go(d, sc)
        for x in a.posonlyargs + a.args + a.kwonlyargs + [y for y in (a.vararg, a.kwarg) if y]:
            inn.d[x.arg] = getattr(x,'lineno',0)
            if x.annotation: go(x.annotation, sc)
    def imp(name):
        r = name.split('.')[0]
        if r in SAFE:
            try: return __import__(name, fromlist=['x'])
            except Exception: return None
        return None
    def go(n, sc):
        if isinstance(n, list):
            for x in n: go(x, sc)
            return
        if not isinstance(n, ast.AST): return
        if isinstance(n, ast.Name):
            if isinstance(n.ctx, ast.Load) or isinstance(n.ctx, ast.Del):
                uses.append((n, sc)); loads[n.id] = loads.get(n.id,0)+1
            else:
                bind(sc, n.id, n); stores.setdefault(n.id, []).append(n)
            return
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)):
            bind(sc, n.name, n); adef.add(n.name); loads[n.name] = loads.get(n.name,0)+1
            go(n.decorator_list, sc); f = sub(sc,'f'); args(n.args, sc, f)
            if n.returns: go(n.returns, sc)
            for x in ast.walk(n):
                if isinstance(x, ast.Global): f.g |= set(x.names)
            go(n.body, f); return
        if isinstance(n, ast.Lambda):
            f = sub(sc,'f'); args(n.args, sc, f); go(n.body, f); return
        if isinstance(n, ast.ClassDef):
            bind(sc, n.name, n); loads[n.name] = loads.get(n.name,0)+1; go(n.decorator_list, sc); go(n.bases, sc); go([k.value for k in n.keywords], sc)
            c = sub(sc,'c'); go(n.body, c); adef.update(c.d); return
        if isinstance(n, (ast.ListComp, ast.SetComp, ast.GeneratorExp, ast.DictComp)):
            c = sub(sc,'f')
            for i, g in enumerate(n.generators):
                go(g.iter, sc if i == 0 else c); go(g.target, c); go(g.ifs, c)
            if isinstance(n, ast.DictComp): go(n.key, c); go(n.value, c)
            else: go(n.elt, c)
            return
        if isinstance(n, ast.NamedExpr):
            bind(sc, n.target.id, n); loads[n.target.id] = 1; go(n.value, sc); return
        if isinstance(n, ast.AugAssign) and isinstance(n.target, ast.Name):
            go(n.value, sc); uses.append((n.target, sc)); loads[n.target.id] = loads.get(n.target.id,0)+1; return
        if isinstance(n, ast.Import):
            for a in n.names:
                nm = a.asname or a.name.split('.')[0]; bind(sc, nm, n); loads[nm] = 1
                m = imp(a.name if a.asname else a.name.split('.')[0])
                if m is not None: mods[nm] = m
                else: chk(a, a.name)
            return
        if isinstance(n, ast.ImportFrom):
            m = imp(n.module or '') if not n.level else None
            if m is None and n.module and not n.level: chk(n.names[0], n.module, n)
            for a in n.names:
                if a.name == '*':
                    if m is not None:
                        for x in dir(m): bind(sc, x, n); loads[x] = 1
                    else: star[0] = True
                else:
                    nm = a.asname or a.name; bind(sc, nm, n); loads[nm] = 1
                    if m is not None and not hasattr(m, a.name) and imp(n.module + '.' + a.name) is None: out.append(['m', a.name, a.lineno, col(a), [dir(m)], n.module])
            return
        if isinstance(n, ast.ExceptHandler) and n.name: bind(sc, n.name, n); loads[n.name] = 1
        if isinstance(n, (ast.Global, ast.Nonlocal)):
            for x in n.names:
                if isinstance(n, ast.Global): top.d.setdefault(x, n.lineno)
            return
        if isinstance(n, ast.keyword): go(n.value, sc); return
        if type(n).__name__ in ('MatchAs','MatchStar') and n.name: bind(sc, n.name, n); loads[n.name] = 1
        if type(n).__name__ == 'MatchMapping' and n.rest: bind(sc, n.rest, n)
        if isinstance(n, ast.Attribute):
            if isinstance(n.ctx, ast.Store): adef.add(n.attr)
            else: attrs.append((n, sc))
        if isinstance(n, ast.Constant) and isinstance(n.value, str): adef.update(n.value.replace(',',' ').split()[:20])
        for x in ast.iter_child_nodes(n): go(x, sc)
    def chk(node, name, frm=None):
        import importlib.util
        r = name.split('.')[0]
        try: ok = importlib.util.find_spec(r) is not None
        except Exception: ok = True
        if not ok:
            nd = frm or node; out.append(['I', r, nd.lineno, col(nd), [SAFE], ''])
        ext[0] = True
    ext = [False]
    go(tree.body, top)
    if star[0]: return []
    for n, sc in uses:
        if n.id in ('exec','eval','globals','locals','vars'): return []
    def vis(name, sc):
        s = sc; f = True
        while s:
            if name in s.d and (s.k != 'c' or f): return True
            f = False; s = s.p
        return name in B
    def cand(sc):
        r = set(); s = sc
        while s: r |= set(s.d); s = s.p
        return sorted(r)
    BL = sorted(x for x in B if not x.startswith('_') and x[0].islower())
    for n, sc in uses:
        if vis(n.id, sc): continue
        if n.id in SAFE and n.id not in first: out.append(['i', n.id, n.lineno, col(n), [], '']); continue
        ln = ''
        for s in allsc:
            if n.id in s.d:
                ln = 'self' if s.k == 'c' else (s.d[n.id] or '')
                if s.k == 'c': break
        out.append(['n', n.id, n.lineno, col(n), [cand(sc), BL], ln])
    seenall = {}
    for k, v in stores.items():
        if len(v) == 1 and k not in loads and len(k) > 3 and k not in B:
            out.append(['s', k, v[0].lineno, col(v[0]), [[x for x in stores if x != k and x in loads]], ''])
    T = set()
    for t in (str,list,dict,set,frozenset,tuple,int,float,complex,bytes,bytearray,range,object,type,type(_zb_names),type(x for x in ()),Exception,OSError,_zb_sys.stdout.__class__): T.update(dir(t))
    import io
    for t in (io.TextIOWrapper, io.BytesIO, io.StringIO): T.update(dir(t))
    for m in mods.values():
        T.update(dir(m))
        for x in list(vars(m).values()):
            if isinstance(x, type): T.update(dir(x))
    PT = sorted(x for x in T if not x.startswith('_'))
    for n, sc in attrs:
        v = n.value; e = getattr(n,'end_col_offset',None)
        c = len(L[n.end_lineno-1].encode()[:e].decode('utf8','ignore')) - len(n.attr) if e else col(n)
        if isinstance(v, ast.Name) and v.id in mods and first.get(v.id) and vis(v.id, sc):
            m = mods[v.id]
            if not hasattr(m, n.attr) and n.attr not in adef: out.append(['m', n.attr, n.end_lineno, c, [[x for x in dir(m) if not x.startswith('_')]], v.id])
            continue
        if ext[0] or n.attr in T or n.attr in adef: continue
        out.append(['a', n.attr, n.end_lineno, c, [sorted(x for x in adef if x.isidentifier()), PT], ''])
    return out
`
  };
})();
