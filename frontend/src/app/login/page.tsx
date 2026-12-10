"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Zap, Lock, Mail, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import { FadeInUp } from "@/components/MotionPrimitives";
import { API_BASE_URL } from "../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        throw new Error("Unable to log in. Please check credentials.");
      }

      const data = await res.json();
      localStorage.setItem("user_token", data.token);
      localStorage.setItem("user_info", JSON.stringify(data.user));
      localStorage.setItem("household_id", data.household_id);

      router.push("/dashboard");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to sign in. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F3] text-[#151515]">
      <Navbar />

      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:py-24">
        <FadeInUp>
          <div className="tq-card p-8 sm:p-10">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#102C24] text-white">
                <Zap className="h-4 w-4 text-[#19B89A]" />
              </div>
              <span className="text-sm font-semibold text-[#777873]">
                Welcome back
              </span>
            </div>

            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-[#151515]">
              Sign in to TariffQ
            </h1>
            <p className="mt-2 text-sm text-[#777873]">
              Access your household meter forecasts and Anti-Slab Alerts.
            </p>

            {error && (
              <div className="mt-5 rounded-2xl border border-[#D94C45]/30 bg-[#D94C45]/10 px-4 py-3 text-xs font-medium text-[#D94C45]">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#777873]">
                  Email Address
                </label>
                <div className="relative mt-2">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777873]" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-[#E5E4DE] bg-[#F6F6F3] py-3 pl-11 pr-4 text-sm text-[#151515] outline-none transition-colors focus:border-[#102C24] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#777873]">
                  Password
                </label>
                <div className="relative mt-2">
                  <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777873]" />
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-2xl border border-[#E5E4DE] bg-[#F6F6F3] py-3 pl-11 pr-4 text-sm text-[#151515] outline-none transition-colors focus:border-[#102C24] focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="tq-btn-primary mt-2 flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-60"
              >
                <span>{loading ? "Signing in..." : "Sign In"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-[#777873]">
              New to TariffQ?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#102C24] hover:underline"
              >
                Create a household account
              </Link>
            </p>
          </div>
        </FadeInUp>
      </main>
    </div>
  );
}
