import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { requireAdminResponse } from "@/lib/admin-auth";
import { connectToDatabase } from "@/lib/mongodb";
import MenuItem from "@/models/MenuItem";
import Restaurant from "@/models/Restaurant";

type MenuInput = {
  restaurantId?: string; name?: string; category?: string; price?: number; description?: string;
  image?: string; isVeg?: boolean; isBestseller?: boolean;
};

function validateMenuItem(item: MenuInput) {
  if (!Types.ObjectId.isValid(item.restaurantId || "") || typeof item.name !== "string" || !item.name.trim() || item.name.trim().length > 100
    || typeof item.category !== "string" || !item.category.trim() || item.category.trim().length > 50
    || typeof item.price !== "number" || !Number.isFinite(item.price) || item.price < 0 || item.price > 1000000
    || (item.description !== undefined && (typeof item.description !== "string" || item.description.length > 250))
    || (item.image !== undefined && (typeof item.image !== "string" || !/^\/images\/menu\/[a-z0-9_-]+\.(jpg|jpeg|png|webp|avif)$/i.test(item.image)))
    || (item.isVeg !== undefined && typeof item.isVeg !== "boolean")
    || (item.isBestseller !== undefined && typeof item.isBestseller !== "boolean")) return false;
  return true;
}

export async function POST(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await request.json().catch(() => null) as MenuInput | null;
  if (!body || !validateMenuItem(body)) {
    return NextResponse.json({ error: "Restaurant, name, category, valid price, and a local menu image path are required." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    if (!await Restaurant.exists({ _id: body.restaurantId })) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    const item = await MenuItem.create({
      restaurantId: body.restaurantId,
      name: body.name!.trim(),
      category: body.category!.trim(),
      price: body.price,
      description: body.description?.trim() || "",
      image: body.image || "/images/menu/item-1.jpg",
      isVeg: body.isVeg === true,
      isBestseller: body.isBestseller === true,
      isAvailable: true,
    });
    return NextResponse.json({ id: String(item._id) }, { status: 201 });
  } catch (error) {
    console.error("Admin menu item creation failed:", error);
    return NextResponse.json({ error: "Could not create this menu item." }, { status: 503 });
  }
}
