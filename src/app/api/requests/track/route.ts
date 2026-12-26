import { NextResponse } from "next/server";
import { findInquiryByReference } from "@/lib/gallery";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ref = String(searchParams.get("ref") || "").trim();

  if (!ref || ref.length < 4) {
    return NextResponse.json(
      { error: "Please enter a valid request reference number (e.g. REQ-123456)." },
      { status: 400 }
    );
  }

  try {
    const found = await findInquiryByReference(ref);
    if (!found) {
      return NextResponse.json(
        {
          error:
            "No request found with that reference number. Please double-check and try again.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ request: found });
  } catch (err) {
    console.error("Track request lookup failed:", err);
    return NextResponse.json(
      { error: "Unable to look up request right now. Please try again." },
      { status: 500 }
    );
  }
}
