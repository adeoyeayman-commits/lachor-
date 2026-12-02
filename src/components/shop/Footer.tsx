import Link from "next/link";
import { Emblem } from "@/components/brand/Emblem";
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
    <footer className="relative mt-auto overflow-hidden bg-night text-white">
      {/* Grand emblème en filigrane */}
      <Emblem className="pointer-events-none absolute -right-24 top-1/2 h-[140%] w-auto -translate-y-1/2 text-white/[0.035] md:-right-10" />
      <div className="relative mx-auto grid max-w-[1400px] gap-12 px-5 py-16 text-center sm:grid-cols-3 sm:text-left md:px-10 md:py-20">
        <nav aria-label="La maison">
          <h2 className="title-sm text-forest-bright">La maison</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-white/60 transition-colors hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Mon espace">
          <h2 className="title-sm text-forest-bright">Mon espace</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li>
              <Link href="/panier" className="text-white/60 transition-colors hover:text-white">
                Panier
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-white/60 transition-colors hover:text-white">
                Suivre ma commande
              </Link>
            </li>
            <li className="text-white/60">Paiement à la livraison</li>
          </ul>
        </nav>

        <div>
          <h2 className="title-sm text-forest-bright">Lachor Bénin</h2>
          <p className="mt-5 text-sm text-white/60">{settings.slogan.charAt(0) + settings.slogan.slice(1).toLowerCase()}.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {settings.contact_phone && (
              <li>
                <a href={`tel:${settings.contact_phone.replace(/\s/g, "")}`} className="text-white/60 hover:text-white">
                  {settings.contact_phone}
                </a>
              </li>
            )}
            {settings.contact_whatsapp && (
              <li>
                <a href={whatsappLink(settings.contact_whatsapp)} target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white">
                  WhatsApp {settings.contact_whatsapp}
                </a>
              </li>
            )}
            {settings.contact_email && (
              <li>
                <a href={`mailto:${settings.contact_email}`} className="text-white/60 hover:text-white">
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
                    className="flex h-10 w-10 items-center justify-center border border-white/20 transition-colors hover:border-forest-bright hover:bg-forest"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {/* Mot de fin : les lettres montent quand on arrive en bas */}
      <div className="relative overflow-hidden px-5 pb-6 text-center md:px-10">
        <p className="footer-word select-none overflow-hidden whitespace-nowrap pt-2 font-light uppercase leading-[1.05] tracking-[0.18em] text-forest-bright/90 [font-size:clamp(3rem,15vw,13rem)] [margin-right:-0.18em]">
          <span className="sr-only">{settings.brand_name}</span>
          {Array.from(settings.brand_name.toUpperCase()).map((ch, i) => (
            <span key={i} aria-hidden="true" style={{ ["--i" as string]: i }}>
              {ch}
            </span>
          ))}
        </p>
        <p className="mt-4 text-xs uppercase tracking-[0.4em] text-white/50">Les légendes ne meurent jamais</p>
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center gap-4 px-5 py-8 md:flex-row md:justify-between md:px-10">
          <Lockup size="sm" className="[&_svg]:text-forest-bright [&>span:last-child]:text-white/50" />
          <p className="text-xs text-white/45">© {year} {settings.brand_name}. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  );
}
