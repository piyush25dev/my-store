import { isAvailable, discountPercent } from "@/lib/pricing";

export const TYPE_META = {
  digital: { label: "Digital", noun: "digital product" },
  physical: { label: "Physical", noun: "physical product" },
  service: { label: "Service", noun: "service" },
};

export const typeLabel = (type) => TYPE_META[type]?.label || "Product";

/** Primary image first, then by display order. */
export function sortImages(images = []) {
  return [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return (a.display_order ?? 0) - (b.display_order ?? 0);
  });
}

/**
 * Turn an /api/products row into the flat shape the storefront UI uses.
 * Prices stay in paise (format with `formatPrice`).
 */
export function normalizeProduct(p) {
  const images = sortImages(p.product_images || []);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    tagline: p.short_description || p.description?.slice(0, 110) || "",
    description: p.description || "",
    type: p.type,
    typeLabel: typeLabel(p.type),
    price: p.price,
    originalPrice: p.original_price && p.original_price > p.price ? p.original_price : null,
    discount: discountPercent(p.price, p.original_price),
    image: images[0]?.image_url || null,
    imageAlt: images[0]?.alt_text || p.name,
    inStock: isAvailable(p),
    stock: p.type === "physical" ? Number(p.stock_quantity) || 0 : null,
    featured: Boolean(p.featured),
    creatorName: p.creator?.business_name || p.creator?.display_name || p.business_name || null,
    createdAt: p.created_at || null,
  };
}

export const productHref = (product) => `/product/${product.slug || product.id}`;
