/**
 * English and Telugu spoken number word conversion for Bible voice references.
 * Supports cardinals and ordinals up to 176 (max verse count in Psalms 119).
 */

const EN_ONES = {
  zero: 0, one: 1, first: 1, '1st': 1, won: 1,
  two: 2, second: 2, '2nd': 2, too: 2,
  three: 3, third: 3, '3rd': 3,
  four: 4, fourth: 4, '4th': 4,
  five: 5, fifth: 5, '5th': 5,
  six: 6, sixth: 6, '6th': 6,
  seven: 7, seventh: 7, '7th': 7,
  eight: 8, eighth: 8, '8th': 8,
  nine: 9, ninth: 9, '9th': 9,
  ten: 10, tenth: 10, '10th': 10,
  eleven: 11, eleventh: 11, '11th': 11,
  twelve: 12, twelfth: 12, '12th': 12,
  thirteen: 13, thirteenth: 13, '13th': 13,
  fourteen: 14, fourteenth: 14, '14th': 14,
  fifteen: 15, fifteenth: 15, '15th': 15,
  sixteen: 16, sixteenth: 16, '16th': 16,
  seventeen: 17, seventeenth: 17, '17th': 17,
  eighteen: 18, eighteenth: 18, '18th': 18,
  nineteen: 19, nineteenth: 19, '19th': 19
};

const EN_TENS = {
  twenty: 20, twentieth: 20,
  thirty: 30, thirtieth: 30,
  forty: 40, fourty: 40, fortieth: 40,
  fifty: 50, fiftieth: 50,
  sixty: 60, sixtieth: 60,
  seventy: 70, seventieth: 70,
  eighty: 80, eightieth: 80,
  ninety: 90, ninetieth: 90
};

// Telugu number words (cardinals, ordinals, and common spoken variants)
const TE_EXACT = {
  // 1 - 19
  'ఒకటి': 1, 'ఒకటో': 1, 'ఒకటవ': 1, 'ఒకటొవ': 1, 'మొదటి': 1, 'ఒక్క': 1, 'ఒక': 1,
  'రెండు': 2, 'రెండవ': 2, 'రెండో': 2, 'రెండోవ': 2,
  'మూడు': 3, 'మూడవ': 3, 'మూడో': 3,
  'నాలుగు': 4, 'నాలుగవ': 4, 'నాలుగో': 4,
  'ఐదు': 5, 'అయిదు': 5, 'ఐదవ': 5, 'ఐదో': 5, 'అయిదవ': 5,
  'ఆరు': 6, 'ఆరవ': 6, 'ఆరో': 6,
  'ఏడు': 7, 'ఏడవ': 7, 'ఏడో': 7,
  'ఎనిమిది': 8, 'ఎనిమిదవ': 8, 'ఎనిమిదో': 8,
  'తొమ్మిది': 9, 'తొమ్మిదవ': 9, 'తొమ్మిదో': 9,
  'పది': 10, 'పదవ': 10, 'పదో': 10,
  'పదకొండు': 11, 'పదకొండవ': 11, 'పన్నెండు': 12, 'పన్నెండవ': 12,
  'పదమూడు': 13, 'పదమూడవ': 13, 'పద్నాలుగు': 14, 'పదునాలుగు': 14,
  'పదిహేను': 15, 'పదిహేనవ': 15, 'పదహారు': 16, 'పదహారవ': 16,
  'పదిహేడు': 17, 'పదిహేడవ': 17, 'పద్దెనిమిది': 18, 'పదునెనిమిది': 18,
  'పంతొమ్మిది': 19, 'పందొమ్మిది': 19
};

const TE_TENS = {
  'ఇరవై': 20, 'ఇరువై': 20,
  'ముప్పై': 30, 'ముప్పది': 30,
  'నలభై': 40, 'నలువది': 40, 'నలబై': 40,
  'యాభై': 50, 'ఏభై': 50, 'యాబై': 50,
  'అరవై': 60, 'అరువై': 60,
  'డెబ్బై': 70, 'డబ్బై': 70,
  'ఎనభై': 80, 'ఎనబై': 80,
  'తొంభై': 90, 'తొంబై': 90
};

const TE_HUNDREDS = {
  'వంద': 100, 'నూరు': 100, 'నూట': 100, 'ఒకవంద': 100
};

// Telugu digit characters 0-9 -> ASCII
const TE_DIGITS = {
  '౦': '0', '౧': '1', '౨': '2', '౩': '3', '౪': '4',
  '౫': '5', '౬': '6', '౭': '7', '౮': '8', '౯': '9'
};

export function normalizeDigits(str) {
  return str.replace(/[౦-౯]/g, (ch) => TE_DIGITS[ch] ?? ch);
}

/**
 * Normalizes a Roman numeral book prefix ("I", "II", "III") to "1", "2", "3".
 */
export function romanPrefixToNumber(token) {
  const t = token.toLowerCase();
  if (t === 'i') return 1;
  if (t === 'ii') return 2;
  if (t === 'iii') return 3;
  return null;
}

/**
 * Book-prefix ordinal words (used before numbered books like "1 Corinthians").
 * Avoids converting bare "one" inside unrelated contexts.
 */
export function parseBookPrefixNumber(token) {
  const t = normalizeDigits(token).toLowerCase().trim();
  if (/^[123]$/.test(t)) return Number(t);
  if (t === 'first' || t === '1st' || t === 'one' || t === 'i' || t === 'మొదటి' || t === 'ఒకటవ' || t === 'ఒకటో') return 1;
  if (t === 'second' || t === '2nd' || t === 'two' || t === 'ii' || t === 'రెండవ' || t === 'రెండో') return 2;
  if (t === 'third' || t === '3rd' || t === 'three' || t === 'iii' || t === 'మూడవ' || t === 'మూడో') return 3;
  return null;
}

/**
 * Replaces spoken English & Telugu number phrases in a token array with numeric strings.
 * E.g. ["chapter", "three", "verse", "twenty", "three"] -> ["chapter", "3", "verse", "23"]
 * E.g. ["అధ్యాయం", "మూడు", "వచనం", "పదహారు"] -> ["అధ్యాయం", "3", "వచనం", "16"]
 */
export function convertNumberWords(tokens) {
  const out = [];
  let i = 0;

  while (i < tokens.length) {
    const t = normalizeDigits(tokens[i]);
    const next = i + 1 < tokens.length ? normalizeDigits(tokens[i + 1]) : null;
    const next2 = i + 2 < tokens.length ? normalizeDigits(tokens[i + 2]) : null;
    const next3 = i + 3 < tokens.length ? normalizeDigits(tokens[i + 3]) : null;

    // Pure digits already
    if (/^\d+$/.test(t)) {
      out.push(t);
      i += 1;
      continue;
    }

    // English hundred: "one hundred [and] nineteen" / "hundred [and] nineteen"
    if ((t === 'one' || t === 'a') && next === 'hundred') {
      let val = 100;
      let step = 2;
      if (next2 === 'and') step = 3;
      const after = i + step < tokens.length ? tokens[i + step] : null;
      const after2 = i + step + 1 < tokens.length ? tokens[i + step + 1] : null;
      if (after && EN_TENS[after] !== undefined) {
        val += EN_TENS[after];
        step += 1;
        if (after2 && EN_ONES[after2] !== undefined && EN_ONES[after2] < 10) {
          val += EN_ONES[after2];
          step += 1;
        }
      } else if (after && EN_ONES[after] !== undefined) {
        val += EN_ONES[after];
        step += 1;
      }
      out.push(String(val));
      i += step;
      continue;
    }

    if (t === 'hundred') {
      let val = 100;
      let step = 1;
      if (next === 'and') step = 2;
      const after = i + step < tokens.length ? tokens[i + step] : null;
      const after2 = i + step + 1 < tokens.length ? tokens[i + step + 1] : null;
      if (after && EN_TENS[after] !== undefined) {
        val += EN_TENS[after];
        step += 1;
        if (after2 && EN_ONES[after2] !== undefined && EN_ONES[after2] < 10) {
          val += EN_ONES[after2];
          step += 1;
        }
      } else if (after && EN_ONES[after] !== undefined) {
        val += EN_ONES[after];
        step += 1;
      }
      out.push(String(val));
      i += step;
      continue;
    }

    // English tens (+ optional ones)
    if (EN_TENS[t] !== undefined) {
      let val = EN_TENS[t];
      let step = 1;
      if (next && EN_ONES[next] !== undefined && EN_ONES[next] > 0 && EN_ONES[next] < 10) {
        val += EN_ONES[next];
        step = 2;
      }
      out.push(String(val));
      i += step;
      continue;
    }

    // English ones / teens / ordinals
    if (EN_ONES[t] !== undefined) {
      // Preserve "to" / "too" ambiguity when it acts as a range keyword between numbers
      if (t === 'too' && out.length > 0 && /^\d+$/.test(out[out.length - 1]) && next && /^\d+$/.test(next)) {
        out.push('to');
        i += 1;
        continue;
      }
      out.push(String(EN_ONES[t]));
      i += 1;
      continue;
    }

    // Telugu hundreds: "నూట పంతొమ్మిది" / "నూట ఇరవై మూడు" / "వంద"
    if (TE_HUNDREDS[t] !== undefined) {
      let val = 100;
      let step = 1;
      if (next && TE_TENS[next] !== undefined) {
        val += TE_TENS[next];
        step = 2;
        if (next2 && TE_EXACT[next2] !== undefined && TE_EXACT[next2] < 10) {
          val += TE_EXACT[next2];
          step = 3;
        }
      } else if (next && TE_EXACT[next] !== undefined && TE_EXACT[next] < 20) {
        val += TE_EXACT[next];
        step = 2;
      }
      out.push(String(val));
      i += step;
      continue;
    }

    // Telugu tens (+ optional ones): "ఇరవై మూడు" -> 23
    if (TE_TENS[t] !== undefined) {
      let val = TE_TENS[t];
      let step = 1;
      if (next && TE_EXACT[next] !== undefined && TE_EXACT[next] > 0 && TE_EXACT[next] < 10) {
        val += TE_EXACT[next];
        step = 2;
      }
      out.push(String(val));
      i += step;
      continue;
    }

    // Telugu exact 1..19
    if (TE_EXACT[t] !== undefined) {
      out.push(String(TE_EXACT[t]));
      i += 1;
      continue;
    }

    // Check Telugu compound words without space like "ఇరవైమూడు"? Skip complex sandhi, keep raw.
    if (next3 === undefined) {
      // unused lint-free
    }
    out.push(t);
    i += 1;
  }

  return out;
}
