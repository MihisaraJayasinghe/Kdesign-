import path from "path";
import { NextResponse } from "next/server";
import { getDesignImageBinary, isAllowedImageFile } from "@/lib/gallery";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const decoded = decodeURIComponent(filename);
  const safeName = path.basename(decoded);

  if (safeName !== decoded || !isAllowedImageFile(safeName)) {
    return NextResponse.json({ error: "Invalid image name" }, { status: 400 });
  }

  const image = await getDesignImageBinary(safeName);
  if (!image) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(image.buffer), {
    status: 200,
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
