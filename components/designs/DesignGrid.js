import DesignCard from "@/components/designs/DesignCard";

const LAYOUTS = {
  3: { list: "md:grid-cols-3 lg:grid-cols-3", sizes: "(min-width: 1024px) 30vw, (min-width: 768px) 33vw, 50vw" },
  4: { list: "md:grid-cols-3 lg:grid-cols-4", sizes: "(min-width: 1024px) 22vw, (min-width: 768px) 33vw, 50vw" },
  // One row of four small cards from tablet up (e.g. inside a two-column section).
  row4: { list: "sm:grid-cols-4", sizes: "(min-width: 1024px) 15vw, (min-width: 640px) 24vw, 50vw" },
};

/**
 * Two columns on phones (thumb-sized cards), up to four on wide screens.
 * `eagerCount` loads the first row immediately; the rest load lazily.
 * `showGuide` labels each card with whether it has a step-by-step guide.
 */
export default function DesignGrid({ designs, columns = 4, eagerCount = 0, listRef, showGuide = false, headingLevel = 3 }) {
  const layout = LAYOUTS[columns] ?? LAYOUTS[4];
  return (
    <ul ref={listRef} className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 ${layout.list}`}>
      {designs.map((design, index) => (
        <li key={design.slug}>
          <DesignCard
            design={design}
            sizes={layout.sizes}
            eager={index < eagerCount}
            showGuide={showGuide}
            headingLevel={headingLevel}
          />
        </li>
      ))}
    </ul>
  );
}
