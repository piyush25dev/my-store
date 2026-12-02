"use client";

// One shared auth + profile store for the whole app.
// Before: every product card / header / navbar ran its own getUser() + profiles
// query. Now they all read from this single subscription.
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

const SERVER_STATE = { loading: true, user: null, profile: null };
let state = SERVER_STATE;
let started = false;
let profileRequestFor = null;
const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

async function loadProfile(userId) {
  if (!userId || profileRequestFor === userId) return;
  profileRequestFor = userId;
  const { data } = await supabase
    .from("profiles")
    .select("display_name, user_role, avatar_url, preferences")
    .eq("id", userId)
    .maybeSingle();
  // ignore if the user changed while we were loading
  if (profileRequestFor !== userId) return;

  // Suspended by an admin while signed in (or before the ban existed): end the session now
  if (data?.preferences?.suspended) {
    profileRequestFor = null;
    await supabase.auth.signOut();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/auth/login")) {
      window.location.assign("/auth/login?suspended=1");
    }
    return;
  }
  setState({ profile: data || null });
}

function applySession(session) {
  const user = session?.user ?? null;
  if (!user) {
    profileRequestFor = null;
    setState({ loading: false, user: null, profile: null });
    return;
  }
  setState({ loading: false, user });
  // Never await supabase calls inside onAuthStateChange callbacks (deadlock risk)
  setTimeout(() => loadProfile(user.id), 0);
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  supabase.auth.getSession().then(({ data: { session } }) => applySession(session));
  supabase.auth.onAuthStateChange((_event, session) => applySession(session));
}

function subscribe(listener) {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Current auth state, shared across the app. */
export function useSession() {
  const s = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
  const role = s.profile?.user_role ?? null;
  return {
    user: s.user,
    profile: s.profile,
    role,
    loading: s.loading,
    // creators and admins browse the store but don't buy or wishlist
    isShopper: !role || role === "customer",
  };
}

/** Subscribe to user changes outside React (used by the cart / wishlist stores). */
export function onSessionChange(cb) {
  start();
  let lastId = state.user?.id ?? null;
  const l = () => {
    const id = state.user?.id ?? null;
    if (id !== lastId) {
      lastId = id;
      cb(state.user);
    }
  };
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getSessionSnapshot() {
  return state;
}
