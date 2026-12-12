import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { requireAdminResponse } from "@/lib/admin-auth";
import { connectToDatabase } from "@/lib/mongodb";
import { distanceKm, quoteOrder } from "@/lib/pricing";
import MenuItem from "@/models/MenuItem";
import Order from "@/models/Order";
import Restaurant from "@/models/Restaurant";
import User from "@/models/User";

type OrderRequestItem = { id: string; quantity: number };

export async function POST(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await request.json().catch(() => null) as {
    userId?: string; restaurantId?: string; items?: OrderRequestItem[];
    address?: string; lat?: number; lng?: number; instructions?: string;
  } | null;
  if (!body || !Types.ObjectId.isValid(body.userId || "") || !Types.ObjectId.isValid(body.restaurantId || "")
    || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30
    || typeof body.address !== "string" || !body.address.trim()
    || typeof body.lat !== "number" || !Number.isFinite(body.lat) || body.lat < -90 || body.lat > 90
    || typeof body.lng !== "number" || !Number.isFinite(body.lng) || body.lng < -180 || body.lng > 180) {
    return NextResponse.json({ error: "Customer, restaurant, items, and a valid delivery address are required." }, { status: 400 });
  }
  if (body.items.some((item) => !item || !Types.ObjectId.isValid(item.id)
    || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20)
    || new Set(body.items.map((item) => item.id)).size !== body.items.length) {
    return NextResponse.json({ error: "Each menu item must be unique and have a quantity between 1 and 20." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    const [customer, restaurant] = await Promise.all([
      User.findOne({ _id: body.userId, role: "customer", isActive: { $ne: false } }),
      Restaurant.findById(body.restaurantId),
    ]);
    if (!customer) return NextResponse.json({ error: "Active customer account not found." }, { status: 404 });
    if (!restaurant) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    const requestedIds = body.items.map((item) => item.id);
    const menuItems = await MenuItem.find({
      _id: { $in: requestedIds },
      restaurantId: restaurant._id,
      isAvailable: true,
    });
    if (menuItems.length !== body.items.length) {
      return NextResponse.json({ error: "Choose available menu items from the selected restaurant." }, { status: 400 });
    }
    const items = body.items.map((requested) => {
      const menuItem = menuItems.find((item) => String(item._id) === requested.id);
      if (!menuItem) throw new Error("Order menu validation mismatch.");
      return {
        menuItemId: menuItem._id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: requested.quantity,
        image: menuItem.image,
      };
    });
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const distance = distanceKm(restaurant.location, { lat: body.lat, lng: body.lng });
    const { deliveryFee, total } = quoteOrder(subtotal, distance);
    const order = await Order.create({
      orderNumber: `ZMT-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      userId: customer._id,
      restaurantId: restaurant._id,
      items,
      subtotal,
      deliveryFee,
      discount: 0,
      totalAmount: total,
      cookingInstructions: typeof body.instructions === "string" ? body.instructions.trim().slice(0, 400) : "",
      deliveryAddress: { address: body.address.trim().slice(0, 300), lat: body.lat, lng: body.lng },
      distanceKm: Number(distance.toFixed(1)),
      estimatedMins: Math.round(distance * 4 + 18),
      status: "Placed",
      rider: { name: "Unassigned", phone: "", currentLat: restaurant.location.lat, currentLng: restaurant.location.lng },
      statusTimeline: [{ status: "Placed", timestamp: new Date() }],
    });
    return NextResponse.json({ id: String(order._id) }, { status: 201 });
  } catch (error) {
    console.error("Admin order creation failed:", error);
    return NextResponse.json({ error: "Could not create this order." }, { status: 503 });
  }
}
