import { notFound } from "next/navigation";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import ProseSections from "@/components/ui/ProseSections";
import { SITE } from "@/constants/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Submit a design",
  description: "Share your own kolam or rangoli with Rangoli Atlas: what we accept, what to send and how your work is credited.",
  path: "/submit",
});

/**
 * Submissions go by email: the site has no backend. Without
 * NEXT_PUBLIC_CONTACT_EMAIL there is nowhere to send them, so the page is a
 * 404 (proxy.js) and nothing links to it.
 */
export default function SubmitPage() {
  if (!SITE.contactEmail) notFound();
  const sections = [
    {
      heading: "What we accept",
      body: [
        "Kolam, rangoli, pookalam and flower decorations that you drew or made yourself. Photographs of work on the ground and drawings on paper are both welcome.",
        "Please don't send designs copied from books, websites or social media, or photos of someone else's work.",
      ],
    },
    {
      heading: "What to send",
      body: [
        `Email ${SITE.contactEmail} with a clear photo or file of the design, its name, the occasion it is for, the number of dots if it has a dot grid, and the name you would like to be credited as.`,
        "Please say that the work is yours and that you are happy for it to be published on Rangoli Atlas with a small Rangoli Atlas mark.",
      ],
    },
    {
      heading: "What happens next",
      body: [
        "We review every submission. Published designs are credited to you on their page. If you later want a design removed, email us and it will be taken down.",
      ],
    },
  ];
  return (
    <>
      <PageHeader eyebrow="Share your work" title="Submit a design" description="Add your kolam or rangoli to the atlas." />
      <Container className="py-10 sm:py-14">
        <ProseSections sections={sections} />
        <a
          href={`mailto:${SITE.contactEmail}?subject=${encodeURIComponent("Design submission")}`}
          className="mt-10 inline-flex min-h-12 items-center bg-terracotta px-6 font-semibold text-paper hover:bg-maroon"
        >
          Email your design
        </a>
      </Container>
    </>
  );
}
