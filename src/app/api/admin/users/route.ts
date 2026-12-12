import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireAdminResponse } from "@/lib/admin-auth";
import { connectToDatabase } from "@/lib/mongodb";
import User, { UserRole } from "@/models/User";

const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const roles: UserRole[] = ["customer", "admin"];

export async function POST(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await request.json().catch(() => null) as {
    name?: string; email?: string; phone?: string; role?: string; password?: string;
  } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!name || name.length > 80 || !validEmail.test(email) || typeof body?.password !== "string" || body.password.length < 8
    || !roles.includes(body.role as UserRole)) {
    return NextResponse.json({ error: "Name, valid email, role, and a password of at least 8 characters are required." }, { status: 400 });
  }
  if (body.phone !== undefined && typeof body.phone !== "string") {
    return NextResponse.json({ error: "Phone must be text." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    const user = await User.create({
      name,
      email,
      phone: body.phone?.trim().slice(0, 40) || undefined,
      role: body.role as UserRole,
      passwordHash: await bcrypt.hash(body.password, 12),
      isActive: true,
    });
    return NextResponse.json({ id: String(user._id) }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
    }
    console.error("Admin account creation failed:", error);
    return NextResponse.json({ error: "Could not create this account." }, { status: 503 });
  }
}
