import slugifyLib from "slugify";

/**
 * Bilingual SEO Slug Generator (English + Urdu -> Clean SEO Slugs)
 *
 * Uses `slugify` for ASCII normalization paired with an Urdu news vocabulary
 * dictionary, positional Roman-Urdu phonetic transliteration, stopword removal,
 * and strict whole-word truncation so slugs never break mid-word or end on filler words.
 */

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "of", "in", "on", "at", "to", "for",
  "with", "by", "from", "into", "over", "under", "about", "after", "before",
  "during", "between", "through", "against", "regarding", "alleged", "as",
  "is", "are", "was", "were", "be", "been", "being", "that", "this", "these",
  "those", "its", "their", "his", "her", "who", "whom", "which", "how",
  // Roman-Urdu common postpositions / particles
  "ka", "ki", "ke", "ko", "se", "mein", "min", "par", "pr", "ne", "aur",
  "aor", "ya", "aik", "ek", "liye", "lie", "kilie", "kelie", "bhi", "tak",
  "tk", "hain", "hai", "tha", "thi", "the", "kar", "kr", "karne", "krne",
  "hone", "hua", "hui", "hue", "gaya", "gayi", "gaye", "liye", "wala",
  "wale", "wali", "oale", "mutaliq", "mtalq", "mutabiq", "baad", "bad",
  "qabl", "qbl", "doran", "janib", "janb", "taraf", "se", "ke", "ki",
  "rhne", "sb", "bri", "digr", "fi",
]);

// Longest-first phrase & word mapping for common Urdu newsroom terms
const URDU_PHRASES = [
  ["پاک چین", "pak china"],
  ["اسلام آباد", "islamabad"],
  ["راولپنڈی", "rawalpindi"],
  ["فیصل آباد", "faisalabad"],
  ["گلگت بلتستان", "gilgit baltistan"],
  ["خیبر پختونخوا", "kpk"],
  ["ملک بھر", "countrywide"],
  ["لاہور ہائیکورٹ", "lahore high court"],
  ["سپریم کورٹ", "supreme court"],
  ["ہائیکورٹ", "high court"],
  ["ہائی کورٹ", "high court"],
  ["وزیر اعظم", "pm"],
  ["وزیراعظم", "pm"],
  ["وزیر اعلیٰ", "cm"],
  ["وزیراعلیٰ", "cm"],
  ["وزیر خارجہ", "foreign minister"],
  ["ہائی کمشنر", "high commissioner"],
  ["پیپلز پارٹی", "peoples party"],
  ["مسلم لیگ ن", "pmln"],
  ["پی ٹی آئی", "pti"],
  ["پی ایس ایل", "psl"],
  ["اسٹاک ایکسچینج", "stock exchange"],
  ["شناختی کارڈ", "cnic"],
  ["میڈیکل ریکارڈ", "medical records"],
  ["ہیلتھ کیئر", "healthcare"],
  ["گروپ فوٹو", "group photo"],
  ["کریک ڈاؤن", "crackdown"],
  ["حکمت عملی", "strategy"],
  ["سرمایہ کاری", "investment"],
  ["معاشی ترقی", "economic growth"],
  ["معاشی استحکام", "economic stability"],
  ["خلائی تحقیق", "space research"],
  ["خلائی سفر", "space mission"],
  ["سائنسی تعاون", "science cooperation"],
  ["ایوانِ نمائندگان", "house"],
  ["ایوان نمائندگان", "house"],
  ["ستارہ مارکیٹ", "sitara market"],
  ["میلوڈی سینما", "melody cinema"],
  ["عمران خان", "imran khan"],
  ["بلاول بھٹو زرداری", "bilawal bhutto zardari"],
  ["جین میریٹ", "jane marriott"],
  ["ارباب نیاز", "arbab niaz"],
  ["عطا اللہ خان", "attaullah khan"],
  ["اپنا گھر پروگرام", "apna ghar program"],
  ["اپنا گھر", "apna ghar"],
  ["عام آدمی", "common citizen"],
  ["برف باری", "snowfall"],
  ["آبنائے ہرمز", "strait hormuz"],
  ["جیو نیوز", "geo news"],
  ["سعودی عرب", "saudi arabia"],
  ["سب سے بڑی", "largest"],
  ["نئی بلندیوں", "new heights"],
  ["اہم خبر", "important news"],
  ["برطانوی", "british"],
  ["برطانیہ", "uk"],
  ["پاکستان", "pakistan"],
  ["پاکستانی", "pakistani"],
  ["پنجاب", "punjab"],
  ["سندھ", "sindh"],
  ["لاہور", "lahore"],
  ["کراچی", "karachi"],
  ["پشاور", "peshawar"],
  ["کوئٹہ", "quetta"],
  ["ملتان", "multan"],
  ["چین", "china"],
  ["امریکی", "us"],
  ["امریکہ", "usa"],
  ["افغانستان", "afghanistan"],
  ["بھارت", "india"],
  ["بھارتی", "indian"],
  ["پرتگال", "portugal"],
  ["ایران", "iran"],
  ["ترکی", "turkey"],
  ["ترنول", "tarnol"],
  ["ڈیموکریٹس", "democrats"],
  ["کہکشاں", "kehkashan"],
  ["پروگرام", "program"],
  ["اسٹیڈیم", "stadium"],
  ["کرکٹ", "cricket"],
  ["پولیس", "police"],
  ["منشیات", "drugs"],
  ["فروشوں", "dealers"],
  ["چرس", "hashish"],
  ["ملزمان", "suspects"],
  ["ملزم", "accused"],
  ["گرفتار", "arrested"],
  ["برآمد", "recovered"],
  ["فراڈ", "fraud"],
  ["چرچ", "church"],
  ["قریب", "near"],
  ["نقد", "cash"],
  ["کروڑ", "crore"],
  ["لاکھ", "lakh"],
  ["روپے", "rs"],
  ["پیٹرول", "petrol"],
  ["ڈیزل", "diesel"],
  ["بجلی", "electricity"],
  ["سولر", "solar"],
  ["قیمتوں", "prices"],
  ["قیمت", "price"],
  ["مزید", "further"],
  ["نئی", "new"],
  ["نیا", "new"],
  ["نئے", "new"],
  ["مقرر", "fixed"],
  ["کمی", "cut"],
  ["اضافہ", "increase"],
  ["لیٹر", "liter"],
  ["گاڑیوں", "vehicles"],
  ["نمبر", "number"],
  ["مالکان", "owners"],
  ["فیصلہ", "decision"],
  ["اہم", "major"],
  ["بڑا", "big"],
  ["مریضوں", "patients"],
  ["محفوظ", "secure"],
  ["چیلنجز", "challenges"],
  ["چیلنج", "challenge"],
  ["اقدام", "move"],
  ["معدنی خزانے", "mineral wealth"],
  ["معدنی", "mineral"],
  ["خزانے", "wealth"],
  ["امکانات", "prospects"],
  ["امکان", "expected"],
  ["عالمی", "global"],
  ["تجارت", "trade"],
  ["زراعت", "agriculture"],
  ["شعبوں", "sectors"],
  ["دیگر", "other"],
  ["تعاون", "cooperation"],
  ["اتفاق", "agreement"],
  ["ملاقات", "meeting"],
  ["دوطرفہ", "bilateral"],
  ["تعلقات", "relations"],
  ["گفتگو", "talks"],
  ["دوستی", "friendship"],
  ["باب", "chapter"],
  ["نوجوانوں", "youth"],
  ["پیش رفت", "breakthrough"],
  ["بلندیوں", "heights"],
  ["میدان", "field"],
  ["روشناس", "introduced"],
  ["موسم", "weather"],
  ["خشک", "dry"],
  ["سرد", "cold"],
  ["دھند", "fog"],
  ["اسموگ", "smog"],
  ["بارش", "rain"],
  ["پیشگوئی", "forecast"],
  ["جھوٹی", "fake"],
  ["جائیداد", "property"],
  ["درخواست", "application"],
  ["پہلی", "first"],
  ["سزا", "sentence"],
  ["قید", "jail"],
  ["جرمانہ", "fine"],
  ["نام", "name"],
  ["تبدیل", "renamed"],
  ["بحال", "restore"],
  ["شہری", "citizen"],
  ["شہریوں", "citizens"],
  ["عمر", "age"],
  ["بغیر", "without"],
  ["لائسنس", "license"],
  ["ڈرائیونگ", "driving"],
  ["کمرشل", "commercial"],
  ["استعمال", "use"],
  ["انکوائری", "inquiry"],
  ["مطالبہ", "demand"],
  ["مبینہ", "alleged"],
  ["پلاٹوں", "plots"],
  ["اکثریت", "majority"],
  ["نشستیں", "seats"],
  ["جیت", "wins"],
  ["تیراکی", "swim"],
  ["جنگی", "war"],
  ["صورتحال", "situation"],
  ["تیراک", "swimmer"],
  ["تجربہ", "story"],
  ["حیران کن", "astonishing"],
  ["مستقبل", "future"],
  ["پائیدار", "sustainable"],
  ["ذہین", "smart"],
  ["جامع", "comprehensive"],
  ["ضرورت", "need"],
  ["رہنماؤں", "leaders"],
  ["دولہا", "groom"],
  ["ہمراہ", "with"],
  ["گھنٹے", "hours"],
  ["سال", "years"],
  ["خواب", "dream"],
  ["تعبیر", "reality"],
  ["خوشحال", "prosperous"],
  ["دیر لوئر", "lower dir"],
  ["لنگر خانہ", "langar khana"],
  ["مفت کھانا", "free food"],
  ["روزانہ", "daily"],
  ["کامیاب", "successful"],
  ["خبر", "news"],
  ["خبریں", "news"],
];

const URDU_CHAR_MAP = {
  ا: "a", آ: "a", ب: "b", پ: "p", ت: "t", ٹ: "t", ث: "s",
  ج: "j", چ: "ch", ح: "h", خ: "kh", د: "d", ڈ: "d", ذ: "z",
  ر: "r", ڑ: "r", ز: "z", ژ: "zh", س: "s", ش: "sh", ص: "s",
  ض: "z", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "q",
  ک: "k", گ: "g", ل: "l", م: "m", ن: "n", ں: "n", و: "o",
  ہ: "h", ھ: "h", ء: "", ی: "i", ے: "e", ؤ: "o", ئ: "i",
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
};

function normalizeArabicUrdu(text) {
  return String(text || "")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u200C\u200D]/g, "")
    .replace(/[أإ]/g, "ا")
    .replace(/ى/g, "ی")
    .replace(/ة/g, "ہ")
    .replace(/ك/g, "ک")
    .replace(/[’‘'“”"`،۔؟!,:;()\[\]{}]/g, " ");
}

function transliterateWord(word) {
  let out = "";
  const chars = Array.from(word);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === "ا" && i > 0 && i < chars.length - 1) {
      out += "a";
    } else if (ch === "و" && i === 0) {
      out += "w";
    } else if (ch === "ی" && i === 0) {
      out += "y";
    } else if (ch === "ہ" && i === chars.length - 1) {
      out += "a";
    } else if (URDU_CHAR_MAP[ch] !== undefined) {
      out += URDU_CHAR_MAP[ch];
    } else if (/[a-zA-Z0-9-]/.test(ch)) {
      out += ch;
    }
  }
  return out;
}

export function transliterateUrdu(text) {
  if (!text) return "";
  let work = ` ${normalizeArabicUrdu(text)} `;

  for (const [phrase, latin] of URDU_PHRASES) {
    if (work.includes(phrase)) {
      work = work.split(phrase).join(` ${latin} `);
    }
  }

  return work
    .split(/\s+/)
    .map((token) => (/[\u0600-\u06FF]/.test(token) ? transliterateWord(token) : token))
    .filter(Boolean)
    .join(" ");
}

function buildWholeWordSlug(rawText, { maxLength = 60, maxWords = 8 } = {}) {
  const normalizedDecimals = String(rawText || "").replace(/(\d)\.(\d)/g, "$1-$2");
  const clean = slugifyLib(normalizedDecimals, {
    lower: true,
    strict: true,
    trim: true,
  });
  if (!clean) return "";

  const allTokens = clean.split("-").filter(Boolean);
  const meaningful = allTokens.filter((w) => !STOPWORDS.has(w) && (w.length > 1 || /^\d+$/.test(w)));
  const tokens = meaningful.length >= 3 ? meaningful : allTokens;

  const picked = [];
  const seen = new Set();
  let totalLen = 0;

  for (const word of tokens) {
    if (picked.length >= maxWords) break;
    if (seen.has(word)) continue;
    const nextLen = totalLen === 0 ? word.length : totalLen + 1 + word.length;
    if (nextLen > maxLength) break;
    picked.push(word);
    seen.add(word);
    totalLen = nextLen;
  }

  // Fallback if the very first token exceeded maxLength
  if (picked.length === 0 && tokens[0]) {
    return tokens[0].slice(0, maxLength).replace(/-+$/g, "");
  }

  // Strip any accidental trailing stopword if >= 3 words remain
  while (picked.length > 3 && STOPWORDS.has(picked[picked.length - 1])) {
    picked.pop();
  }

  return picked.join("-");
}

export function generateSeoSlug({ titleEn = "", titleUr = "", focusKeyword = "" }) {
  const hasEn = Boolean(titleEn && String(titleEn).trim());
  const hasKw = Boolean(focusKeyword && String(focusKeyword).trim());

  let raw = "";
  if (hasEn) {
    raw = titleEn;
  } else if (hasKw) {
    raw = /[\u0600-\u06FF]/.test(focusKeyword)
      ? transliterateUrdu(focusKeyword)
      : focusKeyword;
  } else if (titleUr) {
    raw = transliterateUrdu(titleUr);
  }

  const slug = buildWholeWordSlug(raw, { maxLength: 60, maxWords: 8 });
  return slug || `story-${Date.now().toString(36)}`;
}
