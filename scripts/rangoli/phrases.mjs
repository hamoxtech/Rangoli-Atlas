/**
 * Merges neighbouring identical shapes in a ring-by-ring description:
 * ["a six-pointed star", "a six-pointed star"] → ["two six-pointed stars"],
 * ["a ring of twelve lotus petals" ×2] → ["two rings of twelve lotus petals"].
 * Only "a …"/"an …" phrases are merged; counted ones ("eight pairs of
 * leaves") are left alone.
 */
const COUNT = ["", "", "two", "three", "four", "five", "six"];

function plural(phrase) {
  const body = phrase.replace(/^an? /, "");
  const [head, ...rest] = body.split(" of ");
  const words = head.split(" ");
  const noun = words.at(-1);
  words[words.length - 1] = /(s|x|ch|sh)$/.test(noun) ? `${noun}es` : `${noun}s`;
  return [words.join(" "), ...rest].join(" of ");
}

export function mergeRepeats(phrases) {
  const out = [];
  for (let i = 0; i < phrases.length; ) {
    let j = i + 1;
    while (j < phrases.length && phrases[j] === phrases[i]) j++;
    const run = j - i;
    out.push(run > 1 && /^an? /.test(phrases[i]) && COUNT[run] ? `${COUNT[run]} ${plural(phrases[i])}` : phrases[i]);
    if (run > 1 && !(/^an? /.test(phrases[i]) && COUNT[run])) for (let k = 1; k < run; k++) out.push(phrases[i]);
    i = j;
  }
  return out;
}

/** "a, b and c" → ["a", "b", "c"] (the inverse of the generators' listJoin). */
export function splitList(text) {
  const last = text.lastIndexOf(" and ");
  if (last === -1) return [text];
  return [...text.slice(0, last).split(", "), text.slice(last + 5)];
}
