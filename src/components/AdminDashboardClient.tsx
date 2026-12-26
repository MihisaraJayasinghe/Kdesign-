"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderOpen,
  Heart,
  ImagePlus,
  Inbox,
  LogOut,
  Pencil,
  Phone,
  RefreshCw,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type {
  CustomInquiry,
  DesignCategory,
  DesignItem,
  RequestStatus,
} from "@/lib/gallery";

interface AdminDashboardClientProps {
  username: string;
  initialDesigns: DesignItem[];
  initialInquiries: CustomInquiry[];
  storageMode: "mongodb" | "local";
  isVercel?: boolean;
}

async function optimizeImageForUpload(original: File): Promise<File> {
  const skipTypes = new Set(["image/svg+xml", "image/gif"]);
  if (skipTypes.has(original.type) || !original.type.startsWith("image/")) {
    return original;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(original);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      let { width, height } = img;
      const needsResize = width > maxDim || height > maxDim;

      if (!needsResize && original.size <= 400 * 1024) {
        resolve(original);
        return;
      }

      if (needsResize) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(original);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= original.size) {
            resolve(original);
            return;
          }
          const stem = original.name.replace(/\.[^.]+$/, "");
          resolve(
            new File([blob], `${stem}.webp`, {
              type: "image/webp",
              lastModified: Date.now(),
            })
          );
        },
        "image/webp",
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(original);
    };
    img.src = url;
  });
}

export default function AdminDashboardClient({
  username,
  initialDesigns,
  initialInquiries,
  storageMode,
  isVercel = false,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [designs, setDesigns] = useState<DesignItem[]>(initialDesigns);
  const [inquiries, setInquiries] = useState<CustomInquiry[]>(initialInquiries);
  const [activeSection, setActiveSection] = useState<"gallery" | "inquiries">(
    "gallery"
  );
  const [statusFilter, setStatusFilter] = useState<"All" | RequestStatus>("All");

  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DesignCategory>("Purse");
  const [priceLabel, setPriceLabel] = useState("Made with Love");
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Edit modal state
  const [editingItem, setEditingItem] = useState<DesignItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<DesignCategory>("Purse");
  const [editPriceLabel, setEditPriceLabel] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState("");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const handleFileChange = (selected: File | null) => {
    setFile(selected);
    setUploadMsg(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (selected) {
      setPreviewUrl(URL.createObjectURL(selected));
      if (!title) {
        const clean = selected.name
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
        setTitle(clean);
      }
    } else {
      setPreviewUrl("");
    }
  };

  const refreshDesigns = async () => {
    const res = await fetch("/api/gallery");
    if (res.ok) {
      const data = await res.json();
      setDesigns(data.designs || []);
    }
  };

  const [seeding, setSeeding] = useState(false);

  const handleSeedStarters = async () => {
    setSeeding(true);
    setUploadMsg(null);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setUploadMsg({
          type: "error",
          text: data?.error || "Could not import starter designs.",
        });
      } else {
        setUploadMsg({
          type: "success",
          text: `Imported ${data.imported} starter designs into MongoDB Atlas!`,
        });
        await refreshDesigns();
      }
    } finally {
      setSeeding(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setUploadMsg({
        type: "error",
        text: "Please select a design image first.",
      });
      return;
    }

    setUploading(true);
    setUploadMsg(null);

    try {
      const optimizedFile = await optimizeImageForUpload(file);
      const formData = new FormData();
      formData.append("file", optimizedFile);
      formData.append("title", title);
      formData.append("category", category);
      formData.append("priceLabel", priceLabel);
      formData.append("description", description);

      const res = await fetch("/api/gallery", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setUploadMsg({
          type: "error",
          text: data?.error || "Upload failed.",
        });
      } else {
        setUploadMsg({
          type: "success",
          text: `"${data.design.title}" uploaded to ${
            storageMode === "mongodb" ? "MongoDB Atlas" : "the images folder"
          } & live gallery!`,
        });
        setFile(null);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl("");
        setTitle("");
        setDescription("");
        setPriceLabel("Made with Love");
        await refreshDesigns();
      }
    } catch {
      setUploadMsg({
        type: "error",
        text: "Network error while uploading image.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDesign = async (design: DesignItem) => {
    if (
      !window.confirm(
        `Remove "${design.title}" (${design.filename}) from the gallery and images folder?`
      )
    ) {
      return;
    }

    const res = await fetch(
      `/api/gallery?filename=${encodeURIComponent(design.filename)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setDesigns((prev) =>
        prev.filter((item) => item.filename !== design.filename)
      );
    }
  };

  const closeEditModal = () => {
    if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
    setEditPreviewUrl("");
    setEditFile(null);
    setEditError("");
    setEditingItem(null);
  };

  const openEditModal = (design: DesignItem) => {
    if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
    setEditPreviewUrl("");
    setEditFile(null);
    setEditError("");
    setEditingItem(design);
    setEditTitle(design.title);
    setEditCategory(design.category);
    setEditPriceLabel(design.priceLabel);
    setEditDescription(design.description);
  };

  const handleEditFileChange = (selected: File | null) => {
    if (editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
    setEditFile(selected);
    setEditError("");
    setEditPreviewUrl(selected ? URL.createObjectURL(selected) : "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    setEditError("");

    try {
      let res: Response;
      if (editFile) {
        const optimizedFile = await optimizeImageForUpload(editFile);
        const formData = new FormData();
        formData.append("filename", editingItem.filename);
        formData.append("title", editTitle);
        formData.append("category", editCategory);
        formData.append("priceLabel", editPriceLabel);
        formData.append("description", editDescription);
        formData.append("file", optimizedFile);

        res = await fetch("/api/gallery", {
          method: "PATCH",
          body: formData,
        });
      } else {
        res = await fetch("/api/gallery", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: editingItem.filename,
            title: editTitle,
            category: editCategory,
            priceLabel: editPriceLabel,
            description: editDescription,
          }),
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditError(data?.error || "Could not update product details.");
        return;
      }

      await refreshDesigns();
      setUploadMsg({
        type: "success",
        text: `"${editTitle.trim() || editingItem.title}" updated successfully!`,
      });
      closeEditModal();
    } catch {
      setEditError("Network error while updating design. Please try again.");
    } finally {
      setSavingEdit(false);
    }
  };

  const refreshInquiries = async () => {
    const res = await fetch("/api/inquiries");
    if (res.ok) {
      const data = await res.json();
      setInquiries(data.inquiries || []);
    }
  };

  const updateInquiryStatus = async (
    inq: CustomInquiry,
    nextStatus: RequestStatus
  ) => {
    const res = await fetch("/api/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: inq.id, status: nextStatus }),
    });
    if (res.ok) {
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === inq.id ? { ...item, status: nextStatus } : item
        )
      );
    }
  };

  const deleteInquiry = async (inq: CustomInquiry) => {
    if (
      !window.confirm(
        `Delete request ${inq.id} from ${inq.name}? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/inquiries?id=${encodeURIComponent(inq.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setInquiries((prev) => prev.filter((item) => item.id !== inq.id));
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const pendingInquiriesCount = inquiries.filter(
    (i) => i.status !== "Completed"
  ).length;
  const filteredInquiries =
    statusFilter === "All"
      ? inquiries
      : inquiries.filter((i) => i.status === statusFilter);

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/60 via-[#fffbfd] to-purple-50/60">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 border-b border-pink-100 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 text-white shadow-md shadow-pink-200">
              <Heart className="h-5 w-5 fill-white" />
            </div>
            <div>
              <h1 className="font-[var(--font-quicksand)] text-lg font-bold text-purple-950">
                Kcrafts Admin Portal
              </h1>
              <p className="text-xs font-semibold text-pink-600">
                Signed in as <span className="font-bold">{username}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-4 py-2 text-xs font-bold text-purple-800 transition hover:bg-purple-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Live Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50 px-4 py-2 text-xs font-bold text-pink-700 transition hover:bg-pink-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Base images/ Folder Info Banner */}
        <div className="mb-6 flex flex-col gap-3 rounded-3xl border border-purple-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
              <FolderOpen className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-purple-950">
                {storageMode === "mongodb" ? (
                  <>
                    Connected to{" "}
                    <span className="rounded bg-pink-50 px-1.5 py-0.5 text-pink-600">
                      MongoDB Atlas
                    </span>{" "}
                    Cloud Storage
                  </>
                ) : isVercel ? (
                  <>
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-700">
                      Vercel Setup Needed:
                    </span>{" "}
                    <code className="font-bold">MONGODB_URI</code> Is Not Set
                  </>
                ) : (
                  <>
                    Connected to Base{" "}
                    <code className="rounded bg-pink-50 px-1.5 py-0.5 text-pink-600">
                      images/
                    </code>{" "}
                    Folder (Local Mode)
                  </>
                )}
              </p>
              <p className="mt-0.5 text-xs text-purple-900/75">
                {storageMode === "mongodb" ? (
                  <>
                    Gallery images, details, and customer requests are stored
                    persistently in MongoDB. Large photos are automatically
                    optimized to crisp HD WebP before upload.
                  </>
                ) : isVercel ? (
                  <>
                    Your <code className="font-bold">.env</code> file is not
                    uploaded to GitHub/Vercel. Add{" "}
                    <code className="font-bold">MONGODB_URI</code> and{" "}
                    <code className="font-bold">MONGODB_DB_NAME=kcrafts</code>{" "}
                    in <strong>Vercel → Settings → Environment Variables</strong>
                    , then <strong>Redeploy</strong>.
                  </>
                ) : (
                  <>
                    Uploads are saved into the root{" "}
                    <code className="font-bold">images/</code> folder locally.
                    Set <code className="font-bold">MONGODB_URI</code> in{" "}
                    <code className="font-bold">.env.local</code> or Vercel to
                    store everything in MongoDB Atlas!
                  </>
                )}
              </p>
              {storageMode === "mongodb" && designs.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedStarters}
                  className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-full bg-purple-600 px-3.5 py-1 text-xs font-bold text-white transition hover:bg-purple-700 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {seeding
                    ? "Importing starter designs..."
                    : "Import 6 Starter Designs into MongoDB"}
                </button>
              )}
            </div>
          </div>

          {/* Section Switcher */}
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setActiveSection("gallery")}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                activeSection === "gallery"
                  ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-md shadow-pink-200"
                  : "border border-pink-100 bg-pink-50/50 text-purple-800"
              }`}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Gallery ({designs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection("inquiries")}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                activeSection === "inquiries"
                  ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-md shadow-pink-200"
                  : "border border-purple-100 bg-purple-50/50 text-purple-800"
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              Customer Requests ({pendingInquiriesCount} open)
            </button>
          </div>
        </div>

        {activeSection === "gallery" ? (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Upload New Design Form */}
            <section className="lg:col-span-5">
              <form
                onSubmit={handleUpload}
                className="rounded-[2rem] border border-pink-100 bg-white p-6 shadow-lg shadow-pink-100/60"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-pink-500" />
                  <h2 className="font-[var(--font-quicksand)] text-xl font-bold text-purple-950">
                    Upload Design to Gallery
                  </h2>
                </div>
                <p className="mt-1 text-xs text-purple-900/70">
                  Add your latest handmade purse, keytag, or custom creation.
                </p>

                {uploadMsg && (
                  <div
                    className={`mt-4 flex items-start gap-2 rounded-2xl px-4 py-3 text-xs font-bold ${
                      uploadMsg.type === "success"
                        ? "border border-pink-200 bg-pink-50 text-purple-950"
                        : "border border-rose-200 bg-rose-50 text-rose-700"
                    }`}
                  >
                    {uploadMsg.type === "success" && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-pink-600" />
                    )}
                    <span>{uploadMsg.text}</span>
                  </div>
                )}

                {/* File Dropzone */}
                <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-pink-200 bg-gradient-to-br from-pink-50/60 to-purple-50/60 p-5 text-center transition hover:border-purple-300 hover:bg-pink-50">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    className="sr-only"
                    onChange={(e) =>
                      handleFileChange(e.target.files?.[0] || null)
                    }
                  />
                  {previewUrl ? (
                    <div className="w-full">
                      <img
                        src={previewUrl}
                        alt="Upload preview"
                        className="mx-auto h-44 w-44 rounded-2xl object-cover shadow-md"
                      />
                      <p className="mt-2 text-xs font-bold text-purple-800">
                        {file?.name} — Tap to change
                      </p>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="h-10 w-10 text-pink-500" />
                      <p className="mt-2 text-sm font-bold text-purple-950">
                        Choose a design photo
                      </p>
                      <p className="mt-0.5 text-xs text-purple-900/65">
                        PNG, JPG, WEBP, GIF, or SVG (up to 10 MB)
                      </p>
                    </>
                  )}
                </label>

                <div className="mt-4 space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                      Design Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Pink Ribbon Beaded Purse"
                      className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2 text-sm text-purple-950 outline-none focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as DesignCategory)
                        }
                        className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-3 py-2 text-sm font-semibold text-purple-950 outline-none focus:border-purple-400 focus:bg-white"
                      >
                        <option value="Purse">Purse</option>
                        <option value="Keytag">Keytag</option>
                        <option value="Custom Design">Custom Design</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                        Badge / Tag
                      </label>
                      <input
                        type="text"
                        value={priceLabel}
                        onChange={(e) => setPriceLabel(e.target.value)}
                        placeholder="Made with Love"
                        className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-3 py-2 text-sm text-purple-950 outline-none focus:border-purple-400 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe materials, colors, charms, or customization options..."
                      className="w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm text-purple-950 outline-none focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-pink-200 transition hover:-translate-y-0.5 disabled:opacity-60 active:scale-95"
                >
                  <ImagePlus className="h-4 w-4" />
                  {uploading ? "Uploading to Gallery..." : "Publish to Gallery"}
                </button>
              </form>
            </section>

            {/* Gallery Management List */}
            <section className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-[var(--font-quicksand)] text-xl font-bold text-purple-950">
                  Live Gallery Designs ({designs.length})
                </h2>
                <button
                  type="button"
                  onClick={refreshDesigns}
                  className="rounded-full border border-purple-200 bg-white px-3.5 py-1.5 text-xs font-bold text-purple-700 hover:bg-purple-50"
                >
                  Sync Folder
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {designs.map((design) => (
                  <div
                    key={design.id}
                    className="flex flex-col overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-sm transition hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] bg-pink-50/40">
                      <img
                        src={design.imageUrl}
                        alt={design.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-purple-800 shadow-sm">
                        {design.category}
                      </span>
                      {design.source === "folder" && (
                        <span className="absolute right-3 top-3 rounded-full bg-purple-600/90 px-2.5 py-1 text-[10px] font-bold text-white">
                          Auto-Synced
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="font-[var(--font-quicksand)] text-base font-bold text-purple-950">
                        {design.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-semibold text-pink-600">
                        {design.filename}
                      </p>
                      <p className="mt-2 line-clamp-2 flex-1 text-xs text-purple-900/75">
                        {design.description}
                      </p>
                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(design)}
                          className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-800 hover:bg-purple-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit Details
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDesign(design)}
                          className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          /* Customer Buy & Custom Design Requests Tab */
          <section className="rounded-[2rem] border border-pink-100 bg-white p-5 shadow-md sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-[var(--font-quicksand)] text-xl font-bold text-purple-950">
                  Customer Order &amp; Custom Design Requests
                </h2>
                <p className="mt-1 text-xs text-purple-900/70">
                  Review buy requests and custom design descriptions submitted on the site.
                </p>
              </div>
              <button
                type="button"
                onClick={refreshInquiries}
                className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1.5 text-xs font-bold text-purple-800 hover:bg-purple-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh Requests
              </button>
            </div>

            {/* Status Filter Pills */}
            <div className="mt-4 flex flex-wrap gap-2">
              {(["All", "Pending", "In Progress", "Completed"] as const).map(
                (tab) => {
                  const active = statusFilter === tab;
                  const count =
                    tab === "All"
                      ? inquiries.length
                      : inquiries.filter((i) => i.status === tab).length;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-sm"
                          : "border border-pink-100 bg-pink-50/40 text-purple-800 hover:bg-pink-50"
                      }`}
                    >
                      {tab} ({count})
                    </button>
                  );
                }
              )}
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-dashed border-pink-200 bg-pink-50/30 p-10 text-center">
                <Inbox className="mx-auto h-9 w-9 text-pink-400" />
                <p className="mt-2 text-sm font-bold text-purple-950">
                  No requests in this view
                </p>
                <p className="text-xs text-purple-900/70">
                  When customers submit a buy order or custom design request, it will appear here.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {filteredInquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className={`flex flex-col justify-between gap-4 rounded-3xl border p-5 transition lg:flex-row lg:items-center ${
                      inq.status === "Completed"
                        ? "border-emerald-200 bg-emerald-50/30"
                        : "border-purple-100 bg-gradient-to-r from-pink-50/40 to-purple-50/40"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-bold text-purple-700 shadow-sm">
                          {inq.id}
                        </span>
                        <span className="font-[var(--font-quicksand)] text-base font-bold text-purple-950">
                          {inq.name}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            inq.requestMode === "Buy Design"
                              ? "bg-pink-100 text-pink-700"
                              : "bg-purple-100 text-purple-700"
                          }`}
                        >
                          {inq.requestMode}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-purple-900 shadow-sm">
                          {inq.itemType} × {inq.quantity || 1}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            inq.status === "Completed"
                              ? "bg-emerald-600 text-white"
                              : inq.status === "In Progress"
                              ? "bg-amber-500 text-white"
                              : "bg-purple-600 text-white"
                          }`}
                        >
                          {inq.status === "Completed" ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {inq.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-purple-800">
                        <a
                          href={`tel:${inq.phone}`}
                          className="inline-flex items-center gap-1 text-pink-600 hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {inq.phone || inq.contact}
                        </a>
                        {inq.email && <span>{inq.email}</span>}
                        <span>Colors: {inq.preferredColors}</span>
                        {inq.designName && (
                          <span className="rounded bg-white/80 px-2 py-0.5 text-purple-950">
                            Design: {inq.designName}
                          </span>
                        )}
                        <span className="font-medium text-purple-900/60">
                          {new Date(inq.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <p className="rounded-2xl bg-white/85 p-3 text-sm leading-relaxed text-purple-950/90">
                        {inq.message}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {inq.status !== "Completed" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => updateInquiryStatus(inq, "Completed")}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Complete
                          </button>
                          {inq.status !== "In Progress" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateInquiryStatus(inq, "In Progress")
                              }
                              className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-bold text-purple-800 hover:bg-purple-50"
                            >
                              In Progress
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateInquiryStatus(inq, "Pending")}
                          className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-bold text-purple-800 hover:bg-purple-50"
                        >
                          Reopen
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteInquiry(inq)}
                        className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Edit Metadata Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-purple-950/45 p-4 backdrop-blur-sm"
          onClick={closeEditModal}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-white bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-[var(--font-quicksand)] text-lg font-bold text-purple-950">
                Edit Design Details
              </h3>
              <button
                type="button"
                onClick={closeEditModal}
                className="rounded-full p-1.5 text-purple-600 hover:bg-pink-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {editError}
              </div>
            )}

            <div className="mt-4 space-y-3">
              {/* Image preview & optional replacement */}
              <div className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-pink-50/40 p-3">
                <img
                  src={editPreviewUrl || editingItem.imageUrl}
                  alt={editTitle || editingItem.title}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-purple-950">
                    {editFile ? editFile.name : editingItem.filename}
                  </p>
                  <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-purple-200 bg-white px-3 py-1 text-[11px] font-bold text-purple-800 hover:bg-purple-50">
                    <UploadCloud className="h-3.5 w-3.5 text-pink-500" />
                    {editFile ? "Choose Another Photo" : "Replace Photo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                      className="sr-only"
                      onChange={(e) =>
                        handleEditFileChange(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-purple-900/75">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-pink-200 px-3 py-2 text-sm outline-none focus:border-purple-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-purple-900/75">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) =>
                      setEditCategory(e.target.value as DesignCategory)
                    }
                    className="min-h-10 w-full rounded-xl border border-pink-200 px-3 py-2 text-sm outline-none focus:border-purple-400"
                  >
                    <option value="Purse">Purse</option>
                    <option value="Keytag">Keytag</option>
                    <option value="Custom Design">Custom Design</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-purple-900/75">
                    Badge / Tag
                  </label>
                  <input
                    type="text"
                    value={editPriceLabel}
                    onChange={(e) => setEditPriceLabel(e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-pink-200 px-3 py-2 text-sm outline-none focus:border-purple-400"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-purple-900/75">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm outline-none focus:border-purple-400"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeEditModal}
                className="rounded-full border border-purple-200 px-4 py-2 text-xs font-bold text-purple-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-5 py-2 text-xs font-bold text-white shadow-md disabled:opacity-60"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
