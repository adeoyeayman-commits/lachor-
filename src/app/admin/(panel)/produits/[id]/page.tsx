import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/admin";
import { toProduct } from "@/lib/data";

export const metadata: Metadata = { title: "Modifier le produit" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> };

export default async function EditProductPage({ params, searchParams }: Props) {
  const [{ id }, { cree }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("products")
    .select("id, slug, name, description, price, images, colors, sizes, is_active, sort_order, product_variants(color, size, stock)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const product = toProduct(data as any);

  return (
    <>
      <Link href="/admin/produits" className="text-sm text-fog underline underline-offset-4 hover:text-paper">
        Tous les produits
      </Link>
      <div className="mt-4">
        <AdminHeading title={product.name}>
          {product.is_active && (
            <Link href={`/produit/${product.slug}`} target="_blank" className="text-sm text-fog underline underline-offset-4 hover:text-paper">
              Voir sur la boutique
            </Link>
          )}
        </AdminHeading>
      </div>
      {cree && <p role="status" className="mb-6 border border-emerald-400/40 p-3 text-sm text-emerald-300">Produit créé.</p>}
      <ProductForm key={product.id} product={product} />
    </>
  );
}
