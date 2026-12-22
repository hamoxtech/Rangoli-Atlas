import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Offline",
  description: "You are offline. Pages you have visited before still open.",
  path: "/offline",
  index: false,
});

/** Served by the service worker when a page isn't cached and there's no network. */
export default function OfflinePage() {
  return (
    <Container className="py-16">
      <h1 className="sr-only">You are offline</h1>
      <EmptyState
        title="You're offline"
        action={<ButtonLink href="/" variant="secondary">Try the home page</ButtonLink>}
      >
        This page hasn&apos;t been saved for offline use yet. Rangoli Atlas keeps the pages you have
        already visited, so they still open without a connection.
      </EmptyState>
    </Container>
  );
}
