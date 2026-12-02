import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { DeleteProductButton } from "@/components/admin/DeleteProductButton";
import { ProductImage } from "@/components/shop/ProductImage";
import { requireAdmin } from "@/lib/admin";
import { toProduct } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { galleryImages, totalStock } from "@/lib/product-utils";

export const metadata: Metadata = { title: "Produits" };

export default async function ProductsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("products")
    .select("id, slug, name, description, price, images, colors, sizes, is_active, sort_order, product_variants(color, size, stock)")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const products = ((data ?? []) as any[]).map(toProduct);

  return (
    <>
      <AdminHeading title="Produits">
        <Link href="/admin/produits/nouveau" className="btn btn-primary min-h-11">
          Ajouter un produit
        </Link>
      </AdminHeading>

      {error && <p className="text-danger">Impossible de charger les produits.</p>}

      {products.length === 0 ? (
        <div className="border border-line p-10 text-center">
          <p className="text-muted">Aucun produit. Ajoutez votre premier T-shirt.</p>
          <Link href="/admin/produits/nouveau" className="btn btn-primary mt-6">
            Ajouter un produit
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {products.map((p) => {
            const stock = totalStock(p);
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-4 py-4">
                <div className="relative aspect-square w-14 shrink-0 overflow-hidden bg-surface">
                  <ProductImage src={galleryImages(p)[0]} alt="" sizes="56px" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/produits/${p.id}`} className="font-medium hover:underline">
                    {p.name}
                  </Link>
                  <p className="mt-0.5 text-sm text-muted">
                    {formatPrice(p.price)}, {p.colors.length} couleur{p.colors.length > 1 ? "s" : ""}, {p.sizes.join(" ")}
                  </p>
                </div>
                <div className="text-sm">
                  <span className={stock === 0 ? "text-danger" : "text-muted"}>Stock : {stock}</span>
                  {!p.is_active && <span className="ml-3 border border-line px-2 py-0.5 text-xs text-faint">Masqué</span>}
                </div>
                <div className="flex gap-2">
                  <Link href={`/admin/produits/${p.id}`} className="btn btn-ghost min-h-10 px-4 text-[0.7rem]">
                    Modifier
                  </Link>
                  <DeleteProductButton id={p.id} name={p.name} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
