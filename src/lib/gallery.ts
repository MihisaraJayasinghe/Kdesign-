import fs from "fs/promises";
import path from "path";
import { Binary } from "mongodb";
import { getDatabase, isMongoConfigured } from "@/lib/mongodb";

export type DesignCategory = "Purse" | "Keytag" | "Custom Design";

export interface DesignItem {
  id: string;
  filename: string;
  title: string;
  category: DesignCategory;
  priceLabel: string;
  description: string;
  featured: boolean;
  createdAt: string;
  imageUrl: string;
  source: "gallery" | "folder" | "mongodb";
}

export interface StoredDesignMetadata {
  id: string;
  filename: string;
  title: string;
  category: DesignCategory;
  priceLabel: string;
  description: string;
  featured: boolean;
  createdAt: string;
  updatedAt?: string;
  contentType?: string;
}

export type RequestMode = "Buy Design" | "Custom Design";
export type RequestStatus = "Pending" | "In Progress" | "Completed";

export interface CustomInquiry {
  id: string;
  requestMode: RequestMode;
  name: string;
  phone: string;
  email?: string;
  contact: string;
  itemType:
    | "Existing Purse"
    | "Existing Keytag"
    | "Custom Purse"
    | "Custom Keytag"
    | "Purse + Keytag Set"
    | "Existing Design Inquiry";
  preferredColors: string;
  designName?: string;
  quantity: number;
  message: string;
  createdAt: string;
  updatedAt?: string;
  status: RequestStatus;
}

export const IMAGES_DIR = path.join(process.cwd(), "images");
export const DATA_DIR = path.join(process.cwd(), "data");
export const GALLERY_JSON_PATH = path.join(DATA_DIR, "gallery.json");
export const INQUIRIES_JSON_PATH = path.join(DATA_DIR, "inquiries.json");

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".svg",
]);

export const MIME_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export function getStorageMode(): "mongodb" | "local" {
  return isMongoConfigured() ? "mongodb" : "local";
}

export function isAllowedImageFile(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return ALLOWED_IMAGE_EXTENSIONS.has(ext);
}

export function getMimeTypeForFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return MIME_TYPES[ext] || "application/octet-stream";
}

export function sanitizeFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "-");
  return base.replace(/-+/g, "-").replace(/^-|-$/g, "") || `design-${Date.now()}`;
}

function titleFromFilename(filename: string): string {
  const stem = filename.replace(/\.[^.]+$/, "");
  return (
    stem
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .trim() || "Handmade Design"
  );
}

function inferCategoryFromFilename(filename: string): DesignCategory {
  const lower = filename.toLowerCase();
  if (
    lower.includes("keytag") ||
    lower.includes("keychain") ||
    lower.includes("charm")
  ) {
    return "Keytag";
  }
  if (lower.includes("custom")) {
    return "Custom Design";
  }
  return "Purse";
}

async function ensureDirs(): Promise<void> {
  await fs.mkdir(IMAGES_DIR, { recursive: true });
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function readGalleryMetadata(): Promise<StoredDesignMetadata[]> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(GALLERY_JSON_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function writeGalleryMetadata(
  items: StoredDesignMetadata[]
): Promise<void> {
  await ensureDirs();
  await fs.writeFile(GALLERY_JSON_PATH, JSON.stringify(items, null, 2), "utf-8");
}

function normalizeInquiry(raw: Partial<CustomInquiry>): CustomInquiry {
  const legacyStatus = String(raw?.status || "Pending");
  const status: RequestStatus =
    legacyStatus === "Completed" || legacyStatus === "Reviewed"
      ? "Completed"
      : legacyStatus === "In Progress"
      ? "In Progress"
      : "Pending";
  return {
    id: String(raw?.id || `REQ-${Date.now().toString().slice(-6)}`),
    requestMode:
      raw?.requestMode === "Buy Design" ? "Buy Design" : "Custom Design",
    name: String(raw?.name || ""),
    phone: String(raw?.phone || raw?.contact || ""),
    ...(raw?.email ? { email: String(raw.email) } : {}),
    contact: String(raw?.contact || raw?.phone || ""),
    itemType: (raw?.itemType as CustomInquiry["itemType"]) || "Custom Purse",
    preferredColors: String(raw?.preferredColors || "Pink, Purple & White"),
    ...(raw?.designName ? { designName: String(raw.designName) } : {}),
    quantity: Number(raw?.quantity) > 0 ? Number(raw.quantity) : 1,
    message: String(raw?.message || ""),
    createdAt: String(raw?.createdAt || new Date().toISOString()),
    ...(raw?.updatedAt ? { updatedAt: String(raw.updatedAt) } : {}),
    status,
  };
}

/**
 * Lists all designs from MongoDB (when MONGODB_URI is set) or from the
 * local `images/` directory + `data/gallery.json`.
 */
export async function listGalleryDesigns(): Promise<DesignItem[]> {
  if (isMongoConfigured()) {
    const db = await getDatabase();
    const docs = await db
      .collection<StoredDesignMetadata>("designs")
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .toArray();

    return docs.map((doc) => ({
      ...doc,
      imageUrl: `/api/images/${encodeURIComponent(doc.filename)}?v=${encodeURIComponent(
        doc.updatedAt || doc.createdAt
      )}`,
      source: "mongodb",
    }));
  }

  await ensureDirs();
  const [metadataList, dirEntries] = await Promise.all([
    readGalleryMetadata(),
    fs.readdir(IMAGES_DIR, { withFileTypes: true }),
  ]);

  const imageFiles = dirEntries
    .filter((entry) => entry.isFile() && isAllowedImageFile(entry.name))
    .map((entry) => entry.name);

  const imageFileSet = new Set(imageFiles);
  const metaByFilename = new Map<string, StoredDesignMetadata>();
  for (const item of metadataList) {
    metaByFilename.set(item.filename, item);
  }

  const combined: DesignItem[] = [];

  for (const meta of metadataList) {
    if (!imageFileSet.has(meta.filename)) continue;
    combined.push({
      ...meta,
      imageUrl: `/api/images/${encodeURIComponent(meta.filename)}?v=${encodeURIComponent(
        meta.updatedAt || meta.createdAt
      )}`,
      source: "gallery",
    });
  }

  for (const filename of imageFiles) {
    if (metaByFilename.has(filename)) continue;
    const stats = await fs.stat(path.join(IMAGES_DIR, filename));
    combined.push({
      id: filename.replace(/\.[^.]+$/, ""),
      filename,
      title: titleFromFilename(filename),
      category: inferCategoryFromFilename(filename),
      priceLabel: "Made with Love",
      description:
        "Handcrafted design added to the studio collection. Message us to order or customize colors!",
      featured: true,
      createdAt: stats.mtime.toISOString(),
      imageUrl: `/api/images/${encodeURIComponent(filename)}`,
      source: "folder",
    });
  }

  return combined.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function saveDesign(params: {
  buffer: Buffer;
  originalName: string;
  contentType: string;
  title: string;
  category: DesignCategory;
  priceLabel: string;
  description: string;
}): Promise<DesignItem> {
  const sanitized = sanitizeFilename(params.originalName);
  const ext = path.extname(sanitized).toLowerCase();
  const stem = sanitized.slice(0, sanitized.length - ext.length) || "design";
  let finalFilename = `${stem}${ext}`;

  const createdAt = new Date().toISOString();
  const title =
    params.title ||
    stem.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const priceLabel = params.priceLabel || "Made with Love";
  const description =
    params.description ||
    "Handcrafted with care in our studio. Contact us to order or customize colors!";

  if (isMongoConfigured()) {
    const db = await getDatabase();
    const existing = await db
      .collection("designs")
      .findOne({ filename: finalFilename }, { projection: { _id: 1 } });
    if (existing) {
      finalFilename = `${stem}-${Date.now()}${ext}`;
    }

    const newItem: StoredDesignMetadata = {
      id: `${stem}-${Date.now()}`,
      filename: finalFilename,
      title,
      category: params.category,
      priceLabel,
      description,
      featured: true,
      createdAt,
      contentType: params.contentType,
    };

    await db.collection("design_images").insertOne({
      filename: finalFilename,
      contentType: params.contentType,
      size: params.buffer.length,
      data: new Binary(params.buffer),
      createdAt,
    });
    await db.collection<StoredDesignMetadata>("designs").insertOne(newItem);

    return {
      ...newItem,
      imageUrl: `/api/images/${encodeURIComponent(finalFilename)}`,
      source: "mongodb",
    };
  }

  await fs.mkdir(IMAGES_DIR, { recursive: true });
  try {
    await fs.access(path.join(IMAGES_DIR, finalFilename));
    finalFilename = `${stem}-${Date.now()}${ext}`;
  } catch {
    // File does not exist yet
  }

  await fs.writeFile(path.join(IMAGES_DIR, finalFilename), params.buffer);

  const newItem: StoredDesignMetadata = {
    id: `${stem}-${Date.now()}`,
    filename: finalFilename,
    title,
    category: params.category,
    priceLabel,
    description,
    featured: true,
    createdAt,
    contentType: params.contentType,
  };

  const existing = await readGalleryMetadata();
  await writeGalleryMetadata([newItem, ...existing]);

  return {
    ...newItem,
    imageUrl: `/api/images/${encodeURIComponent(finalFilename)}`,
    source: "gallery",
  };
}

export async function updateDesignMetadata(params: {
  filename: string;
  title?: string;
  category: DesignCategory;
  priceLabel?: string;
  description?: string;
  buffer?: Buffer;
  originalName?: string;
  contentType?: string;
}): Promise<DesignItem | null> {
  const now = new Date().toISOString();

  if (isMongoConfigured()) {
    const db = await getDatabase();
    const existingDoc = await db
      .collection<StoredDesignMetadata>("designs")
      .findOne({ filename: params.filename }, { projection: { _id: 0 } });

    if (!existingDoc) {
      return null;
    }

    let nextFilename = existingDoc.filename;
    let nextContentType = existingDoc.contentType;

    if (params.buffer && params.originalName) {
      const sanitized = sanitizeFilename(params.originalName);
      const ext = path.extname(sanitized).toLowerCase();
      const stem = sanitized.slice(0, sanitized.length - ext.length) || "design";
      nextFilename = `${stem}-${Date.now()}${ext}`;
      nextContentType = params.contentType || getMimeTypeForFilename(nextFilename);

      await db.collection("design_images").insertOne({
        filename: nextFilename,
        contentType: nextContentType,
        size: params.buffer.length,
        data: new Binary(params.buffer),
        createdAt: now,
      });

      if (nextFilename !== existingDoc.filename) {
        await db
          .collection("design_images")
          .deleteOne({ filename: existingDoc.filename });
      }
    }

    const updateFields: Partial<StoredDesignMetadata> = {
      filename: nextFilename,
      category: params.category,
      updatedAt: now,
      ...(nextContentType ? { contentType: nextContentType } : {}),
    };
    if (params.title !== undefined && params.title.trim()) {
      updateFields.title = params.title.trim();
    }
    if (params.priceLabel !== undefined) {
      updateFields.priceLabel = params.priceLabel.trim() || "Made with Love";
    }
    if (params.description !== undefined) {
      updateFields.description = params.description.trim();
    }

    await db
      .collection("designs")
      .updateOne({ filename: params.filename }, { $set: updateFields });

    const updated: StoredDesignMetadata = {
      ...existingDoc,
      ...updateFields,
    };

    return {
      ...updated,
      imageUrl: `/api/images/${encodeURIComponent(updated.filename)}?v=${encodeURIComponent(
        updated.updatedAt || updated.createdAt
      )}`,
      source: "mongodb",
    };
  }

  let nextFilename = params.filename;
  if (params.buffer && params.originalName) {
    await fs.mkdir(IMAGES_DIR, { recursive: true });
    const sanitized = sanitizeFilename(params.originalName);
    const ext = path.extname(sanitized).toLowerCase();
    const stem = sanitized.slice(0, sanitized.length - ext.length) || "design";
    nextFilename = `${stem}-${Date.now()}${ext}`;

    await fs.writeFile(path.join(IMAGES_DIR, nextFilename), params.buffer);
    if (nextFilename !== params.filename) {
      const resolvedDir = path.resolve(IMAGES_DIR);
      const oldPath = path.resolve(IMAGES_DIR, params.filename);
      if (oldPath.startsWith(resolvedDir + path.sep)) {
        await fs.unlink(oldPath).catch(() => null);
      }
    }
  }

  const existing = await readGalleryMetadata();
  const idx = existing.findIndex((item) => item.filename === params.filename);
  let updatedMeta: StoredDesignMetadata;

  if (idx >= 0) {
    updatedMeta = {
      ...existing[idx],
      filename: nextFilename,
      title:
        params.title !== undefined && params.title.trim()
          ? params.title.trim()
          : existing[idx].title,
      category: params.category,
      priceLabel:
        params.priceLabel !== undefined
          ? params.priceLabel.trim() || "Made with Love"
          : existing[idx].priceLabel,
      description:
        params.description !== undefined
          ? params.description.trim()
          : existing[idx].description,
      updatedAt: now,
      ...(params.contentType ? { contentType: params.contentType } : {}),
    };
    existing[idx] = updatedMeta;
  } else {
    updatedMeta = {
      id: `${nextFilename.replace(/\.[^.]+$/, "")}-${Date.now()}`,
      filename: nextFilename,
      title: String(params.title || nextFilename).trim(),
      category: params.category,
      priceLabel:
        params.priceLabel !== undefined
          ? params.priceLabel.trim() || "Made with Love"
          : "Made with Love",
      description:
        params.description !== undefined
          ? params.description.trim()
          : "Handcrafted with love. Message us to order or customize!",
      featured: true,
      createdAt: now,
      updatedAt: now,
    };
    existing.unshift(updatedMeta);
  }

  await writeGalleryMetadata(existing);
  return {
    ...updatedMeta,
    imageUrl: `/api/images/${encodeURIComponent(updatedMeta.filename)}?v=${encodeURIComponent(
      updatedMeta.updatedAt || updatedMeta.createdAt
    )}`,
    source: "gallery",
  };
}

export async function deleteDesign(filename: string): Promise<void> {
  if (isMongoConfigured()) {
    const db = await getDatabase();
    await Promise.all([
      db.collection("designs").deleteOne({ filename }),
      db.collection("design_images").deleteOne({ filename }),
    ]);
    return;
  }

  const resolvedDir = path.resolve(IMAGES_DIR);
  const targetPath = path.resolve(IMAGES_DIR, filename);
  if (!targetPath.startsWith(resolvedDir + path.sep)) {
    throw new Error("Forbidden path");
  }

  const existing = await readGalleryMetadata();
  const updated = existing.filter((item) => item.filename !== filename);
  await writeGalleryMetadata(updated);
  await fs.unlink(targetPath).catch(() => null);
}

export async function getDesignImageBinary(
  filename: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (isMongoConfigured()) {
    const db = await getDatabase();
    const doc = await db.collection("design_images").findOne({ filename });
    if (!doc || !doc.data) return null;

    const rawData = doc.data;
    const buffer =
      rawData instanceof Binary
        ? Buffer.from(rawData.buffer)
        : Buffer.isBuffer(rawData)
        ? rawData
        : Buffer.from(rawData as Uint8Array);

    return {
      buffer,
      contentType:
        typeof doc.contentType === "string"
          ? doc.contentType
          : getMimeTypeForFilename(filename),
    };
  }

  const resolvedDir = path.resolve(IMAGES_DIR);
  const targetPath = path.resolve(IMAGES_DIR, filename);
  if (!targetPath.startsWith(resolvedDir + path.sep)) {
    return null;
  }

  try {
    const buffer = await fs.readFile(targetPath);
    return {
      buffer,
      contentType: getMimeTypeForFilename(filename),
    };
  } catch {
    return null;
  }
}

export async function readInquiries(): Promise<CustomInquiry[]> {
  if (isMongoConfigured()) {
    const db = await getDatabase();
    const [reqDocs, legacyDocs] = await Promise.all([
      db
        .collection<CustomInquiry>("requests")
        .find({}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection<CustomInquiry>("inquiries")
        .find({}, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .toArray(),
    ]);
    const seen = new Set<string>();
    const combined: CustomInquiry[] = [];
    for (const doc of [...reqDocs, ...legacyDocs]) {
      const normalized = normalizeInquiry(doc);
      if (!seen.has(normalized.id)) {
        seen.add(normalized.id);
        combined.push(normalized);
      }
    }
    return combined.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  await ensureDirs();
  try {
    const raw = await fs.readFile(INQUIRIES_JSON_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeInquiry);
  } catch {
    return [];
  }
}

export async function writeInquiries(inquiries: CustomInquiry[]): Promise<void> {
  await ensureDirs();
  await fs.writeFile(
    INQUIRIES_JSON_PATH,
    JSON.stringify(inquiries, null, 2),
    "utf-8"
  );
}

export async function createInquiry(inquiry: CustomInquiry): Promise<void> {
  if (isMongoConfigured()) {
    const db = await getDatabase();
    await db.collection<CustomInquiry>("requests").insertOne(inquiry);
    return;
  }
  const existing = await readInquiries();
  await writeInquiries([inquiry, ...existing]);
}

export async function findInquiryByReference(
  reference: string
): Promise<CustomInquiry | null> {
  const normalizedRef = reference.trim().toUpperCase();
  if (!normalizedRef) return null;

  if (isMongoConfigured()) {
    const db = await getDatabase();
    const fromRequests = await db
      .collection<CustomInquiry>("requests")
      .findOne({ id: normalizedRef }, { projection: { _id: 0 } });
    if (fromRequests) return normalizeInquiry(fromRequests);

    const fromLegacy = await db
      .collection<CustomInquiry>("inquiries")
      .findOne({ id: normalizedRef }, { projection: { _id: 0 } });
    return fromLegacy ? normalizeInquiry(fromLegacy) : null;
  }

  const all = await readInquiries();
  const match = all.find((item) => item.id.toUpperCase() === normalizedRef);
  return match || null;
}

export async function setInquiryStatus(
  id: string,
  status: RequestStatus
): Promise<void> {
  const updatedAt = new Date().toISOString();
  if (isMongoConfigured()) {
    const db = await getDatabase();
    await Promise.all([
      db
        .collection("requests")
        .updateOne({ id }, { $set: { status, updatedAt } }),
      db
        .collection("inquiries")
        .updateOne({ id }, { $set: { status, updatedAt } }),
    ]);
    return;
  }
  const existing = await readInquiries();
  const updated = existing.map((item) =>
    item.id === id ? { ...item, status, updatedAt } : item
  );
  await writeInquiries(updated);
}

export async function deleteInquiryById(id: string): Promise<void> {
  if (isMongoConfigured()) {
    const db = await getDatabase();
    await Promise.all([
      db.collection("requests").deleteOne({ id }),
      db.collection("inquiries").deleteOne({ id }),
    ]);
    return;
  }
  const existing = await readInquiries();
  await writeInquiries(existing.filter((item) => item.id !== id));
}
