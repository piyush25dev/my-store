// components/direction-3-premium/Dashboard-Premium/Customer_Dashboard/CustomerWishlistPage.jsx
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Check, ChevronDown, Filter, Heart, Loader2, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/lib/hooks/useCart';
import { useWishlist } from '@/lib/hooks/useWishlist';
import { ProductImage } from '@/components/direction-3-premium/Shared/ProductImage';
import { discountPercent, formatPrice, isAvailable } from '@/lib/pricing';
import { sortImages, typeLabel } from '@/lib/product-utils';

// Variants (options) of a product, default first.
async function getVariants(productId) {
  const { data, error } = await supabase
    .from('product_variants')
    .select('id, label, price_modifier, stock_quantity')
    .eq('product_id', productId)
    .order('display_order', { ascending: true });
  if (error) throw new Error(`Could not load product options: ${error.message}`);
  return data || [];
}

export default function CustomerWishlistPage() {
  const { wishlist, loading, error, remove, reload } = useWishlist();
  const { add } = useCart();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null); // item being added ('all' for bulk)
  const [addedIds, setAddedIds] = useState(() => new Set());
  const [notice, setNotice] = useState(null); // { tone: 'ok' | 'error', text, link? }

  // Real data only: no invented ratings, discounts or stock
  const items = useMemo(
    () =>
      wishlist
        .filter((w) => w.products)
        .map((w) => {
          const p = w.products;
          const price = Number(p.price) || 0;
          return {
            id: w.id,
            productId: w.product_id,
            product: p,
            slug: p.slug,
            name: p.name || 'Product',
            type: p.type,
            typeLabel: typeLabel(p.type),
            description: p.short_description || '',
            price,
            originalPrice: p.original_price > price ? p.original_price : null,
            discount: discountPercent(price, p.original_price),
            inStock: isAvailable(p),
            image: sortImages(p.product_images || [])[0]?.image_url || null,
            addedDate: new Date(w.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }),
          };
        }),
    [wishlist],
  );

  const types = useMemo(() => [...new Set(items.map((i) => i.type).filter(Boolean))], [items]);

  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch && (selectedType === 'all' || item.type === selectedType);
  });

  const totalSavings = items.reduce((sum, i) => sum + (i.originalPrice ? i.originalPrice - i.price : 0), 0);
  const availableCount = items.filter((i) => i.inStock).length;

  // Adds one item. Returns { status: 'added' | 'options' | 'soldout', price? }.
  // - no options            -> add it
  // - exactly one option    -> nothing to choose, add that one (same default as the product page)
  // - several options       -> the shopper must pick, so send them to the product page
  async function addOne(item) {
    if (!item.inStock) return { status: 'soldout' };
    const variants = await getVariants(item.productId);
    if (variants.length > 1) return { status: 'options' };

    const variant = variants[0] || null;
    if (variant && item.type === 'physical' && Number(variant.stock_quantity) <= 0) return { status: 'soldout' };

    await add({ ...item.product, product_variants: variants }, 1, variant?.id ?? null, variant?.label ?? null);
    return { status: 'added', price: item.price + (variant?.price_modifier || 0) };
  }

  async function handleAddToCart(item) {
    setBusyId(item.id);
    setNotice(null);
    try {
      const result = await addOne(item);
      if (result.status === 'soldout') {
        setNotice({ tone: 'error', text: `"${item.name}" is sold out.` });
      } else if (result.status === 'options') {
        setNotice({ tone: 'error', text: `"${item.name}" has options to choose from.`, link: { href: `/product/${item.slug}`, label: 'Choose options' } });
      } else if (result.status === 'added') {
        setAddedIds((prev) => new Set(prev).add(item.id));
        setNotice({ tone: 'ok', text: `"${item.name}" was added to your cart for ${formatPrice(result.price)}.`, link: { href: '/cart', label: 'View cart' } });
      }
    } catch (err) {
      console.error('[Wishlist] Add to cart failed:', err);
      setNotice({ tone: 'error', text: `Could not add "${item.name}" to your cart: ${err.message || 'unknown error'}` });
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddAll() {
    setBusyId('all');
    setNotice(null);
    let added = 0;
    const skipped = [];
    try {
      for (const item of filteredItems) {
        if (addedIds.has(item.id)) continue;
        try {
          const result = await addOne(item);
          if (result.status === 'added') {
            added += 1;
            setAddedIds((prev) => new Set(prev).add(item.id));
          } else skipped.push(item.name);
        } catch {
          skipped.push(item.name);
        }
      }
      const parts = [];
      if (added) parts.push(`${added} item${added === 1 ? '' : 's'} added to your cart.`);
      if (skipped.length) parts.push(`${skipped.length} skipped (sold out or needs an option): ${skipped.join(', ')}.`);
      setNotice({
        tone: added ? 'ok' : 'error',
        text: parts.join(' ') || 'Everything here is already in your cart.',
        link: added ? { href: '/cart', label: 'View cart' } : undefined,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(id) {
    setDeleting(id);
    try {
      await remove(id);
    } catch (err) {
      setNotice({ tone: 'error', text: err.message || 'Failed to remove item' });
    } finally {
      setDeleting(null);
    }
  }

  const Header = (
    <div>
      <h1 className="text-3xl font-bold text-stone-900">Your Wishlist</h1>
      <p className="text-stone-600 mt-1">Save and manage your favorite items</p>
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        {Header}
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-10 h-10 text-stone-400 animate-spin" aria-label="Loading your wishlist" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {Header}

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-800 font-medium">Error loading wishlist</p>
            <p className="text-red-700 text-sm mt-1">{error}</p>
            <button onClick={reload} className="mt-2 text-red-600 hover:text-red-700 text-sm font-medium underline">Retry</button>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-2 ${
            notice.tone === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <span>{notice.text}</span>
          {notice.link && <Link href={notice.link.href} className="font-semibold underline underline-offset-2">{notice.link.label}</Link>}
        </div>
      )}

      {items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-rose-50 to-rose-100 rounded-2xl p-6 border border-rose-200/50">
            <p className="text-rose-600 text-sm font-medium">Total Items</p>
            <p className="text-3xl font-bold text-rose-900 mt-2">{items.length}</p>
          </div>
          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl p-6 border border-emerald-200/50">
            <p className="text-emerald-600 text-sm font-medium">Total Savings</p>
            <p className="text-3xl font-bold text-emerald-900 mt-2">{formatPrice(totalSavings)}</p>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-2xl p-6 border border-amber-200/50">
            <p className="text-amber-600 text-sm font-medium">Available</p>
            <p className="text-3xl font-bold text-amber-900 mt-2">{availableCount}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200/60 p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="relative block">
            <span className="sr-only">Search wishlist</span>
            <Search className="absolute left-3 top-3 w-5 h-5 text-stone-400" />
            <input
              type="text"
              placeholder="Search wishlist..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-ring/30"
            />
          </label>

          <label className="relative block">
            <span className="sr-only">Filter by type</span>
            <Filter className="absolute left-3 top-3 w-5 h-5 text-stone-400" />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-ring/30 appearance-none cursor-pointer"
            >
              <option value="all">All types</option>
              {types.map((t) => (
                <option key={t} value={t}>{typeLabel(t)}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-3 w-5 h-5 text-stone-400 pointer-events-none" />
          </label>

          <button
            onClick={handleAddAll}
            disabled={busyId !== null || filteredItems.length === 0}
            className="flex items-center justify-center gap-2 bg-ink hover:bg-brand text-cream rounded-lg py-2.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busyId === 'all' ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShoppingCart className="w-5 h-5" />}
            {busyId === 'all' ? 'Adding…' : 'Add all to cart'}
          </button>
        </div>
      </div>

      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const added = addedIds.has(item.id);
            const busy = busyId === item.id;
            return (
              <div key={item.id} className="bg-white rounded-2xl border border-stone-200/60 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group">
                <Link href={`/product/${item.slug}`} className="relative block overflow-hidden h-48 w-full bg-stone-100" aria-label={item.name}>
                  <ProductImage src={item.image} alt={item.name} type={item.type} className="transition-transform duration-500 group-hover:scale-105" sizes="(max-width: 768px) 100vw, 33vw" />
                  {item.discount > 0 && (
                    <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">-{item.discount}%</span>
                  )}
                  {!item.inStock && (
                    <span className="absolute inset-0 grid place-items-center bg-ink/55 text-sm font-semibold text-white">Sold out</span>
                  )}
                </Link>

                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">{item.typeLabel}</span>
                    <span className="text-xs text-stone-500">Added {item.addedDate}</span>
                  </div>

                  <h3 className="font-bold text-stone-900 line-clamp-2">
                    <Link href={`/product/${item.slug}`} className="hover:text-brand">{item.name}</Link>
                  </h3>
                  {item.description && <p className="text-sm text-stone-600 line-clamp-2">{item.description}</p>}

                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-stone-900">{formatPrice(item.price)}</span>
                    {item.originalPrice && <span className="text-lg text-stone-400 line-through">{formatPrice(item.originalPrice)}</span>}
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-stone-200">
                    <button
                      onClick={() => handleAddToCart(item)}
                      disabled={!item.inStock || busy || busyId === 'all'}
                      className={`flex-1 py-2.5 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 ${
                        !item.inStock
                          ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                          : added
                            ? 'bg-emerald-600 text-white'
                            : 'bg-ink hover:bg-brand text-cream disabled:opacity-60'
                      }`}
                    >
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : added ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                      {!item.inStock ? 'Sold out' : busy ? 'Adding…' : added ? 'Added to cart' : 'Add to cart'}
                    </button>
                    <button
                      onClick={() => handleRemove(item.id)}
                      disabled={deleting === item.id}
                      aria-label={`Remove ${item.name} from wishlist`}
                      className="px-4 py-2.5 rounded-lg border border-stone-300 text-stone-600 hover:bg-red-50 hover:border-red-300 hover:text-red-600 transition-all duration-300 disabled:opacity-50"
                    >
                      {deleting === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-stone-200/60">
          <Heart className="w-16 h-16 text-stone-300 mx-auto mb-4" />
          <p className="text-stone-600 font-medium text-lg">{items.length === 0 ? 'No items in your wishlist' : 'No items match your search'}</p>
          <p className="text-stone-500 mt-2">{items.length === 0 ? 'Tap the heart on any product to save it for later' : 'Try adjusting your search or filter'}</p>
          {items.length === 0 && (
            <Link href="/#collection" className="inline-flex mt-6 items-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-cream hover:bg-brand">Browse the store</Link>
          )}
        </div>
      )}
    </div>
  );
}