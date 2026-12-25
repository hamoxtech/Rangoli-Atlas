/**
 * Small stroke icon set (24×24). Decorative by default: pair with visible
 * text or an aria-label on the parent control.
 */
const PATHS = {
  search: "M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Zm5.3-2.2L21 21",
  heart:
    "M12 20.5s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1Z",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  arrowRight: "M5 12h14m-5-5 5 5-5 5",
  download: "M12 4v11m-5-5 5 5 5-5M5 20h14",
  share: "M12 15V4m-4 4 4-4 4 4M6 12v7h12v-7",
  check: "M5 12.5l4.5 4.5L19 7.5",
  expand: "M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  levels: "M5 20v-5M12 20V11M19 20V5",
  calendar: "M5 6h14v14H5zM5 10.5h14M9 3.5v4M15 3.5v4M9 14.5h.01M12 14.5h.01M15 14.5h.01",
  message: "M5 5h14v10H10l-5 4.5V5Z",
  phone: "M8.5 3h7A1.5 1.5 0 0 1 17 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5v-15A1.5 1.5 0 0 1 8.5 3ZM11 18h2",
  addBox: "M5 5h14v14H5zM12 9v6M9 12h6",
};

export default function Icon({ name, className = "size-5", filled = false }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d={PATHS[name]}
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
