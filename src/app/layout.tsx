import type { Metadata, Viewport } from "next";
import { Archivo, Archivo_Black } from "next/font/google";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  axes: ["wdth"],
  display: "swap",
});

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "LACHOR — Consistency over excuses",
    template: "%s — LACHOR",
  },
  description:
    "LACHOR, streetwear premium né au Bénin. La discipline avant les excuses. DROP 01 le 11.12.2026. Paiement à la livraison.",
  applicationName: "LACHOR",
  openGraph: {
    type: "website",
    siteName: "LACHOR",
    locale: "fr_FR",
    title: "LACHOR — Consistency over excuses",
    description: "Streetwear premium. DROP 01 le 11.12.2026. Paiement à la livraison.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "LACHOR — Consistency over excuses" }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${archivo.variable} ${archivoBlack.variable}`}>
      <body className="min-h-dvh bg-ink text-paper">{children}</body>
    </html>
  );
}
