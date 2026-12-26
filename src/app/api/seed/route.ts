import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  getMimeTypeForFilename,
  IMAGES_DIR,
  readGalleryMetadata,
  saveDesign,
} from "@/lib/gallery";
import { isMongoConfigured } from "@/lib/mongodb";

export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured yet (set MONGODB_URI first)." },
      { status: 400 }
    );
  }

  try {
    const starterMeta = await readGalleryMetadata();
    let imported = 0;

    for (const meta of starterMeta) {
      const filePath = path.join(IMAGES_DIR, path.basename(meta.filename));
      try {
        const buffer = await fs.readFile(filePath);
        await saveDesign({
          buffer,
          originalName: meta.filename,
          contentType: getMimeTypeForFilename(meta.filename),
          title: meta.title,
          category: meta.category,
          priceLabel: meta.priceLabel,
          description: meta.description,
        });
        imported += 1;
      } catch {
        // Skip missing file
      }
    }

    return NextResponse.json({ ok: true, imported });
  } catch (err) {
    console.error("Seed failed:", err);
    return NextResponse.json(
      { error: "Could not import starter designs." },
      { status: 500 }
    );
  }
}
