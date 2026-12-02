import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import { INTRO_SCRIPT } from "@/lib/intro";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "LACHOR — Consistency over excuses",
    template: "%s — LACHOR",
  },
  description:
    "LACHOR Bénin, streetwear premium. La discipline avant les excuses. DROP 01 le 11.12.2026. Paiement à la livraison.",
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
  themeColor: "#ffffff",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={montserrat.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-bg text-fg">{children}</body>
    </html>
  );
}
