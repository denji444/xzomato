import { connectToDatabase } from "@/lib/mongodb";
import Restaurant from "@/models/Restaurant";
import MenuItem from "@/models/MenuItem";
import { menuForRestaurant, restaurants } from "@/lib/seed-data";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    await connectToDatabase();
    const restaurant = await Restaurant.findOne({ slug }).lean();
    if (!restaurant) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    const items = await MenuItem.find({ restaurantId: restaurant._id, isAvailable: true }).lean();
    return NextResponse.json({ restaurant, items });
  } catch (error) {
    console.error("Restaurant detail database read failed:", error);
    const index = restaurants.findIndex((item) => item.slug === slug);
    if (index < 0) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
    return NextResponse.json({ restaurant: { ...restaurants[index], _id: `sample-${index}` }, items: menuForRestaurant(index).map((item, itemIndex) => ({ ...item, _id: `local-${index}-${itemIndex}` })) });
  }
}
