"use client";

import { useState, useEffect } from "react";
import { BackgroundDecorations } from "./BackgroundDecorations";
import { StoreHeader } from "./StoreHeader";
import { FeaturedProduct } from "./FeaturedProduct";
import { ProductCollection } from "./ProductCollection";
import { FooterCTA } from "./FooterCTA";
import { useWishlist } from "@/lib/hooks/useWishlist";
import { supabase } from "@/lib/supabase";

export default function StorePremium() {
  const [featured, setFeatured] = useState(null);
  const [collection, setCollection] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userRole, setUserRole] = useState(undefined);
  const wishlistState = useWishlist();

  useEffect(() => {
    let active = true;
    const loadRole = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (!user) {
          if (active) setUserRole(null);
          return;
        }
        const { data: profile } = await supabase
          .from("profiles")
          .select("user_role")
          .eq("id", user.id)
          .maybeSingle();
        if (active) setUserRole(profile?.user_role || user.user_metadata?.user_role || null);
      } catch (err) {
        console.warn("Unable to load storefront role:", err);
      }
    };
    loadRole();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        
        // Load featured and collection products concurrently to reduce wait time.
        const [featuredRes, collectionRes] = await Promise.all([
          fetch('/api/products?featured=true'),
          fetch('/api/products?featured=false&limit=20'),
        ]);
        if (!featuredRes.ok) throw new Error('Failed to fetch featured product');
        if (!collectionRes.ok) throw new Error('Failed to fetch collection');
        const [featuredData, collectionData] = await Promise.all([
          featuredRes.json(),
          collectionRes.json(),
        ]);

        const featuredProduct = featuredData.products?.[0]
          ? transformProduct(featuredData.products[0])
          : null;
        setFeatured(featuredProduct);

        // Transform collection data
        const transformedCollection = (collectionData.products || [])
          .map(transformProduct);
        setCollection(transformedCollection);
        
      } catch (err) {
        console.error('Error fetching products:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Transform API product format to match the expected component format
  const transformProduct = (apiProduct) => {
    return {
      id: apiProduct.id,
      name: apiProduct.name,
      tagline: apiProduct.short_description || apiProduct.description?.substring(0, 100),
      // Product prices are stored in paise (smallest INR unit) in Supabase.
      // Convert to rupees once at the storefront boundary.
      price: Number(apiProduct.price || 0) / 100,
      originalPrice: apiProduct.original_price != null
        ? Number(apiProduct.original_price) / 100
        : null,
      image: apiProduct.product_images?.find((image) => image.is_primary)?.image_url
        || apiProduct.product_images?.[0]?.image_url
        || apiProduct.image_url
        || '/placeholder-product.svg',
      type: apiProduct.category?.name || apiProduct.type || 'Product',
      in_stock: typeof apiProduct.in_stock === 'boolean'
        ? apiProduct.in_stock
        : (apiProduct.type !== 'physical' || Number(apiProduct.stock_quantity || 0) > 0),
      featured: apiProduct.featured || false,
      slug: apiProduct.slug,
      description: apiProduct.description,
    };
  };

  const getProductLink = (productId) => {
    const product = collection.find(p => p.id === productId) || featured;
    return `/product/${product?.slug || productId}`;
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-gray-900" />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
            <div className="rounded-full bg-red-100 p-4 mb-4">
              <svg className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load products</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <BackgroundDecorations />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <StoreHeader /> 

        {/* <HeroSection/> */}
        
        <FeaturedProduct
          product={featured}
          getProductLink={getProductLink}
          userRole={userRole}
          wishlistState={wishlistState}
        />
        
        <ProductCollection 
          products={collection} 
          getProductLink={getProductLink}
          userRole={userRole}
          wishlistState={wishlistState}
        />
        
        <FooterCTA />
      </div>
    </main>
  );
}