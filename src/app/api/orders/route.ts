import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Order from "@/models/Order";
import { distanceKm, quoteOrder } from "@/lib/pricing";
import { Types } from "mongoose";

export const dynamic = "force-dynamic";
export async function GET() {
  let user;
  try {
    user = await currentUser();
  } catch (error) {
    console.error("Order history authentication failed:", error);
    return NextResponse.json({ error: "Could not verify your account." }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: "Sign in to view orders." }, { status: 401 });
  try {
    await connectToDatabase();
    const filter = user.role === "admin" ? { archivedAt: null } : { userId: user.id, archivedAt: null };
    const orders = await Order.find(filter).populate("restaurantId", "name slug coverImage").sort({ createdAt: -1 }).lean();
    return NextResponse.json(orders);
  } catch (error) {
    console.error("Order history read failed:", error);
    return NextResponse.json({ error: "Could not load orders." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let user;
  try {
    user = await currentUser();
  } catch (error) {
    console.error("Order placement authentication failed:", error);
    return NextResponse.json({ error: "Could not verify your account." }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: "Sign in before placing your order." }, { status: 401 });
  const body = await request.json().catch(() => null) as {
    restaurantId?: string; items?: { id: string; quantity: number }[]; address?: string; lat?: number; lng?: number;
    instructions?: string; coupon?: string;
  } | null;
  if (!body || typeof body.restaurantId !== "string" || !Types.ObjectId.isValid(body.restaurantId)
    || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30
    || typeof body.address !== "string" || !body.address.trim()
    || typeof body.lat !== "number" || !Number.isFinite(body.lat) || body.lat < -90 || body.lat > 90
    || typeof body.lng !== "number" || !Number.isFinite(body.lng) || body.lng < -180 || body.lng > 180) {
    return NextResponse.json({ error: "Your cart and delivery address are required." }, { status: 400 });
  }
  if (body.items.some((item) => !item || typeof item.id !== "string" || !Types.ObjectId.isValid(item.id)
    || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20)) {
    return NextResponse.json({ error: "Item quantities must be between 1 and 20." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    const Restaurant = (await import("@/models/Restaurant")).default;
    const MenuItem = (await import("@/models/MenuItem")).default;
    const restaurant = await Restaurant.findById(body.restaurantId);
    if (!restaurant || !restaurant.isOpen) return NextResponse.json({ error: "This restaurant is currently unavailable." }, { status: 400 });
    const ids = body.items.map((item) => item.id);
    const menuItems = await MenuItem.find({ _id: { $in: ids }, restaurantId: restaurant._id, isAvailable: true });
    if (menuItems.length !== body.items.length) return NextResponse.json({ error: "One or more cart items are no longer available." }, { status: 400 });
    const orderItems = body.items.map((requestItem) => {
      const item = menuItems.find((candidate) => String(candidate._id) === requestItem.id);
      if (!item) throw new Error("Cart item validation mismatch.");
      return { menuItemId: item._id, name: item.name, price: item.price, quantity: requestItem.quantity, image: item.image };
    });
    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const distance = distanceKm(restaurant.location, { lat: body.lat!, lng: body.lng! });
    const { deliveryFee, discount, total } = quoteOrder(subtotal, distance, typeof body.coupon === "string" ? body.coupon : "");
    const order = await Order.create({
      orderNumber: `ZMT-${Date.now().toString().slice(-6)}`, userId: user.id, restaurantId: restaurant._id, items: orderItems,
      subtotal, deliveryFee, discount, totalAmount: total,
      cookingInstructions: typeof body.instructions === "string" ? body.instructions.slice(0, 400) : "",
      deliveryAddress: { address: body.address.trim().slice(0, 300), lat: body.lat, lng: body.lng },
      distanceKm: Number(distance.toFixed(1)), estimatedMins: Math.round(distance * 4 + 18), status: "Placed",
      rider: { name: "Adeel Khan", phone: "+92 300 1234567", currentLat: restaurant.location.lat, currentLng: restaurant.location.lng },
      statusTimeline: [{ status: "Placed", timestamp: new Date() }],
    });
    return NextResponse.json({ id: String(order._id) }, { status: 201 });
  } catch (error) {
    console.error("Order placement failed:", error);
    return NextResponse.json({ error: "Could not place your order. Please try again." }, { status: 503 });
  }
}
