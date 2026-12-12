import { connectToDatabase } from "@/lib/mongodb";
import Restaurant from "@/models/Restaurant";
import { restaurants } from "@/lib/seed-data";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await connectToDatabase();
    const records = await Restaurant.find().lean();
    return NextResponse.json(records.length ? records : restaurants.map((item, index) => ({ ...item, _id: `sample-${index}` })));
  } catch (error) {
    console.error("Restaurant catalog database read failed:", error);
    return NextResponse.json(restaurants.map((item, index) => ({ ...item, _id: `sample-${index}` })));
  }
}
