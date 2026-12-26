import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  createInquiry,
  CustomInquiry,
  deleteInquiryById,
  readInquiries,
  RequestMode,
  RequestStatus,
  setInquiryStatus,
} from "@/lib/gallery";

const VALID_TYPES = new Set<CustomInquiry["itemType"]>([
  "Existing Purse",
  "Existing Keytag",
  "Custom Purse",
  "Custom Keytag",
  "Purse + Keytag Set",
  "Existing Design Inquiry",
]);

const VALID_MODES = new Set<RequestMode>(["Buy Design", "Custom Design"]);
const VALID_STATUSES = new Set<RequestStatus>([
  "Pending",
  "In Progress",
  "Completed",
]);

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const inquiries = await readInquiries();
  return NextResponse.json({ inquiries });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const phone = String(body?.phone || body?.contact || "").trim();
    const email = String(body?.email || "").trim();
    const preferredColors = String(body?.preferredColors || "").trim();
    const message = String(body?.message || "").trim();
    const designName = String(body?.designName || "").trim();
    const rawType = String(body?.itemType || "Custom Purse");
    const rawMode = String(body?.requestMode || "Custom Design");
    const rawQty = Number(body?.quantity);
    const quantity =
      Number.isFinite(rawQty) && rawQty >= 1 && rawQty <= 99
        ? Math.floor(rawQty)
        : 1;

    if (!name || !phone || !message) {
      return NextResponse.json(
        {
          error:
            "Please enter your name, phone/WhatsApp number, and design details.",
        },
        { status: 400 }
      );
    }

    const requestMode: RequestMode = VALID_MODES.has(rawMode as RequestMode)
      ? (rawMode as RequestMode)
      : "Custom Design";

    const itemType: CustomInquiry["itemType"] = VALID_TYPES.has(
      rawType as CustomInquiry["itemType"]
    )
      ? (rawType as CustomInquiry["itemType"])
      : requestMode === "Buy Design"
      ? "Existing Design Inquiry"
      : "Custom Purse";

    const contactSummary = email ? `${phone} • ${email}` : phone;

    const randomSuffix = Math.random().toString(36).slice(2, 4).toUpperCase();
    const inquiry: CustomInquiry = {
      id: `REQ-${Date.now().toString().slice(-6)}${randomSuffix}`,
      requestMode,
      name,
      phone,
      ...(email ? { email } : {}),
      contact: contactSummary,
      itemType,
      preferredColors: preferredColors || "Pink, Purple & White",
      ...(designName ? { designName } : {}),
      quantity,
      message,
      createdAt: new Date().toISOString(),
      status: "Pending",
    };

    await createInquiry(inquiry);

    return NextResponse.json({ ok: true, inquiry }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not send request. Please try again." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || "");
    const rawStatus = String(body?.status || "Pending");
    const status: RequestStatus = VALID_STATUSES.has(rawStatus as RequestStatus)
      ? (rawStatus as RequestStatus)
      : "Pending";

    await setInquiryStatus(id, status);
    return NextResponse.json({ ok: true, status });
  } catch {
    return NextResponse.json({ error: "Failed to update" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";
    await deleteInquiryById(id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
