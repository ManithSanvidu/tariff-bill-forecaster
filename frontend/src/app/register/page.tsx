"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Zap, Lock, Mail, User, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import { FadeInUp } from "@/components/MotionPrimitives";

import { API_BASE_URL } from "../lib/api";
import { useLanguage } from "../lib/useLanguage";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [district, setDistrict] = useState("Colombo");
  const [provider, setProvider] = useState("CEB");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          district,
          electricity_provider: provider,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Registration failed.");
      }

      const data = await res.json();
      localStorage.setItem("user_token", data.token);
      localStorage.setItem("user_info", JSON.stringify(data.user));
      localStorage.setItem("household_id", data.household_id);

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to register account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F3] text-[#151515]">
      <Navbar />

      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:py-16">
        <FadeInUp>
          <div className="tq-card p-8 sm:p-10">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#102C24] text-white">
                <Zap className="h-4 w-4 text-[#19B89A]" />
              </div>
              <span className="text-sm font-semibold text-[#777873]">
                Create household
              </span>
            </div>

            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-[#151515]">
              {t.registerTitle}
            </h1>
            <p className="mt-2 text-sm text-[#777873]">
              {t.registerSubtitle}
            </p>

            {error && (
              <div className="mt-5 rounded-2xl border border-[#D94C45]/30 bg-[#D94C45]/10 px-4 py-3 text-xs font-medium text-[#D94C45]">
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="mt-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#777873]">
                  Your Name / Residence Nickname
                </label>
                <div className="relative mt-2">
                  <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777873]" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Priyantha Family"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-2xl border border-[#E5E4DE] bg-[#F6F6F3] py-3 pl-11 pr-4 text-sm text-[#151515] outline-none transition-colors focus:border-[#102C24] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#777873]">
                  Email Address
                </label>
                <div className="relative mt-2">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777873]" />
                  <input
                    type="email"
                    required
                    placeholder="priyantha@example.lk"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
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
                    autoComplete="new-password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-2xl border border-[#E5E4DE] bg-[#F6F6F3] py-3 pl-11 pr-4 text-sm text-[#151515] outline-none transition-colors focus:border-[#102C24] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#777873]">
                    District
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-[#E5E4DE] bg-[#F6F6F3] px-3.5 py-3 text-xs font-medium text-[#151515] outline-none transition-colors focus:border-[#102C24] focus:bg-white"
                  >
                <option value="Ampara">Ampara</option>
                <option value="Anuradhapura">Anuradhapura</option>
                <option value="Badulla">Badulla</option>
                <option value="Batticaloa">Batticaloa</option>
                <option value="Colombo">Colombo</option>
                <option value="Galle">Galle</option>
                <option value="Gampaha">Gampaha</option>
                <option value="Hambantota">Hambantota</option>
                <option value="Jaffna">Jaffna</option>
                <option value="Kalutara">Kalutara</option>
                <option value="Kandy">Kandy</option>
                <option value="Kegalle">Kegalle</option>
                <option value="Kilinochchi">Kilinochchi</option>
                <option value="Kurunegala">Kurunegala</option>
                <option value="Mannar">Mannar</option>
                <option value="Matale">Matale</option>
                <option value="Matara">Matara</option>
                <option value="Monaragala">Monaragala</option>
                <option value="Mullaitivu">Mullaitivu</option>
                <option value="Nuwara Eliya">Nuwara Eliya</option>
                <option value="Polonnaruwa">Polonnaruwa</option>
                <option value="Puttalam">Puttalam</option>
                <option value="Ratnapura">Ratnapura</option>
                <option value="Trincomalee">Trincomalee</option>
                <option value="Vavuniya">Vavuniya</option>
              </select>
            </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#777873]">
                    Provider
                  </label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-[#E5E4DE] bg-[#F6F6F3] px-3.5 py-3 text-xs font-medium text-[#151515] outline-none transition-colors focus:border-[#102C24] focus:bg-white"
                  >
                    <option value="CEB">CEB (Ceylon Electricity Board)</option>
                    <option value="LECO">LECO (Lanka Electricity Co.)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="tq-btn-primary mt-2 flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-50"
              >
                {loading ? (
                  <span>Creating Household Account...</span>
                ) : (
                  <>
                    <span>Complete Registration</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 border-t border-[#E5E4DE] pt-6 text-center text-xs text-[#777873]">
              Already registered?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#102C24] hover:underline"
              >
                Sign In Here
              </Link>
            </div>
          </div>
        </FadeInUp>
      </main>
    </div>
  );
}
