import { AddedToast } from "@/components/cart/AddedToast";
import { CustomCursor } from "@/components/shop/CustomCursor";
import { Immersion } from "@/components/shop/Immersion";
import { IntroCurtain } from "@/components/shop/IntroCurtain";
import { CartProvider } from "@/components/cart/CartProvider";
import { Footer } from "@/components/shop/Footer";
import { Header } from "@/components/shop/Header";
import { getSettings } from "@/lib/data";
import { formatDropDate } from "@/lib/format";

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
        <p className="label whitespace-nowrap bg-forest px-4 py-2.5 text-center text-[0.6rem] tracking-[0.2em] text-white/90 sm:text-[0.68rem] sm:tracking-[0.24em]">
          Paiement à la livraison
          <span aria-hidden="true" className="mx-3 inline-block h-1.5 w-1.5 rounded-full bg-white align-middle" />
          {settings.drop_label}
          <span className="hidden sm:inline"> — {formatDropDate(settings.launch_date)}</span>
        </p>
        <Header />
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <Footer settings={settings} />
      </div>
      <AddedToast />
      <Immersion />
      <IntroCurtain />
      <CustomCursor />
    </CartProvider>
  );
}
