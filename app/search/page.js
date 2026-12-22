import { Suspense } from "react";
import DesignSearch from "@/components/designs/DesignSearch";
import Container from "@/components/ui/Container";
import { getDesigns, toSearchRecord } from "@/lib/data";

export const metadata = {
  title: "Search",
  description: "Search Rangoli and Kolam designs by name, style, occasion, difficulty or grid.",
};

const SUGGESTIONS = ["Beginner", "Pongal", "Diwali", "Diamond", "Single line", "Kolangal"];

export default function SearchPage() {
  // The catalogue is small static data; it ships with the page and is
  // searched in the browser, so no server or API is needed.
  const records = getDesigns().map(toSearchRecord);

  return (
    <Container className="py-10 sm:py-14">
      <h1 className="mb-8 text-4xl sm:text-5xl">Search designs</h1>
      {/* useSearchParams needs a Suspense boundary to keep the page static. */}
      <Suspense fallback={<p className="text-ink-muted">Loading search…</p>}>
        <DesignSearch records={records} suggestions={SUGGESTIONS} />
      </Suspense>
    </Container>
  );
}
