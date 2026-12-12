import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { requireAdminResponse } from "@/lib/admin-auth";
import { connectToDatabase } from "@/lib/mongodb";
import MenuItem from "@/models/MenuItem";
import Restaurant from "@/models/Restaurant";

type MenuInput = {
  restaurantId?: string; name?: string; category?: string; price?: number; description?: string;
  image?: string; isVeg?: boolean; isBestseller?: boolean; isAvailable?: boolean;
};

function validateMenuItem(item: MenuInput) {
  if (item.restaurantId !== undefined && !Types.ObjectId.isValid(item.restaurantId)) return false;
  if (item.name !== undefined && (typeof item.name !== "string" || !item.name.trim() || item.name.trim().length > 100)) return false;
  if (item.category !== undefined && (typeof item.category !== "string" || !item.category.trim() || item.category.trim().length > 50)) return false;
  if (item.price !== undefined && (typeof item.price !== "number" || !Number.isFinite(item.price) || item.price < 0 || item.price > 1000000)) return false;
  if (item.description !== undefined && (typeof item.description !== "string" || item.description.length > 250)) return false;
  if (item.image !== undefined && (typeof item.image !== "string" || !/^\/images\/menu\/[a-z0-9_-]+\.(jpg|jpeg|png|webp|avif)$/i.test(item.image))) return false;
  if (item.isVeg !== undefined && typeof item.isVeg !== "boolean") return false;
  if (item.isBestseller !== undefined && typeof item.isBestseller !== "boolean") return false;
  if (item.isAvailable !== undefined && typeof item.isAvailable !== "boolean") return false;
  return Object.keys(item).length > 0;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
  const body = await request.json().catch(() => null) as MenuInput | null;
  if (!body || !validateMenuItem(body)) return NextResponse.json({ error: "Enter valid menu item details." }, { status: 400 });
  try {
    await connectToDatabase();
    if (body.restaurantId && !await Restaurant.exists({ _id: body.restaurantId })) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    const updates: Record<string, unknown> = { ...body };
    if (body.name !== undefined) updates.name = body.name.trim();
    if (body.category !== undefined) updates.category = body.category.trim();
    if (body.description !== undefined) updates.description = body.description.trim();
    const item = await MenuItem.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!item) return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin menu item update failed:", error);
    return NextResponse.json({ error: "Could not update this menu item." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
  try {
    await connectToDatabase();
    const item = await MenuItem.findByIdAndUpdate(id, { isAvailable: false });
    if (!item) return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin menu item archive failed:", error);
    return NextResponse.json({ error: "Could not archive this menu item." }, { status: 503 });
  }
}
