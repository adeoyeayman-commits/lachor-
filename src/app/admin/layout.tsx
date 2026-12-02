import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s — Admin LACHOR" },
  robots: { index: false, follow: false },
  // Installable sur l'écran d'accueil (nécessaire pour les notifications sur iPhone)
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "LACHOR Admin", statusBarStyle: "black" },
  icons: { apple: "/icons/admin-192.png" },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-bg">{children}</div>;
}
