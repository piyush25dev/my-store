"use client";

// Shared wishlist store: ONE request for the whole page, however many product
// cards / buttons use the hook. Guests never hit the API.
import { useEffect, useSyncExternalStore } from "react";
import * as wishlistApi from "@/lib/api/wishlist";
import { onSessionChange, getSessionSnapshot } from "@/lib/hooks/useSession";

const EMPTY = { items: [], loading: false, loaded: false, error: null };
let state = EMPTY;
let inflight = null;
let wired = false;
const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

async function load(force = false) {
  if (!getSessionSnapshot().user) {
    setState({ ...EMPTY, loaded: true });
    return;
  }
  if (inflight && !force) return inflight;
  setState({ loading: true, error: null });
  inflight = wishlistApi
    .getWishlist()
    .then((items) => setState({ items, loaded: true, loading: false }))
    .catch((err) => setState({ error: err.message, loaded: true, loading: false }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function wire() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  onSessionChange((user) => {
    if (!user) setState({ ...EMPTY, loaded: true });
    else load(true);
  });
}

function subscribe(listener) {
  wire();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useWishlist() {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);

  useEffect(() => {
    // Session may already be resolved; otherwise onSessionChange will trigger it
    if (!state.loaded && !state.loading) load();
  }, []);

  async function add(productId) {
    try {
      const item = await wishlistApi.addToWishlist(productId);
      if (!state.items.some((i) => i.id === item.id)) {
        setState({ items: [item, ...state.items] });
      }
      return item;
    } catch (err) {
      setState({ error: err.message });
      throw err;
    }
  }

  async function remove(wishlistId) {
    const previous = state.items;
    setState({ items: previous.filter((i) => i.id !== wishlistId) }); // optimistic
    try {
      await wishlistApi.removeFromWishlist(wishlistId);
    } catch (err) {
      setState({ items: previous, error: err.message }); // roll back
      throw err;
    }
  }

  const find = (productId) =>
    s.items.find((i) => String(i.product_id) === String(productId));

  /** Add or remove depending on current state. */
  async function toggle(productId) {
    const entry = find(productId);
    if (entry) await remove(entry.id);
    else await add(productId);
  }

  return {
    wishlist: s.items,
    loading: s.loading || !s.loaded,
    error: s.error,
    add,
    remove,
    toggle,
    find,
    isInWishlist: (productId) => Boolean(find(productId)),
    reload: () => load(true),
  };
}
