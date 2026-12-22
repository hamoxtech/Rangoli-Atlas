import ButtonLink from "@/components/ui/ButtonLink";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";

export const metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <Container className="py-16">
      <h1 className="sr-only">Page not found</h1>
      <EmptyState title="This line leads nowhere" action={<ButtonLink href="/designs">Browse designs</ButtonLink>}>
        The page you were looking for doesn&apos;t exist or has moved.
      </EmptyState>
    </Container>
  );
}
