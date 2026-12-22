import DesignCard from "@/components/designs/DesignCard";

const SIZES = {
  3: "(min-width: 1024px) 30vw, (min-width: 768px) 33vw, 50vw",
  4: "(min-width: 1024px) 22vw, (min-width: 768px) 33vw, 50vw",
};

/**
 * Two columns on phones (thumb-sized cards), up to four on wide screens.
 * `eagerCount` loads the first row immediately; the rest load lazily.
 */
export default function DesignGrid({ designs, columns = 4, eagerCount = 0, listRef }) {
  const wide = columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";
  return (
    <ul ref={listRef} className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 ${wide}`}>
      {designs.map((design, index) => (
        <li key={design.slug}>
          <DesignCard design={design} sizes={SIZES[columns]} eager={index < eagerCount} />
        </li>
      ))}
    </ul>
  );
}
