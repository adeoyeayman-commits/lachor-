"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/actions/admin";
import { Lockup } from "@/components/brand/Lockup";
import { cn } from "@/lib/format";

const LINKS = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/commandes", label: "Commandes" },
  { href: "/admin/produits", label: "Produits" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/parametres", label: "Paramètres" },
];

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <aside className="border-b border-line md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-5 py-4 md:block md:py-8">
        <Link href="/admin" aria-label="Tableau de bord">
          <Lockup size="sm" />
        </Link>
        <Link href="/" className="text-xs text-muted underline underline-offset-4 md:mt-3 md:inline-block">
          Voir la boutique
        </Link>
      </div>
      <nav aria-label="Administration" className="overflow-x-auto px-3 pb-3 md:flex-1 md:px-3">
        <ul className="flex gap-1 md:flex-col">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active(l.href) ? "page" : undefined}
                className={cn(
                  "block whitespace-nowrap px-3 py-2.5 text-sm transition-colors",
                  active(l.href) ? "bg-fg text-bg" : "text-muted hover:bg-surface hover:text-fg",
                )}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="hidden border-t border-line px-5 py-5 md:block">
        <p className="truncate text-xs text-faint">{email}</p>
        <form action={signOut}>
          <button type="submit" className="mt-2 text-sm text-muted underline underline-offset-4 hover:text-fg">
            Se déconnecter
          </button>
        </form>
      </div>
    </aside>
  );
}
