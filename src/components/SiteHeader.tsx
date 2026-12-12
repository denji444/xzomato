"use client";

import Link from "next/link";
import { ShoppingBag, UserRound } from "lucide-react";
import { useCart } from "@/components/CartProvider";

export default function SiteHeader() {
  const { items } = useCart();
  const count = items.reduce((total, item) => total + item.quantity, 0);
  return <header className="site-header">
    <div className="header-inner">
      <Link href="/" className="brand" aria-label="xzomato home">xzomato<span>.</span></Link>
      <nav className="header-nav">
        <Link href="/orders">Orders</Link><Link href="/admin">Manage</Link>
        <Link href="/login" className="account-link"><UserRound size={17} /> Account</Link>
        <Link href="/checkout" className="cart-link" aria-label={`Cart, ${count} items`}><ShoppingBag size={18} />{count > 0 && <b>{count}</b>}</Link>
      </nav>
    </div>
  </header>;
}
