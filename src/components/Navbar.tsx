"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, Menu, Sparkles, X, Lock } from "lucide-react";

const NAV_LINKS = [
  { href: "/#craft", label: "Craft Story" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#custom", label: "Custom Orders" },
  { href: "/#track", label: "Track Request" },
  { href: "/#contact", label: "Contact" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-pink-100/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-full py-1 pr-2 transition hover:opacity-90"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 via-fuchsia-400 to-purple-500 text-white shadow-md shadow-pink-200/70 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3">
            <Heart className="h-5 w-5 fill-white/90" />
          </span>
          <div className="leading-tight">
            <span className="block font-[var(--font-quicksand)] text-lg font-bold tracking-tight text-purple-950">
              Kcrafts
            </span>
            <span className="block text-[11px] font-semibold tracking-wide text-pink-500">
              Handmade with Love
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-semibold text-purple-900/80 transition hover:bg-pink-50 hover:text-pink-600"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/#custom"
            className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 text-sm font-bold text-white shadow-md shadow-pink-200/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-200 active:scale-95"
          >
            <Sparkles className="h-4 w-4" />
            Customize Yours
          </Link>
          <Link
            href="/admin"
            title="Admin Studio"
            className="ml-1 inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50/70 px-3 py-2 text-xs font-bold text-purple-700 transition hover:bg-purple-100"
          >
            <Lock className="h-3.5 w-3.5" />
            Admin
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-pink-100 bg-pink-50/70 text-purple-900 transition hover:bg-pink-100 active:scale-95 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="animate-pop-in border-t border-pink-100 bg-white/95 px-4 pb-5 pt-3 shadow-xl shadow-purple-100/60 md:hidden">
          <nav className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center rounded-2xl px-4 py-2.5 text-base font-semibold text-purple-900 transition hover:bg-gradient-to-r hover:from-pink-50 hover:to-purple-50 hover:text-pink-600"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link
                href="/#custom"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-pink-200"
              >
                <Sparkles className="h-4 w-4" />
                Custom Order
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-sm font-bold text-purple-800"
              >
                <Lock className="h-4 w-4" />
                Admin
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
