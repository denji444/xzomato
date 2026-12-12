import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { requireAdminResponse } from "@/lib/admin-auth";
import { connectToDatabase } from "@/lib/mongodb";
import Employee from "@/models/Employee";
import MenuItem from "@/models/MenuItem";
import Order from "@/models/Order";
import Restaurant from "@/models/Restaurant";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  try {
    await connectToDatabase();
    const [orders, restaurants, menuItems, users, employees] = await Promise.all([
      Order.find().populate("restaurantId", "name slug").populate("userId", "name email").sort({ createdAt: -1 }).limit(200).lean(),
      Restaurant.find().sort({ name: 1 }).lean(),
      MenuItem.find().populate("restaurantId", "name").sort({ name: 1 }).limit(300).lean(),
      User.find().select("-passwordHash").sort({ createdAt: -1 }).limit(300).lean(),
      Employee.find().sort({ createdAt: -1 }).limit(300).lean(),
    ]);
    return NextResponse.json({ orders, restaurants, menuItems, users, employees });
  } catch (error) {
    console.error("Admin data read failed:", error);
    return NextResponse.json({ error: "Could not load admin data." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await request.json().catch(() => null) as { restaurantId?: string; isOpen?: boolean } | null;
  if (!body || !Types.ObjectId.isValid(body.restaurantId || "") || typeof body.isOpen !== "boolean") {
    return NextResponse.json({ error: "Choose a restaurant and availability status." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    const restaurant = await Restaurant.findByIdAndUpdate(body.restaurantId, { isOpen: body.isOpen }, { new: true });
    if (!restaurant) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    return NextResponse.json({ isOpen: restaurant.isOpen });
  } catch (error) {
    console.error("Restaurant availability update failed:", error);
    return NextResponse.json({ error: "Could not update restaurant availability." }, { status: 503 });
  }
}
