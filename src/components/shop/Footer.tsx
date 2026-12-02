import Link from "next/link";
import { Lockup } from "@/components/brand/Lockup";
import { InstagramIcon, TikTokIcon } from "@/components/ui/Icons";
import { whatsappLink } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { NAV_LINKS } from "./nav";

export function Footer({ settings }: { settings: Settings }) {
  const year = new Date().getFullYear();
  const socials = [
    settings.instagram_url && { href: settings.instagram_url, label: "Instagram", Icon: InstagramIcon },
    settings.tiktok_url && { href: settings.tiktok_url, label: "TikTok", Icon: TikTokIcon },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof InstagramIcon }[];

  return (
    <footer className="mt-auto border-t border-line bg-bg">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 text-center sm:grid-cols-3 sm:text-left md:px-10 md:py-20">
        <nav aria-label="La maison">
          <h2 className="title-sm">La maison</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-muted transition-colors hover:text-fg">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Mon espace">
          <h2 className="title-sm">Mon espace</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li>
              <Link href="/panier" className="text-muted transition-colors hover:text-fg">
                Panier
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-muted transition-colors hover:text-fg">
                Suivre ma commande
              </Link>
            </li>
            <li className="text-muted">Paiement à la livraison</li>
          </ul>
        </nav>

        <div>
          <h2 className="title-sm">Lachor Bénin</h2>
          <p className="mt-5 text-sm text-muted">{settings.slogan.charAt(0) + settings.slogan.slice(1).toLowerCase()}.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {settings.contact_phone && (
              <li>
                <a href={`tel:${settings.contact_phone.replace(/\s/g, "")}`} className="text-muted hover:text-fg">
                  {settings.contact_phone}
                </a>
              </li>
            )}
            {settings.contact_whatsapp && (
              <li>
                <a href={whatsappLink(settings.contact_whatsapp)} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-fg">
                  WhatsApp {settings.contact_whatsapp}
                </a>
              </li>
            )}
            {settings.contact_email && (
              <li>
                <a href={`mailto:${settings.contact_email}`} className="text-muted hover:text-fg">
                  {settings.contact_email}
                </a>
              </li>
            )}
          </ul>
          {socials.length > 0 && (
            <ul className="mt-6 flex justify-center gap-2 sm:justify-start">
              {socials.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${settings.brand_name} sur ${label}`}
                    className="flex h-10 w-10 items-center justify-center border border-line transition-colors hover:border-fg"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center gap-4 px-5 py-8 md:flex-row md:justify-between md:px-10">
          <Lockup size="sm" />
          <p className="text-xs text-faint">© {year} {settings.brand_name}. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  );
}
