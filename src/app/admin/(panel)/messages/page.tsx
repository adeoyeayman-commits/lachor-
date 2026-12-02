import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { MessageHandledButton } from "@/components/admin/MessageHandledButton";
import { requireAdmin } from "@/lib/admin";
import { cn, formatDateTime, whatsappLink } from "@/lib/format";

export const metadata: Metadata = { title: "Messages" };

type Message = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  message: string;
  handled: boolean;
  created_at: string;
};

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ filtre?: string }> }) {
  const { supabase } = await requireAdmin();
  const { filtre } = await searchParams;
  const showAll = filtre === "tous";

  let query = supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  if (!showAll) query = query.eq("handled", false);
  const { data, error } = await query;
  const messages = (data ?? []) as Message[];

  return (
    <>
      <AdminHeading title="Messages">
        <nav className="flex gap-1" aria-label="Filtrer les messages">
          {[
            { label: "À traiter", href: "/admin/messages", active: !showAll },
            { label: "Tous", href: "/admin/messages?filtre=tous", active: showAll },
          ].map((f) => (
            <Link
              key={f.label}
              href={f.href}
              aria-current={f.active ? "page" : undefined}
              className={cn("border px-3 py-2 text-sm", f.active ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg")}
            >
              {f.label}
            </Link>
          ))}
        </nav>
      </AdminHeading>

      {error && (
        <p className="mb-6 border border-line p-4 text-sm text-muted">
          La rubrique Messages sera active après la mise à jour de la base de données (table contact_messages).
        </p>
      )}

      {messages.length === 0 ? (
        <p className="border border-line p-8 text-center text-muted">
          {showAll ? "Aucun message pour le moment." : "Aucun message à traiter."}
        </p>
      ) : (
        <ul className="space-y-4">
          {messages.map((m) => (
            <li key={m.id} className={cn("border p-5", m.handled ? "border-line opacity-70" : "border-fg/30")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{m.name}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
                    {m.phone && (
                      <>
                        <a href={`tel:${m.phone}`} className="underline underline-offset-4">
                          {m.phone}
                        </a>
                        <a href={whatsappLink(m.phone)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                          WhatsApp
                        </a>
                      </>
                    )}
                    {m.email && (
                      <a href={`mailto:${m.email}`} className="underline underline-offset-4">
                        {m.email}
                      </a>
                    )}
                  </p>
                </div>
                <p className="text-xs text-faint">{formatDateTime(m.created_at)}</p>
              </div>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{m.message}</p>
              <div className="mt-4">
                <MessageHandledButton id={m.id} handled={m.handled} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
