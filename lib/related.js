/**
 * "More designs like this": scores every other design on what makes a good
 * next drawing (same style, a similar dot grid and dot arrangement, a similar
 * difficulty, the same occasion, a shared motif, the same white or colour
 * palette) and keeps the best, saving the last place for a different style
 * when one is relevant. Pure, no imports, so it is unit-tested directly.
 */
export const RELATED_WEIGHTS = {
  sameCategory: 3,
  sameGridSize: 2,
  nearGridSize: 1, // within 2 dots across
  sameDifficulty: 2,
  nextDifficulty: 1,
  sharedOccasion: 2,
  sameArrangement: 1, // ner pulli with ner pulli, idukku with idukku
  sharedMotif: 2, // a motif other than the generic "geometric"
  samePalette: 1,
};
const ARRANGEMENT = { square: "ner", diamond: "ner", staggered: "idukku" };

/** Returns { score, reasons } for `other` as a follow-up to `design`. */
export function scoreRelated(design, other, difficultyRank) {
  const w = RELATED_WEIGHTS;
  const reasons = [];
  let score = 0;
  const add = (points, reason) => {
    score += points;
    reasons.push(reason);
  };

  if (other.category === design.category) add(w.sameCategory, "category");

  const a = design.grid?.size;
  const b = other.grid?.size;
  if (a && b) {
    if (a === b) add(w.sameGridSize, "dots");
    else if (Math.abs(a - b) <= 2) add(w.nearGridSize, "dots");
  }

  const gap = Math.abs(difficultyRank(design.difficulty) - difficultyRank(other.difficulty));
  if (gap === 0) add(w.sameDifficulty, "difficulty");
  else if (gap === 1) add(w.nextDifficulty, "difficulty");

  if (other.occasions.some((occasion) => design.occasions.includes(occasion))) add(w.sharedOccasion, "occasion");

  const arrangement = ARRANGEMENT[design.grid?.type];
  if (arrangement && arrangement === ARRANGEMENT[other.grid?.type]) add(w.sameArrangement, "arrangement");
  const motifs = (design.motifs ?? []).filter((motif) => motif !== "geometric");
  if ((other.motifs ?? []).some((motif) => motifs.includes(motif))) add(w.sharedMotif, "motif");
  if (design.palette && design.palette === other.palette) add(w.samePalette, "palette");

  return { score, reasons };
}

/**
 * Best `limit` designs after `design`. Ties go to the closer total dot count,
 * then to the order of `designs` (the catalogue's learning order). If every
 * pick is in the same style, the last place goes to the best relevant design
 * in another style, so the suggestions lead somewhere new.
 */
export function rankRelated(design, designs, { difficultyRank, limit = 3 }) {
  const ranked = sortRelated(design, designs, difficultyRank);
  const picks = ranked.slice(0, limit);
  if (limit >= 3 && picks.length === limit && picks.every((pick) => pick.design.category === design.category)) {
    const elsewhere = ranked.slice(limit).find((entry) => entry.design.category !== design.category && entry.reasons.length > 0);
    if (elsewhere) picks[limit - 1] = elsewhere;
  }
  return picks;
}

function sortRelated(design, designs, difficultyRank) {
  const dots = design.grid?.dots ?? 0;
  return designs
    .map((other, index) => ({ other, index }))
    .filter(({ other }) => other.slug !== design.slug)
    .map((entry) => ({ ...entry, ...scoreRelated(design, entry.other, difficultyRank) }))
    .sort(
      (x, y) =>
        y.score - x.score ||
        Math.abs((x.other.grid?.dots ?? 0) - dots) - Math.abs((y.other.grid?.dots ?? 0) - dots) ||
        x.index - y.index,
    )
    .map(({ other, reasons }) => ({ design: other, reasons }));
}
