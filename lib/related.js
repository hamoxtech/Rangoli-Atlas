/**
 * "More designs like this": scores every other design on the four things
 * that make a good next drawing (same style, a similar dot grid, a similar
 * difficulty, the same occasion) and keeps the best. Pure, no imports, so it
 * is unit-tested directly.
 */
export const RELATED_WEIGHTS = {
  sameCategory: 3,
  sameGridSize: 2,
  nearGridSize: 1, // within 2 dots across
  sameDifficulty: 2,
  nextDifficulty: 1,
  sharedOccasion: 2,
};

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

  return { score, reasons };
}

/**
 * Best `limit` designs after `design`. Ties go to the closer total dot count,
 * then to the order of `designs` (the catalogue's learning order).
 */
export function rankRelated(design, designs, { difficultyRank, limit = 3 }) {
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
    .slice(0, limit)
    .map(({ other, reasons }) => ({ design: other, reasons }));
}
