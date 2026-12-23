import Link from "next/link";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import ProseSections from "@/components/ui/ProseSections";
import { SITE } from "@/constants/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Terms of use",
  description: "How you may use Rangoli Atlas and the designs in it, how artwork is credited, and how to ask for a design to be removed.",
  path: "/terms",
});

const UPDATED = "23 December 2026";

const SECTIONS = [
  {
    heading: "Using the designs",
    body: [
      "You are welcome to view, download, print and draw the designs in the atlas for personal use and practice: at your doorstep, at home, for a festival or a class.",
      "Each design page shows who made it and the licence it is shared under. Some designs carry an open licence (such as Creative Commons) that allows more; where one does, its own terms apply. For any other use, such as selling prints or using a design in a product, check the design's licence first.",
    ],
  },
  {
    heading: "Credit",
    body: ["Please keep the credit shown on a design when you share it. Images of designs made for Rangoli Atlas carry a small Rangoli Atlas mark; please don't remove it."],
  },
  {
    heading: "Traditional patterns",
    body: ["Kolam and rangoli are living traditions. These terms cover the artwork published here, not the traditional patterns and techniques themselves, which belong to everyone."],
  },
  {
    heading: "No guarantees",
    body: ["The atlas is provided as it is, free of charge. We try to keep design details and drawing steps accurate, but cannot promise they are free of mistakes."],
  },
  ...(SITE.contactEmail
    ? [
        {
          heading: "Removal requests",
          body: [`If a design was published without your permission, email ${SITE.contactEmail} and it will be removed.`],
        },
      ]
    : []),
  {
    heading: "Changes",
    body: ["We may update these terms as the atlas grows. The date at the top shows when they last changed."],
  },
];

export default function TermsPage() {
  return (
    <>
      <PageHeader eyebrow="Terms" title="Terms of use" description={`Last updated ${UPDATED}.`} />
      <Container className="py-10 sm:py-14">
        <ProseSections sections={SECTIONS} />
        <p className="mt-10 max-w-2xl text-ink-muted">
          See also <Link href="/privacy" className="text-terracotta underline underline-offset-4">Privacy</Link>.
        </p>
      </Container>
    </>
  );
}
