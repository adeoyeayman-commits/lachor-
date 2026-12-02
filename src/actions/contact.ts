"use server";

import { headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/env";
import { notifyNewMessage } from "@/lib/notify";
import { createPublicClient } from "@/lib/supabase/public";
import { contactSchema, fieldErrors } from "@/lib/validation";

export type ContactState = {
  status: "idle" | "sent" | "error";
  message?: string;
  fields?: Record<string, string>;
};

const attempts = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (attempts.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  attempts.set(ip, recent);
  if (attempts.size > 5000) attempts.clear();
  return recent.length > 5;
}

export async function sendContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Champ piège invisible : rempli uniquement par les robots
  if (String(formData.get("website") ?? "") !== "") return { status: "sent" };

  const parsed = contactSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    message: formData.get("message") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: "Certains champs sont à corriger.", fields: fieldErrors(parsed.error) };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) return { status: "error", message: "Trop d’envois. Réessayez dans quelques minutes." };

  const secret = process.env.ORDER_SERVER_SECRET;
  if (!isSupabaseConfigured || !secret) {
    return { status: "error", message: "Le formulaire n’est pas encore relié à la base de données." };
  }

  const { error } = await createPublicClient().rpc("submit_contact_secure", {
    p_secret: secret,
    p_name: parsed.data.name,
    p_phone: parsed.data.phone,
    p_email: parsed.data.email,
    p_message: parsed.data.message,
  });
  if (error) {
    console.error("[contact]", error.message);
    if (error.message.includes("TOO_MANY")) {
      return { status: "error", message: "Vous avez déjà envoyé plusieurs messages. Nous vous répondons rapidement." };
    }
    return {
      status: "error",
      message: "Le formulaire est momentanément indisponible. Contactez-nous directement par WhatsApp ou par téléphone (coordonnées à côté).",
    };
  }
  await notifyNewMessage(parsed.data.name, parsed.data.message).catch(() => {});
  return { status: "sent" };
}
