import { redirect } from "next/navigation";
import AdminDashboardClient from "@/components/AdminDashboardClient";
import { getAdminSession } from "@/lib/auth";
import {
  getStorageMode,
  listGalleryDesigns,
  readInquiries,
} from "@/lib/gallery";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [designs, inquiries] = await Promise.all([
    listGalleryDesigns(),
    readInquiries(),
  ]);

  return (
    <AdminDashboardClient
      username={session.username}
      initialDesigns={designs}
      initialInquiries={inquiries}
      storageMode={getStorageMode()}
      isVercel={Boolean(process.env.VERCEL)}
    />
  );
}
