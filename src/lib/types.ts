export type ProductColor = {
  name: string;
  hex: string;
  /** Photo affichée quand cette couleur est sélectionnée (optionnel) */
  image?: string;
};

export type ProductVariant = {
  color: string;
  size: string;
  stock: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  colors: ProductColor[];
  sizes: string[];
  is_active: boolean;
  sort_order: number;
  variants: ProductVariant[];
};

export type Settings = {
  brand_name: string;
  slogan: string;
  drop_label: string;
  launch_date: string;
  orders_open: boolean;
  delivery_fee: number;
  delivery_info: string;
  brand_story: string;
  /** Texte « Notre histoire » de la page d'accueil */
  history_text: string;
  hero_image_url: string;
  contact_phone: string;
  contact_whatsapp: string;
  contact_email: string;
  contact_address: string;
  instagram_url: string;
  tiktok_url: string;
};

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

export type OrderItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  product_slug: string | null;
  image: string | null;
  color: string;
  size: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  city: string;
  district: string;
  address: string;
  notes: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
};

export type OrderWithItems = Order & { order_items: OrderItem[] };

export type OrderHistoryEntry = {
  id: number;
  status: OrderStatus;
  note: string | null;
  created_at: string;
};

export type CartItem = {
  /** productId|couleur|taille */
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  color: string;
  size: string;
  quantity: number;
  /** Prix indicatif : le prix réel est toujours recalculé par le serveur */
  unitPrice: number;
};
