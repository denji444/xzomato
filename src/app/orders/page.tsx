"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CartItem, useCart } from "@/components/CartProvider";

type OrderRecord = {
  _id: string; orderNumber: string; status: string; totalAmount: number; createdAt: string;
  items: { menuItemId: string; name: string; price: number; quantity: number; image: string }[];
  restaurantId: { _id: string; name: string; slug: string } | string;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [error, setError] = useState("");
  const router = useRouter();
  const { add, setQuantity } = useCart();
  useEffect(() => {
    fetch("/api/orders").then(async (response) => {
      const data = await response.json();
      if (response.status === 401) { router.push("/login?next=/orders"); return; }
      if (!response.ok) throw new Error(data.error || "Could not load orders.");
      setOrders(data);
    }).catch((reason: Error) => setError(reason.message));
  }, [router]);

  function reorder(order: OrderRecord) {
    const restaurant = typeof order.restaurantId === "string" ? null : order.restaurantId;
    if (!restaurant) { setError("This order's restaurant details are unavailable."); return; }
    for (const item of order.items) {
      const cartItem: Omit<CartItem, "quantity"> = { id: item.menuItemId, restaurantId: restaurant._id, restaurantName: restaurant.name, restaurantSlug: restaurant.slug, name: item.name, price: item.price, image: item.image };
      add(cartItem);
      setQuantity(item.menuItemId, item.quantity);
    }
    router.push("/checkout");
  }

  return <main className="container page-head"><div className="breadcrumbs"><Link href="/">Home</Link> / Orders</div><span className="eyebrow">Good to have you back</span><h1 className="section-title">Your orders</h1><p className="muted" style={{ marginTop: 0, marginBottom: 22 }}>Every delicious moment, all in one place.</p>
    {error && <p className="error-box">{error}</p>}
    {orders.length ? <div className="orders-list">{orders.map((order) => {
      const restaurant = typeof order.restaurantId === "string" ? "Restaurant" : order.restaurantId.name;
      return <article className="order-card" key={order._id}><div><div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}><h3>{restaurant}</h3><span className="status-pill">{order.status}</span></div><p>{order.orderNumber} · {new Date(order.createdAt).toLocaleDateString()}<br />{order.items.map((item) => `${item.quantity} × ${item.name}`).join(" · ")}<br />Rs. {order.totalAmount.toLocaleString()}</p></div><div className="order-actions"><Link href={`/orders/${order._id}`} className="btn-outline">{order.status === "Delivered" ? "View order" : "Track order"}</Link><button className="btn" onClick={() => reorder(order)}>Reorder</button></div></article>;
    })}</div> : !error && <div className="empty-state"><div className="empty-icon">🍜</div><b>No orders yet</b><p>Your first favourite is waiting to be discovered.</p><Link className="btn" href="/">Explore restaurants</Link></div>}
  </main>;
}
