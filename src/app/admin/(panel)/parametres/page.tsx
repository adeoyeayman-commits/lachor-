import type { Metadata } from "next";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/admin";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import type { Settings } from "@/lib/types";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
  const settings = { ...DEFAULT_SETTINGS, ...(data ?? {}) } as Settings;
  return (
    <>
      <AdminHeading title="Paramètres" />
      <SettingsForm settings={settings} />
    </>
  );
}
