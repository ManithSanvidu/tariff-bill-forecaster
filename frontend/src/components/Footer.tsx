import React from "react";
import Link from "next/link";
import { Zap } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-[#E5E4DE] bg-[#F6F6F3] py-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#102C24] text-white">
                <Zap className="h-4 w-4 text-[#19B89A]" />
              </div>
              <span className="text-lg font-bold tracking-tight text-[#151515]">
                TariffQ
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#777873]">
              A useful predictor for tiered bills. Built for Sri Lankan
              households across CEB, LECO, and NWSDB tariff structures.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#151515]">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#777873]">
              <li>
                <Link href="/dashboard" className="hover:text-[#151515]">
                  Live Dashboard
                </Link>
              </li>
              <li>
                <Link href="/anti-slab" className="hover:text-[#151515]">
                  Anti-Slab Alerts
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-[#151515]">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#151515]">
              Account
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#777873]">
              <li>
                <Link href="/login" className="hover:text-[#151515]">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#151515]">
                  Create Household
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#E5E4DE] pt-8 text-xs text-[#777873] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} TariffQ. Built for Sri Lankan households.</p>
          <p>CEB · LECO · NWSDB Tiered Billing Intelligence</p>
        </div>
      </div>
    </footer>
  );
}
