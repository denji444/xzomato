"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import MapPicker from "@/components/MapPicker";

type TrackOrder = {
  _id: string; orderNumber: string; status: string; totalAmount: number; estimatedMins: number; createdAt: string;
  deliveryAddress: { address: string; lat: number; lng: number }; distanceKm: number;
  rider: { name: string; phone: string; currentLat: number; currentLng: number };
  restaurantId: { name: string; slug: string; location: { lat: number; lng: number } };
  statusTimeline: { status: string; timestamp: string }[];
};
const stages = ["Placed", "Preparing", "Out for Delivery", "Delivered"];

export default function TrackingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<TrackOrder | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/orders/${id}`);
      const data = await response.json();
      if (response.status === 401) { router.push(`/login?next=/orders/${id}`); return; }
      if (!response.ok) throw new Error(data.error || "Could not load your order.");
      setOrder(data);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load your order."); }
  }, [id, router]);
  useEffect(() => {
    const initial = window.setTimeout(() => { void load(); setNow(Date.now()); }, 0);
    const interval = window.setInterval(() => { void load(); setNow(Date.now()); }, 6000);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); };
  }, [load]);

  const currentStage = Math.max(0, stages.indexOf(order?.status || "Placed"));
  const etaMinutes = useMemo(() => order ? Math.max(0, Math.ceil((new Date(order.createdAt).getTime() + order.estimatedMins * 60000 - now) / 60000)) : 0, [order, now]);
  const riderProgress = order?.status === "Delivered" ? 1 : order?.status === "Out for Delivery" ? 0.58 : 0.05;

  async function simulateNext() {
    if (!order) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ simulate: true }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not advance this order.");
      await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not advance this order."); }
    finally { setBusy(false); }
  }

  if (!order) return <main className="container page-head">{error ? <p className="error-box">{error}</p> : <p>Loading your order...</p>}</main>;
  const delivered = order.status === "Delivered";
  return <main className="container page-head"><div className="breadcrumbs"><Link href="/orders">Your orders</Link> / {order.orderNumber}</div><span className="eyebrow">{delivered ? "At your door" : "We’re on it"}</span><h1 className="section-title">{delivered ? "Enjoy every bite." : "Your order is on its way."}</h1>
    <p className="muted" style={{ marginTop: 0, marginBottom: 22 }}>{order.restaurantId.name} · Order {order.orderNumber} · {delivered ? "Delivered" : `${etaMinutes} min estimated`}</p>
    {error && <p className="error-box">{error}</p>}
    <div className="tracking-layout"><div className="tracking-map">
      <MapPicker
        lat={(order.restaurantId.location.lat + order.deliveryAddress.lat) / 2}
        lng={(order.restaurantId.location.lng + order.deliveryAddress.lng) / 2}
        onChange={() => {}}
        label="Live order route map"
        interactive={false}
        zoom={13}
        route={[
          { lat: order.restaurantId.location.lat, lng: order.restaurantId.location.lng },
          { lat: order.rider.currentLat, lng: order.rider.currentLng },
          { lat: order.deliveryAddress.lat, lng: order.deliveryAddress.lng },
        ]}
        markers={[
          { id: "restaurant", lat: order.restaurantId.location.lat, lng: order.restaurantId.location.lng, label: order.restaurantId.name, kind: "restaurant" },
          { id: "rider", lat: order.rider.currentLat, lng: order.rider.currentLng, label: order.rider.name, detail: "Delivery rider", kind: "rider" },
          { id: "delivery", lat: order.deliveryAddress.lat, lng: order.deliveryAddress.lng, label: "Delivery address", detail: order.deliveryAddress.address, kind: "customer" },
        ]}
      />
      <span className="tracking-map-distance">{order.distanceKm.toFixed(1)} km · rider position updates with order status ({Math.round(riderProgress * 100)}%)</span>
    </div>
    <aside className="track-panel"><span className="status-pill">{order.status}</span><h2 style={{ marginTop: 13, marginBottom: 5 }}>{delivered ? "Delivered successfully" : etaMinutes ? `Arriving in about ${etaMinutes} min` : "Arriving shortly"}</h2><p className="muted" style={{ fontSize: 12, marginTop: 0 }}>{order.deliveryAddress.address}</p>
      <div className="stepper">{stages.map((stage, index) => {
        const complete = index <= currentStage && order.status !== "Cancelled";
        const timestamp = order.statusTimeline.find((entry) => entry.status === stage)?.timestamp;
        return <div key={stage} className={`track-step ${complete ? "done" : ""} ${index === currentStage && !delivered ? "current" : ""}`}><span className="step-dot" /><span>{stage}<small style={{ display: "block", fontSize: 10, fontWeight: 400, marginTop: 4 }}>{timestamp ? new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Coming up"}</small></span></div>;
      })}</div>
      <div className="rider-info"><div className="rider-avatar">🏍️</div><div><b>{order.rider.name}</b><small>Delivery partner · {order.rider.phone}</small></div></div>
      {order.status !== "Delivered" && order.status !== "Cancelled" && <button className="btn" style={{ width: "100%", marginTop: 15 }} onClick={() => void simulateNext()} disabled={busy}>{busy ? "Updating..." : "Simulate next status"}</button>}
      <p className="demo-caption">Demo control · advances the order and rider route.</p>
      <Link href="/orders" className="back-home">View all orders →</Link>
    </aside></div>
  </main>;
}
