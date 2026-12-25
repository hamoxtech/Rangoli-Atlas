import { DIFFICULTY_LEVELS } from "@/constants/designs";

/** "No designs yet" / "1 design" / "12 designs" — never an inflated number. */
/**
 * A collection size rounded down, so it stays true as designs are added:
 * 104 → "100+", 250 → "200+", 47 → "40+", 7 → "7".
 */
export function formatRoundedCount(count) {
  if (count < 10) return String(count);
  const step = count >= 1000 ? 1000 : count >= 100 ? 100 : 10;
  const rounded = Math.floor(count / step) * step;
  return rounded === count ? `${count}` : `${rounded}+`;
}

export function formatDesignCount(count) {
  if (count === 0) return "No designs yet";
  return `${count} ${count === 1 ? "design" : "designs"}`;
}

export function formatDifficulty(id) {
  return DIFFICULTY_LEVELS.find((level) => level.id === id)?.label ?? id;
}

export function formatDots(dots) {
  return dots ? `${dots} dots` : "Freehand";
}

/** "5-dot grid · 25 dots": dots across the widest row, then the total. */
export function formatGrid(gridSize, dots) {
  if (!dots) return "Freehand";
  return gridSize ? `${gridSize}-dot grid · ${dots} dots` : `${dots} dots`;
}

export function formatLoops(loops) {
  if (!loops) return null;
  return loops === 1 ? "One continuous line" : `${loops} interlocking loops`;
}
