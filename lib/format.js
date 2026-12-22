import { DIFFICULTY_LEVELS } from "@/constants/designs";

/** "No designs yet" / "1 design" / "12 designs" — never an inflated number. */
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
