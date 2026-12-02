import { signOut } from "@/actions/admin";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <div className="md:flex">
      <AdminNav email={user.email ?? ""} />
      <main className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-10">
        {children}
        <form action={signOut} className="mt-16 md:hidden">
          <button type="submit" className="text-sm text-muted underline underline-offset-4">
            Se déconnecter ({user.email})
          </button>
        </form>
      </main>
    </div>
  );
}
