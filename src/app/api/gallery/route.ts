import path from "path";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteDesign,
  DesignCategory,
  getMimeTypeForFilename,
  getStorageMode,
  isAllowedImageFile,
  listGalleryDesigns,
  saveDesign,
  updateDesignMetadata,
} from "@/lib/gallery";

const VALID_CATEGORIES = new Set<DesignCategory>([
  "Purse",
  "Keytag",
  "Custom Design",
]);

// Keep safely under Vercel's 4.5 MB serverless request body limit
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

export async function GET() {
  const designs = await listGalleryDesigns();
  return NextResponse.json({ designs, storageMode: getStorageMode() });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawTitle = String(formData.get("title") || "").trim();
    const rawCategory = String(formData.get("category") || "Purse").trim();
    const rawPriceLabel = String(formData.get("priceLabel") || "").trim();
    const rawDescription = String(formData.get("description") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image file to upload." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error:
            "Image must be under 4 MB after optimization. Please choose a smaller photo.",
        },
        { status: 400 }
      );
    }

    if (!isAllowedImageFile(file.name)) {
      return NextResponse.json(
        { error: "Allowed formats: PNG, JPG, JPEG, WEBP, GIF, SVG." },
        { status: 400 }
      );
    }

    const category: DesignCategory = VALID_CATEGORIES.has(
      rawCategory as DesignCategory
    )
      ? (rawCategory as DesignCategory)
      : "Purse";

    const buffer = Buffer.from(await file.arrayBuffer());
    const contentType = file.type || getMimeTypeForFilename(file.name);

    const design = await saveDesign({
      buffer,
      originalName: file.name,
      contentType,
      title: rawTitle,
      category,
      priceLabel: rawPriceLabel,
      description: rawDescription,
    });

    return NextResponse.json({ design }, { status: 201 });
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json(
      { error: "Could not upload image. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const contentTypeHeader = request.headers.get("content-type") || "";
    let filename = "";
    let title: string | undefined;
    let rawCategory = "Purse";
    let priceLabel: string | undefined;
    let description: string | undefined;
    let buffer: Buffer | undefined;
    let originalName: string | undefined;
    let fileContentType: string | undefined;

    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      filename = path.basename(String(formData.get("filename") || ""));
      if (formData.has("title")) title = String(formData.get("title") || "");
      rawCategory = String(formData.get("category") || "Purse").trim();
      if (formData.has("priceLabel")) {
        priceLabel = String(formData.get("priceLabel") || "");
      }
      if (formData.has("description")) {
        description = String(formData.get("description") || "");
      }

      const file = formData.get("file");
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_UPLOAD_BYTES) {
          return NextResponse.json(
            { error: "Replacement image must be under 4 MB." },
            { status: 400 }
          );
        }
        if (!isAllowedImageFile(file.name)) {
          return NextResponse.json(
            { error: "Allowed formats: PNG, JPG, JPEG, WEBP, GIF, SVG." },
            { status: 400 }
          );
        }
        buffer = Buffer.from(await file.arrayBuffer());
        originalName = file.name;
        fileContentType = file.type || getMimeTypeForFilename(file.name);
      }
    } else {
      const body = await request.json();
      filename = path.basename(String(body?.filename || ""));
      if (typeof body?.title === "string") title = body.title;
      rawCategory = String(body?.category || "Purse").trim();
      if (typeof body?.priceLabel === "string") priceLabel = body.priceLabel;
      if (typeof body?.description === "string") description = body.description;
    }

    if (!filename || !isAllowedImageFile(filename)) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    const category: DesignCategory = VALID_CATEGORIES.has(
      rawCategory as DesignCategory
    )
      ? (rawCategory as DesignCategory)
      : "Purse";

    const updated = await updateDesignMetadata({
      filename,
      title,
      category,
      priceLabel,
      description,
      buffer,
      originalName,
      contentType: fileContentType,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Design not found in gallery." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, design: updated });
  } catch (err) {
    console.error("Update failed:", err);
    return NextResponse.json(
      { error: "Failed to update design" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    let filename = searchParams.get("filename") || "";
    if (!filename) {
      const body = await request.json().catch(() => ({}));
      filename = String(body?.filename || "");
    }

    const safeName = path.basename(filename);
    if (!safeName || safeName !== filename || !isAllowedImageFile(safeName)) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    await deleteDesign(safeName);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete design" },
      { status: 500 }
    );
  }
}
