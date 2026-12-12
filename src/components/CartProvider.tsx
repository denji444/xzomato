"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

export type CartItem = { id: string; restaurantId: string; restaurantName: string; restaurantSlug: string; name: string; price: number; image: string; quantity: number };
type CartContextValue = { items: CartItem[]; add: (item: Omit<CartItem, "quantity">) => void; setQuantity: (id: string, quantity: number) => void; clear: () => void };
const CartContext = createContext<CartContextValue | null>(null);

const EMPTY_CART: CartItem[] = [];
let cartCache: CartItem[] | null = null;
const listeners = new Set<() => void>();
function getCart() {
  if (cartCache) return cartCache;
  if (typeof window === "undefined") return EMPTY_CART;
  try { cartCache = JSON.parse(localStorage.getItem("xzomato-cart") || "[]") as CartItem[]; }
  catch { cartCache = EMPTY_CART; }
  return cartCache;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function updateCart(update: (current: CartItem[]) => CartItem[]) {
  cartCache = update(getCart());
  if (typeof window !== "undefined") localStorage.setItem("xzomato-cart", JSON.stringify(cartCache));
  listeners.forEach((listener) => listener());
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, getCart, () => EMPTY_CART);
  const add = useCallback((item: Omit<CartItem, "quantity">) => updateCart((current) => {
    if (current.length && current[0].restaurantSlug !== item.restaurantSlug) {
      if (!window.confirm("Your cart has items from another restaurant. Start a new cart?")) return current;
      return [{ ...item, quantity: 1 }];
    }
    const found = current.find((entry) => entry.id === item.id);
    if (found) return current.map((entry) => entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry);
    return [...current, { ...item, quantity: 1 }];
  }), []);
  const setQuantity = useCallback((id: string, quantity: number) => updateCart((current) =>
    quantity <= 0 ? current.filter((entry) => entry.id !== id) : current.map((entry) => entry.id === id ? { ...entry, quantity } : entry)
  ), []);
  const clear = useCallback(() => updateCart(() => []), []);
  const value = useMemo(() => ({ items, add, setQuantity, clear }), [items, add, setQuantity, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider.");
  return value;
}
