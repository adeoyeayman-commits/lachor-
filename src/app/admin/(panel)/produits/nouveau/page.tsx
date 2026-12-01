import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Nouveau produit" };

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/produits" className="text-sm text-fog underline underline-offset-4 hover:text-paper">
        Tous les produits
      </Link>
      <div className="mt-4">
        <AdminHeading title="Nouveau produit" />
      </div>
      <ProductForm />
    </>
  );
}
