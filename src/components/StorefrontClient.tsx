"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Heart,
  Instagram,
  KeyRound,
  Mail,
  MessageCircle,
  PackageSearch,
  Palette,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import type {
  CustomInquiry,
  DesignCategory,
  DesignItem,
  RequestMode,
} from "@/lib/gallery";

interface StorefrontClientProps {
  initialDesigns: DesignItem[];
}

type FilterTab = "All" | DesignCategory;

const FILTER_TABS: { label: string; value: FilterTab }[] = [
  { label: "All Designs", value: "All" },
  { label: "Cute Purses", value: "Purse" },
  { label: "Keytags", value: "Keytag" },
  { label: "Custom Creations", value: "Custom Design" },
];

const COLOR_SWATCHES = [
  "Blush Pink & White",
  "Lavender Purple & White",
  "Pink + Purple Ombre",
  "Cotton Candy Pastel",
  "Custom Color Mix",
];

export default function StorefrontClient({
  initialDesigns,
}: StorefrontClientProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>("All");
  const [selectedDesign, setSelectedDesign] = useState<DesignItem | null>(null);

  // Custom / Buy Order Request Form state
  const [requestMode, setRequestMode] = useState<RequestMode>("Custom Design");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [itemType, setItemType] = useState<
    | "Existing Purse"
    | "Existing Keytag"
    | "Custom Purse"
    | "Custom Keytag"
    | "Purse + Keytag Set"
    | "Existing Design Inquiry"
  >("Custom Purse");
  const [preferredColors, setPreferredColors] = useState(COLOR_SWATCHES[0]);
  const [designName, setDesignName] = useState(initialDesigns[0]?.title || "");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequestId, setSubmittedRequestId] = useState("");
  const [copiedRef, setCopiedRef] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Track Your Request state
  const [trackRefInput, setTrackRefInput] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState("");
  const [trackedRequest, setTrackedRequest] = useState<CustomInquiry | null>(
    null
  );

  const trackRequestByRef = async (refCode: string) => {
    const cleanRef = refCode.trim();
    if (!cleanRef) {
      setTrackError("Please enter your request reference number.");
      setTrackedRequest(null);
      return;
    }
    setTracking(true);
    setTrackError("");
    try {
      const res = await fetch(
        `/api/requests/track?ref=${encodeURIComponent(cleanRef)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setTrackedRequest(null);
        setTrackError(
          data?.error || "Could not find a request with that reference number."
        );
      } else {
        setTrackedRequest(data.request);
      }
    } catch {
      setTrackedRequest(null);
      setTrackError("Network error while looking up your request.");
    } finally {
      setTracking(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await trackRequestByRef(trackRefInput);
  };

  const handleCopyRef = async (refCode: string) => {
    try {
      await navigator.clipboard.writeText(refCode);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const filteredDesigns = useMemo(() => {
    if (activeTab === "All") return initialDesigns;
    return initialDesigns.filter((item) => item.category === activeTab);
  }, [activeTab, initialDesigns]);

  const activeGalleryDesign = useMemo(
    () => initialDesigns.find((d) => d.title === designName) || null,
    [designName, initialDesigns]
  );

  const handleRequestDesign = (design: DesignItem, mode: RequestMode = "Buy Design") => {
    setSelectedDesign(null);
    setRequestMode(mode);
    setDesignName(design.title);
    if (mode === "Buy Design") {
      setItemType(
        design.category === "Keytag" ? "Existing Keytag" : "Existing Purse"
      );
      setMessage(
        `I would like to buy "${design.title}" (${design.category}). Please contact me to confirm availability and delivery!`
      );
    } else {
      setItemType(
        design.category === "Keytag" ? "Custom Keytag" : "Custom Purse"
      );
      setMessage(
        `Inspired by "${design.title}", I'd like a custom design with: `
      );
    }
    setSubmittedRequestId("");
    const el = document.getElementById("custom");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const handleModeSwitch = (mode: RequestMode) => {
    setRequestMode(mode);
    setSubmittedRequestId("");
    setSubmitError("");
    if (mode === "Buy Design") {
      const first = initialDesigns[0];
      if (!designName && first) setDesignName(first.title);
      setItemType(
        first?.category === "Keytag" ? "Existing Keytag" : "Existing Purse"
      );
    } else {
      setItemType("Custom Purse");
    }
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    setSubmittedRequestId("");

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestMode,
          name,
          phone,
          email,
          quantity,
          itemType,
          preferredColors,
          designName: requestMode === "Buy Design" ? designName : designName || undefined,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data?.error || "Could not submit your request.");
      } else {
        setSubmittedRequestId(data?.inquiry?.id || "Submitted");
        setName("");
        setPhone("");
        setEmail("");
        setQuantity(1);
        setMessage("");
      }
    } catch {
      setSubmitError("Network error while sending your request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative overflow-hidden">
      {/* Decorative soft background blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[460px] w-[760px] -translate-x-1/2 rounded-full bg-gradient-to-r from-pink-200/45 via-fuchsia-100/40 to-purple-200/45 blur-3xl"
      />

      {/* HERO SECTION */}
      <section className="relative mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pb-20 sm:pt-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="animate-fade-up lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white/90 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-pink-600 shadow-sm shadow-pink-100">
              <Heart className="h-3.5 w-3.5 fill-pink-500 text-pink-500 animate-twinkle" />
              Carefully Created With Love For You
            </div>

            <h1 className="mt-5 font-[var(--font-quicksand)] text-4xl font-bold leading-[1.12] tracking-tight text-purple-950 sm:text-5xl lg:text-[3.4rem]">
              Cute Handmade{" "}
              <span className="bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 bg-clip-text text-transparent">
                Purses &amp; Keytags
              </span>{" "}
              Crafted{" "}
              <span className="font-[var(--font-playfair)] italic font-semibold text-pink-500">
                with love
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-purple-900/75 sm:text-lg">
              Welcome to our pastel craft boutique! Discover charming handmade
              female purses, dainty keytags, and{" "}
              <strong className="font-bold text-purple-900">
                100% custom purse &amp; keytag designs
              </strong>{" "}
              tailored to your favorite pink, purple, and white aesthetic.
            </p>

            {/* Clear No-Online-Payment Notice Pill */}
            <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-2xl border border-purple-200/80 bg-gradient-to-r from-pink-50/90 via-white to-purple-50/90 px-4 py-2.5 text-xs font-semibold text-purple-900 shadow-sm sm:text-sm">
              <Sparkles className="h-4 w-4 shrink-0 text-purple-500" />
              <span>
                No online payments or card checkout — browse designs &amp; contact
                us directly to order or customize!
              </span>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href="#gallery"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-pink-300/60 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-purple-300/60 active:scale-95"
              >
                <ShoppingBag className="h-5 w-5" />
                Explore Design Gallery
              </a>
              <a
                href="#custom"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-purple-200 bg-white px-6 py-3.5 text-base font-bold text-purple-800 shadow-sm transition hover:-translate-y-0.5 hover:border-pink-300 hover:bg-pink-50/70 active:scale-95"
              >
                <Wand2 className="h-5 w-5 text-pink-500" />
                Buy / Custom Request
              </a>
              <a
                href="#track"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-pink-200 bg-pink-50/80 px-5 py-3.5 text-sm font-bold text-pink-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-pink-100 active:scale-95"
              >
                <PackageSearch className="h-4 w-4" />
                Track Your Request
              </a>
            </div>

            {/* Quick trust highlights */}
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-pink-100 pt-6 sm:max-w-lg">
              <div className="rounded-2xl bg-white/80 p-3 text-center shadow-sm shadow-pink-100/60">
                <p className="font-[var(--font-quicksand)] text-lg font-bold text-pink-600">
                  100%
                </p>
                <p className="text-xs font-semibold text-purple-900/70">
                  Handmade Crafts
                </p>
              </div>
              <div className="rounded-2xl bg-white/80 p-3 text-center shadow-sm shadow-purple-100/60">
                <p className="font-[var(--font-quicksand)] text-lg font-bold text-purple-600">
                  Custom
                </p>
                <p className="text-xs font-semibold text-purple-900/70">
                  Purses &amp; Keytags
                </p>
              </div>
              <div className="rounded-2xl bg-white/80 p-3 text-center shadow-sm shadow-pink-100/60">
                <p className="font-[var(--font-quicksand)] text-lg font-bold text-fuchsia-600">
                  Direct
                </p>
                <p className="text-xs font-semibold text-purple-900/70">
                  Personal Support
                </p>
              </div>
            </div>
          </div>

          {/* Hero Showcase Collage */}
          <div className="relative lg:col-span-5">
            <div className="relative mx-auto max-w-md">
              {/* Floating decorative heart badge */}
              <div className="animate-float-slow absolute -left-3 top-6 z-10 flex items-center gap-2 rounded-2xl border border-pink-100 bg-white/95 px-3.5 py-2 shadow-lg shadow-pink-200/60">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-100 text-pink-600">
                  <Heart className="h-4 w-4 fill-pink-500" />
                </span>
                <div>
                  <p className="text-xs font-bold text-purple-950">Made for You</p>
                  <p className="text-[11px] font-medium text-pink-500">
                    Custom colors &amp; charms
                  </p>
                </div>
              </div>

              {/* Floating custom keytag badge */}
              <div className="animate-float-reverse absolute -right-2 bottom-8 z-10 flex items-center gap-2 rounded-2xl border border-purple-100 bg-white/95 px-3.5 py-2 shadow-lg shadow-purple-200/60">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                  <KeyRound className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-purple-950">
                    Purses &amp; Keytags
                  </p>
                  <p className="text-[11px] font-medium text-purple-500">
                    Pink • Purple • White
                  </p>
                </div>
              </div>

              {/* Main Hero Card Frame */}
              <div className="rounded-[2rem] border-4 border-white bg-gradient-to-br from-pink-100 via-white to-purple-100 p-4 shadow-2xl shadow-purple-200/60">
                <div className="grid grid-cols-2 gap-3">
                  {(initialDesigns.slice(0, 4).length > 0
                    ? initialDesigns.slice(0, 4)
                    : []
                  ).map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedDesign(item)}
                      className={`group relative overflow-hidden rounded-2xl border border-white bg-white p-1.5 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md ${
                        idx === 1 ? "translate-y-2" : ""
                      } ${idx === 2 ? "-translate-y-1" : ""}`}
                    >
                      <div className="aspect-square overflow-hidden rounded-xl bg-pink-50/50">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      </div>
                      <p className="mt-1.5 truncate px-1 text-xs font-bold text-purple-950">
                        {item.title}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT WE CREATE SECTION */}
      <section
        id="craft"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="grid gap-5 md:grid-cols-3">
          <div className="group rounded-3xl border border-pink-100 bg-white p-6 shadow-md shadow-pink-100/50 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-pink-200/50">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-pink-600 text-white shadow-md shadow-pink-200 transition-transform group-hover:scale-110 group-hover:rotate-3">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-[var(--font-quicksand)] text-xl font-bold text-purple-950">
              Cute Female Purses
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-purple-900/75">
              Handcrafted mini totes, bow clutches, and beaded shoulder purses in
              adorable feminine pink, lavender, and crisp white finishes.
            </p>
          </div>

          <div className="group rounded-3xl border border-purple-100 bg-white p-6 shadow-md shadow-purple-100/50 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-purple-200/50">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-400 to-purple-600 text-white shadow-md shadow-purple-200 transition-transform group-hover:scale-110 group-hover:-rotate-3">
              <KeyRound className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-[var(--font-quicksand)] text-xl font-bold text-purple-950">
              Charming Keytags
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-purple-900/75">
              Sparkly hearts, butterflies, beaded wristlets, and fluffy pom-pom
              keytags—perfect as bag charms or thoughtful handmade gifts.
            </p>
          </div>

          <div className="group rounded-3xl border border-fuchsia-100 bg-gradient-to-br from-pink-50/80 via-white to-purple-50/80 p-6 shadow-md shadow-pink-100/50 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-purple-200/50">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-400 to-purple-500 text-white shadow-md shadow-fuchsia-200 transition-transform group-hover:scale-110 group-hover:rotate-3">
              <Palette className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-[var(--font-quicksand)] text-xl font-bold text-purple-950">
              Custom Purses &amp; Keytags
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-purple-900/75">
              Want your initials, a specific pastel shade, or a matching purse +
              keytag gift set? Message us and we&apos;ll craft your custom design!
            </p>
          </div>
        </div>
      </section>

      {/* DESIGN GALLERY SECTION */}
      <section
        id="gallery"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100/80 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-purple-700">
              <Sparkles className="h-3.5 w-3.5 text-pink-500" />
              Studio Showcase
            </span>
            <h2 className="mt-2 font-[var(--font-quicksand)] text-3xl font-bold text-purple-950 sm:text-4xl">
              Our Handmade Design Gallery
            </h2>
            <p className="mt-2 max-w-xl text-sm text-purple-900/75 sm:text-base">
              Tap any creation to view details up close, then message us to order
              it or request your own custom version.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((tab) => {
              const active = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActiveTab(tab.value)}
                  className={`min-h-10 rounded-full px-4 py-2 text-xs font-bold transition active:scale-95 sm:text-sm ${
                    active
                      ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-md shadow-pink-200"
                      : "border border-pink-100 bg-white text-purple-800 hover:border-purple-200 hover:bg-pink-50/60"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Gallery Grid */}
        {filteredDesigns.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-pink-200 bg-white/80 p-12 text-center">
            <Heart className="mx-auto h-10 w-10 text-pink-400" />
            <p className="mt-3 font-[var(--font-quicksand)] text-lg font-bold text-purple-950">
              No designs in this category yet
            </p>
            <p className="mt-1 text-sm text-purple-900/70">
              Check back soon or ask us to create a custom piece just for you!
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDesigns.map((design, idx) => (
              <article
                key={design.id}
                style={{ animationDelay: `${Math.min(idx * 60, 360)}ms` }}
                className="animate-fade-up group flex flex-col overflow-hidden rounded-[1.75rem] border border-pink-100 bg-white shadow-md shadow-pink-100/60 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-purple-200/60"
              >
                <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-pink-50 via-white to-purple-50">
                  <img
                    src={design.imageUrl}
                    alt={design.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-purple-800 shadow-sm backdrop-blur-sm">
                      {design.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDesign(design)}
                    aria-label={`Preview ${design.title}`}
                    className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-pink-600 shadow-sm backdrop-blur-sm transition hover:scale-110 hover:bg-pink-500 hover:text-white"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-[var(--font-quicksand)] text-lg font-bold text-purple-950">
                      {design.title}
                    </h3>
                  </div>

                  <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-pink-50 px-2.5 py-0.5 text-xs font-bold text-pink-600">
                    <Heart className="h-3 w-3 fill-pink-500" />
                    {design.priceLabel}
                  </span>

                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-purple-900/75">
                    {design.description}
                  </p>

                  <div className="mt-4 flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleRequestDesign(design, "Buy Design")}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm shadow-pink-200 transition hover:opacity-95 active:scale-95 sm:text-sm"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Buy Design
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestDesign(design, "Custom Design")}
                      className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-purple-200 bg-purple-50/70 px-3 py-2.5 text-xs font-bold text-purple-800 transition hover:bg-purple-100 active:scale-95"
                    >
                      Customize
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* CUSTOM PURSE & KEYTAG ORDER SECTION */}
      <section
        id="custom"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="overflow-hidden rounded-[2.25rem] border border-pink-100 bg-gradient-to-br from-pink-50 via-white to-purple-50 p-6 shadow-xl shadow-purple-100/70 sm:p-10">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Left Info */}
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-pink-600 shadow-sm">
                <Wand2 className="h-3.5 w-3.5" />
                Bespoke Creations
              </span>
              <h2 className="mt-3 font-[var(--font-quicksand)] text-3xl font-bold text-purple-950 sm:text-4xl">
                Create Your Custom Purse or Keytag
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-purple-900/80 sm:text-base">
                Dreaming of a personalized purse with your favorite bow, pearl
                strap, or custom-initial keytag? Tell us what you&apos;d love
                and we will handcraft it carefully with love for you!
              </p>

              <ul className="mt-6 space-y-3 text-sm font-semibold text-purple-900">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-100 text-pink-600">
                    <Heart className="h-3.5 w-3.5 fill-pink-500" />
                  </span>
                  Choose custom pink, purple, white, or pastel color blends
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  Add custom names, initials, pearls, butterflies, or bows
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-fuchsia-100 text-fuchsia-600">
                    <MessageCircle className="h-3.5 w-3.5" />
                  </span>
                  No online payment needed — we confirm details directly with you!
                </li>
              </ul>

              {/* Direct Contact Channels */}
              <div
                id="contact"
                className="mt-8 rounded-3xl border border-purple-100 bg-white/90 p-5 shadow-sm"
              >
                <p className="font-[var(--font-quicksand)] text-base font-bold text-purple-950">
                  Prefer to chat directly?
                </p>
                <p className="mt-1 text-xs text-purple-900/70">
                  Reach out anytime for custom purse ideas, gift sets, or pricing.
                </p>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  <a
                    href="mailto:hello@kcrafts.craft?subject=Custom%20Handmade%20Design%20Inquiry"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-pink-200 bg-pink-50/70 px-3 py-2 text-xs font-bold text-pink-700 transition hover:bg-pink-100"
                  >
                    <Mail className="h-4 w-4" />
                    hello@kcrafts.craft
                  </a>
                  <a
                    href="#custom-form"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-purple-200 bg-purple-50/70 px-3 py-2 text-xs font-bold text-purple-700 transition hover:bg-purple-100"
                  >
                    <Instagram className="h-4 w-4" />
                    @kcrafts.handmade
                  </a>
                </div>
              </div>
            </div>

            {/* Right Interactive Form */}
            <div className="lg:col-span-7">
              <form
                id="custom-form"
                onSubmit={handleSubmitInquiry}
                className="rounded-3xl border border-white bg-white/95 p-5 shadow-lg shadow-pink-100/60 sm:p-7"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-[var(--font-quicksand)] text-xl font-bold text-purple-950">
                      Create Your Request
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-purple-900/65">
                      Buy a design from our gallery or describe your own custom purse/keytag.
                    </p>
                  </div>
                  <a
                    href="#track"
                    className="inline-flex w-fit items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700 transition hover:bg-purple-100"
                  >
                    <PackageSearch className="h-3.5 w-3.5 text-pink-500" />
                    Track Your Request
                  </a>
                </div>

                {/* Request Mode Switcher */}
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-pink-50/80 p-1.5">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("Buy Design")}
                    className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
                      requestMode === "Buy Design"
                        ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-sm"
                        : "text-purple-800 hover:bg-white/70"
                    }`}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Buy a Design
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("Custom Design")}
                    className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:text-sm ${
                      requestMode === "Custom Design"
                        ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-sm"
                        : "text-purple-800 hover:bg-white/70"
                    }`}
                  >
                    <Wand2 className="h-4 w-4" />
                    Custom Design
                  </button>
                </div>

                {submittedRequestId && (
                  <div className="animate-pop-in mt-4 flex items-start gap-3 rounded-2xl border border-pink-200 bg-gradient-to-r from-pink-50 to-purple-50 p-4 text-sm text-purple-950">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-pink-600" />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold">
                          Request saved! Your Reference Number:
                        </p>
                        <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono text-sm font-bold text-pink-600 shadow-sm">
                          {submittedRequestId}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyRef(submittedRequestId)}
                          className="inline-flex items-center gap-1 rounded-full border border-pink-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-purple-800 hover:bg-pink-50"
                        >
                          {copiedRef ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-purple-900/75">
                        Keep this reference number to check your order progress anytime in Track Your Request.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTrackRefInput(submittedRequestId);
                          trackRequestByRef(submittedRequestId);
                          document
                            .getElementById("track")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-purple-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-purple-700"
                      >
                        <PackageSearch className="h-3.5 w-3.5" />
                        Track This Request Now
                      </button>
                    </div>
                  </div>
                )}

                {submitError && (
                  <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {submitError}
                  </div>
                )}

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ayesha / Maya"
                      className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +94 77 123 4567"
                      className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                      Email or Instagram (Optional)
                    </label>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com or @handle"
                      className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm font-semibold text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                    />
                  </div>
                </div>

                {requestMode === "Buy Design" ? (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                        Choose Design to Buy *
                      </label>
                      <select
                        value={designName}
                        onChange={(e) => {
                          const chosen = e.target.value;
                          setDesignName(chosen);
                          const match = initialDesigns.find(
                            (d) => d.title === chosen
                          );
                          setItemType(
                            match?.category === "Keytag"
                              ? "Existing Keytag"
                              : "Existing Purse"
                          );
                        }}
                        className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm font-semibold text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                      >
                        {initialDesigns.map((d) => (
                          <option key={d.id} value={d.title}>
                            {d.title} ({d.category})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                        Color Preference
                      </label>
                      <select
                        value={preferredColors}
                        onChange={(e) => setPreferredColors(e.target.value)}
                        className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm font-semibold text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                      >
                        {COLOR_SWATCHES.map((swatch) => (
                          <option key={swatch} value={swatch}>
                            {swatch}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                        Custom Item Type
                      </label>
                      <select
                        value={itemType}
                        onChange={(e) =>
                          setItemType(e.target.value as typeof itemType)
                        }
                        className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm font-semibold text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                      >
                        <option value="Custom Purse">Custom Female Purse</option>
                        <option value="Custom Keytag">Custom Keytag</option>
                        <option value="Purse + Keytag Set">
                          Custom Purse + Keytag Set
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                        Preferred Color Palette
                      </label>
                      <select
                        value={preferredColors}
                        onChange={(e) => setPreferredColors(e.target.value)}
                        className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm font-semibold text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                      >
                        {COLOR_SWATCHES.map((swatch) => (
                          <option key={swatch} value={swatch}>
                            {swatch}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {requestMode === "Buy Design" && activeGalleryDesign && (
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-purple-100 bg-purple-50/50 p-3">
                    <img
                      src={activeGalleryDesign.imageUrl}
                      alt={activeGalleryDesign.title}
                      className="h-14 w-14 rounded-xl object-cover shadow-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-purple-950">
                        {activeGalleryDesign.title}
                      </p>
                      <p className="text-xs font-semibold text-pink-600">
                        {activeGalleryDesign.category} • {activeGalleryDesign.priceLabel}
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
                    {requestMode === "Buy Design"
                      ? "Order Notes / Delivery Details *"
                      : "Describe the Design You Want *"}
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      requestMode === "Buy Design"
                        ? "Tell us your preferred delivery city, gift wrap request, or any small color tweaks..."
                        : "Describe your dream purse size, strap style, bow/pearl details, custom name or initials for a keytag, etc..."
                    }
                    className="w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-3 text-sm text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-pink-200 transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-60 active:scale-95"
                >
                  <Send className="h-4 w-4" />
                  {submitting
                    ? "Sending Request..."
                    : requestMode === "Buy Design"
                    ? "Submit Buy Request"
                    : "Submit Custom Design Request"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* TRACK YOUR REQUEST SECTION */}
      <section
        id="track"
        className="mx-auto max-w-6xl px-4 pb-14 pt-2 sm:px-6 sm:pb-16"
      >
        <div className="rounded-[2.25rem] border border-purple-100 bg-white p-6 shadow-xl shadow-pink-100/60 sm:p-9">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-lg">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-pink-600">
                <PackageSearch className="h-3.5 w-3.5" />
                Private Order Lookup
              </span>
              <h2 className="mt-3 font-[var(--font-quicksand)] text-2xl font-bold text-purple-950 sm:text-3xl">
                Track Your Request
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-purple-900/75">
                Already submitted a buy or custom design request? Enter your
                reference number (e.g.{" "}
                <code className="rounded bg-pink-50 px-1.5 py-0.5 font-bold text-pink-600">
                  REQ-123456AB
                </code>
                ) to view your personal order status and full details.
              </p>
            </div>

            <form
              onSubmit={handleTrackSubmit}
              className="flex w-full flex-col gap-2.5 sm:flex-row lg:max-w-md"
            >
              <input
                type="text"
                required
                value={trackRefInput}
                onChange={(e) => setTrackRefInput(e.target.value)}
                placeholder="Enter Reference No. (e.g. REQ-...)"
                className="min-h-12 flex-1 rounded-full border border-pink-200 bg-pink-50/30 px-5 py-2.5 font-mono text-sm font-bold uppercase text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
              />
              <button
                type="submit"
                disabled={tracking}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-pink-200 transition hover:opacity-95 disabled:opacity-60 active:scale-95"
              >
                <Search className="h-4 w-4" />
                {tracking ? "Checking..." : "Track Request"}
              </button>
            </form>
          </div>

          {trackError && (
            <div className="animate-pop-in mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {trackError}
            </div>
          )}

          {trackedRequest && (
            <div className="animate-pop-in mt-6 rounded-3xl border border-purple-100 bg-gradient-to-br from-pink-50/60 via-white to-purple-50/60 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-100 pb-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-xl bg-white px-3 py-1 font-mono text-sm font-bold text-pink-600 shadow-sm">
                    {trackedRequest.id}
                  </span>
                  <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-800">
                    {trackedRequest.requestMode}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      trackedRequest.status === "Completed"
                        ? "bg-emerald-600 text-white"
                        : trackedRequest.status === "In Progress"
                        ? "bg-amber-500 text-white"
                        : "bg-purple-600 text-white"
                    }`}
                  >
                    {trackedRequest.status === "Completed" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    {trackedRequest.status}
                  </span>
                </div>
                <p className="text-xs font-semibold text-purple-900/65">
                  Submitted:{" "}
                  {new Date(trackedRequest.createdAt).toLocaleString()}
                </p>
              </div>

              {/* 3-Step Visual Progress */}
              <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
                {(["Pending", "In Progress", "Completed"] as const).map(
                  (step, idx) => {
                    const currentIdx =
                      trackedRequest.status === "Completed"
                        ? 2
                        : trackedRequest.status === "In Progress"
                        ? 1
                        : 0;
                    const reached = idx <= currentIdx;
                    return (
                      <div
                        key={step}
                        className={`rounded-2xl border p-3 text-center transition ${
                          reached
                            ? "border-pink-200 bg-white shadow-sm"
                            : "border-purple-100/60 bg-white/40 opacity-60"
                        }`}
                      >
                        <div
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                            reached
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-purple-100 text-purple-600"
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <p className="mt-1.5 text-xs font-bold text-purple-950">
                          {step}
                        </p>
                      </div>
                    );
                  }
                )}
              </div>

              {/* Full Request Details */}
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-purple-900/55">
                    Customer Name
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-purple-950">
                    {trackedRequest.name}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-purple-900/55">
                    Phone / Contact
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-purple-950">
                    {trackedRequest.phone}
                    {trackedRequest.email ? ` • ${trackedRequest.email}` : ""}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-purple-900/55">
                    Item &amp; Quantity
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-purple-950">
                    {trackedRequest.itemType} × {trackedRequest.quantity}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-purple-900/55">
                    Preferred Colors
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-purple-950">
                    {trackedRequest.preferredColors}
                  </p>
                </div>
              </div>

              {trackedRequest.designName && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
                  {(() => {
                    const matched = initialDesigns.find(
                      (d) => d.title === trackedRequest.designName
                    );
                    return matched ? (
                      <img
                        src={matched.imageUrl}
                        alt={matched.title}
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                    ) : null;
                  })()}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-purple-900/55">
                      Requested Design
                    </p>
                    <p className="text-sm font-bold text-pink-600">
                      {trackedRequest.designName}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wide text-purple-900/55">
                  Design Description / Notes
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-purple-950">
                  {trackedRequest.message}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-pink-100 bg-white/80 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 fill-pink-500 text-pink-500" />
            <p className="text-sm font-bold text-purple-950">
              Kcrafts Handmade Studio —{" "}
              <span className="font-[var(--font-playfair)] italic font-normal text-pink-600">
                Carefully created with love for you
              </span>
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-purple-900/70">
            <a href="#gallery" className="hover:text-pink-600">
              Gallery
            </a>
            <a href="#custom" className="hover:text-pink-600">
              Custom Orders
            </a>
            <Link href="/admin" className="hover:text-purple-700">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>

      {/* LIGHTBOX MODAL */}
      {selectedDesign && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-purple-950/45 p-4 backdrop-blur-sm"
          onClick={() => setSelectedDesign(null)}
        >
          <div
            className="animate-pop-in relative w-full max-w-2xl overflow-hidden rounded-[2rem] border-2 border-white bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedDesign(null)}
              aria-label="Close preview"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-purple-900 shadow-md transition hover:bg-pink-500 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid sm:grid-cols-2">
              <div className="aspect-square bg-gradient-to-br from-pink-50 via-white to-purple-50">
                <img
                  src={selectedDesign.imageUrl}
                  alt={selectedDesign.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-between p-6">
                <div>
                  <span className="inline-block rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-800">
                    {selectedDesign.category}
                  </span>
                  <h3 className="mt-3 font-[var(--font-quicksand)] text-2xl font-bold text-purple-950">
                    {selectedDesign.title}
                  </h3>
                  <p className="mt-1 text-xs font-bold text-pink-600">
                    {selectedDesign.priceLabel}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-purple-900/80">
                    {selectedDesign.description}
                  </p>
                  <div className="mt-4 rounded-2xl bg-pink-50/70 p-3 text-xs font-semibold text-purple-900/80">
                    No online payment required. Contact us to order this exact
                    design or customize colors &amp; charms!
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleRequestDesign(selectedDesign, "Buy Design")}
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-3 text-sm font-bold text-white shadow-md shadow-pink-200 transition hover:opacity-95 active:scale-95"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Buy This
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleRequestDesign(selectedDesign, "Custom Design")
                    }
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-4 py-3 text-sm font-bold text-purple-800 transition hover:bg-purple-100 active:scale-95"
                  >
                    <Wand2 className="h-4 w-4" />
                    Customize
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
