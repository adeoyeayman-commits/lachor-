import type { Metadata } from "next";
import { ContactForm } from "@/components/shop/ContactForm";
import { PageHeading } from "@/components/shop/PageHeading";
import { getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Contact",
  description: "Une question sur une pièce, une taille ou une commande ? Écrivez à LACHOR.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await getSettings();
  const channels = [
    settings.contact_whatsapp && { label: "WhatsApp", value: settings.contact_whatsapp, href: whatsappLink(settings.contact_whatsapp), external: true },
    settings.contact_phone && { label: "Téléphone", value: settings.contact_phone, href: `tel:${settings.contact_phone.replace(/\s/g, "")}` },
    settings.contact_email && { label: "E-mail", value: settings.contact_email, href: `mailto:${settings.contact_email}` },
    settings.contact_address && { label: "Adresse", value: settings.contact_address },
    settings.instagram_url && { label: "Instagram", value: "Nous suivre", href: settings.instagram_url, external: true },
    settings.tiktok_url && { label: "TikTok", value: "Nous suivre", href: settings.tiktok_url, external: true },
  ].filter(Boolean) as { label: string; value: string; href?: string; external?: boolean }[];

  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-24 md:px-10 md:pb-32">
      <PageHeading
        title="Contact"
        intro="Une question sur une pièce, une taille ou votre commande ? Écrivez-nous, nous vous répondons rapidement."
      />

      <div className="grid gap-16 md:grid-cols-5 md:gap-20">
        <div className="md:col-span-3">
          <ContactForm />
        </div>

        <aside className="md:col-span-2" aria-label="Nous joindre directement">
          <h2 className="title-sm text-forest">Nous joindre</h2>
          {channels.length > 0 ? (
            <dl className="mt-6 space-y-5">
              {channels.map((c) => (
                <div key={c.label}>
                  <dt className="label text-faint">{c.label}</dt>
                  <dd className="mt-1 text-sm">
                    {c.href ? (
                      <a
                        href={c.href}
                        {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="underline-offset-4 hover:underline"
                      >
                        {c.value}
                      </a>
                    ) : (
                      c.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-6 text-sm text-muted">Utilisez le formulaire : nous vous recontactons au numéro ou à l’e-mail indiqué.</p>
          )}
          <div className="mt-10 border-t border-line pt-8">
            <p className="label text-faint">Livraison et paiement</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{settings.delivery_info}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
