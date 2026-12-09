import type { Metadata, Viewport } from "next";
import "./globals.css";
import OfflineStatusBanner from "@/components/OfflineStatusBanner";

export const metadata: Metadata = {
  title: "TariffIQ | Smart Utility Tariff & Bill Forecaster",
  description:
    "Predict end-of-month electricity and water bills in Sri Lanka, avoid costly tariff slab jumps, and optimize household energy costs.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "TariffIQ",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F2922",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#F6F5F0] text-[#141A17] selection:bg-[#0F2922] selection:text-white">
        <OfflineStatusBanner />
        {children}
      </body>
    </html>
  );
}
