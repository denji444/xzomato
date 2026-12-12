import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";

export async function requireAdminResponse() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
    if (user.role !== "admin") return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
    return null;
  } catch (error) {
    console.error("Admin authentication failed:", error);
    return NextResponse.json({ error: "Could not verify admin access." }, { status: 503 });
  }
}
