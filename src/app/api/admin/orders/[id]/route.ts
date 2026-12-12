import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { requireAdminResponse } from "@/lib/admin-auth";
import { connectToDatabase } from "@/lib/mongodb";
import { distanceKm, quoteOrder } from "@/lib/pricing";
import Order, { OrderStatus } from "@/models/Order";
import Restaurant from "@/models/Restaurant";

const statuses: OrderStatus[] = ["Placed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await request.json().catch(() => null) as {
    status?: string; address?: string; lat?: number; lng?: number; instructions?: string;
    archived?: boolean;
  } | null;
  if (!body || Object.keys(body).length === 0) return NextResponse.json({ error: "Provide at least one order change." }, { status: 400 });
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (body.status !== undefined && !statuses.includes(body.status as OrderStatus)) {
    return NextResponse.json({ error: "Choose a valid order status." }, { status: 400 });
  }
  if (body.address !== undefined && (typeof body.address !== "string" || !body.address.trim() || body.address.length > 300)) {
    return NextResponse.json({ error: "Delivery address must be between 1 and 300 characters." }, { status: 400 });
  }
  const hasLat = body.lat !== undefined;
  const hasLng = body.lng !== undefined;
  if (hasLat !== hasLng || (hasLat && (typeof body.lat !== "number" || !Number.isFinite(body.lat) || body.lat < -90 || body.lat > 90
    || typeof body.lng !== "number" || !Number.isFinite(body.lng) || body.lng < -180 || body.lng > 180))) {
    return NextResponse.json({ error: "Provide a valid latitude and longitude together." }, { status: 400 });
  }
  if (body.instructions !== undefined && (typeof body.instructions !== "string" || body.instructions.length > 400)) {
    return NextResponse.json({ error: "Cooking instructions must be 400 characters or fewer." }, { status: 400 });
  }
  if (body.archived !== undefined && typeof body.archived !== "boolean") {
    return NextResponse.json({ error: "Archive status must be true or false." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (body.status && body.status !== order.status) {
      order.status = body.status as OrderStatus;
      order.statusTimeline.push({ status: order.status, timestamp: new Date() });
      if (order.status === "Out for Delivery") {
        const restaurant = await Restaurant.findById(order.restaurantId).lean();
        if (restaurant) {
          order.rider.currentLat = restaurant.location.lat + (order.deliveryAddress.lat - restaurant.location.lat) * 0.45;
          order.rider.currentLng = restaurant.location.lng + (order.deliveryAddress.lng - restaurant.location.lng) * 0.45;
        }
      } else if (order.status === "Delivered") {
        order.rider.currentLat = order.deliveryAddress.lat;
        order.rider.currentLng = order.deliveryAddress.lng;
      }
    }
    if (body.address !== undefined) order.deliveryAddress.address = body.address.trim();
    if (hasLat && hasLng) {
      order.deliveryAddress.lat = body.lat!;
      order.deliveryAddress.lng = body.lng!;
      const restaurant = await Restaurant.findById(order.restaurantId).lean();
      if (!restaurant) return NextResponse.json({ error: "Order restaurant not found." }, { status: 409 });
      const distance = distanceKm(restaurant.location, { lat: body.lat!, lng: body.lng! });
      order.distanceKm = Number(distance.toFixed(1));
      order.deliveryFee = quoteOrder(order.subtotal, distance).deliveryFee;
      order.totalAmount = order.subtotal + order.deliveryFee - order.discount;
      order.estimatedMins = Math.round(distance * 4 + 18);
    }
    if (body.instructions !== undefined) order.cookingInstructions = body.instructions.trim();
    if (body.archived !== undefined) order.archivedAt = body.archived ? new Date() : null;
    await order.save();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin order update failed:", error);
    return NextResponse.json({ error: "Could not update this order." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  try {
    await connectToDatabase();
    const order = await Order.findByIdAndUpdate(id, { archivedAt: new Date() });
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin order archive failed:", error);
    return NextResponse.json({ error: "Could not archive this order." }, { status: 503 });
  }
}
