import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Order, { OrderStatus } from "@/models/Order";

export const dynamic = "force-dynamic";
const statuses: OrderStatus[] = ["Placed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await currentUser();
  } catch (error) {
    console.error("Order tracking authentication failed:", error);
    return NextResponse.json({ error: "Could not verify your account." }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: "Sign in to view this order." }, { status: 401 });
  try {
    await connectToDatabase();
    const { id } = await params;
    const order = await Order.findById(id).populate("restaurantId", "name slug location").lean();
    if (!order || (user.role !== "admin" && (String(order.userId) !== user.id || order.archivedAt))) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json(order);
  } catch (error) {
    console.error("Order tracking read failed:", error);
    return NextResponse.json({ error: "Could not load order." }, { status: 503 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await currentUser();
  } catch (error) {
    console.error("Order update authentication failed:", error);
    return NextResponse.json({ error: "Could not verify your account." }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: "Sign in to update this order." }, { status: 401 });
  const body = await request.json().catch(() => null) as { status?: string; simulate?: boolean } | null;
  const status = typeof body?.status === "string" ? body.status : undefined;
  const simulate = body?.simulate === true;
  if (user.role !== "admin" && !simulate) return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
  try {
    await connectToDatabase();
    const { id } = await params;
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (user.role !== "admin" && (String(order.userId) !== user.id || order.archivedAt)) return NextResponse.json({ error: "You cannot update this order." }, { status: 403 });
    const next = simulate ? statuses[Math.min(statuses.indexOf(order.status) + 1, 3)] : statuses.find((candidate) => candidate === status);
    if (!next || order.status === "Delivered" || order.status === "Cancelled") {
      return NextResponse.json({ error: "This order cannot move to that status." }, { status: 400 });
    }
    order.status = next;
    order.statusTimeline.push({ status: next, timestamp: new Date() });
    const restaurant = await (await import("@/models/Restaurant")).default.findById(order.restaurantId).lean();
    if (next === "Out for Delivery" && restaurant) {
      order.rider.currentLat = restaurant.location.lat + (order.deliveryAddress.lat - restaurant.location.lat) * 0.45;
      order.rider.currentLng = restaurant.location.lng + (order.deliveryAddress.lng - restaurant.location.lng) * 0.45;
    }
    if (next === "Delivered") {
      order.rider.currentLat = order.deliveryAddress.lat;
      order.rider.currentLng = order.deliveryAddress.lng;
    }
    await order.save();
    return NextResponse.json({ status: order.status });
  } catch (error) {
    console.error("Order status update failed:", error);
    return NextResponse.json({ error: "Could not update order status." }, { status: 503 });
  }
}
