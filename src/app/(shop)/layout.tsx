import { AddedToast } from "@/components/cart/AddedToast";
import { CartProvider } from "@/components/cart/CartProvider";
import { Footer } from "@/components/shop/Footer";
import { Header } from "@/components/shop/Header";
import { getSettings } from "@/lib/data";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <CartProvider>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-fg focus:px-4 focus:py-2 focus:text-bg"
      >
        Aller au contenu
      </a>
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <Footer settings={settings} />
      </div>
      <AddedToast />
    </CartProvider>
  );
}
