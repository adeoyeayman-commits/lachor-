import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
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

  const hasContact =
    settings.contact_phone || settings.contact_whatsapp || settings.contact_email || settings.contact_address;

  return (
    <footer className="border-t border-line bg-ink">
      <div className="mx-auto grid max-w-[1600px] gap-12 px-5 py-16 md:grid-cols-12 md:px-10 md:py-20">
        <div className="md:col-span-5">
          <Logo className="w-40" />
          <p className="mt-5 max-w-xs text-sm text-fog">{settings.slogan}.</p>
          {socials.length > 0 && (
            <ul className="mt-8 flex gap-2">
              {socials.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${settings.brand_name} sur ${label}`}
                    className="flex h-11 w-11 items-center justify-center border border-line transition-colors hover:border-paper"
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Pied de page" className="md:col-span-3">
          <h2 className="text-sm text-smoke">Navigation</h2>
          <ul className="mt-4 space-y-3">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm uppercase tracking-[0.14em] text-paper hover:text-fog">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/panier" className="text-sm uppercase tracking-[0.14em] text-paper hover:text-fog">
                Panier
              </Link>
            </li>
          </ul>
        </nav>

        {hasContact && (
          <div className="md:col-span-4">
            <h2 className="text-sm text-smoke">Contact</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {settings.contact_phone && (
                <li>
                  <a href={`tel:${settings.contact_phone.replace(/\s/g, "")}`} className="hover:text-fog">
                    {settings.contact_phone}
                  </a>
                </li>
              )}
              {settings.contact_whatsapp && (
                <li>
                  <a
                    href={whatsappLink(settings.contact_whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-fog"
                  >
                    WhatsApp {settings.contact_whatsapp}
                  </a>
                </li>
              )}
              {settings.contact_email && (
                <li>
                  <a href={`mailto:${settings.contact_email}`} className="hover:text-fog">
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings.contact_address && <li className="text-fog">{settings.contact_address}</li>}
            </ul>
          </div>
        )}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-5 py-6 text-xs text-smoke md:flex-row md:justify-between md:px-10">
          <p>© {year} {settings.brand_name}. Tous droits réservés.</p>
          <p>Paiement à la livraison</p>
        </div>
      </div>
    </footer>
  );
}
