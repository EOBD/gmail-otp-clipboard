// Finds the one-time code in a message's subject + snippet.
// Loaded before content.js in the Gmail tab, and by test.html.

const LABEL_GAP = 40;    // "code: 1234" - a labelled code may be 4 to 8 digits
const CONTEXT_GAP = 120; // an unlabelled code must be 6 digits, this close to an OTP word

// Words that name the code itself.
const LABEL = new RegExp(
  String.raw`\b(?:passcodes?|codes?|otp|pin|passwords?|c[oó]digo|codice|kod)\b` +
    String.raw`|קוד|סיסמ|код|пароль|验证码|驗證碼|校验码|認証コード|確認コード|인증번호`,
  "gi",
);
// "promo code", "zip code", "error code": a code, but not a one-time code.
const NOT_OTP_LABEL = new RegExp(
  String.raw`\b(?:promo(?:tion)?|discount|coupon|voucher|referral|invite|gift|zip|postal|area|` +
    String.raw`country|qr|bar|source|error|status|product|tracking|booking|reference|order|` +
    String.raw`invoice)\s+$`,
  "i",
);
// Words that only say the mail is about signing in.
const CONTEXT = new RegExp(
  String.raw`\b(?:verif\w*|authenticat\w*|one[- ]time|2fa|two[- ](?:factor|step)|log ?in|` +
    String.raw`sign[- ]?in|sign[- ]?up|security|confirm\w*|activat\w*|bestätig\w*|v[ée]rif\w*)\b` +
    String.raw`|אימות|חד[- ]פעמי|כניסה|התחברות|подтвержд|doğrulama`,
  "gi",
);
// A number introduced as something else: "order no. 123456", "card ending in 1234".
const OTHER_NUMBER = new RegExp(
  String.raw`(?:\b(?:order|invoice|receipt|ref(?:erence)?|ticket|case|tracking|shipment|parcel|` +
    String.raw`account|acct|customer|member(?:ship)?|booking|reservation|flight|phone|tel|mobile|` +
    String.raw`call|fax|card|ending(?: in| with)?|zip|postal|amount|total|balance|price)` +
    String.raw`|הזמנה|חשבונית|טלפון|אסמכתא|חשבון|כרטיס)` +
    String.raw`(?:\s+(?:number|no\.?|num|nr\.?|id|מספר))?\s*[:#.–-]?\s*$`,
  "i",
);
// 123456, 123-456, 123 456, 1234-5678 or 4 to 8 digits; not part of a longer number,
// word, phone, date, price, link or colour, and not followed by a unit.
const NUMBER = new RegExp(
  String.raw`(?<![\dA-Za-z#.,/@$€£₪+*=])(?<!\d[- ])` +
    String.raw`(\d{3}[- ]\d{3}|\d{4}[- ]\d{4}|\d{4,8})` +
    String.raw`(?![\dA-Za-z/@]|[-.,:]\d| \d{3,}` +
    String.raw`|\s?(?:usd|eur|ils|nis|gbp|kg|km|mb|gb|kb|px|points|pts|seconds|secs|minutes|` +
    String.raw`mins|hours|days|views|users|items|שקל|ש"ח)\b|\s?[₪$€£%])`,
  "gi",
);

function spans(text, pattern) {
  return [...text.matchAll(pattern)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
}

/** The one-time code in a subject + snippet, or null. */
function findCode(text) {
  const labels = spans(text, LABEL).filter(
    (label) => !NOT_OTP_LABEL.test(text.slice(Math.max(0, label.start - 14), label.start)),
  );
  const context = spans(text, CONTEXT);
  let best = null;
  for (const m of text.matchAll(NUMBER)) {
    const start = m.index;
    const end = start + m[0].length;
    const digits = m[1].replace(/\D/g, "");
    if (/^0+$/.test(digits)) continue;
    if (OTHER_NUMBER.test(text.slice(Math.max(0, start - 30), start))) continue;

    const gap = (word) => (word.end <= start ? start - word.end : word.start - end);
    const toLabel = Math.min(...labels.map(gap));
    const toAny = Math.min(toLabel, ...context.map(gap));
    const looksLikeYear = /^(?:19|20)\d\d$/.test(digits);
    let rank; // lower is better: labelled codes first, then by distance
    if (toLabel <= (looksLikeYear ? 12 : LABEL_GAP)) rank = toLabel;
    else if (digits.length === 6 && toAny <= CONTEXT_GAP) rank = 1000 + toAny;
    else continue;
    if (best === null || rank < best.rank) best = { rank, code: digits };
  }
  return best && best.code;
}
