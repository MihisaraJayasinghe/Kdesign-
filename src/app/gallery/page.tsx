import Navbar from "@/components/Navbar";
import StorefrontClient from "@/components/StorefrontClient";
import { listGalleryDesigns } from "@/lib/gallery";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const designs = await listGalleryDesigns();

  return (
    <div className="min-h-screen bg-[#fffbfd]">
      <Navbar />
      <StorefrontClient initialDesigns={designs} />
    </div>
  );
}
