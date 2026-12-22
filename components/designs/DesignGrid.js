import DesignCard from "@/components/designs/DesignCard";

/** Two columns on phones (thumb-sized cards), up to four on wide screens. */
export default function DesignGrid({ designs, columns = 4 }) {
  const wide = columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 ${wide}`}>
      {designs.map((design) => (
        <li key={design.slug}>
          <DesignCard design={design} />
        </li>
      ))}
    </ul>
  );
}
