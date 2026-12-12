"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MapPicker from "@/components/MapPicker";
import { useCart } from "@/components/CartProvider";
import { distanceKm, quoteOrder } from "@/lib/pricing";

export default function CheckoutPage() {
  const { items, setQuantity, clear } = useCart();
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState(31.5148);
  const [lng, setLng] = useState(74.3589);
  const [instructions, setInstructions] = useState("");
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const restaurantSlug = items[0]?.restaurantSlug;
  const restaurantId = items[0]?.restaurantId;
  const mixedRestaurants = items.some((item) => item.restaurantSlug !== restaurantSlug);
  const [restaurantLocation, setRestaurantLocation] = useState({ lat: 31.52, lng: 74.358 });

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const distance = distanceKm(restaurantLocation, { lat, lng });
  const { deliveryFee, discount, total } = quoteOrder(subtotal, distance, couponApplied ? coupon : "");

  useEffect(() => {
    if (restaurantSlug) fetch(`/api/restaurants/${restaurantSlug}`).then((response) => response.json()).then((data) => {
      if (data.restaurant?.location) setRestaurantLocation({ lat: data.restaurant.location.lat, lng: data.restaurant.location.lng });
    }).catch((reason) => console.error("Could not load restaurant location:", reason));
  }, [restaurantSlug]);

  async function placeOrder() {
    setError("");
    if (!items.length || mixedRestaurants) { setError("Your cart must contain items from one restaurant."); return; }
    if (!address.trim()) { setError("Please enter your delivery address."); return; }
    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        restaurantId, items: items.map((item) => ({ id: item.id, quantity: item.quantity })), address, lat, lng, instructions, coupon: couponApplied ? coupon : "",
      }) });
      const result = await response.json();
      if (response.status === 401) { router.push("/login?next=/checkout"); return; }
      if (!response.ok) throw new Error(result.error || "Could not place your order.");
      clear();
      router.push(`/orders/${result.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not place your order.");
    } finally { setSubmitting(false); }
  }

  if (!items.length) return <main className="container page-head"><div className="empty-state"><div className="empty-icon">🛍️</div><b>Your cart is waiting for something delicious</b><p>Explore local favourites and add a dish to get started.</p><Link className="btn" href="/">Explore restaurants</Link></div></main>;
  return <main className="container page-head"><div className="breadcrumbs"><Link href="/">Home</Link> / Checkout</div><h1 className="section-title">Almost there.</h1><p className="muted" style={{ marginTop: 0, marginBottom: 23 }}>Your favourites are just a few details away.</p>
    <div className="checkout-layout"><div>
      <section className="panel"><h2>1. Your items <span className="muted" style={{ fontSize: 13, fontWeight: 400 }}>· {items[0].restaurantName}</span></h2>
        {items.map((item) => <div className="cart-row" key={item.id}><div><h3>{item.name}</h3><span className="price">Rs. {item.price.toLocaleString()} each</span></div><div style={{ display: "flex", alignItems: "center", gap: 12 }}><div className="qty-controls"><button onClick={() => setQuantity(item.id, item.quantity - 1)} aria-label={`Remove one ${item.name}`}>−</button><b>{item.quantity}</b><button onClick={() => setQuantity(item.id, item.quantity + 1)} aria-label={`Add one ${item.name}`}>+</button></div><b className="tabular">Rs. {(item.price * item.quantity).toLocaleString()}</b></div></div>)}
        <div className="form-field" style={{ marginTop: 17, marginBottom: 0 }}><label className="label" htmlFor="instructions">Cooking instructions <span className="muted">(optional)</span></label><textarea className="input" id="instructions" rows={2} maxLength={400} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Less spicy, no onions..."/></div>
      </section>
      <section className="panel"><h2>2. Delivery address</h2><label className="label" htmlFor="address">Address label or full address</label><input id="address" className="input" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="House, street, area, city" />
        <div className="address-map"><MapPicker lat={lat} lng={lng} onChange={(newLat, newLng) => { setLat(newLat); setLng(newLng); }} label="Choose your delivery pin" searchable onAddress={setAddress} /></div>
        <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>Pin: {lat.toFixed(5)}, {lng.toFixed(5)} · approx. {distance.toFixed(1)} km from restaurant</p>
      </section>
      <section className="panel"><h2>3. Payment</h2><div className="cod-choice"><span>💵</span><div><b>Cash on Delivery</b><small>Pay in cash when your order arrives.</small></div><span className="cod-check">✓</span></div></section>
    </div>
    <aside className="checkout-side"><section className="panel"><h2>Bill details</h2><div className="coupon-row"><input className="input" value={coupon} onChange={(event) => { setCoupon(event.target.value); setCouponApplied(false); }} placeholder="Coupon code" /><button className="btn-outline" onClick={() => { if (coupon.trim().toUpperCase() === "ZOMATO50") { setCoupon("ZOMATO50"); setCouponApplied(true); setError(""); } else { setCouponApplied(false); setError("That coupon code isn’t valid."); } }}>Apply</button></div>
        {couponApplied && <p className="success-box" style={{ marginTop: 9 }}>ZOMATO50 applied — Rs. 50 off.</p>}
        <div className="checkout-line"><span>Item total</span><span>Rs. {subtotal.toLocaleString()}</span></div><div className="checkout-line"><span>Delivery fee · {distance.toFixed(1)} km</span><span>Rs. {deliveryFee}</span></div>{discount > 0 && <div className="checkout-line red-text"><span>Coupon discount</span><span>− Rs. {discount}</span></div>}<div className="checkout-line total"><span>To pay</span><span>Rs. {total.toLocaleString()}</span></div>
        {error && <p className="error-box">{error}</p>}
        <button className="btn" style={{ width: "100%", marginTop: 13 }} disabled={submitting || mixedRestaurants} onClick={placeOrder}>{submitting ? "Placing order..." : "Place order · Cash on Delivery"}</button>
        <p className="checkout-terms">By placing your order, you agree to our terms. Prices are confirmed when your order is placed.</p>
      </section></aside>
    </div>
  </main>;
}
