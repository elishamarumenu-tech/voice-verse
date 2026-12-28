/**
 * Canonical 66-book Bible metadata shared between server, client, and voice parser.
 * Includes English names, abbreviations, common speech-recognition variants,
 * Telugu book names, Telugu spoken/alternate spellings, and romanized Telugu aliases.
 */
export const BIBLE_BOOKS = [
  // Old Testament (39 books)
  {
    id: 'GEN', order: 1, testament: 'OT', name: 'Genesis', chapters: 50,
    enAliases: ['gen', 'ge', 'gn', 'genesis', 'jenesis', 'genisis'],
    teName: 'ఆదికాండము',
    teAliases: ['ఆదికాండము', 'ఆదికాండం', 'ఆది', 'adhikandamu', 'adikandam', 'adikandamu', 'aadikandamu']
  },
  {
    id: 'EXO', order: 2, testament: 'OT', name: 'Exodus', chapters: 40,
    enAliases: ['exo', 'ex', 'exod', 'exodus', 'exidus', 'eksodus'],
    teName: 'నిర్గమకాండము',
    teAliases: ['నిర్గమకాండము', 'నిర్గమకాండం', 'నిర్గమ', 'nirgamakandamu', 'nirgamakandam', 'nirgama']
  },
  {
    id: 'LEV', order: 3, testament: 'OT', name: 'Leviticus', chapters: 27,
    enAliases: ['lev', 'le', 'lv', 'leviticus', 'leviticas', 'levetikus'],
    teName: 'లేవీయకాండము',
    teAliases: ['లేవీయకాండము', 'లేవీయకాండం', 'లేవీయ', 'లేవి', 'leviyakandamu', 'leviyakandam', 'leviya']
  },
  {
    id: 'NUM', order: 4, testament: 'OT', name: 'Numbers', chapters: 36,
    enAliases: ['num', 'nu', 'nm', 'nb', 'number', 'numbers'],
    teName: 'సంఖ్యాకాండము',
    teAliases: ['సంఖ్యాకాండము', 'సంఖ్యాకాండం', 'సంఖ్యా', 'సంఖ్య', 'sankhyakandamu', 'sankhyakandam', 'sankhya']
  },
  {
    id: 'DEU', order: 5, testament: 'OT', name: 'Deuteronomy', chapters: 34,
    enAliases: ['deu', 'de', 'dt', 'deut', 'deuteronomy', 'dutronomy', 'deuteronamy'],
    teName: 'ద్వితీయోపదేశకాండము',
    teAliases: ['ద్వితీయోపదేశకాండము', 'ద్వితీయోపదేశకాండం', 'ద్వితీయోపదేశ', 'ద్వితీయ', 'dwitiyopadeshakandamu', 'dwitiyopadesham', 'dvitiyopadesakandamu']
  },
  {
    id: 'JOS', order: 6, testament: 'OT', name: 'Joshua', chapters: 24,
    enAliases: ['jos', 'josh', 'joshua', 'joshwa'],
    teName: 'యెహోషువ',
    teAliases: ['యెహోషువ', 'యెహోషువా', 'యహోషువ', 'yehoshuva', 'joshuva']
  },
  {
    id: 'JDG', order: 7, testament: 'OT', name: 'Judges', chapters: 21,
    enAliases: ['jdg', 'judg', 'jg', 'jdg', 'judges', 'judge'],
    teName: 'న్యాయాధిపతులు',
    teAliases: ['న్యాయాధిపతులు', 'న్యాయాధిపతుల', 'న్యాయాధిపతి', 'nyayadhipathulu', 'nyayadhipatulu']
  },
  {
    id: 'RUT', order: 8, testament: 'OT', name: 'Ruth', chapters: 4,
    enAliases: ['rut', 'ru', 'rth', 'ruth', 'root'],
    teName: 'రూతు',
    teAliases: ['రూతు', 'రూత్', 'ruthu', 'ruth']
  },
  {
    id: '1SA', order: 9, testament: 'OT', name: '1 Samuel', chapters: 31,
    enAliases: ['1sa', '1sam', '1sm', '1 sam', '1 samuel', 'first samuel', '1st samuel', 'one samuel', 'i samuel', 'i sam'],
    teName: '1 సమూయేలు',
    teAliases: ['1 సమూయేలు', 'మొదటి సమూయేలు', '1సమూయేలు', 'మొదటి సమూయేలు గ్రంథం', 'modati samuyelu', '1 samuyelu', 'first samuyelu']
  },
  {
    id: '2SA', order: 10, testament: 'OT', name: '2 Samuel', chapters: 24,
    enAliases: ['2sa', '2sam', '2sm', '2 sam', '2 samuel', 'second samuel', '2nd samuel', 'two samuel', 'ii samuel', 'ii sam'],
    teName: '2 సమూయేలు',
    teAliases: ['2 సమూయేలు', 'రెండవ సమూయేలు', 'రెండో సమూయేలు', '2సమూయేలు', 'rendava samuyelu', '2 samuyelu']
  },
  {
    id: '1KI', order: 11, testament: 'OT', name: '1 Kings', chapters: 22,
    enAliases: ['1ki', '1kgs', '1kg', '1 kings', '1 king', 'first kings', '1st kings', 'one kings', 'i kings'],
    teName: '1 రాజులు',
    teAliases: ['1 రాజులు', 'మొదటి రాజులు', '1రాజులు', 'modati rajulu', '1 rajulu']
  },
  {
    id: '2KI', order: 12, testament: 'OT', name: '2 Kings', chapters: 25,
    enAliases: ['2ki', '2kgs', '2kg', '2 kings', '2 king', 'second kings', '2nd kings', 'two kings', 'ii kings'],
    teName: '2 రాజులు',
    teAliases: ['2 రాజులు', 'రెండవ రాజులు', 'రెండో రాజులు', '2రాజులు', 'rendava rajulu', '2 rajulu']
  },
  {
    id: '1CH', order: 13, testament: 'OT', name: '1 Chronicles', chapters: 29,
    enAliases: ['1ch', '1chr', '1chron', '1 chronicles', 'first chronicles', '1st chronicles', 'one chronicles', 'i chronicles', '1 chronicle'],
    teName: '1 దినవృత్తాంతములు',
    teAliases: ['1 దినవృత్తాంతములు', 'మొదటి దినవృత్తాంతములు', '1 దినవృత్తాంతాలు', 'మొదటి దినవృత్తాంతాలు', '1దినవృత్తాంతములు', 'modati dinavruttanthamulu', '1 dinavruttantamulu']
  },
  {
    id: '2CH', order: 14, testament: 'OT', name: '2 Chronicles', chapters: 36,
    enAliases: ['2ch', '2chr', '2chron', '2 chronicles', 'second chronicles', '2nd chronicles', 'two chronicles', 'ii chronicles', '2 chronicle'],
    teName: '2 దినవృత్తాంతములు',
    teAliases: ['2 దినవృత్తాంతములు', 'రెండవ దినవృత్తాంతములు', 'రెండో దినవృత్తాంతములు', '2 దినవృత్తాంతాలు', 'రెండవ దినవృత్తాంతాలు', '2దినవృత్తాంతములు', 'rendava dinavruttanthamulu']
  },
  {
    id: 'EZR', order: 15, testament: 'OT', name: 'Ezra', chapters: 10,
    enAliases: ['ezr', 'ezra', 'ezera'],
    teName: 'ఎజ్రా',
    teAliases: ['ఎజ్రా', 'ఎజ్జ్రా', 'ezra']
  },
  {
    id: 'NEH', order: 16, testament: 'OT', name: 'Nehemiah', chapters: 13,
    enAliases: ['neh', 'ne', 'nehemiah', 'nehimiah', 'nemiyah'],
    teName: 'నెహెమ్యా',
    teAliases: ['నెహెమ్యా', 'నెహెమియా', 'నెహెమ్య', 'nehemya', 'nehemiya']
  },
  {
    id: 'EST', order: 17, testament: 'OT', name: 'Esther', chapters: 10,
    enAliases: ['est', 'esth', 'es', 'esther', 'ester'],
    teName: 'ఎస్తేరు',
    teAliases: ['ఎస్తేరు', 'ఎస్తేర్', 'estheru', 'esther']
  },
  {
    id: 'JOB', order: 18, testament: 'OT', name: 'Job', chapters: 42,
    enAliases: ['job', 'jb'],
    teName: 'యోబు',
    teAliases: ['యోబు', 'yobu', 'jobu']
  },
  {
    id: 'PSA', order: 19, testament: 'OT', name: 'Psalms', chapters: 150,
    enAliases: ['psa', 'ps', 'pslm', 'psm', 'psalm', 'psalms', 'salm', 'salms', 'palm', 'palms', 'sam', 'sams', 'psal'],
    teName: 'కీర్తనల గ్రంథము',
    teAliases: ['కీర్తనల గ్రంథము', 'కీర్తనల గ్రంథం', 'కీర్తనలు', 'కీర్తన', 'keerthanalu', 'kirtanalu', 'keerthana', 'kirtana']
  },
  {
    id: 'PRO', order: 20, testament: 'OT', name: 'Proverbs', chapters: 31,
    enAliases: ['pro', 'prov', 'pr', 'prv', 'proverb', 'proverbs', 'proverbz'],
    teName: 'సామెతలు',
    teAliases: ['సామెతలు', 'సామెతల గ్రంథము', 'సామెతల గ్రంథం', 'సామెత', 'samethalu', 'sametalu']
  },
  {
    id: 'ECC', order: 21, testament: 'OT', name: 'Ecclesiastes', chapters: 12,
    enAliases: ['ecc', 'eccl', 'eccles', 'ec', 'ecclesiastes', 'ecclesiastic', 'eclesiastes'],
    teName: 'ప్రసంగి',
    teAliases: ['ప్రసంగి', 'ప్రసంగి గ్రంథము', 'prasangi']
  },
  {
    id: 'SNG', order: 22, testament: 'OT', name: 'Song of Solomon', chapters: 8,
    enAliases: ['sng', 'song', 'sos', 'so', 'canticles', 'song of solomon', 'song of songs', 'songs of solomon', 'songs'],
    teName: 'పరమగీతము',
    teAliases: ['పరమగీతము', 'పరమగీతం', 'పరమ గీతము', 'పరమ గీతం', 'paramageethamu', 'paramageetham', 'paramagitamu']
  },
  {
    id: 'ISA', order: 23, testament: 'OT', name: 'Isaiah', chapters: 66,
    enAliases: ['isa', 'is', 'isaiah', 'isiah', 'iziah', 'isaya'],
    teName: 'యెషయా',
    teAliases: ['యెషయా', 'యెశయా', 'యేషయా', 'yeshaya', 'yeshayaa']
  },
  {
    id: 'JER', order: 24, testament: 'OT', name: 'Jeremiah', chapters: 52,
    enAliases: ['jer', 'je', 'jr', 'jeremiah', 'jeramiah', 'jeremy'],
    teName: 'యిర్మీయా',
    teAliases: ['యిర్మీయా', 'యిరెమీయా', 'యెర్మీయా', 'yirmiya', 'yeremiya']
  },
  {
    id: 'LAM', order: 25, testament: 'OT', name: 'Lamentations', chapters: 5,
    enAliases: ['lam', 'la', 'lamentation', 'lamentations'],
    teName: 'విలాపవాక్యములు',
    teAliases: ['విలాపవాక్యములు', 'విలాపవాక్యాలు', 'విలాప వాక్యములు', 'vilapavakyamulu', 'vilapavakyalu']
  },
  {
    id: 'EZK', order: 26, testament: 'OT', name: 'Ezekiel', chapters: 48,
    enAliases: ['ezk', 'eze', 'ezek', 'ezekiel', 'ezekial', 'ezikiel'],
    teName: 'యెహెజ్కేలు',
    teAliases: ['యెహెజ్కేలు', 'యెహెజ్కేల్', 'యేహెజ్కేలు', 'yehezkelu', 'yehejkelu']
  },
  {
    id: 'DAN', order: 27, testament: 'OT', name: 'Daniel', chapters: 12,
    enAliases: ['dan', 'da', 'dn', 'daniel', 'danial'],
    teName: 'దానియేలు',
    teAliases: ['దానియేలు', 'దానియేల్', 'daniyelu', 'danielu']
  },
  {
    id: 'HOS', order: 28, testament: 'OT', name: 'Hosea', chapters: 14,
    enAliases: ['hos', 'ho', 'hosea', 'hozea'],
    teName: 'హోషేయ',
    teAliases: ['హోషేయ', 'హోశేయ', 'hoseya', 'hosheya']
  },
  {
    id: 'JOL', order: 29, testament: 'OT', name: 'Joel', chapters: 3,
    enAliases: ['jol', 'joe', 'jl', 'joel', 'joal'],
    teName: 'యోవేలు',
    teAliases: ['యోవేలు', 'యోయెలు', 'యోవేల్', 'yovelu', 'yoyelu']
  },
  {
    id: 'AMO', order: 30, testament: 'OT', name: 'Amos', chapters: 9,
    enAliases: ['amo', 'am', 'amos'],
    teName: 'ఆమోసు',
    teAliases: ['ఆమోసు', 'ఆమోస్', 'amosu', 'amos']
  },
  {
    id: 'OBA', order: 31, testament: 'OT', name: 'Obadiah', chapters: 1,
    enAliases: ['oba', 'ob', 'obad', 'obadiah', 'obediah'],
    teName: 'ఓబద్యా',
    teAliases: ['ఓబద్యా', 'ఒబద్యా', 'obadya']
  },
  {
    id: 'JON', order: 32, testament: 'OT', name: 'Jonah', chapters: 4,
    enAliases: ['jon', 'jnh', 'jonah', 'jona'],
    teName: 'యోనా',
    teAliases: ['యోనా', 'యోన', 'yona', 'yonaa']
  },
  {
    id: 'MIC', order: 33, testament: 'OT', name: 'Micah', chapters: 7,
    enAliases: ['mic', 'mi', 'micah', 'mika'],
    teName: 'మీకా',
    teAliases: ['మీకా', 'మీఖా', 'meeka', 'mika', 'meekha']
  },
  {
    id: 'NAM', order: 34, testament: 'OT', name: 'Nahum', chapters: 3,
    enAliases: ['nam', 'na', 'nah', 'nahum'],
    teName: 'నహూము',
    teAliases: ['నహూము', 'నహూమ్', 'nahumu', 'nahum']
  },
  {
    id: 'HAB', order: 35, testament: 'OT', name: 'Habakkuk', chapters: 3,
    enAliases: ['hab', 'hb', 'habakkuk', 'habakuk', 'habbacuk'],
    teName: 'హబక్కూకు',
    teAliases: ['హబక్కూకు', 'హబక్కుకు', 'హబక్కూక్', 'habakkuku']
  },
  {
    id: 'ZEP', order: 36, testament: 'OT', name: 'Zephaniah', chapters: 3,
    enAliases: ['zep', 'zeph', 'zp', 'zephaniah', 'zefaniah'],
    teName: 'జెఫన్యా',
    teAliases: ['జెఫన్యా', 'జెఫనియా', 'zephanya', 'zefanya']
  },
  {
    id: 'HAG', order: 37, testament: 'OT', name: 'Haggai', chapters: 2,
    enAliases: ['hag', 'hg', 'haggai', 'hagai'],
    teName: 'హగ్గయి',
    teAliases: ['హగ్గయి', 'హగ్గై', 'haggayi', 'haggai']
  },
  {
    id: 'ZEC', order: 38, testament: 'OT', name: 'Zechariah', chapters: 14,
    enAliases: ['zec', 'zech', 'zc', 'zechariah', 'zachariah', 'zekariah'],
    teName: 'జెకర్యా',
    teAliases: ['జెకర్యా', 'జెకరియా', 'జకర్యా', 'jekarya', 'zecharya', 'zekarya']
  },
  {
    id: 'MAL', order: 39, testament: 'OT', name: 'Malachi', chapters: 4,
    enAliases: ['mal', 'ml', 'malachi', 'malaki', 'malachai'],
    teName: 'మలాకీ',
    teAliases: ['మలాకీ', 'మలాకి', 'malaki', 'malakee']
  },

  // New Testament (27 books)
  {
    id: 'MAT', order: 40, testament: 'NT', name: 'Matthew', chapters: 28,
    enAliases: ['mat', 'mt', 'matt', 'matthew', 'mathew', 'mathu', 'mathew'],
    teName: 'మత్తయి',
    teAliases: ['మత్తయి', 'మత్తయి సువార్త', 'మత్తయి రాసిన సువార్త', 'matthayi', 'matthai', 'matthay']
  },
  {
    id: 'MRK', order: 41, testament: 'NT', name: 'Mark', chapters: 16,
    enAliases: ['mrk', 'mk', 'mr', 'mark', 'marc'],
    teName: 'మార్కు',
    teAliases: ['మార్కు', 'మార్కు సువార్త', 'మార్క్', 'marku', 'mark']
  },
  {
    id: 'LUK', order: 42, testament: 'NT', name: 'Luke', chapters: 24,
    enAliases: ['luk', 'lk', 'lu', 'luke', 'look'],
    teName: 'లూకా',
    teAliases: ['లూకా', 'లూకా సువార్త', 'లూక', 'luka', 'looka']
  },
  {
    id: 'JHN', order: 43, testament: 'NT', name: 'John', chapters: 21,
    enAliases: ['jhn', 'jn', 'joh', 'john', 'jon', 'jhon', 'gospel of john'],
    teName: 'యోహాను',
    teAliases: ['యోహాను', 'యోహాను సువార్త', 'యోహాను రాసిన సువార్త', 'యోహాన్', 'yohanu', 'yohaanu', 'yohan']
  },
  {
    id: 'ACT', order: 44, testament: 'NT', name: 'Acts', chapters: 28,
    enAliases: ['act', 'ac', 'acts', 'act of apostles', 'acts of the apostles', 'axe'],
    teName: 'అపొస్తలుల కార్యములు',
    teAliases: ['అపొస్తలుల కార్యములు', 'అపొస్తలుల కార్యాలు', 'అపోస్తలుల కార్యములు', 'అపొస్తలులు', 'apostalula karyamulu', 'apostalula karyalu', 'karyamulu']
  },
  {
    id: 'ROM', order: 45, testament: 'NT', name: 'Romans', chapters: 16,
    enAliases: ['rom', 'ro', 'rm', 'roman', 'romans', 'romens'],
    teName: 'రోమీయులకు',
    teAliases: ['రోమీయులకు', 'రోమన్లకు', 'రోమీయులు', 'రోమా', 'romiyulaku', 'romeeyulaku', 'romiyulu']
  },
  {
    id: '1CO', order: 46, testament: 'NT', name: '1 Corinthians', chapters: 16,
    enAliases: ['1co', '1cor', '1 cor', '1 corinthians', '1 corinthian', 'first corinthians', '1st corinthians', 'one corinthians', 'i corinthians', 'i cor', 'first corinthian'],
    teName: '1 కొరింథీయులకు',
    teAliases: ['1 కొరింథీయులకు', 'మొదటి కొరింథీయులకు', 'మొదటి కొరింథీ', 'మొదటి కొరింతియులకు', '1కొరింథీయులకు', '1 కొరింతి', 'modati korinthiyulaku', '1 korinthiyulaku']
  },
  {
    id: '2CO', order: 47, testament: 'NT', name: '2 Corinthians', chapters: 13,
    enAliases: ['2co', '2cor', '2 cor', '2 corinthians', '2 corinthian', 'second corinthians', '2nd corinthians', 'two corinthians', 'ii corinthians', 'ii cor', 'second corinthian'],
    teName: '2 కొరింథీయులకు',
    teAliases: ['2 కొరింథీయులకు', 'రెండవ కొరింథీయులకు', 'రెండో కొరింథీయులకు', 'రెండవ కొరింథీ', '2కొరింథీయులకు', 'rendava korinthiyulaku', '2 korinthiyulaku']
  },
  {
    id: 'GAL', order: 48, testament: 'NT', name: 'Galatians', chapters: 6,
    enAliases: ['gal', 'ga', 'galatian', 'galatians', 'galations'],
    teName: 'గలతీయులకు',
    teAliases: ['గలతీయులకు', 'గలతీయులు', 'గలతి', 'galathiyulaku', 'galatiyulaku']
  },
  {
    id: 'EPH', order: 49, testament: 'NT', name: 'Ephesians', chapters: 6,
    enAliases: ['eph', 'ep', 'ephes', 'ephesian', 'ephesians', 'efesians'],
    teName: 'ఎఫెసీయులకు',
    teAliases: ['ఎఫెసీయులకు', 'ఎఫెసీయులు', 'ఎఫెసి', 'efesiyulaku', 'ephesiyulaku']
  },
  {
    id: 'PHP', order: 50, testament: 'NT', name: 'Philippians', chapters: 4,
    enAliases: ['php', 'phil', 'pp', 'philippian', 'philippians', 'fillipians', 'filipians'],
    teName: 'ఫిలిప్పీయులకు',
    teAliases: ['ఫిలిప్పీయులకు', 'ఫిలిప్పీయులు', 'ఫిలిప్పీ', 'philippiyulaku', 'filippiyulaku']
  },
  {
    id: 'COL', order: 51, testament: 'NT', name: 'Colossians', chapters: 4,
    enAliases: ['col', 'co', 'colossian', 'colossians', 'colosians'],
    teName: 'కొలొస్సయులకు',
    teAliases: ['కొలొస్సయులకు', 'కొలస్సయులకు', 'కొలొస్సయులు', 'కొలస్సి', 'kolossayulaku', 'colossayulaku']
  },
  {
    id: '1TH', order: 52, testament: 'NT', name: '1 Thessalonians', chapters: 5,
    enAliases: ['1th', '1thess', '1 thess', '1 thessalonians', 'first thessalonians', '1st thessalonians', 'one thessalonians', 'i thessalonians', 'i thess'],
    teName: '1 థెస్సలొనీకయులకు',
    teAliases: ['1 థెస్సలొనీకయులకు', 'మొదటి థెస్సలొనీకయులకు', 'మొదటి తెస్సలొనీకయులకు', '1థెస్సలొనీకయులకు', 'modati thessalonikayulaku']
  },
  {
    id: '2TH', order: 53, testament: 'NT', name: '2 Thessalonians', chapters: 3,
    enAliases: ['2th', '2thess', '2 thess', '2 thessalonians', 'second thessalonians', '2nd thessalonians', 'two thessalonians', 'ii thessalonians', 'ii thess'],
    teName: '2 థెస్సలొనీకయులకు',
    teAliases: ['2 థెస్సలొనీకయులకు', 'రెండవ థెస్సలొనీకయులకు', 'రెండో థెస్సలొనీకయులకు', 'రెండవ తెస్సలొనీకయులకు', '2థెస్సలొనీకయులకు', 'rendava thessalonikayulaku']
  },
  {
    id: '1TI', order: 54, testament: 'NT', name: '1 Timothy', chapters: 6,
    enAliases: ['1ti', '1tim', '1 tim', '1 timothy', 'first timothy', '1st timothy', 'one timothy', 'i timothy', 'i tim'],
    teName: '1 తిమోతికి',
    teAliases: ['1 తిమోతికి', 'మొదటి తిమోతికి', 'మొదటి తిమోతి', '1తిమోతికి', 'modati timothiki', '1 timothiki']
  },
  {
    id: '2TI', order: 55, testament: 'NT', name: '2 Timothy', chapters: 4,
    enAliases: ['2ti', '2tim', '2 tim', '2 timothy', 'second timothy', '2nd timothy', 'two timothy', 'ii timothy', 'ii tim'],
    teName: '2 తిమోతికి',
    teAliases: ['2 తిమోతికి', 'రెండవ తిమోతికి', 'రెండో తిమోతికి', 'రెండవ తిమోతి', '2తిమోతికి', 'rendava timothiki', '2 timothiki']
  },
  {
    id: 'TIT', order: 56, testament: 'NT', name: 'Titus', chapters: 3,
    enAliases: ['tit', 'ti', 'titus', 'tytus'],
    teName: 'తీతుకు',
    teAliases: ['తీతుకు', 'తీతు', 'theethuku', 'tituku', 'titu']
  },
  {
    id: 'PHM', order: 57, testament: 'NT', name: 'Philemon', chapters: 1,
    enAliases: ['phm', 'phlm', 'phm', 'philemon', 'filemon'],
    teName: 'ఫిలేమోనుకు',
    teAliases: ['ఫిలేమోనుకు', 'ఫిలేమోను', 'philemonuku', 'filemonuku']
  },
  {
    id: 'HEB', order: 58, testament: 'NT', name: 'Hebrews', chapters: 13,
    enAliases: ['heb', 'he', 'hebrew', 'hebrews', 'hebroos'],
    teName: 'హెబ్రీయులకు',
    teAliases: ['హెబ్రీయులకు', 'హెబ్రీయులు', 'హెబ్రీ', 'hebriyulaku', 'hebreeyulaku']
  },
  {
    id: 'JAS', order: 59, testament: 'NT', name: 'James', chapters: 5,
    enAliases: ['jas', 'jm', 'jam', 'james', 'jamez'],
    teName: 'యాకోబు',
    teAliases: ['యాకోబు', 'యాకోబుకు', 'yakobu', 'yaakobu']
  },
  {
    id: '1PE', order: 60, testament: 'NT', name: '1 Peter', chapters: 5,
    enAliases: ['1pe', '1pet', '1pt', '1 pet', '1 peter', 'first peter', '1st peter', 'one peter', 'i peter', 'i pet'],
    teName: '1 పేతురు',
    teAliases: ['1 పేతురు', 'మొదటి పేతురు', '1పేతురు', 'modati pethuru', '1 pethuru']
  },
  {
    id: '2PE', order: 61, testament: 'NT', name: '2 Peter', chapters: 3,
    enAliases: ['2pe', '2pet', '2pt', '2 pet', '2 peter', 'second peter', '2nd peter', 'two peter', 'ii peter', 'ii pet'],
    teName: '2 పేతురు',
    teAliases: ['2 పేతురు', 'రెండవ పేతురు', 'రెండో పేతురు', '2పేతురు', 'rendava pethuru', '2 pethuru']
  },
  {
    id: '1JN', order: 62, testament: 'NT', name: '1 John', chapters: 5,
    enAliases: ['1jn', '1joh', '1jhn', '1 john', 'first john', '1st john', 'one john', 'i john', 'i jn'],
    teName: '1 యోహాను',
    teAliases: ['1 యోహాను', 'మొదటి యోహాను', '1యోహాను', 'modati yohanu', '1 yohanu']
  },
  {
    id: '2JN', order: 63, testament: 'NT', name: '2 John', chapters: 1,
    enAliases: ['2jn', '2joh', '2jhn', '2 john', 'second john', '2nd john', 'two john', 'ii john', 'ii jn'],
    teName: '2 యోహాను',
    teAliases: ['2 యోహాను', 'రెండవ యోహాను', 'రెండో యోహాను', '2యోహాను', 'rendava yohanu', '2 yohanu']
  },
  {
    id: '3JN', order: 64, testament: 'NT', name: '3 John', chapters: 1,
    enAliases: ['3jn', '3joh', '3jhn', '3 john', 'third john', '3rd john', 'three john', 'iii john', 'iii jn'],
    teName: '3 యోహాను',
    teAliases: ['3 యోహాను', 'మూడవ యోహాను', 'మూడో యోహాను', '3యోహాను', 'mudava yohanu', 'moodava yohanu', '3 yohanu']
  },
  {
    id: 'JUD', order: 65, testament: 'NT', name: 'Jude', chapters: 1,
    enAliases: ['jud', 'jde', 'jd', 'jude'],
    teName: 'యూదా',
    teAliases: ['యూదా', 'యూద', 'yuda', 'yudha']
  },
  {
    id: 'REV', order: 66, testament: 'NT', name: 'Revelation', chapters: 22,
    enAliases: ['rev', 're', 'rv', 'revelation', 'revelations', 'revilation', 'apocalypse'],
    teName: 'ప్రకటన గ్రంథము',
    teAliases: ['ప్రకటన గ్రంథము', 'ప్రకటన గ్రంథం', 'ప్రకటన', 'prakatana', 'prakatana grandhamu']
  }
];

export const BOOKS_BY_ID = new Map(BIBLE_BOOKS.map((b) => [b.id, b]));
export const BOOKS_BY_ORDER = new Map(BIBLE_BOOKS.map((b) => [b.order, b]));
