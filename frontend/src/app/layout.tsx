import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import OfflineStatusBanner from "@/components/OfflineStatusBanner";
import { PageTransition } from "@/components/MotionPrimitives";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TariffQ | A Useful Predictor for Tiered Bills",
  description:
    "Predict end-of-month electricity and domestic water bills in Sri Lanka, avoid costly tariff slab jumps, and optimize household utility expenses.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "TariffQ",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#102C24",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-[#F6F6F3] text-[#151515] selection:bg-[#102C24] selection:text-white">
        <OfflineStatusBanner />
        <PageTransition>{children}</PageTransition>
      </body>
    </html>
  );
}
