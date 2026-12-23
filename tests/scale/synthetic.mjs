/**
 * Deterministic synthetic designs for scale tests. Clearly named, reuse the
 * existing artwork files, never written to the real /data. Spread over all
 * four styles: dot-grid kolams, and freehand / colour rangoli with no grid.
 */
const WORDS = ["lotus", "lamp", "vine", "star", "wave", "temple", "peacock", "mango", "chariot", "bell", "conch", "parrot"];

export function syntheticDesigns(real, count, occasions) {
  const styles = [
    { category: "sikku-kolam", grid: true, palette: "white" },
    { category: "pulli-kolam", grid: true, palette: "white" },
    { category: "freehand-rangoli", grid: false, palette: "colour", motifs: ["floral"] },
    { category: "colour-rangoli", grid: false, palette: "colour", motifs: ["geometric"] },
  ];
  const levels = ["beginner", "intermediate", "advanced"];
  const out = [];
  for (let i = 0; out.length + real.length < count; i++) {
    const style = styles[i % styles.length];
    const size = 3 + 2 * (i % 6);
    const word = WORDS[i % WORDS.length];
    out.push({
      slug: `synthetic-${word}-${i + 1}`,
      title: `Synthetic ${word} ${i + 1}`,
      category: style.category,
      occasions: [occasions[i % occasions.length].slug],
      tags: [word],
      difficulty: levels[i % 3],
      grid: style.grid ? { type: "square", size, dots: size * size } : null,
      artworkType: "generated",
      source: real[i % real.length].source,
      artwork: { ...real[i % real.length].artwork, alt: `Synthetic test artwork ${i + 1}` },
      thumbnail: real[i % real.length].thumbnail,
      download: real[i % real.length].download,
      description: `Synthetic design ${i + 1} used only to test the site at scale. It reuses existing artwork and has a ${word} theme for search.`,
      credit: { author: "Scale test", license: "original" },
      addedOn: `2026-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`,
      palette: style.palette,
      ...(style.motifs && { motifs: style.motifs }),
    });
  }
  return out;
}
