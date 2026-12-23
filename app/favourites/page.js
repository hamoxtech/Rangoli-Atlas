import SavedDesigns from "@/components/designs/SavedDesigns";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Saved designs",
  description: "Designs you have saved on this device.",
  path: "/favourites",
  index: false,
});

export default function FavouritesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Saved"
        title="Your saved designs"
        description="Kept in this browser on this device. Nothing is sent anywhere."
      />
      <Container className="py-10 sm:py-14">
        <SavedDesigns />
      </Container>
    </>
  );
}
