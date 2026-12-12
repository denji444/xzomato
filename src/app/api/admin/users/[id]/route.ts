import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { currentUser } from "@/lib/auth";
import { requireAdminResponse } from "@/lib/admin-auth";
import { wouldRemoveLastActiveAdmin } from "@/lib/admin-rules";
import { connectToDatabase } from "@/lib/mongodb";
import User, { UserRole } from "@/models/User";

const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const roles: UserRole[] = ["customer", "admin"];

async function preserveAdmin(id: string, updates: { role?: UserRole; isActive?: boolean }) {
  const target = await User.findById(id).select("role isActive").lean();
  if (!target) return "Account not found.";
  if (target.role === "admin" && target.isActive !== false) {
    const count = await User.countDocuments({ role: "admin", isActive: { $ne: false } });
    if (wouldRemoveLastActiveAdmin(target, updates, count)) return "At least one active admin account must remain.";
  }
  return null;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  const body = await request.json().catch(() => null) as {
    name?: string; email?: string; phone?: string; role?: string; isActive?: boolean; password?: string;
  } | null;
  if (!body || Object.keys(body).length === 0) return NextResponse.json({ error: "No account changes provided." }, { status: 400 });
  const updates: Record<string, unknown> = {};
  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 80) return NextResponse.json({ error: "Name is required and must be 80 characters or fewer." }, { status: 400 });
    updates.name = body.name.trim();
  }
  if (body.email !== undefined) {
    if (typeof body.email !== "string" || !validEmail.test(body.email.trim())) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    updates.email = body.email.trim().toLowerCase();
  }
  if (body.phone !== undefined) {
    if (typeof body.phone !== "string") return NextResponse.json({ error: "Phone must be text." }, { status: 400 });
    updates.phone = body.phone.trim().slice(0, 40);
  }
  if (body.role !== undefined) {
    if (!roles.includes(body.role as UserRole)) return NextResponse.json({ error: "Choose customer or admin." }, { status: 400 });
    updates.role = body.role;
  }
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") return NextResponse.json({ error: "Account status must be active or inactive." }, { status: 400 });
    updates.isActive = body.isActive;
  }
  if (body.password !== undefined && body.password !== "") {
    if (typeof body.password !== "string" || body.password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    updates.passwordHash = await bcrypt.hash(body.password, 12);
  }
  try {
    await connectToDatabase();
    const sessionUser = await currentUser();
    if (sessionUser?.id === id && (updates.role === "customer" || updates.isActive === false)) {
      return NextResponse.json({ error: "You cannot deactivate or demote your own admin account." }, { status: 400 });
    }
    const adminError = await preserveAdmin(id, {
      role: updates.role as UserRole | undefined,
      isActive: updates.isActive as boolean | undefined,
    });
    if (adminError) return NextResponse.json({ error: adminError }, { status: 409 });
    const user = await User.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).select("-passwordHash");
    if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
    }
    console.error("Admin account update failed:", error);
    return NextResponse.json({ error: "Could not update this account." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  try {
    await connectToDatabase();
    const sessionUser = await currentUser();
    if (sessionUser?.id === id) return NextResponse.json({ error: "You cannot deactivate your own account." }, { status: 400 });
    const adminError = await preserveAdmin(id, { isActive: false });
    if (adminError) return NextResponse.json({ error: adminError }, { status: 409 });
    const user = await User.findByIdAndUpdate(id, { isActive: false });
    if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin account deactivation failed:", error);
    return NextResponse.json({ error: "Could not deactivate this account." }, { status: 503 });
  }
}
