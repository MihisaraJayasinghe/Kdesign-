"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Heart, Lock, Sparkles } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Invalid credentials.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-pink-50 via-white to-purple-100 px-4 py-10">
      {/* Decorative blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-pink-200/50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-purple-200/50 blur-3xl"
      />

      <div className="animate-pop-in relative w-full max-w-md rounded-[2rem] border-2 border-white bg-white/90 p-7 shadow-2xl shadow-purple-200/60 backdrop-blur-xl sm:p-9">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 transition hover:text-pink-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Kcrafts Storefront
        </Link>

        <div className="mt-5 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 text-white shadow-lg shadow-pink-200">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-[var(--font-quicksand)] text-2xl font-bold text-purple-950">
            Kcrafts Admin Studio
          </h1>
          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-pink-600">
            <Heart className="h-3.5 w-3.5 fill-pink-500" />
            Protected Gallery &amp; Custom Orders Portal
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-xs font-bold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
              Username
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 px-4 py-2.5 text-sm font-semibold text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-purple-900/80">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="min-h-11 w-full rounded-2xl border border-pink-200 bg-pink-50/30 py-2.5 pl-4 pr-11 text-sm font-semibold text-purple-950 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-pink-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-xl p-1.5 text-purple-500 transition hover:bg-pink-50 hover:text-pink-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-pink-200 transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-60 active:scale-95"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In to Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}
