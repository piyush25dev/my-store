// app/api/products/[slug]/route.js
import { createStatelessClient } from "@/lib/server/auth";
import { NextResponse } from "next/server";

/**
 * GET /api/products/[slug]
 * Public product detail (published products only).
 */
export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    if (!slug) {
      return NextResponse.json({ error: "Slug parameter is required" }, { status: 400 });
    }

    const supabase = createStatelessClient();

    // NOTE: creator email is intentionally NOT selected – this endpoint is public.
    const { data: product, error: productError } = await supabase
      .from("products")
      .select(
        `
        *,
        creator:profiles!creator_id(id, business_name, display_name, avatar_url)
      `,
      )
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (productError) throw productError;
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const byOrder = (table) =>
      supabase
        .from(table)
        .select("*")
        .eq("product_id", product.id)
        .order("display_order", { ascending: true });

    const [variants, images, faqs, highlights, details, reviews] = await Promise.all([
      byOrder("product_variants"),
      byOrder("product_images"),
      byOrder("product_faqs"),
      byOrder("product_highlights"),
      byOrder("product_details"),
      supabase
        .from("product_reviews")
        .select("*")
        .eq("product_id", product.id)
        .eq("review_status", "approved"),
    ]);

    for (const [name, res] of Object.entries({ variants, images, faqs, highlights, details, reviews })) {
      if (res.error) console.warn(`[products/${slug}] ${name}:`, res.error.message);
    }

    const approved = reviews.data || [];
    const avgRating = approved.length
      ? approved.reduce((sum, r) => sum + r.rating, 0) / approved.length
      : 0;

    return NextResponse.json({
      product: {
        ...product,
        business_name: product.creator?.business_name || null,
        price: product.price ?? null,
        original_price: product.original_price ?? null,
        product_variants: (variants.data || []).map((v) => ({
          ...v,
          price_modifier: v.price_modifier || 0,
        })),
        product_images: images.data || [],
        product_faqs: faqs.data || [],
        product_highlights: highlights.data || [],
        product_details: details.data || [],
        product_reviews: approved,
        average_rating: parseFloat(avgRating.toFixed(1)),
      },
    });
  } catch (error) {
    console.error("GET /api/products/[slug] error:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}
