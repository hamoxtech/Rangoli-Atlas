import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import ProseSections from "@/components/ui/ProseSections";
import { ANALYTICS } from "@/constants/analytics";
import { SITE } from "@/constants/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Privacy",
  description: "What Rangoli Atlas stores on your device, what it does not collect, and how analytics and hosting work.",
  path: "/privacy",
});

const UPDATED = "23 December 2026";

const analyticsName = ANALYTICS?.provider === "plausible" ? "Plausible" : "Google Analytics";

const SECTIONS = [
  {
    heading: "No accounts",
    body: ["Rangoli Atlas has no sign-up or login. We never ask for your name, email address or any other personal details to browse, save or download designs."],
  },
  {
    heading: "Saved designs",
    body: ["Designs you save with the heart button are kept in your browser's local storage on this device. They are never sent to us or anyone else. Clearing your browser data removes them."],
  },
  {
    heading: "Offline copies",
    body: ["To let pages open without a connection, your browser keeps copies of pages and images you have visited on your device. Copies older than 30 days are removed, and clearing your browser data removes them all."],
  },
  {
    heading: "Analytics",
    body: ANALYTICS
      ? [
          `We use ${analyticsName} to count visits, see which designs are downloaded, saved or shared, and measure page speed. Your saved designs are never sent.`,
          ...(ANALYTICS.provider === "ga4" ? ["Google Analytics may set cookies in your browser for this purpose."] : []),
        ]
      : ["We do not use analytics, advertising or tracking scripts, and we set no cookies."],
  },
  {
    heading: "Hosting",
    body: ["The site is hosted on Vercel. Like any web host, it receives the technical details every browser sends with a request, such as your IP address and browser type, in order to deliver pages."],
  },
  ...(SITE.contactEmail
    ? [
        {
          heading: "If you email us",
          body: [`If you write to ${SITE.contactEmail}, for example to submit a design or ask for one to be removed, we use your address and message only to reply and to credit you when you ask us to.`],
        },
      ]
    : []),
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Privacy" title="Privacy" description={`Last updated ${UPDATED}.`} />
      <Container className="py-10 sm:py-14">
        <ProseSections sections={SECTIONS} />
      </Container>
    </>
  );
}
