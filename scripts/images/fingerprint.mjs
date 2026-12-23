/**
 * Near-duplicate detection for artwork.
 *
 * Each image is reduced to a 96 × 96 greyscale grid, lightly blurred and
 * normalised (mean 0, length 1); two images are compared by the correlation
 * of their grids (1 = identical). This follows the picture's structure, so it
 * survives re-encoding, resizing, the watermark and small colour changes. It
 * does not catch crops or mirror images: those still need a human eye.
 *
 * Thin-line kolams defeat coarse hashes (a 16 px dHash put distinct designs
 * closer together than copies of the same one), hence the larger grid.
 */
export const FINGERPRINT_SIZE = 96;
/**
 * Measured on the library (December 2026): re-encoded, resized, thumbnail
 * and JPEG-quality-50 copies of a design correlate at 0.997 or more; the
 * most alike distinct designs (two sikku kolams on the same 13-dot grid)
 * at 0.919. 0.97 sits between them. tests/content.test.mjs checks both sides.
 */
export const DUPLICATE_CORRELATION = 0.97;

export async function fingerprint(sharp, input, options = {}) {
  const { data } = await sharp(input, options)
    .flatten({ background: "#efe6d6" })
    .greyscale()
    .resize(FINGERPRINT_SIZE, FINGERPRINT_SIZE, { fit: "fill", kernel: "cubic" })
    .blur(0.8)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const vector = Float64Array.from(data);
  const mean = vector.reduce((sum, value) => sum + value, 0) / vector.length;
  let length = 0;
  for (let i = 0; i < vector.length; i += 1) {
    vector[i] -= mean;
    length += vector[i] ** 2;
  }
  length = Math.sqrt(length) || 1;
  for (let i = 0; i < vector.length; i += 1) vector[i] /= length;
  return vector;
}

export function similarity(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i];
  return sum;
}

/** Pairs of entries ({ id, vector }) at or above the threshold, most alike first. */
export function findNearDuplicates(entries, threshold = DUPLICATE_CORRELATION) {
  const pairs = [];
  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      const score = similarity(entries[i].vector, entries[j].vector);
      if (score >= threshold) pairs.push({ a: entries[i].id, b: entries[j].id, score });
    }
  }
  return pairs.sort((x, y) => y.score - x.score);
}
